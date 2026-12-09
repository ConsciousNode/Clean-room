'use strict';
const fs = require('fs');
const path = require('path');
const { RESULTS_PATH, OUT_DIR, sha256 } = require('./lib/harness');
const { generate } = require('./generate-report');

async function main() {
  if (fs.existsSync(RESULTS_PATH)) fs.unlinkSync(RESULTS_PATH);

  const ok1 = require('./01-analytic').run();
  const ok2 = require('./02-demos').run();
  const ok3 = require('./03-pcb-core').run();
  const ok4 = require('./04-boards').run();
  const ok5 = await require('./05-browser').run();

  generate();

  // Generate MANIFEST.md with SHA-256 of every file in output/
  const files = [];
  function walk(dir, rel) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      const r = rel ? rel + '/' + ent.name : ent.name;
      if (ent.isDirectory()) walk(full, r);
      else if (r !== 'MANIFEST.md' && !r.endsWith('.zip')) files.push({ r, full });
    }
  }
  walk(OUT_DIR, '');
  files.sort((a, b) => a.r.localeCompare(b.r));
  const man = ['# Faraday Delivery — MANIFEST', '', '| file | bytes | SHA-256 |', '|---|---:|---|'];
  for (const f of files) {
    const buf = fs.readFileSync(f.full);
    man.push(`| ${f.r} | ${buf.length} | \`${sha256(buf)}\` |`);
  }
  fs.writeFileSync(path.join(OUT_DIR, 'MANIFEST.md'), man.join('\n') + '\n', 'utf8');

  const allOk = ok1 && ok2 && ok3 && ok4 && ok5;
  console.log('\nOVERALL:', allOk ? 'ALL PASSED' : 'SOME FAILED');
  process.exit(allOk ? 0 : 1);
}

main().catch(e => { console.error(e); process.exit(1); });
