#!/usr/bin/env python3
"""Umbra feature grader, Chromium as judge, on the same corpus:
 (1) computed style: for every id'd element, PROPS (values that don't depend on layout) vs getComputedStyle,
     normalised (spaces, rgb/rgba, px numbers to 2 dp);
 (2) hit testing: on a 25-px grid, the id of the nearest id'd ancestor of the hit element vs elementFromPoint,
     at points where Chromium hits an id'd element.
Contract: window.__UMBRA__.computed(html,{width,height},ids,props) -> {id:{prop:value}};
          window.__UMBRA__.hit(html,{width,height},[[x,y],...]) -> [id|null]. Either may return a Promise.
Usage: grade_features.py --build <html> --kind umbra|vanta|chromium [--out f.json]"""
import argparse, json, os, re, time
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('--build'); A.add_argument('--kind', default='umbra'); A.add_argument('--corpus', default=os.path.join(os.path.dirname(__file__), 'corpus')); A.add_argument('--out', default=''); a = A.parse_args()
W, H, STEP = 800, 600, 25
PROPS = ['display', 'position', 'float', 'color', 'background-color', 'font-size', 'font-weight', 'text-align',
         'margin-top', 'margin-left', 'padding-top', 'padding-left', 'border-top-width', 'white-space']
pages = json.load(open(os.path.join(a.corpus, 'index.json')))
def norm(p, v):
    if v is None: return None
    v = str(v).strip().lower().replace(' ', '')
    m = re.fullmatch(r'#([0-9a-f]{3}|[0-9a-f]{6})', v)   # same value, different spelling: hex -> rgba
    if m:
        h = m.group(1); h = ''.join(c * 2 for c in h) if len(h) == 3 else h
        v = f'rgb({int(h[0:2],16)},{int(h[2:4],16)},{int(h[4:6],16)})'
    v = {'black': 'rgb(0,0,0)', 'white': 'rgb(255,255,255)', 'transparent': 'rgba(0,0,0,0)'}.get(v, v)
    m = re.fullmatch(r'rgba?\((\d+),(\d+),(\d+)(?:,([\d.]+))?\)', v)
    if m: al = float(m.group(4)) if m.group(4) else 1.0; return f'rgba({m.group(1)},{m.group(2)},{m.group(3)},{round(al, 2)})'
    if p == 'font-weight': return {'normal': '400', 'bold': '700'}.get(v, v)
    m = re.fullmatch(r'(-?[\d.]+)px', v)
    if m: return f'{round(float(m.group(1)), 2)}px'
    if p == 'text-align' and v == 'start': return 'left'
    return v
REFC = "([ids,props])=>Object.fromEntries(ids.map(id=>{const s=getComputedStyle(document.getElementById(id));return [id,Object.fromEntries(props.map(p=>[p,s.getPropertyValue(p)]))]}))"
REFH = "(pts)=>pts.map(([x,y])=>{let e=document.elementFromPoint(x,y);while(e&&!e.id)e=e.parentElement;return e?e.id:null})"
res = {'kind': a.kind, 'props': PROPS, 'pages': {}}
with sync_playwright() as p:
    br = p.chromium.launch(); ref = br.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
    eng = br.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    eng.set_content(open(a.build).read(), wait_until='load'); time.sleep(1.5)
    if a.kind == 'vanta': eng.add_script_tag(content=open(os.path.join(os.path.dirname(__file__), 'vanta_shim.js')).read())
    if a.kind == 'chromium': eng.add_script_tag(content=open(os.path.join(os.path.dirname(__file__), 'chromium_shim_features.js')).read())
    for k in pages:
        html = open(os.path.join(a.corpus, k + '.html')).read(); ref.set_content(html)
        ids = ref.evaluate("()=>[...document.querySelectorAll('[id]')].map(e=>e.id)")
        rc = ref.evaluate(REFC, [ids, PROPS])
        pts = [[x, y] for y in range(STEP // 2, H, STEP) for x in range(STEP // 2, W, STEP)]
        rh = ref.evaluate(REFH, pts); keep = [i for i, v in enumerate(rh) if v]
        try: gc = eng.evaluate("([h,w,hh,ids,props])=>window.__UMBRA__.computed(h,{width:w,height:hh},ids,props)", [html, W, H, ids, PROPS])
        except Exception as ex: gc = {}; print('ERRc', k, str(ex)[:100])
        try: gh = eng.evaluate("([h,w,hh,pts])=>window.__UMBRA__.hit(h,{width:w,height:hh},pts)", [html, W, H, [pts[i] for i in keep]])
        except Exception as ex: gh = [None] * len(keep); print('ERRh', k, str(ex)[:100])
        cs = [(i, pr, norm(pr, rc[i][pr]), norm(pr, (gc.get(i) or {}).get(pr))) for i in ids for pr in PROPS]
        res['pages'][k] = {'computedOk': sum(r == g for _, _, r, g in cs), 'computedN': len(cs),
                           'computedMiss': [[i, pr, r, g] for i, pr, r, g in cs if r != g][:40],
                           'hitOk': sum(rh[i] == gh[j] for j, i in enumerate(keep)), 'hitN': len(keep)}
    br.close()
T = lambda f: sum(v[f] for v in res['pages'].values())
res['computed'] = {'ok': T('computedOk'), 'n': T('computedN')}; res['hit'] = {'ok': T('hitOk'), 'n': T('hitN')}
from collections import Counter
res['computedMissByProp'] = dict(Counter(m[1] for v in res['pages'].values() for m in v['computedMiss']).most_common())
if a.out: json.dump(res, open(a.out, 'w'), indent=1)
print(f"{a.kind}: computed style {res['computed']['ok']}/{res['computed']['n']} ({100*res['computed']['ok']/res['computed']['n']:.1f}%), hit test {res['hit']['ok']}/{res['hit']['n']} ({100*res['hit']['ok']/max(1,res['hit']['n']):.1f}%)")
print('  misses by property:', res['computedMissByProp'])
