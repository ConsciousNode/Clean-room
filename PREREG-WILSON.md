# Preregistration: Wilson (clean-room Winston), run 1 of the template

**Status:** FINAL, 2026-12-08 (approved by Kham). Binding from this commit, **before** the Wilson spec is written or sent. Any later change is a new, dated addendum
below the line; results get reported under both the original and the amended rule.

## 1. The question
Can Gemini Neon, given only a spec written from `TEMPLATE.md` **v0** (frozen and tagged `template-v0` before
the spec is written), one-shot **all of current Winston** in one delivery: the 3D farm and free flight, piloting
and autopilot, the pigeon link layer, Avian TCP, barcodes in rain, the Bergen fit, Pigeon Life, and the full test
harness? This is the hard version on purpose: a proof of concept for the template, so the bar is the whole
thing, not most of it. Identical output is not the bar; identical *capability* is.

## 2. Target
- **Winston, delivery 2** (round 2, accepted in `AUDIT-2.md`): `ConsciousNode/Winston`, commit `4d5de95`,
  `delivery-2/winston.html`, SHA-256 `64996a47ebf68cd851d6beb5989526cab94abe03ebab3ea2d5562f7407b41837`, 735,028 bytes,
  of which 603,445 bytes are the inlined Three.js r128 (MIT).
- **Baseline, measured 2026-12-08 by Kehai** (Node 22.23.5): suites 01–08 PASS on Winston; suite 09 needs
  Selenium, absent here, and was covered in AUDIT-2 by a Playwright run. Before grading, 09 is rerun on Winston
  in the same harness Wilson will get; any suite that fails on Winston itself is dropped from grading and
  reported as such.

## 3. What Neon receives, and what it doesn't
- Receives: the Wilson spec (written by Kehai from template v0); `three.min.js` r128 (the same MIT file, as an
  allowed lift); public background (RFC 1149, the Bergen Linux User Group's 2001 pigeon-ping report).
- Never receives: Winston's code, its tests, its REPORT, its SPOILERS file, or any excerpt. The spec says not
  to look up ConsciousNode/Winston or any studio repo; the independence check (§7) is the enforcement.
- Spec sources: Winston's public docs (`SPEC.md`, `SPEC-2.md`, README), its UI, and black-box traces recorded
  by Kehai. Each behavior line cites `doc:`, `observed:` or `trace:`.
- The test-facing interface (the ~25 functions Winston's tests call on `W`: `runSingle`, `runTcpTransfer`,
  `runBarcodeSweep`, `createRNG`, `CALIBRATED_PARAMS`, …) is specified as a contract: names, inputs, outputs,
  units. That's the plug shape, not the wiring.
- The Pigeon Life secret bindings go to Neon in a separate sealed section, as they did for Winston, so suite 07
  can grep for leaks.

## 4. Test triage (fixed now)
| Suite | What it checks | Status for Wilson |
|---|---|---|
| 01 Three.js & offline | inlined r128 byte-identical, zero external URLs, 1-byte mutant caught | **unchanged** |
| 02 headless sim, no Three | sim core runs in Node without THREE; no banned `Math.*`; coupling mutant | **unchanged** |
| 03 Bergen fit & identifiability | fitter reproducible, Bergen central-90% checks, leak mutant, 14-row identifiability table | **adapted:** any assertion against Winston's own parameter values or hash is removed; every property assertion stays |
| 04 barcodes & independent decoder | independent decoder agrees 24/24, no shared identifiers | **unchanged** (the barcode format is in the spec) |
| 05 TCP, rain, bulk, race, pilot | stock vs avian TCP, binary vs ternary in rain, 5k bulk with hash match, bit-identical pilot replay | **unchanged** for structure and self-consistency; outcome checks that depend on Winston's calibration are graded in §5 instead |
| 06 free-play isolation | 5 simulated minutes don't touch the instrument | **unchanged** |
| 07 spoiler grep, no mutant switches | no secret binding strings in the shipped file outside the sealed script | **unchanged** (Wilson gets its own sealed table in the same format) |
| 08 round-1 mutants | 12 mutants injected by editing Winston's source text | **not applicable** (it edits Winston's code). **Replacement:** Wilson must deliver its own in-memory mutants for the same 12 behaviors, listed in the spec, each caught where the unmutated build passes |
| 09 browser pixel determinism, fps | Node and browser hashes agree on the same seeds; fps measured | **unchanged** (run in the same harness as Winston's baseline rerun) |

Any adaptation not listed here is not allowed. If a suite can't run on Wilson because the contract was missed,
it's a FAIL for Wilson, and the miss is classified (§6).

## 5. Behavior comparison (same scenarios, both builds)
Run on Winston and Wilson with the same seed sets. Both builds are stochastic simulations, so outcomes are
compared as rates and distributions over seeds. Winston's own numbers were measured by Kehai on 2026-12-08 with
`tools/winston_baseline.js` (output: `mining/WINSTON-BASELINE.json`); Wilson is run by the same script on the
same seeds (TCP 5001–5050, dry, ternary; flights 7001–7200, dry, at the farm distance) and held to them:

| Winston baseline | value |
|---|---|
| farm distance | 251.2 m |
| Avian TCP, CARPET `main`, delivered with hash match | 50/50 |
| Avian TCP, ATLAS `farm_log` (~5k trytes), delivered | 50/50 |
| stock TCP failed | 47/50 |
| single flights arrived (all losses: hawk) | 100/200 |
| median flight time of arrivals | 17.25 s |

Every item is required:
1. **Delivery:** Avian TCP delivers CARPET `main` with a matching tryte hash on at least as many of 50 seeds as
   Winston does, and the ~5,000-tryte bulk file likewise.
2. **Stock vs avian:** same result on the same 50 seeds' worth of conditions (Winston: stock TCP fails, avian
   closes), with Wilson's stock-TCP failure rate within ±10 percentage points of Winston's.
3. **Bergen calibration:** Wilson's own fit passes every central-90% check against the Bergen data.
4. **Flight times:** Wilson's median single-flight time for the farm distance lies within ±10% of Winston's
   (17.25 s → 15.5–19.0 s; speed is a stated prior in the spec, not a fitted value), and its arrival rate is
   within ±10 percentage points of Winston's 50%.
5. **Rain:** ternary vs binary barcode decode rates keep the same ordering at all three rain levels.
6. **Replay:** piloted flight replays bit-identically from the recorded input (within Wilson itself).
7. **Real browser:** Wilson loads with zero console errors and is flyable: free flight, autopilot, Pigeon Life.

## 6. Scores
- **Complete** (the headline, pass/fail): **every** suite marked unchanged or adapted passes, all 12 replacement
  mutants are caught, **all seven** §5 items hold, and **every** numbered must in the spec is met by test.
  Anything less is "not complete". No partial credit in the headline.
- **Completeness %:** share of numbered musts met, by test. Reported alongside the headline so a near miss is
  visible, never instead of it.
- **Template score:** every miss is classified **builder bug / spec gap / original was wrong**. Spec gaps become
  template-v1 fixes; v1 is tested on a different kind of project (MAXWELL-SPICE), not on Winston again.
- **One shot** means one delivery from one prompt. A follow-up round, if Kham wants one, is graded separately
  and doesn't change run 1's result.

## 7. Independence check
Identifier overlap (Jaccard over identifiers longer than 3 characters, excluding the test contract and Three.js)
and structural overlap between Wilson and Winston, reported as numbers. Overlap from the contract is expected;
overlap beyond it gets investigated and reported.

## 8. Publishing
Results are published in this repo whatever they are, with the delivery committed as delivered before grading.

---
## Addendum 1 (2026-12-08, after delivery; does not replace anything above)
Found while grading; results are reported under both the original rules and this addendum (GRADE-WILSON-1.md):
- Suite 02 asserts Winston's own round-1 parameter hash; suite 04's "zero shared identifiers" is a within-build
  independence check; suite 09's flat-ground mutant edits Winston's renderer source. None of these can be met by any
  independent build. They were mis-triaged as "unchanged" (our error). Addendum: set those three assertions aside.
- `tools/winston_baseline.js` takes "farm distance" from each build's last TCP seed, so the builds flew different
  distances. Addendum: compare flights at Winston's 251.2 m.
The headline is the same under both: not complete.
