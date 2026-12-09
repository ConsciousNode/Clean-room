# Faraday grader
Grades a build of MAXWELL-SPICE through the Faraday contract. Every component was first run on MAXWELL-SPICE v13
itself (through `v13_shim.js` in the browser and a Node shim inside `grade_pcb.js`) and passes there; results in
`../baseline/`. Each also has a positive control.

| Part | What | v13 baseline | Control |
|---|---|---|---|
| `analytic.js` | 14 closed-form checks (DC, KCL, RC, RLC f0, diode, Smith Γ, Johnson noise, zener, .MODEL, FDTD, thermal, microstrip, stripline, crosstalk) | 14/14 | voltages ×1.01 → A1, A3, A5 fail |
| `demos.js` + `../demos.json` | the 7 demo circuits vs v13's probe statistics | 13/13 | waveforms ×1.05 → 8/13 fail |
| `grade_pcb.js` + `ses_inject.js` | real Triton boards: parse counts, determinism, routing quality judged by v13's DRC, own-DRC agreement, SES round trip | 18/18 | copper shifted 3 mm → clean nets 34 → 0 |
| `grade_browser.py` | page health, 7 views, 7 demos, in-page bench, browser = Node | 16/16 | — |

Grader bugs found by the baseline runs and fixed before preregistration: DSN wiring section merged, not appended;
DSN `(unit)` vs SES resolution scale; lone-quote tokenizer; diode V_T stated (0.02585 V); SES wire order; view
bars for text panels; asynchronous bench row.
