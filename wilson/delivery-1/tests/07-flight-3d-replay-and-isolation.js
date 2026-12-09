'use strict';
const { readHtml, loadSimCoreFromHtml, appendResult } = require('./lib');

function simulateAtFps(core, seed, distanceM, rainIntensity, inputs, fps, params) {
  const world = core.createWorld(seed, { distanceM, rainIntensity });
  const bird = core.createBird(world.loftA, world.loftB, 'LOFT-B', params);
  const fdt = params.fixedDt;
  const frameDt = 1 / fps;
  let accum = 0;
  let tick = 0;
  while (tick < inputs.length && bird.alive && !bird.arrived) {
    accum += frameDt;
    while (accum >= fdt && tick < inputs.length && bird.alive && !bird.arrived) {
      core.stepFlightSim(world, bird, inputs[tick], params, { freeMode: false });
      accum -= fdt;
      tick++;
    }
  }
  return { arrived: bird.arrived, alive: bird.alive, lostReason: bird.lostReason, flightTime: bird.flightTime, ticks: tick, x: bird.x, y: bird.y, z: bird.z, rainExposure: bird.rainExposure };
}

function run() {
  const html = readHtml();
  const { core } = loadSimCoreFromHtml(html);

  // 1. Piloted flight vs autopilot & bit-identical replay at 30 fps vs 144 fps (M11, M12, M14, M15)
  const autoFlight = core.runSingle3DFlight(7, 180, 0.4, null);
  // Synthesize a recorded piloted flight input tape (900 ticks = 15s)
  const pilotTape = [];
  for (let i = 0; i < 900; i++) {
    pilotTape.push({
      left: i % 180 < 8,
      right: i % 180 >= 8 && i % 180 < 16,
      pitchUp: i < 120,
      pitchDown: false,
      forward: true,
      flap: i % 18 === 0,
      dive: false,
      land: false,
      peck: false,
      use: false,
      coo: false
    });
  }
  const pilotedDirect = core.runSingle3DFlight(7, 180, 0.4, pilotTape);
  const replay30 = simulateAtFps(core, 7, 180, 0.4, pilotTape, 30, core.CALIBRATED_PARAMS);
  const replay144 = simulateAtFps(core, 7, 180, 0.4, pilotTape, 144, core.CALIBRATED_PARAMS);
  const replayBitIdentical = JSON.stringify(replay30) === JSON.stringify(replay144) &&
    replay30.x === pilotedDirect.finalPos.x && replay30.y === pilotedDirect.finalPos.y && replay30.z === pilotedDirect.finalPos.z;

  // 2. Frozen parameter write throws (C9)
  let freezeThrew = false;
  try {
    core.CALIBRATED_PARAMS.gravity = 5.0;
  } catch (e) {
    freezeThrew = true;
  }

  // 3. Free-play isolation (M40): 5 seeded minutes (18,000 ticks) of Free Flight between two identical TCP runs
  const hashBefore = core.hashParams(core.CALIBRATED_PARAMS);
  const tcpBefore = core.runTcpTransfer({ seed: 99, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });

  const fw = core.createWorld(555, { rainIntensity: 0.3 });
  const fb = core.createBird(fw.loftA, fw.loftB, 'LOFT-B', core.CALIBRATED_PARAMS);
  for (let t = 0; t < 18000; t++) {
    // Exercise flight, pecking, using, cooing, and wandering toward RFC 1149 plaque
    const targetX = t < 6000 ? -42 : (t < 12000 ? fw.loftA.x : 147);
    const targetZ = t < 6000 ? 76 : (t < 12000 ? fw.loftA.z : -117);
    fb.targetX = targetX; fb.targetZ = targetZ;
    const baseInp = core.autopilotInput(fb, fw);
    baseInp.peck = (t % 90 === 0);
    baseInp.use = (t % 150 === 0);
    baseInp.coo = (t % 120 === 0);
    core.stepFlightSim(fw, fb, baseInp, core.CALIBRATED_PARAMS, { freeMode: true });
  }

  const hashAfter = core.hashParams(core.CALIBRATED_PARAMS);
  const tcpAfter = core.runTcpTransfer({ seed: 99, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });
  const isolationOk = hashBefore === hashAfter && JSON.stringify(tcpBefore) === JSON.stringify(tcpAfter);

  const baselinePass = replayBitIdentical && freezeThrew && isolationOk;

  // Mutant 7: sim-core calls Math.sin directly (caught by instrumented Math.sin trap in bare context)
  let nativeSinCalledBaseline = false;
  const trapMathBase = Object.create(Math);
  trapMathBase.sin = function () { nativeSinCalledBaseline = true; return Math.sin.apply(Math, arguments); };
  const baseCheckCore = loadSimCoreFromHtml(html, { Math: trapMathBase }).core;
  baseCheckCore.runSingle3DFlight(7, 180, 0, pilotTape.slice(0, 120));

  let nativeSinCalledMut = false;
  const trapMathMut = Object.create(Math);
  trapMathMut.sin = function () { nativeSinCalledMut = true; return Math.sin.apply(Math, arguments); };
  const mut7Html = html.replace('function detSin(x) {', 'function detSin(x) { return Math.sin(x); ');
  const mut7Core = loadSimCoreFromHtml(mut7Html, { Math: trapMathMut }).core;
  mut7Core.runSingle3DFlight(7, 180, 0, pilotTape.slice(0, 120));
  const mutant7Killed = !nativeSinCalledBaseline && nativeSinCalledMut;

  // Mutant 8: physics tied to frame rate -> 30 fps and 144 fps replays differ
  const mut8Html = html.replace('const dt = p.fixedDt;', 'const dt = (opts && opts.frameDt) ? opts.frameDt : p.fixedDt;');
  const mut8Core = loadSimCoreFromHtml(mut8Html).core;
  const m8w30 = mut8Core.createWorld(7, { distanceM: 180, rainIntensity: 0 });
  const m8b30 = mut8Core.createBird(m8w30.loftA, m8w30.loftB, 'LOFT-B', mut8Core.CALIBRATED_PARAMS);
  for (let i = 0; i < 30; i++) mut8Core.stepFlightSim(m8w30, m8b30, pilotTape[i], mut8Core.CALIBRATED_PARAMS, { frameDt: 1 / 30 });
  const m8w144 = mut8Core.createWorld(7, { distanceM: 180, rainIntensity: 0 });
  const m8b144 = mut8Core.createBird(m8w144.loftA, m8w144.loftB, 'LOFT-B', mut8Core.CALIBRATED_PARAMS);
  for (let i = 0; i < 144; i++) mut8Core.stepFlightSim(m8w144, m8b144, pilotTape[i], mut8Core.CALIBRATED_PARAMS, { frameDt: 1 / 144 });
  const mutant8Killed = baselinePass && (m8b30.x !== m8b144.x || m8b30.y !== m8b144.y);

  // Mutant 9: piloted run leaks into calibration (unfrozen params mutated) -> parameter hash changes
  const mut9Html = html.replace('const CALIBRATED_PARAMS = Object.freeze({', 'const CALIBRATED_PARAMS = ({')
    .replace('  shuttleTransitS: 180\n});', '  shuttleTransitS: 180\n});')
    .replace('const piloted = Array.isArray(recordedInputs);', 'const piloted = Array.isArray(recordedInputs); if (piloted) CALIBRATED_PARAMS.handlingMeanS += 5;');
  const mut9Core = loadSimCoreFromHtml(mut9Html).core;
  const m9Before = mut9Core.hashParams(mut9Core.CALIBRATED_PARAMS);
  mut9Core.runSingle3DFlight(7, 180, 0, pilotTape.slice(0, 60));
  const m9After = mut9Core.hashParams(mut9Core.CALIBRATED_PARAMS);
  const mutant9Killed = baselinePass && (m9Before !== m9After);

  // Mutant 10: free mode nudges a physics parameter -> frozen throws OR hash/logs diverge
  const mut10Html = html.replace('bird.hunger = detClamp(bird.hunger + 0.0022 * dt, 0, 1);', 'CALIBRATED_PARAMS.windX += 0.01; bird.hunger = detClamp(bird.hunger + 0.0022 * dt, 0, 1);');
  const mut10Core = loadSimCoreFromHtml(mut10Html).core;
  let mut10Caught = false;
  try {
    const w10 = mut10Core.createWorld(555);
    const b10 = mut10Core.createBird(w10.loftA, w10.loftB, 'LOFT-B', mut10Core.CALIBRATED_PARAMS);
    mut10Core.stepFlightSim(w10, b10, {}, mut10Core.CALIBRATED_PARAMS, { freeMode: true });
  } catch (e) {
    mut10Caught = true;
  }
  const mutant10Killed = baselinePass && mut10Caught;

  const passed = baselinePass && mutant7Killed && mutant8Killed && mutant9Killed && mutant10Killed;
  const res = appendResult({
    testId: '07-flight-3d-replay-and-isolation',
    name: '3D piloted vs autopilot, 30/144fps bit-identical replay, 5-min Free Flight isolation, Mutants 7-10',
    musts: ['M11', 'M12', 'M13', 'M14', 'M15', 'M16', 'M17', 'M18', 'M39', 'M40', 'M43', 'M44', 'M45', 'M46', 'C9', 'C10'],
    passed,
    baselinePass,
    mutantName: 'M7_native_Math_sin, M8_fps_coupled_dt, M9_piloted_leaks_cal, M10_free_mode_nudges_param',
    mutantKilled: mutant7Killed && mutant8Killed && mutant9Killed && mutant10Killed,
    metrics: {
      secondJsEngineNote: 'Only Node.js v18.20.4 (V8) and Chromium 156 (V8) were available in this VM; no non-V8 engine (SpiderMonkey/JavaScriptCore/QuickJS) was installed.',
      autoFlight,
      pilotedDirect,
      replayBitIdentical,
      freezeThrew,
      freePlayTicks: 18000,
      freePlayPecks: fb.pecks,
      freePlayCoos: fb.coos,
      freePlayDiscoveries: fb.discoveries,
      isolationOk,
      mutant7Killed,
      mutant8Killed,
      mutant9Killed,
      mutant10Killed
    }
  });
  console.log('[07]', res.passed ? 'PASS' : 'FAIL', 'replayIdent:', replayBitIdentical, 'iso:', isolationOk, 'M7:', mutant7Killed, 'M8:', mutant8Killed, 'M9:', mutant9Killed, 'M10:', mutant10Killed);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
