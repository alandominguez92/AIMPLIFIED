// The edge bets' own record, fresh prices behind them, and Picks in the order
// the night asks (2026-10-28).
//
// "Bets with an edge" named bets and kept nothing: nobody could say whether
// its edges were real. And the page led with its likeliest leg -- the Spurs
// at -520, 2.4 points short of the price and a leg PrizePicks does not take.
// The owner's call: log and grade the edge bets with their closing-line
// value, refresh a price shown on an old read, lead with the PrizePicks
// entry, and read the stakes in dollars. What has to hold:
//   - each edge bet is logged the first time the card shows it, at that price,
//     fair, EV and stake; a read with nothing changed writes nothing
//   - its close is the last read of the same side before the start, whether
//     or not it still clears the bar
//   - it grades from the game's own log: a moneyline by the final (the dog's
//     side of a row that logged the favourite as well), a soccer side by the
//     score, three ways
//   - the record: won and lost, units flat and at quarter Kelly, and how many
//     beat the close (EV at the first price on the closing fair)
//   - a bet shown on a price over four hours old buys one read of its league,
//     at most once per league every three hours and eight a day
//   - Picks leads with the PrizePicks entry, then the sportsbook bets, then the
//     likeliest legs; the stakes read in dollars against a bankroll, and the
//     day's sportsbook bets together keep to its daily cap
//
//   - a soccer side whose row its league's latest read did not refresh (its
//     side lost the board's lead, so its price is the old read's) is left off
//
// Real data: production on Oct 27 (tests/fixtures/evbets-20261027.json: the
// NBA and NHL boards of the 7 AM UTC captures, the soccer rows at 1:50 PM
// Pacific, the NBA props legs), its Oct 27 finals with their closing fairs and
// prices (tests/fixtures/edgebets-finals-20261027.json), and its MLS rows at
// 12:45 PM on Oct 28 (tests/fixtures/gm-mls-20261028.json). Each read sees
// only what production had read by then. Tijuana +600 is the card's own bet
// that day; it plays later. The four graded are real games at prices raised
// to clear the bar -- had a book posted the Blazers at +400, the Canucks at
// +300, Sassuolo at +400 and Lazio at +150 -- the Serie A pair read at 10:21
// AM, a minute after production's last read of them. A closing read keeps an
// underdog's 7 AM price, which the export does not carry. Real SQLite and the
// real worker.
//
// Since Nov 27 the card takes DraftKings' price only (the owner's call,
// tests/edgedk.mjs). The four raised prices are DraftKings' here (Sassuolo's
// row was FanDuel's), so the mechanics above are tested as they run now; the
// card's real FanDuel prices that day -- Tijuana +600, CF Montreal +450 and
// the Portland-St. Louis draw +330 -- are priced and no longer bets.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'evbets-20261027.json'), 'utf8'));
const FIN = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'edgebets-finals-20261027.json'), 'utf8')).rows;
const MLS = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'gm-mls-20261028.json'), 'utf8')).rows;
const RealDate = Date;
let NOW = RealDate.parse('2026-10-27T17:21:00Z');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
globalThis.fetch = async () => new Response('{}', { status: 404 });
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')) };
const env = { DB };
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const dec = (am) => (am > 0 ? 1 + am / 100 : 1 + 100 / -am);
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;

// ---- 10:21 AM: the 7 AM boards and the Serie A pair, four prices raised ------------------------
await get('/api/gmpicks-export'); await get('/api/nba-pp'); await get('/api/picks');      // the tables
const board = (b, fix) => ({ ...b, games: b.games.map((g) => fix(g) || g) });
const putBoard = (k, b) => sq.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?, ?, ?, 0)').run(k, JSON.stringify(b), RealDate.parse(b.asOf));
const LAL = '82afe4e0', ANA = '5f16cb74';
putBoard('nba_board:reg', board(F.nbaBoard, (g) => g.id.startsWith(LAL) && { ...g, awayPrice: 400, awayBook: 'draftkings' }));
putBoard('nhl_board:reg', board(F.nhlBoard, (g) => g.id.startsWith(ANA) && { ...g, awayPrice: 300, awayBook: 'draftkings' }));
const gcols = Object.keys(F.gm[0]);
const gins = sq.prepare(`INSERT OR IGNORE INTO gmpicks (${gcols.join(',')}) VALUES (${gcols.map(() => '?').join(',')})`);
const readAt = (r) => r.close_at || r.entry_at;
const SAS = F.gm.find((r) => r.home === 'Sassuolo').game_id;
for (const r of F.gm.filter((x) => x.game_id === SAS)) gins.run(...gcols.map((k) => (k === 'close_price' ? (r.market === 'h2h' ? 400 : 150) : k === 'book' ? 'draftkings' : r[k])));
for (const f of FIN.filter((x) => x.sport !== 'soccer')) {
  const g = [...F.nbaBoard.games, ...F.nhlBoard.games].find((x) => x.id === f.game_id);
  sq.prepare(`INSERT OR IGNORE INTO gmpicks (sport, date, market, league, commence, away, home, side, pick, win_prob, entry_price, close_price, game_id, model_ver)
    VALUES (?, ?, 'h2h', 'reg', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'gm-v2')`).run(f.sport, f.date, g.commence, f.away, f.home, f.side, f.pick,
    f.side === 'home' ? g.homeFair : g.awayFair, f.side === 'home' ? g.homePrice : g.awayPrice, f.side === 'home' ? g.homePrice : g.awayPrice, f.game_id);
}

console.log('-- 10:21 AM Pacific, Oct 27 --');
let p = await get('/api/picks');
for (const b of p.evBets) console.log(`  ${b.label} ${b.price}: fair ${b.fair}% -> +${b.ev}%, stake ${b.stake}%`);
const log = () => sq.prepare('SELECT * FROM edgebets ORDER BY first_ev DESC').all();
let rows = log();
const row = (re) => rows.find((r) => re.test(r.label)) || {};
const same = (b) => rows.some((r) => r.label === b.label && r.first_price === b.price && r.first_fair === b.fair && r.first_ev === b.ev && r.first_stake === b.stake);
ok(rows.length === 4 && ['Blazers ML', 'Canucks ML', 'Sassuolo ML', 'Lazio ML'].every((w) => rows.some((r) => r.label === w)) && p.evBets.length === 4 && p.evBets.every(same),
  `each bet on the card is logged at the price, fair, EV and stake it showed (${rows.map((r) => r.label).join(', ')})`);
ok(!('key' in p.evBets[0]) && !('grade' in p.evBets[0]), 'the page is sent the bets, not how they grade');

const before = JSON.stringify(rows.map((r) => [r.last_at, r.close_at]));
NOW = RealDate.parse('2026-10-27T17:26:00Z');
await get('/api/picks');
rows = log();
ok(JSON.stringify(rows.map((r) => [r.last_at, r.close_at])) === before, 'a read five minutes later with nothing changed writes nothing');

// ---- 1:50 PM: the rest of the day's soccer rows as production had them ------------------------
console.log('\n-- 2 PM Pacific --');
NOW = RealDate.parse('2026-10-27T21:00:00Z');
for (const r of F.gm.filter((x) => x.game_id !== SAS)) gins.run(...gcols.map((k) => r[k]));
p = await get('/api/picks');
rows = log();
for (const b of p.evBets) console.log(`  ${b.label} ${b.price}: fair ${b.fair}% -> +${b.ev}%`);
const tij = row(/Tijuana/), cinRow = F.gm.find((r) => r.pick === 'FC Cincinnati');
ok(!tij.key && !p.evBets.some((b) => b.sport === 'soccer') && (p.priced || []).some((x) => x.label === 'Tijuana ML') && F.gm.find((r) => r.pick === 'Tijuana').book === 'fanduel',
  "the card's own soccer bet that afternoon, Tijuana +600 on 14.6%, was FanDuel's price: not a bet since Nov 27, and still priced for the checker");
ok(!rows.some((r) => /Cincinnati/.test(r.label)) && readAt(cinRow) === '2026-10-27T12:05:55.302Z'
  && F.gm.filter((r) => r.league === 'mls').some((r) => readAt(r) === '2026-10-27T20:30:33.154Z'),
  "FC Cincinnati's +410 is left off: its row kept the 5 AM price after the 1:30 PM read gave its game's lead to another side");

// ---- the closes ---------------------------------------------------------------------------------
console.log('\n-- the closing reads --');
// Before the NHL and NBA late games: each game's closing fair from its row,
// the favourite's closing price, the underdog's 7 AM one.
NOW = RealDate.parse('2026-10-28T01:30:00Z');
const closeBoard = (b) => ({ ...b, asOf: '2026-10-28T01:15:00Z', games: b.games.map((g) => {
  const f = FIN.find((x) => x.game_id === g.id);
  if (!f) return g;
  const home = f.side === 'home' ? f.win_prob : r1(100 - f.win_prob);
  return { ...g, homeFair: home, awayFair: r1(100 - home), ...(f.side === 'home' ? { homePrice: f.close_price } : { awayPrice: f.close_price }) };
}) });
putBoard('nba_board:reg', closeBoard(F.nbaBoard));
putBoard('nhl_board:reg', closeBoard(F.nhlBoard));
p = await get('/api/picks');
rows = log();
for (const r of rows) console.log(`  ${r.label}: first ${r.first_price} on ${r.first_fair}% -> close ${r.close_price} on ${r.close_fair}%`);
const fin = (re, mk) => FIN.find((x) => re.test(`${x.away} @ ${x.home}`) && (!mk || x.market === mk));
ok(row(/Blazers/).close_fair === r1(100 - fin(/Lakers/).win_prob) && row(/Blazers/).close_price === 122 && row(/Canucks/).close_fair === r1(100 - fin(/Ducks/).win_prob),
  `the close is the last read of the side, off the card or not: the Blazers closed on ${row(/Blazers/).close_fair}% (the Lakers ${fin(/Lakers/).win_prob}%), the Canucks on ${row(/Canucks/).close_fair}%`);
ok(row(/Lazio/).close_fair === fin(/Sassuolo/, 'fav').win_prob && row(/Sassuolo/).close_fair === fin(/Sassuolo/, 'h2h').win_prob && row(/Lazio/).close_price === 150,
  "and a soccer side's close is its last read before its kickoff (production's 10:20 AM read, unchanged since)");
ok(!p.evBets.some((b) => /Canucks|Lazio|Sassuolo/.test(b.label)) && row(/Canucks/).first_price === 300, 'off the card by then, the first read still stands as the bet');

// ---- graded, the next morning -----------------------------------------------------------------
console.log('\n-- Oct 28, graded --');
for (const f of FIN) {
  sq.prepare('UPDATE gmpicks SET result = ?, home_score = ?, away_score = ? WHERE game_id = ? AND market = ? AND pick = ?')
    .run(f.result, f.home_score, f.away_score, f.game_id, f.market, f.pick);
}
NOW = RealDate.parse('2026-10-28T15:00:00Z');
p = await get('/api/picks');
rows = log();
for (const r of rows) console.log(`  ${r.label}: ${r.result}`);
ok(row(/Blazers/).result === 'hit' && row(/Canucks/).result === 'hit',
  "the underdogs by the favourites' rows: the Lakers lost 136-129 and the Ducks 6-5, so the Blazers and the Canucks landed");
ok(row(/Lazio/).result === 'hit' && row(/Sassuolo/).result === 'miss', 'soccer by the score: Lazio won 6-2 at Sassuolo');
ok(!rows.some((r) => /Tijuana/.test(r.label)), 'Tijuana, at FanDuel\'s price, never went in the log');

const graded = rows.filter((r) => r.result === 'hit' || r.result === 'miss');
const flat = r2(graded.reduce((s, r) => s + (r.result === 'hit' ? dec(r.first_price) - 1 : -1), 0));
const clv = graded.map((r) => (r.close_fair / 100 * dec(r.first_price) - 1) * 100);
const R = p.edgeRecord;
console.log('  record ' + JSON.stringify(R));
ok(R && R.n === 4 && R.hit === 3 && R.units === flat && R.since === '2026-10-27',
  `the record: 3 of 4 won, ${flat}u at a unit each`);
ok(R.kellyUnits === r2(graded.reduce((s, r) => s + r.first_stake * (r.result === 'hit' ? dec(r.first_price) - 1 : -1), 0)), `and ${R.kellyUnits}% of the bankroll at the quarter-Kelly stakes shown`);
ok(R.clv.n === 4 && R.clv.beat === clv.filter((v) => v > 0).length && R.clv.avg === r1(clv.reduce((a, v) => a + v, 0) / 4),
  `beat the close ${R.clv.beat} of ${R.clv.n}, by ${R.clv.avg}% on average (EV at the first price on the closing fair)`);
// Each day's own, for the page's "Last night" (2026-10-28, tests/flashy.mjs).
const d27 = R.byDay && R.byDay['2026-10-27'];
ok(d27 && d27.n === 4 && d27.hit === 3 && d27.units === flat && d27.clvN === 4 && d27.beat === R.clv.beat && Object.keys(R.byDay).join() === '2026-10-27',
  `and by day: Oct 27, ${d27 && d27.hit} of ${d27 && d27.n}, ${d27 && d27.units}u, beat the close ${d27 && d27.beat} of ${d27 && d27.clvN}`);
// And each bet that day (2026-10-30), for "Last night": which won, which lost.
const gl = (r) => sq.prepare('SELECT label, book, first_price, result FROM edgebets WHERE date = ? AND key = ?').get(r.date, r.key);
const want27 = graded.map(gl).map((r) => `${r.label}|${r.first_price}|${r.book}|${r.result}`).sort().join(';');
ok(d27 && Array.isArray(d27.bets) && d27.bets.map((b) => `${b.label}|${b.price}|${b.book}|${b.result}`).sort().join(';') === want27
  && d27.bets.filter((b) => b.beat).length === d27.beat, `and its bets: ${d27 && (d27.bets || []).map((b) => `${b.label} ${b.price} ${b.result}`).join(', ')}`);

// ---- fresh prices ---------------------------------------------------------------------------------
console.log('\n-- fresh prices --');
const wlift = (name) => { const at = src.indexOf(`async function ${name}(`); let d = 0;
  for (let i = src.indexOf('{', at); i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && --d === 0) return src.slice(at, i + 1); } };
const consts = ['EDGE_STALE_MS', 'EDGE_REFRESH_GAP_MS', 'EDGE_REFRESH_MAX'].map((n) => src.slice(src.indexOf(`const ${n} =`), src.indexOf(';\n', src.indexOf(`const ${n} =`)) + 1)).join('\n');
const reads = [], store = {};
let lean = false;                                     // oddsLean (2026-10-30): tests/histprops.mjs keeps the reserve
// The soccer leagues read that day (soccerLeaguesOn, 2026-11-27; tests/bundesliga.mjs).
const refresh = new Function('h2hCapture', 'soccerIngest', 'ingestNflLines', 'nflBoardData', 'loadFeedCache', 'saveFeedCache', 'ptDateOf', 'NBA_ML', 'NHL_ML', 'soccerLeaguesOn', 'oddsLean',
  consts + '\n' + wlift('refreshEdgePrices') + '\nreturn refreshEdgePrices;')(
  async (e, cfg, lg) => reads.push(`${cfg.sport}:${lg}`), async (e, u) => reads.push(`soccer:${u.searchParams.get('league')}`), async () => reads.push('nfl'), async () => {},
  async (db, k) => (k in store ? { present: true, data: store[k] } : { present: false }), async (db, k, v) => { store[k] = JSON.parse(JSON.stringify(v)); },
  (t) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new RealDate(t)), { sport: 'nba' }, { sport: 'nhl' }, () => ['mls', 'ligamx'], async () => lean);
const at = RealDate.parse('2026-10-27T21:00:00Z');
const scan = { bets: [{ sport: 'soccer', league: 'mls', asOf: '2026-10-27T12:05:55.302Z' }, { sport: 'soccer', league: 'ligamx', asOf: '2026-10-27T20:30:32.836Z' },
  { sport: 'nba', asOf: '2026-10-27T07:00:37.980Z', prop: true }] };
lean = true;
await refresh({ ODDS_API_KEY: 'k' }, scan, at);
ok(reads.length === 0 && !Object.keys(store).length, 'lean, with too few credits left to the renewal, an old price waits for the next board read');
lean = false;
await refresh({ ODDS_API_KEY: 'k' }, scan, at);
ok(reads.join() === 'soccer:mls', "FC Cincinnati's +410, nine hours old at 2 PM, buys one MLS read; Tijuana's, half an hour old, and a prop's buy none");
await refresh({ ODDS_API_KEY: 'k' }, scan, at + 3600e3);
await refresh({ ODDS_API_KEY: 'k' }, scan, at + 3 * 3600e3 + 1);
ok(reads.join() === 'soccer:mls,soccer:mls', 'not again within three hours; again after');
// Every league stale at once, three times through the same Pacific day.
reads.length = 0;
for (const k of Object.keys(store)) delete store[k];
const old = '2026-10-27T00:00:00Z';
const every = { bets: [{ sport: 'nba', asOf: old }, { sport: 'nhl', asOf: old }, { sport: 'nfl', asOf: old }, { sport: 'soccer', league: 'mls', asOf: old }, { sport: 'soccer', league: 'ligamx', asOf: old }] };
for (const t of [at, at + 3 * 3600e3 + 1, at + 6 * 3600e3 + 2]) await refresh({ ODDS_API_KEY: 'k' }, every, t);
ok(reads.length === 8 && reads.slice(0, 5).join() === 'nba:reg,nhl:reg,nfl,soccer:mls,soccer:ligamx', `eight reads a day at most, then none (${reads.join(', ')})`);

// ---- the page ------------------------------------------------------------------------------------
console.log('\n-- the page --');
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
const alift = (name) => { const at2 = app.indexOf(`function ${name}(`); let d = 0;
  for (let i = app.indexOf('{', at2); i < app.length; i++) { if (app[i] === '{') d++; else if (app[i] === '}' && --d === 0) return app.slice(at2, i + 1); } };
const aconst = (name) => { const a = app.indexOf(`const ${name} =`); return app.slice(a, app.indexOf(';\n', a) + 1); };
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const ui = { bank: { amount: null, cap: 5 } };
const P = new Function('esc', 'AM', 'pct0', 'soccerKick', 'PICK_SPORT', 'state', 'shortDay',
  [aconst('TEAM_COLORS'), aconst('MLB_TEAM_ID'), aconst('NHL_PHOTO_SEASON'), alift('headshotUrl'), alift('teamMarkUrl'), alift('initialsOf'), alift('avatarHtml'), alift('faceHtml'), aconst('BOOK_LABEL'), aconst('bkLabel'), aconst('moneyTxt'), aconst('stakeTxt'), alift('bankHtml'), aconst('LINK_BOOK'), aconst('STATE_SLOT'), alift('betLinkHtml'), alift('legLink'), alift('booksHtml'), alift('chkNorm'), alift('priceCheckSides'), alift('priceCheckFind'), alift('priceCheckHitsHtml'), alift('priceCheckHtml'), alift('priceCheckText'), aconst('impPct'), alift('priceSparkHtml'), alift('evBetsHtml'), alift('edgeRecordHtml')].join('\n') + '\nreturn { evBetsHtml, edgeRecordHtml, bankHtml };')(
  esc, (o) => (o > 0 ? '+' + o : String(o)), (v) => `${Math.round(v)}%`, (t) => t, { nba: 'NBA', nhl: 'NHL', soccer: 'Soccer', nfl: 'NFL' }, ui,
  (d) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new RealDate(d + 'T12:00:00Z')));
// The line for the long shots left off since Nov 14 (tests/edgeoff.mjs) follows it; this day was before.
ok(R.book === 'draftkings' && !R.before
  && text(P.edgeRecordHtml({ ...R, offCard: null })) === `At DraftKings since Oct 27: 3 of 4 won · +${flat.toFixed(2)}u at 1 unit each · beat the closing line ${R.clv.beat} of 4 (average ${R.clv.avg > 0 ? '+' : ''}${R.clv.avg}%)`,
  `the card's record line: "${text(P.edgeRecordHtml(R))}"`);
ok(/Logged from Oct 28/.test(P.edgeRecordHtml({ n: 0, clv: { n: 0 } })), 'and before any has graded, that they are being kept');
// The card at 10:21 AM, as it showed them, against a $500 bankroll.
NOW = RealDate.parse('2026-10-27T17:21:00Z');
const nine = log().map((r) => ({ label: r.label, sub: r.sub, sport: r.sport, commence: r.commence, price: r.first_price, fair: r.first_fair, ev: r.first_ev, stake: r.first_stake, betAt: 0, book: r.book }))
  .filter((b) => RealDate.parse(b.commence) > NOW);
const raw = nine.reduce((s, b) => s + b.stake, 0);
ui.bank = { amount: 500, cap: 5 };
const h = text(P.evBetsHtml({ evBets: nine, edgeRecord: R }));
console.log('  ' + h.slice(0, 900));
const scale = 5 / raw, blz = nine.find((b) => /Blazers/.test(b.label));
const blzStake = Math.round(blz.stake * scale * 100) / 100;
const usd = (v) => (v >= 10 ? String(Math.round(v)) : v.toFixed(2));   // whole dollars from $10, cents under
const blzUsd = usd(500 * blzStake / 100);
ok(raw > 5 && new RegExp(`Held to your 5% daily cap: each stake is ${Math.round(scale * 100)}% of its Kelly`).test(h)
  && h.includes(`¼ Kelly $${blzUsd} (${blzStake}%)`) && /¼ Kelly total \$25 \(5%\)/.test(h),
  `the day's bets together (${r1(raw)}% of Kelly) held to the 5% cap, each in dollars: the Blazers $${blzUsd}, $25 in all`);
ok(/Bankroll <b>\$500<\/b> · daily cap 5% \(\$25\)/.test(P.bankHtml()) && /data-action="bank-amount"/.test(P.bankHtml()), 'the bankroll and its cap fold above the cards');
ui.bank = { amount: null, cap: 5 };
ok(/Set your bankroll to see each stake in dollars/.test(P.bankHtml()) && /¼ Kelly \d+(\.\d+)?%/.test(text(P.evBetsHtml({ evBets: [nine[0]] }))), 'without one, a stake reads as a share');

// ---- a side that lost its game's lead, Oct 28 -----------------------------------------------------
console.log('\n-- 12:45 PM Pacific, Oct 28: the MLS --');
NOW = RealDate.parse('2026-10-28T19:45:00Z');
const mcols = Object.keys(MLS[0]).filter((k) => gcols.includes(k));
const mins = sq.prepare(`INSERT OR REPLACE INTO gmpicks (${mcols.join(',')}) VALUES (${mcols.map(() => '?').join(',')})`);
for (const r of MLS) mins.run(...mcols.map((k) => r[k]));
p = await get('/api/picks');
const mls = p.evBets.filter((b) => / · MLS$/.test(b.sub));
console.log('  ' + mls.map((b) => `${b.label} ${b.price} +${b.ev}%`).join(' | '));
const stale = MLS.filter((r) => readAt(r) < '2026-10-28T19:00:00Z');
console.log(`  not read at 12:20 PM: ${stale.map((r) => `${r.pick} (${r.market}, ${readAt(r)})`).join(', ')}`);
// Production listed CF Montreal +450 and the Portland-St. Louis draw +330 that day, both FanDuel's.
const pr = (p.priced || []).filter((x) => / · MLS$/.test(x.sub));
ok(!mls.length && pr.some((x) => x.label === 'CF Montreal ML') && pr.some((x) => x.label === 'Draw' && x.sub.startsWith('Portland Timbers @ St. Louis City SC'))
  && MLS.filter((r) => r.pick === 'CF Montreal' || (r.pick === 'Draw' && r.close_price === 310)).every((r) => r.book === 'fanduel'),
  'the sides the 12:20 PM read priced, CF Montreal +450 and the Portland-St. Louis draw, were FanDuel\'s: priced, and since Nov 27 not bets');
ok(!p.evBets.some((b) => /Cincinnati/.test(b.label)) && !pr.some((x) => /Cincinnati/.test(x.label)) && stale.some((r) => r.pick === 'FC Cincinnati'),
  'and FC Cincinnati +410, on its Oct 27 5 AM price, is not even priced');
// Production's log took it at its first read, before the card left frozen
// rows off: that row is voided, and the record does not count it.
const CIN = 'soc:995383601ec82bc39259205612a1f007:res:FC Cincinnati';
sq.prepare("INSERT INTO edgebets (date, key, sport, market, label, commence, first_price, first_fair, first_ev, first_stake, close_price, close_fair, result) VALUES ('2026-10-28', ?, 'soccer', 'ml', 'FC Cincinnati ML', '2026-10-28T23:30:00Z', 410, 20.7, 5.6, 0.3, 410, 20.7, NULL)").run(CIN);
const before2 = (await get('/api/picks')).edgeRecord;
// It was logged before DraftKings only (no dk), so it sits with the bets before (2026-11-27).
ok(sq.prepare('SELECT result FROM edgebets WHERE key = ?').get(CIN).result === 'void' && before2.n === R.n && before2.void === R.void && before2.clv.n === R.clv.n
  && before2.before && before2.before.void === 1 && before2.before.n === 0 && before2.before.clv.n === 0,
  "the log's FC Cincinnati +410 from production's first read is void, and counts for nothing");
const rp = alift('renderPicks');
// (Since later on 2026-10-28 the "Last night" recap leads: tests/flashy.mjs.)
// Since the page brief (2026-11-16, tests/legcard.mjs): today's legs, props then moneylines, then
// the sportsbook bets, then the site's own entries folded. Since step 5 the slip sits beside the
// legs once a leg is starred (legsCols, tests/slippanel.mjs). Since 2026-12-05 last night's
// results sit under all of it, in `after` (tests/podcard.mjs).
// Since 2026-12-11 (the owner's canvas redesign, rollout step 7) last night's results lead the
// page, then today's legs, Hot players, the bets, the site's entries, soccer props and the record.
ok(/grid\.innerHTML = PICKS_PAGE_HEAD \+ pickJumpHtml\(\) \+ mlbUnreadHtml\(d\) \+ pod \+ legsCols \+ picksHotHtml\(\) \+ bankHtml\(\) \+ evBetsHtml\(d\) \+ siteCard \+ after;/.test(rp) && /Today’s legs<\/h2>/.test(rp) && /The site’s own entries today<\/span>/.test(rp),
  'Picks leads with today\'s legs, then the sportsbook bets, then the site\'s own entries');
// (The state the books' links name rides with them since 2026-10-29: tests/betlinks.mjs.)
ok(/if \(t\.dataset\.action === 'bank-amount' \|\| t\.dataset\.action === 'bank-cap'( \|\| t\.dataset\.action === 'bank-state')?\)/.test(app) && /localStorage\.setItem\('aimplified_bankroll'/.test(app), 'the bankroll is kept on the device');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
