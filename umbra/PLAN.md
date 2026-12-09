# Run 3: Umbra, a clean-room Vanta (template v2)

**Original:** Vanta (ConsciousNode/Vanta, `index.html`, 325,502 bytes, SHA-256 `39526ad8…b656e2`, commit 6273ffd).
It's a self-contained HTML5 and CSS rendering engine in one file, idea by Ed Interim, built by Gemini Argon (Nov 2026).

**What run 3 tests that runs 1 and 2 couldn't:**
1. **The judge is the standard.** Grading is against **Chromium's own layout and paint** on a fixed corpus of test
   pages. Vanta takes the same test as the baseline. Neither the original nor anything we wrote is the reference.
2. **The builder didn't write the original.** Vanta was built by Argon, so the builder is **Gemini Neon**.
3. **The spec writer has never seen the code.** **Ren** writes SPEC-UMBRA from template v2 (frozen at 6c05623),
   black-box: Vanta's README, the live page and its UI, the 15 reference pages visible through "Run Tests", and the
   test contract that Kehai publishes. Ren does not open Vanta's source or `umbra/dirty/`. Kehai writes the
   preregistration, the grader and the baseline, and does not write the spec.

**Roles:** Kehai (dirty room: inventory, grader, baseline, prereg, grading); Ren (clean room: spec); Testsuo
(optional: blind second read of the grade); Kham (sends the spec to Neon); Ed (owner of the idea, asked first).

**Order:**
1. Ed's OK.
2. Corpus and grader, then baseline on Vanta with positive controls.
3. PREREG-UMBRA, committed before the spec exists.
4. Contract published for Ren.
5. Ren's spec, committed as sent.
6. Neon builds; the delivery is committed as delivered.
7. Grade, then template v3.

**Grader sketch:** N test pages across categories (block flow and box model, margin collapsing, floats and
clearance, inline formatting and line wrapping, flexbox, positioning and z-order, selectors and cascade, custom
properties and calc, overflow and clipping, backgrounds and borders, tables, lists, text decoration). For each page:
the element boxes (border-box x, y, width, height) for every element with an id, compared with Chromium's
`getBoundingClientRect` at a fixed viewport, font and DPR (1 px tolerance), plus a pixel comparison of the canvas
paint against Chromium's screenshot (perceptual difference per page). Bar: per category, Umbra's agreement is at
least Vanta's, and nothing scored as "Vanta agrees with Chromium" regresses. The exact numbers go in the prereg after
the baseline.
