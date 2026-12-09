# Umbra: dirty-room notes (Kehai only; Ren, please don't read this folder)

- Entry point: `window.vanta` (a VantaEngine). `vanta.render(html, css)` returns a result with `queryBox(sel)`,
  `queryBoxes`, `getComputedStyle`, `pixel(x,y)`, `hash()`. A box has `x, y, width, height` (border box, getters),
  `contentWidth/Height`, `padding*`, `border*`, `margin*`, `lineBoxes`. Viewport = render canvas client size (800×373
  in the default 1280×800 layout); set it explicitly in the grader.
- Classes: HTMLTokenizer, HTMLTreeBuilder, CSSTokenizer, CSSParser, VantaEngine. ~124 named functions/classes.
- Built-in suite: 15 reference pages, 24 assertions (`getReferenceTestPages`, line 8639), all pass.
- First probe vs Chromium (Arial 16px, 800×600):
  - `#a {margin:20px}` as body's first child: Chromium y=20 (body's 8px margin collapses with the child's 20);
    Vanta y=28 (no parent-child collapse through body). Height 49.2 vs 48 ("normal" line height).
  - a paragraph after `float:left`: Chromium wraps the lines beside the float (y=88, 2 lines, h=40); Vanta places it
    below the float (y=159.2, h=20). The original is wrong here.
  - flex:1 children: agree to 0.01 px.
