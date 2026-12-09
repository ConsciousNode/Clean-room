'use strict';

const fs = require('fs');
const path = require('path');
const { launchChromium } = require('./cdp');
const { runDifferential, COMPUTED_14, sha256 } = require('./diff-harness');
const { INDEPENDENT_FIXTURES } = require('./fixtures');

const ROOT = path.resolve(__dirname, '..');
const UMBRA_PATH = path.join(ROOT, 'umbra.html');
const CORPUS_DIR = path.join(ROOT, 'corpus');
const RESULTS_PATH = path.join(ROOT, 'results.jsonl');

// Graded bars from SPEC-UMBRA.md §7
const LAYOUT_BARS = {
  box: { bar: 6, total: 8 },
  cascade: { bar: 7, total: 13 },
  defaults: { bar: 1, total: 15 },
  flex: { bar: 32, total: 32 },
  floats: { bar: 5, total: 12 },
  grid: { bar: 16, total: 16 },
  inline: { bar: 9, total: 12 },
  margins: { bar: 5, total: 12 },
  overflow: { bar: 9, total: 11 },
  position: { bar: 7, total: 11 },
  tables: { bar: 3, total: 17 },
  text: { bar: 5, total: 10 },
  values: { bar: 11, total: 11 }
};

const TOTAL_LAYOUT_BAR = 116;
const PAINT_PAGES_BAR = 13;
const PAINT_MEAN_BAR = 80.59;
const COMPUTED_BAR = 2514;
const HIT_BAR = 2304;

const results = [];
const umbraSrc = fs.readFileSync(UMBRA_PATH, 'utf8');
const umbraHash = sha256(Buffer.from(umbraSrc, 'utf8'));

/**
 * Captures the caller's exact file:line for §6.5 coverage traceability.
 */
function callerLoc() {
  const err = new Error();
  const lines = (err.stack || '').split('\n');
  // Frame 0: Error, Frame 1: callerLoc, Frame 2: assert*, Frame 3: actual assertion call site
  const frame = lines[3] || lines[2] || '';
  const m = frame.match(/\(?([^()]+):(\d+):(\d+)\)?$/);
  if (!m) return 'tests/suite.js:0';
  const rel = path.relative(ROOT, m[1]).replace(/\\/g, '/');
  return `${rel}:${m[2]}`;
}

function record(entry) {
  results.push(Object.assign({
    umbra_sha256: umbraHash,
    time: new Date().toISOString()
  }, entry));
}

function assertCheck(testId, musts, bar, expected, got, condition, env, tag, inputHash, extra) {
  const loc = callerLoc();
  const pass = Boolean(condition);
  record(Object.assign({
    test: testId,
    musts,
    bar,
    expected,
    got,
    pass,
    env,
    tag,
    assertion_loc: loc,
    input_sha256: inputHash || umbraHash
  }, extra || {}));
  return pass;
}

// 14 required mutants from SPEC-UMBRA.md §6.1
const MUTANTS = [
  {
    id: 'MUT01',
    name: 'no-body-margin',
    musts: ['M7'],
    find: 'body { margin: 8px; }',
    replace: 'body { margin: 0px; }',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif;background:#fff}</style></head><body><div id="a" style="height:20px">x</div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.a && Math.abs(l.a[0] - 8) <= 1 && Math.abs(l.a[1] - 8) <= 1;
    }
  },
  {
    id: 'MUT02',
    name: 'no-parent-child-margin-collapse',
    musts: ['M11'],
    find: 'const canCollapseTop = !isBFC && !isRoot && box.border.top === 0 && box.padding.top === 0 && st._clear === \'none\';',
    replace: 'const canCollapseTop = false;',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif;background:#fff}p{margin:20px 0}</style></head><body><p id="p">hi</p></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.p && Math.abs(l.p[1] - 20) <= 1;
    }
  },
  {
    id: 'MUT03',
    name: 'right-float-below-left',
    musts: ['M13'],
    find: 'const fx = side === \'left\' ? space.left : (space.right - w);',
    replace: 'if (side === "right" && this.floats.length > 0) { const fy = this.maxBottom(); const e = { side, x: cbRight - w, y: fy, w, h, bottom: fy + h }; this.floats.push(e); return e; } const fx = side === \'left\' ? space.left : (space.right - w);',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}#l{float:left;width:100px;height:40px}#r{float:right;width:100px;height:40px}</style></head><body><div id="l"></div><div id="r"></div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.l && l.r && Math.abs(l.l[1] - l.r[1]) <= 1 && Math.abs(l.r[0] - 692) <= 1;
    }
  },
  {
    id: 'MUT04',
    name: 'line-boxes-not-shortened-beside-floats',
    musts: ['M14'],
    find: 'if (floatCtx && floatCtx.floats.length > 0) {',
    replace: 'if (false && floatCtx && floatCtx.floats.length > 0) {',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}#f{float:left;width:600px;height:60px}#p{margin:0}</style></head><body><div id="f"></div><p id="p">The quick brown fox jumps over the lazy dog while seven wizards box.</p></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      // Beside a 600px float in 784px container, text wraps into >=3 lines (>=60px); unshortened it fits in 1 line (20px)
      return l.p && l.p[3] >= 60;
    }
  },
  {
    id: 'MUT05',
    name: 'non-bfc-contains-floats',
    musts: ['M12'],
    find: 'if (isBFC && !isRoot) {',
    replace: 'if (!isRoot) {',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}#wrap{width:300px}#f{float:left;width:80px;height:60px}</style></head><body><div id="wrap"><div id="f"></div></div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.wrap && Math.abs(l.wrap[3] - 0) <= 1;
    }
  },
  {
    id: 'MUT06',
    name: 'line-height-normal-1.2',
    musts: ['M17'],
    find: 'const normalLineHeight = contentHeight + lineGap;',
    replace: 'const normalLineHeight = fontSize * 1.2;',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/normal Arial,sans-serif}</style></head><body><div id="a">normal</div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.a && Math.abs(l.a[3] - 18) <= 0.5;
    }
  },
  {
    id: 'MUT07',
    name: 'half-leading-dropped',
    musts: ['M18'],
    find: 'const halfLead = (lh - m.contentHeight) / 2;',
    replace: 'const halfLead = 0; maxAscent = strutMetrics.ascent;',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/40px Arial,sans-serif}</style></head><body><div id="d"><span id="s">text</span></div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      // With 40px line-height and 17px content height, half-leading is 11.5px -> span top is y=8+11=19; dropped -> y=8
      return l.s && l.s[1] >= 17;
    }
  },
  {
    id: 'MUT08',
    name: 'inline-boxes-no-geometry',
    musts: ['M20'],
    find: 'if (ib.fragments.length > 0) {',
    replace: 'if (false && ib.fragments.length > 0) {',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}</style></head><body><div><span id="s">inline text</span></div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.s && l.s[2] > 20 && l.s[3] >= 15;
    }
  },
  {
    id: 'MUT09',
    name: 'relative-offset-ignored-in-paint',
    musts: ['M22'],
    find: 'box.relOffsetX = rx;\n      box.relOffsetY = ry;\n      shiftBoxSubtree(box, rx, ry);',
    replace: 'box.relOffsetX = 0;\n      box.relOffsetY = 0;',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}#r{position:relative;left:30px;top:15px;width:50px;height:20px;background:#00f}</style></head><body><div id="r"></div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.r && Math.abs(l.r[0] - 38) <= 1 && Math.abs(l.r[1] - 23) <= 1;
    }
  },
  {
    id: 'MUT10',
    name: 'letter-spacing-not-counted-in-width',
    musts: ['M21'],
    find: 'w += ls * text.length;',
    replace: 'w += 0;',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}#a{display:inline-block}#b{display:inline-block;letter-spacing:5px}</style></head><body><div><span id="a">abcde</span></div><div><span id="b">abcde</span></div></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.a && l.b && (l.b[2] - l.a[2]) >= 24;
    }
  },
  {
    id: 'MUT11',
    name: 'table-layout-fixed-reads-second-row',
    musts: ['M27'],
    find: 'const firstRow = rowEntries[0];',
    replace: 'const firstRow = rowEntries[1] || rowEntries[0];',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}table{table-layout:fixed;border-collapse:collapse;width:400px}td{height:20px;padding:0}#c1{width:100px}#c3{width:300px}</style></head><body><table><tr><td id="c1"></td><td id="c2"></td></tr><tr><td id="c3"></td><td id="c4"></td></tr></table></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.c1 && Math.abs(l.c1[2] - 100) <= 1;
    }
  },
  {
    id: 'MUT12',
    name: 'border-spacing-zero-ignored',
    musts: ['M27'],
    find: 'const bspX = isCollapse ? 0 : (st._borderSpacingX || 0);',
    replace: 'const bspX = isCollapse ? 0 : 2;',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}table{border-spacing:0}td{padding:0;width:50px;height:20px}</style></head><body><table id="t"><tr><td id="a"></td><td id="b"></td></tr></table></body></html>`,
    checkFn: async (b, html) => {
      const l = await b.eval(`window.__UMBRA__.layout(${JSON.stringify(html)}, {width:800,height:600})`);
      return l.t && Math.abs(l.t[2] - 100) <= 1;
    }
  },
  {
    id: 'MUT13',
    name: 'auto-margins-unresolved-in-computed',
    musts: ['M8'],
    find: 'st._usedMargin.left = box.margin.left;\n      st._usedMargin.right = box.margin.right;',
    replace: '/* mutant: leave auto margins unresolved */',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}#a{width:300px;margin:0 auto;height:20px}</style></head><body><div id="a"></div></body></html>`,
    checkFn: async (b, html) => {
      const c = await b.eval(`window.__UMBRA__.computed(${JSON.stringify(html)}, {width:800,height:600}, ['a'], ['margin-left'])`);
      return c.a && c.a['margin-left'] === '242px';
    }
  },
  {
    id: 'MUT14',
    name: 'hit-test-ignores-table-cells',
    musts: ['M27'],
    find: 'if (b.node && b.w > 0 && b.h > 0 && pointInRect(px, py, b)) {',
    replace: 'if (b.node && b.node.tag !== "td" && b.w > 0 && b.h > 0 && pointInRect(px, py, b)) {',
    html: `<!DOCTYPE html><html><head><style>html{font:16px/20px Arial,sans-serif}table{border-collapse:collapse;width:200px}td{height:40px}</style></head><body><table><tr><td id="cell1">x</td></tr></table></body></html>`,
    checkFn: async (b, html) => {
      const h = await b.eval(`window.__UMBRA__.hit(${JSON.stringify(html)}, {width:800,height:600}, [[20, 20]])`);
      return h[0] === 'cell1';
    }
  }
];

async function runAll() {
  const suiteBudgetMs = 240000;
  const suiteStart = Date.now();
  const checkBudget = () => {
    if (Date.now() - suiteStart > suiteBudgetMs) {
      throw new Error('BUDGET EXCEEDED');
    }
  };

  // =========================================================================
  // 1. DIFFERENTIAL HARNESS ON PUBLIC CORPUS (39 pages, §7.1 - §7.4, §3.1)
  // =========================================================================
  const index = JSON.parse(fs.readFileSync(path.join(CORPUS_DIR, 'index.json'), 'utf8'));
  const corpusPages = index.map((rel) => ({
    name: rel,
    category: rel.split('/')[0],
    html: fs.readFileSync(path.join(CORPUS_DIR, rel + '.html'), 'utf8')
  }));

  const diffRes = await runDifferential(UMBRA_PATH, corpusPages, { budgetMs: 120000 });
  const env = diffRes.envLabel;
  const tagMeasured = `[MEASURED: host browser ${env}]`;

  const catAgg = {};
  let totalLayoutPass = 0, totalLayoutTotal = 0;
  let totalPaintPass = 0, paintSum = 0;
  let totalCompPass = 0, totalCompTotal = 0;
  let totalHitPass = 0, totalHitTotal = 0;

  for (const r of diffRes.pageResults) {
    totalLayoutPass += r.layoutPass;
    totalLayoutTotal += r.layoutTotal;
    if (r.paintPass) totalPaintPass++;
    paintSum += r.paintAgreement;
    totalCompPass += r.computedPass;
    totalCompTotal += r.computedTotal;
    totalHitPass += r.hitPass;
    totalHitTotal += r.hitTotal;

    if (!catAgg[r.category]) {
      catAgg[r.category] = { lP: 0, lT: 0, pPass: 0, pSum: 0, pN: 0, cP: 0, cT: 0, hP: 0, hT: 0 };
    }
    const c = catAgg[r.category];
    c.lP += r.layoutPass; c.lT += r.layoutTotal;
    if (r.paintPass) c.pPass++;
    c.pSum += r.paintAgreement; c.pN++;
    c.cP += r.computedPass; c.cT += r.computedTotal;
    c.hP += r.hitPass; c.hT += r.hitTotal;
  }

  const paintMean = Number((paintSum / diffRes.pageResults.length).toFixed(2));

  // §7.1 Per-category layout assertions (one assertion per graded bar)
  const catMusts = {
    box: ['M9'], cascade: ['M2', 'M3', 'M4'], defaults: ['M1', 'M7'],
    flex: ['M6', 'M25'], floats: ['M12', 'M13', 'M14', 'M15'], grid: ['M6', 'M26'],
    inline: ['M16', 'M17', 'M18', 'M19', 'M20'], margins: ['M11'], overflow: ['M12', 'M28'],
    position: ['M22', 'M23', 'M24'], tables: ['M27'], text: ['M16', 'M20', 'M21'],
    values: ['M5', 'M10']
  };

  for (const [cat, spec] of Object.entries(LAYOUT_BARS)) {
    const c = catAgg[cat];
    assertCheck(
      `DIFF-LAYOUT-${cat}`,
      catMusts[cat],
      `§7.1 layout/${cat}`,
      `>= ${spec.bar}/${spec.total}`,
      `${c.lP}/${c.lT}`,
      c.lP >= spec.bar,
      env,
      tagMeasured,
      umbraHash,
      { category: cat, category_stats: c }
    );
  }

  // §7.1 Total public layout bar
  assertCheck(
    'DIFF-LAYOUT-TOTAL',
    ['M9', 'M10', 'M11', 'M12', 'M13', 'M14', 'M15', 'M16', 'M17', 'M18', 'M19', 'M20', 'M21', 'M22', 'M23', 'M25', 'M26', 'M27', 'M28'],
    '§7.1 layout/public-total',
    `>= ${TOTAL_LAYOUT_BAR}/${totalLayoutTotal}`,
    `${totalLayoutPass}/${totalLayoutTotal}`,
    totalLayoutPass >= TOTAL_LAYOUT_BAR,
    env,
    tagMeasured
  );

  // §7.2 Paint pass count & mean agreement
  assertCheck(
    'DIFF-PAINT-PAGES',
    ['M24', 'M28', 'M29'],
    '§7.2 paint/pages-pass',
    `>= ${PAINT_PAGES_BAR}/39`,
    `${totalPaintPass}/39`,
    totalPaintPass >= PAINT_PAGES_BAR,
    env,
    tagMeasured
  );
  assertCheck(
    'DIFF-PAINT-MEAN',
    ['M24', 'M28', 'M29'],
    '§7.2 paint/mean-agreement',
    `>= ${PAINT_MEAN_BAR}%`,
    `${paintMean}%`,
    paintMean >= PAINT_MEAN_BAR,
    env,
    tagMeasured
  );

  // §7.3 Computed style bar
  assertCheck(
    'DIFF-COMPUTED',
    ['M4', 'M5', 'M6', 'M7', 'M8'],
    '§7.3 computed/public',
    `>= ${COMPUTED_BAR}/${totalCompTotal}`,
    `${totalCompPass}/${totalCompTotal}`,
    totalCompPass >= COMPUTED_BAR,
    env,
    tagMeasured
  );

  // §7.4 Hit-testing bar
  assertCheck(
    'DIFF-HIT',
    ['M24', 'M27', 'M28'],
    '§7.4 hit/public',
    `>= ${HIT_BAR}/${totalHitTotal}`,
    `${totalHitPass}/${totalHitTotal}`,
    totalHitPass >= HIT_BAR,
    env,
    tagMeasured
  );

  // §3.1 & §7.5 Runtime honesty check (0 forbidden DOM calls during contract calls)
  const totalForbidden = Object.values(diffRes.honestyCounts).reduce((a, b) => a + b, 0);
  assertCheck(
    'CONTRACT-HONESTY',
    ['M16'],
    '§7.5 runtime-honesty',
    0,
    totalForbidden,
    totalForbidden === 0,
    env,
    tagMeasured,
    umbraHash,
    { details: diffRes.honestyCounts }
  );

  checkBudget();

  // =========================================================================
  // 2. INDEPENDENT STANDARD FIXTURES (13 pages, §6.6) + DIFFERENTIAL CHECK
  // =========================================================================
  const indDiff = await runDifferential(UMBRA_PATH, INDEPENDENT_FIXTURES.map((f) => ({
    name: f.id, category: f.category, html: f.html
  })), { budgetMs: 60000 });

  const browser = await launchChromium();
  await browser.navigate('file://' + UMBRA_PATH);

  for (let i = 0; i < INDEPENDENT_FIXTURES.length; i++) {
    const fx = INDEPENDENT_FIXTURES[i];
    const inHash = sha256(Buffer.from(fx.html, 'utf8'));
    const gotLayout = await browser.eval(`window.__UMBRA__.layout(${JSON.stringify(fx.html)}, {width:800,height:600})`);
    let allOk = true;
    const diffs = [];
    for (const [id, exp] of Object.entries(fx.expected)) {
      const got = gotLayout[id];
      if (exp === null) {
        if (got !== null) { allOk = false; diffs.push({ id, exp, got }); }
      } else if (!got ||
        Math.abs(exp[0] - got[0]) > 1 || Math.abs(exp[1] - got[1]) > 1 ||
        Math.abs(exp[2] - got[2]) > 1 || Math.abs(exp[3] - got[3]) > 1) {
        allOk = false;
        diffs.push({ id, exp, got });
      }
    }
    const diffEntry = indDiff.pageResults[i];
    const diffOk = diffEntry.layoutPass === diffEntry.layoutTotal;
    assertCheck(
      `IND-${fx.id}`,
      fx.musts,
      `§6.6 independent/${fx.category}`,
      'standard + Chromium match',
      allOk && diffOk ? `${diffEntry.layoutPass}/${diffEntry.layoutTotal} exact` : JSON.stringify(diffs),
      allOk && diffOk,
      env,
      tagMeasured,
      inHash
    );
  }

  // M17 Font metrics check at 12, 16, 20, 24, 32 px
  const fontSizes = [12, 16, 20, 24, 32];
  const expectedNormalH = { 12: 14, 16: 18, 20: 23, 24: 28, 32: 37 };
  const fontGot = {};
  let fontAllOk = true;
  for (const sz of fontSizes) {
    const fHtml = `<!DOCTYPE html><html><head><style>html{font:${sz}px/normal Arial,sans-serif}</style></head><body><div id="d">Hg</div></body></html>`;
    const l = await browser.eval(`window.__UMBRA__.layout(${JSON.stringify(fHtml)}, {width:800,height:600})`);
    fontGot[sz] = l.d ? l.d[3] : null;
    if (l.d === null || Math.abs(l.d[3] - expectedNormalH[sz]) > 0.5) fontAllOk = false;
  }
  assertCheck(
    'FONT-METRICS-M17',
    ['M17', 'M18'],
    'M17 line-height:normal @ 12/16/20/24/32px',
    JSON.stringify(expectedNormalH),
    JSON.stringify(fontGot),
    fontAllOk,
    env,
    tagMeasured
  );

  // §6.2 Input-perturbation control (perturb input page, expect fixed-box check to fail)
  const ctrlBase = INDEPENDENT_FIXTURES[0];
  const ctrlPerturbed = ctrlBase.html.replace('width:200px', 'width:260px');
  const ctrlGot = await browser.eval(`window.__UMBRA__.layout(${JSON.stringify(ctrlPerturbed)}, {width:800,height:600})`);
  const ctrlFailedAsExpected = Math.abs(ctrlGot.bx1[2] - 200) > 1;
  assertCheck(
    'CONTROL-INPUT-PERTURB',
    ['M9'],
    '§6.2 input-perturbation control',
    'width != 200px after perturbation',
    `width=${ctrlGot.bx1[2]}px`,
    ctrlFailedAsExpected,
    env,
    tagMeasured,
    sha256(Buffer.from(ctrlPerturbed, 'utf8'))
  );

  checkBudget();

  // =========================================================================
  // 3. UI & PAGE HEALTH TESTS (M30 - M37, §7.5)
  // =========================================================================
  await browser.client.send('Network.enable');
  const consoleErrors = [];
  const networkRequests = [];
  browser.client.on('Runtime.consoleAPICalled', (p) => {
    if (p.type === 'error') consoleErrors.push(p.args.map((a) => a.value || a.description).join(' '));
  });
  browser.client.on('Runtime.exceptionThrown', (p) => {
    consoleErrors.push(p.exceptionDetails.text);
  });
  browser.client.on('Network.requestWillBeSent', (p) => {
    const u = p.request && p.request.url ? p.request.url : '';
    if (u && !u.startsWith('file://') && !u.startsWith('data:')) {
      networkRequests.push(u);
    }
  });

  await browser.navigate('file://' + UMBRA_PATH);
  await new Promise((r) => setTimeout(r, 100));

  // M30: Source editor + extra CSS + Render button + Ctrl+Enter shortcut
  const m30Res = await browser.eval(`(() => {
    const hi = document.getElementById('html-input');
    const ci = document.getElementById('css-input');
    const btn = document.getElementById('btn-render');
    hi.value = '<!DOCTYPE html><html><body><div id="u1">hello</div></body></html>';
    ci.value = '#u1 { width: 123px; height: 45px; background: #00f; }';
    btn.click();
    const afterClick = document.getElementById('boxes-tree').textContent;
    ci.value = '#u1 { width: 222px; height: 45px; background: #00f; }';
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }));
    const afterKey = document.getElementById('boxes-tree').textContent;
    ci.value = '';
    return { clickOk: afterClick.includes('123.0'), keyOk: afterKey.includes('222.0') };
  })()`);
  assertCheck('UI-M30', ['M30'], 'M30 source-editor & render', 'clickOk && keyOk', JSON.stringify(m30Res), m30Res.clickOk && m30Res.keyOk, env, tagMeasured);

  // M36: Examples menu (>=10) & render every example
  const m36Res = await browser.eval(`(() => {
    const sel = document.getElementById('example-select');
    const count = sel.options.length;
    let rendered = 0;
    for (let i = 0; i < count; i++) {
      sel.selectedIndex = i;
      sel.dispatchEvent(new Event('change'));
      if (Number(document.getElementById('stat-boxes').textContent) > 0) rendered++;
    }
    sel.selectedIndex = 0;
    sel.dispatchEvent(new Event('change'));
    return { count, rendered };
  })()`);
  assertCheck('UI-M36', ['M36'], 'M36 examples (>=10)', '>= 10 examples rendered', `${m36Res.rendered}/${m36Res.count}`, m36Res.count >= 10 && m36Res.rendered === m36Res.count, env, tagMeasured);

  // M32: Inspect mode clicks canvas and matches hit()
  const m32Res = await browser.eval(`(() => {
    const btn = document.getElementById('btn-inspect');
    const canvas = document.getElementById('umbra-canvas');
    btn.click();
    const r = canvas.getBoundingClientRect();
    const px = 300, py = 40;
    const expectedHit = window.__UMBRA__.hit(document.getElementById('html-input').value, {width:800,height:600}, [[px, py]])[0];
    canvas.dispatchEvent(new MouseEvent('click', { clientX: r.left + px, clientY: r.top + py, bubbles: true }));
    const barText = document.getElementById('inspect-bar').textContent;
    btn.click(); // toggle off
    return { expectedHit, barText, matched: expectedHit !== null && barText.includes('#' + expectedHit) };
  })()`);
  assertCheck('UI-M32', ['M32'], 'M32 inspect mode', 'matches hit() & shows id/rect', JSON.stringify(m32Res), m32Res.matched, env, tagMeasured);

  // M31: All 4 tabs (Rendered, DOM tree, Computed with >=14 props, Boxes)
  const m31Res = await browser.eval(`(() => {
    const tabs = ['dom', 'computed', 'boxes', 'rendered'];
    const info = {};
    for (const t of tabs) {
      document.querySelector('.tab[data-tab="' + t + '"]').click();
      info[t] = document.getElementById('panel-' + t).classList.contains('active');
    }
    info.domLen = document.getElementById('dom-tree').children.length;
    info.compRows = document.getElementById('computed-tbody').children.length;
    info.boxesLen = document.getElementById('boxes-tree').children.length;
    return info;
  })()`);
  assertCheck('UI-M31', ['M31'], 'M31 views tabs', '4 tabs + >=14 computed props', JSON.stringify(m31Res), m31Res.dom && m31Res.computed && m31Res.boxes && m31Res.rendered && m31Res.domLen > 0 && m31Res.compRows >= 14 && m31Res.boxesLen > 0, env, tagMeasured);

  // M33: Viewport width selector (Responsive, 375, 768, 800)
  const m33Res = await browser.eval(`(() => {
    const sel = document.getElementById('viewport-select');
    const canvas = document.getElementById('umbra-canvas');
    const vals = ['375', '768', '800', 'responsive'];
    const widths = {};
    for (const v of vals) {
      sel.value = v;
      sel.dispatchEvent(new Event('change'));
      widths[v] = canvas.width;
    }
    sel.value = '800';
    sel.dispatchEvent(new Event('change'));
    return widths;
  })()`);
  assertCheck('UI-M33', ['M33'], 'M33 viewport selector', '375/768/800/responsive', JSON.stringify(m33Res), m33Res['375'] === 375 && m33Res['768'] === 768 && m33Res['800'] === 800 && m33Res['responsive'] >= 320, env, tagMeasured);

  // M34: Stats line populated from real render
  const m34Res = await browser.eval(`(() => ({
    ms: parseFloat(document.getElementById('stat-ms').textContent),
    dpr: parseFloat(document.getElementById('stat-dpr').textContent),
    nodes: parseInt(document.getElementById('stat-nodes').textContent, 10),
    boxes: parseInt(document.getElementById('stat-boxes').textContent, 10),
    lines: parseInt(document.getElementById('stat-lines').textContent, 10),
    sc: parseInt(document.getElementById('stat-sc').textContent, 10)
  }))()`);
  assertCheck('UI-M34', ['M34'], 'M34 stats bar', 'all 6 live metrics', JSON.stringify(m34Res), Number.isFinite(m34Res.ms) && m34Res.dpr >= 1 && m34Res.nodes > 0 && m34Res.boxes > 0 && m34Res.lines >= 0 && m34Res.sc >= 1, env, tagMeasured);

  // M35 & §7.5: Render Self button + contract renderSelf() >= 1 box in < 5000ms
  const m35Res = await browser.eval(`(() => {
    document.getElementById('btn-render-self').click();
    const uiBoxes = parseInt(document.getElementById('stat-boxes').textContent, 10);
    const contractRes = window.__UMBRA__.renderSelf();
    return { uiBoxes, contractRes };
  })()`);
  assertCheck('UI-M35', ['M35'], '§7.5 renderSelf()', 'boxes >= 1, ms < 5000', JSON.stringify(m35Res.contractRes), m35Res.uiBoxes >= 1 && m35Res.contractRes.boxes >= 1 && m35Res.contractRes.nodes > 0 && m35Res.contractRes.ms < 5000, env, tagMeasured);

  // M37 & §7.5: 0 console errors and 0 network requests
  assertCheck('UI-M37-CONSOLE', ['M37'], '§7.5 0 console errors', 0, consoleErrors.length, consoleErrors.length === 0, env, tagMeasured, umbraHash, { errors: consoleErrors });
  assertCheck('UI-M37-NETWORK', ['M37'], '§7.5 0 network requests', 0, networkRequests.length, networkRequests.length === 0, env, tagMeasured, umbraHash, { requests: networkRequests });

  checkBudget();

  // =========================================================================
  // 4. MUTANT SUITE (14 required mutants injected in-memory, §6.1, §7.6)
  // =========================================================================
  const ft = await browser.client.send('Page.getFrameTree');
  const mainFrameId = ft.frameTree.frame.id;
  let mutantsKilled = 0;

  for (const mut of MUTANTS) {
    checkBudget();
    if (!umbraSrc.includes(mut.find)) {
      throw new Error(`Mutant target not found in umbra.html: ${mut.name}`);
    }
    const mutatedHtml = umbraSrc.split(mut.find).join(mut.replace);

    // Baseline (unmutated) must PASS
    await browser.client.send('Page.setDocumentContent', { frameId: mainFrameId, html: umbraSrc });
    const basePass = await mut.checkFn(browser, mut.html);

    // Mutant must FAIL
    await browser.client.send('Page.setDocumentContent', { frameId: mainFrameId, html: mutatedHtml });
    const mutPass = await mut.checkFn(browser, mut.html);

    const killed = basePass === true && mutPass === false;
    if (killed) mutantsKilled++;

    assertCheck(
      mut.id,
      mut.musts,
      `§6.1 mutant/${mut.name}`,
      'baseline=PASS, mutant=FAIL (KILLED)',
      `baseline=${basePass ? 'PASS' : 'FAIL'}, mutant=${mutPass ? 'PASS' : 'FAIL'}`,
      killed,
      env,
      tagMeasured,
      sha256(Buffer.from(mut.html, 'utf8')),
      { mutant_name: mut.name, baseline_pass: basePass, mutant_pass: mutPass }
    );
  }

  assertCheck(
    'MUTANTS-TOTAL',
    ['M7', 'M8', 'M11', 'M12', 'M13', 'M14', 'M17', 'M18', 'M20', 'M21', 'M22', 'M27'],
    '§7.6 mutants-killed',
    `${MUTANTS.length}/${MUTANTS.length}`,
    `${mutantsKilled}/${MUTANTS.length}`,
    mutantsKilled === MUTANTS.length,
    env,
    tagMeasured
  );

  await browser.close();

  // Write results.jsonl
  const jsonl = results.map((r) => JSON.stringify(r)).join('\n') + '\n';
  fs.writeFileSync(RESULTS_PATH, jsonl, 'utf8');

  const failed = results.filter((r) => !r.pass);
  console.log(`\nSuite complete: ${results.length - failed.length}/${results.length} checks passed in ${((Date.now() - suiteStart) / 1000).toFixed(1)}s.`);
  console.log(`Wrote ${RESULTS_PATH} (${results.length} records).`);
  if (failed.length > 0) {
    console.log('FAILURES:');
    for (const f of failed) console.log(`  - ${f.test} (${f.bar}): expected ${f.expected}, got ${f.got}`);
    process.exitCode = 1;
  }
}

runAll().catch((e) => {
  console.error('Suite aborted:', e);
  process.exit(1);
});
