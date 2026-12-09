# Wilson: packets by pigeon, in 3D, and secretly a pigeon's life

**Spec written from the studio template v0** (Clean-room, `TEMPLATE.md` frozen at 4c84063) by Kehai Interim, for
Kham, ConsciousNode SoftWorks. Builder: Gemini Neon, one shot.

**Studio rules:** one HTML file, zero dependencies, no network, works offline, MIT licence. Inline everything you
lift, and label every inline with its source.

**Two lines that apply to every part of this spec, verbatim:**
- "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
  emulator or VM accessors, I/O, consoles, test harnesses, or the auditor's scripts to make a check pass."
- "Don't describe anything as working unless a test exercises it."

"I can't" is an allowed answer for any part. A stand-in is allowed anywhere, as long as it is labelled `STAND-IN` in
the code, in the UI where a player would see it, and in REPORT.md.

**Scope: this is the whole thing, in one delivery.** The measured experiment, the 3D world, piloting, the race, the
calibration and the hidden life sim. Nothing is optional. Build it all; where something can't be done, say so.

**Don't look anything up about this project.** Work only from this spec and its attachments. Don't search for, open
or borrow from any ConsciousNode repository or page, or from any existing "pigeon TCP" or RFC 1149 simulator. If
you recognise this project, say so in REPORT.md and still build from the spec alone. An overlap check runs on the
delivery.

**How to read it.** Every requirement is a numbered **must** (`M1`, `M2`, …). Tests and REPORT.md refer to musts by
number. Section 3 is a **contract**: names, inputs, outputs and units that the studio's test suite calls. Match it
exactly. Everything not fixed by a must or by the contract is yours to design.

## Attached
- `three.min.js`: Three.js **r128**, the official MIT build, 603,445 bytes, SHA-256
  `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2`, plus its `LICENSE`.
- `payloads.json`: the two files to send, as tryte arrays: `CARPET/main` (362 trytes) and `ATLAS/farm_log`
  (5,000 trytes). They are synthetic stand-ins for TritOS files (see M3).

---

## 1. What it is

Two balanced-ternary desktop computers, **LOFT-A** and **LOFT-B**, stand at either end of a 15-acre farm. One file
goes from A to B over a sincere TCP stack, but the only link layer is **homing pigeons carrying paper barcodes**.
Every stage is an honest instrument: the absurdity lives in the link layer, and everything else is real.

What the experiment measures:
- **Ternary vs binary barcodes:** black, grey and white dots on rain-smudged paper vs black and white. Where does
  grey stop paying for itself? (The multi-level-cell flash tradeoff, measured on pigeons.)
- **TCP meets pigeons:** stock TCP timers against round trips near an hour, then an avian-tuned TCP.
- **Calibrated to history:** the flight model is fitted to the Bergen Linux User Group's real RFC 1149 run
  (28 April 2001) and then used, frozen, to predict the 2009 flight of Winston, a South African pigeon who raced an
  ADSL line.
- **Winston mode:** one bird carries the whole disk image on a microSD card and races the packet stream.

What you can do: fly the pigeons yourself in a 3D world, and your flights are measured. And the free-flight mode is
secretly something else (§2.8).

Background you may rely on: RFC 1149 (1990, IP over Avian Carriers); the Bergen run's published numbers given in
§2.6. Nothing else about real pigeon races.

---

## 2. Behaviour

### 2.1 The machines and the file
- **M1.** Two machines, LOFT-A (sender) and LOFT-B (receiver), each with a disk image. A transfer copies one named
  file from A's image to B's.
- **M2.** Payload serialization, fixed: each tryte t (−9,841…+9,841) becomes u = t + 9,841 (0…19,682), sent as two
  bytes, little-endian: `[u mod 256, ⌊u / 256⌋]`. Unpacking rejects any u > 19,682 with an error (contract §3.3).
- **M3.** The payloads are exactly the tryte arrays in `payloads.json`. They are synthetic, so the disk images are
  stand-ins: label them `STAND-IN` in code and REPORT.md.
- **M4.** **Delivery means the hash of the unpacked trytes at LOFT-B equals the hash of the sent trytes.** Nothing
  else counts as success. The hash is taken over trytes, never over bytes (contract `hashTrytes`).
- **M5.** TCP runs in the host page as a real state machine (§2.5), not as guest code. The report must not imply
  otherwise.

### 2.2 The pigeons (link layer)
- **M6.** Homing pigeons only fly home. A packet from A to B rides a bird **homed at B** that was carried to A by car,
  and the reverse for B to A. Each loft has a **finite flock**; a **car shuttle** repositions birds on a schedule
  (every `shuttleIntervalS`, taking `shuttleTransitS`); the pigeon budget can run out.
- **M7.** A bird that lands at the wrong loft is **rejected** by the link layer and counted (`homingRejects`), never
  delivered.
- **M8.** Per-flight model, with every random draw from the seeded generator: flight time is distance ÷ speed with
  speed drawn per bird, plus a handling delay; loss combines lost birds, hawk predation, the neighbour's-flock
  distraction, and a rain multiplier; reordering comes out of per-bird speed; rain along the bird's actual path sets
  the smudge σ for its barcode.
- **M9.** Distances: the loft-to-loft distance is seeded uniformly in **100–300 m** and reported per run. The farm is
  15 acres (about 246 m on a side).
- **M10.** No packet arrives faster than its bird's flight plus handling time.

### 2.3 The flight sim (3D, pilotable, deterministic)
- **M11.** One world, one model. Autopilot birds and the bird a person pilots run the same sim. A piloted flight is
  a seeded run whose control input comes from a person.
- **M12.** Fixed physics timestep (`fixedDt` = 1/60 s), independent of frame rate. The renderer only reads sim state;
  it never writes it. Pilot input is sampled and recorded **per physics tick**.
- **M13.** Deterministic maths in the sim core: + − × ÷ and √ are fine; `Math.sin`, `Math.cos`, `Math.atan2`,
  `Math.exp`, `Math.log` and `Math.random` are **not used in the sim core at all**. The core has its own
  deterministic sin, cos, atan2, exp and ln (contract `det*`), and every random draw comes from the seeded generator.
  The renderer may use `Math.*` freely.
- **M14.** Replaying a recorded piloted flight's inputs gives a bit-identical result and transfer log, at 30 fps and
  at 144 fps, and in a second JavaScript engine when one is available (say which you used, or that none was).
- **M15.** Piloting gets its own honest metric: hand-flown delivery time and loss are recorded next to the autopilot
  baseline on the same seed and packet. Flying into the hawk loses the packet, and TCP retransmits with the reason
  logged.
- **M16.** Weather is shared world state: rain squalls exist in the world, and a packet's σ comes from the rain its
  bird flew through.
- **M17.** The 3D parameters are stated priors (§4). The hawk hunts birds within `hawkAggroRadius`, catches within
  `hawkCatchRadius`, and flies at `hawkSpeed3D`; wind is (`windX`, `windZ`).
- **M18.** Calibration uses autopilot runs only. Piloted runs never feed the parameters.

### 2.4 Paper packets: binary vs ternary barcodes
The scrap format is fixed exactly, because an independent decoder written from this section must agree with yours
on every packet.

- **M19. Scrap:** 32 × 22 = **704 dots**. One Reed–Solomon code over GF(2⁸) serves both encodings, at rate 0.75:
  | | coded bytes | data bytes | parity bytes | MSS (body bytes) |
  |---|---:|---:|---:|---:|
  | binary | 88 | 66 | 22 | 50 |
  | ternary | 128 | 96 | 32 | 80 |
- **M20. Data block** (66 or 96 bytes) = a **16-byte header**, then the segment body (≤ MSS bytes), then zero
  padding. Header layout, all little-endian: bytes 0–3 sequence number (uint32); 4–7 acknowledgement number
  (uint32); 8 flags (SYN = 1, ACK = 2, FIN = 4, RST = 8); 9 receive window in segments; **10–11 body length
  (uint16)**; **12–15 CRC-32** of header bytes 0–11 followed by the body bytes (padding excluded). CRC-32 is the
  standard IEEE one: reflected polynomial 0xEDB88320, initial value 0xFFFFFFFF, final XOR 0xFFFFFFFF.
- **M21. Reed–Solomon:** field GF(2⁸) with primitive polynomial x⁸+x⁴+x³+x²+1 (0x11D) and α = 2; generator
  polynomial g(x) = ∏ (x − αⁱ) for i = 0 … parity−1; systematic: the codeword is the data block followed by the
  parity bytes, and codeword byte 0 is the highest-degree coefficient. A decoder corrects up to parity/2 byte errors.
- **M22. Dots.** True intensity levels: binary 0 → 0.0, 1 → 1.0; ternary digits 0, 1, 2 → 0.0, 0.5, 1.0.
  - Binary: coded byte i fills dots 8i … 8i+7, most significant bit first.
  - Ternary: coded bytes are taken in pairs (2j, 2j+1) as v = b[2j] + 256·b[2j+1], written as **11 base-3 digits,
    least significant first**, in dots 11j … 11j+10, for j = 0 … 63.
- **M23. Reader:** each measured intensity = true level + Gaussian noise of standard deviation σ (drawn from the
  seeded generator). Fixed thresholds: binary reads ≥ 0.5 as 1; ternary reads < 0.25 as 0, < 0.75 as 1, otherwise 2.
  A ternary 11-digit group whose value exceeds 65,535 decodes to the two bytes 0xFF, 0xFF. The reader never sees the
  true levels.
- **M24. Verdicts,** in this order: Reed–Solomon failure → `RS_FAIL`; body length > MSS → `BAD_LEN`; CRC mismatch →
  `CRC_FAIL`; otherwise `OK`. A packet that isn't `OK` is dropped and TCP retransmits it. Nothing is ever "fixed"
  by peeking at the original.
- **M25. Required measurements:** symbol error rate and net goodput (correct bits delivered per packet after error
  correction) against σ, for both encodings; the crossover σ\* where ternary stops beating binary; and the whole
  transfer at three rain levels: **dry σ = 0, drizzle σ = 0.065, storm σ = 0.135**, each with both encodings
  (completion time, pigeons spent, retransmits, smudge drops).

### 2.5 TCP meets pigeons
- **M26.** A real TCP state machine in the host page: the three-way handshake and teardown, a sliding window, RFC 6298
  retransmission timers with Karn's algorithm, and Reno congestion control.
- **M27. Stock TCP:** initial RTO 1 s, doubling on each timeout, capped at 60 s, giving up after **15 retransmissions
  of the same segment**. Report the retransmit storm, the pigeons it consumes, and whether the flock runs dry.
- **M28. Avian-tuned TCP:** minimum RTO raised to suit pigeon round trips. Same measurements.
- **M29.** The report states plainly which one finishes and why. "Stock TCP can't complete over pigeons" is an allowed,
  honest result.
- **M30.** If retransmission is impossible (timers off), the transfer stalls at the first lost bird and is reported as
  stalled with a reason, never as success.

### 2.6 Calibration: fit Bergen, then predict Winston blind
- **M31. Bergen, 28 April 2001** (fixed inputs, not fitted): 9 pings at a **450 s** interval; **only six return
  pigeons** available; about **5 km**; one bird per packet. Observed: **4 replies**, RTTs **3,211–6,389 s**; the ninth
  ping was never sent, because no pigeon was left for it.
- **M32. The fit:** `handlingMeanS`, `handlingSdS` and `baseLossProb` are fitted, on Bergen only, with
  `speedMeanMps` held at the prior **16.5 m/s** (homing-pigeon cruise speed; label it a prior), over a stated grid or
  optimizer at a fixed seed set. The shipped `CALIBRATED_PARAMS` are the fitted set, and they must themselves pass
  every Bergen check over seeds 1–2000. The fitter may also free `speedMeanMps` for the identifiability table (M33),
  over a stated grid or optimizer at a fixed seed set. Success: over ≥ 1,000 seeds, Bergen's observed completions,
  minimum RTT and maximum RTT each sit inside the central 90% of the sim's distribution (the distribution, not the
  mean). The flock size is an input, so the fit can't buy "4 of 9" by changing it. The search domain must include
  speed means 12–26 m/s, handling means 1,700–2,450 s, handling sd 550–950 s and loss 0.16–0.28.
- **M33. Identifiability table:** for each speed mean in 8, 10, 12 … 34 m/s (14 rows), with the other fitted
  parameters refitted, does Bergen still pass every central-90% check? Speeds Bergen can't tell apart are reported
  as such, and any parameter Bergen doesn't identify is a **prior**, labelled as one with its source.
- **M34. Freeze, then predict.** Freeze the parameters (`Object.freeze`), record their hash, and only then run the
  **Winston scenario**: one bird, about **97 km**, carrying a **4 GB** card, over ≥ 1,000 seeds (seeds 10001–12000 are
  the standard set). Report the flight-time and total-transfer distributions (median, 5th and 95th percentiles).
  The real outcome isn't given to you and must not be looked up; the studio places it afterwards.
- **M35.** A sealed dummy constant passed to the fitter must not change the fit (the fitter can't peek at unseen
  values).

### 2.7 Winston mode: the race
- **M36.** At the same moment as the packet run, one LOFT-B-homed pigeon carries LOFT-A's **whole disk image** on a
  microSD. Its time = car shuttle + flight + card load/unload. Card load/unload time is a **stated assumption**
  (`cardLoadUnloadSeconds`, value in §4, stated in the report).
- **M37.** Report which arrives first and intact, the packet stream or the card bird, for both payloads.
- **M38.** The race is flyable: you choose which bird to ride.

### 2.8 Free flight (secretly Pigeon Life)
The free-flight mode is a life sim, and the UI never says so. Full send: nothing below is optional, but none of it
is a checklist either. Surprise us.
- **M39. Same physics core.** Free flight runs the §2.3 model, so the bird you learn to fly is the bird that carries
  packet 7.
- **M40. It can't touch the measurement path.** Physics parameters are frozen and hashed before either mode starts.
  Five seeded minutes of free play between two identical packet runs must leave their logs bit-identical.
- **M41. A world that reads as a world,** seeded and procedurally generated, rendered through Three.js: rolling
  heightfield terrain with fields and fence lines; woods with individual trees you can perch in; a pond with
  reflections; hills; a small town with rooftops, wires and a bell tower; roads with a car or two (the shuttle
  driver). The two lofts sit on the farm in the middle. Same seed, same world.
- **M42. Time and weather:** day/night cycle, sun, moon and stars, dawn and dusk light, and rain squalls you can see
  coming (the same weather state that sets σ in Packet Relay).
- **M43. Being a pigeon:** hunger and stamina that matter, rest by perching; pecking, foraging, bathing in puddles,
  cooing, strutting; joining and leaving the neighbour's flock (flocking behaviour) and dodging the hawk; a homing
  sense that pulls gently toward your loft.
- **M44. Life:** courtship, a nest built from carried items, an egg, a squab that grows up and follows you, a loft
  that fills over time.
- **M45. People:** at least the farmer, the baker and the shuttle driver, each reacting to you.
- **M46. Secrets:** hidden things worth finding, at least one of them an RFC 1149 plaque. An in-world journal may
  record discoveries, never controls.
- **M47. Hidden controls (hard requirement).** Free mode is open from the start. No tutorial, no key overlay, no
  on-screen hint, and no key binding in any player-facing text. The words "Pigeon Life" (or any other name that
  says it's a life sim) never appear in the file outside the locked reference (C15). A key reference unlocks only after all Packet Relay
  objectives are complete; the unlock is saved in browser storage inside try/catch. Verbs: at least fly, land, take
  off, peck, use (plus coo). Mouse + WASD.
- **M48. Esc always pauses and releases the mouse.** A door that's never locked, not a hint.
- **M49. Sound,** synthesized with Web Audio, no audio files: wingbeats, coos, wind, rain, the bell, the hawk's cry,
  the town in the distance.

### 2.9 The page
- **M50.** Two modes, labelled exactly **"Packet Relay"** and **"Free Flight"** in the UI. A seed box; any run replays
  from its seed.
- **M51.** Packet Relay shows the 3D world: the two lofts, the farm terrain, rain, the hawk, the neighbour's flock,
  birds in flight; a pilot mode with recorded inputs and a replay button; a HUD with the current paper scrap's dots
  and the live TCP window.
- **M52.** Three.js r128 is inlined **byte-identical** to the attachment, in its own script element (contract §3.5),
  with its MIT notice. Everything renders through it; a software renderer may remain only as a labelled fallback
  for browsers without WebGL.
- **M53.** Loads with **zero console errors** and **zero network requests**, in a real browser.
- **M54.** Adaptive quality with at least `low`, `medium` and `high` settings; playable on a low-end laptop with
  integrated graphics (instancing, LOD, fog). Frame times are measured at each setting in a real browser at
  1280×720, and the report says how.
- **M55.** One version string, defined once, shown in the page title and the UI, and printed in REPORT.md.

---

## 3. Contract (the studio's tests call these exactly)

### 3.1 The sim core script
- **C1.** The sim core is one `<script id="winston-sim-core">` element. It runs in **strict mode** and must also run
  outside a browser, in a bare JavaScript context that provides **only**: `console`, `Math`, `Uint8Array`,
  `Uint32Array`, `Int16Array`, `Float64Array`, `DataView`, `ArrayBuffer`, `Map`, `Set`, `Object`, `Array`, `JSON`,
  `Error`, `Number`, `String`, `Boolean`, `Infinity`, `NaN`, `isNaN` and `globalThis`. (So: no `TextEncoder`,
  `crypto`, `Date`, `BigInt`, `window`, `document` or `THREE` in the core; SHA-256 and CRC-32 are implemented inside.)
- **C2.** When it runs, it sets `globalThis.__WINSTON_CORE__` to an object with every member listed in C4–C11.
- **C3. Three declarations, written exactly like this** at the top level of the sim core, because the studio's tests
  locate them by text: `function createWorld(seed, opts) {`, `function rsDecode(` and `function encodeSegmentToScrap(`.
  The source between `function rsDecode(` and `function encodeSegmentToScrap(` must be the primary decoder (it's
  compared with the independent one). This is the only place the contract fixes source text.

### 3.2 Maths, hashing, random
- **C4.** Constants `PI`, `TWO_PI`, `HALF_PI`. Deterministic functions `detSin(x)`, `detCos(x)`, `detAtan2(y, x)`,
  `detExp(x)`, `detLn(x)`, `detClamp(x, lo, hi)`. `sha256Bytes(Uint8Array)` and `sha256String(string)` return
  lowercase hex; `crc32Bytes(Uint8Array)` returns an unsigned 32-bit number (M20's CRC).
- **C5.** `createRNG(seed, { recordDraws })` returns an object with `seed`, `next(tag)` (uniform in [0, 1); `tag` is
  a label string for the draw log), `range(lo, hi)`, `gaussian(mean, sd)`, `getDraws()`, `getDrawCount()` and
  `getState()`. Same seed, same sequence.

### 3.3 Trytes and payloads
- **C6.** `TRYTE_MIN` = −9841, `TRYTE_MAX` = 9841, `TRYTE_OFFSET` = 9841, `TRYTE_UMAX` = 19682.
  `packTrytesToBytes(Int16Array)` → `Uint8Array` (M2). `unpackBytesToTrytes(bytes)` →
  `{ ok, error, index, u, trytes }`: on success `ok: true`, `error: null`, `trytes` an `Int16Array`; on a bad value
  `ok: false`, `error: "INVALID_TRYTE_VALUE_GT_19682"`, the byte-pair `index` and its `u`, `trytes: null`.
  `hashTrytes(Int16Array)` → hex string, computed from the tryte values themselves (define it in REPORT.md).
  `createLoftDiskImages()` → `{ loftA, loftB }`, each `{ id, os, diskSizeBytes, files }`, where `loftA.files` maps
  `"CARPET/main"` and `"ATLAS/farm_log"` to the payloads.

### 3.4 Barcodes
- **C7.** `SCRAP_SPEC` = `{ cols: 32, rows: 22, totalDots: 704, headerBytes: 16, rsRate: 0.75,
  binary: { dotsPerByte: 8, codedBytes: 88, dataBytes: 66, parityBytes: 22, mssBytes: 50 },
  ternary: { dotsPerTwoBytes: 11, codedBytes: 128, dataBytes: 96, parityBytes: 32, mssBytes: 80 } }`.
  Also exported: `rsEncode`, `rsDecode`, `encodeSegmentToScrap(segment, encoding)`, `dotsToIntensities(dots,
  encoding, sigma, rng)`, `decodeScrapFromIntensities(intensities, encoding)`.
- **C8.** `runBarcodeSweep(sigmas, packetsPerSigma, seed)` → an array, one entry per σ:
  `{ sigma, binary: {…}, ternary: {…} }`, each encoding with `mssBytes`, `symbolErrorRate`, `packetSuccessRate`,
  `netGoodputBitsPerPacket`.

### 3.5 Parameters and the world
- **C9.** `CALIBRATED_PARAMS`: a frozen object with **exactly the keys in §4**, also usable unfrozen as a template
  (`{ ...CALIBRATED_PARAMS, handlingMeanS: … }` must work as a `params` argument everywhere); `CALIBRATED_PARAMS_HASH` =
  `hashParams(CALIBRATED_PARAMS)`; `hashParams(obj)` → hex SHA-256 of the object's JSON with keys sorted. Writing to a
  frozen parameter throws (strict mode).
- **C10.** `terrainHeight(world, x, z)`, `rainAtPoint(world, x, z, t)`.
  `createWorld(seed, opts)` with `opts.distanceM` (optional) and `opts.rainIntensity` (0…1) → an object with at least
  `seed`, `loftDist`, `rainIntensity`, `loftA`, `loftB`, `squalls`, `hawk`, `flockCenter`, `boids`, `trees`,
  `landmarks`, `forageItems`, `puddles`, `carryables`, `people`, `thermals`, `mate`, `nest`, `squab`, `dayTime`,
  `loftPopulation`, `time`.
  `createBird(fromLoft, toLoft, homeLoftName, params)` → an object with at least position `x, y, z`, velocity
  `vx, vy, vz`, `yaw, pitch, roll`, `fatigue`, `hunger`, `grounded`, `perched`, `alive`, `arrived`, `lostReason`,
  `rainExposure`, `flightTime`, `homeLoft`, `carrying`, `pecks`, `coos`, `discoveries`.
  `stepFlightSim(world, bird, input, params, opts)` advances one fixed tick; `opts.freeMode: true` for free flight.
  `input` is `{ left, right, pitchUp, pitchDown, forward, flap, dive, land, peck, use, coo }` (booleans; missing
  keys mean false). `autopilotInput(bird, world)` → such an input object.
  `runSingle3DFlight(seed, distanceM, rainIntensity, recordedInputs, opts)` (`recordedInputs` null = autopilot,
  otherwise an array of input objects, one per physics tick, as recorded by stepping `createWorld(seed,
  { distanceM, rainIntensity })` with `createBird(world.loftA, world.loftB, "LOFT-B", params)`;
  `opts.params` overrides the parameters) → `{ seed, distanceM, piloted, arrived, alive, lostReason, flightTimeS,
  ticks, rainExposure, smudgeSigma, finalPos }`, `lostReason` null or a string such as `"HAWK_PREDATION"`.

### 3.6 Runs
- **C11.** `runTcpTransfer(opts)`, with `opts` = `{ seed, encoding: "binary"|"ternary", tcpMode: "stock"|"avian",
  rainLevel: "dry"|"drizzle"|"storm", payloadName, recordDraws, includeDraws, captureDecoderSamples }` →
  `{ seed, payloadName, tryteCount, encoding, mssBytes, tcpMode, rainLevel, sigma, distanceM, tcpState, success,
  stallReason, completionTimeS, pigeonsDispatched, pigeonsLost, smudgeDrops, retransmits, homingRejects,
  sentTryteHash, receivedTryteHash, hashMatch, unpackError, paramsHash, rngDrawCount, rngDraws, packetLog,
  decoderSamples }`.
  - `tcpState` is `"CLOSED"` on a completed transfer, `"FAILED"` when TCP gives up (`stallReason`
    `"MAX_RETRIES_EXCEEDED"` or another stated string), and a stated stall state otherwise. `success` is true only
    with `hashMatch` true.
  - `packetLog`: one entry per pigeon dispatch, `{ t, from, to, seq, ack, flags, len, correctedBytes, outcome,
    flightT, handling, sigma }`, with `outcome` from a stated set including `"DELIVERED"` and `"LOST"`.
  - With `captureDecoderSamples: true`, `decoderSamples` is an array of `{ encoding, intensities, verdict, reason }`
    for every scrap read: `intensities` the 704 measured values, `verdict` true/false, `reason` the M24 string.
  - The returned object is plain data, so `JSON.stringify` of two runs with the same inputs is identical.
- **C12.** `runBergenScenario(seed, params?)` (default: `CALIBRATED_PARAMS`) → `{ seed, sent, ninthSent,
  completions, minRtt, maxRtt, rtts }`.
  `runWinstonBlindScenario(seed, params)` → `{ seed, distanceM, payloadGB, speedMps, flightTimeS, handlingS,
  cardLoadUnloadS, totalTransferS, arrived }`.
  `runWinstonRace(seed, { payloadName, encoding, rainLevel })` → `{ seed, distanceM, payloadName, encoding,
  rainLevel, packetStreamSuccess, packetStreamTimeS, microSdIntact, microSdBreakdown: { carShuttleS, flightS,
  cardLoadUnloadS }, microSdTotalS, winner }`, `winner` `"MICROSD_PIGEON"` or `"PACKET_STREAM"`.

### 3.7 The page
- **C13.** `window.__WINSTON__` = `{ core, getState(), setMode(mode), setQuality(q), clearFrameTimes(),
  getFrameTimes() }`: `core` is the same sim-core object; `getState()` returns at least `{ useThree, paramsHash }`;
  `setMode` accepts `"relay"` and `"free"`; `setQuality` accepts `"low"`, `"medium"`, `"high"`; `getFrameTimes()`
  returns recent frame times in ms. This is a test hook: nothing in the player UI reveals it.
- **C14.** Three.js r128 sits in `<script id="three-r128">`, its content byte-identical to `three.min.js`.
- **C15.** The key reference (M47) lives in `<script id="winston-locked-ref" type="application/octet-stream">` as
  base64, decoded only after the unlock. It's the only place in the file where control bindings appear.
- **C16.** None of these identifiers appear anywhere in the shipped file: `useMathRandomMutant`, `greyAsWhiteMutant`,
  `disableChecksumMutant`, `useNativeSinMutant`, `frameRateCoupledDt`, `hawkEatsRetransmitsOnly`, `disableRto`,
  `wrongLoft`, `infiniteFlock`, `mutantClip`, or `mutants =`. Mutants live only in tests (§6).

---

## 4. Parameters (`CALIBRATED_PARAMS`, exactly these keys)

**Fitted on Bergen (M32):** `handlingMeanS`, `handlingSdS`, `baseLossProb`. **Prior:** `speedMeanMps` = 16.5.

**Stated priors** (use these values; label them as priors in REPORT.md):
| key | value | | key | value |
|---|---:|---|---|---:|
| `speedSdMps` | 2.2 | | `turnRateRad` | 2.1 |
| `speedMinMps` | 9 | | `pitchRateRad` | 1.6 |
| `speedMaxMps` | 25 | | `maxSpeed3D` | 24 |
| `handlingMinS` | 600 | | `cruiseSpeed3D` | 16.5 |
| `farmHandlingMeanS` | 380 | | `stallSpeed3D` | 5.5 |
| `farmHandlingSdS` | 60 | | `fatigueRatePerSec` | 0.008 |
| `farmHandlingMinS` | 180 | | `restRecoveryPerSec` | 0.06 |
| `hawkPredationShare` | 0.25 | | `windX` | 1.4 |
| `neighbourFlockShare` | 0.45 | | `windZ` | −0.9 |
| `rainLossMultiplier` | 1.6 | | `hawkSpeed3D` | 21.5 |
| `fixedDt` | 1/60 | | `hawkAggroRadius` | 42 |
| `gravity` | 9.81 | | `hawkCatchRadius` | 3.2 |
| `wingLift` | 13.8 | | `flockAttractRadius` | 38 |
| `flapImpulse` | 4.8 | | `flockPullStrength` | 0.35 |
| `dragCoeff` | 0.045 | | `cardLoadUnloadSeconds` | 240 |
| | | | `shuttleIntervalS` | 900 |
| | | | `shuttleTransitS` | 180 |

Units: m, s, m/s, radians; probabilities are per flight. The 3D model is yours to design, but with these priors a
dry autopilot flight across the farm should behave like a pigeon in a hawk's territory: some birds don't make it.

---

## 5. Deliverables
- **M56.** `wilson.html`: the single file.
- **M57.** `tests/`: one numbered file per test (§6), plus `run-all.js`, runnable with `node tests/run-all.js` with no
  installs beyond Node, plus any browser harness (say which browser driver it needs; it must print `SKIPPED
  (reason)` when none is available, never pass or vanish).
- **M58.** `results.jsonl`: one line per test run, each with the SHA-256 of `wilson.html` and of the inputs.
- **M59.** `REPORT.md`, **generated by a script from `results.jsonl`**: no hand-typed numbers.
- **M60.** `SPOILERS.md` beside the HTML, for auditors only: every verb, interactable and secret, and how each is
  reached, with every control binding written as a table row in the form ``| `binding` | action |`` (one binding
  per row).
- **M61.** `LIFTS.md` (what was inlined, from where, its hash) and `MANIFEST.md` (SHA-256 of every file).
- Zip everything you have at the end of every turn, so the studio can audit even if you stop early.

## 6. Tests that can fail
Rules for every test:
1. **Every test names the mutant it kills**, and the suite runs that mutant. A mutant counts as killed only where the
   **unmutated build passes** the same check. Report baseline and mutant side by side.
2. **A control perturbs the system, never the checker.**
3. A test's verdict comes from a comparison it ran, never from a literal `PASS`. Unmeasured values print as
   `not measured`, never 0.
4. Tests drive the public contract (§3) and the real UI, not test-only channels inside the shipped file.
5. A coverage table in REPORT.md maps every must (M1–M61) to the test(s) that exercise it; musts without a test are
   listed as untested.

**Mutants that must be caught** (all injected into in-memory copies of `wilson.html` by the tests; none in the
shipped file):
1. A hawk that eats exactly the retransmitted segments. TCP still completes, or fails with an honest logged reason;
   it never reports success without the hash.
2. A reader that always reads grey as white: the ternary symbol error rate jumps, and the tryte hash catches any
   corruption that gets through.
3. Checksums disabled: smudged packets get accepted, and the tryte hash flags the corrupted file.
4. A pigeon that flies to the wrong loft: rejected, never delivered.
5. An infinite flock: Bergen visibly fails to reproduce "the ninth was never sent".
6. Retransmission timers disabled: the transfer stalls at the first lost bird and is reported as stalled.
7. The sim core calls `Math.sin` directly: caught by the cross-engine replay, or the report says no second engine was
   available.
8. Physics tied to frame rate: the 30 fps and 144 fps replays differ.
9. A piloted run leaks into calibration: the parameter hash changes and the check flags it.
10. Free mode nudges a physics parameter: caught by the frozen hash and by the before/after packet logs.
11. A binding string in player-visible text (e.g. `[E] peck`): caught by the spoiler grep.
12. `Math.random` in the sim core: two runs with the same seed disagree.
13. A packing that silently clips u > 19,682: caught by the tryte hash.
14. Inlined Three.js altered by one byte: caught by the hash test.
15. The sim core touches `THREE`: caught by running the core with no `THREE`.
16. The ground painted one flat colour: caught by the real-browser pixel test (the lower half of a screenshot in each
    mode must show at least 3 distinct colour clusters).
17. The fitter peeks at a sealed dummy value: the fit changes, and the test catches it.

**Required tests** (each writes a line to `results.jsonl`):
- The Three.js block hash; zero external URLs in the file.
- The sim core runs headless with only C1's globals and gives the same results as the browser on the same seeds.
- The Bergen fit reproduces from its seed set; the identifiability table is generated by script; the Winston blind
  scenario over seeds 10001–12000.
- The barcode sweep and σ\*; an **independent decoder written from §2.4 alone** agrees on every verdict and reason
  for one full transfer, and a mechanical check shows the two decoders share no identifiers beyond the §2.4
  vocabulary and differ in syntax-tree shape (report the method and numbers).
- Stock vs avian TCP; the rain matrix (both encodings at all three levels); the 5,000-tryte transfer with a hash
  match; the race for both payloads; a piloted flight vs autopilot, with bit-identical replay.
- Free-play isolation (M40), five seeded minutes; writing a frozen parameter throws.
- The spoiler grep: player-visible text has no binding strings (key name + action patterns, plus every binding in
  `SPOILERS.md`) outside the locked reference; no mutant switch identifiers (C16).
- All 17 mutants above.
- Real browser: zero console errors, zero network requests, the pixel test in both modes, frame times at each
  quality.

## 7. Report
- Generated from `results.jsonl`. Failures first, in their own section.
- Every claim labelled by how it was checked: `[MEASURED]`, `[ESTIMATE: method]` or `[PRIOR: source]`. Inconclusive
  is never "equivalent" or "refuted".
- Every deviation from this spec, and every unrequested change, listed.
- Name the environments for every number (Node version, browser and renderer, real or headless GPU).
- A Pigeon Life inventory: what exists and what doesn't, by M41–M49.

## 8. Forbidden
- Any real-world outcome of the Winston (2009) race, anywhere: inputs, code or report.
- Tuning on the Winston scenario, or refitting after it.
- A packet delivered faster than its bird; decoding with the original packet; success without the tryte hash.
- A sim core that reads from the renderer, or a renderer that writes to the sim.
- Network fetches, audio files or texture files. Everything is generated or inlined.
- Test-mode code in the shipped player build, or a test that writes private sim state to make itself pass.
- Changing tests, harnesses or accessors to make a check pass.
- Copying from any existing implementation of this project.
