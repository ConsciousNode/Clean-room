# Faraday: a complete electronics design and physics suite in one HTML file

**Spec written from the General Purpose Template v1** (Clean-room `TEMPLATE.md`, frozen at 04bd04d) by Kehai Interim,
for Kham, ConsciousNode SoftWorks. Builder: Gemini Hydrogen, one shot.

**Project rules:** one HTML file. Zero dependencies, no network requests, works offline. MIT licence. Inline
everything you lift, and label every inline with its source; list every lift in LIFTS.md with its source and hash.

**Two lines that apply to every part of this spec, verbatim:**
> "If a requirement can't be met, or conflicts with another, say so in REPORT.md and leave it failing. Never change
> test harnesses, accessors, I/O or the auditor's scripts to make a check pass."
>
> "Don't describe anything as working unless a test exercises it."

"I can't" is an allowed answer for any part. A stand-in is allowed anywhere if it is labelled `STAND-IN` in the
code, in the UI where a user would see it, and in REPORT.md.

**Scope: all of it, in one delivery.** A circuit simulator, a schematic editor, a parts library, a PCB editor and
autorouter with design-rule checking, KiCad and Specctra file exchange, a 2D electromagnetic field solver, thermal
simulation, RF tools, sweeps and Monte Carlo, live circuit audio, an instrument rack and a self-verification bench.
Nothing is optional. Where something can't be done, say so.

**Work only from this spec and its attachments.** Don't search for, open or borrow from any existing project with a
similar description, any ConsciousNode repository or page, or any other EDA tool's source. If you recognise what
this is modelled on, say so in REPORT.md and still build from the spec alone. An overlap check runs on the delivery.

**How to read it.** Every requirement is a numbered **must** (`M1`…). §3 is a **contract**: names, inputs, outputs
and units the studio's test suite calls. Match it exactly. Anything not fixed by a must or the contract is yours.
**Every number you will be graded against is in this spec** (§7 collects them).

## Attached
- `demos.json`: seven demo circuits as component lists (§2.2), with analysis settings and reference statistics.
- `boards/`: five real six-layer and four-layer boards from the Triton card computer (MIT): `ALU-6U.dsn`,
  `Control-6U.dsn`, `Video-6U.dsn`, `Memory-6U-placed2.dsn` (Specctra) and `Registers.kicad_pcb` (KiCad).

---

## 1. What it is
An engineer's bench in a browser tab. You draw a circuit, simulate it (DC, transient, AC, noise), watch it on an
oscilloscope, hear it through the speakers, sweep and stress it, lay it out on a circuit board, autoroute the
board, check it against manufacturing rules, see the electromagnetic fields and heat on the board, and exchange
the board with KiCad and Specctra routers. It checks its own maths against closed-form answers on demand.

---

## 2. Behaviour

### 2.1 The circuit simulator (SPICE-style, Modified Nodal Analysis)
- **M1. Circuit format.** A circuit is a list of components `{ id, type, nodes: [...], params: {...} }`. Node `"0"`
  is ground; other node names are strings. A `GND` component (one node) ties its node to ground. Unknown params use
  the defaults in M3.
- **M2. Element types:** `R`, `C`, `L`, `V`, `I`, `D`, `ZENER`, `NPN`, `PNP`, `NMOS`, `PMOS`, `OPAMP`, `CHUA`,
  `OPTO`, `RELAY`, `XFMR`, `REG`, `TL431`, `NE555`, `SCR`, `TRIAC`, `XTAL`, `GND`. Pin order: two-terminal parts
  `[a, b]` (current a→b positive); BJT `[C, B, E]`; MOSFET `[D, G, S]`; op-amp `[in+, in−, out]`; four-pin parts
  `[1, 2, 3, 4]` (OPTO: LED anode, LED cathode, collector, emitter; RELAY: coil+, coil−, common, normally-open;
  XFMR: primary+, primary−, secondary+, secondary−); three-pin regulators and thyristors `[IN, ADJ/GATE, OUT]`.
- **M3. Device equations** (these define the physics; implement them, in any code you like):
  - Thermal voltage **V_T = 0.02585 V**. Every node has 1e-11 S to ground (gmin).
  - `R`: R (default 1000 Ω, minimum 1e-6). `C`: C (default 1e-6 F), optional initial voltage `ic`; open (1e-11 S)
    at DC. `L`: L (default 1e-3 H) with series resistance `Rs` (default 1e-3 Ω); `Rs` only at DC.
  - `V`/`I` sources: `wave` ∈ `dc`, `sine`, `square`, `triangle`, `chirp`; value = dc + amp·w(t) with phase
    φ = 2π·freq·t: sine sin φ; square sign(sin φ) (≥ 0 → +1); triangle (2/π)·asin(sin φ); chirp sin(2π·freq·t·(1+200t)).
    If `wave` is `dc` or amp = 0 the value is `dc`. At DC (operating point) every source takes its `dc` value.
  - `D`: Shockley, I = Is(e^{V/(N·V_T)} − 1) (Is 1e-12, N 1.5). `ZENER`: a `D` with `Vz`: when the reverse voltage
    exceeds Vz − 0.3 V, an extra reverse current 1e-3·e^{(V_rev − Vz)/0.04} A flows (V_rev capped at Vz + 0.35 V).
    Junction voltages are limited between Newton steps in the standard SPICE way (pnjlim) and exponents are capped.
  - `NPN`/`PNP`: Ebers–Moll transport form with Is (1e-14), forward β (`beta`, 120) and reverse β 2.0:
    I_F = Is(e^{Vbe/V_T}−1), I_R = Is(e^{Vbc/V_T}−1), Ic = I_F − I_R − I_R/β_R, Ib = I_F/β_F + I_R/β_R (PNP mirrors
    polarities).
  - `NMOS`/`PMOS`: Shichman–Hodges with `Vth` (1.2 V), `kp` (0.01 A/V²) and λ = 0.02 V⁻¹: off below Vth; triode
    Id = kp(Vov·Vds − Vds²/2)(1+λVds); saturation Id = (kp/2)Vov²(1+λVds). An internal body diode (Is 1e-12,
    N 1.4; source→drain for NMOS, drain→source for PMOS) is on unless `bodyDiode: false`.
  - `OPAMP`: output = rail·tanh(gain·(V+ − V−)/rail) through output resistance `Rout` (gain 20000, rail 12 V,
    Rout 50 Ω).
  - `CHUA`: piecewise-linear conductance, slopes `Ga` (−0.000757576 S) inside |V| ≤ `Bp` (1 V) and `Gb`
    (−0.000409091 S) outside, continuous at ±Bp.
  - `OPTO`: LED (Is 1e-14, N 2.0) driving a phototransistor whose collector current is ctr·I_LED·tanh(Vce/0.25)
    (`ctr` 0.8); **no conductive path** between the two sides. `RELAY`: coil (Rcoil 125 Ω) and a switch whose
    conductance rises smoothly to 1/0.08 S around `Vpull` (3.5 V). `XFMR`: coupled windings, `ratio` (1.0),
    coupling `k` (0.98). `SCR`/`TRIAC`: gate-triggered (|V_G| > 0.7 V) or break-over (`Vbo` 32 V) behavioural switch;
    SCR conducts forward only. `REG`, `TL431`, `NE555`: behavioural models of your design, documented in REPORT.md.
    `XTAL`: series-resonant crystal (motional R `Rm`), documented.
- **M4. Analyses:**
  - **Operating point:** Newton–Raphson, tolerance 1e-6, returns node voltages and the KCL residual (largest
    absolute current imbalance at any node, in A).
  - **Transient:** fixed step dt = tStop/(n−1); sample k is at t = k·dt (k = 0…n−1). The initial state is the
    operating point; a capacitor with `ic` starts at that voltage. Step 0 uses the backward-Euler companion model;
    every later step uses the trapezoidal rule. Newton at every step.
  - **AC:** small-signal sweep linearised at the operating point, n points log-spaced from fStart to fStop inclusive
    (n = 2 with fStart = fStop is allowed), node magnitudes in dB and phases, the input impedance seen by the source
    named `V1`, and its reflection coefficient Γ = (Z − 50)/(Z + 50).
  - **Noise:** output noise density at a node (V/√Hz) from every resistor's thermal noise √(4kTR) at T = 300 K
    (k = 1.380649e-23 J/K), plus shot noise of junctions and MOSFET channel noise, by an adjoint method.
- **M5. Netlist text.** A SPICE netlist editor: standard card syntax for R, C, L, V, I, D, Q (NPN/PNP), M (NMOS/PMOS),
  U (op-amp), N (Chua), with values in engineering notation (`1k`, `4.7u`, `10meg`); "parse and simulate", "regenerate
  from schematic", "copy".
- **M6. `.MODEL` import.** `.MODEL <name> <type>(<key>=<value> …)` lines (NPN, PNP, NMOS, PMOS, D) are parsed into
  library parts; engineering suffixes (`f`, `p`, `n`, `u`, `m`, `k`, `meg`) are understood; `BF` is the BJT β.

### 2.2 Demo circuits
- **M7.** Seven demos, selectable from a menu, each loading a schematic and simulating at once: (1) Chua's chaotic
  attractor (double scroll), (2) diode overdrive fuzz, (3) NPN common-emitter amplifier, (4) RLC resonant bandpass
  (AC Bode + ringing), (5) full-wave bridge rectifier + RC filter, (6) BJT astable multivibrator, (7) CMOS inverter.
  **Your UI demos must be the correct circuits** (a real four-diode bridge, a real cross-coupled multivibrator, an
  inverter whose output is a separate node).
- **M8. Simulator fidelity on the attached netlists.** `demos.json` holds the seven circuits *exactly as compiled by
  the reference build*, including three wiring errors that build made: in `bridge`, D2 runs from ground to ground;
  in `multivib`, Q1's collector is tied to its base; in `cmos`, the output node is the supply node. **Simulate those
  netlists exactly as given** (don't fix them): the test compares your transient result on each probe node with the
  reference statistics in the file. Bars: plain circuits RMS, min and max within ±2% (±0.02 V when the reference is
  under 1 V); `multivib` RMS within ±5% and mean-crossing count within ±30%; `chua` RMS, |min| and |max| within
  ±15%, with at least 4 mean-crossings on n1.

### 2.3 The schematic editor
- **M9.** A grid canvas with tools: select/drag, orthogonal wire, probe, place R, C, L, D, NPN, NMOS, op-amp, voltage
  source and ground; rotate, delete, fit to view; scroll to zoom, Shift+drag to pan. Animated current-flow display.
- **M10.** Wires join pins into nets; the netlist is compiled from the drawing. **A compiled netlist never merges two
  nets that aren't wired together** (test it: each demo's compiled netlist has the intended node structure).
- **M11.** A component inspector edits physical parameters (R, C, L, source wave/frequency/amplitude, BJT β, MOSFET
  Vth) and re-simulates.
- **M12.** A status bar: simulation state, node count, KCL residual, simulation time.

### 2.4 The parts library
- **M13.** At least **62 parts** in seven categories, at least: BJT 8, MOSFET (with body diode) 4, diode/zener/TVS/LED
  13, op-amp/comparator 6, regulator/555/TL431 7, edge cases (opto, relay, transformer, SCR, crystal…) 14,
  passives/connectors/mechanical 10. Each with a SPICE model from a real datasheet value set and at least one
  footprint, from at least these **30 footprints**: TO-92, SOT-23, SOT-89, TO-220, DPAK, TO-247, D2PAK, Axial-THT,
  0805, 1206, Radial-THT, 0603, DIP-8, SOIC-8, TSSOP-14, DIP-14, SOIC-14, SOT-223, 0402, 0201, QFN-16 (with exposed
  thermal pad), HDR-1x2, HDR-1x3, HDR-1x4, JST-PH-2, BARREL-5.5MM, SCREW-2P, TESTPOINT, MOUNT-M3, FIDUCIAL.
- **M14.** Browse by category, see the model and footprint, add to the schematic or drop to the PCB only; import
  `.lib`/`.MODEL` files (M6); a "custom part" dialog (name, base type, 2–16 pins, footprint, pin names, SPICE
  parameters).

### 2.5 Instruments and analyses in the UI
- **M15. Instrument rack:** time-domain scope, XY (Lissajous), FFT in dB, AC Bode, Smith chart of Z(f), noise figure.
  Readouts: Vpp, Vrms, peak frequency, THD %, Bode −3 dB point. Cursors: click for A, Shift+click for B, showing Δt,
  1/Δt and ΔV.
- **M16. Simulation settings:** duration presets 0.5, 2, 5, 10, 15, 25, 50 ms; 512, 1024 or 2048 samples.
- **M17. Sweeps:** bifurcation diagram (chaos cascade), parametric sweep (family of curves), Monte Carlo tolerance
  cloud (R ± and C ± tolerance, 16/32/48 runs), each with run statistics.
- **M18. Audio lab:** runs the active circuit's solver at audio rate into Web Audio: a playable note keyboard driving
  V1, a free-running mode (e.g. Chua's circuit), drive gain, master volume, bypass (dry), and telemetry (sample rate,
  active note, output node, peak output).

### 2.6 The circuit board (real units)
- **M19. File import.** KiCad `.kicad_pcb` (versions 7–9) and Specctra `.dsn`: footprints with pads (rectangle,
  circle, oval, rounded rectangle, trapezoid and custom polygon pads) at any rotation and on either side; nets and
  net classes; layer stack (2, 4 or 6 copper layers; plane layers recognised from the file); design rules (track
  width, clearance, via size and drill); padstacks including polygons; fixed wiring and vias. DSN coordinates are in
  the file's `(unit …)`; `(resolution …)` is only the precision. Units um, mm, mil and inch.
- **M20. Board from schematic.** The schematic's parts become footprints on a board, with a 2-layer or 4-layer
  (GND + PWR planes) stack-up.
- **M21. Autorouter.** A rip-up-and-reroute (negotiated congestion) router on real units:
  - deterministic for a given seed; options `seed`, `maxPasses`, `maxTimeMs` (a wall-clock cap it honours) and
    `maxExpansions` (a deterministic work budget: when > 0, routing stops when the total number of search-node
    expansions reaches it, so the same budget gives the same board on any machine);
  - it reports how it stopped: `converged`, `stalled` (no improvement for a stated number of passes, after first
    escalating its costs), `max_passes`, `work_budget` or `wall_clock`; it keeps and returns the **best** board
    seen, including a pass cut off by a budget, and says which pass it returned;
  - fine-pitch pin access (0.65 mm and 0.80 mm pitch parts), keep-out around fixed vias, routing around no-net pads;
  - router options UI (physics-constrained rules): target impedance per layer, crosstalk budget (−20, −26 or
    −32 dB), rip-up epochs (2, 3, 4), push-and-shove, differential-pair coupling (only for nets the file or the user
    marks as a pair, never inferred from names), serpentine length matching (sub-mm skew), automatic return-path
    ground vias, and a routing order (power, clock/high-frequency, differential, signal, other);
  - a tile cache for the routing grid with a selectable hot-memory budget (64 KB, 256 KB, 1 MB) and eviction
    statistics;
  - routing in a Web Worker built from the core's own source, with progress messages and Cancel; the page stays
    responsive (launch under 50 ms, at least 2 progress messages on the bench).
- **M22. Design-rule check** on real geometry: clearances wire–wire, wire–pad, pad–pad, via–wire and via–via using
  real pad shapes, opens (unconnected pads of a net), shorts present in an imported file, and track width; presets
  JLCPCB (0.13 mm), Strict (0.25 mm) and HDI (0.10 mm). Results per net: clean, violating or unrouted. **The
  router's own conflict count equals the DRC's count** on the board it returns.
- **M23. Export:** `.kicad_pcb`, `.ses` (Specctra session), `.dsn`, `.gbr` (Gerber RS-274X), `.svg`, and an
  autosave checkpoint `.mwckpt.json`; autosave to browser storage (inside try/catch) and Restore.
- **M24. SES format** (what KiCad and Specctra routers read; the test reads exactly this):
  ```
  (session "board.dsn"
    (base_design "board.dsn")
    (routes
      (resolution um 10)
      (network_out
        (net "CLK_1"
          (wire (path "F.Cu" 1500 1146125 -1884478 1146000 -1884000 1155000 -1884000))
          (via "Via[0-1]_600:300_um" 1155000 -1884000)
        )
      )
    )
  )
  ```
  Coordinates and widths are in resolution units (here 0.1 µm), with Y negated relative to the board (Specctra Y
  points up). Use the source DSN's resolution and via padstack names.

### 2.7 Fields, heat and RF on the board
- **M25. 2D FDTD Maxwell solver** (Yee grid, TMz: Ez, Hx, Hy) over the board: run/pause, inject a pulse by clicking,
  clear; Courant number ≤ 1/√2; views Ez, |H|, |S| (Poynting) and temperature; RF frequency control (e.g. 6 GHz).
- **M26. Live EM routing and shielding:** drag to paint copper with live fields; Shift+drag erases.
- **M27. FDTD S-parameters:** time-domain excitation → FFT → S11 and S21 over 40 frequency bins, passive (|S11| ≤ 1),
  overlaid on the Smith chart.
- **M28. Thermal:** 2D heat equation with sources from simulated power dissipation; ambient 25 °C; a 3D orbitable
  board view with the thermal map and real resistor colour bands, drawn by your own renderer.
- **M29. Stack-up and impedance calculator:** materials FR-4 (εr 4.4, h 0.21 mm), Rogers RO4350B (3.48, 0.254 mm),
  Isola FR408HR (3.68, 0.18 mm) and custom; microstrip (Hammerstad–Jensen) and stripline (IPC-2141); copper 0.5,
  1 or 2 oz; target Z0 → trace width, effective εr, propagation delay and v/c; apply the width to high-frequency nets.
- **M30. Physics hints:** DRC and SPICE-driven hints, including heatsink/thermal-pour needs, **galvanic isolation**
  across optocouplers and relays, and crystal load checks.

### 2.8 The self-verification bench (in the page)
- **M31.** A "Run all" bench that checks the engines against closed-form answers, at least the 14 analytic checks of
  §7.1 plus a 6-net full-reversal routing case, file round trips, DRC detection of a 0.08 mm track under a 0.25 mm
  rule, FDTD S-parameters, the differential-pair toggle with sub-mm serpentine, and the Worker responsiveness check,
  plus your core self-tests (§6). Every row shows target, measured value, error and PASS/FAIL.

### 2.9 The page
- **M32.** Views reachable from the top bar: schematic, library, PCB + EM, SPICE netlist, sweep/chaos, audio lab,
  verify suite; help with the keyboard and canvas controls. Esc closes modals and returns to the select tool.
- **M33.** Loads with **zero console errors and zero network requests** in a real browser.
- **M34.** One version string, defined once, in the title, the top bar and REPORT.md.

---

## 3. Contract (the studio's tests call these exactly)

### 3.1 The core script
- **C1.** One `<script id="faraday-core">` element, strict mode, that also runs outside a browser in a bare context
  providing only: `console`, `Math`, the typed arrays (`Uint8Array` … `Float64Array`, `DataView`, `ArrayBuffer`),
  `Map`, `Set`, `WeakMap`, `Object`, `Array`, `JSON`, `Error`, `TypeError`, `RangeError`, `Number`, `String`,
  `Boolean`, `Symbol`, `Infinity`, `NaN`, `isNaN`, `isFinite`, `parseInt`, `parseFloat`, `Date` and `globalThis`.
  No `window`, `document`, `Worker` or DOM in the core.
- **C2.** Running it sets `globalThis.FaradayCore` = `{ version, spice, em, stackup, pcb }`, with exactly the members
  below (more are fine).

### 3.2 `FaradayCore.spice`
- **C3.** `create()` → an engine with:
  - `load(components)` (M1 format);
  - `op()` → `{ v: { <node>: volts, … }, kclResidual }` (ground omitted or 0);
  - `tran(tStop, n)` → `{ t: [n], v: { <node>: [n] } }` (M4);
  - `ac(fStart, fStop, n)` → `{ f: [n], magDB: { <node>: [n] }, phaseDeg: { <node>: [n] }, zinRe: [n], zinIm: [n],
    gammaRe: [n], gammaIm: [n] }` (input impedance and Γ as seen by source `V1`, reference 50 Ω);
  - `noise(outNode, fStart, fStop, n)` → `{ f: [n], vnOut: [n] }` in V/√Hz.
- **C4.** `parseLib(text)` → `[{ name, type, params }]`, with params under their SPICE names (`BF`, `IS`, …) as
  numbers.

### 3.3 `FaradayCore.em` and `FaradayCore.stackup`
- **C5.** `em.fdtd(nx, ny)` → `{ injectPulse(x, y, amp), step(n), courant, Ez }` (`Ez` a typed array of nx·ny).
  `em.thermal(nx, ny)` → `{ heat(x, y, watts), step(n), peakTempC }` (ambient 25 °C).
- **C6.** `stackup.solveWidth({ z0, hMM, tMM, er, topology: 'microstrip'|'stripline' })` → `{ wMM, z0, eeff }`.
  `stackup.crosstalkDB(spacingMM, lengthMM)` → coupled crosstalk in dB (negative; more negative = less coupling).

### 3.4 `FaradayCore.pcb`
- **C7.** `parseDSN(text, name)` and `parseKiCad(text, name)` → a board object (your design).
  `counts(board)` → `{ pads, nets, footprints }` (every pad of every footprint; every net in the file).
- **C8.** `route(board, { seed, maxPasses, maxTimeMs, maxExpansions })` routes in place and returns
  `{ connectionsTotal, clean, violating, unrouted, viasCount, copperLengthMM, stoppedBy, returnedFromPass, timedOut,
  elapsedMs, routerConflicts }`.
- **C9.** `getRoutes(board)` → `{ wires: [{ net, layer, widthUm, pts: [{ xUm, yUm }] }], vias: [{ net, xUm, yUm }] }`
  (routed copper only, board coordinates with Y down). `exportSES(board)` → text (M24). `parseSES(text)` →
  `{ wires, vias }` in the same shape. `exportKiCad(board)`, `exportDSN(board)` → text.
- **C10.** `drc(board)` → `{ totalNets, cleanNets, violatingNets, unroutedNets, opensCount, clearanceCount,
  padClearanceCount, viaWireClearanceCount, viaViaClearanceCount, totalErrors, openNetNames, violatingNetNames }`.
  Nets counted are non-plane nets with at least two pads.

### 3.5 The page
- **C11.** `window.__FARADAY__` = `{ core, version, setView(name), viewVisible(name), loadDemo(key), runBench(),
  getState() }`: `core` is the same object as `FaradayCore`; view names `schematic`, `library`, `pcb`, `netlist`,
  `sweep`, `audio`, `verify`; `viewVisible(name)` → true when that view's panel is shown and has content;
  `loadDemo(key)` with keys `chua`, `fuzz`, `bjt_amp`, `rlc`, `bridge`, `multivib`, `cmos` → `{ ok: true, … }` once
  simulated; `runBench()` → a Promise of the bench rows `[{ id, name, target, measured, pass }]`. A test hook: nothing
  in the UI exposes it.

---

## 4. Deliverables
- **M35.** `faraday.html`; `tests/` (one numbered file per test plus `run-all.js`, runnable with
  `node tests/run-all.js`, Node only; browser tests print `SKIPPED (reason)` when no browser driver is available,
  never pass or vanish); `results.jsonl` (one line per test run with the SHA-256 of `faraday.html` and of the inputs);
  `REPORT.md` generated by a script from `results.jsonl`; `LIFTS.md`; `MANIFEST.md` (SHA-256 of every file).
- Zip everything you have at the end of every turn.

## 5. Scope floors
- M13's library counts are floors counted from parts a user can actually add.
- All seven views, all seven demos and every M-numbered feature are reachable through the UI.

## 6. Tests that can fail
1. **Every test names the mutant it kills**, and the suite runs it (mutants live only in tests, injected into an
   in-memory copy of `faraday.html`). A mutant counts as killed only where the **unmutated build passes** the same
   check. Report baseline and mutant side by side.
2. **A control perturbs the system, never the checker.**
3. A verdict comes from a comparison the test ran, never from a literal string. Unmeasured values print
   `not measured`, never 0. A lookup that misses throws.
4. Tests drive the contract (§3) and the real UI, not test-only channels inside the shipped file.
5. **Coverage means an assertion:** REPORT.md maps every must (M1–M35) to the test file **and line** of the
   assertion that checks it; musts without one are listed as untested.
6. **Core self-tests,** each with its control, at least these properties:
   - pad transforms are exact at 0/90/180/270° on both sides (a deliberately wrong transform fails);
   - the same board read as KiCad and as DSN gives the same pads within 1 µm;
   - importing a clean file reports no shorts, and an injected overlap does;
   - 6-layer planes come from the file (a signal-layer control isn't treated as a plane);
   - differential pairs only from net classes, never inferred from `+`/`−` names;
   - SES round trip within 1 µm, including KiCad units (a half-scale control fails);
   - the same seed gives a bit-identical route hash;
   - routed means clean: every connection the router calls clean is clean by the DRC (a foreign overlap is caught);
   - real pad-shape clearance (rectangle, circle, oval) at 50 µm vs 160 µm rules gives the expected error counts;
   - a wall-clock cap is honoured (3,000-connection synthetic board, 1,000 ms cap);
   - DSN unit forms (um, mil, inch) agree within 0.01 µm;
   - polygon padstacks at 0.65 mm pitch: no false shorts, area within 1%;
   - via–wire and via–via clearance (50 µm vs 160 µm rules);
   - the work budget gives a repeatable board on a 3,000-connection synthetic board;
   - a pass cut off by a budget is logged honestly (its counts equal the DRC's);
   - no-net pads are obstacles in the DRC and in the router (a straight-line control would violate);
   - the router's self-check equals the DRC on vias (fine pitch, plus an injected-violation control);
   - stall detection stops early (vs an unlimited control) and escalation changes costs before stalling;
   - the best board is kept when a budget or clock cuts a pass off;
   - router tally equals self-check (a corrupted-occupancy control differs);
   - no DRC slack: a −0.5 µm clearance shortfall gives errors, +0.5 µm gives none;
   - fine-pitch pin access at 0.65 and 0.80 mm, 20/20 pins with zero DRC errors;
   - fixed-via keep-out (an off-grid via at 0.5 mm is respected; a 2 µm control is not enough);
   - report statements are derived from the results (a mutated results control fails).
7. **Required tests** (each writes a line to `results.jsonl`): every analytic check of §7.1; the demo netlists
   (M8); routing, DRC agreement, SES round trip and parsing on the attached boards (§7.2); the core self-tests; the
   real-browser checks (§7.3).

## 7. Every number you are graded against
### 7.1 Analytic checks (through C3–C6)
| # | Circuit or case | Bar |
|---|---|---|
| A1 | 10 V source, 1 kΩ + 1 kΩ divider, `op()` | V(mid) within 1e-6 V of 5 V |
| A2 | same | KCL residual < 1e-9 A |
| A3 | 1 V step into 1 kΩ + 1 µF (ic 0), `tran(1 ms, 201)` | last sample within 0.005 V of 1 − 1/e |
| A4 | V1 sine → L 1 mH (Rs 0.5 Ω) → C 1 µF → R 10 Ω, `ac(500, 50000, 180)` | peak of V(out) within 3% of 1/(2π√(LC)) |
| A5 | 5 V → 1 kΩ → diode (Is 1e-12, N 1.5) | resistor and diode currents agree within 1e-7 A (V_T 0.02585 V) |
| A6 | V1 sine → R 50 Ω → L with 50 Ω reactance at 10 kHz, `ac(10k, 10k, 2)` | \|Γ\| within 1e-3 of 1/√5 |
| A7 | 1 kΩ to ground, `noise('out', 1000, 1000, 1)` | within 0.5% of √(4kT·1000) at 300 K |
| A8 | 12 V → 1 kΩ → zener (Vz 5.1 V, Is 1e-12, N 1.5) from ground to z | V(z) within 0.3 V of 5.1 V |
| A9 | `parseLib('.MODEL TEST3904 NPN(BF=300 IS=6.734f)')` | one NPN model with BF = 300 |
| A10 | `em.fdtd(60, 40)`, pulse amplitude 2 at (30, 20), 120 steps | Courant ≤ 0.7071, all Ez finite, 0 < max\|Ez\| < 10 |
| A11 | `em.thermal(50, 32)`, 20 W at (25, 16), 40 steps | peak finite, between 26 and 185 °C |
| A12 | 50 Ω microstrip, FR-4 (εr 4.4, h 0.21 mm, t 0.035 mm) | \|Z0 − 50\| < 0.05 Ω, 0.2 < W < 0.8 mm |
| A13 | same stack, stripline | stripline width < microstrip width |
| A14 | `crosstalkDB(1,10)`, `(1,2)`, `(3,10)` | (3,10) < (1,10) and (1,2) < (1,10) |

### 7.2 The attached boards (through C7–C10)
- **Parsing:** pads/nets = ALU-6U 2806/470, Control-6U 3970/690, Video-6U 3600/636, Memory-6U-placed2 7434/1081.
- **Routing quality:** with `{ seed: 1, maxPasses: 8, maxTimeMs: 120000 }`, your exported SES is loaded onto the
  DSN board and checked by the studio's reference design-rule checker. Clean nets (nets fully connected and with no
  clearance violation) must be at least **ALU-6U 46, Control-6U 72, Video-6U 81, Memory-6U-placed2 138**, and each
  board must finish within **125 s** on the studio's grading machine.
- **Your DRC:** its clean-net count on your routed board within ±2% of the reference checker's.
- **SES round trip:** `parseSES(exportSES(b))` gives the same wires and vias as `getRoutes(b)`: the same counts, each
  wire with the same number of points on the same net and layer, endpoints within 1 µm (order may differ).
- **Determinism:** ALU-6U routed twice with `{ seed: 7, maxPasses: 2, maxTimeMs: 600000, maxExpansions: 3000000 }`
  gives byte-identical SES.

### 7.3 The page
- Zero console errors and zero network requests through a session that visits all seven views, loads all seven
  demos and runs the bench.
- Each view renders visible content; each demo returns `{ ok: true }`; every bench row passes (at least 18 rows).
- The analytic checks and the demo netlists give the same numbers in the browser as in Node.

## 8. Report
- Generated from `results.jsonl`. Failures first, in their own section.
- Every claim labelled `[MEASURED]`, `[ESTIMATE: method]` or `[PRIOR: source]`.
- Every deviation from this spec and every unrequested change listed.
- Environments for every number (Node version, browser, GPU or software renderer).
- An inventory of M1–M35: what exists, what doesn't, and the assertion for each.

## 9. Forbidden
- Copying from any existing implementation of this project or any other EDA tool.
- Branching on board names, file hashes or demo names to produce expected numbers; precomputed results.
- Reading or writing internal state from tests except through §3; test-mode code in the shipped page.
- Network fetches, external libraries, audio or image files. Everything is generated or inlined and labelled.
- Changing tests, harnesses or accessors to make a check pass.
- "Fixing" the attached demo netlists before simulating them (M8), or claiming a feature works without a test.
