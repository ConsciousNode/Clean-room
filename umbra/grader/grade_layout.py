#!/usr/bin/env python3
"""Umbra layout grader: Chromium is the judge.
For every corpus page, every element with an id: Chromium's border box (getBoundingClientRect, 800x600 viewport,
DPR 1) vs the engine's border box. Match = |dx|,|dy|,|dw|,|dh| <= TOL px. An element Chromium doesn't render
(display:none, all zeros) matches when the engine reports no box or a zero box.
Engine contract (Umbra): window.__UMBRA__.layout(html, {width, height}) -> {id: [x, y, w, h] | null}.
Vanta is graded through vanta_shim.js, which presents Vanta through the same contract (grading only).
Usage: grade_layout.py --build <html> --kind umbra|vanta [--corpus corpus] [--control shift] [--out file.json]"""
import argparse, json, os, sys, time
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('--build'); A.add_argument('--kind', default='umbra'); A.add_argument('--corpus', default=os.path.join(os.path.dirname(__file__), 'corpus'))
A.add_argument('--control', default=''); A.add_argument('--out', default=''); a = A.parse_args()
TOL, W, H = 1.0, 800, 600
pages = json.load(open(os.path.join(a.corpus, 'index.json')))
REF_JS = "()=>Object.fromEntries([...document.querySelectorAll('[id]')].map(e=>{const r=e.getBoundingClientRect();return [e.id,[r.x,r.y,r.width,r.height]]}))"
def match(r, e):
    if all(abs(v) < 1e-9 for v in r): return e is None or all(abs(v) <= TOL for v in e[2:])
    return e is not None and all(abs(r[i] - e[i]) <= TOL for i in range(4))
res = {'kind': a.kind, 'build': os.path.basename(a.build), 'control': a.control, 'tol': TOL, 'viewport': [W, H], 'pages': {}}
with sync_playwright() as p:
    br = p.chromium.launch()
    ref_pg = br.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
    eng = br.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    eng.set_content(open(a.build).read(), wait_until='load'); time.sleep(1.5)
    if a.kind in ('vanta', 'chromium'): eng.add_script_tag(content=open(os.path.join(os.path.dirname(__file__), a.kind + '_shim.js')).read())
    ref_pg2 = br.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
    for k in pages:
        html = open(os.path.join(a.corpus, k + '.html')).read()
        ref_pg.set_content(html); ref = ref_pg.evaluate(REF_JS)
        ref_pg2.set_content(html); ref2 = ref_pg2.evaluate(REF_JS)
        stable = all(match(ref[i], ref2.get(i)) for i in ref)
        try: got = eng.evaluate("([h,w,hh])=>window.__UMBRA__.layout(h,{width:w,height:hh})", [html, W, H])
        except Exception as ex: got = {'__error__': str(ex)[:200]}
        if a.control == 'shift': got = {i: (None if v is None else [v[0] + 2, v[1] + 2, v[2], v[3]]) for i, v in got.items() if not i.startswith('__')}
        els = {i: {'ref': [round(v, 2) for v in ref[i]], 'got': (None if got.get(i) is None else [round(v, 2) for v in got[i]]), 'ok': match(ref[i], got.get(i))} for i in ref}
        res['pages'][k] = {'stable': stable, 'error': got.get('__error__') if isinstance(got, dict) else None, 'n': len(els), 'ok': sum(e['ok'] for e in els.values()), 'els': els}
    br.close()
cats = {}
for k, v in res['pages'].items():
    c = cats.setdefault(k.split('/')[0], [0, 0]); c[0] += v['ok']; c[1] += v['n']
res['categories'] = {c: {'ok': o, 'n': n, 'pct': round(100 * o / n, 1)} for c, (o, n) in sorted(cats.items())}
O = sum(c[0] for c in cats.values()); N = sum(c[1] for c in cats.values())
res['total'] = {'ok': O, 'n': N, 'pct': round(100 * O / N, 1)}; res['allRefStable'] = all(v['stable'] for v in res['pages'].values())
if a.out: json.dump(res, open(a.out, 'w'), indent=1)
print(f"{a.kind}{' control=' + a.control if a.control else ''}: {O}/{N} elements match Chromium ({res['total']['pct']}%), reference stable: {res['allRefStable']}")
for c, v in res['categories'].items(): print(f"  {c:10s} {v['ok']:3d}/{v['n']:3d}  {v['pct']:5.1f}%")
