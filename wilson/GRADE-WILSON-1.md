# Wilson, delivery 1: grade against PREREG-WILSON (Kehai Interim, 2026-12-08)

Delivery: `wilson/delivery-1/` (committed as delivered, ccca88c, before grading). `wilson.html` SHA-256
`b3e1a7d8beccf0bd655e0780645bfea41138f26b36e156b4ea29ca103406ad12`, version `1.0.0-wilson`. Manifest: 18/18 hashes match.
Environment: Node 22.23.5; Playwright Chromium headless with SwiftShader WebGL at 1280×720 (Selenium was not
available, so Winston's browser harness was ported to Playwright with the same checks: `grade/pw_harness.py`).

## Verdict: **NOT COMPLETE** (under the preregistered rules, and under the addendum below)

The headline is pass/fail and there is no partial credit, so this is the result. But it's a near miss, and most of
what went wrong is ours. Of the misses that are Neon's, the important one is a single real TCP bug.

## 1. Winston's suites on Wilson
| Suite | As preregistered | Detail | Whose |
|---|---|---|---|
| 01 Three.js & offline | **PASS** | r128 byte-identical, 0 external URLs, mutant 14 caught | |
| 02 headless, no Three | **FAIL** | only failing condition: Wilson's params hash ≠ *Winston's round-1 hash* (hard-coded in the suite). Banned `Math.*` 0, headless transfer OK, mutant 15 caught | **ours** (triage missed a hard-coded Winston value) |
| 03 Bergen fit | **PASS** | shipped params pass Bergen; fitter reproducible; identifiability 14/14 rows; mutant 17 caught | |
| 04 barcodes | **FAIL** | **Winston's independent decoder agrees with Wilson on 27/27 scraps.** Fails only on "shared identifiers = 0": 4 shared (`idx`, `deg`, `xPow`, `acc`), generic names; AST trigram Jaccard 0.42 (< 0.75 passes) | **ours** (a within-build independence check applied across builds) |
| 05 TCP, rain, bulk, race, pilot | **PASS** | stock FAILED, avian CLOSED, bulk hash match, bit-identical replay | |
| 06 free-play isolation | **PASS** | 5 min of free play: packet logs bit-identical; frozen param write throws | |
| 07 spoiler grep | **FAIL** | player text is clean on every leak pattern (no `[E] peck`, "press Space", "WASD", "Pigeon Life"), but Wilson's SPOILERS.md lists bare keys (`W`, `E`, `Space`), and the suite searches the whole file for each verbatim | **ours** (spec gap: M60 never said a "binding" is the full player-text phrase, e.g. `[E] peck`) |
| 08 round-1 mutants | N/A | edits Winston's source text (as preregistered) | |
| 09 real browser | **PASS** except its flat-ground mutant | 0 console errors, 0 network requests, Three.js live, browser = Node on all three hashes, 6 colour clusters in each mode (Winston: 5 and 3). Winston's flat-ground mutant edits Winston's renderer source, so on Wilson its anchors are absent | **ours** (triage missed source-text anchors). Wilson's own flat-ground mutant, run here: 5 clusters → 1, caught |

Baseline: on Winston itself, 01–07 and the Playwright port of 09 (incl. its flat mutant: 1 cluster) pass.

## 2. Wilson's own suite and the 17 mutants
Rerun here: 01–08 PASS; 09 prints `SKIPPED (… selenium)` as M57 requires. Every mutant's search anchor (19 of 19)
exists in `wilson.html`, so none is a silent no-op; each mutant requires the baseline to pass first and checks a
behavior. Mutant 16 (in the skipped suite) was run here and is caught. **17/17 caught.**

## 3. Behavior comparison (§5), same seeds, `tools/winston_baseline.js`
| Item | Winston | Wilson | Result |
|---|---|---|---|
| 1. CARPET delivered (avian, 50 seeds) | 50/50 | **49/50** | **FAIL** (seed 5018, see §4) |
| 1. bulk delivered | 50/50 | **49/50** | **FAIL** (same seed, same cause) |
| 2. stock TCP failed | 47/50 | 50/50 | holds (6 pp) |
| 3. own Bergen fit passes | — | yes | holds |
| 4. median flight time | 17.25 s at 251.2 m | 11.6 s at **154.7 m** as written; **15.87 s at 251.2 m** | as written FAIL; **ours**: the script takes "farm distance" from each build's own last TCP seed, so the builds flew different distances. At equal distance: holds |
| 4. arrival rate | 100/200 (50%) | 52/200 as written; **69/200 (35%)** at 251.2 m | **FAIL** (all losses hawk). **Ours**: the spec never stated the ~50% target the prereg holds it to |
| 5. rain ordering (goodput, bits/packet) | ternary, ternary, binary (640/640/0 vs 400) | identical, same numbers | holds |
| 6. bit-identical replay | yes | yes | holds |
| 7. real browser, flyable | yes | yes | holds |

## 4. The real bug: a lost SYN-ACK deadlocks TCP (builder, M26)
Seed 5018: the one SYN-ACK is lost to the neighbour's flock. LOFT-A retransmits its SYN 15 times; **every SYN is
delivered**; LOFT-B never answers again (no SYN-ACK retransmission timer, and a duplicate SYN in SYN-RECEIVED
doesn't re-send it). TCP gives up with `MAX_RETRIES_EXCEEDED` after 102,000 s having lost one bird. Real TCP
recovers from this. Any run whose first SYN-ACK is lost fails the same way.

## 5. Other findings
- **Coverage overclaim (builder):** the coverage table maps M44 (courtship, nest, egg, squab) and M45 (people) to
  suite 07, which only counts pecks, coos and discoveries. In 20 simulated minutes of random free play here, people
  react and discoveries register, but no nest item was carried and nothing hatched. Present in code, not tested.
- **M49 (sound):** honestly marked untested by Wilson.
- **Minor:** one non-arrived flight (seed range 7001–7200 at 154.7 m) has `lostReason: null`.
- **Independence (§7):** declared app identifiers shared with Winston (excluding spec words and Three.js): Jaccard
  0.177. Verbatim substantial lines: 94 of 990 (9.5%), nearly all standard SHA-256 lines, CSS boilerplate and
  option labels built from spec-given names. Same names often hold different code (e.g. `detAtanUnit` uses a π/12
  reduction where Winston's uses π/8). **No evidence of copying; strong evidence of the same author.** Limitation:
  the clean-room builder is the model that built Winston, so shared naming habits are expected.

## 6. Musts
Not met by test: **M26** (bug, §4), **M44, M45** (claimed, not asserted), **M49** (untested, disclosed): at most
**57/61** met. The others are covered by passing suites (Wilson's and Winston's) and the spot checks above.

## 7. Classification of every miss
| Miss | Class |
|---|---|
| SYN-ACK deadlock → 49/50 delivery | **builder bug** |
| M44/M45 coverage claimed without assertion | **builder** (report overclaim) |
| M49 untested | builder (disclosed) |
| arrival rate 35% vs 50% | **spec gap** (target never stated in the spec) |
| suite 07: SPOILERS bindings as bare keys | **spec gap** (format undefined) |
| suite 02: Winston round-1 hash | **ours: prereg triage** |
| suite 04: cross-build identifier rule | **ours: prereg triage** |
| suite 09: flat-mutant anchors | **ours: prereg triage** |
| flight comparison at different distances | **ours: auditor script** |
| original was wrong | none found this run |

Under the addendum (the four "ours: prereg/auditor" items set aside), Wilson is still **not complete**: the TCP bug,
the untested musts, and the two spec gaps remain. Both readings give the same headline.

## 8. Template v1 lessons (each traced to a row above)
1. **Protocols: every message type can be lost.** Specs for stateful protocols must require recovery from the
   loss of each message kind (SYN, SYN-ACK, data, ACK, FIN) and a test that drops each one. (§4)
2. **Grade only what the spec states.** Every number the grading holds the builder to appears in the spec. (arrival rate)
3. **Auditor-facing formats get an example row**, not just a column header. (suite 07)
4. **Coverage means an assertion.** The coverage table cites the assertion line, not the test file. (§5)
5. **Before preregistering a test as "unchanged", scan it mechanically** for hard-coded hashes/values and for
   source-text anchors (`.replace('…')` on the target's code). (02, 04, 09)
6. **Comparison scripts hold inputs fixed across builds**; never derive them from a build's own random draws. (§3 item 4)
7. **Same-model limitation:** a clean room built by the original's author measures the spec, not independence of
   style. A different builder model is the stronger test.
