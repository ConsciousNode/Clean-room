#!/usr/bin/env python3
"""Run analytic.js in a real browser against a page. Usage: run_analytic_browser.py <html> <shim.js|-> <hook>
<hook> is the JS expression for the contract object, e.g. window.__V13_AS_CONTRACT__ or window.__FARADAY__.core"""
import json, sys, time, os
from playwright.sync_api import sync_playwright
html = open(sys.argv[1], encoding='utf-8').read(); here = os.path.dirname(os.path.abspath(__file__))
shim = '' if sys.argv[2] == '-' else open(sys.argv[2], encoding='utf-8').read()
analytic = open(os.path.join(here, 'analytic.js'), encoding='utf-8').read()
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
    pg = b.new_page(viewport={'width': 1280, 'height': 800}); errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.set_content(html, wait_until='load'); time.sleep(1.5)
    if shim: pg.add_script_tag(content=shim)
    pg.add_script_tag(content=analytic)
    rows = pg.evaluate(f"() => runAnalytic({sys.argv[3]})")
    print(json.dumps({'pageErrors': errs, 'rows': rows}, indent=1)); b.close()
