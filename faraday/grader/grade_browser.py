#!/usr/bin/env python3
"""Faraday grader, real-browser half. Usage: grade_browser.py <html> faraday|v13 > result.json
B1 zero page errors and zero network requests across the whole session
B2 each of the 7 views renders (centre region has >= 3 distinct colour clusters)
B3 each of the 7 demos loads and simulates in the page
B4 the in-page verification bench: every row passes (self-report, recorded as such)
B5 (faraday only) analytic + demo checks give identical numbers in the browser and in Node
v13 is driven through its own page functions (setView, loadPreset, runVerificationSuite) for the baseline."""
import json, sys, time, os, tempfile
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
html = open(sys.argv[1], encoding='utf-8').read(); kind = sys.argv[2]
VIEWS = ['schematic', 'library', 'pcb', 'netlist', 'sweep', 'audio', 'verify']
DEMOS = ['chua', 'fuzz', 'bjt_amp', 'rlc', 'bridge', 'multivib', 'cmos']

def clusters(path, min_pct=0.008, merge=38.0):
    a = np.array(Image.open(path).convert('RGB')); h, w, _ = a.shape
    c = a[int(h * .15):int(h * .85), int(w * .2):int(w * .8), :]
    q = ((c // 24) * 24 + 12).reshape(-1, 3); vals, cnt = np.unique(q, axis=0, return_counts=True); out = []
    for i in np.argsort(-cnt):
        if cnt[i] < len(q) * min_pct: continue
        v = vals[i].astype(float)
        if all(np.linalg.norm(v - np.array(o)) >= merge for o in out): out.append(v.tolist())
    return len(out)

H = {'v13': {'view': "(v)=>setView(v)", 'demo': "(k)=>{loadPreset(k); return {ok: State.tranResult && State.tranResult.nodeTraces ? true : false};}",
             'visible': "(v)=>{const e=document.getElementById('view-'+v); return !!e && e.offsetParent!==null && e.innerText.trim().length>20;}",
             'bench': "async()=>{runVerificationSuite(); await new Promise(r=>setTimeout(r,4000)); return [...document.querySelectorAll('#verify-tbody tr')].map(tr=>{const t=[...tr.querySelectorAll('td')].map(x=>x.innerText.trim()); return {name:t[0], pass:t[4]==='PASS'};});}"},
     'faraday': {'view': "(v)=>window.__FARADAY__.setView(v)", 'visible': "(v)=>window.__FARADAY__.viewVisible(v)", 'demo': "(k)=>window.__FARADAY__.loadDemo(k)", 'bench': "async()=>await window.__FARADAY__.runBench()"}}[kind]
res = {'kind': kind, 'checks': []}
def check(id_, name, target, measured, ok): res['checks'].append({'id': id_, 'name': name, 'target': target, 'measured': measured, 'pass': bool(ok)})
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs, reqs = [], []
    pg.on('pageerror', lambda e: errs.append(str(e)[:200])); pg.on('console', lambda m: errs.append(m.text[:200]) if m.type == 'error' else None)
    pg.on('request', lambda r: reqs.append(r.url) if not r.url.startswith(('data:', 'about:', 'blob:')) else None)
    pg.set_content(html, wait_until='load'); time.sleep(2.0); tmp = tempfile.mkdtemp()
    for v in VIEWS:
        try:
            pg.evaluate(H['view'], v); time.sleep(1.2 if v in ('pcb', 'verify') else 0.6); f = os.path.join(tmp, v + '.png'); pg.screenshot(path=f); n = clusters(f)
            need = 3 if v in ('schematic', 'pcb', 'library') else 2
            vis = pg.evaluate(H['visible'], v)
            check('B2:' + v, 'view renders: ' + v, f'>= {need} colour clusters, panel visible with content', {'clusters': n, 'visible': vis}, n >= need and vis)
        except Exception as e: check('B2:' + v, 'view renders: ' + v, '>= 3 colour clusters', 'ERROR ' + str(e)[:120], False)
    pg.evaluate(H['view'], 'schematic')
    for k in DEMOS:
        try:
            r = pg.evaluate(H['demo'], k); time.sleep(0.3); check('B3:' + k, 'demo loads and simulates: ' + k, 'ok', r, bool(r and r.get('ok')))
        except Exception as e: check('B3:' + k, 'demo loads and simulates: ' + k, 'ok', 'ERROR ' + str(e)[:120], False)
    try:
        rows = pg.evaluate(H['bench']); fails = [r['name'] for r in rows if not r['pass']]
        check('B4', 'in-page bench (self-report)', 'all rows pass, >= 18 rows', {'rows': len(rows), 'fails': fails}, len(rows) >= 18 and not fails)
    except Exception as e: check('B4', 'in-page bench (self-report)', 'all rows pass', 'ERROR ' + str(e)[:120], False)
    if kind == 'faraday':
        for name, fn in (('analytic.js', 'runAnalytic'), ('demos.js', 'runDemos')):
            pg.add_script_tag(content=open(os.path.join(HERE, name), encoding='utf-8').read())
        demos = json.load(open(os.path.join(HERE, '..', 'demos.json')))['demos']
        res['browserAnalytic'] = pg.evaluate("()=>runAnalytic(window.__FARADAY__.core)")
        res['browserDemos'] = pg.evaluate("(d)=>runDemos(window.__FARADAY__.core, d)", demos)
    time.sleep(0.5)
    check('B1', 'zero page errors, zero network requests', '0 / 0', {'errors': errs[:10], 'requests': reqs[:10]}, not errs and not reqs)
    b.close()
res['pass'] = sum(c['pass'] for c in res['checks']); res['total'] = len(res['checks'])
print(json.dumps(res, indent=1))
