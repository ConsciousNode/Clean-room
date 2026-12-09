# Preregistration: Faraday (clean-room MAXWELL-SPICE v13), run 2 of the template

**Status:** FINAL, 2026-12-08, written under Kham's full-send go-ahead. Binding from this commit; committed before
the Faraday spec is written. Any later change is a dated addendum below the line, and results are reported under
both the original and the amended rule.

## 1. The question
Can Gemini **Hydrogen**, given only a spec written from `TEMPLATE.md` **v1** (frozen at 04bd04d, SHA-256
`492b91c8…`), one-shot **all of MAXWELL-SPICE v13** in one delivery? Hydrogen never built or saw MAXWELL-SPICE, so
this run tests the template with a builder that has no habits from the original. The bar is the whole thing:
identical capability, judged by measurable behavior. Identical output is not required.

## 2. Target
MAXWELL-SPICE v13.0, one HTML file, 510,003 bytes, SHA-256 `40095bfb6d307f39…` (full hash in
`faraday/baseline/` and the send manifest). Kham's build; never published as a repo.

## 3. What Hydrogen receives, and what it doesn't
- Receives: the Faraday spec; `demos.json` (the seven demo circuits as data, with v13's reference statistics);
  the five Triton card computer boards (`kicad/out/`, MIT: ALU-6U, Control-6U, Video-6U, Memory-6U-placed2 as .dsn,
  Registers as .kicad_pcb).
- Never receives: MAXWELL-SPICE v13's code, its reports, its results logs, or any excerpt.
- **Contract choice, stated openly:** v13 keeps its SPICE engine in the page; Faraday's contract asks for SPICE,
  EM and stackup in the headless core too, so the grader can check the physics in Node.

## 4. The grader (all of it passes on v13 before this commit)
`faraday/grader/`, run against v13 through shims (`v13_shim.js`, the shim in `grade_pcb.js`); results in
`faraday/baseline/`. Each part has a positive control (`faraday/grader/README.md`). Lesson 5 of the template
was applied before this preregistration: v13's own 30 self-tests live inside its code and can't grade another
build, so the grader is external, written against the contract, and validated on v13.

| Part | Checks | v13 |
|---|---|---|
| analytic | A1–A14: closed-form circuit, EM, thermal and stackup checks with stated tolerances | 14/14 |
| demos | the 7 demo circuits: probe statistics vs v13 (±2% plain, ±5% oscillator, ±15% chaotic) | 13/13 |
| PCB | P1 parse counts ×4 boards, P2 determinism, P3 routing quality ×4, P4 own-DRC agreement ×4, P5 SES round trip ×4, PC control | 18/18 |
| browser | B1 0 errors/0 requests, B2 7 views render, B3 7 demos load, B4 in-page bench | 16/16 |

## 5. Bars (every number here is also stated in the spec)
- **Routing quality (P3),** seed 1, maxPasses 8, maxTimeMs 120,000, judged by v13's DRC through the neutral SES
  adapter: clean nets ≥ **ALU-6U 46, Control-6U 72, Video-6U 81, Memory-6U-placed2 138**, and wall time ≤ 125 s
  per board on the grading machine.
- **Parsing (P1):** pads/nets = ALU 2806/470, Control 3970/690, Video 3600/636, Memory 7434/1081.
- **Own DRC (P4):** its clean-net count within ±2% of the reference DRC's on its own routed board.
- **SES (P5):** re-reading its own SES gives the same wire and via counts, endpoints within 1 µm.
- **Determinism (P2):** two runs (ALU, seed 7, 2 passes, expansion budget 3,000,000) give identical SES.
- **Analytic:** A1 |V−5| < 1e-6 V; A2 KCL < 1e-9 A; A3 |V−(1−1/e)| < 0.005 V; A4 f0 within 3%; A5 diode
  |I_R−I_D| < 1e-7 A with V_T = 0.02585 V; A6 |Γ| within 1e-3 of 1/√5; A7 Johnson noise within 0.5% (T = 300 K);
  A8 zener within ±0.3 V of 5.1 V; A9 `.MODEL` BF = 300; A10 FDTD Courant ≤ 0.7071, finite, 0 < max|Ez| < 10;
  A11 thermal peak in (26, 185) °C; A12 50 Ω microstrip |Z0−50| < 0.05 Ω with 0.2 < W < 0.8 mm; A13 stripline
  narrower than microstrip; A14 crosstalk falls with spacing and rises with run length.
- **Browser (B1–B4)** as in §4, plus **B5:** analytic and demo results in the browser equal Node's.

## 6. Scores
- **Complete** (the headline, pass/fail): every grader check passes; Faraday's own suite passes, with every mutant
  it lists caught where the unmutated build passes and every mutant's edit present in the file; every numbered must
  in the spec has an assertion in Faraday's coverage table that actually checks it. Anything less is not complete.
- **Completeness %:** share of numbered musts met by an assertion. Reported alongside, never instead.
- **Template score:** every miss classified builder bug / spec gap / original was wrong / ours (grader or prereg).

## 7. Independence
Identifier overlap between Faraday and v13 (declared app identifiers, excluding contract and spec words), and
verbatim substantial-line overlap, reported as numbers. Hydrogen never saw v13, so overlap beyond standard
algorithms and spec vocabulary is investigated.

## 8. Publishing
The delivery is committed as delivered before grading. Results are published here whatever they are.
