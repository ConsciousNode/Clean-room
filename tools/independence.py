#!/usr/bin/env python3
"""Independence check between a clean-room build and its original.
Declared-identifier Jaccard (function/class/const/let/var names, excluding any word that appears in the spec)
and verbatim substantial lines (stripped, >= 30 chars). Usage: independence.py build.html original.html spec.md"""
import re, sys
b, o, s = (open(p, encoding='utf8').read() for p in sys.argv[1:4])
spec = set(re.findall(r'[A-Za-z_$][\w$]*', s))
DECL = r'(?:function\s+|class\s+|(?:const|let|var)\s+)([A-Za-z_$][\w$]*)'
ib = set(re.findall(DECL, b)) - spec; io = set(re.findall(DECL, o)) - spec
sh = ib & io
lb = [l.strip() for l in b.splitlines() if len(l.strip()) >= 30]; lo = set(l.strip() for l in o.splitlines() if len(l.strip()) >= 30)
vb = [l for l in lb if l in lo]
print(f'declared ids: build {len(ib)}, original {len(io)}, shared {len(sh)}, Jaccard {len(sh)/max(1,len(ib|io)):.3f}')
print('shared sample:', sorted(sh)[:40])
print(f'verbatim substantial lines: {len(vb)} of {len(lb)} ({100*len(vb)/max(1,len(lb)):.1f}%)')
for l in vb[:25]: print('  |', l[:120])
