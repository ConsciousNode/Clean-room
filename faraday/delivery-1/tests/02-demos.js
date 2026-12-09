'use strict';
const fs = require('fs');
const path = require('path');
const assert = require('assert');
const { sha256, runWithMutant } = require('./lib/harness');

const DEMOS_PATH = path.resolve(__dirname, '../../intermediate/faraday-send/demos.json');

function stats(arr) {
  let sumSq = 0, sum = 0, min = Infinity, max = -Infinity;
  for (const v of arr) { sum += v; sumSq += v * v; if (v < min) min = v; if (v > max) max = v; }
  const mean = sum / arr.length;
  let cross = 0;
  for (let i = 1; i < arr.length; i++) {
    if ((arr[i - 1] - mean) * (arr[i] - mean) < 0) cross++;
  }
  return { rms: Math.sqrt(sumSq / arr.length), min, max, meanCrossings: cross };
}

function withinPct(val, ref, pct) {
  if (Math.abs(ref) < 1.0) return Math.abs(val - ref) <= 0.02;
  return Math.abs(val - ref) / Math.abs(ref) <= pct;
}

function run() {
  const raw = fs.readFileSync(DEMOS_PATH, 'utf8');
  const demosHash = sha256(raw);
  const demos = JSON.parse(raw).demos;
  let allPass = true;

  for (const [key, d] of Object.entries(demos)) {
    allPass &= runWithMutant(`M8_demo_${key}`, 'zero_tran_output', FC => {
      const s = FC.spice.create();
      s.load(d.components);
      const tr = s.tran(d.tStop, d.nSteps);
      const summary = {};
      for (const p of d.probes) {
        const st = stats(tr.v[p]);
        const ref = d.reference[p];
        summary[p] = st;
        if (key === 'chua') {
          assert(Math.abs(st.rms - ref.rms) / Math.abs(ref.rms) <= 0.15, `${p} rms ${st.rms} vs ${ref.rms}`);
          assert(Math.abs(Math.abs(st.min) - Math.abs(ref.min)) / Math.abs(ref.min) <= 0.15, `${p} |min| ${st.min} vs ${ref.min}`);
          assert(Math.abs(Math.abs(st.max) - Math.abs(ref.max)) / Math.abs(ref.max) <= 0.15, `${p} |max| ${st.max} vs ${ref.max}`);
          if (p === 'n1') assert(st.meanCrossings >= 4, `n1 crossings ${st.meanCrossings} < 4`);
        } else if (key === 'multivib') {
          assert(withinPct(st.rms, ref.rms, 0.05), `${p} rms ${st.rms} vs ${ref.rms}`);
        } else {
          assert(withinPct(st.rms, ref.rms, 0.02), `${p} rms ${st.rms} vs ${ref.rms}`);
          assert(withinPct(st.min, ref.min, 0.02), `${p} min ${st.min} vs ${ref.min}`);
          assert(withinPct(st.max, ref.max, 0.02), `${p} max ${st.max} vs ${ref.max}`);
        }
      }
      return `demosHash=${demosHash.slice(0, 12)} ` + JSON.stringify(summary);
    }, html => html.replace('vOut[name][k] = x[i];', 'vOut[name][k] = 0;'));
  }

  return Boolean(allPass);
}

if (require.main === module) {
  process.exit(run() ? 0 : 1);
}
module.exports = { run };
