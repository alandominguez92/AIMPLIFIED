// A tap anywhere on a leg's card opens it or folds it again (2026-12-10). The owner: "Instead of
// going all the way back down to minimize the pick, let's make it so that we can click around that
// pick to minimize or extend." What has to hold:
//   - a tap on the card's plain parts (its game line, the open body, the gaps) works its Why / Less
//   - its buttons (the star, Add to slip, Why itself), links and the line box keep their own jobs
//   - a tap while text on the card is being selected does nothing
//   - a Simple-view row (no Why button) opens from its top, as before
//   - folded from low on a long card, the card comes back just under the sticky header
// Checked in headless Edge at 390/320/1280 on production's Dec 10 /api/picks (the moneyline cards);
// here the pieces of app.js the page runs, on a small stand-in for the DOM.
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(name) {
  let at = app.search(new RegExp(`\\n  (async )?function ${name}\\(`));
  if (at >= 0) { at++; let d = 0; for (let i = app.indexOf(') {', at) + 2; i < app.length; i++) { if (app[i] === '{') d++; else if (app[i] === '}' && --d === 0) return app.slice(at, i + 1); } }
  return null;
}

// A stand-in DOM: elements with a tag, classes, attributes, a parent; closest() takes the few selector
// forms the function uses (tags, .class, [attr], [attr="v"], .class[attr="v"]).
class El {
  constructor(tag, cls = '', attrs = {}, parent = null) { this.tag = tag; this.cls = cls.split(' ').filter(Boolean); this.attrs = attrs; this.parent = parent; this.kids = []; if (parent) parent.kids.push(this); }
  is(sel) {
    return sel.split(',').map((s) => s.trim()).some((s) => {
      const m = /^([a-z]*)((?:\.[\w-]+)*)((?:\[[^\]]+\])*)$/.exec(s); if (!m) throw new Error('selector ' + s);
      if (m[1] && m[1] !== this.tag) return false;
      if (m[2] && !m[2].split('.').filter(Boolean).every((c) => this.cls.includes(c))) return false;
      for (const a of m[3].match(/\[[^\]]+\]/g) || []) { const [, k, v] = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(a); if (!(k in this.attrs) || (v != null && this.attrs[k] !== v)) return false; }
      return true;
    });
  }
  closest(sel) { for (let e = this; e; e = e.parent) if (e.is(sel)) return e; return null; }
  contains(o) { for (let e = o; e; e = e.parent) if (e === this) return true; return false; }
  querySelector(sel) { for (const k of this.kids) { if (k.is(sel)) return k; const f = k.querySelector(sel); if (f) return f; } return null; }
}
function card(withWhy = true) {
  const li = new El('li', 'lc');
  const top = new El('div', 'lc-top', {}, li);
  const star = new El('button', 'lc-star', {}, top);
  const what = new El('div', 'lc-what', {}, top);
  const game = new El('span', 'lc-game', {}, what);
  const more = new El('div', 'lc-more', {}, li);
  const take = new El('ul', 'lc-take', {}, more);
  const item = new El('li', '', {}, take);
  const link = new El('a', 'lc-bet', { href: '#' }, more);
  const input = new El('input', 'pl-in', {}, more);
  const why = withWhy ? new El('button', 'lc-why', { 'data-action': 'leg-open', 'data-leg': 'nba:ml:x:away' }, more) : null;
  if (!withWhy) top.attrs['data-action'] = 'leg-open';
  return { li, top, star, game, more, item, link, input, why };
}
let selection = null;
const src = lift('legCardTap');
ok(!!src, 'app.js has legCardTap');
const legCardTap = src ? new Function('window', `${src}\nreturn legCardTap;`)({ getSelection: () => selection }) : () => null;

console.log('\n-- a Detailed card --');
const c = card();
ok(legCardTap(c.game) === c.why, 'a tap on its game line works its Why');
ok(legCardTap(c.item) === c.why, 'a tap in its open body (a takeaway) works its Less');
ok(legCardTap(c.more) === c.why && legCardTap(c.li) === c.why, 'and a tap on the gaps between');
ok(legCardTap(c.star) === null, 'the star keeps its own job');
ok(legCardTap(c.link) === null, 'a link keeps its own job');
ok(legCardTap(c.input) === null, 'the line box keeps its own job');
selection = { isCollapsed: false, anchorNode: c.item };
ok(legCardTap(c.item) === null, 'a tap while its text is being selected does nothing');
selection = { isCollapsed: false, anchorNode: new El('p') };
ok(legCardTap(c.item) === c.why, 'text selected somewhere else does not stop it');
selection = null;
ok(legCardTap(new El('div', 'pk-today')) === null, 'a tap off any card does nothing');

console.log('\n-- a Simple-view row --');
const s = card(false);
ok(legCardTap(s.item) === s.top, "a row with no Why opens from its top's own action");

console.log('\n-- a Search props row on the NBA, NHL, NFL and Soccer tabs (2026-12-14) --');
// "click anywhere to expand and minimize", all four tabs: the row's ▾ (pr-row; socp-row on Soccer), as if pressed.
function prow(action) {
  const li = new El('li', 'rf-row nb-prow');
  const r1 = new El('div', 'rf-r1', {}, li);
  const who = new El('div', 'rf-who', {}, r1);
  const name = new El('b', '', {}, who);
  const chev = new El('button', 'rf-ib rf-chev', { 'data-action': action, 'data-key': 'nfl:x' }, r1);
  const star = new El('button', 'rf-ib rf-star', { 'data-action': 'leg-add' }, r1);
  const r2 = new El('div', 'rf-r2', {}, li);
  const pj = new El('span', 'rf-pj', {}, r2);
  const chart = new El('div', 'nb-pchart', {}, li);
  const set = new El('div', 'sp-set nb-set', {}, li);
  const lbl = new El('span', 'sp-lbl', {}, set);
  const inp = new El('input', 'sp-in', {}, set);
  return { li, r1, name, chev, star, r2, pj, chart, set, lbl, inp };
}
for (const a of ['pr-row', 'socp-row']) {
  const p = prow(a);
  ok(legCardTap(p.name) === p.chev && legCardTap(p.pj) === p.chev && legCardTap(p.li) === p.chev, `${a}: a tap on his name, the projection or the gaps works the row's ▾`);
  ok(legCardTap(p.chart) === p.chev, `${a}: and on the opened chart, which folds it`);
  ok(legCardTap(p.star) === null && legCardTap(p.inp) === null && legCardTap(p.lbl) === null, `${a}: the star, the line box and its label keep their own jobs`);
}
const out = new El('li', 'rf-row nb-prow nb-out'); const outName = new El('b', '', {}, new El('div', 'rf-r1', {}, out));
ok(legCardTap(outName) === null, "a ruled-out player's row, with no ▾, does nothing");
ok(/\n\.nb-prow > \.rf-r1, \.nb-prow > \.rf-r2, \.nb-prow > \.rf-chips \{ cursor:pointer; \}/.test(css), 'those rows show a pointer');

console.log('\n-- wired in --');
ok(/const target = e\.target\.closest\('\[data-action\]'\);\n    if \(!target\) \{ const t = legCardTap\(e\.target\); if \(t\) dispatchAction\(t, e\); return; \}/.test(app),
  "the page's click listener sends a tap with no control of its own to legCardTap");
const open = (/case 'leg-open': \{[^]*?\n        break;\n      \}/.exec(app) || [''])[0];
ok(/const closing = PICK_OPEN\.has\(id\);/.test(open) && /closing && host && \(?host\.querySelector\(sel\)/.test(open) /* 2026-12-12: or the refresh row's own ▾ / Why */
  && /getBoundingClientRect\(\)\.top < \(parseFloat\(getComputedStyle\(document\.documentElement\)\.scrollPaddingTop\) \|\| 0\)\) box\.scrollIntoView\(\{ block: 'start' \}\)/.test(open),
  'folded with its top under the sticky header, the card scrolls back into view');
ok(/\n\.lc \{ cursor:pointer; scroll-margin-top:8px; \}/.test(css) && /\nhtml \{ scroll-behavior:smooth; scroll-padding-top:calc\(var\(--hdrH\) \+ var\(--sportsH\)\);/.test(css),
  'the card shows a pointer; it lands 8px under the header');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
