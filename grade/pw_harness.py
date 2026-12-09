#!/usr/bin/env python3
"""Playwright port of Winston's tests/browser_harness.py (Selenium unavailable here). Same checks, same cluster
function, same seeds. Usage: pw_harness.py <html> -> JSON on stdout. Flat-ground mutant edits are Winston-source
anchored; if none of them apply, the mutant is reported as 'anchors_absent' instead of run."""
import json, sys, os, tempfile, time
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

def count_lower_half_clusters(img_path, min_pct=0.008, merge_dist=38.0):
    arr = np.array(Image.open(img_path).convert('RGB')); h, w, _ = arr.shape
    lower = arr[h // 2:, int(w * 0.25):int(w * 0.75), :]
    q = (lower // 24) * 24 + 12; flat = q.reshape(-1, 3)
    vals, counts = np.unique(flat, axis=0, return_counts=True); total = flat.shape[0]
    clusters = []
    for idx in np.argsort(-counts):
        if counts[idx] < total * min_pct: continue
        c = vals[idx].astype(float)
        if all(np.linalg.norm(c - np.array(cl['rgb'])) >= merge_dist for cl in clusters):
            clusters.append({'rgb': [int(x) for x in c.tolist()], 'pct': round(float(counts[idx] / total * 100.0), 2)})
    return clusters

SIM = """() => { const W = window.__WINSTON__.core;
  const t101 = W.runTcpTransfer({ seed: 101, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main', recordDraws: false });
  const f777 = W.runSingle3DFlight(777, 210, 0.3, null); const b1 = W.runBergenScenario(1);
  return { t101Hash: W.sha256String(JSON.stringify(t101)), f777Hash: W.sha256String(JSON.stringify(f777)), b1Hash: W.sha256String(JSON.stringify(b1)) }; }"""

def main():
    html = open(sys.argv[1], encoding='utf-8').read(); tmp = tempfile.mkdtemp()
    out = {'resolution': '1280x720', 'rendererBackend': 'Playwright Chromium headless + SwiftShader WebGL'}
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'])
        pg = b.new_page(viewport={'width': 1280, 'height': 720})
        errs, reqs = [], []
        pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        pg.on('pageerror', lambda e: errs.append('pageerror: ' + str(e)))
        pg.on('request', lambda r: reqs.append(r.url) if not r.url.startswith(('data:', 'about:', 'blob:')) else None)
        pg.set_content(html, wait_until='load'); time.sleep(1.4)
        st = pg.evaluate('() => window.__WINSTON__.getState()')
        out['useThree'] = bool(st.get('useThree')); out['browserParamsHash'] = st.get('paramsHash')
        out['browserSimHashes'] = pg.evaluate(SIM)
        f = os.path.join(tmp, 'relay.png'); pg.screenshot(path=f); out['relayClusters'] = count_lower_half_clusters(f)
        pg.evaluate("() => window.__WINSTON__.setMode('free')"); time.sleep(1.0)
        f = os.path.join(tmp, 'free.png'); pg.screenshot(path=f); out['freeClusters'] = count_lower_half_clusters(f)
        perf = {}
        for qv in ['low', 'medium', 'high']:
            pg.evaluate(f"() => {{ window.__WINSTON__.setQuality('{qv}'); window.__WINSTON__.clearFrameTimes(); }}"); time.sleep(1.8)
            fts = pg.evaluate('() => window.__WINSTON__.getFrameTimes()') or []
            perf[qv] = {'frames': len(fts), 'meanMs': round(sum(fts) / len(fts), 2) if fts else None}
        out['frameTimes'] = perf
        out['consoleErrors'] = list(errs); out['networkRequests'] = list(reqs)
        edits = [('const terrMat = new THREE.MeshLambertMaterial({ vertexColors: true });', 'const terrMat = new THREE.MeshBasicMaterial({ color: 0x2d6a8a });'),
                 ('worldGroup.add(postInst);', ''), ('worldGroup.add(pm);', ''), ('worldGroup.add(fm);', ''), ('worldGroup.add(cm);', '')]
        applied = [a for a, _ in edits if a in html]
        out['flatMutantAnchorsFound'] = len(applied)
        if applied:
            fh = html
            for a, r in edits: fh = fh.replace(a, r)
            pg.set_content(fh, wait_until='load'); time.sleep(1.0)
            f = os.path.join(tmp, 'flat.png'); pg.screenshot(path=f); out['flatMutantClusters'] = count_lower_half_clusters(f)
        else:
            out['flatMutantClusters'] = 'anchors_absent'
        b.close()
    print(json.dumps(out))
main()
