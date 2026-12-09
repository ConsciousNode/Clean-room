# Wilson — Inlined Assets & Provenance (`LIFTS.md`)

Every external or attached file inlined into `wilson.html` is listed below with its exact source, license, byte size, and SHA-256 hash.

| Asset | Source | License | Bytes | SHA-256 | Placement in `wilson.html` |
|---|---|---|---:|---|---|
| `three.min.js` (Three.js r128) | Attached in `wilson-send.zip` (official Three.js r128 build) | MIT (`LICENSE-three.js.txt`, reproduced in HTML comment above script tag) | 603,445 | `9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2` | `<script id="three-r128">` (byte-identical) |
| `payloads.json` (`CARPET/main`, `ATLAS/farm_log`) | Attached in `wilson-send.zip` (studio synthetic TritOS stand-in tryte arrays) | Studio-provided test data (`STAND-IN`) | 34,552 | `b82fe59342207269f2e49550a37b5154635c8c5383702adb59ce86cc7e1f40f0` | Inlined as `STANDIN_PAYLOADS` inside `<script id="winston-sim-core">` |

No other external libraries, fonts, textures, audio files, or code snippets were lifted or fetched. All deterministic math, SHA-256, IEEE CRC-32, GF(2⁸) Reed-Solomon codec, TCP state machine, 3D flight physics, procedural geometry, and Web Audio synthesis were written clean-room from `SPEC-WILSON.md`.
