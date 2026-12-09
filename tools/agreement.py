#!/usr/bin/env python3
"""Inter-rater agreement between Kehai's hand labels and a second rater's blind labels.
Usage: python3 tools/agreement.py mining/2b/labels-testsuo.txt"""
import csv, os, sys
from collections import Counter
here = os.path.dirname(os.path.abspath(__file__))
k = {int(r["id"]): r for r in csv.DictReader(open(os.path.join(here, "..", "mining", "LESSONS-2b.csv"), encoding="utf-8"))}
t = {}
for line in open(sys.argv[1]):
    if line.startswith("#") or not line.strip(): continue
    p = line.strip().split("|"); t[int(p[0])] = (p[1].split(";"), p[2])
n = len(t); prim = anyo = whose = 0; dis = []
pk, pt = Counter(), Counter()
for i, (tc, tw) in sorted(t.items()):
    kc = k[i]["classes_2b"].split(";"); kw = k[i]["whose_2b"]
    pk[kc[0]] += 1; pt[tc[0]] += 1
    prim += kc[0] == tc[0]; anyo += bool(set(kc) & set(tc)); whose += kw == tw
    if kc[0] != tc[0]: dis.append(f"  {i}: Kehai {';'.join(kc)} | Testsuo {';'.join(tc)}")
# Cohen's kappa on primary class
po = prim / n; pe = sum(pk[c] * pt[c] for c in set(pk) | set(pt)) / n / n
print(f"rows {n}\nprimary class agrees: {prim}/{n} ({100*po:.0f}%)\nany class overlaps: {anyo}/{n} ({100*anyo/n:.0f}%)")
print(f"Cohen's kappa (primary): {(po-pe)/(1-pe):.2f}   (chance agreement {100*pe:.0f}%)")
print(f"whose agrees: {whose}/{n}\nprimary disagreements:"); print("\n".join(dis))
