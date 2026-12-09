# Faraday (clean-room MAXWELL-SPICE v13), run 2 of the template — working notes before preregistration

- Target: MAXWELL-SPICE v13.0 (single HTML, 510,003 bytes, SHA-256 prefix 40095bfb6d307f39), Kham's file.
- Builder: Gemini Hydrogen (never built or saw Maxwell). Template: v1, frozen at 04bd04d.
- Scope (Kham, 2026-12-08): **everything in v13** — the headless PCB core and every page feature.
- Name: **Faraday** (Kham).
- Real-board fixtures (Kham): the Triton card computer's own boards, ConsciousNode/Triton-card-computer
  `kicad/out/` (MIT): Memory-6U-placed2.dsn (477 parts, 1,081 nets, 6 layers), ALU-6U, Control-6U, Video-6U,
  Registers, plus .kicad_pcb versions. v13 parses all of them.
- Baselines measured so far (Node 22, v13 headless core):
  - self-tests: 30/30 pass, ~10 s.
  - Registers.kicad_pcb, seed 1, maxPasses 5: 467 connections, 355 clean, 0 violating, 112 unrouted,
    478 router conflicts, 420 vias, 9,064 mm copper, 2.2 s.
- Lesson-5 scan: v13's 30 tests live inside its own core closure, so they can't grade another build unchanged.
  Grading = an external suite built from their inputs and expectations against a contract, plus same-input
  quality metrics on the real boards, cross-checked by each build's DRC on the other's output, plus SPICE
  results checked against circuits with known analytic answers.
