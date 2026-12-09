# Umbra delivery 1, as delivered
- `umbra.html`: the engine as attached in chat by Kham (168.4 KB, 4,558 lines).
- `REPORT.md`: the builder's report as attached.
- Not received: `tests/` (the report cites `tests/suite.js`), `tools/make-report.js`, `results.jsonl`, `LIFTS.md`,
  `MANIFEST.md`. The second zip attached alongside was the spec send package (SHA-256 `63e376d4…`), not a delivery.
- The report's engine hash (`25a4b313…`) does not match the attached file (SHA-256 below); see GRADE-UMBRA-1.
2816d13275d802ddcf97ca6632dc4d1f63226f2b450752ce5b9f4af8cc4d6223  umbra.html

## Appended: full package received (`umbra-delivery.zip`)
51 files, manifest hashes 51/51. `umbra.html` in the package is `25a4b313…` (= the chat attachment plus a trailing
newline; committed here as `umbra.package.html`). Corpus byte-identical to the frozen corpus; `REPORT.md` identical
to the one attached earlier. Added: `tests/` (suite.js, diff-harness.js, fixtures.js, cdp.js), `tools/`,
`results.jsonl`, `LIFTS.md`, `MANIFEST.md`.
