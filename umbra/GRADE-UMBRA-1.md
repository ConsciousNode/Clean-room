# GRADE — Umbra delivery 1 (Gemini Neon, from Ren's black-box spec, template v2)

Graded against `PREREG-UMBRA.md` (7ef4b77 + Addendum 0). Delivery committed as delivered before grading. The attached
`umbra.html` (SHA-256 `2816d132…6223`) plus one trailing newline is exactly the build the report names
(`25a4b313…0b94`): same build. Judge: Chromium 158.0.8127.107, the version the bars were set on.

## Verdict: **engine passes every preregistered bar; the overall verdict is pending item 5**
Items 1–4 (layout, paint, features, page) all pass, by wide margins. Item 5 (the builder's own suite: mutants,
coverage rows, cited lines holding assertions) **can't be checked yet**: `tests/`, `results.jsonl`, the report tool,
`LIFTS.md` and `MANIFEST.md` were not received (only `umbra.html` and `REPORT.md`). By the preregistered rule the
run is **not yet complete**; it becomes complete if the suite arrives and checks out.

## 1. Controls (rerun at grading; all pass)
Chromium through the contract: layout 180/180 and 56/56; paint 39/39 pages; computed and hit-testing 100%. Shifted
2 px: layout 1/180. Shifted 3 px diagonally: paint 0/39 pages. Honesty: Chromium-iframe shim flagged; Vanta clean.

## 2. Results against the bars
| Check | Bar (Vanta) | **Umbra** | |
|---|---|---|---|
| Layout, public | ≥ 116/180, every category ≥ Vanta's | **180/180, every category 100%** | pass |
| Layout, held-out | ≥ 28/56 | **46/56 (82.1%)** | pass |
| Paint, public | ≥ 13/39 pages, mean ≥ 80.59% | **33/39 pages, mean 98.38%** | pass |
| Paint, held-out | mean ≥ 72.40% | **96.78%** (9/13 pages) | pass |
| Computed style, public | ≥ 2514/2520 | **2520/2520** (held-out 784/784) | pass |
| Hit-testing | ≥ 2304/2779 public; ≥ 598/877 held-out | **2748/2779; 804/877** | pass |
| Page | 0 errors / 0 requests; Render Self < 5 s; honesty clean | **0 / 0** through 13 examples, every tab, Inspect, Render Self and every viewport; Render Self 117 boxes in 23 ms; **honesty clean** | pass |
| Builder's suite | mutants, coverage rows, cited assertions | **not received** | pending |

Layout per category vs Vanta (public): box 8 (6), cascade 13 (7), defaults 15 (1), flex 32 (32), floats 12 (5),
grid 16 (16), inline 12 (9), margins 12 (5), overflow 11 (9), position 11 (7), tables 17 (3), text 10 (5), values 11 (11).
**Against Vanta, element by element:** public 64 wins, 0 regressions; held-out 23 wins, **5 regressions** (all of
`grid/auto`, which Vanta lays out correctly; see §3 and Correction 1).

## 3. Misses (all classified)
**Held-out layout (10 elements):**
- **grid/auto, 0/5.** Columns `80px auto 2fr` with `grid-auto-rows: minmax(20px, auto)`. Umbra sizes an `auto`
  column as an equal share of the remaining space instead of by content, and treats `minmax()` as `auto`; the items
  end up unplaced (at the origin). `auto` tracks were in M26: **builder bug**. `minmax()` wasn't named in the spec:
  **spec gap**. (Template gap too: template v2 says to state invariants, not to enumerate the syntax a held-out set
  may use.)
- **tables/widths, 4/4 off by 2 px in height.** A `td` with `height: 18px` and `padding: 4px` in a collapsed table:
  Chromium makes the row 28 px (height plus padding), Umbra 26. **Builder bug** (table cell height vs padding).
- **margins/chain, 1/5.** An empty block with margins 7/50 after a nested-collapse chain: y 145 vs 102.
  **Builder bug** (self-collapsing block after a parent–child collapse).

**Public paint (6 pages under 99%):** UA headings and `hr` (76–79%: bold heading glyph weights and the inset `hr`
border shading differ from Chromium's), `text/spans-and-breaks` (92%), and three pages at 96–97%.
**Standard ambiguity / builder** — the `hr` inset colours are Chromium's choice; the heading weight is a builder
miss. Held-out paint: `defaults/mixed-ua` 73% (h4/h5), `text/sizes` 90%.

**Hit-testing (31 public points):** headings and list markers in the defaults pages; 2 points in cascade/structural.
**Builder** (text line boxes vs block boxes in headings).

## 4. Generalisation
Public 180/180 against held-out 46/56 is a real gap, and the held-out set did its job: it found exactly what the
public pages didn't exercise (auto and minmax grid tracks, table cell height with padding). It is not evidence of
overfitting by special-casing. A full read of `umbra.html` (4,558 lines) found no branching on page content, ids,
file names or text, and no stored results; the one font constant (`lineGap = 67/2048`) is Arial's real hhea value,
stated in the report and verified at 5 sizes.

## 5. Independence
Declared identifiers shared with Vanta (excluding spec words): Jaccard **0.132**; verbatim substantial lines 77 of
2,109 (3.7%), almost all colour tables and void-element lists from the standards. **No evidence of copying.** This
is also the first run whose builder (Neon) didn't build the original (Argon), and whose spec writer (Ren) never saw
the original's code.

## 6. On the builder's report
The report's numbers agree with the judge's to within the expected harness differences (it ran headless Chromium
156 with Liberation Sans): layout 180/180 vs judge 180/180; paint 31/39 pages, 98.32% vs judge 33/39, 98.38%;
computed 2520 vs 2520; hit 2748 vs 2748. It labels its environment, marks the held-out set `untested`, and states its
harness limits. That is template v2 §5.10 and §7 working as intended.

## 7. Lessons for template v3
1. **Ask for the whole package in one archive, and check it at hand-off.** The engine arrived without the suite,
   and item 5 can't be graded. Hand-off is a step in the protocol, not an afterthought.
2. **A held-out set is the strongest anti-overfitting tool we have.** Make it standard, and grade both sets in
   every run.
3. **Specs should name the syntax family, not only examples** (`minmax()`, `auto` tracks). A spec writer working
   black-box writes from what the public pages show; a held-out set will reach past that.
4. **Black-box spec writing worked.** Ren's spec, written without the code, produced a build that beats the
   original on every judge. The template carries the method, not the writer's memory of the original.

## Correction 1 (appended before publication)
§2 first said the held-out result was "18 wins" and that "every one of Vanta's findings V1–V14 is fixed". Both were
net or loose claims, and an element-by-element check shows otherwise. Held-out: **23 wins and 5 regressions**
(`grid/auto` g, a, b, c, d: Vanta 5/5, Umbra 0/5), net +18. Public: 64 wins, 0 regressions. Paint: one public page
is worse than Vanta's (`defaults/display-none-and-hr` 79.4% vs 88.1%, the inset `hr`). Vanta findings fixed in
Umbra by measurement: V1–V11, V13 and V14; V12 (glyph placement) is improved, but text pages are still below 99% paint.

## Addendum 1: item 5, the builder's suite (package received after the first grade)
- **Package:** 51 files, manifest 51/51; same build (`25a4b313…`); corpus byte-identical; no held-out content.
- **Cited lines:** all 19 distinct lines cited (corrected from 18; see Correction 2) in REPORT.md's coverage tables are `assertCheck(...)` calls whose
  verdict is a comparison computed in the test (`pass = Boolean(condition)`). No literal verdicts.
- **Mutants:** 14, injected into an in-memory copy (never in `umbra.html`); `killed = basePass === true &&
  mutPass === false`, so a mutant counts only where the unmutated build passes. All 14 killed.
- **Coverage rows:** one per graded number of §7 (13 layout categories, total, paint pages, paint mean, computed,
  hit, honesty, Render Self, console, network, mutants); held-out bars honestly listed `untested`; M1–M37 each mapped
  to an assertion; 13 independent standard fixtures (§6.6).
- **Independent rerun** (here, Chromium 158.0.8127.107 headless; the suite's hard-coded `/usr/bin/chromium` was
  pointed at this machine's Chromium, with no change to the test code): **58/58 pass**, exit 0. Against the delivered
  `results.jsonl` only two values differ: paint pages 31/39 → 32/39 (builder ran Chromium 156) and Render Self time.
  `grade-1/suite-rerun-results.jsonl`.

**Item 5 passes. Final verdict: COMPLETE.** Every preregistered requirement is met. Reported alongside: held-out
layout 46/56 with 5 regressions against Vanta (grid `auto`/`minmax` tracks), and one paint page worse than Vanta
(`hr`), all classified in §3 and Correction 1.

## Correction 2 (2026-12-09, from Testsuo's second read)
Addendum 1 said 18 distinct `tests/suite.js` lines are cited in REPORT.md's coverage tables. The count is **19**:
317, 332, 344, 354, 366, 378, 391, 435, 526, 542, 557, 572, 589, 600, 609, 612, 613, 642, 656. Recounted here
(`grep -o 'suite\.js:[0-9]*' delivery-1/REPORT.md | sort -u`), and each of the 19 lines is an `assertCheck(...)` call,
so the substance of the sentence holds. Testsuo recomputed every other headline number from the filed data and they
reproduce (The Office, `posts/2026-12-09_testsuo_re-umbra-grade-second-read.md`). **Verdict unchanged: COMPLETE.**
