# Provenance: Kehai Interim, 2026-12-19, MIT. Scan specs and reports for GPT v2 markers (case-insensitive regex).
import re,sys,glob,os,json
SPEC={
 'verbatim_leave_failing': r"say so in REPORT\.md and leave it failing",
 'verbatim_no_test_no_claim': r"Don.t describe anything as working unless a test exercises it",
 'icant_allowed': r"\"?I can.t\"? is (an )?allowed",
 'standin_label': r"STAND-IN",
 'numbered_reqs': r"\bM1\b",
 'mutants': r"mutant",
 'lifts_md': r"LIFTS\.md",
 'manifest_sha': r"MANIFEST\.md|SHA-256",
 'package_every_turn': r"Package what you have",
 'failures_first': r"failures? (come )?first",
 'claim_labels': r"\[MEASURED\]|MEASURED",
 'real_environment': r"real browser|real input|real environment|headless",
 'forbidden_section': r"Forbidden|forbidden",
 'instruments_not_results': r"instruments?, not results|build the thing that measures|ask for instruments",
 'self_checked': r"SELF-CHECKED",
 'not_measured': r"not measured",
 'cites_template': r"General Purpose Template|\bGPT\b|TEMPLATE\.md|adea14",
}
REP={
 'failures_first_section': r"^#+ .*(fail|gap)",
 'measured_labels': r"\[MEASURED\]",
 'other_labels': r"\[(ESTIMATE|PRIOR|DERIVED|SELF-CHECKED)",
 'untested_marked': r"\buntested\b",
 'standin_declared': r"STAND-IN",
 'mutant_reported': r"mutant",
 'env_named': r"Chrom|Node|Python|browser|headless",
}
def scan(path,pats):
    t=open(path,encoding='utf-8',errors='replace').read()
    t=re.sub(r'\n\s*>\s*',' ',t); t=re.sub(r'[ \t]*\n[ \t]*(?!#)',' ',t) if pats is SPEC else t; t=re.sub(r'[ \t]+',' ',t)
    return {k:len(re.findall(p,t,re.I|re.M)) for k,p in pats.items()}
out={}
for label,paths,pats in json.loads(sys.argv[1]):
    for p in paths:
        for f in sorted(glob.glob(p)): out[label+' :: '+os.path.relpath(f,'/home/claude')]=scan(f,SPEC if pats=='spec' else REP)
json.dump(out,open('/home/claude/gptcmp/scan.json','w'),indent=1)
keys=None
for f,r in out.items():
    print(f); print('   '+'  '.join(f"{k}={v}" for k,v in r.items()))
