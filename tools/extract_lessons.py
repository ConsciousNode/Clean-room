#!/usr/bin/env python3
"""Phase 2: pull every audit finding out of the mined files into mining/LESSONS.csv.

Generated from the files, never typed from memory. Usage:
    python3 tools/extract_lessons.py <folder-of-clones> [extra-audit-files...]

One row per finding. A finding is a `###` heading, or a top-level numbered / bold-led bullet,
inside a findings-type section of an audit file (Findings, What doesn't, Still wrong, Not fixed,
Our side, Notes...). Classes come from keyword rules (CLASSES below) and are deliberately rough:
a row can carry several classes, and `unclassified` rows are listed so a person can read them.
`whose` is "spec/auditor" for rows under an "Our side" / spec-audit section, else ("builder").
`implied_rule` is left for phase 3; nothing in this script invents one.
"""
import csv, os, re, sys

FINDING_SECTION = re.compile(
    r"(finding|what doesn.?t|still wrong|gets wrong|not fixed|our side|spec audit|notes|"
    r"problems?|issues?|bugs?|what.s wrong|concerns?|fails?|failures?|small)", re.I)
SKIP_SECTION = re.compile(r"(what checks out|what holds up|fixed \(checked\)|genuinely good|files|"
                          r"what i ran|what was checked|verdict|playtest summary)", re.I)

CLASSES = [  # (class, regex) — order is irrelevant; a row gets every class that matches
    ("hang/timeout", r"\b(hang|hangs|hung|timeout|time[sd]? out|stall|freez|deadlock|infinite loop|never (returns|finishes))"),
    ("reproducibility", r"(reproduc|rebuild|byte.identical|determinis|sha|hash|same output|re-?run)"),
    ("report-overclaim", r"(report (says|claims)|claim|overstat|too strong|undisclosed|not disclosed|does more than)"),
    ("positive-control", r"(positive control|mutant|never fails|always passes|vacuous|can.t fail)"),
    ("stale-reference", r"(stale|frozen|outdated|old version|wrong version|out of date)"),
    ("real-browser-only", r"(real browser|chrom|firefox|safari|headless|only in the browser|on load)"),
    ("stand-in", r"(stand.in|placeholder|stub|mock|dummy)"),
    ("provenance", r"(provenance|licen[cs]|lifts|copied from|attribution)"),
    ("harness-special-casing", r"(engineered for the test|to satisfy|special.cas|test.only|games? the test|stamped)"),
    ("untested-claim", r"(untested|not tested|no test|without a test|never ran|not run)"),
    ("fake", r"(fake|faked|pretend|simulated result|hard.?coded result|canned|literal .?PASS)"),
    ("hard-coded", r"(hard.?coded|magic number|baked.in|literal value)"),
    ("leak", r"(leak|grows unbounded|memory grows)"),
    ("spec-gap", r"(spec (said|didn.t|did not|was silent|gap)|our side|ambigu|the spec)"),
    ("rule-violation", r"(rule violation|violates? (the|rule|spec)|breaks the rule|forbidden)"),
    ("content-thin", r"(thin|reskin|templates?|unobtainable|can.t be (completed|reached)|no player can)"),
    ("functional-bug", r"(\bbug\b|doesn.t|does not|can.t|cannot|isn.t|missing|broken|ignores?|wrong|keeps only|"
                       r"needs a key|never (registered|exercised|called)|fail(s|ed)?\b|FAIL|mismatch|off by|misses|flattened)"),
    ("doc-error", r"(\bdocs?\b|README|comment|ABI doc|status bar|DOC-GAP|\.md\b|banner|mislabel)"),
    ("test-coverage-gap", r"(coverage|test weakness|never exercise|only checks|exercised by|can.t see|oracle|"
                          r"compares .* exactly|timing.* specific|layout.specific)"),
    ("stats/inference", r"(\bCI\b|confidence|inconclusive|falsif|hypothes|baseline|p5|significan|seed \d)"),
    ("design-claim", r"(not a law|design choice|physical floor|clock domain|per.stage)"),
    ("advice/directive", r"(^fix to ask|^regenerate|^always |^count only|fix it in)"),
]
CLASS_RE = [(c, re.compile(r, re.I)) for c, r in CLASSES]

ITEM = re.compile(r"^(?:\d+[.)]\s+|[-*]\s+\*\*|\*\*\d)")


def project_and_round(path):
    parts = path.split(os.sep)
    project = parts[0] if len(parts) > 1 else "outside"
    name = os.path.splitext(os.path.basename(path))[0]
    m = re.search(r"(?:AUDIT|audit)[-_ ]?v?([\d.]+[a-z]?)", name) or \
        re.search(r"(?:round|delivery|v)[-_ ]?([\d.]+[a-z]?)", path, re.I)
    rnd = m.group(1).rstrip(".") if m else ""
    sub = [p for p in parts[1:-1] if p not in ("audit", "kehai", "deliveries", "audits")]
    if sub and not rnd:
        rnd = "/".join(sub)
    elif sub:
        rnd = "/".join(sub) + ":" + rnd
    return project, rnd


def findings(text):
    """Yield (section, title, body) for each finding in an audit."""
    section, keep = "", False
    cur = None
    for line in text.splitlines():
        h2 = re.match(r"^##\s+(.*)", line)
        h3 = re.match(r"^###\s+(.*)", line)
        if h2 and not line.startswith("###"):
            if cur: yield cur
            cur = None
            section = h2.group(1).strip()
            keep = bool(FINDING_SECTION.search(section)) and not SKIP_SECTION.search(section)
            if re.match(r"finding\s*\d", section, re.I):  # "## Finding 1: ..." is itself a finding
                cur = [section, section, []]
            continue
        if not keep:
            continue
        if h3:
            if cur: yield cur
            cur = [section, h3.group(1).strip(), []]
        elif ITEM.match(line) and not line.startswith(" "):
            if cur and cur[1] != cur[0] or (cur and cur[2]):
                yield cur
            title = re.sub(r"^(\d+[.)]\s+|[-*]\s+)", "", line).strip()
            cur = [section, title, []]
        elif cur is not None:
            cur[2].append(line)
    if cur: yield cur


def clean(s, n):
    s = re.sub(r"\s+", " ", s.replace("**", "").replace("`", "")).strip()
    return s if len(s) <= n else s[: n - 1] + "…"


def main():
    root = sys.argv[1]
    extra = sys.argv[2:]
    here = os.path.dirname(os.path.abspath(__file__))
    srcs = [l.rstrip("\n") for l in open(os.path.join(here, "..", "mining", "SOURCE-FILES.txt"))]
    audits = [(p, os.path.join(root, p)) for p in srcs if re.search(r"audit", p, re.I) and p.endswith(".md")]
    audits += [("outside/" + os.path.basename(p), p) for p in extra]
    rows, unclassified, seen, dups = [], 0, set(), 0
    for rel, full in audits:
        try:
            text = open(full, encoding="utf-8", errors="replace").read()
        except FileNotFoundError:
            print("missing:", rel, file=sys.stderr); continue
        project, rnd = project_and_round(rel)
        if rel.startswith("outside/"):
            project = os.path.splitext(os.path.basename(rel))[0]
        for section, title, body in findings(text):
            blob = title + " " + " ".join(body)
            key = re.sub(r"\W+", "", blob.lower())
            if key in seen:  # the same audit copied into two folders
                dups += 1; continue
            seen.add(key)
            whose = "spec/auditor" if re.search(r"our side|spec audit|doc.gap|spec gap", section + " " + title, re.I) \
                or re.search(r"(on me\b|my (prereg|spec|probe|criterion|earlier guess)|our (spec|side)|"
                             r"spec (was silent|didn.t say|never said)|the spec asked for .* but)", blob, re.I) \
                else ("builder")
            cls = [c for c, r in CLASS_RE if r.search(title if c == "advice/directive" else blob)]
            if not cls:
                cls, unclassified = ["unclassified"], unclassified + 1
            rows.append({
                "project": project, "round": rnd, "source": rel, "section": clean(section, 80),
                "finding": clean(title, 160), "detail": clean(" ".join(body), 400),
                "classes": ";".join(cls), "whose": whose, "implied_rule": "",
            })
    out = os.path.join(here, "..", "mining", "LESSONS.csv")
    with open(out, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader(); w.writerows(rows)
    # census
    from collections import Counter
    cc = Counter(c for r in rows for c in r["classes"].split(";"))
    print(f"{len(audits)} audit files, {len(rows)} findings ({dups} exact duplicates dropped), "
          f"{unclassified} unclassified")
    print(f"projects: {len(set(r['project'] for r in rows))}; whose=spec/auditor: "
          f"{sum(r['whose'] != 'builder' for r in rows)}")
    for c, n in cc.most_common():
        print(f"  {n:4d}  {c}")


if __name__ == "__main__":
    main()
