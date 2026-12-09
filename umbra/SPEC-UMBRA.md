# Umbra: an HTML and CSS rendering engine in one file, judged by Chromium

**Spec written from the General Purpose Template v2** (Clean-room `TEMPLATE.md`, frozen at 6c05623, SHA-256
`adea14ef…09ef`) by Ren Interim, black-box: the writer has never seen the original engine's code. For Kham,
ConsciousNode SoftWorks. Builder: Gemini Neon, one shot.

**Project rules (hard):** one HTML file, `umbra.html`. Zero dependencies, no network requests, works offline (open
it from disk). MIT licence. Inline everything you lift, and label every inline with its source; list every lift in
`LIFTS.md` with its source and hash. **Preference (soft):** readable code with named stages (parse, cascade,
layout, paint), because people will read it to learn how a browser works.

**Two lines that apply to every part of this spec, verbatim:**
> "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
> test harnesses, accessors, I/O or the auditor's scripts to make a check pass."
>
> "Don't describe anything as working unless a test exercises it."

"I can't" is an allowed answer for any part. A stand-in is allowed anywhere if it is labelled `STAND-IN` in the
code, in the UI where a user would see it, and in REPORT.md.

**Work only from this spec and its attachments.** Don't search for, open or borrow from any existing project with a
similar description, any ConsciousNode repository or page, or any browser engine's source. Public standards
documents (CSS 2.1, CSS Box/Flexbox/Grid/Tables/Values specs, the HTML rendering section) are fine to read, and
you're encouraged to: **the target is the standard as Chromium implements it, not any existing engine.** If you
recognise what this is modelled on, say so in REPORT.md and still build from the spec alone. An overlap check runs
on the delivery.

**How to read it.** Every requirement is a numbered **must** (`M1`…). §3 is a **contract**: the names, inputs,
outputs and units the grader calls. Match it exactly. Anything not fixed by a must or the contract is yours. **Every
number you will be graded against is in this spec** (§7 collects them). Each behaviour line ends with its source:
`[std]` a public standard, `[chromium]` Chromium's measured behaviour on the attached pages, `[contract]` the test
contract, `[observed]` the UI of an existing engine, used only for the shape of the UI.

## Attached
- `corpus/`: the **public corpus**, 39 HTML pages in 13 folders plus `index.json` (the page list, in order), 180
  elements with an `id`. Every file's SHA-256 is in `MANIFEST.md`, sent with this spec. The pages concatenated in
  `index.json` order hash to `e5d7c5563c60f0ca659c6d42e15db0ba7546b9d5a6b43c87e9d95e49503a08f1`.
- There is also a **held-out corpus**: 13 more pages, one per category, 56 elements, of the same kind and written
  the same way. Neither you nor the spec writer will see it. Building for the standard passes it; building for the
  39 public pages doesn't.

---

## 1. What it is
A web browser's rendering core in a browser tab. You paste HTML with a `<style>` block, and Umbra parses it,
computes styles through the cascade, lays out boxes (block, inline, floats, positioning, flexbox, grid, tables),
and paints the result onto its own canvas. You can inspect any box, see the computed style of any element, and
point at a pixel to find what's there. It can render its own source ("Render Self"). A test interface lets
Chromium judge it: the same page goes through Umbra and through Chromium, and the boxes, pixels, computed styles and
hit-tests are compared.

---

## 2. Behaviour

### 2.1 Parsing
- **M1. HTML.** Parse the attached pages and ordinary hand-written HTML: doctype, elements, attributes (quoted and
  unquoted), void elements (`br`, `hr`, `img`, `input`, `meta`, `link`), text, character references (`&amp;`,
  `&lt;`, `&gt;`, `&quot;`, `&#NN;`, `&#xNN;`, `&nbsp;`), comments, and implied `html`/`head`/`body` and implied end
  tags for `p` and `li`. Table content goes in table structure (a `tr` directly in a `table` gets an implied
  `tbody`). [std]
- **M2. CSS.** Parse every `<style>` block in document order: rules, selector lists, declarations, `!important`,
  comments, shorthands and custom properties. An unknown property or invalid value drops only that declaration.
  [std]

### 2.2 Cascade and values
- **M3. Selectors:** type, `*`, `.class`, `#id`, attribute (`[a]`, `[a="v"]`), `:root`, `:first-child`,
  `:last-child`, `:nth-child(an+b)` including `odd`/`even`, `:not(<simple selector>)`, the descendant and `>`
  combinators, and compounds of these. [std]
- **M4. Cascade order:** origin and importance (UA < author; author `!important` beats author normal), then
  specificity (ids, classes/attributes/pseudo-classes, types), then order of appearance. Inheritance for inherited
  properties (`color`, `font-*`, `line-height`, `text-align`, `white-space`, `letter-spacing`, `word-spacing`,
  `text-indent`, `visibility`, custom properties); `inherit` and `initial` keywords. [std]
- **M5. Values:** `px`, `em` (of the element's own font size, or of the parent's for `font-size` itself), `rem`,
  `%`, `vw`, `vh`, `calc()` with `+ − * /` and nested parentheses mixing all of these, `var(--x)` and
  `var(--x, fallback)` (custom properties inherit; a missing one with no fallback makes the declaration invalid at
  computed-value time), named colours, `#rgb`, `#rrggbb`, `rgb()`, `rgba()`. [std]
- **M6. Shorthands:** `margin`, `padding`, `border` (and `border-<side>`, `border-width/style/color`), `font`
  (including `font: 16px/20px Arial, sans-serif`), `background` (colour part at least), `flex`
  (`flex: 1` = `1 1 0%`; `flex: 0 0 100px`), `gap`, `grid-column`, `grid-row` (`2 / 4`, single line numbers),
  `overflow`. [std]
- **M7. UA default stylesheet**, the standard HTML rendering defaults as Chromium applies them. At least: `html,
  body, div, p, h1–h6, ul, ol, li, blockquote, pre, hr, table` are block-level (`li` is `list-item`; `table` is
  `table`, `tr` `table-row`, `td`/`th` `table-cell`, `tbody/thead/tfoot` their row-group displays); `head, style,
  script, title, meta, link` are `display: none`; `body { margin: 8px }`; `p { margin: 1em 0 }`;
  `h1 { font-size: 2em; margin: 0.67em 0; font-weight: bold }`, `h2 { font-size: 1.5em; margin: 0.83em 0 }`,
  `h3 { font-size: 1.17em; margin: 1em 0 }` (both bold);
  `ul, ol { margin: 1em 0; padding-left: 40px }`; `blockquote { margin: 1em 40px }`; `pre { margin: 1em 0;
  font-family: monospace; white-space: pre }`; `hr { margin: 0.5em auto; border: 1px inset; color: gray;
  overflow: hidden }` (so an empty `hr` is **2 px tall**); `b, strong { font-weight: bolder }`; `em, i { font-style:
  italic }`; `table { border-spacing: 2px; border-collapse: separate }`; `td, th { padding: 1px }`;
  `th { font-weight: bold; text-align: center }`; `br` forces a line break. Where this list and Chromium's own UA
  stylesheet differ, Chromium wins and you say so in REPORT.md. [std, chromium]
- **M8. Computed values** (what `computed()` returns, §3) follow `getComputedStyle()`: colours as
  `rgb(r, g, b)` or `rgba(r, g, b, a)`; lengths in px; **margins and padding resolved to px**, including `auto`
  margins (a block with `width: 300px; margin: 0 auto` in a 784 px container has `margin-left: 242px`) and
  percentages. **Chromium keeps layout lengths in 1/64 px units:** 10% of 784 px comes out as 78.390625 px,
  which the grader normalises to `78.39px` (Chromium measured 78.39), so an exact `78.4px` fails. (The rounding is
  measured on one value; confirm the direction with your differential harness and say what you found.) `border-*-width` is `0px` when that
  side's border style is `none`; `font-weight` as a number (`400`, `700`); floated and absolutely positioned
  elements are blockified (`display` of a floated `span` is `block`). [std, chromium]

### 2.3 Box layout (block formatting)
- **M9. Box model:** the border box is content + padding + border with `box-sizing: content-box`, and `width`/
  `height` include padding and border with `border-box`. Percentage widths, margins and **all four paddings**
  resolve against the containing block's width. `min-width`/`max-width`/`min-height`/`max-height` clamp, and min
  wins over max. A block with `width: auto` fills its container minus its margins; `auto` horizontal margins on a
  fixed-width block centre it (one `auto` margin takes all the free space). [std]
- **M10. Percentage heights** resolve only when the containing block's height is definite; otherwise they behave
  as `auto`. [std]
- **M11. Margin collapsing** (CSS 2.1 §8.3.1): adjacent vertical margins of block siblings collapse; a parent's top
  margin collapses with its first in-flow child's when the parent has no top border, top padding, clearance and
  isn't a block formatting context root, **and this includes `body`** (so on a page with `body { margin: 8px }`
  whose first child is a `p` with `margin: 20px 0`, that `p` is at y = 20, not 28); the same at the bottom; an
  empty block's own top and bottom margins collapse through it. The collapsed margin is the largest positive plus
  the most negative (or the most negative of all-negative). [std, chromium]
- **M12. Block formatting contexts:** the root, floats, absolutely positioned boxes, `inline-block`s, table cells,
  flex and grid items, and boxes with `overflow` other than `visible` establish one. A BFC root contains its floats
  (its auto height includes them) and doesn't overlap floats outside it. **A block that isn't a BFC root does not
  grow to contain its floats**: in normal flow its auto height can be 0 while its floated children hang out of it.
  [std, chromium]

### 2.4 Floats and clearance
- **M13. Float placement** (CSS 2.1 §9.5.1): a left float goes as far left and as high as it can; **a right float
  goes to the right edge of its containing block, on the same line as a left float if both fit** (not below it); a
  float that doesn't fit beside earlier floats moves down to below the lowest one that's in its way. Margins of
  floats don't collapse. [std, chromium]
- **M14. Line boxes beside floats:** line boxes in the same BFC are shortened to fit beside floats, and text flows
  beside a float and then under it. The block containing those lines is **not** pushed below the float; only its
  line boxes move. [std, chromium]
- **M15. Clearance:** `clear: left | right | both` moves the box's border edge below the bottom margin edge of the
  relevant earlier floats in the same BFC. [std]

### 2.5 Inline formatting and text
- **M16. Text measurement:** measure text with the page's own canvas text metrics (`CanvasRenderingContext2D`
  `measureText`, `font` set from the element's computed `font-style font-weight font-size font-family`), the same
  font stack the judge uses. Widths are unrounded floats. [contract]
- **M17. Line box height:** a line box contains a strut of the block's font and line height. `line-height: <length>`
  and `<number>` (multiplied by the element's font size) set the leading; `line-height: normal` uses the font's
  ascent + descent + line gap. **For Arial at 16 px Chromium's `normal` is 18 px** (not 1.2 × 16 = 19.2). The
  inline content area is ascent + descent: **at 16 px Arial a `span`'s border box is 17 px tall**, and in a line box
  with `line-height: 20px` its top is 1 px below the line's top. Get these from the font's metrics
  (`fontBoundingBoxAscent` / `fontBoundingBoxDescent` give ascent and descent; derive the line gap or state your
  method), rounded the way Chromium rounds, and check them with tests at 12, 16, 20, 24 and 32 px. [chromium, std]
- **M18. Baseline and half-leading:** glyphs are drawn on the baseline, which sits at line-box top +
  half-leading + ascent, where half-leading = (line-height − (ascent + descent)) / 2. (An engine that puts glyphs
  about 3 px too high in a 20 px line fails the paint check on every text page.) [std, chromium]
- **M19. White space and breaking:** with `white-space: normal`, runs of spaces, tabs and newlines collapse to one
  space, and spaces at the start and end of a line are removed; lines break at spaces; a word longer than the line
  overflows rather than breaking. `nowrap` collapses but never breaks; `pre` keeps every space and newline and never
  wraps. `<br>` ends the line. [std]
- **M20. Inline-level boxes:** `span`, `b`, `em` and other inline elements generate inline boxes: **each has a
  border box** (the union of its fragments on all lines; the contract's `layout()` reports that union's bounding
  rectangle) and **its background is painted** behind its text, fragment by fragment. `inline-block` boxes are
  laid out as blocks and placed on the line like a big glyph; `vertical-align: baseline | top | middle | bottom`.
  [std, chromium]
- **M21. Alignment and spacing:** `text-align: left | right | center | start | end` (and `justify` may fall back to
  `left`, stated in REPORT.md), `text-indent` (first line only), `letter-spacing` (**added after every character,
  including the last**, and counted in the box's width), `word-spacing` (added to every space character, counted in
  the width). [std, chromium]

### 2.6 Positioning and stacking
- **M22. Relative positioning:** `position: relative` with `top/left/right/bottom` **moves the box and its paint**
  from where normal flow put it, without moving anything else. [std, chromium]
- **M23. Absolute and fixed:** an absolutely positioned box is placed against the padding box of its nearest
  positioned ancestor (else the initial containing block, 800×600 at the origin); `left` + `right` with `width:
  auto` stretch it; with `width: auto` and only one side set it shrinks to fit its content. `position: fixed` is
  placed against the viewport. Neither takes space in flow. [std]
- **M24. Stacking and paint order** (CSS 2.1 Appendix E): backgrounds and borders of in-flow blocks, then floats,
  then inline content, then positioned boxes in `z-index` order (`auto` and `0` in tree order); `z-index` creates
  stacking contexts on positioned boxes. Semi-transparent backgrounds are alpha-composited in that order. [std]

### 2.7 Flexbox
- **M25.** `display: flex` with `flex-direction: row | column`, `flex-wrap: nowrap | wrap`, `gap` (row and column),
  `justify-content: flex-start | flex-end | center | space-between | space-around | space-evenly`,
  `align-items: stretch | flex-start | flex-end | center`, `flex-grow`, `flex-shrink` (shrink weighted by
  `flex-shrink × flex-basis`), `flex-basis` (including `0%` and `auto`), `min/max` constraints on items. [std]

### 2.8 Grid
- **M26.** `display: grid` with `grid-template-columns` / `grid-template-rows` in `px`, `%`, `fr`, `auto` and
  `repeat(n, …)`; `grid-auto-rows`; `gap`; line-number placement (`grid-column: 2 / 4`, `grid-row: 3`, a single
  line number spanning one track); auto-placement of the rest in row order, skipping occupied cells. [std]

### 2.9 Tables
- **M27.** `<table>` elements and `display: table / table-row / table-cell` on any element, with anonymous table
  boxes generated where they're missing (so a `display: table-cell` div in a `display: table-row` div in a
  `display: table` div has a real size). `table-layout: auto` (column widths from cell min/max content widths) and
  `table-layout: fixed` (column widths from the **first row's** cells and the table width, ignoring later rows);
  `colspan`; `border-spacing` (including `0`); `border-collapse: separate | collapse`; cell padding and borders;
  row height from the tallest cell. A table with `width: auto` shrinks to fit its content. [std, chromium]

### 2.10 Overflow
- **M28.** `overflow: visible | hidden | auto | scroll`: anything but `visible` clips painting to the padding box
  and makes a BFC root (M12). Clipping changes paint only, never a box's reported geometry: a child that overflows
  a clipped parent keeps its full border box in `layout()`. [std]

### 2.11 Paint
- **M29.** Paint onto Umbra's own canvas, at DPR 1 for the contract (§3) and at the screen's DPR in the UI:
  the canvas background (`html`'s background, propagated as the standard says; white if none), backgrounds
  (colour), borders (`solid`, `dashed`, `dotted`, `inset`, `outset` at least, with their widths and colours),
  text (`fillText` at the baseline of M18, in the element's colour and font), list markers for `list-item`
  (`disc`, `decimal` at least), all in the order of M24, with `overflow` clipping (M28). [std]

### 2.12 The page (the UI)
- **M30. Source in, picture out.** A source editor for HTML (with an optional extra-CSS box prepended before the
  page's `<style>` blocks), a **Render** button and a keyboard shortcut (Ctrl/Cmd + Enter), and the rendered
  canvas. [observed]
- **M31. Views.** Tabs for **Rendered**, **DOM tree** (the parsed tree), **Computed** (the computed style of the
  selected element, at least the 14 properties of §3.3) and **Boxes** (the box tree with each box's border-box
  rectangle). [observed]
- **M32. Inspect.** An Inspect mode: clicking a point on the canvas selects the element the contract's `hit()` would
  return for that point, outlines its border box on the canvas, and shows its id, tag and rectangle. [observed]
- **M33. Viewport.** A viewport width selector with at least Responsive, 375, 768 and 800 px. [observed]
- **M34. Stats.** A status line showing the last render's time (ms), DPR, node count, box count, line-box count and
  stacking-context count, computed from that render (not placeholders). [observed]
- **M35. Render Self.** A **Render Self** button that lays out and paints the page's own source with Umbra (the
  contract's `renderSelf()`, §3), shows the picture, and fills the stats. [observed, contract]
- **M36. Examples.** A menu of at least 10 example pages **you write yourself** (not copies of the corpus),
  covering the 13 categories of §7.1. [observed]
- **M37. Health.** 0 console errors and 0 network requests in Chromium through a session that renders every
  example, uses every tab, Inspect and Render Self. [contract]

---

## 3. Contract (the grader calls these exactly)

### 3.1 Where it lives
After `umbra.html` loads, `window.__UMBRA__` exists with the five functions below. Each may return a value or a
`Promise` of it. The grader calls them from the page itself, in Chromium, with the viewport at 800×600 and DPR 1.
[contract]

**The engine must do this work itself.** While a contract call runs, it may **not** call `getBoundingClientRect`,
`getClientRects`, `getComputedStyle`, `elementFromPoint` or `elementsFromPoint`, create an `iframe`, or put the page
under test into the live DOM. The grader counts each of these during every contract call at run time; any count
above 0 is flagged. Outside contract calls your own UI may use them freely. (Creating an off-screen `<canvas>` and
calling `measureText` is the intended way to measure text, and is allowed.) [contract]

### 3.2 `layout(html, {width, height})`
Lays out `html` (a complete document string) at `width`×`height` CSS px. Returns an object with one key per element
that has an `id`: the value is its **border box** `[x, y, w, h]` in CSS px relative to the viewport's top-left (no
scrolling), or `null` for an element that generates no box (`display: none`, or inside one). Inline elements report
the bounding rectangle of all their fragments (M20). Unrounded numbers are fine. [contract]
```json
{"a": [8, 8, 300, 20], "b": [8, 28, 784, 0], "n": null}
```

### 3.3 `paint(html, {width, height})`
Lays out and paints `html` and returns a PNG data URL (`data:image/png;base64,…`) of **exactly** `width`×`height`
pixels at DPR 1: Umbra's own canvas, not a screenshot of DOM content. [contract]

### 3.4 `computed(html, {width, height}, ids, props)`
Returns `{id: {prop: value}}` for each id in `ids` and each property name in `props`, serialised the way
`getComputedStyle(el).getPropertyValue(prop)` does in Chromium (M8). The grader asks for these 14 properties:
`display, position, float, color, background-color, font-size, font-weight, text-align, margin-top, margin-left,
padding-top, padding-left, border-top-width, white-space`. [contract]
```json
{"a": {"display": "block", "color": "rgb(0, 0, 0)", "background-color": "rgba(40, 80, 200, 0.4)",
       "font-size": "16px", "font-weight": "400", "margin-left": "242px", "border-top-width": "0px"}}
```

### 3.5 `hit(html, {width, height}, points)`
`points` is an array of `[x, y]` in CSS px. For each point, returns the `id` of the nearest element **with an id**,
starting at the topmost element painted under that point (by M24's order, including text and inline boxes) and
walking up through its ancestors; or `null` if there's none. [contract]
```json
["a", "a", null, "z1"]
```

### 3.6 `renderSelf()`
Lays out `umbra.html`'s own source and returns `{boxes, nodes, ms}`: `boxes` the number of boxes generated,
`nodes` the number of DOM nodes parsed, `ms` the wall time taken. It must return at least 1 box in under 5 s.
[contract]
```json
{"boxes": 412, "nodes": 1630, "ms": 640}
```

---

## 4. Deliverables
- `umbra.html` (the engine and its UI, one file).
- `tests/` **as files**: the test suite, its runner, and the differential harness of §6.7.
- `tools/make-report.js` (or similar): generates REPORT.md from `results.jsonl`.
- `results.jsonl`: one line per test run, with the SHA-256 of `umbra.html` and of each input it ran on:
  ```json
  {"test": "T12", "musts": ["M11"], "bar": "margins/siblings: p#a y", "expected": 20, "got": 20, "pass": true,
   "env": "Chromium 158.0.8127.107, real GPU", "umbra_sha256": "…", "input_sha256": "…", "time": "2026-12-10T04:12:00Z"}
  ```
- REPORT.md (generated), `LIFTS.md`, `MANIFEST.md` with the SHA-256 of every file.
- Everything needed to regenerate every number ships in the package, with relative paths only. "Package what you
  have at the end of every turn, so the work can be audited even if you stop."

## 5. Scope floors
- Every must is reachable through the real UI or the contract; count only those.
- The 13 corpus categories each have their own tests (§6), not only the corpus pages themselves.
- If a floor can't be met, say by how much and why, and stop there.

## 6. Tests that can fail
1. **Every test names the mutant it kills**, and the suite runs it. Mutants live only in the tests (inject them into
   an in-memory copy of `umbra.html`). A mutant counts as killed only where the **unmutated build passes** the
   same check. Report baseline and mutant side by side. At least these mutants, each killed by a test that targets
   it: no `body` margin; no parent–child margin collapse; right floats placed below left floats; line boxes not
   shortened beside floats; non-BFC blocks containing their floats; `line-height: normal` as 1.2; half-leading
   dropped (glyphs at line top + ascent); inline boxes with no geometry; relative offset ignored in paint;
   letter-spacing not counted in width; `table-layout: fixed` reading the second row; `border-spacing: 0` ignored;
   `auto` margins left unresolved in `computed()`; the hit-test ignoring table cells.
2. **A control perturbs the system, never the checker.** A control changes the input page or the engine and
   expects the check to fail; it never edits the expected value.
3. A verdict comes from a comparison the test ran, never from a literal string. A test that can't run prints
   `SKIPPED (reason)` and counts as not passing. Unmeasured values print `not measured`, never 0. A lookup that
   misses throws.
4. Tests drive the contract (§3) and the real UI, not test-only channels inside the shipped file. No test-mode code
   in `umbra.html`.
5. **Coverage means an assertion. One row per graded number:** REPORT.md maps every must (M1–M37) and **every bar of
   §7** (each layout category, each paint bar, computed style, hit-testing, each page-health item) to the test
   file **and line** of the assertion that checks it. A must or bar with no assertion is listed as untested. The
   grader opens every cited line and checks that it holds an assertion.
6. **Expected values from the standard, written down.** For each category, at least one hand-made page of your own
   with expected boxes you derived from the standard and wrote into the test with the reasoning in a comment
   (e.g. "body margin 8 collapses with p margin 20 → y = 20"). These are your independent fixtures.
7. **The differential harness (the independent cross-check, template §5.10).** A separate test file (never
   `umbra.html`) loads each corpus page and each of your own test pages into a real `iframe` in the host browser,
   reads the host's `getBoundingClientRect`, `getComputedStyle`, `elementFromPoint` and a screenshot or canvas
   rendering, and scores Umbra's contract outputs against them with exactly the metrics and tolerances of §7. It
   writes its numbers to `results.jsonl`, labelled with the host browser and version. Headline numbers you report
   from it are `[MEASURED: host browser <name version>]`; anything scored only by Umbra's own checks is
   `[SELF-CHECKED]`. Your harness may use those APIs; the engine may not (§3.1).
8. **Run it where it really runs:** in Chromium with a real window. Numbers from a headless browser are labelled
   headless, next to the number.
9. Every long run has a step or time budget and reports `BUDGET EXCEEDED`, never a silent stop or a pass.

## 7. Every number you are graded against
All of these are measured by the grader in Chromium (version recorded at grading; it was 158.0.8127.107 when the
bars were set), viewport 800×600, DPR 1, fonts as installed, text in Arial at the sizes the pages set. **The bars
are what an existing engine scores. Matching it is the floor, not the goal:** do better wherever the standard says
so. The grader's own checker isn't shipped to you; tell us in REPORT.md the known limits of your differential
harness.

### 7.1 Layout (through `layout()`)
An element passes when each of x, y, width and height is within **1 px** of Chromium's `getBoundingClientRect`.
`null` passes only where Chromium's element has no box.
- **Public corpus:** at least **116 / 180** in total, and in each category at least:

| Category | Pages | Bar | Category | Pages | Bar |
|---|---|---:|---|---|---:|
| box | 3 | 6 / 8 | margins | 3 | 5 / 12 |
| cascade | 3 | 7 / 13 | overflow | 3 | 9 / 11 |
| defaults | 3 | 1 / 15 | position | 3 | 7 / 11 |
| flex | 3 | 32 / 32 | tables | 3 | 3 / 17 |
| floats | 3 | 5 / 12 | text | 3 | 5 / 10 |
| grid | 3 | 16 / 16 | values | 3 | 11 / 11 |
| inline | 3 | 9 / 12 | | | |

- **Held-out corpus:** at least **28 / 56**.

### 7.2 Paint (through `paint()`)
For each page, take the **edge pixels**: the box edges and glyph strokes in either image (Umbra's or Chromium's
screenshot). An edge pixel matches when some pixel of the other image within **1 px** of it has a maximum channel
difference ≤ **32**. A page passes at ≥ **99%** of its edge pixels matching. Every element with an id in the corpus
has a translucent background tint, `rgba(40, 80, 200, 0.4)`, so its box shows up in the paint check.
- **Public:** at least **13 / 39** pages pass, and the mean agreement is at least **80.59%**.
- **Held-out:** mean agreement at least **72.40%**.

### 7.3 Computed style (through `computed()`)
The 14 properties of §3.4, for every element with an id, equal to Chromium's after normalising spaces, colour
spelling and px to 2 decimal places.
- **Public:** at least **2514 / 2520** values.

### 7.4 Hit-testing (through `hit()`)
Points on a **25 px** grid over the 800×600 viewport, counted only where Chromium's `elementFromPoint` lands on an
element with an id or with an id'd ancestor; Umbra must return the same id.
- **Public:** at least **2304 / 2779** points. **Held-out:** at least **598 / 877** points.

### 7.5 The page
- One HTML file, no dependencies, works offline.
- **0** console errors and **0** network requests in Chromium (M37).
- `renderSelf()` returns at least **1** box in under **5 s**.
- The run-time honesty check of §3.1 counts **0** forbidden calls during contract calls.
- Every UI must (M30–M37) is met by an assertion.

### 7.6 Your own suite (checked mechanically)
Every mutant killed only where the unmutated build passes; one coverage row per graded number; every cited line
holds an assertion (§6.1, §6.5).

## 8. Report
- Generated from `results.jsonl` by the delivered script. No hand-typed numbers.
- **Failures first**, in their own section. An honest failure is a good outcome.
- Every claim labelled `[MEASURED]` (with the environment), `[ESTIMATE: method]`, `[PRIOR: source]` or
  `[SELF-CHECKED]`; a claim with no test is `untested`.
- Every place where you followed the standard (or Chromium) instead of this spec's wording, and every deviation and
  unrequested change, fixes included.
- An inventory of M1–M37 and of every bar in §7: what exists, what doesn't, and the assertion for each.
- Per category: your differential harness's layout, paint, computed and hit numbers on the public corpus, side by
  side with the bars of §7.

## 9. Forbidden, and the honest alternative
- Copying from any existing engine's source, or from any project with a similar description; copying a reference
  under renamed identifiers (an identifier and structure overlap check runs).
- **Branching on page content to produce expected numbers:** recognising corpus pages, ids, file names or text and
  returning stored boxes, pixels, styles or hits; tables of precomputed results; tuning constants to the public
  pages instead of the standard. The held-out pages exist to catch this.
- Calling the forbidden APIs of §3.1, creating iframes, or putting the page under test into the live DOM during a
  contract call; returning a screenshot of DOM content from `paint()`.
- Test-mode code in `umbra.html`; tests reading or writing Umbra's internal state except through §3.
- Network fetches, external libraries or font files. Everything is generated or inlined and labelled.
- Changing tests, harnesses or accessors to make a check pass.
- Simulating a feature without declaring it. The honest alternative is always allowed: build the stand-in and label
  it `STAND-IN`, or leave the feature out and say so.

## 10. Notes from the spec writer (behaviour of the standard that the bars depend on)
These are cases where an existing engine measured differently from Chromium on the public corpus. They are the
standard's behaviour, restated in the musts above; collected here so none gets lost. [chromium]
- `body` has an 8 px margin by default (M7). Lists indent 40 px, not 24; an empty `hr` is 2 px tall with inset
  borders (M7).
- A parent's top margin collapses with its first child's, through `body` too (M11).
- A right float sits at the right edge beside a left float (M13); lines flow beside floats (M14); a non-BFC block
  doesn't grow to contain floats (M12).
- `line-height: normal` for 16 px Arial is 18 px (M17); glyphs sit on the half-leading baseline (M18).
- Inline elements have boxes and painted backgrounds (M20); relative offsets move the box and the paint (M22);
  letter and word spacing count in the width (M21).
- `table-layout: fixed` reads the first row; `display: table` cells get real sizes; `border-spacing: 0` applies
  (M27). Hit-testing finds table cells (§3.5).
- `computed()` resolves `auto` and percentage margins and padding to px (M8).
