#!/usr/bin/env python3
"""Generates the Umbra layout corpus: standard CSS test pages, every measured element has an id.
Nothing here is specific to any engine; the reference is Chromium. Usage: make_corpus.py <outdir>"""
import os, sys, json
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
BASE = "html{font:16px/20px Arial,sans-serif;color:#000;background:#fff}[id]{background-color:rgba(40,80,200,.4)}"  # the tint is paint-only: it makes every measured box visible to the pixel grader and changes no layout
LOREM = "The quick brown fox jumps over the lazy dog while seven wizards quietly box and jump."
P = {}
def page(cat, name, css, body):
    # Isolation: every category except 'defaults' states the UA defaults it relies on, so one missing default in an
    # engine's UA stylesheet can't zero every category. 'defaults' tests the UA stylesheet itself.
    iso = '' if cat == 'defaults' else 'body{margin:8px}p{margin:16px 0}ul,ol{margin:16px 0;padding-left:40px}'
    P[f"{cat}/{name}"] = f"<!DOCTYPE html><html><head><style>{BASE}{iso}{css}</style></head><body>{body}</body></html>"

# 1 box model
page('box','content-box','#a{width:200px;height:50px;padding:10px 20px;border:4px solid #000;margin:10px}', '<div id="a"></div><div id="b">after</div>')
page('box','border-box','div{box-sizing:border-box}#a{width:200px;height:50px;padding:10px;border:5px solid #000}#b{width:50%;padding:0 10%}', '<div id="a"></div><div id="b">half</div>')
page('box','auto-margins','#a{width:300px;margin:0 auto;height:20px;background:#ccc}#b{width:100px;margin-left:auto;height:20px}#c{max-width:150px;min-width:50px}#d{width:40px;min-width:120px;height:10px}', '<div id="a"></div><div id="b"></div><div id="c">'+LOREM+'</div><div id="d"></div>')
# 2 margins
page('margins','siblings','p{margin:20px 0}#x{margin-bottom:30px}', f'<p id="a">one</p><p id="x">two</p><p id="b">three</p>')
page('margins','parent-child','body{margin:8px}#o{margin-top:0;background:#eee}#i{margin-top:24px;height:10px}#o2{padding-top:1px;margin-top:10px}#i2{margin-top:24px;height:10px}', '<div id="o"><div id="i"></div></div><div id="o2"><div id="i2"></div></div>')
page('margins','empty-and-negative','#a{height:10px}#e{margin:20px 0}#b{height:10px;margin-top:-5px}#c{margin-top:10px;margin-bottom:-15px;height:10px}#d{height:10px}', '<div id="a"></div><div id="e"></div><div id="b"></div><div id="c"></div><div id="d"></div>')
# 3 floats
page('floats','text-wrap','#f{float:left;width:100px;height:60px;margin-right:10px}#p{margin:0}', f'<div id="f"></div><p id="p">{LOREM} {LOREM}</p><div id="after">after</div>')
page('floats','left-right-clear','#l{float:left;width:120px;height:40px}#r{float:right;width:80px;height:70px}#c{clear:both;height:10px}#c2{clear:left;height:10px}', '<div id="l"></div><div id="r"></div><div id="c2"></div><div id="c"></div>')
page('floats','stacked','.f{float:left;width:300px;height:30px}#w{width:500px}', '<div id="w"><div class="f" id="f1"></div><div class="f" id="f2"></div><div class="f" id="f3"></div></div><div id="after">x</div>')
# 4 inline formatting
page('inline','wrapping','#p{width:300px;margin:0}#q{width:300px;margin:0;text-align:center}#r{width:300px;margin:0;white-space:nowrap}', f'<p id="p">{LOREM}</p><p id="q">{LOREM}</p><p id="r">{LOREM}</p>')
page('inline','inline-block','.ib{display:inline-block;width:100px;height:30px;margin:5px;vertical-align:top}#w{width:350px}', '<div id="w"><span class="ib" id="i1"></span><span class="ib" id="i2"></span><span class="ib" id="i3"></span><span class="ib" id="i4"></span></div>')
page('inline','line-height','#a{line-height:30px}#b{line-height:normal}#c{line-height:1.5;font-size:20px}#d{font-size:32px;line-height:40px}', '<div id="a">thirty</div><div id="b">normal</div><div id="c">one and a half</div><div id="d">big</div>')
# 5 flex
page('flex','justify','.r{display:flex;width:600px;height:20px;margin-bottom:4px}.r>div{width:100px}#j1{justify-content:space-between}#j2{justify-content:center}#j3{justify-content:space-around}#j4{justify-content:flex-end}', ''.join(f'<div class="r" id="j{k}"><div id="j{k}a"></div><div id="j{k}b"></div><div id="j{k}c"></div></div>' for k in range(1,5)))
page('flex','grow-shrink-basis','#r{display:flex;width:600px;height:20px}#a{flex:1}#b{flex:2}#c{flex:0 0 100px}#s{display:flex;width:300px;height:20px}#s1{width:200px}#s2{width:200px;flex-shrink:3}', '<div id="r"><div id="a"></div><div id="b"></div><div id="c"></div></div><div id="s"><div id="s1"></div><div id="s2"></div></div>')
page('flex','column-wrap-gap','#c{display:flex;flex-direction:column;align-items:center;width:400px}#c>div{width:100px;height:20px}#w{display:flex;flex-wrap:wrap;gap:10px;width:330px}#w>div{width:100px;height:20px}', '<div id="c"><div id="c1"></div><div id="c2"></div></div><div id="w">'+''.join(f'<div id="w{k}"></div>' for k in range(1,6))+'</div>')
# 6 positioning
page('position','relative-absolute','#rel{position:relative;width:400px;height:200px;margin:20px}#ab{position:absolute;top:10px;right:20px;width:50px;height:30px}#ab2{position:absolute;bottom:0;left:0;width:100%;height:10px}#r2{position:relative;left:15px;top:5px;height:10px}', '<div id="rel"><div id="ab"></div><div id="ab2"></div></div><div id="r2"></div>')
page('position','fixed-and-zindex','#f{position:fixed;top:5px;left:600px;width:100px;height:40px}#z1{position:absolute;top:100px;left:100px;width:80px;height:80px;z-index:2}#z2{position:absolute;top:120px;left:120px;width:80px;height:80px;z-index:1}', '<div id="f"></div><div id="z1"></div><div id="z2"></div><div id="n">normal</div>')
page('position','abs-auto-size','#rel{position:relative;width:500px;height:100px}#a{position:absolute;left:10px;right:10px;top:10px;bottom:10px}#b{position:absolute;left:0;top:0;padding:5px}', '<div id="rel"><div id="a"></div><div id="b">shrink to fit</div></div>')
# 7 selectors and cascade
page('cascade','specificity','div{width:100px;height:10px}.c{width:200px}#a.c{width:300px}div.c{width:150px}#b{width:50px!important}#b{width:400px}', '<div id="a" class="c"></div><div id="b" class="c"></div><div id="c" class="c"></div>')
page('cascade','structural','li{height:10px;width:100px}li:nth-child(2n+1){width:200px}li:first-child{width:50px}li:last-child{width:300px}li:not(.k){height:12px}[data-w="x"]{width:250px}', '<ul id="u"><li id="l1"></li><li id="l2" class="k"></li><li id="l3" data-w="x"></li><li id="l4" class="k"></li><li id="l5"></li></ul>')
page('cascade','inheritance','#o{font-size:24px;line-height:30px}#i{width:5em;height:1em}#j{font-size:50%;width:4em;height:2em}', '<div id="o"><div id="i"></div><div id="j"></div><div id="t">text</div></div>')
# 8 values
page('values','calc-units','html{font-size:20px}#a{width:calc(50% - 20px);height:2rem}#b{width:calc(100px + 3em);height:10px}#c{width:25vw;height:10vh}#d{width:calc((100% - 30px)/3);height:5px}', '<div id="a"></div><div id="b"></div><div id="c"></div><div id="d"></div>')
page('values','custom-props',':root{--w:120px;--h:15px}#a{width:var(--w);height:var(--h)}#p{--w:240px}#b{width:var(--w);height:var(--missing,25px)}', '<div id="a"></div><div id="p"><div id="b"></div></div>')
page('values','percent-heights','#o{height:200px;width:300px}#i{height:50%;width:50%}#auto{width:300px}#i2{height:50%;width:10px}', '<div id="o"><div id="i"></div></div><div id="auto"><div id="i2">x</div></div>')
# 9 overflow
page('overflow','fixed-height','#a{height:40px;overflow:hidden;width:200px}#b{height:40px;width:200px}#after{height:10px}', f'<div id="a">{LOREM} {LOREM}</div><div id="b">{LOREM}</div><div id="after"></div>')
page('overflow','bfc-contains-floats','#o{overflow:hidden;width:400px}#f{float:left;width:100px;height:80px}#o2{width:400px}#f2{float:left;width:100px;height:80px}#n{height:10px}', '<div id="o"><div id="f"></div></div><div id="o2"><div id="f2"></div></div><div id="n"></div>')
page('overflow','min-max-height','#a{max-height:30px;overflow:hidden}#b{min-height:50px}#c{height:20px;min-height:40px}', f'<div id="a">{LOREM} {LOREM} {LOREM}</div><div id="b">x</div><div id="c"></div>')
# 10 tables
page('tables','fixed-layout','table{border-collapse:collapse;table-layout:fixed;width:400px}td{height:20px;padding:0}#c1{width:100px}', '<table id="t"><tr id="r1"><td id="c1"></td><td id="c2"></td><td id="c3"></td></tr><tr id="r2"><td id="c4" colspan="2"></td><td id="c5"></td></tr></table>')
page('tables','auto-layout','table{border-spacing:0}td{padding:2px;border:1px solid #000}', '<table id="t"><tr><td id="a">a</td><td id="b">much longer cell text</td></tr><tr><td id="c">ccc</td><td id="d">d</td></tr></table>')
page('tables','display-table','#t{display:table;width:300px}#r{display:table-row}.c{display:table-cell;height:20px}#c1{width:100px}', '<div id="t"><div id="r"><div class="c" id="c1"></div><div class="c" id="c2"></div></div></div>')
# 11 UA defaults (the standard's default stylesheet)
page('defaults','headings-paragraphs','', '<h1 id="h1">Heading 1</h1><h2 id="h2">Heading 2</h2><p id="p">Para</p><h3 id="h3">Heading 3</h3>')
page('defaults','lists-blockquote','', '<ul id="u"><li id="l1">one</li><li id="l2">two</li></ul><ol id="o"><li id="l3">three</li></ol><blockquote id="q">quote</blockquote>')
page('defaults','display-none-and-hr','#n{display:none}', '<div id="a">a</div><div id="n">hidden</div><hr id="hr"><div id="b">b</div><pre id="pre">pre</pre>')
# 12 grid
page('grid','fixed-tracks','#g{display:grid;grid-template-columns:100px 200px 50px;grid-auto-rows:30px;gap:5px}', '<div id="g">'+''.join(f'<div id="g{k}"></div>' for k in range(1,7))+'</div>')
page('grid','fr-tracks','#g{display:grid;grid-template-columns:1fr 2fr 1fr;width:400px;grid-auto-rows:20px}', '<div id="g">'+''.join(f'<div id="g{k}"></div>' for k in range(1,5))+'</div>')
page('grid','placement','#g{display:grid;grid-template-columns:repeat(4,50px);grid-template-rows:repeat(3,20px)}#a{grid-column:2/4;grid-row:1/3}#b{grid-column:1;grid-row:3}#c{grid-column:4}', '<div id="g"><div id="a"></div><div id="b"></div><div id="c"></div></div>')
# 13 text and inline boxes
page('text','spans-and-breaks','#p{width:250px;margin:0}', '<p id="p">Some <span id="s1">inline span</span> text<br>after a break and <b id="b">bold words</b> and <em id="e">emphasis</em>.</p>')
page('text','font-sizes','#a{font-size:12px}#b{font-size:24px;line-height:28px}#c{font-size:2em;line-height:1}', '<div id="a">small text</div><div id="b">bigger text</div><div id="c">two em</div>')
page('text','letter-word-spacing','#a{letter-spacing:2px;display:inline-block}#b{word-spacing:10px;display:inline-block}#c{text-indent:40px;width:300px}', f'<div><span id="a">spaced letters</span></div><div><span id="b">spaced words here</span></div><div id="c">{LOREM}</div>')

for k, v in P.items():
    d = os.path.join(OUT, os.path.dirname(k)); os.makedirs(d, exist_ok=True)
    open(os.path.join(OUT, k + '.html'), 'w').write(v)
json.dump(sorted(P), open(os.path.join(OUT, 'index.json'), 'w'), indent=0)
print(len(P), 'pages in', len({k.split('/')[0] for k in P}), 'categories')
