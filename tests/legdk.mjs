// Picks legs at DraftKings (2026-11-29, the owner's "switch them to DraftKings").
//
// A leg's "Bet at" button, its price and its EV were the best of five books'. The owner bets
// PrizePicks first and DraftKings second, FanDuel and BetMGM not at all, and the edge bets went
// DraftKings-only on Nov 27 (tests/edgedk.mjs). That night McCord's pass TDs read "Bet at FanDuel",
// and the Bengals, Blazers and Bruins showed BetMGM's and FanDuel's prices. What has to hold:
//   - a leg's price, link and EV are DraftKings', from its every-book list; a leg whose best price
//     was DraftKings' already is as it was
//   - a leg DraftKings does not quote has no price, link or EV (noDk), and stays on the list and in
//     the entry at its chance: which legs make Picks, and their order, are the sharp books'
//   - its price history is DraftKings' column of the reads; none where DraftKings does not quote it
//   - the spec's book price is DraftKings', the price the slip logs a DraftKings bet at
//   - a leg with no list and no link (MLB's moneylines log one price and no book) is left as it was
//   - the page: the button is DraftKings' or none, never another book's, a copy of the list built
//     before included; "Not offered at DraftKings" stands in the price line's place
//
// Real data: production's /api/picks at 12:43 AM Pacific on Nov 29 (tests/fixtures/
// picks-20261129.json), ten legs with every book's price, hold and link. Its game-line legs are
// written back as the log rows they were read from (gmpicks, each with its every-book prices and
// its best price's link), and the list is rebuilt at the same moment by the real worker on real
// SQLite. The records are not, so the stake's chance is the chance shown. The Bengals' price
// history is the fixture's three reads, DraftKings' column a stand-in at its -553 (production keeps
// it, the payload does not); McCord's two reads are stand-ins at FanDuel's -275.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const FX = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'picks-20261129.json'), 'utf8'));
const RealDate = Date;
const NOW = RealDate.parse(FX.asOf);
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
  // As D1's: a SELECT in a batch answers with its rows (the price histories are read in one).
  batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const env = { DB };
const worker = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(worker).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const dec = (am) => (am > 0 ? 1 + am / 100 : 1 + 100 / -am);
const r1 = (v) => Math.round(v * 10) / 10;

const before = new Map();
for (const s of ['legs', 'ppPool', 'mlPool']) for (const x of FX[s]) before.set(x.legId, x);
const dkOf = (x) => (x.books || []).find((b) => b.book === 'draftkings');
const BENGALS = 'nfl:ml:f7d3ae7a8fe2438cef7d7d7bc67e31db:CIN', BLAZERS = 'nba:ml:5aeadcadff3284becae4c7279bd252ec:home',
  BRUINS = 'nhl:ml:181ab785c9c2ca31d695c5e51238f74e:home', MCCORD = 'nfl:ptd:5ea0e3ea5944b0ad5169f21c0787b331:Kyle McCord',
  WARD = 'nfl:ptd:81a8fee5b649a3ad5ad59e9528f2f376:Cam Ward';
console.log('-- the night as it was served --');
for (const x of before.values()) { const dk = dkOf(x);
  console.log(`        ${x.title}: ${x.odds} at ${(x.link || '').replace(/^https:\/\/([^/]+).*/, '$1')}, DraftKings ${dk ? dk.price : 'none'}`); }
ok(/betmgm/.test(before.get(BENGALS).link) && /fanduel/.test(before.get(MCCORD).link) && /fanduel/.test(before.get(BLAZERS).link) && /fanduel/.test(before.get(BRUINS).link),
  "the Bengals' link was BetMGM's, McCord's, the Blazers' and the Bruins' FanDuel's");

// ---- the log rows the legs were read from ------------------------------------------------------
await get('/api/picks');                         // the tables
const ROWS = {
  [BENGALS]: { sport: 'nfl', market: 'h2h', league: 'REG', away: 'NO', home: 'CIN', side: 'home', pick: 'CIN' },
  'soc:c979bd4559d2d81a8e2fe8f2d4aec376:home': { sport: 'soccer', market: 'fav', league: 'seriea', away: 'Monza', home: 'AS Roma', side: 'home', pick: 'AS Roma' },
  'soc:69fc06d019491be2aa1bf69b8f8041e3:away': { sport: 'soccer', market: 'fav', league: 'laliga', away: 'Barcelona', home: 'Deportivo La Coruña', side: 'away', pick: 'Barcelona' },
  [BLAZERS]: { sport: 'nba', market: 'h2h', league: 'reg', away: 'New Orleans Pelicans', home: 'Portland Trail Blazers', side: 'home', pick: 'Portland Trail Blazers' },
  'nba:ml:99e180a053ac5458a110ad902fa0dd6e:away': { sport: 'nba', market: 'h2h', league: 'reg', away: 'Minnesota Timberwolves', home: 'Sacramento Kings', side: 'away', pick: 'Minnesota Timberwolves' },
  [BRUINS]: { sport: 'nhl', market: 'h2h', league: 'reg', away: 'Vancouver Canucks', home: 'Boston Bruins', side: 'home', pick: 'Boston Bruins' },
  [MCCORD]: { sport: 'nflptd', away: 'New York Jets', home: 'Miami Dolphins' },
  [WARD]: { sport: 'nflptd', away: 'Tennessee Titans', home: 'Jacksonville Jaguars' },
  'nfl:ptd:60d0c074801985c1062795362a24200e:Jacoby Brissett': { sport: 'nflptd', away: 'Baltimore Ravens', home: 'Houston Texans' },
  'nfl:ptd:d68dced0b26726890b9c79bd19a5ffe5:Mac Jones': { sport: 'nflptd', away: 'Seattle Seahawks', home: 'San Francisco 49ers' },
};
const LINK_BOOKS = [['draftkings', 'draftkings'], ['fanduel', 'fanduel'], ['betmgm', 'betmgm'], ['caesars', 'williamhill_us'], ['betrivers', 'betrivers']];
const bookOfLink = (u) => (LINK_BOOKS.find(([d]) => String(u || '').includes(`.${d}.`)) || [])[1] || null;
const ins = sq.prepare(`INSERT INTO gmpicks (sport, date, game_id, market, league, commence, side, point, pick, home, away, win_prob, entry_price, close_price,
  book, fair_src, model_ver, entry_at, close_at, link, book_prices) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
for (const [id, r] of Object.entries(ROWS)) {
  const x = before.get(id);
  const ptd = r.sport === 'nflptd';
  const [, event, player] = ptd ? id.match(/^nfl:ptd:([^:]+):(.+)$/) : [];
  const gameId = ptd ? `${event}|${player}` : id.split(':')[id.startsWith('soc:') ? 1 : 2];
  const bp = Object.fromEntries(x.books.map((b) => [b.book, b.link ? [b.price, b.hold, b.link] : [b.price, b.hold]]));
  ins.run(r.sport, '2026-11-29', gameId, ptd ? 'pass_tds' : r.market, ptd ? 'REG' : r.league, x.commence, ptd ? 'under' : r.side, ptd ? 1.5 : null,
    ptd ? `${player} under 1.5` : r.pick, r.home, r.away, x.p, x.odds, x.odds, bookOfLink(x.link), 'pinnacle', 'gm-v2',
    '2026-11-29T08:01:26.259Z', '2026-11-29T08:01:26.259Z', x.link, JSON.stringify(bp));
}
sq.exec(`CREATE TABLE IF NOT EXISTS pricehist (sport TEXT NOT NULL, event_id TEXT NOT NULL, side TEXT NOT NULL, at TEXT NOT NULL,
  commence TEXT, fair REAL, price INTEGER, dk INTEGER, PRIMARY KEY (sport, event_id, side, at))`);
const ph = sq.prepare('INSERT INTO pricehist (sport, event_id, side, at, commence, fair, price, dk) VALUES (?,?,?,?,?,?,?,?)');
for (const [at, fair, price] of before.get(BENGALS).hist) ph.run('nfl', 'f7d3ae7a8fe2438cef7d7d7bc67e31db', 'ml:home', at, before.get(BENGALS).commence, fair, price, -553);
for (const at of ['2026-11-28T08:01:40.700Z', '2026-11-29T08:01:22.571Z']) ph.run('nflptd', '5ea0e3ea5944b0ad5169f21c0787b331|Kyle McCord', 'pass_tds:under', at, before.get(MCCORD).commence, 69.9, -275, null);

// ---- the list rebuilt ---------------------------------------------------------------------------
console.log('\n-- the list at the same moment, rebuilt --');
const P = await get('/api/picks');
if (P.error) console.log(`        error: ${P.error}`);
const after = new Map();
for (const s of ['legs', 'ppPool', 'mlPool']) for (const x of P[s] || []) after.set(x.legId, x);
for (const x of after.values()) console.log(`        ${x.title}: ${x.odds}${x.link ? ` at ${x.link.replace(/^https:\/\/([^/]+).*/, '$1')}` : ', no link'}${x.noDk ? ' (noDk)' : ''} · EV ${x.ev}`);
ok(after.size === before.size && [...before.keys()].every((id) => after.has(id)), `the same ${before.size} legs`);
ok(['legs', 'ppPool', 'mlPool'].every((s) => (P[s] || []).map((x) => x.legId).join() === FX[s].map((x) => x.legId).join()),
  'in the same order on the list, in the PrizePicks entry and in the moneyline entry');
ok([...after.values()].every((x) => x.p === before.get(x.legId).p), 'at the same chances');

console.log('\n-- DraftKings\' price, link and EV --');
const quoted = [...before.values()].filter((x) => dkOf(x));
ok(quoted.length === 9 && quoted.every((x) => { const y = after.get(x.legId), dk = dkOf(x); return y.odds === dk.price && y.link === dk.link; }),
  'the nine legs DraftKings quotes: its price and its link');
const b = after.get(BENGALS), bl = after.get(BLAZERS), br = after.get(BRUINS);
ok(b.odds === -553 && /draftkings/.test(b.link) && bl.odds === -452 && br.odds === -298,
  "the Bengals -553 (BetMGM's -550 was best), the Blazers -452 and the Bruins -298 (FanDuel's -450 and -295)");
ok(quoted.filter((x) => /draftkings/.test(x.link)).every((x) => after.get(x.legId).odds === x.odds && after.get(x.legId).link === x.link),
  'the six whose best price was DraftKings\' already are as they were');
ok(quoted.every((x) => { const y = after.get(x.legId); return y.ev === r1((y.kellyP / 100 * dec(y.odds) - 1) * 100) && y.stake === 0; }),
  "each leg's EV at DraftKings' price, on its stake's chance; none clears it, so no stake");
ok(b.ev === r1((82.6 / 100 * dec(-553) - 1) * 100) && b.ev < r1((82.6 / 100 * dec(-550) - 1) * 100), `the Bengals' EV ${b.ev}%, under the ${r1((82.6 / 100 * dec(-550) - 1) * 100)}% at BetMGM's price`);
ok(quoted.every((x) => after.get(x.legId).spec.book.price === dkOf(x).price), "the spec's book price DraftKings' too, for the slip");
ok(quoted.every((x) => JSON.stringify(after.get(x.legId).books) === JSON.stringify(x.books)), "every book's price kept in the leg's books, best first");

console.log('\n-- a leg DraftKings does not quote --');
const m = after.get(MCCORD);
ok(m && m.noDk === true && m.odds === null && !('link' in m) && !('ev' in m) && !('stake' in m), "McCord's Under 1.5: no price, no link, no EV (noDk)");
ok(m && m.kellyP === 69.9 && m.p === 69.9 && m.spec.book.price === null && m.books.length === 1 && m.books[0].book === 'fanduel',
  'at his chance as before, the spec with no price, and FanDuel\'s -275 still in his books');
ok(P.ppPool.map((x) => x.legId).indexOf(MCCORD) === FX.ppPool.map((x) => x.legId).indexOf(MCCORD) && P.entries.length === FX.entries.length,
  "still the PrizePicks entry's second leg, the entry priced on all five");
ok(![...after.values()].some((x) => x.noDk && x.legId !== MCCORD), 'and only he');

console.log('\n-- its price history --');
ok(Array.isArray(b.hist) && b.hist.length === 3 && b.hist.every((p) => p[2] === -553) && b.hist.map((p) => p[0]).join() === before.get(BENGALS).hist.map((p) => p[0]).join(),
  "the Bengals' reads at DraftKings' price, not the best price's -550 and -549");
ok(!('hist' in m), "McCord's none: DraftKings had no price to draw");

console.log('\n-- the worker\'s pick of the price --');
const wlift = (name) => { const fn = worker.indexOf(`\nfunction ${name}(`);
  if (fn >= 0) { let d = 0; for (let i = worker.indexOf('{', fn); i < worker.length; i++) { if (worker[i] === '{') d++; else if (worker[i] === '}' && --d === 0) return worker.slice(fn + 1, i + 1); } }
  const at = worker.search(new RegExp(`\\n(const|let) ${name} =`));
  if (at < 0) throw new Error(`worker.js has no ${name}`);
  let d = 0;
  for (let i = at + 1; i < worker.length; i++) { const c = worker[i]; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === ';' && d === 0) return worker.slice(at + 1, i + 1); } };
let L = null;
try { L = new Function(['EDGE_BOOK', 'LINK_BOOKS', 'linkBook', 'legAtEdgeBook'].map(wlift).join('\n') + '\nreturn legAtEdgeBook;')(); } catch (e) { ok(false, `legAtEdgeBook lifts out of worker.js (${e.message})`); }
if (L) {
  ok(JSON.stringify(L({ odds: -150 })) === JSON.stringify({ odds: -150, link: null, dk: null }), "an MLB moneyline, one price and no book: left as it was");
  const own = before.get(WARD);
  ok(L({ odds: own.odds, link: own.link }).dk === true && L({ odds: own.odds, link: own.link }).odds === own.odds, "a leg with no list whose own link is DraftKings': its own price");
  ok(L({ odds: -275, link: before.get(MCCORD).link }).dk === false, 'one whose own link is another book\'s: none');
}

// ---- the page ----------------------------------------------------------------------------------
console.log('\n-- the page --');
const src = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n').replace('const fold = !compact && !PICK_OPEN.has(lg.id);', 'const fold = false; // read opened on Why (pickrows.mjs has the fold)');
function closeFrom(text, at, isConst) {
  let depth = 0, seen = false;
  for (let i = at; i < text.length; i++) {
    const c = text[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; }
    else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return text.slice(at, i + 1);
      if (isConst && (text[i + 1] === ';' || text[i + 1] === '\n')) return text.slice(at, i + 2);
    }
  }
  return null;
}
function lift(name) {
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  return closeFrom(src, at, isConst);
}
const rp = lift('renderPicks');
const legRowSrc = "const legRow = (x, compact, foot, best) => legCardHtml(x, compact, foot, best);" /* 2026-12-12: renderPicks no longer has legRow (the Picks refresh draws rows with rfRowHtml and opens legCardHtml under them); the alias it was, kept here so the card's checks run */;
const names = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'mlStakeTitle', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText', 'heroInjLine', 'heroLegHtml',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml'];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const state = { slip: {} };
let F = null;
try {
  F = new Function('state', 'esc', names.filter((n) => src.includes(`function ${n}(`) || src.includes(`const ${n} =`)).map(lift).join('\n')
    + `\n${legRowSrc}\nreturn { legRow, heroLegHtml, legLink };`)(state, esc);
} catch (e) { ok(false, `the leg card and the hero lift out of app.js (${e.message})`); }
if (F) {
  const href = (h) => ((h.match(/class="bet-at[^"]*" href="([^"]*)"/) || [])[1] || '').replace(/&amp;/g, '&');
  const w = after.get(WARD), wh = F.heroLegHtml(w, {}), wc = F.legRow(w, false);
  ok(/Bet at DraftKings ↗/.test(wh) && href(wh) === dkOf(before.get(WARD)).link && /Bet at DraftKings ↗/.test(wc) && href(wc) === href(wh),
    "Cam Ward's Under: DraftKings' button, on the big card and on his row");
  ok(text(wc).includes(`-237 · fair ${w.betAt} · EV ${w.ev}%`), `beside DraftKings' -237: "-237 · fair ${w.betAt} · EV ${w.ev}%"`);
  const mh = F.heroLegHtml(m, {}), mc = F.legRow(m, false);
  ok(!/bet-at/.test(mh) && !/bet-at/.test(mc) && /<div class="hl-edge">Not offered at DraftKings<\/div>/.test(mh) && /<div class="lc-line">Not offered at DraftKings<\/div>/.test(mc),
    "McCord's: no button, and \"Not offered at DraftKings\" where the price line was");
  const bc = F.legRow(b, false);
  // The price's line in For or Against since 2026-12-01 (its tile before).
  ok(!/class="bet-at/.test(bc) && /its -553 price needs/.test(text(bc)) && !/Not offered/.test(bc), "the Bengals, a moneyline: no button as before, what DraftKings' -553 needs on the card");
  // A copy of the list built before (an open tab, or the edge's) carries the best price's link.
  const old = before.get(MCCORD), oh = F.heroLegHtml(old, {}), oc = F.legRow(old, false);
  ok(!/Bet at FanDuel/.test(oh) && !/Bet at FanDuel/.test(oc) && F.legLink(old) === null, "the list as served before: McCord's FanDuel link is no button");
  ok(F.legLink(before.get(BENGALS)) === null, "nor the Bengals' BetMGM one, with no state set");
  state.bank = { state: 'nj' };
  ok(F.legLink(before.get(BENGALS)) === null && F.legLink(w) === w.link, "nor with one: another book's link is never the button; DraftKings' always");
  delete state.bank;
  ok(F.legLink({ link: null }) === null && F.legLink({}) === null, 'no link, no button');
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
