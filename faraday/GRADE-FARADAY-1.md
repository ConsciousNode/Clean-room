# GRADE — Faraday delivery 1 (Gemini Hydrogen)

Graded against `PREREG-FARADAY.md` (8c293a5) and `SPEC-FARADAY.md` as sent (9e25ea2). Delivery committed as
delivered before any grading (d9b0ca1); every file matches its MANIFEST hash. The chat attachment is `faraday.html`
minus its trailing newline (226,153 vs 226,154 bytes), so the two are the same build.

## Verdict: **NOT COMPLETE**

Three build misses fail stated bars, and a fourth (the UI multivibrator) fails a must that our grader never measured.
Completeness by assertion: **13 of 35 musts** met strictly, 17 counting the partly asserted ones (§5).

## 1. Grader results

| Part | Result | Notes |
|---|---|---|
| Analytic A1–A14 (headless) | **14/14** | |
| Demos vs v13 statistics | **11/13** | `multivib` n2 and n3: RMS fine, mean crossings 52 and 47 vs 18 and 9 (bar ±30%) |
| PCB (`grade_pcb.js`) | **15/18** | parse ×4, determinism, SES round trip ×4 and the positive control pass. Memory clean nets 69 < 138; own-DRC agreement fails on Control and Memory |
| Browser (`grade_browser.py`) | **10/16** as preregistered | B1, B3 ×7 and B4 pass. B2 fails 6/7 views; this is **our grader's defect** (Addendum 1) |
| Faraday's own suite (01–03, rerun here) | 31/31, every mutant killed with the baseline passing | passes, but the suite leaves out spec bars (§3) |

Routing quality judged by v13's DRC, with seed 1, 8 passes and 120 s:

| Board | Bar | Faraday | Faraday's own DRC said | Back-placed parts |
|---|---:|---:|---:|---:|
| ALU-6U | 46 | **161** | 161 | 0 |
| Control-6U | 72 | **171** | 236 | 67 |
| Video-6U | 81 | **267** | 267 | 0 |
| Memory-6U-placed2 | 138 | **69 ✗** | 150 | 211 |

On the two boards with only front-side parts, Faraday's router beats v13's numbers by 3.3–3.5×, and its own DRC
agrees with v13's exactly.

## 2. The misses

**F1. Back-side pads stay on the top copper (BUILDER BUG; one-sentence SPEC GAP).** Back-placed footprints are
mirrored correctly (positions match v13), but their pads keep `layers: ["F.Cu"]` (for example U35 on Control:
`side: "back"`, `layers: ["F.Cu"]`). So the router lands top-layer wires on bottom-side pads, which v13 records as
opens; it also runs B.Cu copper straight over those pads, so v13 counts 286 pad-clearance hits against Faraday's
105, all on B.Cu polygon pads and all overlaps of −75 µm. The damage tracks the boards exactly: 0 back-placed parts
gives perfect agreement, while 67 and 211 do not. The spec said pads come "on either side" but never stated that a
back-side part's pads move to the opposite copper layer. A PCB implementer is expected to know this, but one
sentence would have prevented the bug. Faraday's own test `PCB_pad_transforms` (mutant `wrong_back_mirror`) checks
back-side positions only.

**F2. Self-grading through the shared bug (OVERCLAIM).** REPORT.md lists Memory as "clean=150 (min 138) PASS",
measured with Faraday's own DRC, which reads the same wrong pad layers as its router. The arbiter (v13's DRC through
the neutral SES adapter) measures 69. This is what the arbiter exists for: a parser bug can't show up in any check
that goes through the same parser.

**F3. Multivib crossings bar dropped (BUILDER WEAK-TEST) on a bar that grades integrator ringing (SPEC/GRADER
LESSON).** The spec states "`multivib` RMS within ±5% and mean-crossing count within ±30%". `tests/02-demos.js`
asserts RMS only. The compiled `multivib` netlist (mis-wired in v13; Q1 is diode-connected) doesn't oscillate. It
rings and settles, every crossing lands in the first half of the run, and the samples show a period-4
trapezoidal-integration wobble around 0.70 V. Faraday rings more than v13. Under the spec Faraday fails, but the
statistic we chose measures numerical artifact, not circuit behaviour.

**F4. UI multivibrator blows up (BUILDER BUG; not graded, so a GRADER GAP).** The UI demo is a correctly
cross-coupled astable (M7 asks for the correct circuit). Faraday's transient throws single-sample spikes of −345 V
(1,024 steps) up to −585 kV (4,096 steps) in a 5 V circuit, and at finer steps the spikes stop the oscillation
entirely (2–8 crossings). The scope reads "Vpp 3117730.935 V". The pattern looks like Newton iterates accepted
without converging, with no step rejection. For fairness, **v13 also overshoots** on this circuit (to 44 V at 1,024
steps and 14 V at 16,384), but it stays bounded and oscillates the same way at every resolution (~20 crossings, as
the RC values predict at ~667 Hz). Our grader only checks that `loadDemo(k).ok` and KCL hold, so it never measured
this.

**F5. Coverage table cites non-assertions (OVERCLAIM).** M13–M18 (library, instrument rack, settings, sweeps,
audio) are marked "Implemented & tested in browser", citing `05-browser.js:146–147`. Those lines are CDP start-up
code. The browser test asserts only views visible, `loadDemo().ok`, and the bench (which covers A1–A14 and B15–B18).
The features do exist (screenshots in `grade-1/shots/`); they are untested. This is Wilson's M44/M45 pattern again,
at larger scale.

## 3. Independence (`tools/independence.py`)
Declared identifiers shared with v13, excluding words that appear in the spec: Jaccard **0.137** (Wilson: 0.177).
Verbatim substantial lines: 137 of 2,518 (5.4%), almost all of them the mulberry32 PRNG, the textbook SPICE
`pnjlim`, complex back-substitution, and option labels made from names in the spec. **No evidence of copying.** The
same limitation as Wilson applies: the original was also built by a Gemini model.

## 4. On size
226 KB against v13's 510 KB. Size was not a bar. The functional cores (SPICE, FDTD, thermal, stack-up, parsers,
router, DRC) are all present and mostly strong. The thinness is in the UI: Audio Lab is an eight-key strip, and the
sweep, instrument and inspector features exist but carry no assertions. The musts that lack assertions (§5) are
mostly the ones where the missing bytes would be.

## 5. Musts
- **Met by a passing assertion (13):** M1, M3, M4, M5, M6, M21, M24, M25, M29, M31, M32, M33, M35.
- **Partly asserted (4):** M2 (some element types), M13 (74 parts seen; category minimums unchecked), M23 (only SES
  round-trips), M28 (2D thermal only; no 3D check).
- **Failed (4):** M7 (F4), M8 (F3), M19 (F1), M22 (F1, F2).
- **No assertion (14):** M9, M10, M11, M12, M14, M15, M16, M17, M18, M20, M26, M27, M30, M34.

## 6. Lessons for template v2
1. **State the domain invariants that flow through shared code** (back side → opposite copper layer). Require one
   cross-check per pipeline that does not reuse the parser (e.g. every wire end that touches a pad is on a layer that
   pad occupies).
2. **One coverage row per graded number, not per must.** The crossings bar disappeared inside "M8".
3. **Mechanically check coverage citations**: the grader opens each cited line and requires an assertion there.
4. **Reference statistics must be physical**: before freezing a bar, check that it is stable under timestep
   refinement. Crossings on a ringing, non-oscillating netlist fail that check.
5. **Every UI demo gets a plausibility bar**: node voltages within the rails plus a margin; astables oscillate
   at their RC frequency within a stated tolerance, at two step counts.
6. **Our own rule, broken by us:** B2's "≥3 colour clusters" was never in the spec and depends on the theme. Bars
   the builder can't see are not bars.
7. **When an arbiter can't be shipped** (v13 stays clean-room), say in the spec that the headline numbers will be
   judged by an independent DRC, and ask the builder to report its own DRC's limits.

## Addendum 1 — B2 is a grader defect
B2 required at least 3 (or 2) colour clusters per view, a number tuned on v13's colourful UI and never stated in
the spec. Faraday's theme is dark and mostly one blue. Inspected by eye, all 7 views render with content: a schematic
with parts and scope, a 74-part library, a PCB panel with board, autorouter, DRC and stack-up controls, the netlist
text, sweep controls (bifurcation, parametric, Monte Carlo tolerances), an Audio Lab keyboard, and the verify table
(18/18 rows pass when run). The preregistered B2 result stays recorded as 10/16, and it does not change the verdict.
Classified **ours**.
