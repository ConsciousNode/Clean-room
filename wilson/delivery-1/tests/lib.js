'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const DELIVERY_DIR = path.resolve(__dirname, '..');
const HTML_PATH = path.join(DELIVERY_DIR, 'wilson.html');
const RESULTS_PATH = path.join(DELIVERY_DIR, 'results.jsonl');
const SPOILERS_PATH = path.join(DELIVERY_DIR, 'SPOILERS.md');

function sha256(bufOrStr) {
  return crypto.createHash('sha256').update(bufOrStr).digest('hex');
}

function readHtml() {
  return fs.readFileSync(HTML_PATH, 'utf8');
}

function extractScriptById(html, id) {
  const re = new RegExp('<script\\s+id="' + id + '"[^>]*>([\\s\\S]*?)<\\/script>');
  const m = html.match(re);
  if (!m) throw new Error('Missing script #' + id);
  return m[1];
}

function loadSimCoreFromHtml(html, extraGlobals) {
  const code = extractScriptById(html, 'winston-sim-core');
  // C1 bare context: ONLY the 21 specified globals
  const sandbox = {
    console, Math, Uint8Array, Uint32Array, Int16Array, Float64Array,
    DataView, ArrayBuffer, Map, Set, Object, Array, JSON, Error,
    Number, String, Boolean, Infinity, NaN, isNaN
  };
  if (extraGlobals) Object.assign(sandbox, extraGlobals);
  sandbox.globalThis = sandbox;
  vm.runInNewContext(code, sandbox, { filename: 'winston-sim-core.js' });
  return { core: sandbox.__WINSTON_CORE__, code };
}

function getInputsSha() {
  const html = readHtml();
  const three = extractScriptById(html, 'three-r128');
  return {
    wilsonSha256: sha256(html),
    threeSha256: sha256(three)
  };
}

function appendResult(record) {
  const hashes = getInputsSha();
  const full = Object.assign({
    timestamp: new Date().toISOString(),
    nodeVersion: process.version,
    wilsonSha256: hashes.wilsonSha256,
    inputsSha256: {
      threeMinJs: hashes.threeSha256,
      payloadsJson: 'b82fe59342207269f2e49550a37b5154635c8c5383702adb59ce86cc7e1f40f0'
    }
  }, record);
  fs.appendFileSync(RESULTS_PATH, JSON.stringify(full) + '\n', 'utf8');
  return full;
}

module.exports = {
  DELIVERY_DIR, HTML_PATH, RESULTS_PATH, SPOILERS_PATH,
  sha256, readHtml, extractScriptById, loadSimCoreFromHtml, appendResult
};
