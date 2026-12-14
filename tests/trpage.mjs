// Track Record, redrawn (2026-12-04, design step 6). The page opened on the MLB batter unders, a
// market off since the season ended, over 21,000 pixels on a desktop and 24,000 on a phone, while
// the PrizePicks entry the owner plays had no place on it. What has to hold:
//   - the main page's header and sport tabs: the logo home, a Track Record link (this page's, and
//     on every tab of the main page and on phones, where the nav row is hidden), the theme toggle;
//     the tabs the main page's in its order, each opening that tab there (/#nba), so app.js opens
//     a tab named in the address
//   - first, the PrizePicks entry since the pool's first day: the size picked on Picks (saved as
//     aimplified_entry_size) large, its units by day as a line among the other sizes' grey ones,
//     chips to pick another, a table of every size, and the DraftKings edge bets' line
//   - then each kind of leg: its rate coloured by the site's verdict, a bar against the 6-pick
//     Flex's break-even, its place, its changes folded
//   - the MLB batter unders whole, folded under one line that says their record
//
// Real data: production's /api/pick-rules at 1:43 PM Pacific on Dec 4 (tests/fixtures/
// pick-rules-20261204.json), and the entry as the Worker serves it from the pool days of
// tests/fixtures/pp-pool-20261204.json (tests/ppentries.mjs checks those against production's own
// totals), with that read's edge bets.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const FIX = path.join(BOARD, 'tests', 'fixtures');
const REC = JSON.parse(fs.readFileSync(path.join(FIX, 'pick-rules-20261204.json'), 'utf8'));
const F = JSON.parse(fs.readFileSync(path.join(FIX, 'pp-pool-20261204.json'), 'utf8'));
const read = (f) => fs.readFileSync(path.join(BOARD, f), 'utf8').replace(/\r\n/g, '\n');
const index = read('index.html'), trHtml = read('track-record.html'), tr = read('track-record.js'), app = read('app.js'), css = read('style.css');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

// ---- the header and the tabs ---------------------------------------------------------------------
console.log('-- the header and the tabs --');
const header = (h) => (h.match(/<header>[\s\S]*?<\/header>/) || [''])[0];
const hi = header(index), ht = header(trHtml);
const order = (h) => [...h.matchAll(/class="(logo|hdr-rec|theme-toggle|nav-links)"/g)].map((m) => m[1]);
ok(/<a class="hdr-rec" href="\/track-record">Track Record<\/a>/.test(hi) && /<a class="hdr-rec" href="\/track-record" aria-current="page">Track Record<\/a>/.test(ht),
  'a Track Record link in both headers, marked as the page on Track Record');
ok(order(hi).join() === 'logo,nav-links,hdr-rec,theme-toggle' && order(ht).join() === 'logo,hdr-rec,theme-toggle',
  `the logo, the link, the toggle, in that order on both (${order(hi).join(' ')} | ${order(ht).join(' ')})`);
ok(!/href="\/track-record"[^>]*hidden/.test(hi) && !/<nav class="nav-links">[\s\S]*?track-record[\s\S]*?<\/nav>/.test(hi),
  'not in the nav row, which phones hide and the tabs other than MLB hid it from');
ok(/^\s*const MLB_ONLY_NAV = \['#slate'\];/m.test(app), "app.js no longer hides it off the MLB tab (MLB_ONLY_NAV is Tonight's Slate alone)");
const tabs = (h) => [...h.matchAll(/<a class="stab[^"]*" href="([^"]*)"[^>]*data-sport="([a-z]+)"[^>]*>[\s\S]*?<span>([^<]+)<\/span><span class="mini">([^<]+)<\/span><\/a>/g)]
  .map((m) => ({ href: m[1], sport: m[2], name: m[3], mini: m[4], tag: m[0].slice(0, m[0].indexOf('>')) }));
const ti = tabs(index), tt = tabs(trHtml);
ok(ti.length === 10 && JSON.stringify(ti.map((t) => [t.sport, t.name, t.mini])) === JSON.stringify(tt.map((t) => [t.sport, t.name, t.mini])),
  `the main page's ten tabs (NCAAB since 2026-12-14), in its order, with its names (${tt.map((t) => t.name).join(' ')})`);
ok(tt.every((t) => t.href === '/#' + t.sport && !/data-action|active/.test(t.tag)), 'each opens its tab on the main page (/#nba), none marked as this page');
const icons = (h) => [...h.matchAll(/data-sport="([a-z]+)"[^>]*>(<svg[\s\S]*?<\/svg>)/g)].map((m) => m[1] + m[2]).join('');
ok(icons(index) === icons(trHtml), 'with the same icons');

// app.js opens the tab the address names.
const hashSports = (app.match(/const HASH_SPORTS = (\[[^\]]*\]);/) || [])[1];
const startSrc = (app.match(/const START_SPORT = [\s\S]*?;\n/) || [''])[0];
ok(hashSports && JSON.stringify(eval(hashSports)) === JSON.stringify(ti.map((t) => t.sport)), 'app.js knows every tab by its address: the tab row\'s sports');
const start = (hash, live = true) => new Function('LIVE_MODE', 'location', `const HASH_SPORTS = ${hashSports};\n${startSrc}return START_SPORT;`)(live, { hash });
const opened = ['#nba', '#soccer', '#lol', '#entries', '#picks', '#slate', '#nflBoard', '#nope', ''].map((h) => `${h || '(none)'}→${start(h)}`);
ok(opened.join(' ') === '#nba→nba #soccer→soccer #lol→lol #entries→entries #picks→picks #slate→mlb #nflBoard→nfl #nope→picks (none)→picks' && start('#nba', false) === 'mlb',
  `a tab named in the address opens; the old anchors still do; anything else is Picks (${opened.join(' ')})`);

// The MLB tab moves as on the main page.
const liftApp = (name) => { const at = app.indexOf(`function ${name}(`); return app.slice(at, app.indexOf('\n', at)); };
const liftTr = (name) => { const at = tr.indexOf(`function ${name}(`); return tr.slice(at, tr.indexOf('\n', at)); };
const months = (src) => Array.from({ length: 12 }, (_, m) => new Function('Date', `${src}\nreturn mlbInSeason();`)(class { getMonth() { return m; } }));
ok(JSON.stringify(months(liftApp('mlbInSeason'))) === JSON.stringify(months(liftTr('mlbInSeason'))) && months(liftTr('mlbInSeason')).filter(Boolean).length === 8,
  'the MLB tab in season from March to October on both pages');
ok(/\.bar \.hdr-rec \{[^}]*margin-left:auto/.test(css) && /@media \(max-width:400px\) \{ \.bar \{ gap:12px; \}/.test(css), 'the link sits right, by the toggle; the header closes up under 400px');

// ---- the page's order ------------------------------------------------------------------------------
console.log('\n-- the order --');
const at = (s) => trHtml.indexOf(s);
const foldFrom = at('<details class="tr-mlb" id="trMlb">'), foldTo = trHtml.indexOf('</details>', foldFrom);
ok(at('id="trPpSec"') > 0 && at('id="trPpSec"') < at('id="trRulesSec"') && at('id="trRulesSec"') < foldFrom, 'the entry first, the kinds of leg next, MLB last');
const inFold = ['trStrip', 'trEdgeCard', 'trTierSec', 'trEraSec', 'trClvCard', 'trLogSec', 'trMlbMeta'].filter((id) => { const i = at(`id="${id}"`); return i > foldFrom && i < foldTo; });
ok(inFold.length === 7, `the whole MLB record inside its fold, closed (${inFold.join(' ')})`);
ok(!/<details class="tr-mlb" id="trMlb" open/.test(trHtml) && /<ul class="tr-mlb-limits">/.test(trHtml.slice(foldFrom, foldTo)), "closed, its own limits with it");
const outside = trHtml.slice(0, foldFrom) + trHtml.slice(foldTo);
ok(!/1\.5 line|batter|first pitch|DK\/FD/i.test(text(outside.replace(/<head>[\s\S]*?<\/head>/, ''))), "nothing outside the fold is about batter unders");

// ---- the entry, drawn ---------------------------------------------------------------------------------
console.log('\n-- the entry --');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date, NOW = RealDate.parse(REC.asOf);
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
globalThis.fetch = async () => new Response('{}', { status: 404 });
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; },
  batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const mod = await import('data:text/javascript;base64,' + Buffer.from(read('worker.js')).toString('base64'));
const rules = async () => (await mod.default.fetch(new Request('https://x/api/pick-rules'), { DB }, { waitUntil: () => {} })).json();
await rules();
const leg = sq.prepare('INSERT INTO daypicks (date, leg_id, kind, label, p, commence, on_list, result, in_pool, pool_p) VALUES (?,?,?,?,?,?,0,?,1,?)');
for (const d of F.days) d.pool.forEach((x, i) => leg.run(d.date, `${d.date}:${i}`, x.kind || 'nba_ml', x.label, x.p, `${d.date}T23:00:00Z`, x.result, x.p));
const decOf = (a) => (a > 0 ? 1 + a / 100 : 1 + 100 / -a), ER = F.edgeRecord;
const bet = sq.prepare('INSERT INTO edgebets (date, key, label, book, first_price, first_fair, first_stake, close_fair, result, dk) VALUES (?,?,?,?,?,?,0,?,?,?)');
let nb = 0;
for (const [date, d] of Object.entries(ER.byDay)) for (const b of d.bets) bet.run(date, `k${nb++}`, b.label, b.book, b.price, 100 / decOf(b.price),
  (b.beat ? 1.02 : 0.98) * 100 / decOf(b.price), b.result, b.book === ER.book && date >= ER.bookFrom ? 1 : 0);
const served = await rules();
const j = { ...REC, entries: served.entries, edge: served.edge };
ok(served.entries.daily.length === 35 && served.edge.n === 11, `the Worker's entry (${served.entries.daily.length} days) and edge bets (${served.edge.n})`);

function lift(src, name) {
  let i = src.indexOf(`function ${name}(`);
  const isVar = i < 0;
  if (isVar) i = src.indexOf(`var ${name} =`);
  if (i < 0) throw new Error(`track-record.js has no ${name}`);
  let depth = 0;
  for (let k = i; k < src.length; k++) {
    const c = src[k];
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') { depth--; if (!isVar && c === '}' && depth === 0) return src.slice(i, k + 1); }
    else if (isVar && c === ';' && depth === 0) return src.slice(i, k + 1);
  }
  throw new Error(`could not lift ${name}`);
}
const els = {};
const $ = (id) => (els[id] = els[id] || { innerHTML: '', textContent: '', hidden: true, clientWidth: 0 });
const store = {};
const localStorage = { getItem: (k) => (k in store ? store[k] : null) };
const window = { addEventListener: () => {} };
const NAMES = ['esc', 'num', 'plural', 'MONTHS', 'day', 'units', 'pctSigned', 'eyebrowText', 'SIZE_KEY', 'BOOK_NAME', 'PP', 'savedSizeKey', 'chipLabel', 'ymdNum',
  'ppSeries', 'TRC', 'niceTicks', 'ppChartSvg', 'ppTableHtml', 'ppHeadHtml', 'chipsHtml', 'renderPp', 'drawPp', 'drawChart', 'tableHtml', 'cellTone', 'PLACE', 'kindTone', 'kindRowsHtml'];
let P;
try {
  P = new Function('$', 'localStorage', 'window', NAMES.map((n) => lift(tr, n)).join('\n') + '\nfunction wireChart() {}\nreturn { '
    + NAMES.filter((n) => !/^[A-Z]/.test(n)).join(', ') + ', pp: () => PP, reset: () => { PP = null; } };')($, localStorage, window);
} catch (e) { console.log(`  FAIL  the page's parts lift out of track-record.js (${e.message})`); console.log(`\n${fail + 1} FAILED`); process.exit(1); }

ok(P.eyebrowText(j) === 'graded nightly · the PrizePicks entry since Oct 28 · 13 kinds of leg' && P.eyebrowText(REC) === 'graded nightly · 13 kinds of leg',
  `the line over the title (${P.eyebrowText(j)}), the entry left out where the API has none`);
ok(['+18.8u', '−1u', '+0.65u', '0u'].join() === [18.8, -1, 0.65, 0].map(P.units).join(), 'units as Picks writes them: +18.8u, −1u (a true minus), +0.65u');

const sizeFor = (v) => { if (v == null) delete store.aimplified_entry_size; else store.aimplified_entry_size = v; return P.savedSizeKey(); };
ok(['2', '3', '4', '5', '6', null, '7', 'x'].map(sizeFor).join() === 'p2,f3,f4,f5,f6,p2,p2,p2', 'the size picked on Picks: 2 the Power, 3 to 6 the Flex, anything else the Power');

$('trChart').clientWidth = 600;
store.aimplified_entry_size = '6';
P.renderPp(j);
const head = text(els.trPpHead.innerHTML);
console.log('  ' + head);
ok(els.trPpSec.hidden === false && head === 'Top 6 Flex · since Oct 28 +18.8u won 4 of 19 days · ROI +98.9%' && /tr-pp-v tone-good/.test(els.trPpHead.innerHTML),
  'the size picked on Picks, large: Top 6 Flex since Oct 28, +18.8u, won 4 of 19 days');
const chips = [...els.trSizes.innerHTML.matchAll(/data-size="(\w+)" aria-pressed="(true|false)"><i aria-hidden="true"><\/i>([^<]+)</g)].map((m) => [m[1], m[2], m[3]]);
ok(chips.map((c) => c[2]).join('|') === '2 Power|2 Power, 75%+|3 Flex|4 Flex|5 Flex|6 Flex' && chips.filter((c) => c[1] === 'true').map((c) => c[0]).join() === 'f6',
  `a chip a size, the picked one pressed (${chips.map((c) => c[2] + (c[1] === 'true' ? '*' : '')).join(', ')})`);
const trows = els.trPpTable.innerHTML.split('<div class="tr-tr ').slice(1);
ok(trows.length === 6 && trows.filter((r) => r.startsWith('tr-sel')).length === 1 && /6 Flex/.test(trows.find((r) => r.startsWith('tr-sel'))),
  'the table: every size, the picked one marked');
const row0 = text('<div class="tr-tr ' + trows[0]);
ok(row0 === '2 Power 1 refund 30 14 +12u +40%', `2 Power: 30 days, won 14, +12u, +40%, its refund said (${row0})`);
const foot = text(els.trPpFoot.innerHTML);
ok(/DraftKings edge bets since Nov 27: 6 of 11, \+0\.65u flat, beat the close 8 of 11\.$/.test(foot), `the edge bets' line under it (…${foot.slice(-80)})`);

const svg = els.trChart.innerHTML;
const S = P.pp().series;
const ends = served.entries.sizes.map((s) => [s.key, S.lines[s.key][S.lines[s.key].length - 1], s.units]);
ok(ends.every(([, a, b]) => a === b) && S.x[S.x.length - 1] === 37 && S.dates[1] === '2026-10-28' && S.x[1] === 1,
  `each line ends at its size's units, the days placed by the calendar (Oct 28 at 1, Dec 3 at ${S.x[S.x.length - 1]})`);
ok((svg.match(/class="trc-ctx"/g) || []).length === 5 && (svg.match(/class="trc-sel"/g) || []).length === 1 && /class="trc-end"[^>]*>\+18\.8u</.test(svg),
  'five grey lines, the picked one on top, its total at its end');
const ylab = [...svg.matchAll(/class="trc-axis" x="32" y="[\d.]+" text-anchor="end">([^<]+)</g)].map((m) => m[1]);
ok(/class="trc-zero"/.test(svg) && ylab.includes('0') && ylab.every((v) => !/u$/.test(v)), `a zero line; the units' ticks without the u (${ylab.join(' ')})`);
const xlab = (h) => [...h.matchAll(/text-anchor="(start|middle|end)">([A-Z][a-z]{2} \d+)</g)].map((m) => m[2]);
ok(xlab(svg).join() === 'Oct 28,Nov 14,Dec 3' && /role="img" tabindex="0" aria-label="6 Flex: \+18\.8u since Oct 28\. Arrow keys/.test(svg),
  `the first and last days and one between at 600 wide (${xlab(svg).join(', ')}), named for a screen reader and reached by keyboard`);
$('trChart').clientWidth = 320;
P.drawChart();
ok(xlab(els.trChart.innerHTML).join() === 'Oct 28,Dec 3' && /height="200"/.test(els.trChart.innerHTML), 'on a phone: the first and last days, 200 high');

els.trSizes.onclick({ target: { closest: () => ({ dataset: { size: 'f3' } }) } });
ok(/^Top 3 Flex · since Oct 28 \+10u won 10 of 30 days/.test(text(els.trPpHead.innerHTML)) && /aria-pressed="true"><i aria-hidden="true"><\/i>3 Flex</.test(els.trSizes.innerHTML)
  && /class="trc-end"[^>]*>\+10u</.test(els.trChart.innerHTML), 'a chip picks another size here: Top 3 Flex, +10u');

// No entry in the answer (production before this change): the section stays hidden.
P.reset(); els.trPpSec.hidden = true;
P.renderPp(REC);
ok(els.trPpSec.hidden === true && P.pp() === null, 'no entry in the answer: the section stays hidden');

// ---- each kind of leg -----------------------------------------------------------------------------------
console.log('\n-- each kind of leg --');
const kinds = P.kindRowsHtml(REC).split('<div class="tr-kind tr-kind-').slice(1);
const tone = (r) => (r.match(/tr-kind-pct tr-kind-(\w+)/) || [])[1] || null;
const named = Object.fromEntries(kinds.map((r, i) => [REC.kinds[i].label, tone(r)]));
console.log('  ' + Object.entries(named).map(([k, v]) => `${k.split(' (')[0]}: ${v}`).join(' · '));
ok(kinds.length === 13, 'a row a kind, thirteen');
ok(REC.kinds.every((k, i) => tone(kinds[i]) === (!k.record || !k.record.n ? null : k.status === 'on' && k.record.proven ? (k.record.hitRate >= REC.flex.pct ? 'ok' : 'lo') : 'mu')),
  "each rate's colour: teal at or over the 6-pick Flex's 54.2%, coral under it, grey for a thin record or a kind not on Picks");
ok(named['NHL points/assists More (PrizePicks)'] === 'lo' && named['NBA moneyline favourite'] === 'ok' && named['NFL moneyline favourite'] === 'mu'
  && named['NBA blocks More (PrizePicks)'] === 'mu' && named['LoL series favourite, both teams 8+ maps'] === null,
  'the NHL Mores (52.5%) coral, NBA favourites teal, NFL favourites (28 graded) and held blocks grey, LoL (none graded) no rate');
ok(kinds.every((r) => !/tr-kind-bar/.test(r) || /<em style="left:54\.2%"><\/em>/.test(r)) && kinds.filter((r) => /tr-kind-bar/.test(r)).length === 12, "twelve bars, each with its tick at 54.2%");
ok(kinds.every((r, i) => /<details class="tr-kind-log"><summary>\d+ changes?, dated<\/summary>/.test(r) && (r.match(/<li>/g) || []).length === REC.kinds[i].changes.length),
  'every change folded under its kind, counted');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exitCode = fail ? 1 : 0;
