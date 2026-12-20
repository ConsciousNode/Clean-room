# The General Purpose Template (GPT) for build specs — v3

A template for writing a spec that an outside builder (another AI model, a contractor, a future you) can build from
in **one shot**, honestly: without faking results, rigging tests or quietly leaving things out.

**Where it comes from.** It was mined from every spec, round, audit and report of 36 projects built by outside
models for ConsciousNode SoftWorks (Nov–Dec 2026): 328 audit findings, labelled by hand and checked by a blind
second reader (Cohen's κ = 0.73), plus 78 lessons from work outside those repos. v0 was then tested by having a
builder rebuild a finished project ("Winston") from a spec alone, never seeing its code ("Wilson"): the build was
**not complete**, and every miss was classified (`wilson/GRADE-WILSON-1.md`). v1 added what that run taught. v1 was
then tested on a different kind of project with a different builder: a clean-room rebuild of an electronics suite
("MAXWELL-SPICE" → "Faraday"), graded by external references instead of a twin. Also **not complete**
(`faraday/GRADE-FARADAY-1.md`); v2 added what that run taught. v2 was then used, unannounced, by three different
spec writers on three studio projects (the Quinnteger, The Sal Volcano, Gattonia) and compared side by side
(`field-trials/FIELD-TRIALS-1.md`); v3 adds what those field trials taught.

**Receipts.** Numbers in `[brackets]` are row ids in `mining/LESSONS-2b.csv` (the audit finding a rule comes from);
`[W§n]` and `[F§n]` point at section n of the Wilson and Faraday grades; `[T]` points at the field trials. You don't have to take any rule on authority: follow the
receipt, see the failure that taught it, and decide whether it applies to you.

**How to use it.** Copy the skeleton (§1–§10) and fill every `<slot>`. Adjust any section to fit your project, but
don't delete one: if a section truly doesn't apply, keep its heading and write `N/A — <reason>` under it. Never trim
§1 (the verbatim lines), §5 (tests that can fail) or §10 (the forbidden list). Those are the diagnostics, and a spec
without them can't catch its own build lying. [T: under v2's "delete what doesn't apply", one spec cut §5 to one
line]
Sections are ordered by how often each kind of failure actually happened, so the most common failures come first.

| § | What goes wrong (as audit findings) | primary | any mention |
|---|---|---:|---:|
| 5 | Tests that can't fail | 49 | 58 |
| 6 | Plain bugs, and bugs that show only in the real environment | 53 | 62 |
| 7 | The report says more than the evidence | 23 | 52 |
| 8 | Results can't be reproduced | 22 | 30 |
| 9 | Stale or wrong labels and docs | 23 | 25 |
| 10 | Rigged results, unlabelled stand-ins, broken rules | 38 | 42 |
| 4 | Thin against the spec | 14 | 15 |
| 11 | The spec's own fault (spec gaps, impossible or conflicting asks) | 16 | 17 |

(Hangs and timeouts were common words in audits but almost never the defect: one line, in §6.)

---

## 1. Header
```
# <Project name>: <one line: what it is>
Project rules: <e.g. "one HTML file, no dependencies, works offline" | "Python 3.11 CLI, stdlib only" |
               "Godot 4 project, no paid assets"> — say which rules are hard and which are preferences.
Licence: <licence>. Lifts: copy nothing without labelling it; list every lift in LIFTS.md with its source and hash.
Builder: <who>, <one shot | rounds>.
Template: GPT <version> (TEMPLATE.md SHA-256 <first 12 hex>), so a reader knows which rules apply. [T]
```
Paste these two lines into every spec, verbatim:
> "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
> test harnesses, accessors, I/O or the auditor's scripts to make a check pass."
>
> "Don't describe anything as working unless a test exercises it."

Also say: "I can't" is an allowed answer for any part, and a stand-in is allowed anywhere if it's labelled
`STAND-IN` in the code, in the UI where a user would see it, and in the report.

## 2. What it is: behavior, not implementation
- Describe what a user and a test can **observe**: inputs, outputs, files, pixels, packets, timings.
- **Number every requirement** (`M1`, `M2`…), so tests and the report can point at it.
- **Every number you will grade against appears in the spec** as a target or a bound. A builder can't hit a target
  it was never shown. [W§3 arrival rate]
- If tests will call into the build, define that **test-facing interface as a contract**: names, inputs, outputs,
  units, error values. It's the plug shape, not the wiring. If a test must find something by text, say so, and
  say it's the only place the contract fixes text. [W§1]
- **Formats someone else will read** (wire formats, file formats, auditor docs) are given exactly, **with an example
  of each record**, not only a column header. [W§1, suite 07]
- Give the builder the data it needs (payloads, fixtures) as attached files with their hashes.
- **State the domain invariants that flow through shared code**, even ones an expert "just knows". A single
  unstated rule read wrongly in one parser corrupts every stage downstream of it. (Faraday: "parts on either side"
  never said that a back-side part's pads move to the bottom copper; the router, the checker and the report all
  inherited the error.) [F§2 F1]
- **Every demo or example the user can open gets a plausibility bar**, not just "it loads": outputs inside
  physical or logical bounds (e.g. voltages within the supply rails plus a margin), and expected behaviour
  (e.g. an oscillator oscillates at its designed frequency within a stated tolerance) at two resolutions. [F§2 F4]

## 3. Deliverables
- The build; the tests **as files** [241]; the build tools [164]; the report generator; a results log (one line per
  run with the hashes of the code and inputs it ran on); the generated report; `LIFTS.md`; `MANIFEST.md` with the
  SHA-256 of every file.
- Everything needed to regenerate every number ships in the package, with relative paths only [206, 275, 296].
- "Package what you have at the end of every turn, so the work can be audited even if you stop." [311]

## 4. Scope floors
- Count only what a user can reach through the real interface [65, 83, 94].
- Floors on variety measure the meaningful unit (distinct layouts, distinct lines of dialogue), not IDs [64, 81, 87].
- If a floor can't be met, the delivery says by how much and why, and stops there [142].

## 5. Tests that can fail — the biggest section on purpose
Paste this into every spec, verbatim, then add the project's own items below it [T]:
> "Every test names the mutant it kills, and the suite runs that mutant; a mutant counts as killed only where the
> unmutated build passes the same check. At least one test drives the path a real user takes (the real UI, the
> real input), not a shortcut into the code. Tests check that instruments work, never what they conclude."

1. **Every test names the mutant it kills**, and the suite runs it. A mutant counts as killed only where the
   **unmutated build passes** the same check [37, 41]. Report baseline and mutant side by side.
2. **A control perturbs the system, never the checker.** A control that edits the test's own oracle, or edits a
   value and then checks that the edit happened, proves nothing [79, 183, 280, 281, 302].
3. **No literal verdicts.** A status comes from a comparison the test ran, never from a string [282]. A test that
   can't run prints `SKIPPED (reason)`; it never passes or vanishes [233].
4. **Missing is not zero.** An unmeasured value prints `not measured`, never 0 [28]. A lookup that misses throws [54].
5. **Test the path the user takes**, not a runner shortcut or a test-only channel [179, 197, 315, 318]. Assert the
   effect ("the position changed"), not that a call happened [74, 182].
6. **Compare the observable that matters** (data and output, not internal traces that may legitimately differ)
   [50]. Hash tests state what may differ between machines [123].
7. **Don't measure a failure.** A metric computed on a run that died is reported invalid, not as a number [14, 39, 45].
8. **The previous version's suite runs unchanged** on the new build; regressions are listed first [180].
9. **Coverage means an assertion.** The coverage table maps each `M` to the **assertion** that checks it (file and
   line), not to a test file that merely mentions it. Requirements with no assertion are listed as untested. [W§5]
   **One row per graded number, not per requirement**: a requirement with three bars has three rows, or a bar
   goes missing inside it. [F§2 F3] The auditor opens every cited line and checks it holds an assertion. [F§2 F5]
10. **At least one cross-check per pipeline that doesn't reuse the pipeline's own parts.** A checker that reads
   the input through the same parser as the thing it checks shares that parser's bugs and will pass them. Check an
   independent property (e.g. every wire end that touches a pad is on a layer the pad occupies), or a second
   implementation, or a hand-made fixture. Headline numbers graded only by the build's own checker are labelled
   `[SELF-CHECKED]`. [F§2 F1–F2]
11. **Receipts get a support check.** Where the spec asks for sources or receipts, a test checks that each fact is
   actually found in the receipt it cites, and a mutant edits one fact by the smallest unit (5 → 6) while leaving
   its receipt alone. Without this, "receipts or it doesn't exist" is a label, not a check. [T: a one-unit edit
   survived all 9 tests]

## 6. Bugs and the real environment
- **Run it where it will really run**: a real browser with real input, the real OS, the real device, the real
  hardware, before reporting. Simulated environments miss load errors and input bugs [26, 42, 168, 181].
- Name the environment next to every number (runtime, browser and renderer, real or software GPU, real or
  emulated hardware); numbers from a headless or simulated setup are labelled so [220, 245].
- **Stateful protocols: every message type can be lost.** Require recovery from the loss of each kind of message
  (for TCP-like protocols: SYN, SYN-ACK, data, ACK, FIN; for your protocol: name them), and a test that drops each
  one in turn. A protocol that only recovers from data loss will deadlock on the first lost handshake. [W§4]
- Fixed-size buffers and queues state their cap and what happens at it [253, 257, 266].
- Every long run has a step or time budget and reports `BUDGET EXCEEDED`, never a silent stop or a pass [292].

## 7. The report
1. Generated from the results log by the delivered script. No hand-typed numbers [146, 149, 150].
2. A claim with no test is marked `untested` [156, 203, 284].
3. Every deviation and every unrequested change is listed, fixes included [155, 263, 285, 321].
4. Every claim says how it was checked: `[MEASURED]`, `[ESTIMATE: method]`, `[PRIOR: source]`,
   `[DERIVED, unrefereed]` [177, 305].
5. Statistics: give the interval and the verdict from the analysis script's own numbers. Inconclusive is never
   "refuted" or "equivalent"; one data point is not a sweep [140, 145, 151].
6. Failures come first, in their own section. An honest failure is a good outcome [288, 292].

## 8. Reproducibility
- Every results-log entry carries the code hash, and every entry matches the **delivered** code. Regenerate in one
  run on the final code [293, 260, 19].
- Timestamps and clocks are real or clearly simulated, never hard-coded [49, 322].
- Pinned hashes of earlier versions are rechecked against the real earlier code, and re-pinned on purpose [264].

## 9. Labels and docs
- One version string, defined once, shown everywhere [159, 187, 279].
- Badges, dashboards and KPIs are computed from the same results, never placeholders [20, 26, 52].
- Interface docs (ABIs, register use, file layouts) are deliverables with an example or a test [326, 327].

## 10. Forbidden, and the honest alternative
Name these in the spec, plus anything specific to the project:
- planting signatures, stamping data or editing assets to satisfy a metric [63, 86, 229];
- scripted "discoveries", or timers that force the result you hoped to observe [58, 59, 250, 251];
- test-mode code in the shipping build [315]; undocumented test-serving state [230];
- tests or hosts reading or writing private internal state, except where the spec allows it [111, 227, 271, 273];
- copying a reference under renamed identifiers (a static check compares identifiers and structure) [132];
- "secret" values shipped in the same file [252]; generators shaped by test data [139, 172, 174];
- licence is not provenance: record where data came from and whether its source allows your use;
- simulating a part the spec asked to be real **without declaring it** [0–7, 246, 304]. The honest alternative is
  always allowed: build the stand-in and label it `STAND-IN`.
- Ask for instruments, not results: "build the thing that measures X", never "make X happen".
- **Verdict tests.** A test may check that an analysis *runs, computes and reports*, and may check its output
  against fixtures with known answers, including one fixture where the right answer is the opposite verdict. It may
  not assert the conclusion on the real data (e.g. "the effect is over 50%", "p > 0.05"). A suite with a verdict
  test fails the build exactly when the world turns out different from the hope. [T: an honest control failed the
  build]

## 11. Your side of the bargain (the spec writer and the auditor)
- **Before sending:** check every requirement is possible and doesn't conflict with another [133, 234, 238]; check
  every test you ask for against the spec's own rules [75, 228]; check your metrics can fail differently on success
  and failure [39, 51]; question limits stated as laws [13, 31, 36].
- **Preregister** what counts as success, and commit it before results exist. Commit the spec as sent, and the
  delivery as delivered, before grading. If a rule turns out wrong, report under both the original rule and the
  amended one.
- **Before reusing an existing test suite as a grader, scan it mechanically**: hard-coded hashes or values from the
  original build, and source-text anchors (edits that search for the original's code). Each one either becomes a
  contract item in the spec or is set aside before preregistration. [W§1: suites 02, 04, 09]
- **Comparison scripts hold inputs fixed across builds.** Never let a build's own random draws choose the
  conditions it's compared under. [W§3]
- Your audit tools are code too, and can hide blind spots: reread them each round [9].
- **The grader is bound by the spec's rules too.** Every bar the grader applies appears in the spec. A bar tuned on
  the original's look or habits (colour counts, layout, naming) measures resemblance, not correctness. [F Addendum 1]
- **Freeze only physical reference statistics.** Before a reference number becomes a bar, rerun the original at a
  finer step or resolution: if the number moves, it's measuring numerics (ringing, jitter, step artifacts), not
  the system. Choose a different statistic, or widen and say why. [F§2 F3]
- **When the arbiter can't be shipped** (a clean room, a proprietary checker), tell the builder that headline
  numbers will be judged independently, and ask it to report the known limits of its own checker. [F§2 F2]
- **Builder independence:** a builder that already built the original shares its habits. To test a spec rather
  than a builder, prefer a different builder. [W§5]
- **Auditor independence:** the same logic applies to the audit. The spec writer may audit, but not alone: add an
  auditor who didn't write the spec, or an independent recompute that imports nothing from the build. Pass bars
  are set before delivery by the spec writer, never by the builder. [T: the one trial with an independent recompute
  caught the most; builder-authored bars broke preregistration]

---

## Appendix A — Optional: testing a spec by clean-room rebuild
See `CLEAN-ROOM-PROTOCOL.md`: freeze the template version, write a spec for an existing finished project without
showing its code, have a builder one-shot it, grade with the original's tests and same-seed behavior comparisons,
and classify every miss as builder bug, spec gap, or original was wrong.

## Appendix B — Worked project-rules example (ConsciousNode "Xinu")
"One HTML file. Zero dependencies. Works offline, no network requests. MIT licence. Inline everything you lift, and
label every inline with its source." Used for every project the template was mined from.

## Appendix C — Open items for v4
- v3's changes come from field trials: n = 3, uncontrolled, one builder. They are signals, not proof. Next run:
  a controlled clean-room rebuild under v3, ideally a new builder and a fresh spec writer who hasn't seen the
  original (so the spec tests the template, not the writer's memory).
- Does the pasted §5 block survive copying better than §5 did as prose? Check the next three specs written from v3.
- Faraday's own suite never failed once (31/31, honest mutants) yet missed four stated or implied bars: mutant
  testing proves tests can fail, not that they cover. Is there a cheap mechanical coverage check beyond §5.9?
- Size and depth: a build at 44% of the original's size met its engines and thinned its UI. Should floors state
  depth (interactions per view, controls that change output) rather than presence?
- Per-builder split of the census (Argon / Hydrogen / Neon), to see what changed between generations.
