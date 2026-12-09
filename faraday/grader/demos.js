// Faraday grader: the seven demo circuits (demos.json), simulated through the contract and compared with v13's
// reference statistics on the same probe nodes. Bars (stated in SPEC-FARADAY M-demos):
//   non-chaotic, non-oscillator demos: probe RMS, min and max each within ±2% (or ±0.02 V when |ref| < 1 V)
//   multivib (oscillator): RMS within ±5%, mean-crossings within ±30%
//   chua (chaotic): RMS within ±15%, |min| and |max| within ±15%, n1 has ≥ 4 mean-crossings
(function (root) {
  'use strict';
  function stats(a) { const n = a.length, m = a.reduce((s, x) => s + x, 0) / n; let sc = 0; for (let i = 1; i < n; i++) if ((a[i - 1] - m) * (a[i] - m) < 0) sc++;
    return { rms: Math.sqrt(a.reduce((s, x) => s + x * x, 0) / n), min: Math.min(...a), max: Math.max(...a), meanCrossings: sc, finite: a.every(Number.isFinite) }; }
  const near = (x, r, rel) => Math.abs(x - r) <= Math.max(rel * Math.abs(r), Math.abs(r) < 1 ? 0.02 : 0);
  function runDemos(core, demos) {
    const rows = [];
    for (const [k, d] of Object.entries(demos)) {
      try {
        const e = core.spice.create(); e.load(d.components); const r = e.tran(d.tStop, d.nSteps);
        for (const node of Object.keys(d.reference)) {
          const ref = d.reference[node], tr = r.v[node]; if (!tr) { rows.push({ id: k + ':' + node, pass: false, measured: 'node missing' }); continue; }
          const s = stats(tr); let pass, target;
          if (k === 'chua') { target = 'RMS, |min|, |max| ±15%' + (node === 'n1' ? ', ≥4 crossings' : ''); pass = s.finite && near(s.rms, ref.rms, 0.15) && near(Math.abs(s.min), Math.abs(ref.min), 0.15) && near(s.max, ref.max, 0.15) && (node !== 'n1' || s.meanCrossings >= 4); }
          else if (k === 'multivib') { target = 'RMS ±5%, crossings ±30%'; pass = s.finite && near(s.rms, ref.rms, 0.05) && Math.abs(s.meanCrossings - ref.meanCrossings) <= Math.max(2, 0.3 * ref.meanCrossings); }
          else { target = 'RMS, min, max ±2%'; pass = s.finite && near(s.rms, ref.rms, 0.02) && near(s.min, ref.min, 0.02) && near(s.max, ref.max, 0.02); }
          rows.push({ id: k + ':' + node, name: d.name, target, measured: s, reference: ref, pass: !!pass });
        }
      } catch (err) { rows.push({ id: k, name: d.name, pass: false, measured: 'ERROR: ' + String(err && err.message || err).slice(0, 160) }); }
    }
    return rows;
  }
  if (typeof module !== 'undefined') module.exports = { runDemos };
  root.runDemos = runDemos;
})(typeof globalThis !== 'undefined' ? globalThis : this);
