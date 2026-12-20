# Clean-room: the General Purpose Template (GPT) for build specs

**[`TEMPLATE.md`](TEMPLATE.md)** is a template for writing a spec that an outside builder (another AI model, a
contractor, a future you) can build from in one shot, honestly: no faked results, no rigged tests, nothing quietly
left out. MIT licensed. Copy it, fill the slots, keep the rules.

It isn't advice from on high. Every rule cites the real failure that taught it, so you can check why it exists and
decide for yourself whether it applies to you.

## How it was made
1. **Mined** from 36 projects built by outside models for ConsciousNode SoftWorks: 344 specs, rounds, audits and
   reports ([`mining/INVENTORY.md`](mining/INVENTORY.md)).
2. **Every audit finding extracted** by script into [`mining/LESSONS.csv`](mining/LESSONS.csv) (328 findings), then
   **labelled by hand** ([`mining/LESSONS-2b.csv`](mining/LESSONS-2b.csv)) and **checked by a blind second reader**:
   Cohen's κ = 0.73 ([`mining/2b/AGREEMENT-testsuo.txt`](mining/2b/AGREEMENT-testsuo.txt)). Plus 78 lessons from work
   kept outside the repos ([`mining/OUTSIDE-LESSONS.csv`](mining/OUTSIDE-LESSONS.csv)).
3. **Weighted by what actually went wrong.** The most common failure wasn't a bug: it was a test that couldn't fail.
4. **Tested.** v0 was frozen, then used to spec a rebuild of a finished project ("Winston") without the builder ever
   seeing its code. The rebuild ("Wilson") was graded against a preregistered bar
   ([`PREREG-WILSON.md`](PREREG-WILSON.md)): **not complete**. Every miss was classified as builder bug, spec gap,
   or our own error ([`wilson/GRADE-WILSON-1.md`](wilson/GRADE-WILSON-1.md)); several were ours, and we say so.
   v1 carries those lessons. v1 was then tested on a different kind of project with a different builder: a
   clean-room rebuild of a single-file electronics suite ("Faraday"), judged by external references, including the
   original's own design-rule checker as an independent arbiter ([`PREREG-FARADAY.md`](PREREG-FARADAY.md)). Also
   **not complete** ([`faraday/GRADE-FARADAY-1.md`](faraday/GRADE-FARADAY-1.md)): the arbiter caught a parser bug
   that the build's own checker shared and passed. v2 carries those lessons.
5. **And it worked.** v2 was tested on a third kind of project with every source of help removed: a clean-room
   rebuild of a single-file HTML/CSS rendering engine ("Umbra"), with the spec written **black-box** by someone who
   never saw the original's code, built by a model that didn't build the original, and judged by **Chromium itself**
   on public and held-out test pages ([`PREREG-UMBRA.md`](PREREG-UMBRA.md)). **Complete**, and better than the
   original on every judge ([`umbra/GRADE-UMBRA-1.md`](umbra/GRADE-UMBRA-1.md)).
6. **Then it went out into the wild.** v2 was quietly used by three different spec writers (Claude, Grok, Meta
   Muse) on three studio projects. The honesty rules travelled intact; the tests section didn't
   ([`field-trials/FIELD-TRIALS-1.md`](field-trials/FIELD-TRIALS-1.md)). v3 makes the diagnostic sections
   undeletable and adds what those trials taught.

## Status
| Version | State |
|---|---|
| v0 | frozen at 4c84063; tested by Wilson (not complete) |
| v1 | frozen at 04bd04d; tested by Faraday (not complete) |
| v2 | frozen at 6c05623; tested by Umbra (**complete**); field-trialled ×3 |
| v3 | frozen at 76fcfe8; untested; current |

See [`TEMPLATE-VERSIONS.md`](TEMPLATE-VERSIONS.md) and [`CLEAN-ROOM-PROTOCOL.md`](CLEAN-ROOM-PROTOCOL.md).

ConsciousNode SoftWorks · built to be shared.
