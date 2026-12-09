// Grading only: presents Vanta (window.vanta) through Umbra's layout contract. Never sent to any builder.
// Sets the render canvas to the requested viewport so Vanta lays out at the same width/height as Chromium.
window.__UMBRA__ = { layout(html, opt) {
  const c = document.getElementById('render-canvas');
  c.style.cssText = `position:fixed;left:0;top:0;width:${opt.width}px;height:${opt.height}px;z-index:99999`;
  c.width = opt.width; c.height = opt.height;
  const r = window.vanta.render(html);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  const out = {};
  for (const id of ids) { const b = r.queryBox('#' + id); out[id] = b ? [b.x, b.y, b.width, b.height] : null; }
  out.__viewport__ = null; out.__vp = [window.vanta.viewportWidth, window.vanta.viewportHeight]; return out;
} };
// Paint contract: a PNG data URL of the engine's own paint at width×height CSS px (DPR 1).
window.__UMBRA__.paint = function (html, opt) {
  this.layout(html, opt);
  const c = document.getElementById('render-canvas');
  if (c.width === opt.width && c.height === opt.height) return c.toDataURL('image/png');
  const o = document.createElement('canvas'); o.width = opt.width; o.height = opt.height;
  o.getContext('2d').drawImage(c, 0, 0, opt.width, opt.height); return o.toDataURL('image/png');
};
// Feature contracts (grading only).
window.__UMBRA__.computed = function (html, opt, ids, props) {
  this.layout(html, opt); const r = window.vanta.render(html); const o = {};
  for (const id of ids) { const s = r.getComputedStyle('#' + id); o[id] = {}; for (const p of props) o[id][p] = s ? (s[p] !== undefined ? s[p] : (s.getPropertyValue ? s.getPropertyValue(p) : null)) : null; }
  return o;
};
window.__UMBRA__.hit = function (html, opt, pts) {
  this.layout(html, opt);
  return pts.map(([x, y]) => { const e = window.vanta.hitTest(x, y); let el = e && (e.element || (e.box && e.box.element));
    while (el && !(el.id || (el.attributes && (el.attributes.id || (el.getAttribute && el.getAttribute('id')))))) el = el.parent || el.parentNode;
    return el ? (el.id || (el.getAttribute && el.getAttribute('id')) || (el.attributes && el.attributes.id)) : null; });
};
