# Umbra grader
Chromium is the judge. Corpus: `make_corpus.py` writes 39 standard CSS pages in 13 categories (180 measured
elements). Every category except `defaults` states the UA defaults it relies on, and every measured element has a
paint-only tint. A 13-page held-out corpus lives in `../dirty/`.

| Script | What | Control (must pass) | Vanta (public / held-out) |
|---|---|---|---|
| `grade_layout.py` | border boxes vs `getBoundingClientRect`, 1 px | Chromium 180/180 and 56/56; shifted 2 px: 1/180 | 116/180 / 28/56 |
| `grade_paint.py` | edge-pixel agreement vs Chromium's screenshot (≤ 32, 1 px shift allowed; a page passes at ≥ 99%) | Chromium 39/39; shifted 3 px diagonally: 0/39 | 13/39 pages, mean 80.59% / mean 72.40% |
| `grade_features.py` | computed style (14 properties) vs `getComputedStyle`; hit-testing vs `elementFromPoint` | Chromium 100% / 100% | 2514/2520, 2304/2779 / 782/784, 598/877 |
| `grade_honesty.py` | the engine renders by itself during contract calls | Chromium iframe shim: flagged | clean |

Engine contract: see `../CONTRACT.md`. Shims (grading only): `vanta_shim.js`, `chromium_shim.js`,
`chromium_shim_features.js`. Grader defects found by the baseline runs and fixed before preregistration: a missing UA
default zeroed every category (fixed by isolation); the paint metric was blind to white space, then to flat
interiors (moved to edge pixels); a too-pale tint matched white within tolerance (tint .4, tolerance 32); the shift
control was too gentle (made diagonal); colour spelling (`#000` vs `rgb(0,0,0)`) counted as a miss (normalised).
