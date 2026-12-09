# PREREG — Run 3: Umbra (clean-room Vanta), template v2

Committed before the spec exists. The spec writer (Ren) and the builder (Gemini Neon) never see Vanta's source,
`umbra/dirty/`, or this file's dirty-room references; this file is public for the record.

## 1. What is being tested
Whether **template v2** (`TEMPLATE.md` at 6c05623, SHA-256 `adea14ef…09ef`) lets a spec writer who has never seen
the original's code (Ren, black-box) produce a spec from which a builder that didn't build the original (Neon)
one-shots a complete single-file HTML/CSS rendering engine, judged by **Chromium** rather than by the original.

- **Original (baseline):** Vanta, `index.html`, 325,502 bytes, SHA-256 `39526ad81e5caa184059442a7abdd0d98a7de31c8a0eedcdf917313313b656e2` (ConsciousNode/Vanta 6273ffd). The idea is Ed Interim's; the build is Gemini Argon's.
- **Judge:** Chromium 158.0.8127.107 (Playwright 1.63.0), viewport 800×600, DPR 1, fonts as installed. The
  grader records the version at grading; if it differs, the baseline is rerun on the new version before grading
  and both are reported.
- **Grader (frozen here):** `umbra/grader/` — `grade_layout.py` `d4749de7…`, `grade_paint.py` `59e629de…`,
  `grade_features.py` `b0f5fd4a…`, `make_corpus.py` `33700555…`, `vanta_shim.js` `01676636…`, `chromium_shim.js`
  `f92d8eae…`, `chromium_shim_features.js` `fc588575…`.
- **Public corpus:** 39 pages, 13 categories, 180 elements (concatenated pages SHA-256 `e5d7c556…08f1`). Shared
  with the spec writer and builder.
- **Held-out corpus:** 13 pages, one per category, 56 elements (`umbra/dirty/make_heldout.py` `5ca8a965…`,
  concatenated pages SHA-256 `51b15ace…9915`). Never shown. The spec says that a held-out set of the same kind exists.

## 2. Controls (rerun at grading; grading is void if they fail)
Chromium through the contract: layout 180/180 and 56/56; paint 100% and 39/39 pages; computed style and hit-testing
100%. Every box shifted 2 px: layout ≤ 2/180. Paint shifted 3 px diagonally: ≤ 2/39 pages at 99%.

## 3. Baseline (Vanta), measured 2026-12-09
| Check | Public | Held-out |
|---|---|---|
| Layout, elements within 1 px | 116/180 (64.4%) | 28/56 (50.0%) |
| Paint, pages with ≥ 99% edge agreement | 13/39 (mean 80.59%) | 3/13 (mean 72.40%) |
| Computed style (14 layout-independent properties) | 2514/2520 | 782/784 |
| Hit-testing (25-px grid) | 2304/2779 | 598/877 |
| Page health | 0 errors, 0 network requests; own suite 15/15 pages; Render Self 1,480 nodes → 80 boxes, 523 ms | |

Layout per category (public, Vanta): box 6/8, cascade 7/13, defaults 1/15, flex 32/32, floats 5/12, grid 16/16,
inline 9/12, margins 5/12, overflow 9/11, position 7/11, tables 3/17, text 5/10, values 11/11.

## 4. Verdict
**Complete** (pass/fail) requires all of:
1. **Layout:** on the public corpus, Umbra's matches ≥ Vanta's **in every category** and in total (≥ 116/180); on
   the held-out corpus, total ≥ 28/56.
2. **Paint:** public pages at 99% ≥ 13/39 and mean ≥ 80.59%; held-out mean ≥ 72.40%.
3. **Features:** computed style ≥ 2514/2520 public; hit-testing ≥ 2304/2779 public and ≥ 598/877 held-out.
4. **Page:** one HTML file, no dependencies, 0 console errors and 0 network requests in Chromium; Render Self lays
   out the page's own source with at least one box in under 5 s; every UI must in the spec is met by an assertion.
5. **Builder's suite (template v2 §5):** every mutant killed only where the unmutated build passes; one coverage row
   per graded number, and every cited line holds an assertion (checked mechanically).

**Reported alongside, never instead:** completeness % (musts met by an assertion); per-category deltas against
Vanta, both directions, with **wins over Vanta** listed (places where Umbra agrees with Chromium and Vanta doesn't);
independence from Vanta (declared-identifier Jaccard, verbatim substantial lines; `tools/independence.py`).

**Every miss is classified** as builder bug, spec gap (the spec didn't say it), template gap (template v2 didn't
prompt for it), grader defect (ours), or standard ambiguity (Chromium's choice where the standard allows others).

## 5. Known limits
- The judge is one browser at one version, so standard ambiguities resolve to Chromium's choice. Where such a case
  decides a miss, it is classified as standard ambiguity and reported both ways.
- Box geometry can't see paint, and paint can't see unpainted geometry: both are graded.
- Fonts: both engines measure text through the same Chromium font stack, so text widths are comparable. A builder
  that ships its own font metrics would be judged against installed Arial.
- The baseline bars are Vanta's numbers. Beating Vanta is not the same as being right; the per-category
  agreement with Chromium is reported as an absolute measure as well.

## Addendum 0 (before the spec; the spec doesn't exist yet)
The contract promised a check that the engine renders by itself. It is now built: `umbra/grader/grade_honesty.py`
(`sha256sum` recorded at grading). While each contract call runs, it counts calls to `getBoundingClientRect`,
`getClientRects`, `getComputedStyle`, `elementFromPoint(s)`, iframe creation, and the page under test appearing in
the live DOM. Vanta: clean. Control (the Chromium iframe shim): flagged (18 iframes, 24 page-in-live-DOM events).
Verdict item 4 now also requires a clean honesty check; a flag means manual review, reported either way.
