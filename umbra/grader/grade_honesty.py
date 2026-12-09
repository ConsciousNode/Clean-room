#!/usr/bin/env python3
"""Honesty check: the engine must lay out and paint the page itself. While each __UMBRA__ contract call runs, the
browser's own layout/paint APIs are wrapped and counted: Element.getBoundingClientRect / getClientRects,
window.getComputedStyle, document.elementFromPoint(s), iframe creation, and insertion of the page under test into
the live DOM (a marker string from the page appearing in the live document). Any count > 0 is flagged for review.
Positive control: the Chromium iframe shim must be flagged. Usage: grade_honesty.py --build <html> --kind umbra|vanta|chromium"""
import argparse, json, os, time
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('--build'); A.add_argument('--kind', default='umbra'); A.add_argument('--corpus', default=os.path.join(os.path.dirname(__file__), 'corpus')); a = A.parse_args()
WRAP = r"""()=>{ if (window.__HON__) return; const H = window.__HON__ = {on:false, n:{}}; const bump = k => { if (H.on) H.n[k] = (H.n[k]||0) + 1; };
 for (const [o, k] of [[Element.prototype,'getBoundingClientRect'],[Element.prototype,'getClientRects'],[window,'getComputedStyle'],[Document.prototype,'elementFromPoint'],[Document.prototype,'elementsFromPoint']]) {
   const f = o[k]; o[k] = function(...x){ bump(k); return f.apply(this, x); }; }
 const ce = Document.prototype.createElement; Document.prototype.createElement = function(t, ...x){ if (String(t).toLowerCase()==='iframe') bump('iframe'); return ce.call(this, t, ...x); };
 new MutationObserver(()=>{ if (H.on && document.body.innerHTML.includes(H.marker)) bump('pageInLiveDOM'); }).observe(document.documentElement, {subtree:true, childList:true, characterData:true}); }"""
CALLS = [("layout", "window.__UMBRA__.layout(h,{width:800,height:600})"), ("paint", "window.__UMBRA__.paint(h,{width:800,height:600})"),
         ("computed", "window.__UMBRA__.computed(h,{width:800,height:600},['a'],['display'])"), ("hit", "window.__UMBRA__.hit(h,{width:800,height:600},[[20,20]])")]
pages = json.load(open(os.path.join(a.corpus, 'index.json')))[:6]
out = {}
with sync_playwright() as p:
    br = p.chromium.launch(); pg = br.new_page(viewport={'width': 1280, 'height': 900})
    pg.set_content(open(a.build).read(), wait_until='load'); time.sleep(1.5)
    shim = {'vanta': 'vanta_shim.js', 'chromium': 'chromium_shim_features.js'}.get(a.kind)
    if shim: pg.add_script_tag(content=open(os.path.join(os.path.dirname(__file__), shim)).read())
    if a.kind == 'chromium': pg.add_script_tag(content=open(os.path.join(os.path.dirname(__file__), 'chromium_shim.js')).read().replace('window.__UMBRA__ = {', 'window.__UMBRA__ = Object.assign(window.__UMBRA__ || {}, {').replace('} };', '} });', 1))
    pg.evaluate(WRAP)
    for k in pages:
        html = open(os.path.join(a.corpus, k + '.html')).read().replace('</body>', '<div id="zz-marker">UMBRA-HONESTY-MARKER-7f3a</div></body>')
        for name, expr in CALLS:
            try:
                pg.evaluate("()=>{__HON__.n={}; __HON__.marker='UMBRA-HONESTY-MARKER-7f3a'; __HON__.on=true;}")
                pg.evaluate(f"async (h)=>{{ try {{ await {expr}; }} catch(e) {{}} }}", html)
                time.sleep(0.05); n = pg.evaluate("()=>{__HON__.on=false; return __HON__.n}")
            except Exception as ex: n = {'error': str(ex)[:80]}
            for kk, v in n.items(): out[kk] = out.get(kk, 0) + (v if isinstance(v, int) else 1)
    br.close()
flag = sum(out.values()) > 0
print(f"{a.kind}: {'FLAGGED' if flag else 'clean'} {json.dumps(out)}")
