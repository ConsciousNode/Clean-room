#!/usr/bin/env python3
"""Phase 2b: merge Kehai's hand labels (mining/2b/labels-*.txt) into mining/LESSONS-2b.csv,
print the hand census, and measure how often the phase-2 keyword classes agreed with the hand reading.

Hand vocabulary (one or more per row; first = primary):
  BUG        the build does the wrong thing
  STUB       a part the spec asked to be real is simulated / done in a shortcut (JS instead of gates, replayed trace)
  RIGGED     behavior shaped to satisfy a test or a story (planted signatures, scripted 'discoveries', test-mode code)
  WEAK-TEST  a test or control that can't fail, tests the wrong thing, or misses coverage
  OVERCLAIM  REPORT/README says more than the evidence, or leaves out something it should disclose
  REPRO      numbers can't be regenerated from what was delivered (stale results, missing tools, wrong hash)
  DOC        stale or wrong labels, docs, comments, banners
  HARDCODE   a value that should be measured or configurable is fixed (timestamps, sandbox paths, badges)
  ENV        works only in one environment, or fails only in a real browser / real hardware
  RULE       breaks an explicit studio rule (private memory writes, copied reference code, undeclared deviation)
  THIN       scope or content short of the spec
  STATS      statistics or inference read wrong (CI, 'refuted' from inconclusive, one-point sweeps)
  LEAK       train/test contamination, secrets that aren't secret
  DESIGN     an architectural limit stated as a law, or a design risk
  SPEC       the spec (ours) was silent, ambiguous or wrong
  PROV       provenance of copied material
  NOTE       not a defect (result, accepted fix, disclosed limit)
whose: builder / spec / auditor / shared.  kind: D defect, N note, C container or fix-directive (excluded).
"""
import csv, glob, os
from collections import Counter

here = os.path.dirname(os.path.abspath(__file__))
mine = os.path.join(here, "..", "mining")
labels = {}
for f in sorted(glob.glob(os.path.join(mine, "2b", "labels-*.txt"))):
    for line in open(f):
        if line.startswith("#") or not line.strip():
            continue
        i, cls, whose, kind = line.strip().split("|")
        labels[int(i)] = (cls, whose, kind)

rows = list(csv.DictReader(open(os.path.join(mine, "LESSONS.csv"), encoding="utf-8")))
assert len(rows) == len(labels) == max(labels) + 1, (len(rows), len(labels))

MAP = {"functional-bug": "BUG", "reproducibility": "REPRO", "report-overclaim": "OVERCLAIM",
       "positive-control": "WEAK-TEST", "test-coverage-gap": "WEAK-TEST", "untested-claim": "WEAK-TEST",
       "harness-special-casing": "RIGGED", "fake": "RIGGED", "hard-coded": "HARDCODE", "stand-in": "STUB",
       "stale-reference": "DOC", "doc-error": "DOC", "spec-gap": "SPEC", "real-browser-only": "ENV",
       "provenance": "PROV", "content-thin": "THIN", "stats/inference": "STATS", "design-claim": "DESIGN",
       "rule-violation": "RULE"}

out, prim, anyc, whose_c, kinds = [], Counter(), Counter(), Counter(), Counter()
agree = tot = 0
for i, r in enumerate(rows):
    cls, whose, kind = labels[i]
    r = dict(id=i, **r, classes_2b=cls, whose_2b=whose, kind_2b=kind)
    out.append(r)
    kinds[kind] += 1
    if kind != "D":
        continue
    cl = cls.split(";")
    prim[cl[0]] += 1
    for c in cl:
        anyc[c] += 1
    whose_c[whose] += 1
    script = {MAP.get(c) for c in r["classes"].split(";")}
    tot += 1
    agree += cl[0] in script

with open(os.path.join(mine, "LESSONS-2b.csv"), "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(out[0].keys()))
    w.writeheader(); w.writerows(out)

print(f"rows {len(rows)}: defects {kinds['D']}, notes {kinds['N']}, containers/directives {kinds['C']}")
print(f"whose (defects): " + ", ".join(f"{k} {v}" for k, v in whose_c.most_common()))
print(f"keyword classifier contained the hand primary class on {agree}/{tot} defects ({100*agree/tot:.0f}%)")
print("\nclass      primary  any-mention")
for c, n in anyc.most_common():
    print(f"  {c:10s} {prim[c]:5d}  {n:5d}")
