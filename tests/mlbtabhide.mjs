// The MLB tab out of season (2026-12-05, the owner: "yes until MLB season starts"). What has to hold:
//   1. November to February the MLB tab is out of the row, on the main page and on Track Record
//   2. March to October it is back, second, where index.html and track-record.html write it
//   3. hidden means gone: style.css's [hidden] rule beats .stab's display:flex
//   4. nothing else moves: the other eight tabs keep their order and stay shown, and the MLB board
//      still opens from /#mlb
//   5. both pages run it as they load
//
// The real app.js and track-record.js functions (lifted by name), the real index.html,
// track-record.html and style.css. A clock is set for each month.
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(BOARD, f), 'utf8').replace(/\r\n/g, '\n');
const app = read('app.js'), tr = read('track-record.js'), css = read('style.css');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

function lift(src, name) {
  const at = src.indexOf(`function ${name}(`);
  if (at < 0) throw new Error(`no ${name}`);
  let depth = 0;
  for (let i = src.indexOf('{', at); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(at, i + 1);
  }
  throw new Error(`could not close ${name}`);
}
// A row of tabs in a page's own order, as much of the DOM as placeMlbTab touches.
const rowOf = (html) => [...html.matchAll(/<a class="stab[^"]*"[^>]*data-sport="([a-z]+)"/g)].map((m) => m[1]);
function page(order) {
  const row = order.map((sport) => ({ dataset: { sport }, hidden: false,
    get nextElementSibling() { return row[row.indexOf(this) + 1] || null; },
    before(n) { row.splice(row.indexOf(n), 1); row.splice(row.indexOf(this), 0, n); },
    get parentNode() { return { insertBefore: (n, ref) => { row.splice(row.indexOf(n), 1); row.splice(row.indexOf(ref), 0, n); } }; } }));
  const doc = { querySelector: (sel) => { const m = /^\.stab\[data-sport="([a-z]+)"\]$/.exec(sel); return m ? row.find((t) => t.dataset.sport === m[1]) || null : null; } };
  return { row, doc };
}
const shown = (row) => row.filter((t) => !t.hidden).map((t) => t.dataset.sport).join(' ');
const all = (row) => row.map((t) => t.dataset.sport).join(' ');
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

for (const [label, src, html, call] of [
  ['the main page', app, read('index.html'), 'placeMlbTab()'],
  ['Track Record', tr, read('track-record.html'), 'placeMlbTab()'],
]) {
  console.log(`\n-- ${label} --`);
  const order = rowOf(html);
  ok(order.join(' ') === 'picks mlb nfl nba cbb nhl soccer ufc lol entries', `its own row: ${order.join(' ')}`);
  const run = (month) => {
    const { row, doc } = page(order);
    class FakeDate { constructor() { this.m = month; } getMonth() { return this.m; } }
    new Function('document', 'Date', `${lift(src, 'mlbInSeason')}\n${lift(src, 'placeMlbTab')}\n${call};\n${call};`)(doc, FakeDate);
    return row;
  };
  const out = [], back = [];
  for (let m = 0; m < 12; m++) {
    const row = run(m);
    const mlb = row.find((t) => t.dataset.sport === 'mlb');
    (mlb.hidden ? out : back).push(MONTHS[m]);
    const want = m >= 2 && m <= 9 ? order.join(' ') : order.filter((s) => s !== 'mlb').join(' ');
    if (shown(row) !== want || all(row) !== order.join(' ')) ok(false, `${MONTHS[m]}: shown ${shown(row)}, row ${all(row)}`);
  }
  ok(out.join(' ') === 'Jan Feb Nov Dec', `1. out of the row: ${out.join(' ')}`);
  ok(back.join(' ') === 'Mar Apr May Jun Jul Aug Sep Oct', `2. back, second in the row: ${back.join(' ')}`);
  ok(new RegExp(`\\n  ${call.replace(/[()]/g, '\\$&')};`).test(src), `5. run as the page loads (${call})`);
}

console.log('\n-- 3 and 4. hidden is gone; the board still opens --');
ok(/\[hidden\] \{ display:none !important; \}/.test(css) && /\n\.stab \{ display:flex;/.test(css), 'style.css: [hidden] { display:none !important } beats .stab { display:flex }');
ok(/const HASH_SPORTS = \['picks', 'mlb',/.test(app) && /'#slate': 'mlb'/.test(app), '/#mlb and #slate still open the MLB board');
ok(!/ent\.before\(tab\)|insertBefore\(tab, ent\)/.test(app + tr), 'the tab no longer moves ahead of Entries (it leaves instead)');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
