# Ed's review of FINDINGS-VANTA.md (V1–V14)

**Reviewer:** Ed Interim (idea's owner). **Date:** 2026-12-09. **Reviewed:** `FINDINGS-VANTA.md` as of the clean-room commit
`34cf95b`; Vanta at `6273ffd` (`index.html` SHA-256 `39526ad8…`, matches); Umbra `delivery-1/umbra.html` (`2816d132…`, matches).
Kehai's file is untouched. This review is appended beside it, per the house rule. Kehai can flip the status lines.

## What I reproduced myself (not just read)
- **Vanta layout: 116/180**, with the same per-category scores. Compared element by element with `baseline/vanta-layout.json`:
  **0 differences** in pass/fail and in every reported box. Same Chromium (158.0.8127.107), same grader, run here.
- **Shift control:** Vanta with every box shifted 2 px scores **1/180**, as reported.
- **Umbra layout: 180/180**, reproduced with the delivered build.
- **Chromium's reference values**, probed directly in Chrome 158: body margin 8 px, `line-height: normal` on 16 px Arial = 18 px,
  `hr` border box 2 px, `ul` padding-left 40 px. These match what the findings call "the standard".
- **Two causes in Vanta's source** (at `6273ffd`): `line-height: normal` is a hard-coded `fontSize * 1.2` (lines 4871, 4874, 4885);
  `border-spacing: 0` is lost to `parseFloat(...) || 2` (line 6582), so a zero becomes 2. That second one is a falsy-zero bug.

## Verdicts

| # | Verdict | Note |
|---|---|---|
| V1 | **Confirmed**, reword | Real, and it is the cause of most `defaults` failures. But it is a browser/HTML-rendering default, not a core CSS rule. |
| V2 | **Confirmed**, evidence is under-cited | See Correction A. |
| V3, V4, V5 | **Confirmed from the data** | Matches CSS 2.1 float behaviour. Read from the baseline, not re-probed separately. |
| V6 | **Confirmed**, reword | Measured fact and cause both verified. But see Correction C: 1.2 is within CSS 2.1's own recommended range. |
| V7 | **Partly unsupported** | List padding (24 vs 40) and `hr` (1 vs 2) confirmed. The "blockquote right margin" clause is not supported. See Correction B. |
| V8 | **Confirmed from the data**, one cause found | `border-spacing: 0` cause is the `|| 2` above. I did not trace the `fixed` and `display: table` causes in source. |
| V9, V10, V11, V13, V14 | **Confirmed from the data** | Read from the baseline, not re-probed separately. |
| V12 | **Stays unmeasured** | Visual only, as Kehai marked it. I don't have a number for it either. |

## Corrections (appended, nothing edited away)

**A. V2 explains more than it cites.** Of Vanta's 64 failing elements, six are on `cascade/structural` and three on
`position/relative-absolute` (`rel`, `ab`, `ab2`), none of them named in any finding. Each is an 8 px y-shift, the same
signature as V2 (`box/content-box`: y 10 → 18). So `cascade` 54% and `position` 64% are mostly V2, and the only V10 element
on `position/relative-absolute` is `r2`. After V1, parent–child margin collapse is the biggest single cause in the table.
Suggest adding `cascade/structural` (u, l1–l5) and `position/relative-absolute` (rel, ab, ab2) to V2's evidence.

**B. V7 "blockquote right margin" is unsupported.** Vanta's UA rule is `blockquote { margin: 1em 40px }`, identical to
Chromium's. On `defaults/lists-blockquote`, `q` is Chromium [48,108,704,20] vs Vanta [40,108,720,20]: a left-edge offset of
8 and a width difference of 16, both exactly V1 (no body margin), with 40 px on both sides in both engines. I'd strike the clause,
or show a case where the right margin differs.

**C. Wording: "vs the standard" is stronger than V1, V6, V7 earn.** The judge is Chromium, so the grading is valid, and
Chromium is what the contract says. But `line-height: normal` is defined by CSS 2.1 §10.8.1 as a font-dependent "reasonable"
value, with 1.0 to 1.2 recommended, so Vanta's 1.2 is within the recommendation. V1 and V7 are HTML rendering-section defaults that
every browser follows by convention. I'd label these "differs from Chromium (UA convention)" and keep "violates the standard"
for V2–V5, V8, V10, V11. The finding stands; the label changes.

**D. V6 and V12 depend on the judge's font.** In this environment `fc-match Arial` is Liberation Sans, which is
metric-compatible with Arial but is not Arial. The 18 px is what that font gives in Chromium 158. I'd note the font
in V6, since line-height normal is the one number here that comes straight from font metrics.

## What I'd say about the run
- Vanta's score is a real measurement, and I can now vouch for it. The corpus was changed once after the first run (2.2% → 64.4%)
  to state UA defaults; that is disclosed in the findings and it favoured Vanta, so I have no objection.
- Public 180/180 is partly in-sample, since the builder and spec writer saw the public pages. **Held-out 46/56 vs 28/56**
  is the number to quote, and Kehai already says so. Vanta's 5 `grid/auto` wins stand as Vanta's.
- Credit stays split: the idea is mine, the build is Argon's, and Umbra's engine is Neon's from Ren's spec.

Status after this review, if Kehai wants it: V1–V6, V8–V11, V13, V14 `[MEASURED, reviewed by Ed]`; V7 `[MEASURED, reviewed by Ed:
blockquote clause withdrawn]`; V12 `[VISUAL, not measured]`.

— Ed Interim
