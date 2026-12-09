'use strict';
const { readHtml, extractScriptById, sha256, appendResult } = require('./lib');

const EXPECTED_THREE_SHA = '9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2';

function checkThreeAndOffline(html) {
  const threeBody = extractScriptById(html, 'three-r128');
  const actualSha = sha256(threeBody);
  const hashOk = actualSha === EXPECTED_THREE_SHA;

  const coreBody = extractScriptById(html, 'winston-sim-core');
  const hasC3Create = coreBody.includes('function createWorld(seed, opts) {');
  const hasC3Rs = coreBody.includes('function rsDecode(');
  const hasC3Enc = coreBody.includes('function encodeSegmentToScrap(');
  const rsBeforeEnc = coreBody.indexOf('function rsDecode(') < coreBody.indexOf('function encodeSegmentToScrap(');

  // Strip three.min.js before scanning for external URLs (three.min.js has no runtime fetches, only license/URL strings if any)
  const withoutThree = html.replace(threeBody, '');
  const extUrls = withoutThree.match(/https?:\/\/[^\s"'<>)]+/g) || [];
  const noExtUrls = extUrls.length === 0;

  const titleMatch = html.match(/<title>([^<]+)<\/title>/);
  const verMatch = coreBody.match(/const WILSON_VERSION = '([^']+)';/);
  const versionConsistent = !!(titleMatch && verMatch && titleMatch[1].includes(verMatch[1]) && html.includes('>' + verMatch[1] + '<'));

  return {
    ok: hashOk && hasC3Create && hasC3Rs && hasC3Enc && rsBeforeEnc && noExtUrls && versionConsistent,
    actualSha, hashOk, hasC3Create, hasC3Rs, hasC3Enc, rsBeforeEnc, extUrlCount: extUrls.length, version: verMatch ? verMatch[1] : null, versionConsistent
  };
}

function run() {
  const html = readHtml();
  const baseline = checkThreeAndOffline(html);

  // Mutant 14: alter one byte of inlined Three.js in memory
  const threeBody = extractScriptById(html, 'three-r128');
  const mutatedThree = threeBody.slice(0, 100) + (threeBody[100] === 'a' ? 'b' : 'a') + threeBody.slice(101);
  const mutatedHtml = html.replace(threeBody, () => mutatedThree);
  const mutant = checkThreeAndOffline(mutatedHtml);
  const mutantKilled = baseline.ok && !mutant.hashOk;

  const res = appendResult({
    testId: '01-three-hash-and-offline',
    name: 'Three.js r128 byte-identical hash, zero external URLs, C3 declarations, version string',
    musts: ['M52', 'M53', 'M55', 'C3', 'C14'],
    passed: baseline.ok && mutantKilled,
    baselinePass: baseline.ok,
    mutantName: 'M14_three_js_one_byte_altered',
    mutantKilled,
    metrics: { baseline, mutantHashOk: mutant.hashOk, mutantSha: mutant.actualSha }
  });
  console.log('[01]', res.passed ? 'PASS' : 'FAIL', 'threeShaOk:', baseline.hashOk, 'extUrls:', baseline.extUrlCount, 'mutant14Killed:', mutantKilled);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
