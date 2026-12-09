'use strict';
const fs = require('fs');
const path = require('path');
const { RESULTS_PATH } = require('./lib');

// Reset results.jsonl for a fresh full run
fs.writeFileSync(RESULTS_PATH, '', 'utf8');

const tests = [
  '01-three-hash-and-offline.js',
  '02-bare-context-and-rng.js',
  '03-barcode-and-independent-decoder.js',
  '04-tcp-rain-and-5000-trytes.js',
  '05-bergen-identifiability-and-winston-blind.js',
  '06-winston-race.js',
  '07-flight-3d-replay-and-isolation.js',
  '08-spoiler-grep-and-c16.js',
  '09-browser-real.js'
];

console.log('Running Wilson test suite (' + tests.length + ' tests)...');
for (const file of tests) {
  const mod = require(path.join(__dirname, file));
  mod.run();
}
console.log('Suite finished. Results written to results.jsonl');
