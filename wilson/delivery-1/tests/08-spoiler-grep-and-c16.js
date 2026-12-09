'use strict';
const fs = require('fs');
const { readHtml, SPOILERS_PATH, appendResult } = require('./lib');

const C16_FORBIDDEN = [
  'useMathRandomMutant', 'greyAsWhiteMutant', 'disableChecksumMutant',
  'useNativeSinMutant', 'frameRateCoupledDt', 'hawkEatsRetransmitsOnly',
  'disableRto', 'wrongLoft', 'infiniteFlock', 'mutantClip', 'mutants ='
];

function parseSpoilerBindings() {
  const md = fs.readFileSync(SPOILERS_PATH, 'utf8');
  const bindings = [];
  for (const line of md.split('\n')) {
    const m = line.match(/^\|\s*`([^`]+)`\s*\|\s*([^|]+)\|/);
    if (m) bindings.push({ key: m[1].trim(), action: m[2].trim() });
  }
  return bindings;
}

function scanSpoilersAndC16(html, bindings) {
  // Strip the base64 locked reference (C15) AND three.min.js before scanning
  const stripped = html
    .replace(/<script\s+id="winston-locked-ref"[^>]*>[\s\S]*?<\/script>/g, '')
    .replace(/<script\s+id="three-r128"[^>]*>[\s\S]*?<\/script>/g, '');

  // Extract player-visible HTML text (everything outside <script> and <style>)
  const visibleHtml = stripped
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<style[\s\S]*?<\/style>/g, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]+>/g, ' ');

  const hits = [];
  // Check "Pigeon Life" anywhere outside locked reference (M47)
  if (/pigeon\s+life/i.test(stripped)) hits.push('Pigeon Life found outside locked ref');

  // Check key-binding hint patterns in visible HTML (e.g. [E] peck, WASD, Press Space)
  const hintPatterns = [
    /\[[A-Za-z0-9 ]{1,8}\]\s*[a-z]+/gi,
    /\bWASD\b/gi,
    /\bPress\s+(?:Space|Shift|Esc|W|A|S|D|E|F|Q|C)\b/gi
  ];
  for (const re of hintPatterns) {
    const m = visibleHtml.match(re);
    if (m) hits.push('hint_pattern:' + m.join(','));
  }

  // Check every binding from SPOILERS.md paired with an action word in visible HTML
  for (const b of bindings) {
    const escKey = b.key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pairRe = new RegExp('(?:\\[' + escKey + '\\]|\\b' + escKey + '\\b\\s*[:\\-])\\s*(?:peck|coo|flap|dive|land|perch|pitch|bank|steer|use|pick|pause)', 'i');
    if (pairRe.test(visibleHtml)) {
      hits.push('spoiler_binding:' + b.key);
    }
  }

  // Check C16 forbidden mutant identifiers anywhere in the full file
  const c16Hits = C16_FORBIDDEN.filter(id => html.includes(id));

  return { ok: hits.length === 0 && c16Hits.length === 0, hits, c16Hits };
}

function run() {
  const html = readHtml();
  const bindings = parseSpoilerBindings();
  const baseline = scanSpoilersAndC16(html, bindings);

  // Verify locked reference exists and decodes cleanly (C15)
  const lockMatch = html.match(/<script\s+id="winston-locked-ref"\s+type="application\/octet-stream">([^<]+)<\/script>/);
  const decodedRef = lockMatch ? Buffer.from(lockMatch[1].trim(), 'base64').toString('utf8') : '';
  const lockedRefOk = decodedRef.includes('Space') && decodedRef.includes('Peck');

  const baselinePass = baseline.ok && lockedRefOk && bindings.length >= 10;

  // Mutant 11: inject "[E] peck" into player-visible text
  const mut11Html = html.replace('<div id="toast"></div>', '<div id="toast">[E] peck</div>');
  const mut11Scan = scanSpoilersAndC16(mut11Html, bindings);
  const mutant11Killed = baselinePass && !mut11Scan.ok;

  const passed = baselinePass && mutant11Killed;
  const res = appendResult({
    testId: '08-spoiler-grep-and-c16',
    name: 'Spoiler grep against SPOILERS.md, M47 hidden controls, C15 locked ref, C16 no mutants, Mutant 11',
    musts: ['M47', 'M48', 'M60', 'C15', 'C16'],
    passed,
    baselinePass,
    mutantName: 'M11_binding_string_in_visible_text',
    mutantKilled: mutant11Killed,
    metrics: {
      spoilersParsedCount: bindings.length,
      baselineHits: baseline.hits,
      c16Hits: baseline.c16Hits,
      lockedRefOk,
      mutant11Hits: mut11Scan.hits,
      mutant11Killed
    }
  });
  console.log('[08]', res.passed ? 'PASS' : 'FAIL', 'bindings:', bindings.length, 'hits:', baseline.hits.length, 'c16:', baseline.c16Hits.length, 'M11:', mutant11Killed);
  if (!res.passed) process.exitCode = 1;
}

if (require.main === module) run();
module.exports = { run };
