'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const MANIFEST_PATH = path.join(ROOT, 'MANIFEST.md');

function sha256File(p) {
  return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
}

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === '.git' || entry.name === 'node_modules') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const files = walk(ROOT)
  .map((f) => path.relative(ROOT, f).replace(/\\/g, '/'))
  .filter((rel) => rel !== 'MANIFEST.md')
  .sort();

// Verify corpus concatenation hash from SPEC-UMBRA.md
const corpusIndex = JSON.parse(fs.readFileSync(path.join(ROOT, 'corpus/index.json'), 'utf8'));
const corpusHash = crypto.createHash('sha256');
for (const rel of corpusIndex) {
  corpusHash.update(fs.readFileSync(path.join(ROOT, 'corpus', rel + '.html')));
}
const corpusConcatSha = corpusHash.digest('hex');

const lines = [];
lines.push('# Umbra Delivery Manifest');
lines.push('');
lines.push('SHA-256 hashes of all files in the Umbra package (relative paths only):');
lines.push('');
lines.push('| File | SHA-256 |');
lines.push('|---|---|');
for (const rel of files) {
  lines.push(`| \`${rel}\` | \`${sha256File(path.join(ROOT, rel))}\` |`);
}
lines.push('');
lines.push(`Corpus pages concatenated in \`corpus/index.json\` order: \`${corpusConcatSha}\`.`);
lines.push('');

fs.writeFileSync(MANIFEST_PATH, lines.join('\n') + '\n', 'utf8');
console.log(`Generated ${MANIFEST_PATH} (${files.length} files, corpus concat SHA-256: ${corpusConcatSha}).`);
