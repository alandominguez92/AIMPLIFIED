// The props cards' last-ten chart names the club he played under each bar (2026-12-08, the owner's
// "lets show the players image, also the teams played against under graph history. Let's do that
// for all players", over Paul George's open assists row, whose bars had no teams). What has to hold:
//   - the worker's form row carries, game for game beside his log, the other side of that game in
//     the box scores and its day (og: [club, "MM-DD"]), as the Picks legs' charts have it
//   - a game whose other side the box doesn't hold names none, never a wrong club
//   - the card's open row draws each club's mark under its bar, and tonight's opponent last
//   - its rates stay his last games' (L5, L10), never "Season": the card has ten games, not the year
//   - a form row from before (no og) draws the bars as they were, with no teams
// The worker's own side on the NBA, NHL and NFL builds is held in tests/propsnba.mjs, propsnhl.mjs
// and propsnfl.mjs (oppCheck).
//
// Real data: every NBA box row to Nov 1 (nba-box-league-to-20261101.json, read through the
// worker's nbaBoxRows) and the Nov 5 NBA props board (Grizzlies @ Magic) the worker built.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
const fx = (f) => JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', f), 'utf8'));
const LEAGUE = fx('nba-box-league-to-20261101.json');
const BOARD = fx('nba-props-board-20261105.json');
let NOW = 0;
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
let fail = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FAIL'}  ${m}`); if (!c) fail++; };
function lifter(code, file) {
  return (name) => {
    let at = code.indexOf(`function ${name}(`);
    const isConst = at < 0;
    if (isConst) at = code.indexOf(`const ${name} =`);
    if (at < 0) throw new Error(`${file} has no ${name}`);
    let depth = 0;
    for (let i = at; i < code.length; i++) {
      const c = code[i];
      if (c === '{' || c === '(' || c === '[') depth++;
      else if (c === '}' || c === ')' || c === ']') { depth--; if (!isConst && c === '}' && depth === 0) return code.slice(at, i + 1); }
      else if (isConst && c === ';' && depth === 0 && code[i + 1] === '\n') return code.slice(at, i + 1);
    }
    throw new Error(`could not close ${name}`);
  };
}

// ---- the worker: the form row's clubs -----------------------------------------------------------
console.log('-- the form row --');
const wsrc = fs.readFileSync(path.join(ROOT, 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
let W;
try {
  W = new Function(['round1', 'PP_PROP_MIN_GAMES', 'ppPropMinutes', 'ppPropProjections', 'ppPropOpps', 'ppPropPlayers'].map(lifter(wsrc, 'worker.js')).join('\n')
    + '\nreturn { ppPropPlayers, ppPropOpps };')();
} catch (e) { console.log(`  FAIL  the form build lifts out of worker.js (${e.message})`); process.exit(1); }
const COLS = ['pts', 'reb', 'ast', 'threes', 'blk', 'stl', 'tov'];
const rows = LEAGUE.rows.map(([gi, pi, team, min, pts, reb, ast, threes]) => ({ game_id: LEAGUE.games[gi][0], date: LEAGUE.games[gi][1], player_id: LEAGUE.players[pi][0],
  player: LEAGUE.players[pi][1], team, min, pts, reb, ast, threes })).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
const c = { cols: COLS, k: 5, perMin: true, sums: {}, name: (n) => String(n).toLowerCase() };
const built = W.ppPropPlayers(rows, c, () => null);
const sides = new Map();
for (const r of rows) { if (!sides.has(r.game_id)) sides.set(r.game_id, new Set()); sides.get(r.game_id).add(r.team); }
let n = 0, bad = 0;
for (const p of built) {
  const mine = rows.filter((r) => r.player_id === p.id).slice(0, 10).reverse();
  if (!Array.isArray(p.og) || p.og.length !== p.log.length || p.og.length !== mine.length) { bad++; continue; }
  p.og.forEach(([opp, md], i) => { n++; const other = [...sides.get(mine[i].game_id)].filter((t) => t !== mine[i].team); if (opp !== other[0] || md !== mine[i].date.slice(5, 10)) bad++; });
}
ok(n > 1000 && bad === 0, `${built.length} players, ${n} games: each with the other side of that game and its day (${bad} off)`);
const bane = built.find((p) => p.name === 'Desmond Bane');
console.log(`  Bane: ${bane.og.map((x) => `${x[0]} ${x[1]}`).join(', ')}`);
const lone = W.ppPropOpps([{ game_id: 'g1', team: 'MEM' }]);
ok(lone({ game_id: 'g1', team: 'MEM' }) === null, 'a game with one side in the box names no club');

// ---- the page: the open row's chart -------------------------------------------------------------
console.log('\n-- the card --');
const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const board = JSON.parse(JSON.stringify(BOARD));
// The Nov 5 board's players, with their last ten as the league box had them to Nov 1.
const byId = new Map(built.map((p) => [String(p.id), p]));
let joined = 0;
for (const p of board.players) { const b = byId.get(String(p.id)); if (b) { p.log = b.log; p.og = b.og; joined++; } }
const state = { slip: {}, props: { nba: board }, prStat: { nba: 'pts' }, prTopAll: {}, prOpen: {} };
const CARD = ['LEG_OFFERS', 'offerLeg', 'pct0', 'r1', 'miniBar', 'projLineHtml', 'trendBarsHtml', 'PP_BREAK_EVEN', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'legLastTenHtml', 'soccerKick', 'shortDay', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'nbaCardInjTag', 'injOut', 'outLast',
  'nbaNick', 'nhlNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'legOppText', 'propStartTag', 'PROP_STATS', 'PROP_NOTE', 'propNick', 'propCodes', 'PROP_STRONG', 'PROP_TOP_N', 'propKey', 'propData', 'propGames', 'propVals', 'propView', 'propLeg', 'propFind', 'propSlipSync',
  'propSaveHtml', 'PROP_AGAINST', 'propAgainstTag', 'PROP_MIN_MOVE', 'propMinTag', 'legMinutes', 'toiText', 'minutesTagHtml', 'propLateTag', 'PROP_PARTS', 'propFairAt', 'propDisagreeTag',
  'TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'initialsOf', 'avatarHtml', 'clubMarkHtml', 'propFace', 'propRow', 'spBarHtml', 'ptDayOf', 'PROP_GAME_HOURS', 'propDay', 'propDayName', 'propDayTitle', 'propDayWait', 'propKick', 'propsCardHtml'];
let C;
try {
  C = new Function('state', 'esc', 'persistSlip', 'renderSlip', CARD.map(lifter(app, 'app.js')).join('\n') + '\nreturn { propsCardHtml, propKey };')(state, esc, () => {}, () => {});
} catch (e) { console.log(`  FAIL  the card lifts out of app.js (${e.message})`); process.exit(1); }
const g = board.games[0];
NOW = Date.parse(g.commence) - 3 * 3600e3;
const P = board.players.find((p) => p.name === 'Desmond Bane' && p.og);
ok(joined > 10 && !!P, `${joined} of the board's players carry their clubs; Bane among them`);
const openRow = (p) => {
  state.prOpen = { [C.propKey('nba', g, p, 'pts')]: true };
  return C.propsCardHtml('nba').split('<li class="sp-row').slice(1).map((r) => r.split('</li>')[0]).find((r) => r.includes(`<b>${p.name}</b>`) && r.includes('lgm-bars')) || '';
};
const row = openRow(P);
const opps = (/<span class="lgm-opps"[^>]*>([\s\S]*?)<\/span><\/span>$/.exec(row.split('lgm-bars')[1] || '') || [])[1] || (row.split('<span class="lgm-opps"')[1] || '');
const marks = [...opps.matchAll(/\/i\/teamlogos\/nba\/500\/([a-z]+)\.png/g)].map((m) => m[1]);
const want = P.og.slice(-10).map((x) => x[0].toLowerCase());
ok(row.includes('class="lgm-opps"'), 'the open row draws a row of clubs under the bars');
ok(marks.slice(0, want.length).join() === want.join(), `each bar over the club he played, in order (${marks.slice(0, want.length).join(', ')})`);
const tonight = P.team === g.homeAb ? g.awayAb : g.homeAb;
ok(/class="lgm-c lgm-tn"/.test(row) && marks[marks.length - 1] === tonight.toLowerCase(), `tonight's opponent last (${P.team} v ${tonight})`);
ok(/aria-label="Last \d+ games, oldest first: [\d.]+ v [A-Z]+/.test(row), 'the chart says the clubs to a screen reader too');
ok(!/>Season</.test(row) && />L5</.test(row), 'the rates over it are his last games\', never "Season"');
ok(!/, oldest first <span class="dot">/.test(row), 'the caption drops "oldest first": tonight\'s slot shows which end is latest');
// A form row from before the clubs: the bars as they were.
const old = { ...P }; delete old.og;
board.players[board.players.indexOf(P)] = old;
const before = openRow(old);
ok(before.includes('lgm-bars') && !before.includes('lgm-opps') && /, oldest first/.test(before), 'a form row with no clubs draws the bars as before, "oldest first"');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
