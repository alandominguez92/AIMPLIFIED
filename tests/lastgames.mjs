// A leg's last games as bars, with a row of hit rates over them (2026-11-30, the design review's
// step 3; the owner: "go with step 3, show me first"). The ten number squares under a prop leg
// become: his hit rate over his last 5, 10 and 20 games, the season and tonight's opponent, each
// colored against the entry's break-even a leg as the big % is; then his last ten as bars with
// PrizePicks' line dashed across them, each game's number and the club he played under its bar,
// tonight's slot at the end. The squares stay, as a setting ("Squares"). What has to hold:
//
//   the worker
//   - a trend carries its season's games (g), oldest first, each [stat, club, "MM-DD"]; vals and
//     hit stay the last ten's, as the squares and the run tag read them
//   - the NHL's come from its own game log, the club its opponentAbbrev; a log kept before the club
//     was (today) is read again rather than used for six hours more
//   - the NFL passing TDs' come from the log's graded games, the club the other one of the two by
//     his team now; his team not known, none
//   - the NBA's come from nba_box, the club the other team in the same box score
//   - the NBA tab feed's legs carry g too (legSeasonGames); a read that fails leaves them as they were
//   - the NHL's logs are asked NHL_LOG_LANES at a time, and once the NHL refuses one (429) the build
//     asks no more; the next build asks only what it still lacks (2026-12-01: the NHL tab's first
//     build after this shipped asked 40 at once and 21 came back empty)
//   the page
//   - the windows: L5, L10, L20 where he has more games than that, the season, v OPP where he has
//     met tonight's opponent; with his last values only (the props cards), L5 and the lot
//   - each rate against the entry's break-even a leg: more than a point over, within a point,
//     more than a point short, to a tenth as the big % reads; fewer than five games, plain
//   - the bars: his last ten, the pick's way sky blue (h), the other gray (m) (teal and coral until
//     2026-12-11), the line at its share of
//     the scale, the clubs under them, tonight's slot only where tonight's club is known
//   - tonight's club from the leg: the NBA's and the NHL's by nickname, the NFL's from the game's
//     own codes; a team not in the game, none
//   - a line set on a leg moves the hits with it, and Picks keeps his games at a set line
//   - Detailed draws it; Simple keeps the run tag; set to Squares, the boxes exactly as before
//   - the tab cards take the feed's g first (propTrend), the props cards their last ten
//   - the setting sits with the lines behind the "?", and is kept between visits
//
// Real data: the NHL's game logs of Matthew Tkachuk read Nov 30 (tests/fixtures/
// nhl-gamelog-20261130.json, 27 games) and Dylan Strome's on Oct 29 (nhl-gamelog-20261029.json);
// production's passing-TD log, Weeks 3-7 (gmpicks-nflptd-20261027.json); the league's box scores to
// Nov 18 (nba-box-league-to-20261118.json), read to Nov 15; the NBA tab's feed on Nov 16
// (nba-pp-20261116.json); Picks on Nov 14 at 10 PM Pacific (picks-20261114-2200.json).
//
//   node tests/lastgames.mjs
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(BOARD, f), 'utf8').replace(/\r\n/g, '\n');
const fx = (f) => JSON.parse(read(`tests/fixtures/${f}`));
const TK = fx('nhl-gamelog-20261130.json').logs['8479314'];
const OCT29 = fx('nhl-gamelog-20261029.json').logs;
const PTD = fx('gmpicks-nflptd-20261027.json').rows;
const BOX = fx('nba-box-league-to-20261118.json');
const NBAPP = fx('nba-pp-20261116.json');
const PK = fx('picks-20261114-2200.json');
const RealDate = Date;
let NOW = RealDate.parse(PK.asOf);
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const LOGS = { 8479314: TK, ...OCT29 };
const asked = [];
globalThis.fetch = async (u) => {
  const m = String(u).match(/^https:\/\/api-web\.nhle\.com\/v1\/player\/(\d+)\/game-log\/now$/);
  asked.push(String(u));
  return m && LOGS[m[1]] ? new Response(JSON.stringify(LOGS[m[1]]), { status: 200 }) : new Response('{}', { status: 404 });
};

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

// --- D1 as SQLite: a statement in a batch answers its rows, as D1's does ---
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: st.all(...a), meta: {} };
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')) };

// --- the worker's pieces, by name ---
const src = read('worker.js');
const wlift = (name) => { let at = src.indexOf(`function ${name}(`); if (at < 0) throw new Error(`worker.js has no ${name}`); if (src.slice(at - 6, at) === 'async ') at -= 6; let dd = 0;
  for (let i = src.indexOf(') {', at) + 2; i < src.length; i++) { if (src[i] === '{') dd++; else if (src[i] === '}' && --dd === 0) return src.slice(at, i + 1); } };
const cst = (name) => { const at = src.indexOf(`const ${name} =`); if (at < 0) throw new Error(`worker.js has no ${name}`); return src.slice(at, src.indexOf(';\n', at) + 1); };
let W;
try {
  W = new Function(['TREND_N', 'TREND_SEASON_MAX', 'NHL_LOG_TTL_MS', 'NHL_LOG_STAT', 'NHL_LOG_LANES', 'NFL_NAME_SUFFIX', 'nflBaseName', 'NFL_PASS_TD_LINE', 'NFL_ABBR', 'nflAbbr',
    'NBA_BOX_STATS', 'NBA_COMBOS', 'NBA_SEASON_FROM', 'nbaPropMarket', 'trendGames', 'nhlGamesOf', 'nbaGamesOf'].map(cst)
    .concat(['trendOf', 'ensureFeedCacheSchema', 'loadFeedCache', 'saveFeedCache', 'nhlGameLog', 'nhlGameLogs', 'nhlTrends', 'normName', 'ptdTrends', 'nbaStat',
      'nbaSeasonGames', 'nbaTrends', 'legSeasonGames'].map(wlift)).join('\n')
    + '\nreturn { nhlGameLog, nhlGameLogs, nhlTrends, ptdTrends, nbaSeasonGames, nbaTrends, legSeasonGames, nbaGamesOf, nbaPropMarket, trendOf, nhlGamesOf, loadFeedCache, saveFeedCache, NHL_LOG_LANES };')();
} catch (e) { console.log(`  FAIL  the trends lift out of worker.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

console.log('-- 1. the NHL: the season from its own log, each game with the club he played --');
const nhlLeg = (id, market, line) => ({ legId: `nhl:${id}:${market}`, kind: 'nhl_more', spec: { sport: 'nhl', playerId: id, market, side: 'Over', pp: { line } } });
const tk = (await W.nhlTrends(DB, [nhlLeg('8479314', 'ast', 0.5)])).get('nhl:8479314:ast');
const tkOld = TK.gameLog.slice().reverse();
const overs = (xs, k = 'assists', line = 0.5) => xs.filter((x) => x[k] > line).length;
console.log(`        ${tk ? tk.g.map((e) => `${e[0]} ${e[1]}`).join(', ') : 'none'}`);
ok(tk && Array.isArray(tk.g) && tk.g.length === 27 && JSON.stringify(tk.g[0]) === '[0,"CAR","09-29"]' && JSON.stringify(tk.g[26]) === '[0,"TBL","11-28"]',
  "Tkachuk's 27 games, Sep 29 at Carolina first and Nov 28 against Tampa Bay last");
ok(tk && tk.g.every((e, i) => e[0] === tkOld[i].assists && e[1] === tkOld[i].opponentAbbrev && e[2] === tkOld[i].gameDate.slice(5)),
  "each his assists, the NHL's code for the club he played, and the day, oldest first");
ok(tk && tk.vals.join() === tkOld.slice(-10).map((x) => x.assists).join() && tk.hit === overs(tkOld.slice(-10)) && tk.side === 'over' && tk.line === 0.5,
  `vals and hit stay his last ten: ${tk && tk.vals.join(',')}, over 0.5 in ${tk && tk.hit}`);
const keptTk = (await W.loadFeedCache(DB, 'nhl_log:8479314')).data;
ok(Array.isArray(keptTk) && keptTk.length === 27 && keptTk.every((x, i) => x.o === TK.gameLog[i].opponentAbbrev), 'the log kept six hours carries the club');
// A log kept before today has no club: read again at once, not used for six hours more.
await W.saveFeedCache(DB, 'nhl_log:8478440', OCT29['8478440'].gameLog.map((g) => ({ d: g.gameDate, goals: g.goals, assists: g.assists, points: g.points, shots: g.shots })));
const n0 = asked.length;
const strome = await W.nhlGameLog(DB, '8478440');
ok(asked.length === n0 + 1 && strome.length === 11 && strome.every((x, i) => x.o === OCT29['8478440'].gameLog[i].opponentAbbrev),
  "Strome's log kept without the club is read again at once, and comes back with it (PHI on Oct 28)");
NOW += 3600e3;
const n1 = asked.length;
await W.nhlGameLog(DB, '8478440');
ok(asked.length === n1, 'kept with it, an hour on it answers without a read');
NOW = RealDate.parse(PK.asOf);

console.log('\n-- 2. the passing-TD unders: the club, by his team now --');
sq.prepare('CREATE TABLE gmpicks (sport TEXT, date TEXT, game_id TEXT, market TEXT, result TEXT, home TEXT, away TEXT, home_score INTEGER, PRIMARY KEY (sport, date, game_id, market))').run();
for (const r of PTD) sq.prepare('INSERT INTO gmpicks VALUES (?,?,?,?,?,?,?,?)').run(r.sport, r.date, r.game_id, r.market, r.result, r.home, r.away, r.home_score);
const qb = (name, team) => ({ legId: `ptd:${name}:${team || '-'}`, kind: 'nfl_ptd', spec: { sport: 'nfl', player: name, team: team || null, market: 'pass_tds', side: 'Under', pp: { line: 1.5 } } });
const p = await W.ptdTrends(DB, [qb('Jordan Love', 'GB'), qb('Jordan Love')]);
const love = p.get('ptd:Jordan Love:GB'), loveNo = p.get('ptd:Jordan Love:-');
console.log(`        ${love ? JSON.stringify(love.g) : 'none'}`);
ok(love && JSON.stringify(love.g) === JSON.stringify([[2, 'ATL', '09-24'], [2, 'TB', '10-04'], [2, 'CHI', '10-11'], [1, 'DAL', '10-18'], [2, 'DET', '10-25']]),
  "Jordan Love's Weeks 3-7: Atlanta and Chicago and Dallas at home, Tampa Bay and Detroit away -- the other club each time");
ok(love && love.vals.join() === '2,2,2,1,2' && love.hit === 1, 'his touchdowns and the one under, as before');
ok(loveNo && loveNo.g.every((e) => e[1] === null) && loveNo.vals.join() === '2,2,2,1,2', 'with his team not known, no club: the games, never a guess');

console.log('\n-- 3. the NBA: nba_box, the club the other team in the box score --');
const COLS = ['pts', 'reb', 'ast', 'threes', 'fg3a', 'fgm', 'fga', 'ftm', 'fta', 'oreb', 'dreb', 'stl', 'blk', 'tov', 'pf'];
sq.prepare(`CREATE TABLE nba_box (game_id TEXT NOT NULL, date TEXT NOT NULL, season_type INTEGER, player_id TEXT NOT NULL, player TEXT, team TEXT, min REAL, dnp INTEGER,
  ${COLS.map((k) => `${k} INTEGER`).join(', ')}, PRIMARY KEY (game_id, player_id))`).run();
// The box scores up to the feed's night (Nov 16, Pacific): what nba_box held when it was read.
const CUT = '2026-11-16';
const ins = sq.prepare(`INSERT INTO nba_box VALUES (${Array(8 + COLS.length).fill('?').join(',')})`);
for (const r of BOX.rows) { const [gid, date] = BOX.games[r[0]]; if (date < CUT) ins.run(gid, date, 2, BOX.players[r[1]][0], BOX.players[r[1]][1], r[2], r[3], 0, ...r.slice(4)); }
const KD = '3202';
const mine = BOX.rows.filter((r) => BOX.players[r[1]][0] === KD && BOX.games[r[0]][1] < CUT).sort((a, b) => BOX.games[a[0]][1].localeCompare(BOX.games[b[0]][1]));
const otherOf = (r) => [...new Set(BOX.rows.filter((q) => q[0] === r[0] && q[2] !== r[2]).map((q) => q[2]))];
const kdRows = (await W.nbaSeasonGames(DB, [KD])).get(KD) || [];
console.log(`        ${kdRows.map((b) => `${b.date.slice(5)} ${b.opp} ${b.reb}`).join(', ')}`);
ok(kdRows.length === 14 && kdRows.length === mine.length, "Kevin Durant's 14 games before Nov 16, every one");
ok(kdRows.every((b, i) => b.date === BOX.games[mine[i][0]][1] && b.reb === mine[i][5] && otherOf(mine[i]).length === 1 && b.opp === otherOf(mine[i])[0]),
  'oldest first, each with the one other club in that box score');
const kd = (await W.nbaTrends(DB, [{ legId: 'kd', spec: { sport: 'nba', playerId: KD, market: 'reb', side: 'Under', pp: { line: 5.5 } } }])).get('kd');
ok(kd && kd.g.length === 14 && kd.g.every((e, i) => e[0] === mine[i][5] && e[1] === kdRows[i].opp && e[2] === kdRows[i].date.slice(5))
  && kd.vals.join() === mine.slice(-10).map((r) => r[5]).join() && kd.hit === mine.slice(-10).filter((r) => r[5] < 5.5).length,
  `his rebounds Under 5.5 on Picks: the season in g, the last ten in vals (${kd && kd.vals.join(',')})`);
// The NBA tab's feed: every leg its stat's games.
const legs = JSON.parse(JSON.stringify(NBAPP.legs));
const seasonOf = async (ids) => { const m = await W.nbaSeasonGames(DB, ids); return (id, market) => (W.nbaPropMarket(market) ? W.nbaGamesOf(m.get(id), market) : null); };
await W.legSeasonGames(legs, seasonOf);
const played = new Set(BOX.rows.filter((r) => BOX.games[r[0]][1] < CUT).map((r) => BOX.players[r[1]][0]));
const withG = legs.filter((l) => Array.isArray(l.g));
ok(legs.every((l) => Array.isArray(l.g) === (played.has(String(l.player_id)) && W.nbaPropMarket(l.market))),
  `the tab's legs: each of a player with games carries them (${withG.length} of ${legs.length}), the rest none`);
const kdTab = legs.find((l) => String(l.player_id) === KD && l.market === 'reb');
ok(kdTab && JSON.stringify(kdTab.g) === JSON.stringify(kd.g), "Durant's rebounds leg on the tab: the same games as on Picks");
const sengun = legs.find((l) => l.market === 'threes' && Array.isArray(l.g)) || legs.find((l) => l.market === 'ast' && Array.isArray(l.g));
const sRows = (await W.nbaSeasonGames(DB, [String(sengun.player_id)])).get(String(sengun.player_id));
ok(sengun && sengun.g.map((e) => e[0]).join() === sRows.map((b) => b[sengun.market]).join(), `each leg its own stat: ${sengun.player}'s ${sengun.market}`);
const legs2 = JSON.parse(JSON.stringify(NBAPP.legs));
await W.legSeasonGames(legs2, async () => { throw new Error('D1 unavailable'); });
ok(legs2.every((l) => !('g' in l)), 'a read that fails leaves every leg as it was');

// --- the page's pieces, by name ---
const app = read('app.js').replace('const fold = !compact && !PICK_OPEN.has(lg.id);', 'const fold = false; // read opened on Why (pickrows.mjs has the fold)'), css = read('style.css');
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
  let at = app.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  const out = closeFrom(app, at, isConst);
  if (!out) throw new Error(`could not close ${name}`);
  return out;
}
const names = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'mlStakeTitle', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'trendOppsOf', 'oppRowHtml',
  'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'trendChartHtml', 'trendHtml',
  'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'trendLookHtml', 'propData', 'propGames', 'propVals', 'propTrend',
  'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml'];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const state = { slip: {} };
let F;
try {
  F = new Function('state', 'esc', names.map(lift).join('\n')
    + '\nreturn { trendGamesOf, trendFromGames, trendAtLeg, trendWindows, trendRateCls, trendChartHtml, trendHtml, trendBarsHtml, trendTag, legOppCode, legStatWord, legTrendHtml, trendLookHtml, propTrend, pickAtLine, legCardHtml };')(state, esc);
} catch (e) { console.log(`  FAIL  the page's pieces lift out of app.js (${e.message})`); console.log(`\n${fail + 1} FAILED`); process.exit(1); }
const at = (size, f) => { state.entrySize = size; try { return f(); } finally { delete state.entrySize; } };

console.log('\n-- 4. the rates over the bars --');
const ws = F.trendWindows(tk, 'WSH');
console.log(`        ${ws.map((w) => `${w.k} ${w.hit}/${w.n}`).join(' · ')}`);
ok(ws.map((w) => w.k).join() === 'L5,L10,L20,Season,v WSH', 'Tkachuk on Nov 30, tonight Washington: L5, L10, L20, the season and v WSH');
ok(ws[0].n === 5 && ws[0].hit === overs(tkOld.slice(-5)) && ws[1].n === 10 && ws[1].hit === overs(tkOld.slice(-10)) && ws[2].n === 20 && ws[2].hit === overs(tkOld.slice(-20))
  && ws[3].n === 27 && ws[3].hit === overs(tkOld), 'each the share of his games with an assist, counted off the log itself');
ok(ws[4].n === 2 && ws[4].hit === 2, 'v WSH: his two games against Washington, 3 assists on Nov 7 and 2 on Nov 27');
ok(F.trendWindows(tk, 'DAL').map((w) => w.k).join() === 'L5,L10,L20,Season,v DAL' && F.trendWindows(tk, 'NJD').map((w) => w.k).join() === 'L5,L10,L20,Season',
  'a club he has met gets its window (Dallas, once); one he has not, none (New Jersey)');
ok(F.trendWindows(love, 'DAL').map((w) => `${w.k} ${w.hit}/${w.n}`).join() === 'Season 1/5,v DAL 1/1',
  "Love's five games: the season alone (an L5 would say it twice), under 1.5 once, and v DAL, the once in one");
const loveLog = F.trendWindows(love, 'DAL', true);
ok(loveLog.map((w) => `${w.k} ${w.hit}/${w.n}`).join() === 'Logged 1/5,v DAL 1/1' && loveLog[0].title === 'His 5 games in the log, the weeks his line was read'
  && loveLog[1].title === 'Against DAL in the log, 1 game',
  "a quarterback's games are the passing-TD log's, only the weeks his line was read: Logged, never Season");
const vals10 = { vals: [21, 26, 6, 13, 10, 10, 8, 21, 14, 7], line: 11.5, side: 'over', hit: 5 };
ok(F.trendWindows(vals10).map((w) => `${w.k} ${w.hit}/${w.n}`).join() === 'L5,L10'.split(',').map((k, i) => `${k} ${[2, 5][i]}/${[5, 10][i]}`).join()
  && F.trendWindows({ vals: [2, 1, 0, 0], line: 1.5, side: 'under', hit: 3 }).map((w) => w.k).join() === 'L4',
  "with his values only (a props card's last ten): L5 and L10; four games, L4");
const cls = (size, rate, n) => at(size, () => F.trendRateCls(rate, n));
ok(cls(2, 80, 10) === 'up' && cls(2, 57.1, 7) === 'even' && cls(6, 57.1, 7) === 'up' && cls(2, 50, 10) === 'down' && cls(6, 53.2, 10) === 'even' && cls(6, 53.1, 10) === 'down',
  'against the bar a leg: 57.1% is within a point of a 2-pick Power (57.7), 2.9 over a 6-Flex (54.2); 53.1% is 1.1 short of it');
ok(cls(2, 58.7, 10) === 'even' && cls(2, 58.8, 10) === 'up', 'exactly a point over stays plain, as the big % reads it (58.7 - 57.7 is 1.0000000000000071 in floating point)');
ok(cls(2, 100, 4) === 'thin' && cls(2, 0, 4) === 'thin' && cls(2, 100, 5) === 'up', 'four games, however they went, plain; five, colored');

console.log('\n-- 5. the bars --');
const lastTen = tkOld.slice(-10);
const ch = F.trendChartHtml(tk, 'WSH');
const bars = [...ch.matchAll(/<span class="lgm-bar (h|m)" style="height:([\d.]+)%"><\/span>/g)].map((m) => [m[1], Number(m[2])]);
const top = Math.max(1, 0.5 * 1.6, ...lastTen.map((x) => x.assists));
console.log(`        ${bars.map((b, i) => `${lastTen[i].assists}${b[0]}`).join(' ')} · top ${top}`);
ok(bars.length === 10 && bars.every((b, i) => b[0] === (lastTen[i].assists > 0.5 ? 'h' : 'm')), 'ten bars, oldest first: teal where he had an assist (the Over), coral where not');
ok(bars.every((b, i) => Math.abs(b[1] - lastTen[i].assists / top * 100) < 0.06) && new RegExp(`--lgm-line:${Math.round(0.5 / top * 1000) / 10}%`).test(ch),
  `each bar his share of the scale (top ${top}, his best game), the line at 0.5 of it`);
const opps = [...(/<span class="lgm-opps"[^>]*>([\s\S]*?)<\/span><\/span>$/.exec(ch) || [])[1]?.matchAll(/<span class="lgm-c( lgm-tn)?">([^<]*)<\/span>/g) || []].map((m) => [m[2], !!m[1]]);
ok(opps.length === 11 && opps.slice(0, 10).every((o, i) => o[0] === lastTen[i].opponentAbbrev && !o[1]) && opps[10][0] === 'WSH' && opps[10][1],
  `under each bar the club he played (${opps.slice(0, 10).map((o) => o[0]).join(' ')}), and tonight's in the last slot (WSH)`);
ok(/<span class="lgm-c lgm-next" title="Tonight v WSH"><span class="lgm-slot"><\/span><\/span>/.test(ch) && /--lgm-n:11/.test(ch), "tonight's slot ends the bars: eleven columns");
const chNo = F.trendChartHtml(tk, null), chVals = F.trendChartHtml(vals10, 'BOS');
ok(!/lgm-next/.test(chNo) && /lgm-opps/.test(chNo) && /--lgm-n:10/.test(chNo), "tonight's club not known: no slot, the clubs he played still under the bars");
ok(!/lgm-next|lgm-opps/.test(chVals) && /--lgm-n:10/.test(chVals), 'with values only, no clubs and no slot');
const said = `Last 10 games, oldest first: ${lastTen.map((x) => `${x.assists} v ${x.opponentAbbrev}`).join(', ')}; line 0.5; tonight v WSH`;
ok(ch.includes(`role="img" style="--lgm-n:11" aria-label="${said}"`) && /<span class="lgm-vals" aria-hidden="true">/.test(ch) && /<span class="lgm-opps" aria-hidden="true">/.test(ch),
  `a screen reader hears the games, the clubs, the line and tonight ("${said.slice(0, 48)}..."), not the rows drawn from them`);

console.log('\n-- 6. tonight\'s club, from the leg --');
const all = [...PK.legs, ...PK.ppPool, ...PK.mlPool];
const legOf = (t) => all.find((x) => x.title === t);
const tkLeg = legOf('Matthew Tkachuk Over 0.5 AST'), djLeg = legOf('Derrick Jones Over 0.5 BLK'), dwLeg = legOf('Deshaun Watson Under 1.5 Pass TDs');
ok(F.legOppCode(tkLeg) === 'DAL' && F.legOppCode(djLeg) === 'CHA' && F.legOppCode(dwLeg) === 'HOU',
  'Tkachuk (FLA, Panthers @ Stars) faces DAL; Derrick Jones (LAC, Hornets @ Clippers) CHA; Watson (CLE, HOU @ CLE) HOU');
ok(F.legOppCode({ spec: { sport: 'nhl', team: 'CBJ' }, sub: 'Blue Jackets @ Golden Knights' }) === 'VGK' && F.legOppCode({ spec: { sport: 'nba', team: 'UTAH' }, game: 'Utah Jazz @ Portland Trail Blazers' }) === 'POR',
  "two-word nicknames by their last word: Columbus at Vegas, the Jazz's UTAH at the Blazers");
ok(F.legOppCode({ spec: { sport: 'nhl', team: 'TBL' }, sub: 'Flyers @ Maple Leafs' }) === null && F.legOppCode({ spec: { sport: 'nba' }, sub: 'Hornets @ Clippers' }) === null,
  'a team not in the game, or none given: no club, never a guess');
ok(F.legStatWord(tkLeg) === 'Assists' && F.legStatWord(djLeg) === 'Blocks' && F.legStatWord(dwLeg) === 'Passing TDs', 'the caption names the stat');

console.log('\n-- 7. on the cards --');
// Picks on Nov 14 at 10 PM, his games as the worker would have sent them that night.
const tkThen = W.trendOf(W.nhlGamesOf(keptTk.filter((g) => g.d < '2026-11-15'), 'ast'), 0.5, 'Over');
const djId = djLeg.spec.playerId;
const djRows = (await W.nbaSeasonGames(DB, [djId])).get(djId).filter((b) => b.date < '2026-11-15');
const djThen = W.trendOf(W.nbaGamesOf(djRows, 'blk'), 0.5, 'Over');
const tkX = { ...tkLeg, trend: tkThen }, djX = { ...djLeg, trend: djThen };
const card = (x, compact) => at(2, () => F.legCardHtml(x, compact, '', false, { same: new Map(), topMl: null, sport: null }));
const tkCard = card(tkX, false), tkRates = [...tkCard.matchAll(/<span class="lgm-w (up|down|even|thin)"[^>]*><span class="lgm-wk">([^<]*)<\/span><b class="lgm-wr">([^<]*)<\/b><span class="lgm-wn">([^<]*)<\/span>/g)].map((m) => `${m[2]} ${m[3]} ${m[4]} ${m[1]}`);
console.log(`        ${tkRates.join(' · ')}`);
ok(tkRates.join() === 'L5 100% 5/5 up,L10 80% 8/10 up,L20 70% 14/20 up,Season 67% 14/21 up',
  "Tkachuk's card on Nov 14: an assist in 5 of 5, 8 of 10, 14 of 20 and 14 of 21 -- no v DAL, he had not met Dallas");
ok(/<span class="lgm-cap"><span>Assists, last 10 <span class="dot">·<\/span> avg 1\.3<\/span><span class="lgm-key"><i aria-hidden="true"><\/i>PrizePicks 0\.5<\/span><\/span>/.test(tkCard),
  'under them: "Assists, last 10 · avg 1.3" (0 4 0 1 1 3 1 1 1 1) and the line\'s key, PrizePicks 0.5');
// Tonight's club as its mark over its code since 2026-12-06 (tests/clubmarks.mjs).
const tnMark = (code, file) => new RegExp(`<span class="lgm-c lgm-tn"><span class="hs hs-team"[^>]*><span class="hs-mono">${code}</span><img class="hs-img" src="[^"]*/teamlogos/${file}&`);
ok(tnMark('DAL', 'nhl/500/dal.png').test(tkCard) && !/class="pk-trend"/.test(tkCard), "tonight's DAL in the last slot, as the Stars' mark; the squares gone");
const tkSimple = card(tkX, true);
ok(!/class="lgm"/.test(tkSimple) && /over in 8 of last 10/.test(text(tkSimple)), 'Simple keeps the run tag, "over in 8 of last 10", and no bars');
state.trendLook = 'squares';
const tkSq = card(tkX, false);
delete state.trendLook;
// 2026-12-12: the boxes carry the clubs he played under them (tests/legmlopps.mjs), each as its mark.
ok(tkSq.includes(F.trendBarsHtml(tkThen, 'nhl')) && /class="opp-row tb"/.test(tkSq) && !/class="lgm"/.test(tkSq), 'set to Squares: the boxes, the clubs he played under them, and no bars');
const djCard = card(djX, false);
const djVs = djRows.filter((b) => b.opp === 'CHA');
ok(tnMark('CHA', 'nba/500/cha.png').test(djCard) && (djVs.length ? new RegExp(`<span class="lgm-wk">v CHA<\\/span><b class="lgm-wr">\\d+%<\\/b><span class="lgm-wn">${djVs.filter((b) => b.blk > 0.5).length}/${djVs.length}<`).test(djCard) : !/<span class="lgm-wk">v CHA</.test(djCard)),
  `Derrick Jones (NBA blocks): tonight's CHA, ${djVs.length ? `and v CHA over ${djVs.length} game${djVs.length === 1 ? '' : 's'}` : 'no v CHA: he had not met Charlotte'}`);
ok(/Blocks, last 10/.test(djCard) && djThen.g.length === djRows.length, `his blocks from nba_box, ${djRows.length} games before Nov 15`);
// Watson's passing TDs from the log to Oct 27: Weeks 3, 5, 6 and 7 -- the weeks his line was read.
const dwT = (await W.ptdTrends(DB, [dwLeg])).get(dwLeg.legId);
const dwCard = card({ ...dwLeg, trend: dwT }, false);
ok(dwT && JSON.stringify(dwT.g) === JSON.stringify([[2, 'CAR', '09-27'], [1, 'NYJ', '10-11'], [0, 'BAL', '10-18'], [0, 'TEN', '10-25']]),
  "Watson's four logged games, each with the club the Browns played");
ok(/<span class="lgm-w thin"[^>]*><span class="lgm-wk">Logged<\/span><b class="lgm-wr">75%<\/b><span class="lgm-wn">3\/4<\/span>/.test(dwCard) && !/>Season</.test(dwCard)
  && /Passing TDs, last 4 logged <span class="dot">·<\/span> avg 0\.8/.test(dwCard) && tnMark('HOU', 'nfl/500/hou.png').test(dwCard),
  'his card: Logged 75% 3/4, plain on four games, "Passing TDs, last 4 logged", and tonight HOU');

console.log('\n-- 8. at a line set, and on the tabs --');
// A rebounds Less above the sharp line, its line set a point lower (pickAtLine): his games stay.
const kdLeg = { kind: 'nba_reb_gap', legId: 'kd:reb', title: 'Kevin Durant Under 5.5 REB', vsBook: 0.5, trend: kd, proj: 6.1, disp: 1.1, readAt: null,
  spec: { sport: 'nba', team: 'HOU', market: 'reb', side: 'Under', pp: { line: 5.5 } } };
state.ppLines = { 'kd:reb': { line: 4.5 } };
let kdSet;
try { kdSet = F.pickAtLine(kdLeg); } catch (e) { kdSet = null; }
delete state.ppLines;
const kdAt = kdSet && F.trendAtLeg(kdSet);
ok(kdSet && kdSet.trend === kd, 'Picks keeps his games when a line is set on the leg');
ok(kdAt && kdAt.line === 4.5 && kdAt.hit === kd.vals.filter((v) => v < 4.5).length && kdAt.g === kd.g,
  `and reads them at the line set: under 4.5 in ${kdAt && kdAt.hit} of 10, where under 5.5 was ${kd.hit}`);
// The tab cards take the feed's games first.
const kdT = F.propTrend('nba', kdTab, 'under');
ok(kdT && kdT.vals.join() === kd.vals.join() && kdT.hit === kd.hit && kdT.g === kdTab.g && kdT.line === kdTab.point,
  "the NBA tab's card: Durant's games from the feed's g, at its line");
state.props = { nba: { cols: ['reb'], players: [{ id: KD, log: [[1], [2], [3]] }], sums: {} } };
const kdOld = F.propTrend('nba', { ...kdTab, g: undefined }, 'under');
delete state.props;
ok(kdOld && kdOld.vals.join() === '1,2,3' && !kdOld.g, 'a leg without them falls back on the props card\'s last ten, as before');

console.log('\n-- 9. the setting --');
const look = F.trendLookHtml('pkLookLbl');
ok(/class="pk-tool pk-tlook pk-hlp"/.test(look) && /data-action="trend-look" data-look="bars" aria-pressed="true"/.test(look), 'Bars or Squares, behind the "?" on a phone; Bars to start');
state.trendLook = 'squares';
const look2 = F.trendLookHtml('pkLookLbl');
delete state.trendLook;
ok(/data-look="squares" aria-pressed="true"/.test(look2) && /data-look="bars" aria-pressed="false"/.test(look2), 'set to Squares, Squares is pressed');
// Every tab's, beside the entry size. Off Picks since the Picks refresh (2026-12-12): its rows draw ten squares, the hero ten
// numbers (the board); Picks had the setting beside its size from 2026-11-30.
ok(!/trendLookHtml/.test(lift('renderPicks') || app.slice(app.indexOf('function renderPicks'), app.indexOf('function picksAnimate'))) && /\$\{legSizeToolHtml\(`\$\{sport\}SizeLbl`\)\}\$\{trendLookHtml\(`\$\{sport\}LookLbl`\)\}/.test(app),
  "on every tab's Today's legs, beside the entry size; not on Picks");
ok(/case 'trend-look': \{\n\s+state\.trendLook = target\.dataset\.look === 'squares' \? 'squares' : 'bars';\n\s+try \{ localStorage\.setItem\('aimplified_trend_look', state\.trendLook\);/.test(app)
  && /localStorage\.getItem\('aimplified_trend_look'\);\n\s+if \(v === 'bars' \|\| v === 'squares'\) state\.trendLook = v;/.test(app), 'kept between visits');
ok(/\$\{pickBarHtml\(x, s\)\}\$\{legTrendHtml\(x\)\}\$\{priceSparkHtml\(x\.hist\)\}/.test(app) && /const trend = v\.vals\.length \? trendHtml\(/.test(app),
  'the MLB board\'s large card draws it, and a props card\'s opened row');

console.log('\n-- 10. the style --');
ok(/\.lgm-bars \{[^}]*width:100%; max-width:calc\(var\(--lgm-n, 10\) \* 32px - 4px\);/.test(css) && !/\.lgm-bars \{[^}]*[^-]width:calc/.test(css),
  'the bars take the card\'s width, capped at 28px a column: a set width held the card open at 320');
ok(/@media \(max-width:350px\) \{\s*\.lgm-plot, \.lgm-vals, \.lgm-opps \{ gap:2px; \}\s*\.lgm-vals, \.lgm-opps \{ letter-spacing:-\.04em; \}/.test(css), 'at 320 the clubs fit (2px gaps, tighter letters)');
ok(/\.lgm-bar\.h \{ background:var\(--hit\); \}/.test(css) && /\.lgm-bar\.m \{ background:var\(--miss\); \}/.test(css)
  && /\.lgm-plot::after \{[^}]*border-top:2px dashed var\(--accent\);/.test(css), 'sky blue the pick\'s way, gray the other, the line dashed gold');
ok(!/class="tr[ -"]/.test(app.slice(app.indexOf('  function trendGamesOf('), app.indexOf('  const legTrendHtml = '))), "its classes are lgm-: tr- is the track record's");

console.log('\n-- 11. the NHL asked a few at a time, and not again once it refuses --');
// Dec 1: the NHL tab's first build after this shipped asked its 40 legs' logs at once (none kept
// with the club yet) and 21 came back empty; the same 40 at once from a PC had one answered 429,
// Retry-After 60. Every skater here is answered with Tkachuk's recorded log.
{
  const realFetch = globalThis.fetch;
  let inFlight = 0, most = 0, n = 0, refuseFrom = null;
  const ids = (base) => Array.from({ length: 40 }, (_, i) => String(base + i));
  globalThis.fetch = async (u) => {
    const m = String(u).match(/^https:\/\/api-web\.nhle\.com\/v1\/player\/(\d+)\/game-log\/now$/);
    const k = ++n; inFlight++; most = Math.max(most, inFlight);
    await new Promise((r) => setTimeout(r, 4));
    inFlight--;
    if (!m) return new Response('{}', { status: 404 });
    if (refuseFrom != null && k >= refuseFrom) return new Response('{}', { status: 429, headers: { 'retry-after': '60' } });
    return new Response(JSON.stringify(TK), { status: 200 });
  };
  // A build with nothing kept: all forty read, never more than NHL_LOG_LANES asked at once.
  const cold = ids(8490000);
  const logs = await W.nhlGameLogs(DB, cold);
  ok(W.NHL_LOG_LANES === 3 && most > 1 && most <= W.NHL_LOG_LANES && n === 40 && cold.every((id) => logs.get(id) && logs.get(id).length === 27),
    `forty skaters with nothing kept: all forty read, ${most} asked at once at most`);
  // Picks' NHL legs through the same door, the NHL refusing from the fifth ask on.
  const hot = ids(8491000), legs = hot.map((id) => nhlLeg(id, 'pts', 0.5));
  n = 0; most = 0; refuseFrom = 5;
  const t1 = await W.nhlTrends(DB, legs);
  const got1 = hot.filter((id) => t1.has(`nhl:${id}:pts`));
  ok(n >= 5 && n <= 4 + W.NHL_LOG_LANES && most <= W.NHL_LOG_LANES,
    `refused on the fifth: ${n} asked in all, none after the refusal but those already out`);
  ok(got1.length === 4 && got1.every((id, i) => id === hot[i]) && got1.every((id) => t1.get(`nhl:${id}:pts`).g.length === 27),
    'the four read before it have their season; the other 36 none, never a guess');
  // The next build, the NHL answering again: only what it still lacks.
  n = 0; refuseFrom = null;
  const t2 = await W.nhlTrends(DB, legs);
  ok(n === 36 && hot.every((id) => t2.has(`nhl:${id}:pts`) && t2.get(`nhl:${id}:pts`).g.length === 27),
    `the next build asks only the 36 it lacks (${n}), and all forty have their season`);
  // Refused, a skater whose log was kept earlier keeps it.
  const keptId = '8492000';
  await W.saveFeedCache(DB, `nhl_log:${keptId}`, TK.gameLog.map((g) => ({ d: g.gameDate, goals: g.goals, assists: g.assists, points: g.points, shots: g.shots, o: g.opponentAbbrev || null })));
  const then = NOW;
  NOW += 7 * 3600e3;   // past its six hours: due a read
  n = 0; refuseFrom = 1;
  const t3 = await W.nhlTrends(DB, [nhlLeg(keptId, 'ast', 0.5)]);
  ok(n === 1 && t3.get(`nhl:${keptId}:ast`) && t3.get(`nhl:${keptId}:ast`).g.length === 27, 'refused, a skater with a log kept earlier keeps it');
  NOW = then;
  globalThis.fetch = realFetch;
  // The NHL tab's board asks through nhlGameLogs too, and nothing else asks the logs one by one.
  ok(/await legSeasonGames\(out\.legs, async \(ids\) => \{\s*const logs = await nhlGameLogs\(env\.DB,/.test(src)
    && (src.match(/\bnhlGameLog\(/g) || []).length === 2 && /await nhlTrends\(|nhlTrends\(/.test(src),
    "the NHL tab's board and Picks' legs both ask through nhlGameLogs; nhlGameLog is called from it alone");
}

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
