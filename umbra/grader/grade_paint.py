#!/usr/bin/env python3
"""Umbra paint grader: Chromium is the judge. For each corpus page, the engine's own paint (contract
window.__UMBRA__.paint(html,{width,height}) -> PNG data URL, 800x600, DPR 1) vs Chromium's screenshot of the page.
Score per page = share of EDGE pixels (box edges and glyph strokes in either image) whose max channel difference <= PIX_TOL (anti-aliasing tolerance) after a 1-px
neighbourhood search (a pixel matches if any reference pixel within 1 px matches), so sub-pixel text placement
doesn't dominate. Usage: grade_paint.py --build <html> --kind umbra|vanta|chromium [--control shift] [--out f.json]"""
import argparse, base64, io, json, os, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
A = argparse.ArgumentParser(); A.add_argument('--build'); A.add_argument('--kind', default='umbra'); A.add_argument('--corpus', default=os.path.join(os.path.dirname(__file__), 'corpus'))
A.add_argument('--control', default=''); A.add_argument('--out', default=''); A.add_argument('--save', default=''); a = A.parse_args()
W, H, PIX_TOL = 800, 600, 32
pages = json.load(open(os.path.join(a.corpus, 'index.json')))
def score(ref, got):
    if got.shape != ref.shape: return 0.0
    best = np.full(ref.shape[:2], 255, dtype=np.int16)
    for dy in (-1, 0, 1):
        for dx in (-1, 0, 1):
            s = np.roll(np.roll(ref, dy, 0), dx, 1)
            best = np.minimum(best, np.abs(s.astype(np.int16) - got.astype(np.int16)).max(axis=2))
    def edges(im):
        i = im.astype(np.int16); e = np.zeros(im.shape[:2], bool)
        e[:, :-1] |= np.abs(i[:, 1:] - i[:, :-1]).max(axis=2) > 24; e[:-1, :] |= np.abs(i[1:, :] - i[:-1, :]).max(axis=2) > 24
        return e
    ed = edges(ref) | edges(got)   # box edges and glyph strokes, in either image
    if not ed.any(): return 1.0
    return float(((best <= PIX_TOL) & ed).sum() / ed.sum())   # share of edge pixels that match within 1 px
res = {'kind': a.kind, 'control': a.control, 'pixTol': PIX_TOL, 'pages': {}}
with sync_playwright() as p:
    br = p.chromium.launch(); ref_pg = br.new_page(viewport={'width': W, 'height': H}, device_scale_factor=1)
    eng = br.new_page(viewport={'width': 1280, 'height': 900}, device_scale_factor=1)
    eng.set_content(open(a.build).read(), wait_until='load'); time.sleep(1.5)
    if a.kind in ('vanta',): eng.add_script_tag(content=open(os.path.join(os.path.dirname(__file__), a.kind + '_shim.js')).read())
    for k in pages:
        html = open(os.path.join(a.corpus, k + '.html')).read()
        ref_pg.set_content(html); time.sleep(0.05)
        ref = np.array(Image.open(io.BytesIO(ref_pg.screenshot())).convert('RGB'))
        if a.kind == 'chromium':  # control: a second load of the page itself
            ref_pg.set_content(html); time.sleep(0.05); got = np.array(Image.open(io.BytesIO(ref_pg.screenshot())).convert('RGB'))
        else:
            try:
                u = eng.evaluate("([h,w,hh])=>window.__UMBRA__.paint(h,{width:w,height:hh})", [html, W, H])
                got = np.array(Image.open(io.BytesIO(base64.b64decode(u.split(',', 1)[1]))).convert('RGB'))
            except Exception as ex: got = np.zeros((1, 1, 3), np.uint8); print('ERR', k, str(ex)[:120])
        if a.control == 'shift': got = np.roll(np.roll(got, 3, axis=1), 3, axis=0)  # diagonal: moves horizontal and vertical edges alike
        if a.save:
            os.makedirs(a.save, exist_ok=True); n = k.replace('/', '__')
            Image.fromarray(ref).save(f'{a.save}/{n}.ref.png'); Image.fromarray(got.astype(np.uint8)).save(f'{a.save}/{n}.got.png')
        res['pages'][k] = round(score(ref, got), 4)
    br.close()
cats = {}
for k, v in res['pages'].items(): cats.setdefault(k.split('/')[0], []).append(v)
res['categories'] = {c: round(float(np.mean(v)), 4) for c, v in sorted(cats.items())}
res['mean'] = round(float(np.mean(list(res['pages'].values()))), 4)
res['pagesAt99'] = sum(v >= 0.99 for v in res['pages'].values())
if a.out: json.dump(res, open(a.out, 'w'), indent=1)
print(f"{a.kind}{' control=' + a.control if a.control else ''}: mean pixel agreement {res['mean']*100:.2f}%, pages >= 99%: {res['pagesAt99']}/{len(pages)}")
for c, v in res['categories'].items(): print(f'  {c:10s} {v*100:6.2f}%')
