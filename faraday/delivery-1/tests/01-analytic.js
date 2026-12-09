'use strict';
const assert = require('assert');
const { runWithMutant } = require('./lib/harness');

function run() {
  let allPass = true;

  allPass &= runWithMutant('A1_A2_divider_op', 'corrupt_R_conductance', FC => {
    const s = FC.spice.create();
    s.load([
      { id: 'V1', type: 'V', nodes: ['in', '0'], params: { dc: 10 } },
      { id: 'R1', type: 'R', nodes: ['in', 'mid'], params: { R: 1000 } },
      { id: 'R2', type: 'R', nodes: ['mid', '0'], params: { R: 1000 } }
    ]);
    const op = s.op();
    assert(Math.abs(op.v.mid - 5) < 1e-6, 'V(mid)=' + op.v.mid);
    assert(op.kclResidual < 1e-9, 'kcl=' + op.kclResidual);
    return `V(mid)=${op.v.mid}, kcl=${op.kclResidual}`;
  }, html => html.replace('addG(n[0], n[1], 1 / R);', 'addG(n[0], n[1], 1 / (R + (n[1] < 0 ? 500 : 0)));'));

  allPass &= runWithMutant('A3_rc_step_tran', 'wrong_cap_dt_factor', FC => {
    const s = FC.spice.create();
    s.load([
      { id: 'V1', type: 'V', nodes: ['in', '0'], params: { dc: 1 } },
      { id: 'R1', type: 'R', nodes: ['in', 'out'], params: { R: 1000 } },
      { id: 'C1', type: 'C', nodes: ['out', '0'], params: { C: 1e-6, ic: 0 } }
    ]);
    const tr = s.tran(1e-3, 201);
    const last = tr.v.out[200];
    const tgt = 1 - Math.exp(-1);
    assert(Math.abs(last - tgt) < 0.005, `last=${last} vs ${tgt}`);
    return `last=${last}`;
  }, html => html.replace('const geq = (2 * C) / dt;', 'const geq = (0.5 * C) / dt;'));

  allPass &= runWithMutant('A4_rlc_ac_resonance', 'drop_inductor_reactance', FC => {
    const s = FC.spice.create();
    s.load([
      { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'sine', amp: 1, freq: 1000 } },
      { id: 'L1', type: 'L', nodes: ['in', 'n1'], params: { L: 1e-3, Rs: 0.5 } },
      { id: 'C1', type: 'C', nodes: ['n1', 'out'], params: { C: 1e-6 } },
      { id: 'R1', type: 'R', nodes: ['out', '0'], params: { R: 10 } }
    ]);
    const ac = s.ac(500, 50000, 180);
    let mx = -1e9, fp = 0;
    for (let i = 0; i < ac.f.length; i++) if (ac.magDB.out[i] > mx) { mx = ac.magDB.out[i]; fp = ac.f[i]; }
    const f0 = 1 / (2 * Math.PI * Math.sqrt(1e-3 * 1e-6));
    assert(Math.abs(fp - f0) / f0 < 0.03, `fp=${fp} vs f0=${f0}`);
    return `fp=${fp.toFixed(1)}Hz`;
  }, html => html.replace('Ai[bRow * size + bRow] -= omega * L;', 'Ai[bRow * size + bRow] -= 0;'));

  allPass &= runWithMutant('A5_diode_shockley', 'wrong_VT', FC => {
    const s = FC.spice.create();
    s.load([
      { id: 'V1', type: 'V', nodes: ['in', '0'], params: { dc: 5 } },
      { id: 'R1', type: 'R', nodes: ['in', 'd'], params: { R: 1000 } },
      { id: 'D1', type: 'D', nodes: ['d', '0'], params: { Is: 1e-12, N: 1.5 } }
    ]);
    const op = s.op();
    const ir = (5 - op.v.d) / 1000;
    const id = 1e-12 * (Math.exp(op.v.d / (1.5 * 0.02585)) - 1);
    assert(Math.abs(ir - id) < 1e-7, `ir=${ir} id=${id}`);
    return `diff=${Math.abs(ir - id)}`;
  }, html => html.replace('const VT = 0.02585;', 'const VT = 0.05;'));

  allPass &= runWithMutant('A6_ac_gamma', 'wrong_ref_z0', FC => {
    const s = FC.spice.create();
    const L = 50 / (2 * Math.PI * 10000);
    s.load([
      { id: 'V1', type: 'V', nodes: ['in', '0'], params: { wave: 'sine', amp: 1, freq: 10000 } },
      { id: 'R1', type: 'R', nodes: ['in', 'n1'], params: { R: 50 } },
      { id: 'L1', type: 'L', nodes: ['n1', '0'], params: { L, Rs: 0 } }
    ]);
    const ac = s.ac(10000, 10000, 2);
    const g = Math.hypot(ac.gammaRe[0], ac.gammaIm[0]);
    const tgt = 1 / Math.sqrt(5);
    assert(Math.abs(g - tgt) < 1e-3, `|Gamma|=${g} vs ${tgt}`);
    return `|Gamma|=${g}`;
  }, html => html.replace('const nr = zr - 50, ni = zi;', 'const nr = zr - 75, ni = zi;'));

  allPass &= runWithMutant('A7_thermal_noise', 'wrong_4kT', FC => {
    const s = FC.spice.create();
    s.load([{ id: 'R1', type: 'R', nodes: ['out', '0'], params: { R: 1000 } }]);
    const nz = s.noise('out', 1000, 1000, 1);
    const tgt = Math.sqrt(4 * 1.380649e-23 * 300 * 1000);
    assert(Math.abs(nz.vnOut[0] - tgt) / tgt < 0.005, `vn=${nz.vnOut[0]} vs ${tgt}`);
    return `vn=${nz.vnOut[0]}`;
  }, html => html.replace('const si = (4 * K_BOLTZ * T_NOM) / R;', 'const si = (2 * K_BOLTZ * T_NOM) / R;'));

  allPass &= runWithMutant('A8_zener_clamp', 'disable_zener_rev', FC => {
    const s = FC.spice.create();
    s.load([
      { id: 'V1', type: 'V', nodes: ['in', '0'], params: { dc: 12 } },
      { id: 'R1', type: 'R', nodes: ['in', 'z'], params: { R: 1000 } },
      { id: 'Z1', type: 'ZENER', nodes: ['0', 'z'], params: { Vz: 5.1, Is: 1e-12, N: 1.5 } }
    ]);
    const op = s.op();
    assert(Math.abs(op.v.z - 5.1) < 0.3, `V(z)=${op.v.z}`);
    return `V(z)=${op.v.z}`;
  }, html => html.replace('if (vrev > Vz - 0.3) {', 'if (false) {'));

  allPass &= runWithMutant('A9_parseLib', 'break_parseLib', FC => {
    const m = FC.spice.parseLib('.MODEL TEST3904 NPN(BF=300 IS=6.734f)');
    assert(m.length === 1 && m[0].type === 'NPN' && m[0].params.BF === 300);
    return `BF=${m[0].params.BF}`;
  }, html => html.replace('const type = m[2].toUpperCase();', 'const type = "ERR";'));

  allPass &= runWithMutant('A10_fdtd_2d', 'zero_fdtd_step', FC => {
    const f = FC.em.fdtd(60, 40);
    f.injectPulse(30, 20, 2);
    f.step(120);
    let mx = 0, fin = true;
    for (let i = 0; i < f.Ez.length; i++) {
      if (!isFinite(f.Ez[i])) fin = false;
      const a = Math.abs(f.Ez[i]); if (a > mx) mx = a;
    }
    assert(f.courant <= 0.7071 && fin && mx > 0 && mx < 10, `mx=${mx}`);
    return `courant=${f.courant}, max|Ez|=${mx}`;
  }, html => html.replace('const courant = 0.5;', 'const courant = 0.99;'));

  allPass &= runWithMutant('A11_thermal_2d', 'zero_heat_scale', FC => {
    const th = FC.em.thermal(50, 32);
    th.heat(25, 16, 20);
    th.step(40);
    assert(isFinite(th.peakTempC) && th.peakTempC >= 26 && th.peakTempC <= 185, `peak=${th.peakTempC}`);
    return `peakTempC=${th.peakTempC}`;
  }, html => html.replace('const qScale = 0.55;', 'const qScale = 0;'));

  allPass &= runWithMutant('A12_A13_stackup_width', 'swap_stripline_microstrip', FC => {
    const ms = FC.stackup.solveWidth({ z0: 50, hMM: 0.21, tMM: 0.035, er: 4.4, topology: 'microstrip' });
    const sl = FC.stackup.solveWidth({ z0: 50, hMM: 0.21, tMM: 0.035, er: 4.4, topology: 'stripline' });
    assert(Math.abs(ms.z0 - 50) < 0.05 && ms.wMM > 0.2 && ms.wMM < 0.8);
    assert(sl.wMM < ms.wMM, `sl=${sl.wMM} >= ms=${ms.wMM}`);
    return `ms=${ms.wMM.toFixed(4)}mm, sl=${sl.wMM.toFixed(4)}mm`;
  }, html => html.replace("const fn = topo === 'stripline' ? striplineZ0 : microstripZ0;", "const fn = microstripZ0;"));

  allPass &= runWithMutant('A14_crosstalk', 'invert_crosstalk_spacing', FC => {
    const x1 = FC.stackup.crosstalkDB(1, 10);
    const x2 = FC.stackup.crosstalkDB(1, 2);
    const x3 = FC.stackup.crosstalkDB(3, 10);
    assert(x3 < x1 && x2 < x1, `x3=${x3}, x2=${x2}, x1=${x1}`);
    return `x(3,10)=${x3.toFixed(1)}, x(1,2)=${x2.toFixed(1)}, x(1,10)=${x1.toFixed(1)}`;
  }, html => html.replace('const kb = 1 / (1 + Math.pow(s / h, 2));', 'const kb = 0.5;'));

  return Boolean(allPass);
}

if (require.main === module) {
  process.exit(run() ? 0 : 1);
}
module.exports = { run };
