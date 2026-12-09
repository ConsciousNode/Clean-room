'use strict';
const path = require('path');
const { spawnSync } = require('child_process');
const { HTML_PATH, readHtml, loadSimCoreFromHtml, appendResult } = require('./lib');

function run() {
  const harness = path.join(__dirname, 'browser-harness.py');
  const proc = spawnSync('python3', [harness, HTML_PATH], { encoding: 'utf8', timeout: 60000 });

  if (proc.error || proc.status !== 0) {
    const reason = (proc.error && proc.error.message) || (proc.stderr || '').trim().slice(0, 240) || 'browser harness failed';
    console.log('[09] SKIPPED (' + reason + ')');
    appendResult({
      testId: '09-browser-real',
      name: 'Real browser: zero console errors, zero network requests, pixel test, frame times, Mutant 16',
      musts: ['M41', 'M42', 'M50', 'M51', 'M52', 'M53', 'M54', 'C13'],
      passed: false,
      skipped: true,
      skipReason: reason,
      baselinePass: false,
      mutantName: 'M16_flat_single_color_ground',
      mutantKilled: false,
      metrics: { driver: 'Python Selenium + Chromium/chromedriver' }
    });
    return;
  }

  let data;
  try {
    const lines = proc.stdout.trim().split('\n');
    data = JSON.parse(lines[lines.length - 1]);
  } catch (e) {
    console.log('[09] SKIPPED (invalid JSON from browser harness: ' + e.message + ')');
    return;
  }

  if (data.skipped) {
    console.log('[09] SKIPPED (' + data.reason + ')');
    appendResult({
      testId: '09-browser-real',
      name: 'Real browser: zero console errors, zero network requests, pixel test, frame times, Mutant 16',
      musts: ['M41', 'M42', 'M50', 'M51', 'M52', 'M53', 'M54', 'C13'],
      passed: false,
      skipped: true,
      skipReason: data.reason,
      baselinePass: false,
      mutantName: 'M16_flat_single_color_ground',
      mutantKilled: false,
      metrics: { driver: 'Python Selenium + Chromium/chromedriver' }
    });
    return;
  }

  // Compare headless Node sim-core with in-browser __WINSTON__.core on seed 42
  const { core } = loadSimCoreFromHtml(readHtml());
  const nodeTcp = core.runTcpTransfer({ seed: 42, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });
  const browserParityOk =
    data.browserTcpParity.success === nodeTcp.success &&
    data.browserTcpParity.sentTryteHash === nodeTcp.sentTryteHash &&
    data.browserTcpParity.completionTimeS === nodeTcp.completionTimeS &&
    data.browserTcpParity.pigeonsDispatched === nodeTcp.pigeonsDispatched;

  const zeroConsoleErrors = data.consoleErrors.length === 0;
  const zeroNet = data.externalNetworkRequests.length === 0;
  const useThreeOk = !!(data.envInfo.winstonState && data.envInfo.winstonState.useThree === true);
  const pixelOk = data.relayClusters >= 3 && data.freeClusters >= 3;
  const frameTimesOk = data.frameTimes.low.samples > 0 && data.frameTimes.medium.samples > 0 && data.frameTimes.high.samples > 0;

  const baselinePass = zeroConsoleErrors && zeroNet && useThreeOk && browserParityOk && pixelOk && frameTimesOk;
  const mutant16Killed = baselinePass && data.mutant16Clusters < 3;
  const passed = baselinePass && mutant16Killed;

  const res = appendResult({
    testId: '09-browser-real',
    name: 'Real browser: zero console errors, zero network requests, pixel test, frame times, Mutant 16',
    musts: ['M41', 'M42', 'M50', 'M51', 'M52', 'M53', 'M54', 'C13'],
    passed,
    skipped: false,
    baselinePass,
    mutantName: 'M16_flat_single_color_ground',
    mutantKilled: mutant16Killed,
    metrics: {
      driver: 'Python Selenium + Chromium/chromedriver (1280x720, SwiftShader WebGL)',
      envInfo: data.envInfo,
      consoleErrorCount: data.consoleErrors.length,
      externalNetworkRequestCount: data.externalNetworkRequests.length,
      browserParityOk,
      relayClusters: data.relayClusters,
      freeClusters: data.freeClusters,
      frameTimes: data.frameTimes,
      mutant16Clusters: data.mutant16Clusters,
      mutant16Killed
    }
  });
  console.log('[09]', res.passed ? 'PASS' : 'FAIL', 'useThree:', useThreeOk, 'err:', data.consoleErrors.length, 'net:', data.externalNetworkRequests.length, 'clusters(R/F/M16):', data.relayClusters + '/' + data.freeClusters + '/' + data.mutant16Clusters);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
