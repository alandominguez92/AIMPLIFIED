// PrizePicks More legs: NBA blocks, and the NHL read again for its points and
// assists Mores (2026-10-27).
//
// Through Oct 26, where the model leaned More, NBA blocks landed 26 of 41 and
// 16 of 23 at a More chance of 55%+ (threes and assists Mores 42-45%), and
// NHL points and assists 29 of 51. The NHL's reads had been paused on Oct 25
// for its unders (39 of 84). The owner's call: list both Mores, logged, not
// on Picks of the day, and read the NHL again. (On Oct 28 both joined Picks
// of the day at 55%+: tests/morepicks.mjs.) What has to hold:
//   - the NBA record carries blocks' More: every leg the model leaned More on,
//     and those at 55%+
//   - the NBA card lists the best three blocks Mores to come, at 55%+, one a
//     player, each a star that takes the Over to the slip under its own id
//   - the NHL is read again (NHL_PP_PAUSED off); its card lists Mores at 55%+
//     with their record, and its unders only as a record
//   - Live Now follows the NHL's Mores, and an over in progress is judged as
//     one: past the line it has landed; short, the chance the time left
//     brings it
//
// Real data (tests/fixtures/more-20261027.json): every NBA blocks leg Oct
// 20-26 as production's /api/nba-pp?day= served it, and the NHL legs
// production served on Oct 26 at 1:31 PM Pacific, graded from the NHL's box
// scores. Real SQLite and the real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
// The unders card's rows are leg cards since 2026-11-17 (the page brief's step 7): the card's helpers.
const NBA7 = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'legLastTenHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml',
  'propData', 'propGames', 'propVals', 'propTrend', 'sameGameMap', 'pickLegView', 'PP_LINE_MARKETS', 'nbaLegAtLine', 'NBA_SHARP_BOOKS', 'sharpAtLine', 'NBA_BANDS', 'NBA_BAND_MIN', 'nbaModelBit', 'sharpBooksText', 'nbaNick',
  'NBA_SHARP_BANDS', 'NBA_PROVEN_N', 'NBA_MORE_MODEL_W', 'nbaRot', 'nbaUnderRecord', 'nbaGameSub', 'nbaBookChip', 'nbaUnderCardLeg', 'nbaBlkCardLeg', 'nbaPicksProps', 'nbaUnderLegs', 'nbaBlkLegs', 'nbaBlkMoreHtml'];
const BOARD = path.join(import.meta.dirname, '..');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'more-20261027.json'), 'utf8'));
const RealDate = Date;
let NOW = RealDate.parse('2026-10-26T20:00:00Z');
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
globalThis.fetch = async () => new Response('{}', { status: 404 });
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
function exec(sql, args, mode) {
  const st = sq.prepare(sql);
  const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} };
  if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } };
}
const DB = {
  prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
    all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
    run: async () => exec(s.sql, s.args, 'run') }; return s; },
  batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')),
};
const env = { DB };
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const rec = (l, side) => `${l.filter((x) => x.result === side).length} of ${l.length}`;

// ---- the logs: Oct 20-25 graded, Monday's still to play ------------------------------------
await get('/api/nba-pp'); await get('/api/nhl-pp');               // the tables
const nba = sq.prepare(`INSERT INTO nbapp (date, game_id, player, market, commence, home, away, team, point, model_under, min_proj, actual, result, model_ver)
  VALUES (?, ?, ?, 'blk', ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nbapp-v1')`);
for (const l of F.nbaBlk) {
  const [away, home] = l.game.split(' @ ');
  const later = l.day === '2026-10-26';
  nba.run(l.day, l.game_id, l.player, l.commence, home, away, l.team, l.first.line, l.first.under, l.min_proj, later ? null : l.actual, later ? null : l.result);
}
const rot = F.nbaBlk.filter((l) => l.min_proj >= 20);
const lean = (l) => l.filter((x) => x.first.under < 50 && (x.result === 'over' || x.result === 'under'));
const bar = (l) => l.filter((x) => 100 - x.first.under >= 55);
const before = rot.filter((l) => l.day < '2026-10-26');

console.log('-- NBA, Monday afternoon --');
let b = await get('/api/nba-pp');
let m = b.record.blkMore || {};
console.log('  blkMore ' + JSON.stringify(m));
ok(m.bar === 55 && m.leaned && m.leaned.n === lean(before).length && m.leaned.hit === lean(before).filter((x) => x.result === 'over').length
  && m.atBar.n === bar(lean(before)).length, `through Oct 25: leaned More ${rec(lean(before), 'over')}, at 55%+ ${rec(bar(lean(before)), 'over')}`);

// The card, lifted from app.js.
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n').replace('const fold = !compact && !PICK_OPEN.has(lg.id);', 'const fold = false; // read opened on Why (pickrows.mjs has the fold)');
function lift(name) {
  let at = app.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0;
  for (let i = at; i < app.length; i++) {
    const c = app[i];
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') { depth--; if (!isConst && c === '}' && depth === 0) return app.slice(at, i + 1); }
    else if (isConst && c === ';' && depth === 0 && app[i + 1] === '\n') return app.slice(at, i + 1);
  }
  throw new Error(`could not close ${name}`);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ui = { nbaPp: b, nhlPp: null, slip: {}, legView: 'detailed' };
// The More card's rows are leg cards since 2026-11-17 (the page brief's step 7): the card's helpers.
const LEG_CARD = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml',
  'nhlNick', 'NHL_PROVEN_N', 'nhlMoreRecord', 'propData', 'propGames', 'propVals', 'propTrend', 'nhlTrend', 'nhlGoaliesOf', 'nhlMoreCardLeg', 'nhlPicksMoreIds', 'nhlMoreLegs', 'sameGameMap', 'pickLegView'];
const CARD = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml',
  'miniBar', 'projLineHtml', 'LEG_OFFERS', 'offerLeg', 'ptDayOf', 'soccerKick', 'AM', 'MARKET_SHORT', 'NBA_ROTATION_MIN', 'NBA_MK', 'NHL_MK', 'nbaPpLeg', 'nbaOversLineHtml', 'ppMovedTag',
  'ppCloseLineHtml', 'sharpBooksText', 'sharpTag', 'ppBookLine', 'ppGameLineHtml', 'PP_MORE_MIN', 'ppMoreP', 'ppMoreMk', 'ppMoreLeg', 'ppMoreTop', 'nbaNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'legOppText', 'ppMoreListHtml',
  'shortDay', 'recSinceText', 'ppMoreLineHtml', 'nbaBlkMoreHtml', 'nbCdf', 'r1', 'pct0', 'PP_LINE_MARKETS', 'ppLineOf', 'ppChanceAt', 'nbaLegAtLine', 'NBA_SHARP_BOOKS', 'sharpAtLine', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'nbaCardInjTag', 'injOut', 'outLast', 'ppLineTags', 'ppLineStepHtml', 'NBA_BANDS', 'NBA_BAND_MIN', 'nbaBandLandedHtml', 'nbaSharpLandedHtml', 'nbaModelBit', 'nbaRebHeldHtml', 'nbaPpCardHtml', 'nhlPpCardHtml'];
let C;
try {
  C = new Function('state', 'esc', CARD.concat(LEG_CARD, NBA7).filter((n, i, a) => a.indexOf(n) === i).map(lift).join('\n') + '\nreturn { nbaPpCardHtml, nhlPpCardHtml, LEG_OFFERS, liveVs: null };')(ui, esc);
} catch (e) { console.log(`  FAIL  the cards lift out of app.js (${e.message})`); process.exit(1); }
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const card = C.nbaPpCardHtml();
// Leg cards since 2026-11-17 (the page brief's step 7): a row each, the chance the big number.
const more = card.split('<h3 class="pk-gh">Blocks: More</h3>')[1] || '';
const mon = bar(rot.filter((l) => l.day === '2026-10-26' && l.first.under < 50)).sort((a, x) => a.first.under - x.first.under);
const want = [...new Map(mon.map((l) => [l.player, l])).values()].slice(0, 3);
console.log('  ' + text(more).slice(0, 360));
const moreRows = more.split('<li class="lc').slice(1);
const rowFor = (name) => moreRows.find((r) => r.includes(`<span class="lc-name"><b>${name}</b>`)) || '';
ok(want.length === 3 && want.every((l) => new RegExp(`<b class="lc-pct[^"]*"[^>]*>${Math.round(100 - l.first.under)}%</b>`).test(rowFor(l.player)))
  && moreRows.length === 3, `Monday's best three blocks Mores at 55%+: ${want.map((l) => `${l.player} ${Math.round(100 - l.first.under)}%`).join(', ')}`);
ok(/Blocks: where the model leaned More <b>\d+ of \d+<\/b> · at 55%\+ <b>\d+ of \d+<\/b>/.test(more) && /On Picks of the day too, since Oct 28/.test(more), 'with its record (on Picks of the day since Oct 28)');
ok(!/null|undefined/.test(text(more)), 'and no leg prints a projection it does not have (the day view carries none)');
const top = want[0];
const lg = C.LEG_OFFERS.get(`nbapp:${top.game_id}:${top.player}:blk:over`);
ok(lg && lg.spec.side === 'Over' && lg.title === `${top.player} Over ${top.first.line} blocks` && lg.spec.pp.under === top.first.under,
  `its star takes the Over, under its own id (${lg && lg.title})`);
ok(card.indexOf('PrizePicks unders') < card.indexOf('Blocks: More'), 'under the unders');

console.log('\n-- NBA, graded --');
for (const l of F.nbaBlk.filter((x) => x.day === '2026-10-26')) sq.prepare('UPDATE nbapp SET actual = ?, result = ? WHERE date = ? AND game_id = ? AND player = ? AND market = \'blk\'').run(l.actual, l.result, l.day, l.game_id, l.player);
NOW = RealDate.parse('2026-10-27T15:00:00Z');
m = (await get('/api/nba-pp')).record.blkMore;
ok(m.leaned.hit === 26 && m.leaned.n === 41 && m.atBar.hit === 16 && m.atBar.n === 23, `through Oct 26, as production had it: ${m.leaned.hit} of ${m.leaned.n}, at 55%+ ${m.atBar.hit} of ${m.atBar.n}`);

// ---- the NHL ------------------------------------------------------------------------------------
console.log('\n-- NHL, read again --');
ok(/const NHL_PP_PAUSED = false;/.test(src), 'NHL_PP_PAUSED is off: the cron reads PrizePicks again');
NOW = RealDate.parse('2026-10-26T21:00:00Z');
const nhl = sq.prepare(`INSERT INTO nhlpp (date, game_id, player, market, commence, home, away, team, player_id, point, model_under, proj, captured_at)
  VALUES ('2026-10-26', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
for (const l of F.nhlLegs) { const [away, home] = l.game.split(' @ '); nhl.run(l.game_id, l.player, l.market, l.commence, home, away, l.team, l.player_id, l.point, l.model_under, l.proj, l.first_at); }
let h = await get('/api/nhl-pp');
ok(h.paused === undefined, 'the board no longer says paused');
ui.nhlPp = h;
const nc = C.nhlPpCardHtml();
const nMore = F.nhlLegs.filter((l) => 100 - l.model_under >= 55).sort((a, x) => a.model_under - x.model_under);
console.log('  ' + text(nc).slice(0, 420));
const cardOf = (name) => nc.split('<li class="lc').find((r) => r.includes(`<b>${name}</b>`)) || '';
ok(/<h3 class="pk-gh">PrizePicks: More<\/h3>/.test(nc) && (nc.match(/<li class="lc/g) || []).length === nMore.length
  // The colour is the entry's bar's since 2026-11-30 (tests/verdictcolor.mjs); here, the number.
  && nMore.every((l) => new RegExp(`<b class="lc-pct v-(up|even|down|held)"[^>]*>${Math.round(100 - l.model_under)}%</b>`).test(cardOf(l.player))),
  `the NHL card lists Mores at 55%+: ${nMore.map((l) => `${l.player} ${Math.round(100 - l.model_under)}%`).join(', ')}`);
ok(!/Easton Cowan/.test(nc) && !/Under 0\.5/.test(nc), 'Cowan at 54.6% and every under are left off');
ok(/Over 1\.5 points/.test(nc) && C.LEG_OFFERS.get(`nhlpp:${nMore[1].game_id}:Leon Draisaitl:pts:over`).spec.side === 'Over', "Draisaitl's Over 1.5 points, a star that takes the Over");

console.log('\n-- NHL, graded --');
for (const l of F.nhlLegs) {
  const a = F.nhlActual[`${l.player}:${l.market}`];
  sq.prepare('UPDATE nhlpp SET actual = ?, result = ? WHERE player = ? AND market = ?').run(a, a < l.point ? 'under' : a > l.point ? 'over' : 'push', l.player, l.market);
}
NOW = RealDate.parse('2026-10-27T15:00:00Z');
h = await get('/api/nhl-pp');
const graded = F.nhlLegs.map((l) => ({ ...l, result: F.nhlActual[`${l.player}:${l.market}`] < l.point ? 'under' : 'over' }));
const nl = graded.filter((l) => l.model_under < 50), nb = nl.filter((l) => 100 - l.model_under >= 55);
console.log('  more ' + JSON.stringify(h.record.more));
ok(h.record.more.leaned.n === nl.length && h.record.more.leaned.hit === nl.filter((l) => l.result === 'over').length && h.record.more.atBar.hit === 2 && h.record.more.atBar.n === 3,
  `Monday's: leaned More ${rec(nl, 'over')}, at 55%+ ${rec(nb, 'over')} (Draisaitl had one point against 1.5)`);
ui.nhlPp = h;
ok(/More: where the model leaned More <b>5 of 6<\/b> · at 55%\+ <b>2 of 3<\/b>/.test(C.nhlPpCardHtml()) && /Unders, no longer listed: <b>\d+ of \d+<\/b>/.test(C.nhlPpCardHtml()),
  'the card: the Mores record, and the unders as a record only');

// ---- by stat (2026-11-14, the owner's "do both") -----------------------------------------------
// In the PrizePicks entry from Oct 28 to Nov 13 the NHL points Mores landed 5 of 15 at about 62%,
// the assists 17 of 29: the record splits the More by stat and chance, at the first read (as every
// leg grades) and at the pre-start read (what Picks lists last). Monday's three at the bar are all
// points: Roslovic 55.6 (1 point), Draisaitl 56.7 over 1.5 (1), Podkolzin 59.0 (1).
console.log('\n-- NHL, the More by stat --');
let bs = h.record.more.byStat;
console.log('  byStat ' + JSON.stringify(bs));
ok(bs && bs.pts.first.atBar.n === 3 && bs.pts.first.atBar.hit === 2 && bs.pts.first.byBand['55-60'].n === 3 && bs.pts.first.byBand['55-60'].hit === 2
  && bs.pts.first.byBand['60-65'].n === 0 && bs.pts.first.byBand['65+'].n === 0 && bs.ast.first.atBar.n === 0,
  'at the first read: points 2 of 3 at 55%+, all three at 55-60; no assists More at the bar (Panarin leaned Under)');
ok(!!bs && bs.pts.close.atBar.n === 0 && bs.ast.close.atBar.n === 0, 'no pre-start read on these: nothing at the close');
// A pre-start read on two of them (the shape ppCurrent reads): Podkolzin up to 63, Roslovic down to 52.
sq.prepare("UPDATE nhlpp SET close_point = 0.5, close_under = 37, close_result = 'over' WHERE player = 'Vasily Podkolzin'").run();
sq.prepare("UPDATE nhlpp SET close_point = 0.5, close_under = 48, close_result = 'over' WHERE player = 'Jack Roslovic'").run();
h = await get('/api/nhl-pp');
bs = h.record.more.byStat || { pts: { close: { atBar: {}, byBand: {} }, first: { atBar: {} } } };
ok(bs.pts.close.atBar.n === 1 && bs.pts.close.atBar.hit === 1 && bs.pts.close.byBand['60-65'].n === 1 && bs.pts.first.atBar.n === 3,
  'at the pre-start read: Podkolzin at 63, 1 of 1 at 60-65; Roslovic, down to 52, under the bar; the first read as it was');
ui.nhlPp = h;
ok(/at 55%\+ <b>2 of 3<\/b> · at 55%\+ by stat: points <b>2 of 3<\/b><\/div>/.test(C.nhlPpCardHtml()), 'the card: "at 55%+ by stat: points 2 of 3", no assists with none at the bar');
ok(!/by stat/.test(C.nbaPpCardHtml()), "the NBA blocks More has no split: one stat");

// ---- Live Now ----------------------------------------------------------------------------------
console.log('\n-- Live: an over in progress --');
const wlift = (name) => { const at = src.indexOf(`function ${name}(`); let d = 0;
  for (let i = src.indexOf('{', at); i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && --d === 0) return src.slice(at, i + 1); } };
const liveOverState = new Function(wlift('liveOverState') + '\nreturn liveOverState;')();
// Podkolzin, 0.89 points a game, over 0.5.
ok(liveOverState(1, 0.5, 0.3, 0.89) === 'cashing', 'a point against 0.5: landed');
ok(liveOverState(0, 0.5, 0.2, 0.89) === 'live' && liveOverState(0, 0.5, 0.6, 0.89) === 'cooling',
  'none yet: live with most of the game left (51%), cooling past the second intermission (30%)');
ok(liveOverState(1, 1.5, 0.5, 1.9) === 'live' && liveOverState(0, 1.5, 0.5, 1.9) === 'cooling', 'Draisaitl over 1.5 at half: one point in, live; none, cooling (two more needed)');
ok(/liveMeta\(g\), 'Over'\)\);/.test(wlift('nhlLiveCards')) && /more\(r\) >= PP_MORE_MIN/.test(wlift('nhlLiveCards')), "and Live follows the NHL's Mores at 55%+");

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
