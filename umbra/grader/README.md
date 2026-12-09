# Umbra grader (layout)
Chromium is the judge. `make_corpus.py` writes 39 standard CSS pages in 13 categories (every measured element has an
id; every category except `defaults` states the UA defaults it relies on). `grade_layout.py` compares each element's
border box against Chromium's `getBoundingClientRect` (800×600, DPR 1, tolerance 1 px).

Engine contract: `window.__UMBRA__.layout(html, {width, height})` → `{id: [x, y, w, h] | null}` (it may return a
Promise). Shims, for grading only: `vanta_shim.js` (the original) and `chromium_shim.js` (positive control: an
iframe, must score 100%).

| Run | Result |
|---|---|
| Chromium through the contract (control) | 180/180 |
| Vanta (baseline) | 116/180 (64.4%) |
| Vanta, every box shifted 2 px (control) | 1/180 |

`python3 grade_layout.py --build <html> --kind umbra|vanta|chromium [--control shift] [--out f.json]`

Still to come before the preregistration: a pixel comparison (the engine's canvas against Chromium's screenshot),
and the feature checks (DOM, cascade and computed styles, hit-testing, "render self").
