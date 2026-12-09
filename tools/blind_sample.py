#!/usr/bin/env python3
"""Draw a blind sample of hand-labelled defect rows for a second rater (no labels shown).
Seed fixed so the sample is reproducible: python3 tools/blind_sample.py > mining/2b/BLIND-SAMPLE.md"""
import csv, os, random
here = os.path.dirname(os.path.abspath(__file__))
rows = [r for r in csv.DictReader(open(os.path.join(here, "..", "mining", "LESSONS-2b.csv"), encoding="utf-8"))
        if r["kind_2b"] == "D"]
random.seed(20261208)
s = sorted(random.sample(rows, 40), key=lambda r: int(r["id"]))
print("# Blind sample for a second rater (40 defect rows, seed 20261208)\n")
print("For each row, write `id|CLASS[;CLASS]|whose` — primary class first. Vocabulary and meanings are in the")
print("docstring of `tools/merge_2b.py`. whose = builder / spec / auditor / shared. Don't look at LESSONS-2b.csv first.\n")
for r in s:
    print(f"**{r['id']}** · {r['project']} {r['round']}  \n{r['finding']}  \n_{r['detail'][:300]}_\n")
