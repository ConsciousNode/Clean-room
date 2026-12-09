#!/usr/bin/env python3
import io
import json
import os
import sys
import time

try:
    import numpy as np
    from PIL import Image
    from selenium import webdriver
    from selenium.webdriver.chrome.options import Options
    from selenium.webdriver.chrome.service import Service
except Exception as e:
    print(json.dumps({"skipped": True, "reason": f"Missing Python browser driver/deps: {e}"}))
    sys.exit(0)


def count_color_clusters(png_bytes, lower_half=True, exclude_hud_left=340):
    """Quantize lower-half ground pixels into 24-step RGB bins and count distinct clusters >= 0.4% area."""
    img = Image.open(io.BytesIO(png_bytes)).convert("RGB")
    arr = np.asarray(img)
    h, w, _ = arr.shape
    y0 = h // 2 if lower_half else 0
    x0 = min(exclude_hud_left, w // 3)
    crop = arr[y0:, x0:, :]
    q = (crop // 24).reshape(-1, 3)
    packed = q[:, 0].astype(np.int32) * 10000 + q[:, 1].astype(np.int32) * 100 + q[:, 2].astype(np.int32)
    vals, counts = np.unique(packed, return_counts=True)
    min_pixels = int(packed.size * 0.004)
    major = [(int(v), int(c)) for v, c in zip(vals, counts) if c >= min_pixels]
    centers = []
    for v, c in sorted(major, key=lambda x: -x[1]):
        r, g, b = v // 10000, (v // 100) % 100, v % 100
        merged = False
        for cr, cg, cb in centers:
            if max(abs(r - cr), abs(g - cg), abs(b - cb)) <= 1:
                merged = True
                break
        if not merged:
            centers.append((r, g, b))
    return len(centers), centers[:10]


def make_driver():
    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--window-size=1280,720")
    opts.add_argument("--use-gl=angle")
    opts.add_argument("--use-angle=swiftshader")
    opts.add_argument("--enable-unsafe-swiftshader")
    opts.add_argument("--enable-webgl")
    opts.add_argument("--ignore-gpu-blocklist")
    opts.set_capability("goog:loggingPrefs", {"browser": "ALL"})
    chromedriver = "/usr/bin/chromedriver"
    service = Service(executable_path=chromedriver) if os.path.exists(chromedriver) else Service()
    driver = webdriver.Chrome(service=service, options=opts)
    driver.set_window_size(1280, 720)
    return driver


def load_html(driver, html_text):
    driver.get("about:blank")
    driver.execute_script("document.open(); document.write(arguments[0]); document.close();", html_text)
    time.sleep(1.2)


def run_browser_suite(html_path):
    html_src = open(html_path, "r", encoding="utf-8").read()
    driver = make_driver()
    try:
        load_html(driver, html_src)

        env_info = driver.execute_script("""
          const c = document.createElement('canvas');
          const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
          let renderer = 'none';
          if (gl) {
            const dbg = gl.getExtension('WEBGL_debug_renderer_info');
            renderer = dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER);
          }
          return {
            userAgent: navigator.userAgent,
            webglRenderer: renderer,
            viewport: [window.innerWidth, window.innerHeight],
            winstonState: window.__WINSTON__ ? window.__WINSTON__.getState() : null
          };
        """)

        net_entries = driver.execute_script("return performance.getEntriesByType('resource').map(e => e.name);")
        ext_net = [u for u in net_entries if u.startswith("http://") or u.startswith("https://")]

        browser_tcp_hash = driver.execute_script("""
          const r = window.__WINSTON__.core.runTcpTransfer({
            seed: 42, encoding: 'ternary', tcpMode: 'avian', rainLevel: 'dry', payloadName: 'CARPET/main'
          });
          return { success: r.success, hashMatch: r.hashMatch, sentTryteHash: r.sentTryteHash, completionTimeS: r.completionTimeS, pigeonsDispatched: r.pigeonsDispatched };
        """)

        # Pixel cluster test in Packet Relay mode
        driver.execute_script("window.__WINSTON__.setMode('relay');")
        time.sleep(0.8)
        relay_png = driver.get_screenshot_as_png()
        relay_clusters, _ = count_color_clusters(relay_png, lower_half=True, exclude_hud_left=340)

        # Pixel cluster test in Free Flight mode
        driver.execute_script("window.__WINSTON__.setMode('free');")
        time.sleep(0.8)
        free_png = driver.get_screenshot_as_png()
        free_clusters, _ = count_color_clusters(free_png, lower_half=True, exclude_hud_left=40)

        # Frame times at low, medium, high quality (1280x720)
        frame_times = {}
        for q in ["low", "medium", "high"]:
            driver.execute_script(f"window.__WINSTON__.setQuality('{q}'); window.__WINSTON__.clearFrameTimes();")
            time.sleep(1.0)
            fts = driver.execute_script("return window.__WINSTON__.getFrameTimes();")
            if fts:
                s_fts = sorted(fts)
                frame_times[q] = {
                    "samples": len(fts),
                    "medianMs": round(s_fts[len(s_fts) // 2], 2),
                    "p95Ms": round(s_fts[int(len(s_fts) * 0.95)], 2),
                    "meanMs": round(sum(fts) / len(fts), 2)
                }
            else:
                frame_times[q] = {"samples": 0, "medianMs": None, "p95Ms": None, "meanMs": None}

        logs = driver.get_log("browser")
        console_errors = [l for l in logs if l.get("level") == "SEVERE"]

        # Mutant 16: paint ground one flat color in an in-memory copy
        mut16_src = html_src.replace(
            "const terrain = new THREE.Mesh(tGeo, new THREE.MeshLambertMaterial({ vertexColors: true }));",
            "const terrain = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI/2), new THREE.MeshBasicMaterial({ color: 0x557744 })); worldMeshes.add(terrain); scene.add(worldMeshes); return;"
        )
        load_html(driver, mut16_src)
        driver.execute_script("window.__WINSTON__.setMode('free');")
        time.sleep(0.7)
        mut_png = driver.get_screenshot_as_png()
        mut16_clusters, _ = count_color_clusters(mut_png, lower_half=True, exclude_hud_left=40)

        print(json.dumps({
            "skipped": False,
            "envInfo": env_info,
            "externalNetworkRequests": ext_net,
            "consoleErrors": console_errors,
            "browserTcpParity": browser_tcp_hash,
            "relayClusters": relay_clusters,
            "freeClusters": free_clusters,
            "frameTimes": frame_times,
            "mutant16Clusters": mut16_clusters
        }))
    finally:
        driver.quit()


if __name__ == "__main__":
    run_browser_suite(sys.argv[1])
