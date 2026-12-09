'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { launchChromium } = require('./cdp');

const COMPUTED_14 = [
  'display', 'position', 'float', 'color', 'background-color', 'font-size',
  'font-weight', 'text-align', 'margin-top', 'margin-left', 'padding-top',
  'padding-left', 'border-top-width', 'white-space'
];

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function normalizeComputedValue(val) {
  if (val === null || val === undefined) return '';
  let s = String(val).trim().replace(/\s+/g, ' ');
  // Normalize rgb/rgba spacing
  s = s.replace(/rgba?\(\s*([^)]+)\s*\)/g, (m, inner) => {
    const parts = inner.split(',').map((p) => p.trim());
    if (parts.length === 4) {
      const a = Number(parseFloat(parts[3]).toFixed(4));
      if (a === 1) return `rgb(${parts[0]}, ${parts[1]}, ${parts[2]})`;
      return `rgba(${parts[0]}, ${parts[1]}, ${parts[2]}, ${a})`;
    }
    return `rgb(${parts.join(', ')})`;
  });
  // Normalize px numbers to 2 decimal places (§7.3)
  s = s.replace(/(-?\d+(?:\.\d+)?)px\b/g, (_, num) => {
    const n = parseFloat(num);
    const r = Math.abs(n) < 0.005 ? 0 : Number(n.toFixed(2));
    return `${r}px`;
  });
  return s;
}

/**
 * Runs the differential harness on a list of { name, category, html } pages.
 * Compares Umbra's window.__UMBRA__ outputs against real Chromium iframe DOM & screenshots.
 */
async function runDifferential(umbraPath, pages, options = {}) {
  const umbraBuf = fs.readFileSync(umbraPath);
  const umbraHash = sha256(umbraBuf);
  const absUmbraUrl = 'file://' + path.resolve(umbraPath);
  const budgetMs = options.budgetMs || 180000;
  const startTime = Date.now();

  const browser = await launchChromium();
  const envLabel = `${browser.browserVersion}, headless`;

  // Load umbra.html in the main tab
  await browser.navigate(absUmbraUrl);

  // Install runtime honesty monitor (§3.1) on window prototypes during contract calls
  await browser.eval(`(() => {
    window.__HONESTY__ = { active: false, counts: { getBoundingClientRect: 0, getClientRects: 0, getComputedStyle: 0, elementFromPoint: 0, elementsFromPoint: 0, createIframe: 0 } };
    const origGBCR = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = function() {
      if (window.__HONESTY__.active) window.__HONESTY__.counts.getBoundingClientRect++;
      return origGBCR.apply(this, arguments);
    };
    const origGCR = Element.prototype.getClientRects;
    Element.prototype.getClientRects = function() {
      if (window.__HONESTY__.active) window.__HONESTY__.counts.getClientRects++;
      return origGCR.apply(this, arguments);
    };
    const origGCS = window.getComputedStyle;
    window.getComputedStyle = function() {
      if (window.__HONESTY__.active) window.__HONESTY__.counts.getComputedStyle++;
      return origGCS.apply(this, arguments);
    };
    const origEFP = Document.prototype.elementFromPoint;
    Document.prototype.elementFromPoint = function() {
      if (window.__HONESTY__.active) window.__HONESTY__.counts.elementFromPoint++;
      return origEFP.apply(this, arguments);
    };
    const origEsFP = Document.prototype.elementsFromPoint;
    Document.prototype.elementsFromPoint = function() {
      if (window.__HONESTY__.active) window.__HONESTY__.counts.elementsFromPoint++;
      return origEsFP.apply(this, arguments);
    };
    const origCE = Document.prototype.createElement;
    Document.prototype.createElement = function(tag) {
      if (window.__HONESTY__.active && String(tag).toLowerCase() === 'iframe') {
        window.__HONESTY__.counts.createIframe++;
      }
      return origCE.apply(this, arguments);
    };
  })()`);

  // Create a second Chromium target (tab) for clean 800x600 reference rendering + screenshots
  const { targetId: refTargetId } = await browser.client.send('Target.createTarget', { url: 'about:blank' });
  const refTargets = await new Promise((resolve, reject) => {
    require('http').get(`http://127.0.0.1:${browser.port}/json/list`, (res) => {
      let d = '';
      res.on('data', (c) => d += c);
      res.on('end', () => resolve(JSON.parse(d)));
    }).on('error', reject);
  });
  const refTarget = refTargets.find((t) => t.id === refTargetId);
  const { CDPClient } = require('./cdp');
  const refClient = new CDPClient(refTarget.webSocketDebuggerUrl);
  await refClient.connect();
  await refClient.send('Page.enable');
  await refClient.send('Runtime.enable');
  await refClient.send('Emulation.setDeviceMetricsOverride', {
    width: 800,
    height: 600,
    deviceScaleFactor: 1,
    mobile: false
  });

  async function refEval(expr) {
    const res = await refClient.send('Runtime.evaluate', {
      expression: expr,
      awaitPromise: true,
      returnByValue: true
    });
    if (res.exceptionDetails) {
      throw new Error('Ref Eval Error: ' + (res.exceptionDetails.exception ? res.exceptionDetails.exception.description : res.exceptionDetails.text));
    }
    return res.result ? res.result.value : undefined;
  }

  // Generate 25px hit-test grid over 800x600 (§7.4)
  const hitPoints = [];
  for (let y = 12; y < 600; y += 25) {
    for (let x = 12; x < 800; x += 25) {
      hitPoints.push([x, y]);
    }
  }

  const pageResults = [];
  let budgetExceeded = false;

  for (const page of pages) {
    if (Date.now() - startTime > budgetMs) {
      budgetExceeded = true;
      break;
    }

    const inputHash = sha256(Buffer.from(page.html, 'utf8'));

    // 1. Load page in real Chromium reference tab
    const frameTree = await refClient.send('Page.getFrameTree');
    const frameId = frameTree.frameTree.frame.id;
    await refClient.send('Page.setDocumentContent', { frameId, html: page.html });
    await new Promise((r) => setTimeout(r, 30));

    // Measure Chromium ground truth: layout, computed, hit
    const refData = await refEval(`(() => {
      const ids = [];
      const layout = {};
      const computed = {};
      const props = ${JSON.stringify(COMPUTED_14)};
      document.querySelectorAll('[id]').forEach((el) => {
        const id = el.id;
        if (!id || layout[id] !== undefined) return;
        ids.push(id);
        const cs = getComputedStyle(el);
        computed[id] = {};
        for (const p of props) computed[id][p] = cs.getPropertyValue(p);
        const rects = el.getClientRects();
        if (rects.length === 0) {
          layout[id] = null;
        } else {
          const r = el.getBoundingClientRect();
          layout[id] = [r.x, r.y, r.width, r.height];
        }
      });
      const pts = ${JSON.stringify(hitPoints)};
      const hits = pts.map(([x, y]) => {
        let el = document.elementFromPoint(x, y);
        while (el) {
          if (el.id) return el.id;
          el = el.parentElement;
        }
        return null;
      });
      return { ids, layout, computed, hits };
    })()`);

    // Capture Chromium reference screenshot (exact 800x600 DPR 1 PNG)
    const shot = await refClient.send('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: 800, height: 600, scale: 1 }
    });
    const refPngUrl = 'data:image/png;base64,' + shot.data;

    // 2. Run Umbra contract calls with honesty monitor active
    const umbraOut = await browser.eval(`(async () => {
      const html = ${JSON.stringify(page.html)};
      const opts = { width: 800, height: 600 };
      const ids = ${JSON.stringify(refData.ids)};
      const props = ${JSON.stringify(COMPUTED_14)};
      const pts = ${JSON.stringify(hitPoints)};
      window.__HONESTY__.active = true;
      let layoutRes, paintUrl, computedRes, hitRes;
      try {
        layoutRes = await window.__UMBRA__.layout(html, opts);
        paintUrl = await window.__UMBRA__.paint(html, opts);
        computedRes = await window.__UMBRA__.computed(html, opts, ids, props);
        hitRes = await window.__UMBRA__.hit(html, opts, pts);
      } finally {
        window.__HONESTY__.active = false;
      }
      return { layoutRes, paintUrl, computedRes, hitRes };
    })()`);

    // 3. Compare paint edge pixels inside reference tab canvas (§7.2)
    const paintAgreement = await refEval(`(async () => {
      function loadImg(url) {
        return new Promise((resolve, reject) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = reject;
          img.src = url;
        });
      }
      const [imgA, imgB] = await Promise.all([
        loadImg(${JSON.stringify(refPngUrl)}),
        loadImg(${JSON.stringify(umbraOut.paintUrl)})
      ]);
      const W = 800, H = 600;
      const cA = document.createElement('canvas'); cA.width = W; cA.height = H;
      const cB = document.createElement('canvas'); cB.width = W; cB.height = H;
      const xA = cA.getContext('2d'); xA.drawImage(imgA, 0, 0);
      const xB = cB.getContext('2d'); xB.drawImage(imgB, 0, 0);
      const dA = xA.getImageData(0, 0, W, H).data;
      const dB = xB.getImageData(0, 0, W, H).data;

      function isEdge(d, x, y) {
        const i = (y * W + x) * 4;
        const r = d[i], g = d[i+1], b = d[i+2];
        const neighbors = [[x+1, y], [x, y+1], [x-1, y], [x, y-1]];
        for (const [nx, ny] of neighbors) {
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = (ny * W + nx) * 4;
          if (Math.abs(r - d[j]) > 16 || Math.abs(g - d[j+1]) > 16 || Math.abs(b - d[j+2]) > 16) {
            return true;
          }
        }
        return false;
      }

      function matchesNear(dSrc, dDst, x, y) {
        const i = (y * W + x) * 4;
        const r = dSrc[i], g = dSrc[i+1], b = dSrc[i+2];
        for (let dy = -1; dy <= 1; dy++) {
          const ny = y + dy;
          if (ny < 0 || ny >= H) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const nx = x + dx;
            if (nx < 0 || nx >= W) continue;
            const j = (ny * W + nx) * 4;
            const diff = Math.max(Math.abs(r - dDst[j]), Math.abs(g - dDst[j+1]), Math.abs(b - dDst[j+2]));
            if (diff <= 32) return true;
          }
        }
        return false;
      }

      let edgeTotal = 0;
      let edgeMatch = 0;
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          const eA = isEdge(dA, x, y);
          const eB = isEdge(dB, x, y);
          if (eA || eB) {
            edgeTotal++;
            const ok = (!eA || matchesNear(dA, dB, x, y)) && (!eB || matchesNear(dB, dA, x, y));
            if (ok) edgeMatch++;
          }
        }
      }
      return edgeTotal === 0 ? 100 : (edgeMatch / edgeTotal) * 100;
    })()`);

    // 4. Score layout (§7.1: within 1 px on x, y, w, h)
    let layoutPass = 0;
    const layoutTotal = refData.ids.length;
    const layoutMismatches = [];
    for (const id of refData.ids) {
      const exp = refData.layout[id];
      const got = umbraOut.layoutRes[id];
      if (exp === null && got === null) {
        layoutPass++;
      } else if (exp && got &&
        Math.abs(exp[0] - got[0]) <= 1.0 &&
        Math.abs(exp[1] - got[1]) <= 1.0 &&
        Math.abs(exp[2] - got[2]) <= 1.0 &&
        Math.abs(exp[3] - got[3]) <= 1.0) {
        layoutPass++;
      } else {
        layoutMismatches.push({ id, expected: exp, got });
      }
    }

    // 5. Score computed styles (§7.3)
    let computedPass = 0;
    const computedTotal = refData.ids.length * COMPUTED_14.length;
    const computedMismatches = [];
    for (const id of refData.ids) {
      for (const prop of COMPUTED_14) {
        const exp = normalizeComputedValue(refData.computed[id][prop]);
        const got = normalizeComputedValue(umbraOut.computedRes[id] && umbraOut.computedRes[id][prop]);
        if (exp === got) {
          computedPass++;
        } else {
          computedMismatches.push({ id, prop, expected: exp, got });
        }
      }
    }

    // 6. Score hit-testing (§7.4)
    let hitPass = 0;
    let hitTotal = 0;
    for (let i = 0; i < hitPoints.length; i++) {
      if (refData.hits[i] !== null) {
        hitTotal++;
        if (umbraOut.hitRes[i] === refData.hits[i]) hitPass++;
      }
    }

    pageResults.push({
      name: page.name,
      category: page.category,
      inputHash,
      layoutPass,
      layoutTotal,
      layoutMismatches,
      paintAgreement: Number(paintAgreement.toFixed(2)),
      paintPass: paintAgreement >= 99.0,
      computedPass,
      computedTotal,
      computedMismatches,
      hitPass,
      hitTotal
    });
  }

  const honestyCounts = await browser.eval(`window.__HONESTY__.counts`);

  refClient.close();
  await browser.close();

  return {
    envLabel,
    umbraHash,
    budgetExceeded,
    honestyCounts,
    pageResults
  };
}

if (require.main === module) {
  (async () => {
    const corpusDir = path.resolve(__dirname, '../corpus');
    const index = JSON.parse(fs.readFileSync(path.join(corpusDir, 'index.json'), 'utf8'));
    const pages = index.map((rel) => ({
      name: rel,
      category: rel.split('/')[0],
      html: fs.readFileSync(path.join(corpusDir, rel + '.html'), 'utf8')
    }));
    const res = await runDifferential(path.resolve(__dirname, '../umbra.html'), pages);
    const cats = {};
    let lP = 0, lT = 0, cP = 0, cT = 0, hP = 0, hT = 0, pPass = 0, pSum = 0;
    for (const r of res.pageResults) {
      lP += r.layoutPass; lT += r.layoutTotal;
      cP += r.computedPass; cT += r.computedTotal;
      hP += r.hitPass; hT += r.hitTotal;
      if (r.paintPass) pPass++;
      pSum += r.paintAgreement;
      if (!cats[r.category]) cats[r.category] = { lP: 0, lT: 0, cP: 0, cT: 0, hP: 0, hT: 0, pSum: 0, pN: 0, pPass: 0 };
      const c = cats[r.category];
      c.lP += r.layoutPass; c.lT += r.layoutTotal;
      c.cP += r.computedPass; c.cT += r.computedTotal;
      c.hP += r.hitPass; c.hT += r.hitTotal;
      c.pSum += r.paintAgreement; c.pN++;
      if (r.paintPass) c.pPass++;
    }
    console.log('Env:', res.envLabel);
    console.log('Honesty counts:', JSON.stringify(res.honestyCounts));
    console.log(`TOTAL Layout: ${lP}/${lT} | Paint: ${pPass}/${res.pageResults.length} (>=99%), mean ${(pSum/res.pageResults.length).toFixed(2)}% | Computed: ${cP}/${cT} | Hit: ${hP}/${hT}`);
    for (const [cat, c] of Object.entries(cats)) {
      console.log(`  ${cat.padEnd(10)} Layout ${c.lP}/${c.lT} | Paint ${(c.pSum/c.pN).toFixed(2)}% (${c.pPass}/${c.pN}) | Comp ${c.cP}/${c.cT} | Hit ${c.hP}/${c.hT}`);
    }
    // Print mismatches for debugging
    for (const r of res.pageResults) {
      if (r.layoutMismatches.length > 0) {
        console.log(`  [LAYOUT MISS] ${r.name}:`, JSON.stringify(r.layoutMismatches.slice(0, 4)));
      }
      if (r.computedMismatches.length > 0) {
        console.log(`  [COMP MISS] ${r.name}:`, JSON.stringify(r.computedMismatches.slice(0, 4)));
      }
    }
  })().catch((e) => { console.error(e); process.exit(1); });
}

module.exports = { runDifferential, COMPUTED_14, normalizeComputedValue, sha256 };
