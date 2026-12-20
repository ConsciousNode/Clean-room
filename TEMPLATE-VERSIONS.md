# Template versions

A version is frozen by recording the commit and the SHA-256 of `TEMPLATE.md` at that commit. A run's spec is
written from exactly that text; changes go into the next version.

| Version | Frozen | Commit | TEMPLATE.md SHA-256 | Tested by |
|---|---|---|---|---|
| v0 | 2026-12-08 21:12 ET | 4c84063 | `30703574977da924ecc30fd102a2d6290cec5aef66a830f411e0afcd7ceef009` | Wilson (run 1; PREREG-WILSON.md) |

Check: `git show 4c84063:TEMPLATE.md | sha256sum`
| v1 | 2026-12-08 22:50 ET | 04bd04d | `492b91c8ab169577824eb99181d0858eb6f27c03cb2bb9c1465b0ecdc34986eb` | Faraday (run 2: MAXWELL-SPICE v13, Gemini Hydrogen; PREREG-FARADAY.md) — NOT COMPLETE |
| v2 | 2026-12-09 01:35 ET | 6c05623 | `adea14efc9c61b4db24c091540bf547e373e1e9eb6fadfcd1432bbe781d909ef` | Umbra (run 3: clean-room Vanta, black-box spec by Ren, builder Gemini Neon, judged by Chromium; PREREG-UMBRA.md) — **COMPLETE** |
| v3 | 2026-12-19 21:17 ET | 76fcfe8 | `cfe5e6372863c7ac559d7d27b36ad4363f55ebb87dd9d883146eb2fc765f01e8` | untested (changes from field-trials/FIELD-TRIALS-1.md) |
