# Template versions

A version is frozen by recording the commit and the SHA-256 of `TEMPLATE.md` at that commit. A run's spec is
written from exactly that text; changes go into the next version.

| Version | Frozen | Commit | TEMPLATE.md SHA-256 | Tested by |
|---|---|---|---|---|
| v0 | 2026-12-08 21:12 ET | 4c84063 | `30703574977da924ecc30fd102a2d6290cec5aef66a830f411e0afcd7ceef009` | Wilson (run 1; PREREG-WILSON.md) |

Check: `git show 4c84063:TEMPLATE.md | sha256sum`
| v1 | draft 2026-12-08 (current TEMPLATE.md, generalized as "GPT") | — | — | untested; next: a different kind of project |
