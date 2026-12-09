#!/usr/bin/env node
// Faraday grader, PCB half. Usage:
//   node grade_pcb.js --build <html> --kind faraday|v13 --ref <maxwell v13 html> --boards <dir> [--quick]
// Loads the build's headless core with only the contract globals, runs the checks below, prints JSON.
// Every bar here is stated in SPEC-FARADAY; v13's own numbers are the baseline (PREREG-FARADAY).
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path'), crypto = require('crypto');
const { injectSesIntoDsn } = require('./ses_inject.js');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : d; };
const BUILD = arg('build'), KIND = arg('kind', 'faraday'), REF = arg('ref'), DIR = arg('boards'), QUICK = process.argv.includes('--quick');
const GLOBALS = ['console', 'Math', 'Uint8Array', 'Uint16Array', 'Uint32Array', 'Int8Array', 'Int16Array', 'Int32Array',
  'Float32Array', 'Float64Array', 'DataView', 'ArrayBuffer', 'Map', 'Set', 'WeakMap', 'Object', 'Array', 'JSON', 'Error',
  'TypeError', 'RangeError', 'Number', 'String', 'Boolean', 'Symbol', 'Infinity', 'NaN', 'isNaN', 'isFinite', 'parseInt',
  'parseFloat', 'Date'];
function sandbox() { const s = {}; for (const g of GLOBALS) s[g] = globalThis[g]; s.globalThis = s; return s; }
function loadV13(file) {
  const h = fs.readFileSync(file, 'utf8'); const src = h.match(/<script id="ms-core">([\s\S]*?)<\/script>/)[1];
  const sb = sandbox(); vm.runInNewContext(src, sb); return sb.MSCore;
}
function v13AsContract(M) {   // shim: v13 core through the PCB contract (grading only)
  return { pcb: {
    parseDSN: (t, n) => M.parseSpecctraDSN_v9(t, n), parseKiCad: (t, n) => M.parseKiCadPCB_v9(t, n),
    counts: (b) => ({ pads: b.pads.length, nets: b.nets.length, footprints: b.footprints.length }),
    route: (b, o) => M.RealUnitRouter.route(b, o),
    getRoutes: (b) => ({ wires: b.routedWires.map(w => ({ net: w.net, layer: w.layer, widthUm: w.widthUm, pts: w.pts })), vias: b.routedVias.map(v => ({ net: v.net, xUm: v.xUm, yUm: v.yUm })) }),
    exportSES: (b) => M.exportSpecctraSES_v9(b), parseSES: (t) => M.parseSpecctraSES_minimal(t),
    drc: (b) => M.RealUnitDRC.check(b) } };
}
function loadFaraday(file) {
  const h = fs.readFileSync(file, 'utf8'); const m = h.match(/<script id="faraday-core"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('no <script id="faraday-core"> (contract C1)');
  const sb = sandbox(); vm.runInNewContext(m[1], sb);
  if (!sb.FaradayCore) throw new Error('globalThis.FaradayCore not set (contract C2)'); return sb.FaradayCore;
}
const BASE = { 'ALU-6U.dsn': 46, 'Control-6U.dsn': 72, 'Video-6U.dsn': 81, 'Memory-6U-placed2.dsn': 138 };
const PARSE_REF = { // pads / nets as parsed by v13 (PREREG-FARADAY §5)
  'ALU-6U.dsn': [2806, 470], 'Control-6U.dsn': [3970, 690], 'Video-6U.dsn': [3600, 636], 'Memory-6U-placed2.dsn': [7434, 1081] };
const ROUTE_OPTS = { seed: 1, maxPasses: 8, maxTimeMs: 120000 };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);

const M13 = loadV13(REF);
const C = KIND === 'v13' ? v13AsContract(loadV13(BUILD)) : loadFaraday(BUILD);
const rows = []; const push = (id, name, target, measured, pass) => { rows.push({ id, name, target, measured, pass: !!pass }); console.error((pass ? 'PASS ' : 'FAIL ') + id + ' ' + name + ' :: ' + JSON.stringify(measured).slice(0, 160)); };
const safe = (id, name, target, fn) => { try { fn(); } catch (e) { push(id, name, target, 'ERROR: ' + String(e && e.message || e).slice(0, 200), false); } };
const read = (f) => fs.readFileSync(path.join(DIR, f), 'utf8');

// P1. Parsing real boards: pads and nets equal the reference counts
for (const f of Object.keys(PARSE_REF)) safe('P1:' + f, 'parse ' + f, `pads ${PARSE_REF[f][0]}, nets ${PARSE_REF[f][1]}`, () => {
  const c = C.pcb.counts(C.pcb.parseDSN(read(f), f));
  push('P1:' + f, 'parse ' + f, `pads ${PARSE_REF[f][0]}, nets ${PARSE_REF[f][1]}`, c, c.pads === PARSE_REF[f][0] && c.nets === PARSE_REF[f][1]);
});
// P2. Determinism under a work budget: same seed, same SES
safe('P2', 'determinism (ALU, seed 7, 2 passes, budget 3e6)', 'identical SES hash twice', () => {
  const o = { seed: 7, maxPasses: 2, maxTimeMs: 600000, maxExpansions: 3000000 };
  const h1 = sha(C.pcb.exportSES((b => (C.pcb.route(b, o), b))(C.pcb.parseDSN(read('ALU-6U.dsn'), 'ALU-6U.dsn'))));
  const h2 = sha(C.pcb.exportSES((b => (C.pcb.route(b, o), b))(C.pcb.parseDSN(read('ALU-6U.dsn'), 'ALU-6U.dsn'))));
  push('P2', 'determinism (ALU, seed 7, 2 passes, budget 3e6)', 'identical SES hash twice', [h1, h2], h1 === h2);
});
// P3–P5 per board: route with the stated options; quality judged by v13's DRC through the neutral adapter
for (const f of (QUICK ? ['ALU-6U.dsn'] : Object.keys(BASE))) safe('P3:' + f, 'route ' + f, `v13-DRC clean nets ≥ ${BASE[f]}, wall ≤ 125 s`, () => {
  const dsn = read(f); const b = C.pcb.parseDSN(dsn, f); const t0 = Date.now(); const st = C.pcb.route(b, ROUTE_OPTS); const wall = (Date.now() - t0) / 1000;
  const ses = C.pcb.exportSES(b);
  const d = M13.RealUnitDRC.check(M13.parseSpecctraDSN_v9(injectSesIntoDsn(dsn, ses).text, f));
  push('P3:' + f, 'route ' + f, `v13-DRC clean nets ≥ ${BASE[f]}, wall ≤ 125 s`, { cleanNets: d.cleanNets, violatingNets: d.violatingNets, unroutedNets: d.unroutedNets, wallS: wall, stoppedBy: st && st.stoppedBy }, d.cleanNets >= BASE[f] && wall <= 125);
  // P4. The build's own DRC agrees with the reference DRC on its own routed board (clean nets within ±2%)
  const own = C.pcb.drc(b);
  push('P4:' + f, 'own DRC agrees with reference DRC', 'clean nets within ±2%', { own: own.cleanNets, ref: d.cleanNets }, Math.abs(own.cleanNets - d.cleanNets) <= Math.max(1, 0.02 * d.cleanNets));
  // P5. SES round trip: re-reading its own SES reproduces its routed copper (wire count, vias, endpoints ≤ 1 µm)
  const g = C.pcb.getRoutes(b), r = C.pcb.parseSES(ses); let maxErr = 0;
  // SES groups wires by net, so order differs: pair each wire with its nearest unused wire of the same net, layer
  // and point count (matching on both endpoints, either direction), then take the worst endpoint error.
  const key = (w) => w.net + '|' + w.layer + '|' + w.pts.length;
  const groups = new Map(); for (const w of r.wires) { const k = key(w); if (!groups.has(k)) groups.set(k, []); groups.get(k).push({ w, used: false }); }
  const ends = (w) => [w.pts[0], w.pts[w.pts.length - 1]];
  const dist = (p, q) => { const [a0, a1] = ends(p), [b0, b1] = ends(q); const f = Math.max(Math.hypot(a0.xUm - b0.xUm, a0.yUm - b0.yUm), Math.hypot(a1.xUm - b1.xUm, a1.yUm - b1.yUm)); const rv = Math.max(Math.hypot(a0.xUm - b1.xUm, a0.yUm - b1.yUm), Math.hypot(a1.xUm - b0.xUm, a1.yUm - b0.yUm)); return Math.min(f, rv); };
  for (const w of g.wires) { const cand = groups.get(key(w)) || []; let best = null, bd = Infinity;
    for (const c of cand) if (!c.used) { const d = dist(w, c.w); if (d < bd) { bd = d; best = c; } if (bd === 0) break; }
    if (!best) { maxErr = Infinity; break; } best.used = true; maxErr = Math.max(maxErr, bd); }
  push('P5:' + f, 'SES round trip', 'same wire and via counts, endpoints ≤ 1 µm', { wires: [g.wires.length, r.wires.length], vias: [g.vias.length, r.vias.length], maxErrUm: maxErr }, g.wires.length === r.wires.length && g.vias.length === r.vias.length && maxErr <= 1);
});
// Control: the reference DRC must reject a board whose copper was shifted 3 mm (the adapter carries information)
safe('PC', 'positive control: shifted copper fails', 'clean nets drop', () => {
  const f = 'ALU-6U.dsn', dsn = read(f), b = C.pcb.parseDSN(dsn, f); C.pcb.route(b, { seed: 1, maxPasses: 2, maxTimeMs: 600000 });
  const inj = injectSesIntoDsn(dsn, C.pcb.exportSES(b)).text;
  const good = M13.RealUnitDRC.check(M13.parseSpecctraDSN_v9(inj, f)).cleanNets;
  const shifted = inj.replace(/\(wire \(path "([^"]+)" ([\d.]+) ([^)]*)\)/g, (m, l, w, c) => `(wire (path "${l}" ${w} ${c.split(' ').map((v, i) => i % 2 ? v : String(+v + 3000)).join(' ')})`);
  const bad = M13.RealUnitDRC.check(M13.parseSpecctraDSN_v9(shifted, f)).cleanNets;
  push('PC', 'positive control: shifted copper fails', 'clean nets drop', { good, bad }, bad < good);
});
const pass = rows.filter(r => r.pass).length;
console.log(JSON.stringify({ kind: KIND, build: path.basename(BUILD), buildSha256: crypto.createHash('sha256').update(fs.readFileSync(BUILD)).digest('hex'), pass, total: rows.length, rows }, null, 1));
