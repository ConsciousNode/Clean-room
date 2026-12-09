// Control only: real Chromium through the feature contracts (iframe). Must score 100%.
(function () { const mk = (html, opt) => new Promise(res => { const f = document.createElement('iframe');
  f.style.cssText = `position:fixed;left:0;top:0;border:0;width:${opt.width}px;height:${opt.height}px`; f.onload = () => res(f); f.srcdoc = html; document.body.appendChild(f); });
  window.__UMBRA__ = { async computed(html, opt, ids, props) { const f = await mk(html, opt); const w = f.contentWindow, d = f.contentDocument, o = {};
      for (const id of ids) { const e = d.getElementById(id); const s = w.getComputedStyle(e); o[id] = {}; for (const p of props) o[id][p] = s.getPropertyValue(p); } f.remove(); return o; },
    async hit(html, opt, pts) { const f = await mk(html, opt); const d = f.contentDocument;
      const out = pts.map(([x, y]) => { let e = d.elementFromPoint(x, y); while (e && !e.id) e = e.parentElement; return e ? e.id : null; }); f.remove(); return out; } }; })();
