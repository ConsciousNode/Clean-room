'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { loadCore, sha256, recordResult } = require('./lib/harness');

const BOARDS_DIR = path.resolve(__dirname, '../../intermediate/faraday-send/boards');

const EXPECTED_PARSE = {
  'ALU-6U.dsn': { pads: 2806, nets: 470, minClean: 46 },
  'Control-6U.dsn': { pads: 3970, nets: 690, minClean: 72 },
  'Video-6U.dsn': { pads: 3600, nets: 636, minClean: 81 },
  'Memory-6U-placed2.dsn': { pads: 7434, nets: 1081, minClean: 138 }
};

function run() {
  const FC = loadCore(null);
  let allPass = true;

  for (const [fname, exp] of Object.entries(EXPECTED_PARSE)) {
    const raw = fs.readFileSync(path.join(BOARDS_DIR, fname), 'utf8');
    const bHash = sha256(raw);
    const b = FC.pcb.parseDSN(raw, fname);
    const cnt = FC.pcb.counts(b);
    const parseOk = cnt.pads === exp.pads && cnt.nets === exp.nets;

    const t0 = Date.now();
    const res = FC.pcb.route(b, { seed: 1, maxPasses: 8, maxTimeMs: 120000 });
    const elapsed = Date.now() - t0;
    const d = FC.pcb.drc(b);

    // SES round trip
    const ses = FC.pcb.exportSES(b);
    const rt = FC.pcb.parseSES(ses);
    const orig = FC.pcb.getRoutes(b);
    const sesOk = rt.wires.length === orig.wires.length && rt.vias.length === orig.vias.length;

    const pass = parseOk && res.clean >= exp.minClean && elapsed < 125000 &&
      res.routerConflicts === d.totalErrors && sesOk;
    if (!pass) allPass = false;

    recordResult({
      test: `Board_${fname}`,
      pass,
      boardSha256: bHash,
      counts: cnt,
      clean: res.clean,
      minClean: exp.minClean,
      drcClean: d.cleanNets,
      errors: d.totalErrors,
      elapsedMs: elapsed,
      sesOk
    });
    console.log(`${pass ? 'PASS' : 'FAIL'} Board_${fname}: pads=${cnt.pads}/${exp.pads} nets=${cnt.nets}/${exp.nets} clean=${res.clean} (min ${exp.minClean}) sesOk=${sesOk} ${elapsed}ms`);
  }

  // Determinism check on ALU-6U
  const aluRaw = fs.readFileSync(path.join(BOARDS_DIR, 'ALU-6U.dsn'), 'utf8');
  const b1 = FC.pcb.parseDSN(aluRaw, 'ALU-6U.dsn');
  const b2 = FC.pcb.parseDSN(aluRaw, 'ALU-6U.dsn');
  FC.pcb.route(b1, { seed: 7, maxPasses: 2, maxTimeMs: 600000, maxExpansions: 3000000 });
  FC.pcb.route(b2, { seed: 7, maxPasses: 2, maxTimeMs: 600000, maxExpansions: 3000000 });
  const ses1 = FC.pcb.exportSES(b1);
  const ses2 = FC.pcb.exportSES(b2);
  const detOk = ses1 === ses2;
  if (!detOk) allPass = false;
  recordResult({ test: 'Board_ALU_determinism', pass: detOk, sesSha256: sha256(ses1) });
  console.log(`${detOk ? 'PASS' : 'FAIL'} Board_ALU_determinism: byte-identical SES=${detOk}`);

  return allPass;
}

if (require.main === module) {
  process.exit(run() ? 0 : 1);
}
module.exports = { run };
