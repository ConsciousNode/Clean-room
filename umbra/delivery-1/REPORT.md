# Umbra Verification Report

- **Generated from:** `results.jsonl` by `tools/make-report.js` (no hand-typed numbers)
- **Engine SHA-256 (`umbra.html`):** `25a4b3134f2d223b2e0d0a2e414e48ccbcbf117c55e313b9ad0104471fd30b94`
- **Environment:** `Chrome/156.0.8078.114, headless`
- **Total checks:** 58 / 58 passed [MEASURED: host browser Chrome/156.0.8078.114, headless]

## 1. Failures

None. All 58 executed checks passed [MEASURED: host browser Chrome/156.0.8078.114, headless].

### Untested Scope
- **Held-out corpus (13 pages, 56 elements, §7.1–§7.4):** `untested` (held-out pages are not shipped to the builder).

## 2. Headline Differential Results vs. §7 Bars

All differential numbers below are [MEASURED: host browser Chrome/156.0.8078.114, headless].

| Metric | §7 Bar | Measured | Status | Assertion |
|---|---|---|---|---|
| §7.1 layout/public-total | >= 116/180 | 180/180 | PASS | `tests/suite.js:332` |
| §7.2 paint/pages-pass | >= 13/39 | 31/39 | PASS | `tests/suite.js:344` |
| §7.2 paint/mean-agreement | >= 80.59% | 98.32% | PASS | `tests/suite.js:354` |
| §7.3 computed/public | >= 2514/2520 | 2520/2520 | PASS | `tests/suite.js:366` |
| §7.4 hit/public | >= 2304/2779 | 2748/2779 | PASS | `tests/suite.js:378` |
| §7.5 runtime-honesty | 0 | 0 | PASS | `tests/suite.js:391` |
| §7.5 renderSelf() | boxes >= 1, ms < 5000 | {"boxes":118,"nodes":670,"ms":36.1} | PASS | `tests/suite.js:609` |
| §7.5 0 console errors | 0 | 0 | PASS | `tests/suite.js:612` |
| §7.5 0 network requests | 0 | 0 | PASS | `tests/suite.js:613` |
| §7.6 mutants-killed | 14/14 | 14/14 | PASS | `tests/suite.js:656` |

## 3. Per-Category Public Corpus Results

All values [MEASURED: host browser Chrome/156.0.8078.114, headless].

| Category | Layout Bar (§7.1) | Layout Measured | Paint Mean / >=99% | Computed | Hit | Assertion |
|---|---|---|---|---|---|---|
| box | 6 / 8 | 8 / 8 | 100.00% (3/3) | 112 / 112 | 144 / 144 | `tests/suite.js:317` |
| cascade | 7 / 13 | 13 / 13 | 98.77% (2/3) | 182 / 182 | 176 / 178 | `tests/suite.js:317` |
| defaults | 1 / 15 | 15 / 15 | 90.95% (0/3) | 210 / 210 | 287 / 316 | `tests/suite.js:317` |
| flex | 32 / 32 | 32 / 32 | 100.00% (3/3) | 448 / 448 | 192 / 192 | `tests/suite.js:317` |
| floats | 5 / 12 | 12 / 12 | 99.89% (3/3) | 168 / 168 | 218 / 218 | `tests/suite.js:317` |
| grid | 16 / 16 | 16 / 16 | 100.00% (3/3) | 224 / 224 | 224 / 224 | `tests/suite.js:317` |
| inline | 9 / 12 | 12 / 12 | 100.00% (3/3) | 168 / 168 | 301 / 301 | `tests/suite.js:317` |
| margins | 5 / 12 | 12 / 12 | 100.00% (3/3) | 168 / 168 | 224 / 224 | `tests/suite.js:317` |
| overflow | 9 / 11 | 11 / 11 | 98.61% (2/3) | 154 / 154 | 271 / 271 | `tests/suite.js:317` |
| position | 7 / 11 | 11 / 11 | 94.66% (2/3) | 154 / 154 | 258 / 258 | `tests/suite.js:317` |
| tables | 3 / 17 | 17 / 17 | 99.27% (2/3) | 238 / 238 | 60 / 60 | `tests/suite.js:317` |
| text | 5 / 10 | 10 / 10 | 95.94% (2/3) | 140 / 140 | 194 / 194 | `tests/suite.js:317` |
| values | 11 / 11 | 11 / 11 | 100.00% (3/3) | 154 / 154 | 199 / 199 | `tests/suite.js:317` |

## 4. Independent Standard Fixtures (§6.6)

| Fixture | Category | Musts | Result | Status | Assertion |
|---|---|---|---|---|---|
| `IND-F01-box` | §6.6 independent/box | M9 | 2/2 exact | PASS | `tests/suite.js:435` |
| `IND-F02-cascade` | §6.6 independent/cascade | M2, M3, M4 | 2/2 exact | PASS | `tests/suite.js:435` |
| `IND-F03-defaults` | §6.6 independent/defaults | M1, M7 | 3/3 exact | PASS | `tests/suite.js:435` |
| `IND-F04-margins` | §6.6 independent/margins | M11 | 2/2 exact | PASS | `tests/suite.js:435` |
| `IND-F05-floats` | §6.6 independent/floats | M12, M13, M14, M15 | 3/3 exact | PASS | `tests/suite.js:435` |
| `IND-F06-inline` | §6.6 independent/inline | M16, M17, M18, M19, M20 | 4/4 exact | PASS | `tests/suite.js:435` |
| `IND-F07-text` | §6.6 independent/text | M16, M20, M21 | 2/2 exact | PASS | `tests/suite.js:435` |
| `IND-F08-position` | §6.6 independent/position | M22, M23, M24 | 4/4 exact | PASS | `tests/suite.js:435` |
| `IND-F09-flex` | §6.6 independent/flex | M6, M25 | 3/3 exact | PASS | `tests/suite.js:435` |
| `IND-F10-grid` | §6.6 independent/grid | M6, M26 | 3/3 exact | PASS | `tests/suite.js:435` |
| `IND-F11-tables` | §6.6 independent/tables | M27 | 6/6 exact | PASS | `tests/suite.js:435` |
| `IND-F12-overflow` | §6.6 independent/overflow | M12, M28 | 4/4 exact | PASS | `tests/suite.js:435` |
| `IND-F13-values` | §6.6 independent/values | M5, M10 | 2/2 exact | PASS | `tests/suite.js:435` |

## 5. Mutant Suite (§6.1)

Baseline vs. mutated in-memory `umbra.html` [MEASURED: host browser Chrome/156.0.8078.114, headless]:

| ID | Mutant | Musts | Baseline | Mutant | Verdict | Assertion |
|---|---|---|---|---|---|---|
| `MUT01` | `no-body-margin` | M7 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT02` | `no-parent-child-margin-collapse` | M11 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT03` | `right-float-below-left` | M13 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT04` | `line-boxes-not-shortened-beside-floats` | M14 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT05` | `non-bfc-contains-floats` | M12 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT06` | `line-height-normal-1.2` | M17 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT07` | `half-leading-dropped` | M18 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT08` | `inline-boxes-no-geometry` | M20 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT09` | `relative-offset-ignored-in-paint` | M22 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT10` | `letter-spacing-not-counted-in-width` | M21 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT11` | `table-layout-fixed-reads-second-row` | M27 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT12` | `border-spacing-zero-ignored` | M27 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT13` | `auto-margins-unresolved-in-computed` | M8 | PASS | FAIL | KILLED | `tests/suite.js:642` |
| `MUT14` | `hit-test-ignores-table-cells` | M27 | PASS | FAIL | KILLED | `tests/suite.js:642` |

## 6. Requirements Inventory (M1–M37)

| Must | Status | Test(s) | Assertion Line(s) |
|---|---|---|---|
| M1 | PASS | `DIFF-LAYOUT-defaults`, `IND-F03-defaults` | `tests/suite.js:317`, `tests/suite.js:435` |
| M2 | PASS | `DIFF-LAYOUT-cascade`, `IND-F02-cascade` | `tests/suite.js:317`, `tests/suite.js:435` |
| M3 | PASS | `DIFF-LAYOUT-cascade`, `IND-F02-cascade` | `tests/suite.js:317`, `tests/suite.js:435` |
| M4 | PASS | `DIFF-LAYOUT-cascade`, `DIFF-COMPUTED` | `tests/suite.js:317`, `tests/suite.js:366` |
| M5 | PASS | `DIFF-LAYOUT-values`, `DIFF-COMPUTED` | `tests/suite.js:317`, `tests/suite.js:366` |
| M6 | PASS | `DIFF-LAYOUT-flex`, `DIFF-LAYOUT-grid` | `tests/suite.js:317`, `tests/suite.js:317` |
| M7 | PASS | `DIFF-LAYOUT-defaults`, `DIFF-COMPUTED` | `tests/suite.js:317`, `tests/suite.js:366` |
| M8 | PASS | `DIFF-COMPUTED`, `MUT13` | `tests/suite.js:366`, `tests/suite.js:642` |
| M9 | PASS | `DIFF-LAYOUT-box`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M10 | PASS | `DIFF-LAYOUT-values`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M11 | PASS | `DIFF-LAYOUT-margins`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M12 | PASS | `DIFF-LAYOUT-floats`, `DIFF-LAYOUT-overflow` | `tests/suite.js:317`, `tests/suite.js:317` |
| M13 | PASS | `DIFF-LAYOUT-floats`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M14 | PASS | `DIFF-LAYOUT-floats`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M15 | PASS | `DIFF-LAYOUT-floats`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M16 | PASS | `DIFF-LAYOUT-inline`, `DIFF-LAYOUT-text` | `tests/suite.js:317`, `tests/suite.js:317` |
| M17 | PASS | `DIFF-LAYOUT-inline`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M18 | PASS | `DIFF-LAYOUT-inline`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M19 | PASS | `DIFF-LAYOUT-inline`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M20 | PASS | `DIFF-LAYOUT-inline`, `DIFF-LAYOUT-text` | `tests/suite.js:317`, `tests/suite.js:317` |
| M21 | PASS | `DIFF-LAYOUT-text`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M22 | PASS | `DIFF-LAYOUT-position`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M23 | PASS | `DIFF-LAYOUT-position`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M24 | PASS | `DIFF-LAYOUT-position`, `DIFF-PAINT-PAGES` | `tests/suite.js:317`, `tests/suite.js:344` |
| M25 | PASS | `DIFF-LAYOUT-flex`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M26 | PASS | `DIFF-LAYOUT-grid`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M27 | PASS | `DIFF-LAYOUT-tables`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M28 | PASS | `DIFF-LAYOUT-overflow`, `DIFF-LAYOUT-TOTAL` | `tests/suite.js:317`, `tests/suite.js:332` |
| M29 | PASS | `DIFF-PAINT-PAGES`, `DIFF-PAINT-MEAN` | `tests/suite.js:344`, `tests/suite.js:354` |
| M30 | PASS | `UI-M30` | `tests/suite.js:526` |
| M31 | PASS | `UI-M31` | `tests/suite.js:572` |
| M32 | PASS | `UI-M32` | `tests/suite.js:557` |
| M33 | PASS | `UI-M33` | `tests/suite.js:589` |
| M34 | PASS | `UI-M34` | `tests/suite.js:600` |
| M35 | PASS | `UI-M35` | `tests/suite.js:609` |
| M36 | PASS | `UI-M36` | `tests/suite.js:542` |
| M37 | PASS | `UI-M37-CONSOLE`, `UI-M37-NETWORK` | `tests/suite.js:612`, `tests/suite.js:613` |

## 7. Standard Alignment, Deviations & Known Harness Limits

1. **1/64 px LayoutUnit rounding (M8):** Confirmed via Chromium 156 differential probe that `%`-resolved layout lengths (e.g., `10%` of `784px` = `78.4px`) truncate toward zero in `1/64 px` units (`Math.trunc(v * 64) / 64 = 78.390625px`, normalized to `78.39px`), while `em`-resolved values (e.g., `h2` `0.83em * 24px = 19.92px`) remain unrounded floats in `getComputedStyle`. Umbra matches this exact split.
2. **Font metrics & `line-height: normal` (M17):** Derived from `CanvasRenderingContext2D.measureText` (`fontBoundingBoxAscent` + `fontBoundingBoxDescent`) plus TrueType hhea `lineGap` (`Math.round(fontSize * 67 / 2048)`), verified at 12, 16, 20, 24, and 32 px (`14, 18, 23, 28, 37 px`) in `FONT-METRICS-M17`.
3. **`text-align: justify` (M21):** Falls back to `left` alignment as permitted by M21.
4. **Known harness limits:** Differential tests ran in headless Chromium (`Chrome/156.0.8078.114, headless`) on Linux using Liberation Sans (metric-compatible with Arial) rather than headed Chromium 158 with real GPU. The 13-page held-out corpus is not shipped to the builder and is therefore `untested`.
5. **Clean-room status:** Built solely from `SPEC-UMBRA.md` and W3C CSS/HTML standards with zero external code lifted (see `LIFTS.md`).

