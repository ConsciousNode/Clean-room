'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const OUT_DIR = path.resolve(__dirname, '../..');
const HTML_PATH = path.join(OUT_DIR, 'faraday.html');
const RESULTS_PATH = path.join(OUT_DIR, 'results.jsonl');

function sha256(bufOrStr) {
  return crypto.createHash('sha256').update(bufOrStr).digest('hex');
}

function extractCore(html) {
  const m = html.match(/<script id="faraday-core">([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Could not find <script id="faraday-core"> in faraday.html');
  return m[1];
}

function loadCore(mutatorFn) {
  let html = fs.readFileSync(HTML_PATH, 'utf8');
  if (mutatorFn) html = mutatorFn(html);
  const coreSrc = extractCore(html);
  const sandbox = {
    console, Math, Uint8Array, Int8Array, Uint16Array, Int16Array, Uint32Array, Int32Array,
    Float32Array, Float64Array, DataView, ArrayBuffer, Map, Set, WeakMap, Object, Array,
    JSON, Error, TypeError, RangeError, Number, String, Boolean, Symbol, Infinity, NaN,
    isNaN, isFinite, parseInt, parseFloat, Date
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(coreSrc, sandbox);
  return sandbox.FaradayCore;
}

function recordResult(entry) {
  const htmlHash = sha256(fs.readFileSync(HTML_PATH));
  const row = Object.assign({
    timestamp: new Date().toISOString(),
    faradaySha256: htmlHash,
    nodeVersion: process.version
  }, entry);
  fs.appendFileSync(RESULTS_PATH, JSON.stringify(row) + '\n', 'utf8');
}

function runWithMutant(name, mutantName, checkFn, mutatorFn) {
  let basePass = false, baseDetail = '';
  try {
    const fcBase = loadCore(null);
    baseDetail = checkFn(fcBase);
    basePass = true;
  } catch (e) {
    baseDetail = e.message;
  }

  let mutantKilled = false, mutDetail = '';
  if (basePass) {
    try {
      const fcMut = loadCore(mutatorFn);
      checkFn(fcMut);
      mutantKilled = false;
      mutDetail = 'Mutant survived';
    } catch (e) {
      mutantKilled = true;
      mutDetail = 'Killed: ' + e.message;
    }
  } else {
    mutDetail = 'Baseline failed; mutant not credited';
  }

  const pass = basePass && mutantKilled;
  recordResult({
    test: name,
    pass,
    baselinePass: basePass,
    baselineDetail: baseDetail,
    mutant: mutantName,
    mutantKilled,
    mutantDetail: mutDetail
  });
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name} [baseline: ${basePass ? 'OK' : 'FAIL'}, mutant(${mutantName}): ${mutantKilled ? 'KILLED' : 'SURVIVED'}]`);
  return pass;
}

module.exports = {
  OUT_DIR, HTML_PATH, RESULTS_PATH,
  sha256, loadCore, recordResult, runWithMutant
};
