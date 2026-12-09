# Clean-room protocol: how the template gets tested

The product of this repo is `TEMPLATE.md`, a general-purpose spec template. A clean-room run tests it: Kehai (dirty
room, has seen the target) writes a spec from the template; Neon (clean room) one-shots the project from that spec
alone; the result is graded against the mature original. The question each run answers: **is a spec written from
this template good enough for a complete one-shot?** Identical output is not the bar.

## Rules for a run
- **Freeze the template first.** The spec for a run is written from a tagged template version (`template-v0`, ...).
  Lessons from the run go into the *next* version, and that version is tested on a *different* project, so the
  template isn't tuned to one target.
- **Generality needs more than one target.** Plan: Winston first (the clean-room build is called **Wilson**) (seeded sim, tests as files), then a project of a
  different kind (MAXWELL-SPICE: graded by external standards and quality metrics, not by matching).
- Spec sources: the target's public docs, its UI, and black-box observations the dirty room recorded (golden
  input→output traces, screenshots, hashes). Each behavior line cites its source (`doc:`, `observed:`, `trace:`).
  No code, no code excerpts.

## Grading (fill in before sending; commit first)
- Target, version, hash. The original's test suite, run against the clean build unchanged.
- Differential: the same scenarios into both builds; observable outcomes compared with a tolerance per
  observable (completion, hashes of delivered payloads, distributions, error rates), not bit-for-bit.
- Test triage, decided before sending: each original test runs unchanged / is adapted (reason written down) /
  is not applicable (e.g. checks the original's own calibration hash).
- **Completeness score**: share of the spec's numbered musts that the clean build meets, by test.
- **Template score**: every miss classified builder bug / spec gap / original was wrong; spec gaps become template
  fixes for the next version.
- Classification for every mismatch: `builder bug` / `spec gap` / `original was wrong`.
- Independence check: identifier and structure overlap between the clean build and the original, reported as a number.

