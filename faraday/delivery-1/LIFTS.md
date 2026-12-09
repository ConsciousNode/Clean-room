# Faraday — External Code Lifts (`LIFTS.md`)

No external code, libraries, fonts, audio, or image files were lifted or bundled. Every module in `faraday.html` was written from scratch from `SPEC-FARADAY.md` (including the SPICE MNA solver, 2D Yee FDTD & thermal solvers, Hammerstad–Jensen / IPC-2141 stackup formulas, S-expression / DSN / KiCad / SES / Gerber / SVG parsers and exporters, exact-geometry DRC, deterministic negotiated-congestion autorouter, 3D canvas renderer, and UI).

- Attached reference inputs used only as data/tests:
  - `demos.json` (SHA-256: `8b0c6e5556cb74e70306fb9cf193d87906a95e6ff822268ad1664b1a5c01304c`)
  - `boards/ALU-6U.dsn` (SHA-256: `1547d19634493d6bf5bfe1b6e97e2508a92de423ba6fcca3368be5817890c29d`)
  - `boards/Control-6U.dsn` (SHA-256: `0ebd533428c6ff16c79203de5448f67d3dc24bb284ad24736d356101f25e08ca`)
  - `boards/Video-6U.dsn` (SHA-256: `abd6f95e9ba18aab75505497aedd570f5163ca7fc10336dbdb11d68f33a1e296`)
  - `boards/Memory-6U-placed2.dsn` (SHA-256: `035f4a3bfc0dada3c877766a1389166a37a93c4eed283f451c915f8fcdbb0fc1`)
  - `boards/Registers.kicad_pcb` (SHA-256: `e7f1ee54142463434ecf569de45086a04df226e6069bf88b8027900d132c8e3d`)
