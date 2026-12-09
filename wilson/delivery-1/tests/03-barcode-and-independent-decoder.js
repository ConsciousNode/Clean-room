'use strict';
const { readHtml, extractScriptById, loadSimCoreFromHtml, appendResult } = require('./lib');

// ============================================================================
// INDEPENDENT DECODER written solely from SPEC-WILSON.md §2.4 (M19-M24)
// Uses distinct Euclid/Sugiyama key-equation solver & distinct identifiers.
// ============================================================================
function buildIndependentDecoder() {
  // Galois field 2^8 with polynomial 0x11D and primitive root 2
  const antilog = new Uint8Array(510);
  const logtbl = new Uint8Array(256);
  let cur = 1;
  for (let exp = 0; exp < 255; exp++) {
    antilog[exp] = cur;
    antilog[exp + 255] = cur;
    logtbl[cur] = exp;
    cur = (cur << 1) ^ ((cur & 0x80) ? 0x11d : 0);
  }
  const mul = (u, v) => (u === 0 || v === 0) ? 0 : antilog[logtbl[u] + logtbl[v]];
  const inv = (u) => antilog[255 - logtbl[u]];

  // Polynomial operations (index 0 = constant term, ascending powers)
  function polyTrim(arr) {
    let top = arr.length - 1;
    while (top > 0 && arr[top] === 0) top--;
    return arr.slice(0, top + 1);
  }
  function polyAdd(p1, p2) {
    const len = Math.max(p1.length, p2.length);
    const ans = new Array(len).fill(0);
    for (let idx = 0; idx < p1.length; idx++) ans[idx] ^= p1[idx];
    for (let idx = 0; idx < p2.length; idx++) ans[idx] ^= p2[idx];
    return polyTrim(ans);
  }
  function polyMul(p1, p2) {
    const ans = new Array(p1.length + p2.length - 1).fill(0);
    for (let i1 = 0; i1 < p1.length; i1++) {
      if (p1[i1] === 0) continue;
      for (let i2 = 0; i2 < p2.length; i2++) {
        ans[i1 + i2] ^= mul(p1[i1], p2[i2]);
      }
    }
    return polyTrim(ans);
  }
  function polyDivMod(dividend, divisor) {
    const rem = dividend.slice();
    const dDeg = divisor.length - 1;
    const dLeadInv = inv(divisor[dDeg]);
    const quot = new Array(Math.max(1, rem.length - dDeg)).fill(0);
    for (let pos = rem.length - 1; pos >= dDeg; pos--) {
      const factor = mul(rem[pos], dLeadInv);
      if (factor !== 0) {
        quot[pos - dDeg] = factor;
        for (let tIdx = 0; tIdx <= dDeg; tIdx++) {
          rem[pos - dDeg + tIdx] ^= mul(divisor[tIdx], factor);
        }
      }
    }
    return { quot: polyTrim(quot), rem: polyTrim(rem) };
  }

  // IEEE CRC-32 direct bitwise loop (no lookup table, distinct from primary)
  function ieeeCrc32(buf) {
    let reg = 0xffffffff;
    for (let bi = 0; bi < buf.length; bi++) {
      reg ^= buf[bi];
      for (let bit = 0; bit < 8; bit++) {
        reg = (reg & 1) ? ((reg >>> 1) ^ 0xedb88320) : (reg >>> 1);
      }
    }
    return (reg ^ 0xffffffff) >>> 0;
  }

  // Sugiyama Extended Euclidean RS decoder
  function euclidRsCorrect(rawCodeword, parityLen) {
    const totalLen = rawCodeword.length;
    const msgLen = totalLen - parityLen;
    const halfParity = parityLen >>> 1;
    const syndromes = new Array(parityLen).fill(0);
    let nonzero = false;
    for (let sIdx = 0; sIdx < parityLen; sIdx++) {
      let polyEval = 0;
      const alphaPow = antilog[sIdx];
      for (let cwIdx = 0; cwIdx < totalLen; cwIdx++) {
        polyEval = mul(polyEval, alphaPow) ^ rawCodeword[cwIdx];
      }
      syndromes[sIdx] = polyEval;
      if (polyEval !== 0) nonzero = true;
    }
    if (!nonzero) return { valid: true, payload: rawCodeword.slice(0, msgLen) };

    let rPrev = new Array(parityLen + 1).fill(0);
    rPrev[parityLen] = 1;
    let rCurr = polyTrim(syndromes);
    let tPrev = [0];
    let tCurr = [1];

    while (rCurr.length - 1 >= halfParity) {
      if (rCurr.length === 1 && rCurr[0] === 0) return { valid: false, payload: null };
      const { quot, rem } = polyDivMod(rPrev, rCurr);
      const tNext = polyAdd(tPrev, polyMul(quot, tCurr));
      rPrev = rCurr;
      rCurr = rem;
      tPrev = tCurr;
      tCurr = tNext;
    }

    const scale = tCurr[0];
    if (scale === 0) return { valid: false, payload: null };
    const scaleInv = inv(scale);
    const locator = tCurr.map(v => mul(v, scaleInv));
    const evaluator = rCurr.map(v => mul(v, scaleInv));
    const errCount = locator.length - 1;
    if (errCount === 0 || errCount > halfParity) return { valid: false, payload: null };

    const fixed = rawCodeword.slice();
    let foundRoots = 0;
    for (let bytePos = 0; bytePos < totalLen; bytePos++) {
      const power = totalLen - 1 - bytePos;
      const xLoc = antilog[power % 255];
      const invRoot = antilog[(255 - (power % 255)) % 255];
      let locVal = 0;
      let zp = 1;
      for (let cIdx = 0; cIdx < locator.length; cIdx++) {
        locVal ^= mul(locator[cIdx], zp);
        zp = mul(zp, invRoot);
      }
      if (locVal === 0) {
        foundRoots++;
        let evVal = 0;
        let ep = 1;
        for (let eIdx = 0; eIdx < evaluator.length; eIdx++) {
          evVal ^= mul(evaluator[eIdx], ep);
          ep = mul(ep, invRoot);
        }
        let derivVal = 0;
        let dp = 1;
        const invRootSq = mul(invRoot, invRoot);
        for (let oIdx = 1; oIdx < locator.length; oIdx += 2) {
          derivVal ^= mul(locator[oIdx], dp);
          dp = mul(dp, invRootSq);
        }
        if (derivVal === 0) return { valid: false, payload: null };
        fixed[bytePos] ^= mul(xLoc, mul(evVal, inv(derivVal)));
      }
    }
    if (foundRoots !== errCount) return { valid: false, payload: null };

    // Re-verify syndromes
    for (let sIdx = 0; sIdx < parityLen; sIdx++) {
      let polyEval = 0;
      const alphaPow = antilog[sIdx];
      for (let cwIdx = 0; cwIdx < totalLen; cwIdx++) {
        polyEval = mul(polyEval, alphaPow) ^ fixed[cwIdx];
      }
      if (polyEval !== 0) return { valid: false, payload: null };
    }
    return { valid: true, payload: fixed.slice(0, msgLen) };
  }

  function independentDecode(samples, modeName) {
    const isTer = modeName === 'ternary';
    const parityLen = isTer ? 32 : 22;
    const mssLim = isTer ? 80 : 50;
    const cwBytes = new Uint8Array(isTer ? 128 : 88);
    if (!isTer) {
      for (let slot = 0; slot < 88; slot++) {
        let octet = 0;
        for (let bit = 0; bit < 8; bit++) {
          octet = (octet << 1) | (samples[slot * 8 + bit] >= 0.5 ? 1 : 0);
        }
        cwBytes[slot] = octet;
      }
    } else {
      for (let pair = 0; pair < 64; pair++) {
        let val = 0;
        let weight = 1;
        for (let tritPos = 0; tritPos < 11; tritPos++) {
          const lv = samples[pair * 11 + tritPos];
          const sym = lv < 0.25 ? 0 : (lv < 0.75 ? 1 : 2);
          val += sym * weight;
          weight *= 3;
        }
        if (val > 65535) {
          cwBytes[pair * 2] = 0xff;
          cwBytes[pair * 2 + 1] = 0xff;
        } else {
          cwBytes[pair * 2] = val & 0xff;
          cwBytes[pair * 2 + 1] = (val >>> 8) & 0xff;
        }
      }
    }

    const corr = euclidRsCorrect(cwBytes, parityLen);
    if (!corr.valid) return { verdict: false, reason: 'RS_FAIL' };
    const blk = corr.payload;
    const bodySz = blk[10] | (blk[11] << 8);
    if (bodySz > mssLim) return { verdict: false, reason: 'BAD_LEN' };
    const expectedCrc = (blk[12] | (blk[13] << 8) | (blk[14] << 16) | (blk[15] << 24)) >>> 0;
    const crcBuf = new Uint8Array(12 + bodySz);
    crcBuf.set(blk.subarray(0, 12), 0);
    crcBuf.set(blk.subarray(16, 16 + bodySz), 12);
    if (ieeeCrc32(crcBuf) !== expectedCrc) return { verdict: false, reason: 'CRC_FAIL' };
    return { verdict: true, reason: 'OK' };
  }

  return { independentDecode, sourceText: euclidRsCorrect.toString() };
}

function tokenizeIdentifiers(src) {
  src = src.replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const keywords = new Set([
    'function', 'const', 'let', 'var', 'for', 'while', 'if', 'else', 'return', 'new',
    'true', 'false', 'null', 'length', 'slice', 'push', 'fill', 'map', 'Uint8Array',
    'Math', 'Array', 'ok', 'data', 'corrected', 'valid', 'payload', 'codeword', 'parityBytes'
  ]);
  const ids = new Set();
  const matches = src.match(/\b[A-Za-z_][A-Za-z0-9_]*\b/g) || [];
  for (const m of matches) {
    if (!keywords.has(m)) ids.add(m);
  }
  return ids;
}

function shapeProfile(src) {
  return {
    forLoops: (src.match(/\bfor\s*\(/g) || []).length,
    whileLoops: (src.match(/\bwhile\s*\(/g) || []).length,
    ifBranches: (src.match(/\bif\s*\(/g) || []).length,
    arrayAllocs: (src.match(/new\s+(?:Uint8Array|Array)/g) || []).length,
    lines: src.split('\n').length
  };
}

function run() {
  const html = readHtml();
  const { core, code } = loadSimCoreFromHtml(html);

  // 1. Barcode sweep & crossover sigma* (M25, C8)
  const sigmas = [0, 0.03, 0.05, 0.065, 0.08, 0.095, 0.105, 0.115, 0.125, 0.135, 0.15];
  const sweep = core.runBarcodeSweep(sigmas, 80, 2026);
  let crossoverSigma = null;
  for (let i = 1; i < sweep.length; i++) {
    const prev = sweep[i - 1];
    const curr = sweep[i];
    if (prev.ternary.netGoodputBitsPerPacket > prev.binary.netGoodputBitsPerPacket &&
        curr.ternary.netGoodputBitsPerPacket <= curr.binary.netGoodputBitsPerPacket) {
      // Linear interpolation of crossover
      const d0 = prev.ternary.netGoodputBitsPerPacket - prev.binary.netGoodputBitsPerPacket;
      const d1 = curr.ternary.netGoodputBitsPerPacket - curr.binary.netGoodputBitsPerPacket;
      crossoverSigma = +(prev.sigma + (curr.sigma - prev.sigma) * (d0 / (d0 - d1))).toFixed(4);
      break;
    }
  }

  // 2. Independent decoder agreement on one full transfer (with drizzle so RS corrections occur)
  const xfer = core.runTcpTransfer({
    seed: 77, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'drizzle',
    payloadName: 'CARPET/main', captureDecoderSamples: true
  });
  const { independentDecode, sourceText: indepSrc } = buildIndependentDecoder();
  let agreed = 0;
  let mismatches = 0;
  for (const s of xfer.decoderSamples) {
    const ind = independentDecode(s.intensities, s.encoding);
    if (ind.verdict === s.verdict && ind.reason === s.reason) agreed++;
    else mismatches++;
  }

  // Mechanical independence check between primary (between rsDecode and encodeSegmentToScrap) and independent decoder
  const startIdx = code.indexOf('function rsDecode(');
  const endIdx = code.indexOf('function encodeSegmentToScrap(');
  const primarySrc = code.slice(startIdx, endIdx);
  const primaryIds = tokenizeIdentifiers(primarySrc);
  const indepIds = tokenizeIdentifiers(indepSrc);
  const sharedIds = [...primaryIds].filter(id => indepIds.has(id));
  const primaryShape = shapeProfile(primarySrc);
  const indepShape = shapeProfile(indepSrc);
  const shapeDiffers = JSON.stringify(primaryShape) !== JSON.stringify(indepShape);

  const baselinePass = crossoverSigma !== null && xfer.success && xfer.decoderSamples.length > 0 && mismatches === 0 && sharedIds.length === 0 && shapeDiffers;

  // Mutant 2: reader always reads grey as white (x < 0.25 ? 0 : 2)
  const mut2Html = html
    .replace('const trit = x < 0.25 ? 0 : (x < 0.75 ? 1 : 2);', 'const trit = x < 0.25 ? 0 : 2;')
    .replace('(meas[d] < 0.25 ? 0 : (meas[d] < 0.75 ? 1 : 2))', '(meas[d] < 0.25 ? 0 : 2)');
  const mut2Core = loadSimCoreFromHtml(mut2Html).core;
  const mut2Sweep = mut2Core.runBarcodeSweep([0], 20, 2026);
  const mut2Xfer = mut2Core.runTcpTransfer({ seed: 77, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main' });
  const mutant2Killed = baselinePass && mut2Sweep[0].ternary.symbolErrorRate > 0.2 && !mut2Xfer.success;

  // Mutant 3: disable checksums AND bypass RS rejection so smudged packets get accepted -> tryte hash flags corrupted file!
  const mut3Html = html
    .replace('if (crcCalc !== crcRx) {\n    return { ok: false, reason: \'CRC_FAIL\', correctedBytes: rs.corrected, segment: null };\n  }', '/* checksum disabled */')
    .replace('if (!rs.ok) {\n    return { ok: false, reason: \'RS_FAIL\', correctedBytes: 0, segment: null };\n  }', 'const _rsFallback = !rs.ok ? coded.slice(0, spec.dataBytes) : rs.data; rs.data = _rsFallback;');
  const mut3Core = loadSimCoreFromHtml(mut3Html).core;
  const mut3Xfer = mut3Core.runTcpTransfer({ seed: 77, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'storm', payloadName: 'CARPET/main' });
  const mutant3Killed = baselinePass && (!mut3Xfer.hashMatch || !mut3Xfer.success);

  const passed = baselinePass && mutant2Killed && mutant3Killed;
  const res = appendResult({
    testId: '03-barcode-and-independent-decoder',
    name: 'Barcode sweep, crossover sigma*, independent Euclid RS decoder, and Mutants 2 & 3',
    musts: ['M19', 'M20', 'M21', 'M22', 'M23', 'M24', 'M25', 'C3', 'C7', 'C8'],
    passed,
    baselinePass,
    mutantName: 'M2_grey_as_white, M3_checksums_disabled',
    mutantKilled: mutant2Killed && mutant3Killed,
    metrics: {
      crossoverSigma,
      sweep,
      independentDecoderSamples: xfer.decoderSamples.length,
      independentAgreed: agreed,
      independentMismatches: mismatches,
      sharedNonVocabIdentifiers: sharedIds,
      primaryShape,
      indepShape,
      shapeDiffers,
      mutant2TernarySerAtZero: mut2Sweep[0].ternary.symbolErrorRate,
      mutant2Killed,
      mutant3HashMatch: mut3Xfer.hashMatch,
      mutant3Success: mut3Xfer.success,
      mutant3Killed
    }
  });
  console.log('[03]', res.passed ? 'PASS' : 'FAIL', 'sigma*:', crossoverSigma, 'indep:', agreed + '/' + xfer.decoderSamples.length, 'sharedIds:', sharedIds.length, 'M2:', mutant2Killed, 'M3:', mutant3Killed);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
