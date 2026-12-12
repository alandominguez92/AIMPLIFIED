// DraftKings' line both ways on a prop leg (2026-12-05, the owner: "i mostly use prizepicks and
// draftkings second. yes show next to it"), and the books' chance beside his hit rates.
//
// The analysis sites the owner reads show a prop as "O -114 U -114". A leg here showed DraftKings'
// under alone ("book u7.5 -137" on the NBA tab, the under's price on a passing-TD leg), and
// nothing of the over. What has to hold:
//   - the NBA and NHL props reads keep DraftKings' main line on each leg both ways, as
//     [line, over, under] -- the number it quotes both ways nearest an even price, the one
//     bookUndersJson keeps for it -- and none where DraftKings has no such line; a later read
//     replaces it, and one where DraftKings has taken the line down leaves none, not the old price
//   - the passing-TD log keeps DraftKings' over and under at 1.5 on the under's row
//   - /api/nba-pp and /api/nhl-pp carry it on each leg; Picks' legs carry it (dkOu)
//   - the leg card says "DraftKings 7.5 O +104 U -137", the pick's side in bold, the edge after it
//     where there is one; a leg read before this has the price line it had
//   - the hit-rate row ends with a Books box: the sharp books' chance of the pick's side at its
//     line, or with none, DraftKings' own de-vigged where its line is the one shown
//   - the NBA tab's "book u7.5 -137" tag goes where DraftKings' line is on the card; a leg priced
//     at FanDuel's line alone keeps it
//
// Real data: production's NBA props read of Nets at Celtics at 10:45 PM Pacific on Oct 26
// (tests/fixtures/odds-nba-pp-raw-20261027.json) made into legs by the worker's own nbaPpLegs
// (the model's priors are stand-ins, as tests/edgedk.mjs has them: nothing here reads the model);
// the first real NHL capture, Mammoth at Kraken on Oct 22, with its skaters' NHL stats
// (odds-nhl-pp-ec5f71ec-20261022.json), made into legs by nhlPpLegs; Panthers at Packers'
// passing-TD props of Oct 29 (odds-nfl-ptd-links-20261029.json) and that day's game lines
// (odds-nfl-links-20261029.json), through the real capture; and production's Picks of Nov 29
// (picks-20261129.json) for a leg read before DraftKings' both ways were kept. The re-read is the
// real one with DraftKings moving Tatum's rebounds to O +110 / U -145 and taking Sharpe's assists down; Bryce
// Young's under is set to a 62% chance (the read had it at 54) so Picks lists it. Real SQLite and
// the real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const read = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
const NBA_RAW = read('odds-nba-pp-raw-20261027.json'), NBA_EV = NBA_RAW.payload;
const NHL_REC = read('odds-nhl-pp-ec5f71ec-20261022.json'), NHL_EV = NHL_REC.payload;
const GL = read('odds-nfl-links-20261029.json').events, PTD = read('odds-nfl-ptd-links-20261029.json').event;
const PICKS = read('picks-20261129.json');
const RealDate = Date;
let NOW = RealDate.parse('2026-10-27T22:30:00Z');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const hdr = { 'x-requests-last': '1', 'x-requests-remaining': '35000', 'x-requests-used': '65000' };
globalThis.fetch = async (u) => {
  const url = String(u);
  if (!/api\.the-odds-api\.com/.test(url)) return new Response('{}', { status: 404 });
  const ev = url.match(/americanfootball_nfl\/events\/([0-9a-f]+)\/odds/);
  const body = ev ? (ev[1] === PTD.id ? PTD : { ...GL.find((e) => e.id === ev[1]), bookmakers: [] })
    : /americanfootball_nfl\/events\?/.test(url) ? GL.map(({ bookmakers, ...e }) => e)
      : /americanfootball_nfl\/odds/.test(url) ? GL : null;
  return body ? new Response(JSON.stringify(body), { status: 200, headers: hdr }) : new Response('{}', { status: 404 });
};
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: st.all(...a), meta: {} };
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const env = { DB, ODDS_API_KEY: 'test-key', ADMIN_KEY: 't' };
const worker = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(worker).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u, { headers: { 'x-admin-key': 't' } }), env, { waitUntil: () => {} })).json();
const wlift = (name) => { const fn = worker.indexOf(`\nfunction ${name}(`) >= 0 ? worker.indexOf(`\nfunction ${name}(`) : worker.indexOf(`\nasync function ${name}(`);
  if (fn >= 0) { let d = 0; for (let i = worker.indexOf('{', fn); i < worker.length; i++) { if (worker[i] === '{') d++; else if (worker[i] === '}' && --d === 0) return worker.slice(fn + 1, i + 1); } }
  const at = worker.search(new RegExp(`\\n(const|let) ${name} =`));
  if (at < 0) throw new Error(`worker.js has no ${name}`);
  let d = 0;
  for (let i = at + 1; i < worker.length; i++) { const c = worker[i]; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === ';' && d === 0) return worker.slice(at + 1, i + 1); } };

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
// DraftKings' quote of a player's prop as the read has it, straight from the payload.
const dkQuote = (ev, mk, player) => {
  const m = (ev.bookmakers.find((b) => b.key === 'draftkings').markets || []).find((x) => x.key === mk);
  const mine = m ? m.outcomes.filter((o) => o.description === player) : [];
  const ov = mine.find((o) => o.name === 'Over'), un = mine.find((o) => o.name === 'Under');
  return ov && un && ov.point === un.point ? [un.point, ov.price, un.price] : null;
};

let W;
try {
  W = new Function(['NBA_SHARP', 'NBA_PROP_SHARP', 'amProb', 'shinDevig', 'poissonCdf', 'negBinomCdf', 'round1', 'normName', 'NFL_NAME_SUFFIX', 'nflBaseName',
    'nbaBaseName', 'NBA_NAME_ALIAS', 'NBA_ALIAS', 'nbaName', 'nbaSharpUnder', 'NBA_DISP', 'DFS_BOOKS', 'EDGE_BOOK', 'propMainLine', 'bookUndersJson', 'dkOuJson',
    'NBA_PP_MARKETS', 'NBA_PRIOR_K', 'nbaPpLegs', 'NHL_PP_MARKETS', 'NHL_PRIOR_K', 'NHL_TOI_MIN', 'nhlName', 'nhlSkaterMap', 'nhlPpLegs',
    'ptDateOf', 'NBA_PP_VER', 'logNbaPp', 'logNhlPp'].map(wlift).join('\n')
    + '\nreturn { nbaPpLegs, nbaName, nhlPpLegs, nhlSkaterMap, logNbaPp, logNhlPp };')();
} catch (e) { console.log(`  FAIL  the props reads lift out of worker.js (${e.message})`); process.exit(1); }

await get('/api/gmpicks-export'); await get('/api/nba-pp'); await get('/api/nhl-pp'); await get('/api/picks');      // the tables

// ---- the NBA read ---------------------------------------------------------------------------------
console.log('-- Nets at Celtics, Oct 26 at 10:45 PM Pacific --');
const byName = new Map();
for (const m of NBA_EV.bookmakers.find((b) => b.key === 'prizepicks').markets) for (const o of m.outcomes) byName.set(W.nbaName(o.description), { id: o.description, gp: 10, tm: null, threes: 2, ast: 4, reb: 6, blk: 1, stl: 1, min: 30 });
const legs = W.nbaPpLegs(NBA_EV, { byName }, new Map());
const leg = (ls, player, market) => ls.find((x) => x.player === player && x.market === market);
const MKEY = { ast: 'player_assists', reb: 'player_rebounds', threes: 'player_threes', blk: 'player_blocks', stl: 'player_steals' };
const TAT = leg(legs, 'Jayson Tatum', 'reb'), SHR = leg(legs, "Day'Ron Sharpe", 'reb'), SHA = leg(legs, "Day'Ron Sharpe", 'ast'), PRI = leg(legs, 'Payton Pritchard', 'ast');
const ou = (x) => (x && x.dk_ou ? JSON.parse(x.dk_ou) : null);
console.log('  ' + [TAT, SHR, SHA, PRI].map((x) => `${x.player} ${x.market} PP ${x.point}: DraftKings ${JSON.stringify(ou(x))}`).join(' | '));
ok(same(ou(TAT), [8.5, -112, -117]) && same(ou(SHA), [2.5, -112, -117]) && SHR.point === 8 && same(ou(SHR), [7.5, -141, 107]),
  "Tatum's rebounds at DraftKings 8.5, O -112 U -117; Sharpe's assists 2.5, O -112 U -117; his rebounds at DraftKings' own 7.5 (PrizePicks 8)");
ok(PRI && PRI.dk_ou === null && PRI.book_line === 4.5, "Pritchard's assists, which DraftKings didn't quote, have none (FanDuel's 4.5 is the book line)");
const withDk = legs.filter((x) => dkQuote(NBA_EV, MKEY[x.market], x.player));
ok(withDk.length >= 6 && withDk.every((x) => same(ou(x), dkQuote(NBA_EV, MKEY[x.market], x.player)))
  && legs.filter((x) => !dkQuote(NBA_EV, MKEY[x.market], x.player)).every((x) => x.dk_ou === null),
  `every leg as DraftKings quoted it, both ways (${withDk.length} of ${legs.length}), and none where it didn't`);
ok(withDk.every((x) => JSON.parse(x.book_unders).draftkings[0] === ou(x)[0]), "its line is the one book_unders keeps for DraftKings");

// ---- the log and the feed ------------------------------------------------------------------------
await W.logNbaPp(DB, 'reg', legs, false);
const row = (player, market) => sq.prepare('SELECT dk_ou, close_at FROM nbapp WHERE player = ? AND market = ?').get(player, market) || {};
ok(same(JSON.parse(row('Jayson Tatum', 'reb').dk_ou || 'null'), [8.5, -112, -117]) && row('Payton Pritchard', 'ast').dk_ou == null, 'the first read logs it');
// The pre-tip read: DraftKings moves Tatum's rebounds and takes Sharpe's assists down.
const dkMarket = (mk, f) => ({ ...NBA_EV, bookmakers: NBA_EV.bookmakers.map((b) => (b.key !== 'draftkings' ? b : { ...b, markets: b.markets.map((m) => (m.key !== mk ? m : { ...m, outcomes: f(m.outcomes) })) })) });
let moved = dkMarket('player_rebounds', (os) => os.map((o) => (o.description === 'Jayson Tatum' ? { ...o, price: o.name === 'Over' ? 110 : -145 } : o)));
moved = { ...moved, bookmakers: moved.bookmakers.map((b) => (b.key !== 'draftkings' ? b : { ...b, markets: b.markets.map((m) => (m.key !== 'player_assists' ? m : { ...m,
  outcomes: m.outcomes.filter((o) => o.description !== "Day'Ron Sharpe") })) })) };
NOW = RealDate.parse('2026-10-27T22:15:00Z');
await W.logNbaPp(DB, 'reg', W.nbaPpLegs(moved, { byName }, new Map()), true);
ok(same(JSON.parse(row('Jayson Tatum', 'reb').dk_ou || 'null'), [8.5, 110, -145]) && row("Day'Ron Sharpe", 'ast').dk_ou == null && row("Day'Ron Sharpe", 'ast').close_at,
  "the pre-tip read replaces it: Tatum's at O +110 U -145; Sharpe's assists, which DraftKings took down, have none, not the old price");
NOW = RealDate.parse('2026-10-27T22:30:00Z');
const nb = await get('/api/nba-pp');
const fl = (d, player, market) => (d.legs || []).find((x) => x.player === player && x.market === market) || {};
ok(same(fl(nb, 'Jayson Tatum', 'reb').dk_ou, [8.5, 110, -145]) && fl(nb, "Day'Ron Sharpe", 'ast').dk_ou === null && fl(nb, 'Payton Pritchard', 'ast').dk_ou === null
  && same(fl(nb, "Day'Ron Sharpe", 'reb').dk_ou, [7.5, -141, 107]),
  `/api/nba-pp carries it on each leg: Tatum's rebounds ${JSON.stringify(fl(nb, 'Jayson Tatum', 'reb').dk_ou)}, Sharpe's ${JSON.stringify(fl(nb, "Day'Ron Sharpe", 'reb').dk_ou)}`);

// ---- the NHL read ---------------------------------------------------------------------------------
console.log('\n-- Mammoth at Kraken, Oct 22 --');
const stats = (season) => { const k = Object.keys(NHL_REC).find((u) => u.includes(`seasonId=${season}`)); return (NHL_REC[k].data || []).map((x) => ({ id: String(x.playerId), name: x.skaterFullName,
  team: String(x.teamAbbrevs || '').split(',').pop() || null, pos: x.positionCode, gp: x.gamesPlayed, g: x.goals, a: x.assists, p: x.points, toi: x.timeOnIcePerGame != null ? x.timeOnIcePerGame / 60 : null })); };
const nl = W.nhlPpLegs(NHL_EV, W.nhlSkaterMap(stats('20252026')), W.nhlSkaterMap(stats('20262027')));
const SER = leg(nl, 'Mikhail Sergachev', 'ast'), MCC = leg(nl, 'Jared McCann', 'pts');
const NHL_MKEY = { ast: 'player_assists', pts: 'player_points' };
console.log('  ' + nl.map((x) => `${x.player} ${x.market} ${x.point}: ${x.dk_ou}`).join(' | '));
ok(SER && same(ou(SER), [0.5, -110, -120]) && MCC && same(ou(MCC), [0.5, -110, -120]), "Sergachev's assists and McCann's points at DraftKings 0.5, O -110 U -120");
ok(nl.length >= 4 && nl.every((x) => same(ou(x), dkQuote(NHL_EV, NHL_MKEY[x.market], x.player))), `every NHL leg as DraftKings quoted it (${nl.length})`);
NOW = RealDate.parse('2026-10-23T00:30:00Z');
await W.logNhlPp(DB, nl, false);
const nh = await get('/api/nhl-pp');
ok(same(fl(nh, 'Mikhail Sergachev', 'ast').dk_ou, [0.5, -110, -120]) && same(fl(nh, 'Vince Dunn', 'pts').dk_ou, [0.5, -105, -130]),
  `/api/nhl-pp carries it: Sergachev's assists ${JSON.stringify(fl(nh, 'Mikhail Sergachev', 'ast').dk_ou)}`);

// ---- the passing TDs ------------------------------------------------------------------------------
console.log('\n-- Panthers at Packers, Oct 29 --');
NOW = RealDate.parse('2026-10-29T19:27:00Z');
await get('/api/nfl-ingest'); NOW += 60e3;
await get('/api/nfl-capture'); NOW += 60e3;
await get('/api/nfl-capture');
const ptd = (who) => sq.prepare("SELECT dk_ou, win_prob FROM gmpicks WHERE sport = 'nflptd' AND game_id = ?").get(`${PTD.id}|${who}`) || {};
console.log(`  Jordan Love ${ptd('Jordan Love').dk_ou} | Bryce Young ${ptd('Bryce Young').dk_ou}`);
ok(same(JSON.parse(ptd('Jordan Love').dk_ou || 'null'), [1.5, -154, 121]) && same(JSON.parse(ptd('Bryce Young').dk_ou || 'null'), [1.5, 100, -128]),
  "each under's row keeps DraftKings at 1.5 both ways: Love O -154 U +121, Young O +100 U -128");
sq.prepare("UPDATE gmpicks SET win_prob = 62 WHERE sport = 'nflptd' AND game_id = ?").run(`${PTD.id}|Bryce Young`);
NOW += 5 * 60e3;
const pk = await get('/api/picks');
const all = [...(pk.legs || []), ...(pk.ppPool || []), ...(pk.ppBench || [])];
const YNG = all.find((x) => x.kind === 'nfl_ptd' && /^Bryce Young/.test(x.title));
ok(YNG && same(YNG.dkOu, [1.5, 100, -128]) && YNG.odds === -128, `Picks' leg carries it: ${YNG ? `${YNG.title} at ${YNG.odds}, dkOu ${JSON.stringify(YNG.dkOu)}` : 'not listed'}`);

// ---- the page ---------------------------------------------------------------------------------------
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
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml',
  'MARKET_SHORT', 'NBA_MK', 'NHL_MK', 'ppMoreMk', 'ppMoreLeg', 'sharpBooksText', 'sharpTag', 'ppBookLine', 'nbaBookChip'];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const state = { slip: {} };
let F = null;
try {
  F = new Function('state', 'esc', names.filter((n) => src.includes(`function ${n}(`) || src.includes(`const ${n} =`)).map(lift).join('\n')
    + `\n${legRowSrc}\nreturn { legRow, legTrendHtml, ppBookLine, ppMoreLeg, legCardHtml, nbaBookChip };`)(state, esc);
} catch (e) { ok(false, `the leg card lifts out of app.js (${e.message})`); }
if (F && YNG) {
  const c = F.legRow(YNG, false), t = text(c);
  console.log(`  ${(t.match(/DraftKings 1\.5.*?(?= Bet at| $)/) || [t.slice(0, 160)])[0]}`);
  ok(/DraftKings 1\.5 O \+100 U -128/.test(t) && /<span class="lc-ou on"><i>U<\/i> -128<\/span>/.test(c) && /<span class="lc-ou"><i>O<\/i> \+100<\/span>/.test(c),
    'his open card: "DraftKings 1.5 O +100 U -128", the under, his pick, in bold');
  ok(/U -128 · fair /.test(t) && !/<div class="lc-line">-128/.test(c), "the edge runs on after it, in the price line's place");
  ok(/DraftKings 1\.5 O \+100 U -128/.test(text(F.legCardHtml(YNG, false, '', true, { same: new Map(), topMl: null, sport: 'nba' }))), "a sport tab's large card says it too (Picks' opens it on Why since 2026-12-06)");
  ok(!/DraftKings 1\.5/.test(F.legRow(YNG, true)), 'folded, the card is as it was');
}
if (F) {
  // A leg read before Dec 5: Cam Ward's, as served on Nov 29.
  const ward = PICKS.ppPool.find((x) => /^Cam Ward/.test(x.title)), wc = F.legRow(ward, false), wt = text(wc);
  ok(!/DraftKings \d/.test(wt) && /<div class="lc-line">-237 · fair /.test(wc.replace(/<span class="pk-edge[^>]*>/g, '')), "a leg read before has its price line as it was (Cam Ward's -237)");
  const boxOf = (h) => text((h.match(/<span class="lgm-w lgm-bk [^"]*"[^>]*>.*?<\/span><\/span>/) || [''])[0]);
  console.log(`  Cam Ward's row: ${text((wc.match(/<span class="lgm-win[^"]*"[\s\S]*?<\/span><\/span><\/span>/) || [''])[0])}`);
  ok(/has-bk/.test(wc) && boxOf(wc) === `Books ${Math.round(ward.p)}% sharp`, `his hit rates end with the books' chance of his under, the sharp books' own: "${boxOf(wc)}"`);
  // The same box on other kinds of leg, drawn over his real games.
  const books = (x) => boxOf(F.legTrendHtml(x));
  ok(books({ ...ward, kind: 'nba_pp', sharp: 56.4, dkOu: [1.5, 110, -145] }) === 'Books 56% sharp', "an NBA leg the sharp books priced: theirs, not DraftKings'");
  // An NHL More from the feed, as its card makes it: no sharp books, DraftKings at the same 0.5.
  const ser = F.ppMoreLeg(fl(nh, 'Mikhail Sergachev', 'ast'), 'nhl'), serLeg = { ...ward, kind: 'nhl_more', p: 60, spec: ser.spec, dkOu: fl(nh, 'Mikhail Sergachev', 'ast').dk_ou };
  const dkMore = Math.round((110 / 210) / (110 / 210 + 120 / 220) * 1000) / 10;
  ok(books(serLeg) === `Books ${Math.round(dkMore)}% DK`, `an NHL More with no sharp price: DraftKings' own, its O -110 U -120 de-vigged (${dkMore}%): "${books(serLeg)}"`);
  ok(books({ ...serLeg, spec: { ...serLeg.spec, pp: { ...serLeg.spec.pp, line: 1.5 } } }) === '' && /lgm-win/.test(F.legTrendHtml({ ...serLeg, spec: { ...serLeg.spec, pp: { ...serLeg.spec.pp, line: 1.5 } } })),
    "none where DraftKings' line is not the one shown; his rates as before");
  ok(books({ ...ward, kind: 'nhl_ml', sharp: 70, spec: { ...ward.spec, market: 'ml', pp: null } }) === '', 'and none on a moneyline');
  // The NBA tab's third line.
  const bt = text(F.ppBookLine(fl(nb, 'Jayson Tatum', 'reb'), '')), bp = text(F.ppBookLine(fl(nb, 'Payton Pritchard', 'ast'), ''));
  console.log(`  NBA tab: Tatum "${bt}" | Pritchard "${bp}"`);
  // Since 2026-12-08 the tag is gone from both; Pritchard's FanDuel line is a chip of its own.
  const pc = F.nbaBookChip(fl(nb, 'Payton Pritchard', 'ast'));
  ok(!/book u/.test(bt) && !/book u/.test(bp) && F.nbaBookChip(fl(nb, 'Jayson Tatum', 'reb')) === null && pc && pc.line === 4.5 && pc.price === -128 && pc.src === 'FD',
    `the NBA tab's "book u…" tag gone; Tatum's line is DraftKings' chip, Pritchard's a chip of FanDuel's: ${JSON.stringify(pc)}`);
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
