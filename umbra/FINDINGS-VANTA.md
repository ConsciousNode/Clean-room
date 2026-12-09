# Vanta vs the standard: findings

**Status of every finding here: `[MEASURED, unreviewed by Ed]`.** Ed Interim (the idea's owner) asked to read the
diff against Chromium before any Vanta bug is called settled. Corrections are appended, never edited away.
Credit: the idea is Ed Interim's; the build is Gemini Argon's (Nov 2026).

**How measured:** `grader/grade_layout.py` on the 39-page corpus (`grader/corpus/`, 13 categories, 180 elements).
Each element's border box from Vanta (through `grader/vanta_shim.js`) is compared with Chromium's
`getBoundingClientRect` at 800×600, DPR 1, tolerance 1 px. Vanta: `index.html` SHA-256 `39526ad8…b656e2` (6273ffd).
Full data: `baseline/vanta-layout.json`.
**Controls:** Chromium through the same contract (an iframe) scores 180/180; Vanta with every box shifted by 2 px
scores 1/180 (the one survivor is a `display:none` element). Chromium's reference is identical across two loads.

**Result: 116/180 (64.4%).** Flex, grid and values (calc, custom properties, units, percentages) are 100%; overflow
82%; box and inline 75%; position 64%; cascade 54%; text 50%; floats and margins 42%; tables 18%; UA defaults 7%.

**Caveat:** these are box-geometry findings. Where Vanta paints something correctly but reports its box differently
(V9 and V10 may be like this), the pixel comparison still to come will tell. Until then, those two are marked
"geometry only".

| # | Finding | Evidence (page: element, Chromium → Vanta) |
|---|---|---|
| V1 | UA stylesheet has no `body { margin: 8px }` | defaults/*: every block at x 0, width 800 (Chromium 8, 784) |
| V2 | Parent–child top-margin collapse missing, including through `body` | margins/siblings: a y 20 → 28; margins/parent-child: o y 24 → 32; box/content-box a y 10 → 18 |
| V3 | A right float is placed below a left float instead of at the right edge; clearance is wrong as a consequence | floats/left-right-clear: r [712,8] → [8,48]; c2 y 48 → 118 |
| V4 | Line boxes don't flow beside floats; content after a float is pushed below it | floats/text-wrap: p y 8 → 68 |
| V5 | A block that isn't a BFC grows to contain its floats (it should have height 0 in normal flow) | floats/stacked: w h 0 → 90; overflow/bfc-contains-floats: o2 h 0 → 80 |
| V6 | `line-height: normal` resolved as 1.2 (Arial in Chromium: 18 px at 16 px) | inline/line-height: b h 18 → 19.2 |
| V7 | UA list padding 24 px (standard: 40 px); `hr` 1 px tall (standard: 2 px, inset borders); blockquote right margin | defaults/lists-blockquote: l1 x 48 → 24; defaults/display-none-and-hr: hr h 2 → 1 |
| V8 | Tables: `table-layout: fixed` ignores the first row's column width; `display: table` cells get zero size; `border-spacing: 0` not applied | tables/fixed-layout: c1 w 100 → 285.7; tables/display-table: c1 w 100 → 0; tables/auto-layout: b x 38 → 42 |
| V9 | Inline elements (`span`, `b`, `em`) report no box (geometry only) | text/spans-and-breaks: s1 [54.25,9,76.5,17] → [8,8,0,0] |
| V10 | `position: relative` offset not in the reported box (geometry only) | position/relative-absolute: r2 x 23 → 8 |
| V11 | `letter-spacing` / `word-spacing` not added to the inline-block's width | text/letter-word-spacing: a w 127.6 → 121.6; b w 155.2 → 135.2 |

A note on the corpus, to be fair to Vanta: the first corpus run scored 2.2%, because V1 shifted every element on
every page. That was a flaw in our corpus, not a fair score. Every category except `defaults` now states the UA
defaults it depends on, so one missing default can't hide everything else. `defaults` still tests the UA stylesheet
on its own.
