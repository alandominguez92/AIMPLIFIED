// Legs two to a row on a wide screen (2026-12-05, the design review's step 8). What has to hold:
//   1. on a phone and a narrow window every list of leg cards stays one column, as before
//   2. from 1000px wide the lists on Picks and on the NBA, NHL, NFL and soccer tabs (Today's legs and
//      their Moneylines) are two columns
//   3. beside the slip (Picks once a leg is starred: .pk-cols, 300px) two columns wait for 1200px,
//      so a card is never narrower than a phone's; under that the list stays one column
//   4. Detailed: a row's two cards one height. Simple: a card tapped open grows alone (its
//      neighbour is not stretched to match)
//   5. the large card, the tools and "Every game's price" stay full width: they are outside the lists
//
// The real style.css, read the way a browser picks a rule: every rule that sets a list's columns or
// alignment, its @media width, its selector against the list's place on the page, the most specific
// winning and the later winning a tie. The real app.js for where the lists are built.
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(BOARD, f), 'utf8').replace(/\r\n/g, '\n');
const css = read('style.css').replace(/\/\*[^]*?\*\//g, ''), src = read('app.js');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

// ---- style.css as rules: [{ media, sels, decl, order }], one level of @media.
const rules = [];
(function parse(text, media) {
  let i = 0;
  while (i < text.length) {
    const open = text.indexOf('{', i);
    if (open < 0) break;
    const head = text.slice(i, open).trim();
    let depth = 1, j = open + 1;
    for (; j < text.length && depth; j++) { if (text[j] === '{') depth++; else if (text[j] === '}') depth--; }
    const body = text.slice(open + 1, j - 1);
    if (head.startsWith('@media')) parse(body, head.slice(6).trim());
    else if (!head.startsWith('@')) {
      const decl = {};
      for (const d of body.split(';')) { const k = d.indexOf(':'); if (k > 0) decl[d.slice(0, k).trim()] = d.slice(k + 1).trim(); }
      rules.push({ media, sels: head.split(',').map((s) => s.trim()).filter(Boolean), decl, order: rules.length });
    }
    i = j;
  }
})(css, null);
ok(rules.length > 1000, `style.css read as ${rules.length} rules`);

const mediaOn = (m, W) => {
  if (!m) return true;
  return m.split(/\s*,\s*/).some((alt) => alt.split(/\s+and\s+/).every((c) => {
    c = c.trim();
    if (c === 'screen' || c === 'all') return true;
    let x = /^\(min-width:\s*([\d.]+)px\)$/.exec(c); if (x) return W >= +x[1];
    x = /^\(max-width:\s*([\d.]+)px\)$/.exec(c); if (x) return W <= +x[1];
    return false;                                  // hover, colour scheme and the rest: not a width
  }));
};
// A compound like .pk-today or .tc-legs.pk-pool:has(.lc-nb) against one element { tag, classes, has }.
const compound = (s) => {
  const has = [...s.matchAll(/:has\(\.([\w-]+)\)/g)].map((m) => m[1]);
  const rest = s.replace(/:has\(\.[\w-]+\)/g, '');
  if (/[:\[#>~+*]/.test(rest)) return null;      // anything this check does not model: never matches
  const tag = (/^[a-z]+/.exec(rest) || [null])[0];
  return { tag, classes: [...rest.matchAll(/\.([\w-]+)/g)].map((m) => m[1]), has };
};
const fits = (c, el) => c && (!c.tag || c.tag === el.tag) && c.classes.every((k) => el.classes.includes(k)) && c.has.every((k) => (el.has || []).includes(k));
function matches(sel, chain) {                     // chain: ancestors outermost first, the list last
  const parts = sel.split(/\s+/).map(compound);
  if (parts.some((p) => !p)) return false;
  if (!fits(parts[parts.length - 1], chain[chain.length - 1])) return false;
  let k = chain.length - 2;
  for (let p = parts.length - 2; p >= 0; p--) { while (k >= 0 && !fits(parts[p], chain[k])) k--; if (k < 0) return false; k--; }
  return true;
}
const spec = (sel) => sel.split(/\s+/).reduce((a, s) => { const c = compound(s) || { tag: null, classes: [], has: [] }; return [a[0] + c.classes.length + c.has.length, a[1] + (c.tag ? 1 : 0)]; }, [0, 0]);
function winner(prop, chain, W) {
  let best = null;
  for (const r of rules) {
    if (!(prop in r.decl) || !mediaOn(r.media, W)) continue;
    for (const s of r.sels) {
      if (!matches(s, chain)) continue;
      const sp = spec(s);
      if (!best || sp[0] > best.sp[0] || (sp[0] === best.sp[0] && (sp[1] > best.sp[1] || (sp[1] === best.sp[1] && r.order >= best.order)))) best = { sp, order: r.order, v: r.decl[prop], sel: s };
    }
  }
  return best;
}
const cols = (b) => (!b ? 0 : /repeat\(2,/.test(b.v) ? 2 : (b.v.match(/minmax\(|1fr|\dpx/g) || []).length === 1 || /^minmax\(0, ?1fr\)$/.test(b.v) ? 1 : -1);

// Where the lists sit (renderPicks, tabTodayHtml, tabMlHtml; the main grid, then the section).
const body = { tag: 'body', classes: [] }, main = { tag: 'main', classes: ['wrap'] }, grid = { tag: 'div', classes: ['pk-grid'] };
const today = { tag: 'section', classes: ['nba-pp', 'pk-card', 'pk-today'] };
const tab = { tag: 'section', classes: ['nba-pp', 'pk-card', 'pk-today', 'tab-legs'] };
const tabMl = { tag: 'section', classes: ['nba-pp', 'pk-card', 'pk-today', 'tab-legs', 'tab-ml'] };
const slipCols = { tag: 'div', classes: ['pk-cols'] };
const grp = { tag: 'div', classes: ['pk-grp', 'nhl-more'] };
const list = (simple) => ({ tag: 'ol', classes: ['tc-legs', 'pk-pool'], has: simple ? ['lc-nb'] : [] });
const PLACES = {
  'Picks': [body, main, grid, today],
  'Picks beside the slip': [body, main, grid, slipCols, today],
  'a tab\'s Today\'s legs': [body, main, tab],
  'a tab\'s group (NHL Mores)': [body, main, tab, grp],
  'a tab\'s Moneylines': [body, main, tabMl],
};

console.log('\n1-3. Columns by width');
const want = (place, W) => (W < 1000 ? 1 : place === 'Picks beside the slip' && W < 1200 ? 1 : 2);
for (const W of [320, 390, 640, 999, 1000, 1024, 1100, 1199, 1200, 1280, 1440]) {
  const got = Object.entries(PLACES).map(([place, chain]) => [place, cols(winner('grid-template-columns', [...chain, list(false)], W))]);
  const bad = got.filter(([place, n]) => n !== want(place, W));
  ok(!bad.length, `${W}px: ${got.map(([p, n]) => `${p} ${n}`).join(', ')}${bad.length ? `  (want ${bad.map(([p]) => `${p} ${want(p, W)}`).join(', ')})` : ''}`);
}
// Simple lists take the same columns.
ok([1000, 1280].every((W) => cols(winner('grid-template-columns', [body, main, tab, list(true)], W)) === 2) && cols(winner('grid-template-columns', [body, main, tab, list(true)], 390)) === 1,
  'Simple lists: the same, two from 1000px, one on a phone');

console.log('\n4. Row heights');
const al = (simple, W) => { const b = winner('align-items', [body, main, tab, list(simple)], W); return b ? b.v : 'stretch'; };
ok(al(false, 1280) === 'stretch' || al(false, 1280) === 'normal', `Detailed at 1280: ${al(false, 1280)}, a row's two cards one height`);
ok(al(true, 1280) === 'start', `Simple at 1280: ${al(true, 1280)}, a card tapped open grows alone`);
ok(al(true, 390) !== 'start' || cols(winner('grid-template-columns', [body, main, tab, list(true)], 390)) === 1, 'on a phone Simple is one column whatever its alignment');
const base = rules.find((r) => !r.media && r.sels.includes('.tc-legs'));
ok(base && base.decl.display === 'grid', 'the lists are grids already (.tc-legs { display:grid })');

console.log('\n5. Only the lists');
// Every list of leg cards in app.js, and the section each one is drawn in.
const fnOf = (at) => { const s = src.lastIndexOf('\n  function ', at); return (/function (\w+)\(/.exec(src.slice(s, s + 60)) || [])[1]; };
const builders = [...src.matchAll(/<ol class="tc-legs pk-pool(?:">|\$\{)/g)].map((m) => fnOf(m.index));
console.log('        lists built in: ' + builders.join(', '));
// Picks' rows are the refresh's own list since 2026-12-12 (rf-list in .rf-legs.pk-today, below); renderPicks built one of these before.
ok(builders.length >= 5 && builders.every((f) => ['nflTodayParts', 'nbaPpCardHtml', 'nbaBlkMoreHtml', 'nhlPpCardHtml', 'tabMlHtml'].includes(f)), 'every list of leg cards comes from Picks or a tab\'s legs');
const bodyOf = (name) => { const a = src.indexOf(`function ${name}(`); const b = src.indexOf('\n  function ', a + 10); return src.slice(a, b); };
ok(/<section class="nba-pp pk-card pk-today tab-legs/.test(bodyOf('tabTodayHtml')) && /<section class="nba-pp pk-card pk-today tab-legs tab-ml"/.test(bodyOf('tabMlHtml'))
  && /<section class="rf-sec rf-legs pk-today"/.test(bodyOf('renderPicks')), 'and each is drawn inside a .pk-today section');
for (const [fn, uses] of [['nbaPpCardHtml', 'nbaTodayParts'], ['nbaBlkMoreHtml', 'nbaTodayParts'], ['nhlPpCardHtml', 'nhlTodayParts'], ['nflTodayParts', 'tabTodayHtml']]) {
  const at = fn === 'nflTodayParts' ? bodyOf(fn) : bodyOf(uses);
  ok(fn === 'nflTodayParts' ? /tabTodayHtml\('nfl'/.test(at) : new RegExp(`${fn}\\(`).test(at) && /tabTodayHtml\(/.test(at), `${fn}'s list goes into ${fn === 'nflTodayParts' ? "the NFL tab's" : `${uses}'s`} Today's legs`);
}
// The large card is an article outside every list; the table and the tools are not lists.
ok(/return `<article class="lc lc-best"/.test(bodyOf('legCardHtml')), 'the large card is an <article>, not a list item: full width above the two columns');
ok(!rules.some((r) => r.sels.some((s) => /\b(lc-best|pk-tools|pf-head|board)\b/.test(s)) && /repeat\(2,/.test(r.decl['grid-template-columns'] || '')), 'no two-column rule reaches the large card, the tools or the price table');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
