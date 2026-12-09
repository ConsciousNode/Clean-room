// Faraday grader: closed-form checks against the contract's SPICE / EM / stackup API.
// Written once; run against Faraday's core (Node) and against MAXWELL-SPICE v13 through a shim (browser).
// Circuits, targets and tolerances come from v13's published verification bench (they are physics, not code).
// Usage: const rows = runAnalytic(core); each row = { id, name, target, measured, pass }.
(function (root) {
  'use strict';
  // VT is the stated diode thermal voltage (SPEC-FARADAY M-constant), not kT/q recomputed: the check is that the
  // solver's operating point satisfies the diode law it was told to use.
  const KB = 1.380649e-23, T = 300, VT = 0.02585;
  function row(id, name, target, measured, pass) { return { id, name, target, measured, pass: !!pass }; }
  function safe(id, name, target, fn) {
    try { return fn(); } catch (e) { return row(id, name, target, 'ERROR: ' + String(e && e.message || e).slice(0, 120), false); }
  }
  function runAnalytic(core) {
    const S = core.spice, out = [];
    // A1. DC divider: 10 V, 1k/1k -> 5 V, |err| < 1e-6 V
    out.push(safe('A1', 'DC voltage divider', '5.000000 V ±1e-6', () => {
      const e = S.create(); e.load([
        { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'dc', dc: 10 } },
        { id: 'R1', type: 'R', nodes: ['in', 'mid'], params: { R: 1000 } },
        { id: 'R2', type: 'R', nodes: ['mid', '0'], params: { R: 1000 } }]);
      const r = e.op(); const v = r.v.mid;
      return row('A1', 'DC voltage divider', '5.000000 V ±1e-6', v, Math.abs(v - 5) < 1e-6);
    }));
    // A2. KCL residual of that solve < 1e-9 A
    out.push(safe('A2', 'KCL residual (divider)', '< 1e-9 A', () => {
      const e = S.create(); e.load([
        { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'dc', dc: 10 } },
        { id: 'R1', type: 'R', nodes: ['in', 'mid'], params: { R: 1000 } },
        { id: 'R2', type: 'R', nodes: ['mid', '0'], params: { R: 1000 } }]);
      const r = e.op(); return row('A2', 'KCL residual (divider)', '< 1e-9 A', r.kclResidual, Number.isFinite(r.kclResidual) && r.kclResidual < 1e-9);
    }));
    // A3. RC step at t = RC: 1 - 1/e, |err| < 0.005 V (tran 1 ms, 201 points, last point is t = 1 ms)
    out.push(safe('A3', 'RC step at t = RC', '0.63212 V ±0.005', () => {
      const e = S.create(); e.load([
        { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'dc', dc: 1 } },
        { id: 'R1', type: 'R', nodes: ['in', 'out'], params: { R: 1000 } },
        { id: 'C1', type: 'C', nodes: ['out', '0'], params: { C: 1e-6, ic: 0 } }]);
      const r = e.tran(0.001, 201); const v = r.v.out[r.v.out.length - 1];
      return row('A3', 'RC step at t = RC', '0.63212 V ±0.005', v, Math.abs(v - (1 - Math.exp(-1))) < 0.005);
    }));
    // A4. Series RLC resonance peak (AC 500 Hz..50 kHz, 180 log points), within 3% of 1/(2π√LC)
    out.push(safe('A4', 'RLC resonance f0', '5032.9 Hz ±3%', () => {
      const e = S.create(); e.load([
        { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'sine', dc: 0, amp: 1, freq: 1000 } },
        { id: 'L1', type: 'L', nodes: ['in', 'n2'], params: { L: 1e-3, Rs: 0.5 } },
        { id: 'C1', type: 'C', nodes: ['n2', 'out'], params: { C: 1e-6 } },
        { id: 'R1', type: 'R', nodes: ['out', '0'], params: { R: 10 } }]);
      const r = e.ac(500, 50000, 180); const m = r.magDB.out; let bi = 0;
      for (let i = 1; i < m.length; i++) if (m[i] > m[bi]) bi = i;
      const f0 = 1 / (2 * Math.PI * Math.sqrt(1e-9));
      return row('A4', 'RLC resonance f0', '5032.9 Hz ±3%', r.f[bi], Math.abs(r.f[bi] - f0) / f0 < 0.03);
    }));
    // A5. Shockley diode: I_R == I_D at the solved operating point, |ΔI| < 1e-7 A (Is 1e-12, N 1.5, T 300 K)
    out.push(safe('A5', 'Diode Newton-Raphson balance', '|I_R − I_D| < 1e-7 A', () => {
      const e = S.create(); e.load([
        { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'dc', dc: 5 } },
        { id: 'R1', type: 'R', nodes: ['in', 'd'], params: { R: 1000 } },
        { id: 'D1', type: 'D', nodes: ['d', '0'], params: { Is: 1e-12, N: 1.5 } }]);
      const vd = e.op().v.d; const err = Math.abs((5 - vd) / 1000 - 1e-12 * (Math.exp(vd / (1.5 * VT)) - 1));
      return row('A5', 'Diode Newton-Raphson balance', '|I_R − I_D| < 1e-7 A', err, Number.isFinite(err) && err < 1e-7);
    }));
    // A6. Smith chart: R 50 Ω + L with X = 50 Ω at 10 kHz -> |Γ| = 1/√5 (ref 50 Ω), |err| < 1e-3
    out.push(safe('A6', 'Smith |Γ| of 50+j50 Ω', '0.44721 ±1e-3', () => {
      const L = 50 / (2 * Math.PI * 10000); const e = S.create(); e.load([
        { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'sine', dc: 0, amp: 1, freq: 10000 } },
        { id: 'R1', type: 'R', nodes: ['in', 'n2'], params: { R: 50 } },
        { id: 'L1', type: 'L', nodes: ['n2', '0'], params: { L, Rs: 1e-6 } }]);
      const r = e.ac(10000, 10000, 2); const g = Math.hypot(r.gammaRe[0], r.gammaIm[0]);
      return row('A6', 'Smith |Γ| of 50+j50 Ω', '0.44721 ±1e-3', g, Math.abs(g - 1 / Math.sqrt(5)) < 1e-3);
    }));
    // A7. Johnson noise of 1 kΩ at 300 K: √(4kTR) = 4.070 nV/√Hz, within 0.5%
    out.push(safe('A7', 'Johnson noise 1 kΩ', '4.070 nV/√Hz ±0.5%', () => {
      const e = S.create(); e.load([{ id: 'R1', type: 'R', nodes: ['out', '0'], params: { R: 1000 } }]);
      const r = e.noise('out', 1000, 1000, 1); const nv = r.vnOut[0] * 1e9; const ex = Math.sqrt(4 * KB * T * 1000) * 1e9;
      return row('A7', 'Johnson noise 1 kΩ', '4.070 nV/√Hz ±0.5%', nv, Math.abs(nv - ex) / ex < 0.005);
    }));
    // A8. Zener 5.1 V clamp: 12 V through 1 kΩ, |V − 5.1| < 0.3 V
    out.push(safe('A8', 'Zener 5.1 V clamp', '5.10 ±0.3 V', () => {
      const e = S.create(); e.load([
        { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'dc', dc: 12 } },
        { id: 'R1', type: 'R', nodes: ['in', 'z'], params: { R: 1000 } },
        { id: 'D1', type: 'ZENER', nodes: ['0', 'z'], params: { Is: 1e-12, N: 1.5, Vz: 5.1 } }]);
      const v = e.op().v.z; return row('A8', 'Zener 5.1 V clamp', '5.10 ±0.3 V', v, Math.abs(v - 5.1) < 0.3);
    }));
    // A9. .MODEL parser: one NPN model with BF = 300
    out.push(safe('A9', '.MODEL parser', '1 model, NPN, BF = 300', () => {
      const m = S.parseLib('.MODEL TEST3904 NPN(BF=300 IS=6.734f)');
      const ok = Array.isArray(m) && m.length === 1 && String(m[0].type).toUpperCase() === 'NPN' && Number(m[0].params.BF) === 300;
      return row('A9', '.MODEL parser', '1 model, NPN, BF = 300', JSON.stringify(m).slice(0, 80), ok);
    }));
    // A10. 2D FDTD (60×40, Gaussian pulse amplitude 2 at (30,20), 120 steps): Courant S ≤ 1/√2, all finite, max|Ez| < 10
    out.push(safe('A10', 'FDTD stability', 'S ≤ 0.7071, finite, max|Ez| < 10', () => {
      const f = core.em.fdtd(60, 40); f.injectPulse(30, 20, 2.0); f.step(120);
      let fin = true, mx = 0; for (let i = 0; i < f.Ez.length; i++) { if (!Number.isFinite(f.Ez[i])) fin = false; mx = Math.max(mx, Math.abs(f.Ez[i])); }
      return row('A10', 'FDTD stability', 'S ≤ 0.7071, finite, max|Ez| < 10', `S=${f.courant}, max=${mx}`, fin && f.courant <= 0.7071 && mx < 10 && mx > 0);
    }));
    // A11. 2D thermal (50×32, ambient 25 °C, one 20 W/cell source at (25,16), 40 steps): finite, peak in (26, 185) °C
    out.push(safe('A11', 'Thermal PDE bounded', 'peak in (26, 185) °C', () => {
      const t = core.em.thermal(50, 32); t.heat(25, 16, 20.0); t.step(40);
      return row('A11', 'Thermal PDE bounded', 'peak in (26, 185) °C', t.peakTempC, Number.isFinite(t.peakTempC) && t.peakTempC > 26 && t.peakTempC < 185);
    }));
    // A12. 50 Ω microstrip, FR-4 (εr 4.4, h 0.21 mm, t 0.035 mm): |Z0 − 50| < 0.05 Ω and 0.2 < W < 0.8 mm
    out.push(safe('A12', '50 Ω microstrip width', '|Z0−50| < 0.05, 0.2 < W < 0.8 mm', () => {
      const s = core.stackup.solveWidth({ z0: 50, hMM: 0.21, tMM: 0.035, er: 4.4, topology: 'microstrip' });
      return row('A12', '50 Ω microstrip width', '|Z0−50| < 0.05, 0.2 < W < 0.8 mm', `W=${s.wMM} Z0=${s.z0}`, Math.abs(s.z0 - 50) < 0.05 && s.wMM > 0.2 && s.wMM < 0.8);
    }));
    // A13. Stripline needs a narrower 50 Ω trace than microstrip on the same stack (inner < outer)
    out.push(safe('A13', 'Stripline narrower than microstrip', 'W_strip < W_micro', () => {
      const a = core.stackup.solveWidth({ z0: 50, hMM: 0.21, tMM: 0.035, er: 4.4, topology: 'microstrip' });
      const b = core.stackup.solveWidth({ z0: 50, hMM: 0.21, tMM: 0.035, er: 4.4, topology: 'stripline' });
      return row('A13', 'Stripline narrower than microstrip', 'W_strip < W_micro', `${b.wMM} < ${a.wMM}`, b.wMM > 0 && b.wMM < a.wMM);
    }));
    // A14. Crosstalk falls with spacing and rises with parallel run length
    out.push(safe('A14', 'Crosstalk monotonic', 'XT(3,10) < XT(1,10), XT(1,2) < XT(1,10)', () => {
      const x = core.stackup.crosstalkDB; const a = x(1, 10), b = x(1, 2), c = x(3, 10);
      return row('A14', 'Crosstalk monotonic', 'XT(3,10) < XT(1,10), XT(1,2) < XT(1,10)', `${a},${b},${c}`, c < a && b < a && [a, b, c].every(Number.isFinite));
    }));
    return out;
  }
  if (typeof module !== 'undefined') module.exports = { runAnalytic };
  root.runAnalytic = runAnalytic;
})(typeof globalThis !== 'undefined' ? globalThis : this);
