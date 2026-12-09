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
