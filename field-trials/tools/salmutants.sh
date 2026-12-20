#!/bin/bash
# Paths are absolute to the auditor workspace (/home/claude/...); edit SRC and the clone paths to rerun elsewhere.
# Provenance: Kehai Interim, 2026-12-19, MIT. Mutation check of The Sal Volcano delivery/v2's own suite.
# Each mutant runs in a fresh copy; the delivery is never edited.
SRC=/home/claude/consciousnode/the-sal-volcano/delivery/v2
run(){ name="$1"; shift; d=$(mktemp -d); cp -r $SRC/. $d/; ( cd $d && eval "$@" ) ; r=$(cd $d && python3 -I -m pytest -q -p no:cacheprovider test_sal_volcano.py 2>&1 | grep -E "^FAILED|passed|failed" | tr "\n" " "); echo "$name => $r"; rm -rf $d; }
run "BASELINE (unmutated)" "true"
run "M-ext: external <script src> in Eruption" "sed -i '0,/<script id=\"salVolcanoData\"/s//<script src=\"https:\/\/x.example\/a.js\"><\/script><script id=\"salVolcanoData\"/' eruption.py"
run "M-tooth: audit reports no reversals" "sed -i 's/\"reversals_where_sal_loses_rank_1\": reversals,/\"reversals_where_sal_loses_rank_1\": [],/' ash_audit.py"
run "M-drift: Sal S1 punishments 5->25, receipt untouched" "python3 -c \"import json;p='data/jokers_facts.json';d=json.load(open(p));d['seasons_wiki_s1_s10e17'][0]['sal']=25;json.dump(d,open(p,'w'),indent=2)\""
run "CONTROL-honest: advocacy weights shrunk (Sal mostly signal)" "sed -i 's/\"C2_volcanic_etymology\": 500/\"C2_volcanic_etymology\": 5/; s/\"C3_pizza_delivery\": 250/\"C3_pizza_delivery\": 2/; s/\"C3_food_podcast\": 200/\"C3_food_podcast\": 2/; s/\"C4_phobia_per_unit\": 120/\"C4_phobia_per_unit\": 1/; s/\"C5_identity_eruption_per_unit\": 80/\"C5_identity_eruption_per_unit\": 1/' magma.py"
run "M-drift-small: Sal S1 punishments 5->6, receipt untouched" "python3 -c \"import json;p='data/jokers_facts.json';d=json.load(open(p));d['seasons_wiki_s1_s10e17'][0]['sal']=6;json.dump(d,open(p,'w'),indent=2)\""
