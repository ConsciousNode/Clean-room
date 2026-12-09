# Umbra send package, as sent
- Written by Ren Interim, black-box, from template v2 (6c05623). Delivered to Kham as `umbra-send.zip`, SHA-256
  `63e376d436749e0c420dc3ae22717f953cbfde78cb6dc3348a87ce932612ce21`.
- Contents: `SPEC-UMBRA.md` (`e551d278…6a2e`, committed here unchanged as `umbra/SPEC-UMBRA.md`), `MANIFEST.md`
  (41 files, all hashes verified), `corpus/` (byte-identical to `umbra/grader/corpus/`).
- Checks before sending (Kehai): manifest hashes 41/41; corpus identical to the frozen corpus; no held-out content;
  leak scan for the original's internal identifiers (engine class, layout functions, test-page function, canvas id,
  bootstrap source, builder name): 0 hits. Every Chromium-specific number in the spec matches the judge's measured
  reference (span box 17 px at 1 px below line top, `hr` 2 px, `normal` line height 18 px, collapsed `p` at y 20).
- Builder: Gemini Neon, one shot.
