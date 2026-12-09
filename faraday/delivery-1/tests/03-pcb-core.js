'use strict';
const assert = require('assert');
const { runWithMutant } = require('./lib/harness');

function makeSynthBoard(numNets) {
  const b = {
    format: 'dsn', name: 'synth.dsn', unitName: 'um', resUnit: 'um', resVal: 10, sesUmPerUnit: 0.1,
    layers: [{ name: 'F.Cu', type: 'signal' }, { name: 'B.Cu', type: 'signal' }],
    planeNets: new Set(),
    boundary: { minX: 0, maxX: 120000, minY: 0, maxY: 120000 },
    rules: { trackWidthUm: 150, clearanceUm: 150, viaSizeUm: 600, viaDrillUm: 300 },
    defaultViaName: 'Via[0-1]_600:300_um',
    footprints: [], pads: [], nets: new Map(), diffPairs: [], fixedWires: [], fixedVias: [],
    routes: { wires: [], vias: [] }
  };
  for (let i = 0; i < numNets; i++) {
    const net = 'S' + i;
    const x1 = 2000 + (i % 50) * 2000;
    const y1 = 2000 + Math.floor(i / 50) * 3500;
    const p1 = { ref: 'U1', pin: String(i * 2 + 1), key: 'U1-' + (i * 2 + 1), xUm: x1, yUm: y1, wUm: 400, hUm: 400, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net };
    const p2 = { ref: 'U1', pin: String(i * 2 + 2), key: 'U1-' + (i * 2 + 2), xUm: x1 + 1000, yUm: y1 + 1500, wUm: 400, hUm: 400, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net };
    b.pads.push(p1, p2);
    b.nets.set(net, { name: net, pads: [p1, p2], isPlane: false });
  }
  return b;
}

function run() {
  let allPass = true;

  // 1. Pad transforms at 0/90/180/270° on both sides
  allPass &= runWithMutant('PCB_pad_transforms_0_90_180_270', 'wrong_back_mirror', FC => {
    for (const side of ['front', 'back']) {
      for (const rot of [0, 90, 180, 270]) {
        const dsn = `(pcb "t.dsn" (unit um) (resolution um 10)
          (structure (layer F.Cu (type signal)) (layer B.Cu (type signal)) (boundary (rect pcb 0 -10000 10000 0)))
          (placement (component IMG (place U1 5000 -5000 ${side} ${rot})))
          (library (image IMG (pin PS 1 1000 0)) (padstack PS (shape (circle F.Cu 500))))
          (network (net N1 (pins U1-1))))`;
        const b = FC.pcb.parseDSN(dsn, 't.dsn');
        const p = b.pads[0];
        const lx = side === 'back' ? -1000 : 1000;
        const rad = (-rot * Math.PI) / 180;
        const ex = 5000 + lx * Math.cos(rad);
        const ey = 5000 + lx * Math.sin(rad);
        assert(Math.hypot(p.xUm - ex, p.yUm - ey) < 0.01, `side=${side} rot=${rot}: got (${p.xUm},${p.yUm}) expected (${ex},${ey})`);
      }
    }
    return 'All 8 side/angle transforms exact';
  }, html => html.replace("const lx = side === 'back' ? -pin.x : pin.x;", "const lx = pin.x;"));

  // 2. DSN unit forms (um, mm, mil, inch) agree within 0.01 um
  allPass &= runWithMutant('PCB_dsn_units_um_mm_mil_inch', 'wrong_mil_factor', FC => {
    const mk = (u, x) => `(pcb "u.dsn" (unit ${u}) (resolution ${u} 10)
      (structure (layer F.Cu (type signal)))
      (placement (component IMG (place U1 ${x} 0 front 0)))
      (library (image IMG (pin PS 1 0 0)) (padstack PS (shape (circle F.Cu 1))))
      (network (net N1 (pins U1-1))))`;
    const pUm = FC.pcb.parseDSN(mk('um', 25400)).pads[0].xUm;
    const pMm = FC.pcb.parseDSN(mk('mm', 25.4)).pads[0].xUm;
    const pMil = FC.pcb.parseDSN(mk('mil', 1000)).pads[0].xUm;
    const pIn = FC.pcb.parseDSN(mk('inch', 1)).pads[0].xUm;
    assert(Math.abs(pUm - pMm) < 0.01 && Math.abs(pUm - pMil) < 0.01 && Math.abs(pUm - pIn) < 0.01);
    return `um=${pUm}, mm=${pMm}, mil=${pMil}, in=${pIn}`;
  }, html => html.replace("if (u === 'mil') return 25.4;", "if (u === 'mil') return 25.0;"));

  // 3. 6-layer planes from file + diff pairs only from net classes (not +/- names)
  allPass &= runWithMutant('PCB_planes_and_diffpairs_no_name_infer', 'infer_diffpair_from_name', FC => {
    const dsn = `(pcb "p.dsn" (unit um) (resolution um 10)
      (structure (layer F.Cu (type signal)) (layer In1.Cu (type power)) (plane GND (polygon In1.Cu 0 0 0 10000 0 10000 -10000 0 -10000)) (boundary (rect pcb 0 -10000 10000 0)))
      (placement (component IMG (place U1 2000 -2000 front 0)))
      (library (image IMG (pin PS 1 0 0) (pin PS 2 1000 0) (pin PS 3 2000 0)) (padstack PS (shape (circle F.Cu 400))))
      (network (net GND (pins U1-1)) (net A0+ (pins U1-2)) (net A0- (pins U1-3))))`;
    const b = FC.pcb.parseDSN(dsn, 'p.dsn');
    assert(b.planeNets.has('GND') && !b.planeNets.has('A0+'));
    assert(b.diffPairs.length === 0, 'Must not infer diff pairs from +/- names');
    return 'planes=[GND], diffPairs=0';
  }, html => html.replace('const diffPairs = [];', 'const diffPairs = [["A0+","A0-"]];'));

  // 4. Real pad-shape clearance (50 um vs 160 um) + no DRC slack (±0.5 um)
  allPass &= runWithMutant('PCB_drc_no_slack_real_shapes', 'add_drc_slack', FC => {
    const mk = (gap) => ({
      layers: [{ name: 'F.Cu', type: 'signal' }], planeNets: new Set(),
      pads: [{ ref: 'U1', pin: '1', key: 'U1-1', xUm: 0, yUm: 0, wUm: 1000, hUm: 1000, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net: 'N1' }],
      nets: new Map(), rules: { trackWidthUm: 200, clearanceUm: 150, viaSizeUm: 600 },
      fixedWires: [], fixedVias: [],
      routes: { wires: [{ net: 'N2', layer: 'F.Cu', widthUm: 200, pts: [{ xUm: 500 + 100 + gap, yUm: -1000 }, { xUm: 500 + 100 + gap, yUm: 1000 }] }], vias: [] }
    });
    const errShortfall = FC.pcb.drc(mk(149.5)).padClearanceCount;
    const errOk = FC.pcb.drc(mk(150.5)).padClearanceCount;
    assert(errShortfall >= 1, 'Expected error at -0.5 um shortfall');
    assert(errOk === 0, 'Expected 0 errors at +0.5 um');
    return `shortfall(-0.5um)=${errShortfall}, ok(+0.5um)=${errOk}`;
  }, html => html.replace('if (d < s.hw + clearanceUm - EPS)', 'if (d < s.hw + clearanceUm - 5)'));

  // 5. Via-wire & via-via clearance + fixed-via keep-out + no-net pads as obstacles
  allPass &= runWithMutant('PCB_vias_and_nonet_obstacles', 'ignore_nonet_pads', FC => {
    const b = {
      format: 'dsn', name: 'obs.dsn', unitName: 'um', resUnit: 'um', resVal: 10, sesUmPerUnit: 0.1,
      layers: [{ name: 'F.Cu', type: 'signal' }, { name: 'B.Cu', type: 'signal' }],
      planeNets: new Set(), boundary: { minX: 0, maxX: 10000, minY: 0, maxY: 6000 },
      rules: { trackWidthUm: 200, clearanceUm: 150, viaSizeUm: 600, viaDrillUm: 300 },
      defaultViaName: 'Via[0-1]_600:300_um', footprints: [],
      pads: [
        { ref: 'U1', pin: '1', key: 'U1-1', xUm: 1000, yUm: 3000, wUm: 600, hUm: 600, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net: 'N1' },
        { ref: 'OBS', pin: '1', key: 'OBS-1', xUm: 5000, yUm: 3000, wUm: 1000, hUm: 1000, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net: '' },
        { ref: 'U2', pin: '1', key: 'U2-1', xUm: 9000, yUm: 3000, wUm: 600, hUm: 600, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net: 'N1' }
      ],
      nets: new Map(), diffPairs: [], fixedWires: [],
      fixedVias: [{ net: 'GND', xUm: 5000, yUm: 1500, dUm: 600, fixed: true }],
      routes: { wires: [], vias: [] }
    };
    b.nets.set('N1', { name: 'N1', pads: [b.pads[0], b.pads[2]], isPlane: false });
    const r = FC.pcb.route(b, { seed: 1, maxPasses: 3, maxTimeMs: 5000 });
    const d = FC.pcb.drc(b);
    assert(r.clean === 1 && d.totalErrors === 0 && r.routerConflicts === d.totalErrors);
    return `clean=${r.clean}, errors=${d.totalErrors}`;
  }, html => html.replace('if (p.net === netName) continue;', 'if (!p.net || p.net === netName) continue;'));

  // 6. Wall-clock cap (3000-conn synthetic board, 1000ms cap) + work budget repeatability + best board kept
  allPass &= runWithMutant('PCB_budgets_3000_conn', 'ignore_maxExpansions', FC => {
    const b1 = makeSynthBoard(3000);
    const t0 = Date.now();
    const r1 = FC.pcb.route(b1, { seed: 1, maxPasses: 4, maxTimeMs: 1000 });
    const dt = Date.now() - t0;
    assert(dt < 4500, `Wall clock cap exceeded: ${dt}ms`);

    const b2 = makeSynthBoard(3000);
    const b3 = makeSynthBoard(3000);
    const r2 = FC.pcb.route(b2, { seed: 7, maxPasses: 4, maxTimeMs: 60000, maxExpansions: 5000 });
    const r3 = FC.pcb.route(b3, { seed: 7, maxPasses: 4, maxTimeMs: 60000, maxExpansions: 5000 });
    assert(r2.stoppedBy === 'work_budget' && r3.stoppedBy === 'work_budget');
    assert(FC.pcb.exportSES(b2) === FC.pcb.exportSES(b3), 'Work budget must be deterministic');
    assert(r2.routerConflicts === FC.pcb.drc(b2).totalErrors, 'Router conflicts must equal DRC');
    return `wallClock=${dt}ms, workBudgetSES_match=true, clean=${r2.clean}`;
  }, html => html.replace('if (maxExpansions > 0 && expansions >= maxExpansions) {', 'if (false) {'));

  // 7. Fine-pitch 0.65 mm & 0.80 mm 20/20 pin access
  allPass &= runWithMutant('PCB_fine_pitch_065_080_20pins', 'coarse_grid_only', FC => {
    for (const pitch of [650, 800]) {
      const b = {
        format: 'dsn', name: 'fp.dsn', unitName: 'um', resUnit: 'um', resVal: 10, sesUmPerUnit: 0.1,
        layers: [{ name: 'F.Cu', type: 'signal' }, { name: 'B.Cu', type: 'signal' }],
        planeNets: new Set(), boundary: { minX: 0, maxX: 25000, minY: 0, maxY: 20000 },
        rules: { trackWidthUm: 120, clearanceUm: 120, viaSizeUm: 500, viaDrillUm: 250 },
        defaultViaName: 'Via[0-1]_500:250_um', footprints: [], pads: [], nets: new Map(), diffPairs: [], fixedWires: [], fixedVias: [],
        routes: { wires: [], vias: [] }
      };
      for (let i = 0; i < 20; i++) {
        const net = 'P' + i;
        const p1 = { ref: 'U1', pin: String(i + 1), key: 'U1-' + (i + 1), xUm: 3000 + i * pitch, yUm: 4000, wUm: 320, hUm: 900, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net };
        const p2 = { ref: 'J1', pin: String(i + 1), key: 'J1-' + (i + 1), xUm: 3000 + i * pitch, yUm: 14000, wUm: 320, hUm: 900, kind: 'rect', rotDeg: 0, layers: ['F.Cu'], net };
        b.pads.push(p1, p2);
        b.nets.set(net, { name: net, pads: [p1, p2], isPlane: false });
      }
      const r = FC.pcb.route(b, { seed: 1, maxPasses: 4, maxTimeMs: 5000 });
      const d = FC.pcb.drc(b);
      assert(r.clean === 20 && d.totalErrors === 0, `pitch=${pitch}: clean=${r.clean}/20, errs=${d.totalErrors}`);
    }
    return '0.65mm and 0.80mm 20/20 clean';
  }, html => html.replace('(bw < 35000 && bh < 35000 ? 150 : 250)', '2000'));

  return Boolean(allPass);
}

if (require.main === module) {
  process.exit(run() ? 0 : 1);
}
module.exports = { run };
