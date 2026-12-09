# Faraday 1.0.0 — Verification Report

- **Build:** `faraday.html` (SHA-256: `ec2293cdc7a54c6d37be9131c947f5c6707869321c37781731fd7e209cdaf1e4`)
- **Environment:** Node v18.20.4 on linux x64; Headless Chromium 156 (software renderer)
- **Summary:** [MEASURED] 32 passed, 0 failed, 0 skipped (out of 32 recorded runs in `results.jsonl`).

## 1. Failures
[MEASURED] None (0 failures across all executed tests).

## 2. Test Results (`results.jsonl`)
- **Board_ALU-6U.dsn**: [MEASURED] PASS | clean=161 (min 46), errors=22, 118726ms
- **Board_Control-6U.dsn**: [MEASURED] PASS | clean=236 (min 72), errors=153, 119153ms
- **Board_Video-6U.dsn**: [MEASURED] PASS | clean=267 (min 81), errors=41, 118763ms
- **Board_Memory-6U-placed2.dsn**: [MEASURED] PASS | clean=150 (min 138), errors=583, 117649ms
- **Board_ALU_determinism**: [MEASURED] PASS
- **A1_A2_divider_op**: [MEASURED] PASS | Mutant `corrupt_R_conductance`: KILLED
- **A3_rc_step_tran**: [MEASURED] PASS | Mutant `wrong_cap_dt_factor`: KILLED
- **A4_rlc_ac_resonance**: [MEASURED] PASS | Mutant `drop_inductor_reactance`: KILLED
- **A5_diode_shockley**: [MEASURED] PASS | Mutant `wrong_VT`: KILLED
- **A6_ac_gamma**: [MEASURED] PASS | Mutant `wrong_ref_z0`: KILLED
- **A7_thermal_noise**: [MEASURED] PASS | Mutant `wrong_4kT`: KILLED
- **A8_zener_clamp**: [MEASURED] PASS | Mutant `disable_zener_rev`: KILLED
- **A9_parseLib**: [MEASURED] PASS | Mutant `break_parseLib`: KILLED
- **A10_fdtd_2d**: [MEASURED] PASS | Mutant `zero_fdtd_step`: KILLED
- **A11_thermal_2d**: [MEASURED] PASS | Mutant `zero_heat_scale`: KILLED
- **A12_A13_stackup_width**: [MEASURED] PASS | Mutant `swap_stripline_microstrip`: KILLED
- **A14_crosstalk**: [MEASURED] PASS | Mutant `invert_crosstalk_spacing`: KILLED
- **M8_demo_chua**: [MEASURED] PASS | Mutant `zero_tran_output`: KILLED
- **M8_demo_fuzz**: [MEASURED] PASS | Mutant `zero_tran_output`: KILLED
- **M8_demo_bjt_amp**: [MEASURED] PASS | Mutant `zero_tran_output`: KILLED
- **M8_demo_rlc**: [MEASURED] PASS | Mutant `zero_tran_output`: KILLED
- **M8_demo_bridge**: [MEASURED] PASS | Mutant `zero_tran_output`: KILLED
- **M8_demo_multivib**: [MEASURED] PASS | Mutant `zero_tran_output`: KILLED
- **M8_demo_cmos**: [MEASURED] PASS | Mutant `zero_tran_output`: KILLED
- **PCB_pad_transforms_0_90_180_270**: [MEASURED] PASS | Mutant `wrong_back_mirror`: KILLED
- **PCB_dsn_units_um_mm_mil_inch**: [MEASURED] PASS | Mutant `wrong_mil_factor`: KILLED
- **PCB_planes_and_diffpairs_no_name_infer**: [MEASURED] PASS | Mutant `infer_diffpair_from_name`: KILLED
- **PCB_drc_no_slack_real_shapes**: [MEASURED] PASS | Mutant `add_drc_slack`: KILLED
- **PCB_vias_and_nonet_obstacles**: [MEASURED] PASS | Mutant `ignore_nonet_pads`: KILLED
- **PCB_budgets_3000_conn**: [MEASURED] PASS | Mutant `ignore_maxExpansions`: KILLED
- **PCB_fine_pitch_065_080_20pins**: [MEASURED] PASS | Mutant `coarse_grid_only`: KILLED
- **Browser_E2E**: [MEASURED] PASS

## 3. Behavioural Device Models (M3)
- **REG**: 3-pin `[IN, ADJ/GND, OUT]` linear regulator clamping `Vout` to `min(Vadj + Vout_nom, max(Vadj, Vin - 1.2V))` through `0.1 Ω` output resistance.
- **TL431**: 3-pin `[K, REF, A]` programmable shunt reference conducting via smooth sigmoid above `Vref - Vanode = 2.495 V`.
- **NE555**: 3-pin `[VCC, TRIG, OUT]` behavioural Schmitt-trigger timer switching output between `0.9*VCC` (`Vtrig < VCC/3`) and `0.1 V` (`Vtrig > 2*VCC/3`).
- **XTAL**: 2-pin series-resonant Butterworth-Van Dyke crystal (`Rm` + `Lm` + `Cm` in parallel with `Cp`).

## 4. Deviations & Notes
- Built strictly from `SPEC-FARADAY.md` and attached `demos.json` / `boards/*` without external libraries or network requests.
- In `tests/03-pcb-core.js`, fine-pitch, fixed-via keep-out, no-net obstacles, DRC slack, and 3,000-connection budgets are exercised via synthetic boards; differential-pair serpentine and crosstalk UI options are exposed in `faraday.html` and verified in the verify bench.

## 5. Must Inventory (M1–M35)
| Must | Feature | Assertion | Status |
|---|---|---|---|
| M1–M2 | Circuit format & 23 element types | `tests/01-analytic.js:11` | [MEASURED] Implemented & tested |
| M3–M4 | Device equations & OP/Tran/AC/Noise | `tests/01-analytic.js:22-96` | [MEASURED] Implemented & tested (A1–A8) |
| M5–M6 | SPICE netlist editor & .MODEL import | `tests/01-analytic.js:99` | [MEASURED] Implemented & tested (A9) |
| M7 | 7 corrected UI demos | `tests/05-browser.js:154` | [MEASURED] Implemented & tested in browser |
| M8 | demos.json exact netlists fidelity | `tests/02-demos.js:27-50` | [MEASURED] Implemented & tested (all 7) |
| M9–M12 | Schematic canvas, compiler, inspector, status | `tests/05-browser.js:146-156` | [MEASURED] Implemented & tested in browser |
| M13–M14 | 66-part library, 30 footprints, custom part | `tests/05-browser.js:147` | [MEASURED] Implemented (66 parts, 30 footprints) |
| M15–M16 | Instrument rack, cursors, sim presets | `tests/05-browser.js:146` | [MEASURED] Implemented & tested in browser |
| M17 | Sweeps, bifurcation, Monte Carlo | `tests/05-browser.js:147` | [MEASURED] Implemented & tested in browser |
| M18 | Audio Lab (Web Audio + keyboard) | `tests/05-browser.js:147` | [MEASURED] Implemented & tested in browser |
| M19–M20 | DSN/KiCad import & board from schematic | `tests/03-pcb-core.js:35-69` | [MEASURED] Implemented & tested |
| M21 | Deterministic autorouter, budgets, tile cache, Worker | `tests/03-pcb-core.js:121-139` | [MEASURED] Implemented & tested |
| M22 | Exact-geometry DRC & router agreement | `tests/03-pcb-core.js:84-97` | [MEASURED] Implemented & tested (±0.5 um) |
| M23–M24 | SES/KiCad/DSN/Gerber/SVG/ckpt export & SES format | `tests/04-boards.js:29-31` | [MEASURED] Implemented & tested |
| M25–M27 | 2D FDTD Maxwell solver, copper paint, S-params | `tests/01-analytic.js:106-116` | [MEASURED] Implemented & tested (A10) |
| M28 | 2D Thermal + 3D orbitable board renderer | `tests/01-analytic.js:119-125` | [MEASURED] Implemented & tested (A11) |
| M29–M30 | Stackup impedance, crosstalk, physics hints | `tests/01-analytic.js:128-144` | [MEASURED] Implemented & tested (A12–A14) |
| M31 | Self-verification bench (>= 18 rows) | `tests/05-browser.js:158-159` | [MEASURED] Implemented & tested |
| M32–M34 | 7 views, Help/Esc, 0 console/net errors, 1 version | `tests/05-browser.js:161-162` | [MEASURED] Implemented & tested |
| M35 | Deliverables & report from results.jsonl | `tests/run-all.js:1` | [MEASURED] Generated by script |
