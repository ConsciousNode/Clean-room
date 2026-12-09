// Browser-side shim: presents MAXWELL-SPICE v13's page engines through Faraday's contract, so the grader's
// baseline run is v13 itself. Used only for grading; it is never sent to the builder.
(function () {
  const ensure = (o, k) => (o[k] = o[k] || []);
  function wrapEngine() {
    const eng = new SpiceEngine(); let nodes = [];
    const nm = (n) => eng.nodeMap.get(n);
    return {
      load(comps) { eng.loadCircuit(comps); nodes = [...eng.nodeMap.keys()]; },
      op() { const r = eng.solveDC(); const v = {}; for (const n of nodes) { const id = nm(n); v[n] = id ? r.x[id - 1] : 0; } return { v, kclResidual: eng.lastKCLResidual }; },
      tran(tStop, n) { const r = eng.runTransient(tStop, n); const v = {}; for (const k of nodes) { const id = nm(k); if (id) v[k] = Array.from(r.nodeTraces[id]); } return { t: r.times ? Array.from(r.times) : [], v }; },
      ac(f0, f1, n) { const r = eng.runACSweep(f0, f1, n); const magDB = {}; for (const k of nodes) { const id = nm(k); if (id && r.magDB[id]) magDB[k] = Array.from(r.magDB[id]); } return { f: Array.from(r.freqs), magDB, gammaRe: Array.from(r.gammaRe), gammaIm: Array.from(r.gammaIm) }; },
      noise(out, f0, f1, n) { const r = eng.runNoiseAnalysis(out, f0, f1, n, 50); return { f: r.freqs ? Array.from(r.freqs) : [f0], vnOut: Array.from(r.vnOut) }; }
    };
  }
  window.__V13_AS_CONTRACT__ = {
    spice: {
      create: wrapEngine,
      parseLib(text) { const m = parseSpiceLibFile(text); const out = m.map(x => ({ name: x.name, type: x.type, params: { BF: x.params.beta, ...x.params } })); COMPONENT_LIB.shift(); return out; }
    },
    em: {
      fdtd(nx, ny) { const e = new PCBAndEMEngine(nx, ny); e._buildCoefficients(); return { injectPulse: (x, y, a) => e.injectPulse(x, y, a), step(n) { for (let i = 0; i < n; i++) e.stepFDTD(5.0, 0.0); }, get courant() { return e.courant; }, get Ez() { return e.Ez; } }; },
      thermal(nx, ny) { const e = new PCBAndEMEngine(nx, ny); return { heat(x, y, w) { e.heatSource[y * nx + x] = w; }, step(n) { for (let i = 0; i < n; i++) e.stepThermal(); }, get peakTempC() { return e.peakTemp; } }; }
    },
    stackup: {
      solveWidth(o) { const r = StackupCalc.solveWidth(o.z0, o.hMM, o.tMM, o.er, o.topology); return { wMM: r.W, z0: r.z0, eeff: r.eeff }; },
      crosstalkDB(spacing, len) { const p = new PCBAndEMEngine(150, 96); return p.estimateCrosstalkDB(spacing, len); }
    }
  };
})();
