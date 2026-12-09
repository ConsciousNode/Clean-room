#!/usr/bin/env python3
"""Held-out corpus (never shown to the spec writer or builder): one page per category, same generator rules as the
public corpus (isolation of UA defaults, paint-only tint), different values and combinations."""
import os, sys, json
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
BASE = "html{font:16px/20px Arial,sans-serif;color:#000;background:#fff}[id]{background-color:rgba(40,80,200,.4)}"
T = "Pack my box with five dozen liquor jugs, then sphinx of black quartz, judge my vow."
P = {}
def page(cat, name, css, body):
    iso = '' if cat == 'defaults' else 'body{margin:8px}p{margin:16px 0}ul,ol{margin:16px 0;padding-left:40px}'
    P[f"{cat}/{name}"] = f"<!DOCTYPE html><html><head><style>{BASE}{iso}{css}</style></head><body>{body}</body></html>"
page('box','mixed','#a{width:333px;padding:7px 3px 11px;border:2px solid #000;border-left-width:9px;margin:5px 17px}#b{box-sizing:border-box;width:60%;padding:12px;border:3px solid #000;margin:0 auto}#c{max-width:90px;min-height:33px}', '<div id="a">a</div><div id="b">b</div><div id="c">'+T+'</div>')
page('margins','chain','#a{margin:30px 0 5px}#w{margin-top:12px}#i{margin-top:40px;height:5px}#e{margin:7px 0 50px}#z{height:5px;margin-top:-20px}', '<div id="a">a</div><div id="w"><div id="i"></div></div><div id="e"></div><div id="z"></div>')
page('floats','mix','#l{float:left;width:150px;height:50px}#r{float:right;width:150px;height:30px}#p{margin:0}#c{clear:right;height:5px}', f'<div id="l"></div><div id="r"></div><p id="p">{T} {T}</p><div id="c"></div>')
page('inline','blocks','.ib{display:inline-block;width:130px;height:25px;margin:3px}#w{width:420px;text-align:right}#q{width:220px;line-height:26px;margin:0}', '<div id="w"><span class="ib" id="i1"></span><span class="ib" id="i2"></span><span class="ib" id="i3"></span><span class="ib" id="i4"></span></div><p id="q">'+T+'</p>')
page('flex','combo','#r{display:flex;justify-content:space-evenly;align-items:flex-end;width:500px;height:60px}#a{width:50px;height:20px}#b{width:80px;height:40px}#c{flex:1 1 30px;height:10px}#col{display:flex;flex-direction:column;gap:6px;width:200px}#col>div{height:15px}', '<div id="r"><div id="a"></div><div id="b"></div><div id="c"></div></div><div id="col"><div id="k1"></div><div id="k2"></div></div>')
page('position','nested','#o{position:relative;margin:10px 30px;height:150px}#i{position:absolute;left:20%;top:25px;width:100px;height:40px}#j{position:relative;top:-10px;left:40px;width:60px;height:20px}#k{position:absolute;right:0;bottom:0;width:30px;height:30px}', '<div id="o"><div id="i"><div id="k"></div></div></div><div id="j"></div>')
page('cascade','order','div{height:8px}.x{width:120px}.x.y{width:220px}div#q{width:90px}.y{width:300px!important}#r{width:10px}', '<div id="p" class="x"></div><div id="q" class="x y"></div><div id="r" class="y"></div>')
page('values','mix','html{font-size:18px}#a{width:calc(30% + 2rem);height:calc(1em + 4px)}#b{--g:3;width:calc(var(--g) * 50px);height:1rem}#c{width:12.5vw;height:5vh}', '<div id="a"></div><div id="b"></div><div id="c"></div>')
page('overflow','clip','#a{height:25px;overflow:hidden;width:150px}#b{overflow:auto;width:300px}#f{float:right;width:80px;height:60px}#n{height:5px}', f'<div id="a">{T}</div><div id="b"><div id="f"></div></div><div id="n"></div>')
page('tables','widths','table{border-collapse:collapse;width:500px}td{padding:4px;height:18px}#c1{width:200px}', '<table id="t"><tr><td id="c1">x</td><td id="c2">y</td></tr><tr><td id="c3" colspan="2">z</td></tr></table>')
page('defaults','mixed-ua','', '<h4 id="h4">Heading 4</h4><p id="p">P</p><ul id="u"><li id="l">item</li></ul><h5 id="h5">H5</h5>')
page('grid','auto','#g{display:grid;grid-template-columns:80px auto 2fr;width:500px;gap:4px 8px;grid-auto-rows:minmax(20px,auto)}', '<div id="g"><div id="a">x</div><div id="b">wide-ish</div><div id="c"></div><div id="d"></div></div>')
page('text','sizes','#a{font-size:14px;line-height:22px;width:260px}#b{font-size:28px;line-height:1.2}#c{text-align:center;width:300px}', f'<div id="a">{T}</div><div id="b">Big line</div><div id="c">centred</div>')
for k, v in P.items():
    d = os.path.join(OUT, os.path.dirname(k)); os.makedirs(d, exist_ok=True); open(os.path.join(OUT, k + '.html'), 'w').write(v)
json.dump(sorted(P), open(os.path.join(OUT, 'index.json'), 'w'), indent=0); print(len(P), 'held-out pages')
