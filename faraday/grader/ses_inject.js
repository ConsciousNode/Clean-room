// Neutral adapter: load a routed .ses onto its .dsn board as locked wiring, so any DRC that reads DSN wiring can
// check it. Own S-expression reader (shares no code with either build). Usage as a module:
//   injectSesIntoDsn(dsnText, sesText) -> dsnText with a (wiring ...) section
'use strict';
function tokenize(s) {
  const out = []; let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '(' || c === ')') { out.push(c); i++; }
    else if (/\s/.test(c)) i++;
    else if (c === '"' && /\(string_quote\s*$/.test(s.slice(Math.max(0, i - 20), i))) { out.push({ q: '"' }); i++; }
    else if (c === '"') { let j = i + 1; while (j < s.length && s[j] !== '"') j++; out.push({ q: s.slice(i + 1, j) }); i = j + 1; }
    else { let j = i; while (j < s.length && !/[\s()]/.test(s[j])) j++; out.push(s.slice(i, j)); i = j; }
  }
  return out;
}
function parse(s) {
  const t = tokenize(s); let p = 0;
  function node() { if (t[p] === '(') { p++; const a = []; while (t[p] !== ')' && p < t.length) a.push(node()); p++; return a; } return t[p++]; }
  return node();
}
const str = (x) => (x && typeof x === 'object' && !Array.isArray(x)) ? x.q : String(x);
const kids = (n, k) => Array.isArray(n) ? n.filter(c => Array.isArray(c) && str(c[0]) === k) : [];
const kid = (n, k) => kids(n, k)[0];
const UM = { um: 1, mm: 1000, mil: 25.4, inch: 25400, cm: 10000 };
function resUmPerUnit(node) { const r = node && kid(node, 'resolution'); return r ? (UM[str(r[1])] || 1) / (parseFloat(str(r[2])) || 1) : 1; }
function findDeep(n, k) { if (!Array.isArray(n)) return null; if (str(n[0]) === k) return n; for (const c of n) { const f = findDeep(c, k); if (f) return f; } return null; }
function injectSesIntoDsn(dsnText, sesText) {
  const dsn = parse(dsnText), ses = parse(sesText);
  // Specctra: DSN coordinates are in (unit X) when present (resolution is only precision); SES routes are in
  // resolution units. Using resolution for both scales every wire by the divisor (caught by the positive control).
  const unitNode = findDeep(dsn, 'unit');
  const dsnUm = unitNode ? (UM[str(unitNode[1])] || 1) : resUmPerUnit(dsn);
  const routes = kid(ses, 'routes'); const sesUm = resUmPerUnit(routes);
  const k = sesUm / dsnUm; const q = (v) => String(+(parseFloat(v) * k).toFixed(4));
  const lines = ['  (wiring'];
  let wires = 0, vias = 0;
  for (const net of kids(kid(routes, 'network_out'), 'net')) {
    const name = str(net[1]);
    for (const w of kids(net, 'wire')) {
      const pth = kid(w, 'path'); if (!pth || pth.length < 7) continue;
      const coords = pth.slice(3).map(str).map(q).join(' ');
      lines.push(`    (wire (path "${str(pth[1])}" ${q(str(pth[2]))} ${coords}) (net "${name}"))`); wires++;
    }
    for (const v of kids(net, 'via')) { lines.push(`    (via "${str(v[1])}" ${q(str(v[2]))} ${q(str(v[3]))} (net "${name}"))`); vias++; }
  }
  const hadWiring = !!findDeep(dsn, 'wiring');
  if (hadWiring) {
    // Merge into the board's existing (wiring ...) section: readers that take the first section must see ours.
    const at = dsnText.search(/\(wiring\b/);
    const body = lines.slice(1).join('\n');
    return { text: dsnText.slice(0, at + 7) + '\n' + body + '\n' + dsnText.slice(at + 7), wires, vias, hadWiring };
  }
  lines.push('  )');
  const cut = dsnText.lastIndexOf(')');
  return { text: dsnText.slice(0, cut) + '\n' + lines.join('\n') + '\n)\n', wires, vias, hadWiring };
}
module.exports = { injectSesIntoDsn, parse };
