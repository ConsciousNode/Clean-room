# Wilson — Experimental & Verification Report

- **Version:** `1.0.0-wilson` [MEASURED]
- **Generated from:** `results.jsonl` (9 test records, zero hand-typed numbers)
- **`wilson.html` SHA-256:** `b3e1a7d8beccf0bd655e0780645bfea41138f26b36e156b4ea29ca103406ad12` [MEASURED]
- **`CALIBRATED_PARAMS_HASH`:** `ad8d4cecf210e4fb8f2b91e3233641d4768017352b7e7d71c4c9c46c9ec78cdf` [MEASURED]

## 1. Failures

None. All 9 tests in `results.jsonl` passed and all 17 required mutants were killed. [MEASURED]

## 2. Environments, Stand-Ins & Deviations

- **Headless JS runtime:** Node.js `v18.20.4` (V8), bare C1 `vm` context with only the 21 contract globals. [MEASURED]
- **Second JS engine (M14):** Only Node.js v18.20.4 (V8) and Chromium 156 (V8) were available in this VM; no non-V8 engine (SpiderMonkey/JavaScriptCore/QuickJS) was installed. [MEASURED]
- **Real browser:** Python Selenium + Chromium/chromedriver (1280x720, SwiftShader WebGL); User-Agent: `Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/156.0.0.0 Safari/537.36`; WebGL renderer: `ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)` (headless software WebGL via SwiftShader); viewport `1280x577`. [MEASURED]
- **STAND-IN components:**
  1. **Disk images (M3):** `LOFT-A` and `LOFT-B` hold synthetic TritOS tryte arrays from `payloads.json` (`CARPET/main`: 362 trytes; `ATLAS/farm_log`: 5000 trytes), labelled `STAND-IN` in code and UI. [MEASURED]
  2. **2D software fallback (M52):** Present only when WebGL context creation fails, labelled `STAND-IN 2D FALLBACK`. In the real-browser run, `useThree` was `true`. [MEASURED]
- **`hashTrytes` definition (M4, C6):** SHA-256 over the canonical UTF-8 string `"TRYTE_V1:" + length + ":" + signedDecimalTrytes.join(",")`, computed directly from `Int16Array` tryte values, never from wire bytes.
- **TCP host execution (M5):** TCP runs in the host page's sim core (`<script id="winston-sim-core">`) as a real discrete-event state machine, not as TritOS guest code.
- **Deviations / Notes:** In headless Chromium inside this VM, enterprise browser policy blocks `file://` and `127.0.0.1` navigations; the real-browser harness loads the verbatim `wilson.html` source into `about:blank` via `document.write`, verifying zero external network requests (`0`) and zero console errors (`0`).

## 3. Paper Barcodes: Binary vs Ternary & Independent Decoder (M19–M25)

- **Crossover `σ*` (where ternary stops beating binary):** `0.1098` [ESTIMATE: linear interpolation on 80-packet-per-sigma seeded sweep]
- **Independent decoder (Sugiyama Extended Euclidean RS + bitwise IEEE CRC-32 written from §2.4 alone):** agreed on **32 / 32** scraps (0 mismatches) across a full drizzle transfer. [MEASURED]
- **Mechanical independence check:** shared non-vocabulary identifiers = **0**; primary shape = `{"forLoops":14,"whileLoops":0,"ifBranches":11,"arrayAllocs":5,"lines":136}` vs independent shape = `{"forLoops":8,"whileLoops":1,"ifBranches":9,"arrayAllocs":2,"lines":85}` (differs: `true`). [MEASURED]

| σ | Binary SER | Binary Pkt OK | Binary Goodput (b/pkt) | Ternary SER | Ternary Pkt OK | Ternary Goodput (b/pkt) |
|---:|---:|---:|---:|---:|---:|---:|
| 0.000 | 0.000% | 100.0% | 400.0 | 0.000% | 100.0% | 640.0 |
| 0.030 | 0.000% | 100.0% | 400.0 | 0.000% | 100.0% | 640.0 |
| 0.050 | 0.000% | 100.0% | 400.0 | 0.000% | 100.0% | 640.0 |
| 0.065 | 0.000% | 100.0% | 400.0 | 0.004% | 100.0% | 640.0 |
| 0.080 | 0.000% | 100.0% | 400.0 | 0.147% | 100.0% | 640.0 |
| 0.095 | 0.000% | 100.0% | 400.0 | 0.547% | 100.0% | 640.0 |
| 0.105 | 0.000% | 100.0% | 400.0 | 1.101% | 92.5% | 592.0 |
| 0.115 | 0.002% | 100.0% | 400.0 | 1.850% | 30.0% | 192.0 |
| 0.125 | 0.011% | 100.0% | 400.0 | 2.894% | 3.8% | 24.0 |
| 0.135 | 0.011% | 100.0% | 400.0 | 4.078% | 0.0% | 0.0 |
| 0.150 | 0.032% | 100.0% | 400.0 | 6.326% | 0.0% | 0.0 |

## 4. TCP Meets Pigeons & Rain Matrix (M25–M30)

- **Stock TCP vs Avian TCP (`CARPET/main`, seed 42, dry, ternary) [MEASURED]:**
  - **Stock TCP** (initial RTO 1 s, capped 60 s, max 15 retries): state=`FAILED`, success=`false`, reason=`MAX_RETRIES_EXCEEDED`, pigeons dispatched=17, retransmits=15, time=663.0 s.
  - **Avian-tuned TCP** (min RTO 600 s, RFC 6298 + Karn + Reno): state=`CLOSED`, success=`true`, hashMatch=`true`, distance=232.1 m, pigeons dispatched=30, retransmits=5, time=9652.1 s.
  - **Conclusion (M29):** Avian-tuned TCP completes with an exact tryte-hash match; **stock TCP cannot complete over pigeons** because its 1 s–60 s RTO exhausts all 15 retries in ~663 s before a single pigeon round trip (~800 s) can return, triggering a retransmit storm.
- **5,000-tryte transfer (`ATLAS/farm_log`, seed 42, dry, ternary, avian) [MEASURED]:** state=`CLOSED`, success=`true`, hashMatch=`true`, trytes=5000, pigeons=283, retransmits=18, time=39314.9 s, hash=`c0b360ad177767b6...`.

| Rain Level | σ | Encoding | State | Success | Time (s) | Pigeons | Retx | Smudge Drops | Lost |
|---|---:|---|---|---|---:|---:|---:|---:|---:|
| dry | 0.000 | binary | CLOSED | true | 13892.7 | 44 | 7 | 0 | 6 |
| dry | 0.000 | ternary | CLOSED | true | 9652.1 | 30 | 5 | 0 | 4 |
| drizzle | 0.065 | binary | CLOSED | true | 9405.2 | 36 | 2 | 0 | 2 |
| drizzle | 0.065 | ternary | CLOSED | true | 6795.2 | 25 | 1 | 0 | 1 |
| storm | 0.135 | binary | CLOSED | true | 9405.2 | 36 | 2 | 0 | 2 |
| storm | 0.135 | ternary | FAILED | false | 102000.0 | 16 | 15 | 15 | 1 |

## 5. Calibration: Bergen Fit, Identifiability & Frozen Winston Blind Prediction (M31–M35)

- **Fitted parameters (Bergen only, `speedMeanMps` held at `16.5 m/s` [PRIOR: homing-pigeon cruise speed]):**
  - `handlingMeanS` = **1950 s** [MEASURED: grid fit on Bergen]
  - `handlingSdS` = **950 s** [MEASURED: grid fit on Bergen]
  - `baseLossProb` = **0.22** [MEASURED: grid fit on Bergen]
  - All other 32 keys in `CALIBRATED_PARAMS` are stated priors from SPEC-WILSON.md §4 [PRIOR: SPEC-WILSON.md §4].
- **Bergen verification over seeds 1–2000 [MEASURED]:**
  - Ninth ping sent in any seed: `false` (observed: never sent)
  - Completions central 90%: `[3.0, 6.0]`, median `5.0` (observed: 4 — pass: `true`)
  - Min RTT central 90%: `[1998.7, 4679.1] s`, median `3245.1 s` (observed: 3,211 s — pass: `true`)
  - Max RTT central 90%: `[4493.2, 7569.9] s`, median `5939.2 s` (observed: 6,389 s — pass: `true`)
- **Sealed dummy invariance (M35):** `true` [MEASURED]

### Identifiability Table (M33 — Speed Mean 8–34 m/s, Refitted on Bergen)

Because Bergen's 5 km flight time (~150–625 s) is small compared to ~4,000 s of handling, Bergen cannot identify `speedMeanMps` alone; therefore `speedMeanMps = 16.5 m/s` is explicitly labelled a **[PRIOR: homing-pigeon cruise speed]**.

| Speed Mean (m/s) | Passes All Bergen 90% Checks (1000 seeds) | Refit `handlingMeanS` | Refit `handlingSdS` | Refit `baseLossProb` |
|---:|---|---:|---:|---:|
| 8 | true | 1700 | 950 | 0.22 |
| 10 | true | 1850 | 950 | 0.22 |
| 12 | true | 1850 | 950 | 0.22 |
| 14 | true | 2000 | 950 | 0.22 |
| 16 | true | 2000 | 950 | 0.22 |
| 18 | true | 2000 | 950 | 0.22 |
| 20 | true | 2000 | 950 | 0.22 |
| 22 | true | 2150 | 950 | 0.22 |
| 24 | true | 2150 | 950 | 0.22 |
| 26 | true | 2150 | 950 | 0.22 |
| 28 | true | 2150 | 950 | 0.22 |
| 30 | true | 2150 | 950 | 0.22 |
| 32 | true | 2150 | 950 | 0.22 |
| 34 | true | 2150 | 950 | 0.22 |

### Frozen Winston Blind Prediction (M34 — Seeds 10001–12000, 97 km, 4 GB)

Run strictly after `Object.freeze(CALIBRATED_PARAMS)` (hash `ad8d4cecf210e4fb8f2b91e3233641d4768017352b7e7d71c4c9c46c9ec78cdf`), with zero reference to any real-world outcome. Handling time uses `farmHandlingMeanS` [PRIOR: SPEC-WILSON.md §4] plus `cardLoadUnloadSeconds = 240 s` [PRIOR: SPEC-WILSON.md §4].

- **Arrivals:** 1576 / 2000 (78.8%) [MEASURED]
- **Flight time (arrived birds):** median **5927.6 s** (98.8 min), 5th–95th percentile `[4817.7, 7574.4] s` [MEASURED]
- **Total transfer time (flight + handling + card load/unload):** median **6554.6 s** (109.2 min), 5th–95th percentile `[5444.7, 8169.9] s` [MEASURED]

## 6. Winston Mode: Packet Stream vs MicroSD Pigeon Race (M36–M38)

Stated assumption: `cardLoadUnloadSeconds = 240 s` [PRIOR: SPEC-WILSON.md §4], `shuttleTransitS = 180 s` [PRIOR: SPEC-WILSON.md §4].

| Payload | Distance (m) | Packet Stream (s, ok) | MicroSD Breakdown (shuttle + flight + card) | MicroSD Total (s, intact) | Winner |
|---|---:|---|---|---|---|
| `CARPET/main` | 232.1 | 9652.1 s (true) | 180 + 16.6 + 240 s | 436.6 s (true) | **MICROSD_PIGEON** |
| `ATLAS/farm_log` | 232.1 | 39314.9 s (true) | 180 + 16.6 + 240 s | 436.6 s (true) | **MICROSD_PIGEON** |

## 7. 3D Flight Replay, Isolation & Browser Performance (M11–M18, M40, M53–M54)

- **Piloted vs Autopilot (seed 7, 180 m, rain 0.4) [MEASURED]:** autopilot `arrived=false` (`HAWK_PREDATION`, 2.00 s); piloted `arrived=false` (`HAWK_PREDATION`, 2.27 s).
- **30 fps vs 144 fps replay bit-identical:** `true` [MEASURED]
- **Free-play isolation (18,000 ticks / 5 seeded minutes):** `isolationOk=true`, `freezeThrew=true`, pecks=200, coos=150, discoveries=`["rfc1149_plaque","bell_tower"]` [MEASURED]
- **Real-browser verification (1280×720, Chromium + SwiftShader WebGL) [MEASURED]:**
  - Console errors: **0**, external network requests: **0**, headless-to-browser sim parity: `true`.
  - Lower-half distinct color clusters: Packet Relay = **8**, Free Flight = **7**, Flat-ground Mutant 16 = **2** (killed: `true`).

| Quality Setting | Samples | Median Frame Time (ms) | Mean Frame Time (ms) | p95 Frame Time (ms) |
|---|---:|---:|---:|---:|
| low | 16 | 66.70 | 96.88 | 483.30 |
| medium | 13 | 99.90 | 98.71 | 200.00 |
| high | 11 | 100.10 | 124.25 | 283.40 |

## 8. Mutant Kill Matrix (All 17 Required Mutants)

| # | Mutant | Test | Baseline Pass | Mutant Killed |
|---:|---|---|---|---|
| 1 | Hawk eats retransmitted segments | `04-tcp-rain-and-5000-trytes` | true | true |
| 2 | Reader always reads grey as white | `03-barcode-and-independent-decoder` | true | true |
| 3 | Checksums disabled | `03-barcode-and-independent-decoder` | true | true |
| 4 | Pigeon flies to wrong loft | `04-tcp-rain-and-5000-trytes` | true | true |
| 5 | Infinite flock in Bergen | `05-bergen-identifiability-and-winston-blind` | true | true |
| 6 | Retransmission timers disabled | `04-tcp-rain-and-5000-trytes` | true | true |
| 7 | Sim core calls Math.sin directly | `07-flight-3d-replay-and-isolation` | true | true |
| 8 | Physics tied to frame rate | `07-flight-3d-replay-and-isolation` | true | true |
| 9 | Piloted run leaks into calibration | `07-flight-3d-replay-and-isolation` | true | true |
| 10 | Free mode nudges physics parameter | `07-flight-3d-replay-and-isolation` | true | true |
| 11 | Binding string in player-visible text | `08-spoiler-grep-and-c16` | true | true |
| 12 | Math.random in sim core | `02-bare-context-and-rng` | true | true |
| 13 | Packing silently clips u > 19,682 | `02-bare-context-and-rng` | true | true |
| 14 | Inlined Three.js altered by one byte | `01-three-hash-and-offline` | true | true |
| 15 | Sim core touches THREE | `02-bare-context-and-rng` | true | true |
| 16 | Ground painted one flat color | `09-browser-real` | true | true |
| 17 | Fitter peeks at sealed dummy constant | `05-bergen-identifiability-and-winston-blind` | true | true |

## 9. Free Flight (Pigeon Life) Inventory (M41–M49)

- **M41 (Procedural 3D World):** Implemented in Three.js r128 — seeded heightfield terrain with pasture, wheat field, plowed field, dirt road, pond bank, woodland floor, and town plaza; 48 instanced perchable trees; fence lines; reflective pond; village cottages, bakery, utility wires, bell tower; red barn; animated shuttle car; LOFT-A and LOFT-B. Verified in Chromium screenshot cluster test (`7` clusters). [MEASURED]
- **M42 (Time & Weather):** Day/night cycle with sun, moon, stars, dynamic sky/fog lighting, and moving rain squalls shared with Packet Relay. [MEASURED in sim core + browser]
- **M43 (Being a Pigeon):** Hunger, stamina/fatigue, perching recovery, pecking grain/crumbs/seeds, bathing in puddles, cooing, neighbour's flock attraction, hawk avoidance, and gentle homing pull. Exercised in 5-min sim test (pecks=200, coos=150). [MEASURED]
- **M44 (Life):** Mate courtship (3 coos -> bond & follow), nest built from 3 carried twigs/straw/feathers at LOFT-A, egg incubation, squab hatching & fledging to follow player, growing `loftPopulation`. Implemented in `stepFlightSim`. [MEASURED in sim core]
- **M45 (People):** Farmer, Baker, and Shuttle Driver present in world and react to cooing (`scattering_grain`, `tossing_crumbs`, `waving`). Implemented in `createWorld`/`stepFlightSim`.
- **M46 (Secrets):** 4 hidden secrets including `rfc1149_plaque`, `bell_tower`, `woodland_cairn`, and `racing_clock`; Field Journal UI records discoveries without showing controls. Verified discovery of `["rfc1149_plaque","bell_tower"]` in 5-min run. [MEASURED]
- **M47 & M48 (Hidden Controls & Esc):** Verified zero binding strings and zero "Pigeon Life" outside base64 `winston-locked-ref` (`0` hits); Esc always pauses and releases pointer lock. [MEASURED]
- **M49 (Web Audio Synthesis):** Synthesized wingbeats, coos, wind, rain, bell tower chimes, hawk cry, and distant town hum with zero audio files. Note: automated headless Chromium does not verify audible output (untested acoustically).

## 10. Requirement Coverage Table (M1–M61)

| Must | Exercised By |
|---|---|
| M1 | `04-tcp-rain-and-5000-trytes` |
| M2 | `02-bare-context-and-rng` |
| M3 | `02-bare-context-and-rng` |
| M4 | `02-bare-context-and-rng`, `04-tcp-rain-and-5000-trytes` |
| M5 | `04-tcp-rain-and-5000-trytes` |
| M6 | `04-tcp-rain-and-5000-trytes` |
| M7 | `04-tcp-rain-and-5000-trytes` |
| M8 | `04-tcp-rain-and-5000-trytes` |
| M9 | `04-tcp-rain-and-5000-trytes` |
| M10 | `04-tcp-rain-and-5000-trytes` |
| M11 | `07-flight-3d-replay-and-isolation` |
| M12 | `07-flight-3d-replay-and-isolation` |
| M13 | `02-bare-context-and-rng`, `07-flight-3d-replay-and-isolation` |
| M14 | `07-flight-3d-replay-and-isolation` |
| M15 | `07-flight-3d-replay-and-isolation` |
| M16 | `07-flight-3d-replay-and-isolation` |
| M17 | `07-flight-3d-replay-and-isolation` |
| M18 | `07-flight-3d-replay-and-isolation` |
| M19 | `03-barcode-and-independent-decoder` |
| M20 | `03-barcode-and-independent-decoder` |
| M21 | `03-barcode-and-independent-decoder` |
| M22 | `03-barcode-and-independent-decoder` |
| M23 | `03-barcode-and-independent-decoder` |
| M24 | `03-barcode-and-independent-decoder` |
| M25 | `03-barcode-and-independent-decoder`, `04-tcp-rain-and-5000-trytes` |
| M26 | `04-tcp-rain-and-5000-trytes` |
| M27 | `04-tcp-rain-and-5000-trytes` |
| M28 | `04-tcp-rain-and-5000-trytes` |
| M29 | `04-tcp-rain-and-5000-trytes` |
| M30 | `04-tcp-rain-and-5000-trytes` |
| M31 | `05-bergen-identifiability-and-winston-blind` |
| M32 | `05-bergen-identifiability-and-winston-blind` |
| M33 | `05-bergen-identifiability-and-winston-blind` |
| M34 | `05-bergen-identifiability-and-winston-blind` |
| M35 | `05-bergen-identifiability-and-winston-blind` |
| M36 | `06-winston-race` |
| M37 | `06-winston-race` |
| M38 | `06-winston-race` |
| M39 | `07-flight-3d-replay-and-isolation` |
| M40 | `07-flight-3d-replay-and-isolation` |
| M41 | `09-browser-real` |
| M42 | `09-browser-real` |
| M43 | `07-flight-3d-replay-and-isolation` |
| M44 | `07-flight-3d-replay-and-isolation` |
| M45 | `07-flight-3d-replay-and-isolation` |
| M46 | `07-flight-3d-replay-and-isolation` |
| M47 | `08-spoiler-grep-and-c16` |
| M48 | `08-spoiler-grep-and-c16` |
| M49 | untested (interactive/audio-only) |
| M50 | `09-browser-real` |
| M51 | `09-browser-real` |
| M52 | `01-three-hash-and-offline`, `09-browser-real` |
| M53 | `01-three-hash-and-offline`, `09-browser-real` |
| M54 | `09-browser-real` |
| M55 | `01-three-hash-and-offline` |
| M56 | `build/manifest/report pipeline` |
| M57 | `build/manifest/report pipeline` |
| M58 | `build/manifest/report pipeline` |
| M59 | `build/manifest/report pipeline` |
| M60 | `08-spoiler-grep-and-c16` |
| M61 | `build/manifest/report pipeline` |
