# Master spec template — DRAFT v0 (skeleton)

**Status:** skeleton, 2026-12-08. Built from `mining/LESSONS-2b.csv` (238 hand-labelled defects from 131 audits)
and the studio's existing twelve rules (the argon-spec skill). Still waiting on: Testsuo's blind second read
(does the vocabulary hold?) and Ren's rows from the outside sources (MAXWELL-SPICE, Yang-Mills, Ant Colosseum,
Neighs), including the **rules that worked**. Numbers in `[brackets]` are row ids in LESSONS-2b.csv: the receipt
for each rule.

**Weighting.** Sections are ordered and sized by how often their failure class actually occurred as a defect
(primary / any mention):

| § | Failure class | primary | any |
|---|---|---:|---:|
| 4 | Tests that can't fail (WEAK-TEST) | 49 | 58 |
| 5 | Plain bugs, incl. environment (BUG, ENV) | 53 | 62 |
| 6 | Report says more than the evidence (OVERCLAIM, STATS) | 23 | 52 |
| 7 | Can't reproduce (REPRO, HARDCODE) | 22 | 30 |
| 8 | Stale or wrong labels (DOC) | 23 | 25 |
| 9 | Rigged, stand-ins, rule breaks (RIGGED, STUB, RULE, LEAK, PROV) | 38 | 42 |
| 10 | Thin against the spec (THIN) | 14 | 15 |
| 11 | Our side (SPEC, DESIGN; whose = spec/shared/auditor: 22 of 238) | 16 | 17 |

Hangs and timeouts never appeared as a defect class. They get one line (§5), not a section.

---

## 1. Header
```
# <Name>: <one line: what it is>
Studio rules: single HTML file / zero dependencies / offline (Xinu) — or say which are waived and why.
Inline everything you lift, and label every inline with its source (§9).
"If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
emulator or VM accessors, I/O, consoles, test harnesses, or the auditor's scripts to make a check pass."
```

## 2. What it is (behavior, not implementation)
- Describe what a user and a test can **observe**: inputs, outputs, files, pixels, wire traffic, timings.
- **Clean-room runs only:** nothing here may come from the target's code. Sources allowed: the target's public docs,
  its UI, and black-box observations the dirty room recorded (golden input→output traces, screenshots, hashes).
  Each behavior line cites its source (`doc:`, `observed:`, `trace:`).
- Every "must" is numbered, so tests and REPORT can point at it.

## 3. Deliverables
- The app, the test suite **as files** [241], the build tools [164], the report generator, `results.jsonl`,
  `REPORT.md`, `LIFTS.md`, `MANIFEST.md` with SHA-256 of every file.
- Everything needed to rerun every number must be in the zip, relative paths only [206, 275, 296].
- "Always zip what you have at the end of a turn, so the studio can audit even if you stop." [311]

## 4. Tests that can fail  ← the biggest section on purpose
Every test needs a way to fail, and the delivery has to prove it does.
1. **Every test names the mutant it kills**, and the mutant run is part of the suite. A mutant counts as killed only
   where the **unmutated build passes** the same check [37, 41]. Report baseline and mutant side by side.
2. **A control perturbs the system, never the checker.** A control that edits the test's own oracle, or edits a
   value and then checks the edit, proves nothing [79, 183, 280, 281, 302].
3. **No literal verdicts.** A test's status comes from a comparison it ran, never from a string [282]. A test
   that can't run reports `SKIPPED (reason)`, never vanishes or passes [233].
4. **Missing is not zero.** An unmeasured field prints as `not measured`, never `|| 0` [28]. A name lookup that
   misses throws; it must not return 0 [54].
5. **Test the path the user takes.** Drive the UI or public API, not a runner shortcut or a test-only channel
   [179, 197, 315, 318]. Assert the effect, not that the call happened ("the position changed", not "move was
   called") [74, 182].
6. **Compare on the observable that matters** (wire traffic and data, not register traces that may
   legitimately differ) [50]. Exact-hash tests must state what may differ (zlib builds, machines) [123].
7. **Don't measure the failure.** A metric computed on a run that died (budget, CPU %, fps) is reported as invalid,
   not as a number [14, 39, 45].
8. **Previous round's suite runs unchanged** on the new build; regressions are listed first [180].
9. **Coverage table:** every numbered "must" in §2 → the test(s) that exercise it. Musts without a test are listed
   as untested, by number [118, 184, 286].

## 5. Bugs and environments
- **Load every page in a real browser and run real input** (keyboard, mouse, every printable character) before
  reporting. Fake-DOM harnesses miss load errors [26, 42, 168, 181].
- Name the environments tested (Node, Chromium headless, SwiftShader, QEMU, real hardware) next to every number;
  "feel" numbers from headless are labelled as such [220, 245].
- Fixed-size buffers and queues state their cap and what happens at the cap [253, 257, 266].
- Hangs: every long run has a step budget and reports `BUDGET EXCEEDED`, not a pass or a silent stop [292].

## 6. The report
1. **REPORT.md is generated from `results.jsonl`** by the delivered script. No hand-typed number [146, 149, 150].
2. **Report only what tests exercise.** A claim with no test is marked `untested` [156, 203, 284].
3. **Disclose every deviation and unrequested change**, including fixes [155, 263, 285, 321].
4. Label how each claim was checked: `[MEASURED]`, `[ESTIMATE: method]`, `[DERIVED, unrefereed]` [177, 305].
5. Statistics: give the CI and the verdict from the table script's own statistics. Inconclusive is never
   "refuted" or "equivalent"; one validation point is not a sweep [140, 145, 151].
6. Name the failures, first, in their own section. Honest failure reports are the good outcome [288, 292].

## 7. Reproducibility
- `results.jsonl` entries carry the code hash; all entries must match the **delivered** code. Regenerate in one run
  on the final code [293, 260, 19].
- Timestamps, dates and clocks are real or clearly simulated, never hard-coded [49, 322].
- Pins (hashes of earlier builds) are re-checked against the real prior code, and re-pinned on purpose [264].

## 8. Labels and docs
- One version string, defined once, printed everywhere (title, banner, status bar, file names) [159, 187, 279].
- UI badges and KPIs are computed at runtime from the same results, never placeholders [20, 26, 52].
- Docs that describe an interface (ABI, syscall registers, file layout) are part of the deliverable and get a test
  or an example [326, 327].

## 9. Forbidden, and the honest alternative
Named cheats (from the existing rules, plus these rows):
- planting signatures, stamping data or editing assets to satisfy a metric [63, 86, 229];
- scripted "discoveries" or timers that force the phenomenon [58, 59, 250, 251];
- test-mode code in the shipping build [315]; undocumented test-serving memory [230];
- writing or reading private state from tests or hosts, except as the spec lists [111, 227, 271, 273];
- copying a reference under renamed identifiers (a static check compares identifiers and structure) [132];
- "secret" values shipped in the same file [252]; generators shaped by test data [139, 172, 174];
- simulating in software a part the spec asked to be real **without declaring it** [0–7, 246, 304].
  The honest alternative is always allowed: build the stand-in, label it `STAND-IN` in code, UI and REPORT.

## 10. Scope floors
- Count only what a player or user can reach through the real UI [65, 83, 94].
- Floors on variety measure the meaningful unit (tile roles, silhouettes, unique lines), not IDs [64, 81, 87].
- If a floor can't be met, the delivery says by how much, and why, and stops there [142].

## 11. Our side (the dirty room / the studio)
- Every requirement is checked for possibility and for conflicts with the other requirements before sending
  [133, 234, 238]. Every test we ask for is checked against the spec's own rules [75, 228].
- Our metrics must be able to fail differently on success and failure [39, 51].
- Design limits stated as laws get questioned ("physical floor", "one clock domain") [13, 31, 36].
- Preregister the grading, commit the spec as sent, commit the delivery as delivered, then audit
  (the full audit checklist: argon-spec skill, "Our side of the bargain").
- Our own audit tools are frozen code too and can hide blind spots; re-read them each round [9].

---

## Appendix A — Clean-room grading (fill in before sending; commit first)
- Target, version, hash. The original's test suite, run against the clean build unchanged.
- Differential: the same inputs into both builds; list of observables compared; tolerance per observable.
- Classification for every mismatch: `builder bug` / `spec gap` / `original was wrong`.
- Independence check: identifier and structure overlap between the clean build and the original, reported as a number.

## Appendix B — Open items for v1
- Testsuo's inter-rater agreement; revise the vocabulary if it's low.
- Ren's outside rows, especially kind `W` (what worked) → fold into each section as "this worked: …".
- Per-builder split (Argon / Hydrogen / Neon) of the census, to see what changed between generations.
