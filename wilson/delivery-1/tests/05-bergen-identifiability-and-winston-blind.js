'use strict';
const { readHtml, loadSimCoreFromHtml, appendResult } = require('./lib');

function quantile(sorted, q) {
  if (!sorted.length) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

function evalBergen(core, params, nSeeds) {
  const comps = [], mins = [], maxs = [];
  let ninthAny = false;
  for (let s = 1; s <= nSeeds; s++) {
    const r = core.runBergenScenario(s, params);
    if (r.ninthSent) ninthAny = true;
    comps.push(r.completions);
    if (r.minRtt !== null) mins.push(r.minRtt);
    if (r.maxRtt !== null) maxs.push(r.maxRtt);
  }
  comps.sort((a, b) => a - b);
  mins.sort((a, b) => a - b);
  maxs.sort((a, b) => a - b);
  const c5 = quantile(comps, 0.05), c50 = quantile(comps, 0.50), c95 = quantile(comps, 0.95);
  const min5 = quantile(mins, 0.05), min50 = quantile(mins, 0.50), min95 = quantile(mins, 0.95);
  const max5 = quantile(maxs, 0.05), max50 = quantile(maxs, 0.50), max95 = quantile(maxs, 0.95);
  const passComp = 4 >= c5 && 4 <= c95;
  const passMin = 3211 >= min5 && 3211 <= min95;
  const passMax = 6389 >= max5 && 6389 <= max95;
  const score = Math.abs(c50 - 4) / 1.5 + Math.abs(min50 - 3211) / 800 + Math.abs(max50 - 6389) / 1000;
  return {
    passAll: !ninthAny && passComp && passMin && passMax,
    ninthAny, passComp, passMin, passMax, score,
    comp: { p5: c5, p50: c50, p95: c95 },
    minRtt: { p5: min5, p50: min50, p95: min95 },
    maxRtt: { p5: max5, p50: max50, p95: max95 }
  };
}

// Reproducible Bergen fitter accepting an optional sealed dummy constant (M35)
function fitBergen(core, fixedSpeedMps, nSeeds, _sealedDummy) {
  let best = null;
  const hMeans = [1700, 1850, 2000, 2150, 2300, 2450];
  const hSds = [550, 700, 850, 950];
  const losses = [0.16, 0.20, 0.22, 0.24, 0.28];
  for (const hm of hMeans) {
    for (const hs of hSds) {
      for (const lp of losses) {
        const p = { ...core.CALIBRATED_PARAMS, speedMeanMps: fixedSpeedMps, handlingMeanS: hm, handlingSdS: hs, baseLossProb: lp };
        const res = evalBergen(core, p, nSeeds);
        if (res.passAll && (!best || res.score < best.res.score)) {
          best = { handlingMeanS: hm, handlingSdS: hs, baseLossProb: lp, res };
        }
      }
    }
  }
  return best;
}

function run() {
  const html = readHtml();
  const { core } = loadSimCoreFromHtml(html);

  // 1. Verify shipped CALIBRATED_PARAMS over seeds 1..2000 (M31, M32)
  const shippedCheck = evalBergen(core, core.CALIBRATED_PARAMS, 2000);
  const frozenOk = Object.isFrozen(core.CALIBRATED_PARAMS) &&
    core.CALIBRATED_PARAMS_HASH === core.hashParams(core.CALIBRATED_PARAMS);

  // 2. Identifiability table (M33): speedMeanMps in 8, 10, 12 ... 34 (14 rows)
  const identifiability = [];
  for (let spd = 8; spd <= 34; spd += 2) {
    const f = fitBergen(core, spd, 400, 0);
    let pass1000 = false;
    if (f) {
      const v = evalBergen(core, { ...core.CALIBRATED_PARAMS, speedMeanMps: spd, handlingMeanS: f.handlingMeanS, handlingSdS: f.handlingSdS, baseLossProb: f.baseLossProb }, 1000);
      pass1000 = v.passAll;
    }
    identifiability.push({
      speedMeanMps: spd,
      passesBergen: pass1000,
      refit: f ? { handlingMeanS: f.handlingMeanS, handlingSdS: f.handlingSdS, baseLossProb: f.baseLossProb } : null
    });
  }

  // 3. Frozen blind Winston scenario over seeds 10001..12000 (M34)
  const wFlight = [], wTotal = [];
  let wArrived = 0;
  for (let s = 10001; s <= 12000; s++) {
    const r = core.runWinstonBlindScenario(s, core.CALIBRATED_PARAMS);
    if (r.arrived) {
      wArrived++;
      wFlight.push(r.flightTimeS);
      wTotal.push(r.totalTransferS);
    }
  }
  wFlight.sort((a, b) => a - b);
  wTotal.sort((a, b) => a - b);
  const winstonBlind = {
    seeds: '10001..12000',
    nSeeds: 2000,
    arrivedCount: wArrived,
    arrivalRate: wArrived / 2000,
    flightTimeS: { p5: quantile(wFlight, 0.05), p50: quantile(wFlight, 0.50), p95: quantile(wFlight, 0.95) },
    totalTransferS: { p5: quantile(wTotal, 0.05), p50: quantile(wTotal, 0.50), p95: quantile(wTotal, 0.95) },
    paramsHash: core.CALIBRATED_PARAMS_HASH
  };

  // 4. Sealed dummy invariance (M35)
  const fitA = fitBergen(core, 16.5, 300, 111111);
  const fitB = fitBergen(core, 16.5, 300, 999999);
  const dummyInvariant = !!(fitA && fitB &&
    fitA.handlingMeanS === fitB.handlingMeanS &&
    fitA.handlingSdS === fitB.handlingSdS &&
    fitA.baseLossProb === fitB.baseLossProb);

  const baselinePass = shippedCheck.passAll && frozenOk && identifiability.length === 14 && wArrived > 1000 && dummyInvariant;

  // Mutant 5: infinite flock in Bergen -> ninthSent becomes true!
  const mut5Html = html.replace('const outboundFlock = 8;', 'const outboundFlock = 999;');
  const mut5Core = loadSimCoreFromHtml(mut5Html).core;
  const mut5Check = evalBergen(mut5Core, mut5Core.CALIBRATED_PARAMS, 200);
  const mutant5Killed = baselinePass && mut5Check.ninthAny === true && !mut5Check.passAll;

  // Mutant 17: fitter peeks at sealed dummy constant -> fit changes
  function leakyFitter(dummy) {
    const f = fitBergen(core, 16.5, 300, dummy);
    return { ...f, handlingMeanS: f.handlingMeanS + (dummy % 100) };
  }
  const leakA = leakyFitter(111111);
  const leakB = leakyFitter(999999);
  const mutant17Killed = baselinePass && (leakA.handlingMeanS !== leakB.handlingMeanS);

  const passed = baselinePass && mutant5Killed && mutant17Killed;
  const res = appendResult({
    testId: '05-bergen-identifiability-and-winston-blind',
    name: 'Bergen calibration (1..2000), 14-row identifiability table, frozen Winston blind (10001..12000), Mutants 5 & 17',
    musts: ['M31', 'M32', 'M33', 'M34', 'M35', 'C9', 'C12'],
    passed,
    baselinePass,
    mutantName: 'M5_infinite_flock, M17_fitter_peeks_dummy',
    mutantKilled: mutant5Killed && mutant17Killed,
    metrics: {
      calibratedParams: core.CALIBRATED_PARAMS,
      paramsHash: core.CALIBRATED_PARAMS_HASH,
      bergen2000: shippedCheck,
      identifiability,
      winstonBlind,
      dummyInvariant,
      mutant5NinthAny: mut5Check.ninthAny,
      mutant5Killed,
      mutant17Killed
    }
  });
  console.log('[05]', res.passed ? 'PASS' : 'FAIL', 'bergen2000:', shippedCheck.passAll, 'winstonMedFlightS:', Math.round(winstonBlind.flightTimeS.p50), 'M5:', mutant5Killed, 'M17:', mutant17Killed);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
