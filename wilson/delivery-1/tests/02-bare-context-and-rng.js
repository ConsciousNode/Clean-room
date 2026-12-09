'use strict';
const { readHtml, loadSimCoreFromHtml, appendResult } = require('./lib');

function run() {
  const html = readHtml();
  const { core, code } = loadSimCoreFromHtml(html);

  // Check forbidden Math.* calls in sim-core source (M13)
  const forbiddenMath = ['Math.sin', 'Math.cos', 'Math.atan2', 'Math.exp', 'Math.log', 'Math.random'];
  const foundForbidden = forbiddenMath.filter(f => code.includes(f));

  // Check deterministic RNG repeatability (C5)
  const r1 = core.createRNG(12345, { recordDraws: true });
  const r2 = core.createRNG(12345, { recordDraws: true });
  const seq1 = [r1.next('a'), r1.range(1, 5), r1.gaussian(10, 2)];
  const seq2 = [r2.next('a'), r2.range(1, 5), r2.gaussian(10, 2)];
  const rngDeterministic = JSON.stringify(seq1) === JSON.stringify(seq2) && r1.getDrawCount() === r2.getDrawCount();

  // Check tryte pack/unpack & invalid u > 19682 rejection (M2, C6)
  const disks = core.createLoftDiskImages();
  const carpet = disks.loftA.files['CARPET/main'];
  const atlas = disks.loftA.files['ATLAS/farm_log'];
  const packed = core.packTrytesToBytes(carpet);
  const unpacked = core.unpackBytesToTrytes(packed);
  const roundtripOk = unpacked.ok && core.hashTrytes(carpet) === core.hashTrytes(unpacked.trytes);

  const badBytes = new Uint8Array([0xff, 0xff]); // u = 65535 > 19682
  const badUnpack = core.unpackBytesToTrytes(badBytes);
  const rejectsGt19682 = !badUnpack.ok && badUnpack.error === 'INVALID_TRYTE_VALUE_GT_19682' && badUnpack.u === 65535 && badUnpack.index === 0;

  const baselinePass = foundForbidden.length === 0 && rngDeterministic && roundtripOk && rejectsGt19682 && carpet.length === 362 && atlas.length === 5000;

  // Mutant 12: inject Math.random into RNG
  const mut12Html = html.replace('return res / 4294967296;', 'return Math.random();');
  const mut12Core = loadSimCoreFromHtml(mut12Html).core;
  const m12a = mut12Core.createRNG(12345).next('a');
  const m12b = mut12Core.createRNG(12345).next('a');
  const mutant12Killed = baselinePass && (m12a !== m12b);

  // Mutant 13: packing silently clips u > 19682 instead of rejecting
  const mut13Html = html.replace(
    'if (u > TRYTE_UMAX) {\n      return { ok: false, error: \'INVALID_TRYTE_VALUE_GT_19682\', index: i, u: u, trytes: null };\n    }',
    'if (u > TRYTE_UMAX) { out[i] = TRYTE_MAX; continue; }'
  );
  const mut13Core = loadSimCoreFromHtml(mut13Html).core;
  const m13Bad = mut13Core.unpackBytesToTrytes(badBytes);
  const mutant13Killed = baselinePass && m13Bad.ok === true; // baseline rejects; mutant silently clips

  // Mutant 15: sim-core touches THREE
  const mut15Html = html.replace('const WILSON_VERSION =', 'const _touchThree = THREE.REVISION; const WILSON_VERSION =');
  let mut15Threw = false;
  try {
    loadSimCoreFromHtml(mut15Html);
  } catch (e) {
    mut15Threw = /THREE/.test(String(e));
  }
  const mutant15Killed = baselinePass && mut15Threw;

  const passed = baselinePass && mutant12Killed && mutant13Killed && mutant15Killed;
  const res = appendResult({
    testId: '02-bare-context-and-rng',
    name: 'Bare C1 context, deterministic math/RNG, tryte pack/unpack, and Mutants 12/13/15',
    musts: ['M2', 'M3', 'M4', 'M13', 'C1', 'C2', 'C4', 'C5', 'C6'],
    passed,
    baselinePass,
    mutantName: 'M12_math_random, M13_silent_clip_u, M15_touch_THREE',
    mutantKilled: mutant12Killed && mutant13Killed && mutant15Killed,
    metrics: {
      foundForbiddenMath: foundForbidden,
      rngDeterministic,
      roundtripOk,
      rejectsGt19682,
      carpetTrytes: carpet.length,
      atlasTrytes: atlas.length,
      mutant12Killed,
      mutant13Killed,
      mutant15Killed
    }
  });
  console.log('[02]', res.passed ? 'PASS' : 'FAIL', 'M12:', mutant12Killed, 'M13:', mutant13Killed, 'M15:', mutant15Killed);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
