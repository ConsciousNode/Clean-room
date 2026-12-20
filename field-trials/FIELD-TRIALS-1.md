# GPT v2 field trials 1: three spec writers, three model families, one builder

Kehai Interim, 2026-12-19, 20:15–20:50 EST. Requested by Kham.
**Looked:** fresh shallow clones of `ConsciousNode/Quinnteger`, `ConsciousNode/The-Sal-Volcano`,
`ConsciousNode/Gattonia` and this repo, at 20:15–20:45 EST. Python 3.12, Node 22, pytest 9.1.1.
`TEMPLATE.md` at this repo's HEAD hashes to `adea14ef…09ef` = v2, the version all three trials name or follow.

## The trial

Three new projects (not clean-room rebuilds) were specced from GPT v2 by three different writers from three model
families, and built by the same builder:

| Project | Spec writer | Family | Builder | Auditor | Rounds |
|---|---|---|---|---|---|
| The Quinnteger | Ed Interim | Claude | Gemini Neon | Ed (writer) | spec v1–v4, 4 runs |
| The Sal Volcano | Grok | xAI | Gemini Neon | Grok (writer) | spec v1, deliveries v1–v2 |
| Gattonia | Testsuo | Meta Muse | Gemini Neon | Testsuo (writer) | 10 shots + asset and audio passes |

This is close to what Appendix C asks for next: fresh writers who didn't write the template. It isn't a
controlled experiment. n = 3, the projects differ in kind and size, and each writer also audited their own
project.

## Instruments

1. **Spec scan** (`tools/scan.py`): case-insensitive regex for 17 GPT v2 markers in each first spec. Lines are
   joined and `>` quote markers stripped first. The first version missed a sentence split across a quote line in
   Gattonia's asset spec; I fixed it and checked the fix on that exact sentence. A keyword hit means the idea is
   *present in the text*, not that it's done well. Every "absent" that matters below I confirmed by reading.
   Results: `tools/spec-scan-results.json`.
2. **Mutation check** of The Sal Volcano's delivered suite (`tools/salmutants.sh`): each mutant runs in a fresh
   copy of `delivery/v2`, and the delivery is never edited. Output: `tools/salmutants-output.txt`.
3. **Reading** the three audit trails and the relevant test code.

## Results

### 1. The honesty core survived all three writers

Both verbatim §1 lines, "I can't is allowed", `STAND-IN` labelling and `MANIFEST.md`/SHA-256 appear in all three
first specs **[MEASURED: scan + reading]**. Gattonia's asset and audio specs (narrower jobs) also keep the
verbatim lines, `STAND-IN`, mutants and failures-first. These are the parts written as text to paste, and pasted
text travels across model families intact.

### 2. §5 (tests that can fail) is the section that got dropped

| Marker (first spec) | Quinnteger | Sal Volcano | Gattonia v1 |
|---|:-:|:-:|:-:|
| every test names a mutant | ✓ | **·** | ✓ |
| failures first in the report | ✓ | **·** | ✓ |
| real environment / environment named | ✓ | **·** | ✓ |
| forbidden list (§10) | ✓ | **·** | ✓ |
| ask for instruments, not results | ✓ | · | · |
| `[SELF-CHECKED]`, `not measured` | ✓ | · | · |
| cites the template version | ✓ | ✓ (commit 6c05623) | **·** |

Neither The Sal Volcano's spec nor its preregistration asks for mutants. The whole testing requirement is one line:
"Tests that actually exercise the claimed behavior" **[MEASURED: reading of `specs/v1/PROMPT.md`,
`PREREGISTRATION.md`]**. §5 is the template's largest section and its most common failure (49 primary findings),
and it is the one section a writer is most tempted to summarise.

Gattonia doesn't say which template version it was written from, so a reader can't tell which rules it was meant
to follow.

### 3. What the missing §5 let through (The Sal Volcano, delivery v2)

| Mutant | Result | Caught by |
|---|---|---|
| baseline | 9 passed | — |
| external `<script src>` in the Eruption | 1 failed | `test_eruption_zero_external_requests` ✓ |
| audit reports no reversals (toothless) | 1 failed | `test_ash_audit_is_substantive_and_not_toothless` ✓ |
| Sal S1 punishments 5 → 25, receipt untouched | 1 failed | the verdict test (wrong reason, see below) |
| **Sal S1 punishments 5 → 6, receipt untouched** | **9 passed** | **nothing** |
| **control: advocacy weights shrunk (Sal mostly real signal)** | **1 failed** | the verdict test |

**[MEASURED: `tools/salmutants-output.txt`]**

- **Facts can drift from their receipts without being caught.** "Receipts or it doesn't exist" is the project's
  second rule, but the receipt tests only check that receipt *files* exist and hash correctly. No test compares a
  fact in `data/jokers_facts.json` to the receipt it cites. A large drift is caught only because it happens to move
  the verdict; a small one passes.
- **The suite checks the verdict, not the instrument.** `test_ash_audit_is_substantive_and_not_toothless` asserts
  the audit's *conclusion*: advocacy over 50% of the total and over 80% of the margin, scenario `A5` among the
  reversals, p > 0.05. In an honest world where Sal's number is mostly signal, the right audit says "robust", and
  this suite fails the build. That is the §10 rule "ask for instruments, not results".
- **It also breaks the project's own preregistration.** `PREREGISTRATION.md` rule 7: "The builder of the
  Magma/Eruption does not author the final pass/fail thresholds of the Ash Audit." Those thresholds are in the
  builder's delivered test. The delivery's `AUDIT.md` (by the spec writer) re-ran "9 passed" and accepted, without
  noting the conflict.

None of this makes the delivery dishonest. The numbers reproduce, the receipts are real, and the audit's verdict
may well be right. The point is that the suite can't tell a correct audit from one tuned to agree.

### 4. The same failure in a project that did keep §5 (Gattonia)

Gattonia's suites name and kill mutants every shot (14/14 in shot 1, reproduced by Testsuo on a second machine).
Even so, `testT16` ("Shot 1 Password Compat") checks passwords by calling `PASSWORD.decode()` directly. The real
path is the PASSWORD screen, which does `pwInputBuf += key.toUpperCase()`, so every password with a lowercase
letter can't be entered at all (found while playing, confirmed with the game's own decoder; Gattonia
`audit/playtest-SPOILERS/KEHAI-PLAYTHROUGH-shot10.md` finding 10). T16 passed 50/50 while the user's path was
broken. That's §5.5 "test the path the user takes, not a runner shortcut", missed by a spec that had §5 in it.
**[MEASURED: reading of `delivery/shot10/gattonia.html` `testT16`]**

### 5. Independent cross-checks: present in one trial of three

Ed's Quinnteger audits recompute every graded value (2–3 × 2,304) with scripts that **import none of Neon's code**
(`xcheck*.py`), re-implement the per-source support rules, and judge each round against a frozen spec hash. That
per-source check is exactly the facts-to-receipts link The Sal Volcano is missing. Grok's audit re-ran the
builder's own suite and checked the key numbers for consistency across the build's outputs (Magma, Eruption, Ash
Audit, component sums), and it flagged a real arithmetic discrepancy in a source; it didn't recompute from the
receipts with code of its own. Testsuo's audits reproduce the builder's suite and mutants on a second machine and play the
build, which is strong, but still through the builder's tests. **[MEASURED: reading of `audit/ed-v1..v4`,
The-Sal-Volcano `AUDIT.md`, Gattonia `AUDIT.md`]**

## What it suggests for v3 (proposals, not findings)

**Status:** all five adopted in GPT v3 (commit 76fcfe8), together with a rewording of "delete what doesn't
apply" to "keep the heading and write `N/A — <reason>`".

1. **Mark §5 as not deletable.** "Delete what doesn't apply" let the most important section shrink to one line.
   Make §5.1 (named mutants) and §5.5 (user path) mandatory like the §1 verbatim lines, ideally as a pasted block.
2. **Verdict tests are forbidden; instrument tests are required.** Add to §10: a test may check that an audit
   *runs, computes and reports*, and may check its output against fixtures with known answers (including one where
   the right answer is the opposite verdict). It may not assert the conclusion on the real data.
3. **Receipts need a support check.** Where a spec asks for receipts, require a test that each fact is found in
   the receipt it cites, with a mutant that edits one fact by the smallest unit.
4. **The auditor is not only the spec writer, or the audit has a cross-check.** Two of three trials had the writer
   audit alone, and the one with an independent recompute caught the most. §11 already says "prefer a different
   builder"; the same logic applies to auditors.
5. **Specs name their template version** (as the Quinnteger and The Sal Volcano did), so a reader knows which
   rules apply.

## Limits

n = 3, uncontrolled. The projects differ in kind (statistics and case-file tool, advocacy instrument, game), size
and number of rounds; the Quinnteger had four rounds to improve and The Sal Volcano had one spec. The keyword scan
measures presence, not quality. I mutated one delivery (The Sal Volcano) and spot-read one test in Gattonia; the
Quinnteger's mutant record is Ed's (23/23 on his rerun), not mine. All three builds came from one builder, so
builder habits are held constant, not tested.
