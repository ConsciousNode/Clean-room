// Control only: real Chromium presented through Umbra's layout contract via a WxH iframe. Must score 100%.
window.__UMBRA__ = { layout(html, opt) { return new Promise(res => {
  const f = document.createElement('iframe'); f.style.cssText = `position:fixed;left:0;top:0;border:0;width:${opt.width}px;height:${opt.height}px`;
  f.onload = () => { const d = f.contentDocument; const o = {};
    for (const e of d.querySelectorAll('[id]')) { const r = e.getBoundingClientRect(); o[e.id] = [r.x, r.y, r.width, r.height]; }
    f.remove(); res(o); };
  f.srcdoc = html; document.body.appendChild(f); }); } };
