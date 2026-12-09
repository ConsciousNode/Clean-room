'use strict';

/**
 * 13 independent hand-made test fixtures (one per category, §6.6).
 * Every expected box [x, y, w, h] is derived from the W3C CSS standards
 * with the derivation documented in comments. Viewport: 800x600.
 */
const INDEPENDENT_FIXTURES = [
  {
    id: 'F01-box',
    category: 'box',
    musts: ['M9'],
    // body margin 8px -> CB width = 800 - 16 = 784px.
    // #bx1: border-box width 200, height 60, padding 10, border 5 -> border box is 200x60.
    //       margin: 0 auto -> left = (784 - 200)/2 = 292 -> x = 8 + 292 = 300, y = 8.
    // #bx2: content-box width 100, height 30, padding 5, border 2 -> border box is 114x44.
    //       y = 8 + 60 = 68, x = 8.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      body{margin:8px}
      #bx1{box-sizing:border-box;width:200px;height:60px;padding:10px;border:5px solid #000;margin:0 auto}
      #bx2{box-sizing:content-box;width:100px;height:30px;padding:5px;border:2px solid #000}
    </style></head><body><div id="bx1"></div><div id="bx2"></div></body></html>`,
    expected: {
      bx1: [300, 8, 200, 60],
      bx2: [8, 68, 114, 44]
    }
  },
  {
    id: 'F02-cascade',
    category: 'cascade',
    musts: ['M2', 'M3', 'M4'],
    // Selector specificity & !important & :nth-child(even) & :not(.x):
    // #s1 (child 1, not .x): div.item (0,1,1) sets width 120, #s1 (1,0,0) overrides to 240; height 20.
    // #s2 (child 2, .x): :nth-child(even) sets width 300!important beating #s2 width 150; :not(.x) skipped -> height 10.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      body{margin:8px}
      div.item{width:120px;height:10px}
      div.item:not(.x){height:20px}
      #s1{width:240px}
      div:nth-child(even){width:300px!important}
      #s2{width:150px}
    </style></head><body><div id="s1" class="item"></div><div id="s2" class="item x"></div></body></html>`,
    expected: {
      s1: [8, 8, 240, 20],
      s2: [8, 28, 300, 10]
    }
  },
  {
    id: 'F03-defaults',
    category: 'defaults',
    musts: ['M1', 'M7'],
    // UA defaults: body margin 8px; p margin 1em (16px) collapses with body top margin 8px -> y = 16, height = 20px.
    // hr: margin 0.5em (8px) collapses with p bottom margin 16px -> y = 16 + 20 + 16 = 52; border 1px inset -> h = 2px.
    // #hid: display:none -> null.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #hid{display:none}
    </style></head><body><p id="p1">hello</p><div id="hid">gone</div><hr id="hr1"></body></html>`,
    expected: {
      p1: [8, 16, 784, 20],
      hid: null,
      hr1: [8, 52, 784, 2]
    }
  },
  {
    id: 'F04-margins',
    category: 'margins',
    musts: ['M11'],
    // body margin 8 collapses with #m1 margin-top 25 -> #m1 at y = 25, h = 15.
    // #m1 margin-bottom 30 collapses with #m2 margin-top -10 -> gap = 30 + (-10) = 20 -> #m2 at y = 25 + 15 + 20 = 60.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #m1{margin-top:25px;margin-bottom:30px;height:15px}
      #m2{margin-top:-10px;height:15px}
    </style></head><body><div id="m1"></div><div id="m2"></div></body></html>`,
    expected: {
      m1: [8, 25, 784, 15],
      m2: [8, 60, 784, 15]
    }
  },
  {
    id: 'F05-floats',
    category: 'floats',
    musts: ['M12', 'M13', 'M14', 'M15'],
    // #fl left 100x40 at (8, 8). #fr right 100x60 fits on same line at x = 8 + 784 - 100 = 692, y = 8.
    // #cl clear:both drops below tallest float (60px) -> y = 8 + 60 = 68.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #fl{float:left;width:100px;height:40px}
      #fr{float:right;width:100px;height:60px}
      #cl{clear:both;height:12px}
    </style></head><body><div id="fl"></div><div id="fr"></div><div id="cl"></div></body></html>`,
    expected: {
      fl: [8, 8, 100, 40],
      fr: [692, 8, 100, 60],
      cl: [8, 68, 784, 12]
    }
  },
  {
    id: 'F06-inline',
    category: 'inline',
    musts: ['M16', 'M17', 'M18', 'M19', 'M20'],
    // #ib1 and #ib2 are inline-block 80x25 with vertical-align:top inside 300px block -> side-by-side at y=8.
    // #lh has line-height: normal at 16px Arial -> Chromium normal line-height = 18px.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #wrap{width:300px}
      .ib{display:inline-block;width:80px;height:25px;vertical-align:top}
      #lh{line-height:normal}
    </style></head><body><div id="wrap"><span id="ib1" class="ib"></span><span id="ib2" class="ib"></span></div><div id="lh">abc</div></body></html>`,
    expected: {
      ib1: [8, 8, 80, 25],
      ib2: [88, 8, 80, 25],
      lh: [8, 33, 784, 18]
    }
  },
  {
    id: 'F07-text',
    category: 'text',
    musts: ['M16', 'M20', 'M21'],
    // Two explicit lines separated by <br> at line-height 24px -> height = 48px.
    // Span #sp at 16px Arial has content area ascent+descent = 17px, centered in 24px line.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/24px Arial,sans-serif;background:#fff}
      #tb{width:300px}
    </style></head><body><div id="tb"><span id="sp">hello</span><br>world</div></body></html>`,
    expected: {
      tb: [8, 8, 300, 48]
    }
  },
  {
    id: 'F08-position',
    category: 'position',
    musts: ['M22', 'M23', 'M24'],
    // #parent relative 400x100 at (8, 8).
    // #abs absolute top:10 left:20 right:30 bottom:10 -> w = 400-20-30 = 350, h = 100-10-10 = 80, at (28, 18).
    // #rel relative left:15 top:5 after #parent (flow y=108) -> (23, 113, 784, 20).
    // #fix fixed top:0 right:0 width:50 height:30 -> (750, 0, 50, 30).
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #parent{position:relative;width:400px;height:100px}
      #abs{position:absolute;top:10px;left:20px;right:30px;bottom:10px}
      #rel{position:relative;left:15px;top:5px;height:20px}
      #fix{position:fixed;top:0;right:0;width:50px;height:30px}
    </style></head><body><div id="parent"><div id="abs"></div></div><div id="rel"></div><div id="fix"></div></body></html>`,
    expected: {
      parent: [8, 8, 400, 100],
      abs: [28, 18, 350, 80],
      rel: [23, 113, 784, 20],
      fix: [750, 0, 50, 30]
    }
  },
  {
    id: 'F09-flex',
    category: 'flex',
    musts: ['M6', 'M25'],
    // Flex row 500px, gap 20px -> 480px for 2 items; #fa flex:1 (1/3 = 160px), #fb flex:2 (2/3 = 320px).
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #fx{display:flex;width:500px;height:30px;gap:20px}
      #fa{flex:1}
      #fb{flex:2}
    </style></head><body><div id="fx"><div id="fa"></div><div id="fb"></div></div></body></html>`,
    expected: {
      fx: [8, 8, 500, 30],
      fa: [8, 8, 160, 30],
      fb: [188, 8, 320, 30]
    }
  },
  {
    id: 'F10-grid',
    category: 'grid',
    musts: ['M6', 'M26'],
    // Grid 320px, cols: 1fr 3fr, gap 20px -> 300px split 75px and 225px; auto-rows 25px.
    // #ga at col 1 row 1 -> (8, 8, 75, 25). #gb at col 2 row 1 -> (103, 8, 225, 25).
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #gr{display:grid;width:320px;grid-template-columns:1fr 3fr;grid-auto-rows:25px;gap:20px}
    </style></head><body><div id="gr"><div id="ga"></div><div id="gb"></div></div></body></html>`,
    expected: {
      gr: [8, 8, 320, 25],
      ga: [8, 8, 75, 25],
      gb: [103, 8, 225, 25]
    }
  },
  {
    id: 'F11-tables',
    category: 'tables',
    musts: ['M27'],
    // Fixed layout 300px, border-collapse:collapse, 3 cols: first col 100px -> remaining 200px split 100px each.
    // Row 2 has colspan=2 (200px) + 100px.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      table{table-layout:fixed;border-collapse:collapse;width:300px}
      td{height:20px;padding:0}
      #tc1{width:100px}
    </style></head><body><table id="tbl"><tr><td id="tc1"></td><td id="tc2"></td><td id="tc3"></td></tr><tr><td id="tc4" colspan="2"></td><td id="tc5"></td></tr></table></body></html>`,
    expected: {
      tbl: [8, 8, 300, 40],
      tc1: [8, 8, 100, 20],
      tc2: [108, 8, 100, 20],
      tc3: [208, 8, 100, 20],
      tc4: [8, 28, 200, 20],
      tc5: [208, 28, 100, 20]
    }
  },
  {
    id: 'F12-overflow',
    category: 'overflow',
    musts: ['M12', 'M28'],
    // #ovBfc has overflow:hidden -> BFC root contains its 50px float -> height 50px.
    // #nonBfc has overflow:visible -> does NOT contain its 50px float -> height 0px.
    html: `<!DOCTYPE html><html><head><style>
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #ovBfc{overflow:hidden;width:300px}
      #ovF1{float:left;width:80px;height:50px}
      #nonBfc{width:300px}
      #ovF2{float:left;width:80px;height:50px}
    </style></head><body><div id="ovBfc"><div id="ovF1"></div></div><div id="nonBfc"><div id="ovF2"></div></div></body></html>`,
    expected: {
      ovBfc: [8, 8, 300, 50],
      nonBfc: [8, 58, 300, 0]
    }
  },
  {
    id: 'F13-values',
    category: 'values',
    musts: ['M5', 'M10'],
    // :root --base: 100px; #v1 width calc(50% - 42px) of 784 = 350px, height var(--base) = 100px.
    // #v2 inside #v1 (definite height 100px): height 50% = 50px, width var(--undef, 80px) = 80px.
    html: `<!DOCTYPE html><html><head><style>
      :root{--base:100px}
      html{font:16px/20px Arial,sans-serif;background:#fff}
      #v1{width:calc(50% - 42px);height:var(--base)}
      #v2{height:50%;width:var(--undef,80px)}
    </style></head><body><div id="v1"><div id="v2"></div></div></body></html>`,
    expected: {
      v1: [8, 8, 350, 100],
      v2: [8, 8, 80, 50]
    }
  }
];

module.exports = { INDEPENDENT_FIXTURES };
