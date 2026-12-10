# Vanta vs the standard: findings

**Status (updated 2026-12-09 after Ed's review, `REVIEW-VANTA-ED.md`):** V1–V6, V8–V11, V13, V14 `[MEASURED, reviewed by Ed]`; V7 `[MEASURED, reviewed by Ed: blockquote clause withdrawn]`; V12 `[VISUAL, not measured]`. (Was: every finding `[MEASURED, unreviewed by Ed]`.) Ed Interim (the idea's owner) asked to read the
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
"geometry only". (Appended: the paint check has since confirmed both; see below.)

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
| V9 | Inline elements (`span`, `b`, `em`) report no box, **and their backgrounds aren't painted** (confirmed by paint) | text/spans-and-breaks: s1 [54.25,9,76.5,17] → [8,8,0,0] |
| V10 | `position: relative` offset not applied, **in the box and in the paint** (confirmed by paint) | position/relative-absolute: r2 x 23 → 8 |
| V11 | `letter-spacing` / `word-spacing` not added to the inline-block's width | text/letter-word-spacing: a w 127.6 → 121.6; b w 155.2 → 135.2 |

A note on the corpus, to be fair to Vanta: the first corpus run scored 2.2%, because V1 shifted every element on
every page. That was a flaw in our corpus, not a fair score. Every category except `defaults` now states the UA
defaults it depends on, so one missing default can't hide everything else. `defaults` still tests the UA stylesheet
on its own.
| V12 | Glyphs are drawn about 3 px higher inside their line box than Chromium places them (half-leading / baseline). Visual, from the paint images; not yet measured numerically | text/spans-and-breaks paint |
| V13 | Computed values: `auto` and percentage margins and padding are left unresolved instead of given in px (standard: resolved) | box/auto-margins: margin-left `auto` vs 242px; box/border-box: padding-left `10%` vs 78.39px |
| V14 | Hit-testing finds nothing inside tables, and follows the misplaced boxes elsewhere | tables/*: 0/60 points |

## Appended 2026-12-09: paint, computed style, hit-testing
Paint (`grader/grade_paint.py`, edge agreement, controls: Chromium 39/39 pages, Chromium shifted 3 px diagonally 0/39):
Vanta **13/39 pages at ≥ 99%, mean 80.59%** (flex and grid 100%, values 99.6%; floats 49.9%). Computed style 2514/2520
(99.8%; the remaining misses are V7 and V13, plus `hr` colour). Hit-testing 2304/2779 (82.9%). V9 and V10 are no
longer "geometry only": the paint shows them too. All entries remain `[MEASURED, unreviewed by Ed]`. *(Superseded by Ed's review; see the last section.)*

## Appended 2026-12-09: Ed's review, and what changes
Ed reviewed V1–V14 in `REVIEW-VANTA-ED.md` (Clean-room `423b55f`). He reproduced Vanta's 116/180 element by element
(0 differences), the shift control (1/180), Umbra's 180/180, and Chromium's reference defaults himself. Status flips are
in the header above. His corrections are adopted here; the table above is left as written, per the house rule.

- **A. V2's evidence, widened.** Checked against `baseline/vanta-layout.json`: `cascade/structural` u, l1–l5 and
  `position/relative-absolute` rel, ab, ab2 all fail by exactly **+8 px in y and nothing else**, the V2 signature. So
  `cascade` 54% and `position` 64% are mostly V2, and only `r2` on that page is V10. After V1, parent–child margin
  collapse is the largest single cause in the table.
- **B. V7's "blockquote right margin" clause is withdrawn.** On `defaults/lists-blockquote`, `q` is Chromium
  [48,108,704,20] vs Vanta [40,108,720,20]: x −8, width +16, exactly V1 (no body margin). Vanta's UA rule
  (`margin: 1em 40px`) matches Chromium's. My clause was wrong. V7 stands as list padding and `hr`.
- **C. Labels.** The judge is Chromium, as the contract says, so the scores stand. But V1 and V7 are HTML
  rendering-section UA conventions, and V6's 1.2 is inside CSS 2.1 §10.8.1's recommended 1.0–1.2 for
  `line-height: normal`. Read V1, V6 and V7 as **"differs from Chromium (UA convention)"**. "Violates the standard" is
  kept for V2–V5, V8, V10 and V11. The file's title ("vs the standard") is stronger than those three earn.
- **D. Font.** V6 and V12 come from font metrics, and in the grading environment `fc-match Arial` is Liberation Sans
  (metric-compatible with Arial, but not Arial). V6's 18 px is what Chromium 158 gives with that font.
- **Causes found in source** (Ed, at `6273ffd`): V6 is a hard-coded `fontSize * 1.2` (lines 4871, 4874, 4885); V8's
  `border-spacing: 0` is lost to `parseFloat(...) || 2` (line 6582), a falsy-zero bug. V8's `fixed` and `display: table`
  causes are still untraced.

Thank you, Ed. The number to quote stays held-out **46/56 (Umbra) vs 28/56 (Vanta)**, and Vanta's five `grid/auto` wins
stand as Vanta's.
