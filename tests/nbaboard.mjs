// The NBA board (2026-12-12, the owner's approved "NBA board": design/nba-*): the tab in the board's
// order, built from the Picks refresh's pieces, and what it computes itself.
//   - the games strip: the props read's day, with the price board's games of that day it lacks, one
//     id a game (the odds feed's), earliest first
//   - one projection for a leg wherever it shows: the props read's (per-minute rate times his last
//     five's minutes, the one the Nov 7 replay found closer), not the PrizePicks log's blend. Before,
//     Top legs read the log's and Search props the read's: Cooper Flagg 6.4 on one, 6.8 on the other.
//   - the sections and the jump menu in the board's order, every section filtered by the game picked
//   - the board's colours: amber the lead card, pink Hot players, indigo Moneylines; no red or green
//
// Read on the live answers of Dec 12, 2026: /api/nba-props at 08:59 UTC (tests/fixtures/
// nbaprops-20261212.json, the Picks refresh's), /api/nba-pp and /api/nba-board at 09:26 UTC.
//
//   node tests/nbaboard.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css'), html = read('index.html');
const PROPS = JSON.parse(read('tests/fixtures/nbaprops-20261212.json'));
const PP = JSON.parse(read('tests/fixtures/nbapp-20261212.json'));
const BOARD = JSON.parse(read('tests/fixtures/nbaboard-20261212.json'));
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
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
  let at = src.indexOf(`  function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`  const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  return closeFrom(src, at, isConst);
}
const NOW = Date.parse('2026-12-12T09:27:00Z');
const nick = (n) => String(n).split(' ').pop();

let F;
try {
  // 2026-12-12 (the NHL board): the board draws for nbSp, its sport's pieces in NB_SPORTS.
  F = new Function('state', 'nbaNick', 'teamFormClub',
    'let nbSp = "nba"; const nhlNick = (n) => n; const NHL_CODE_NICK = {};\n'
    + ['ptDayOf', 'NBA_CODE_NICK', 'PROP_GAME_HOURS', 'propData', 'propDay', 'mlDaySplit', 'NB_SPORTS', 'nbCfg', 'nbNick', 'nbCode', 'nbGames', 'nbProjOf', 'nbAtProj'].map(lift).join('\n')
    + '\nreturn { nbGames, nbProjOf, nbAtProj };');
} catch (e) { console.log(`  FAIL  the NBA board lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
const state = { props: { nba: PROPS }, nba: BOARD };
const A = F(state, nick, () => null);

console.log('\n-- 1. the games strip --');
const games = A.nbGames(NOW);
console.log('        ' + games.map((g) => `${g.awayAb} @ ${g.homeAb}`).join(' · '));
ok(games.length === 8 && BOARD.games.length === 8, 'Saturday\'s 8 games, not the 14 the props read carries into Sunday');
ok(games.every((g) => BOARD.games.some((b) => String(b.id) === g.id)) && games.every((g) => PP.legs.some((l) => l.game_id === g.id) || true),
  'one id a game: the odds feed\'s event id, the same on the props read and the price board');
ok(new Set(PP.legs.filter((l) => Date.parse(l.commence) < Date.parse('2026-12-13T08:00:00Z')).map((l) => l.game_id)).size <= 8
  && PP.legs.filter((l) => Date.parse(l.commence) < Date.parse('2026-12-13T08:00:00Z')).every((l) => games.some((g) => g.id === l.game_id)), 'every PrizePicks leg of the day sits on a game of the strip');
ok(games.every((g, i) => i === 0 || Date.parse(games[i - 1].commence) <= Date.parse(g.commence)), 'earliest first');
ok(games[0].awayAb === 'MIL' && games[0].homeAb === 'MEM', 'the props read\'s codes: MIL @ MEM first, 2:10 PM');
const noProps = F({ props: {}, nba: BOARD }, nick, () => null).nbGames(NOW);
ok(noProps.length === 8 && noProps[0].homeAb === 'MEM', 'before the props read is in, the price board\'s games, coded from their names');

console.log('\n-- 2. one projection --');
const leg = (l) => ({ proj: l.proj, spec: { market: l.market, playerId: l.player_id, player: l.player, side: 'Under', pp: { line: l.point } } });
const diff = PP.legs.filter((l) => { const p = PROPS.players.find((q) => String(q.id) === String(l.player_id)); return p && p.proj && typeof p.proj[l.market] === 'number' && Math.abs(p.proj[l.market] - l.proj) >= 0.3; });
console.log(`        ${diff.length} of ${PP.legs.length} legs read 0.3 or more apart, e.g. ${diff.slice(0, 3).map((l) => `${l.player} ${l.market} ${l.proj}`).join(', ')}`);
ok(diff.length >= 30, 'today\'s logs disagree with the props read on 30+ legs: the mismatch is real');
const km = PP.legs.find((l) => l.player === 'Khaman Maluach' && l.market === 'reb');
ok(km && km.proj === 5.4 && A.nbProjOf(leg(km)) === 7.3, 'Khaman Maluach\'s rebounds: the card reads the props read\'s 7.3, not the log\'s 5.4');
ok(diff.every((l) => A.nbProjOf(leg(l)) === PROPS.players.find((q) => String(q.id) === String(l.player_id)).proj[l.market]), 'and so does every leg the two disagree on');
const gone = { proj: 2.2, spec: { market: 'reb', playerId: '999', player: 'Nobody Here' } };
ok(A.nbProjOf(gone) === 2.2 && A.nbAtProj(gone) === gone, 'a player the read doesn\'t carry keeps the log\'s number');
ok(F({ props: {}, nba: BOARD }, nick, () => null).nbProjOf(leg(km)) === 5.4, 'and so does every leg before the read is in');
// 2026-12-12 (the NHL board): the NBA's card only; the NHL's keeps its model's projection.
ok(/const x = nbSp === 'nba' \? nbAtProj\(x0\) : x0;/.test(lift('nbCardHtml')), 'the Top legs card draws from it');

console.log('\n-- 3. the tab --');
const rn = lift('renderNba');
// 2026-12-12: the moneyline favorites strip between the controls and the games strip (tests/nbmlfavs.mjs).
ok(/nbControlsHtml\(\)\}\$\{nbFavsHtml\(game, mls\)\}\$\{nbStripHtml\(games, game\)\}\$\{nbJumpHtml\(\)\}/.test(rn), 'controls, the moneyline favorites, the games strip, the jump menu');
ok(/nbLegsHtml\(game, ctx\) \+ nbHotHtml\(game, games\) \+ nbPriceHtml\(game\) \+ nbSearchHtml\(game, games\) \+ nbMlHtml\(mls, game\)/.test(rn),
  'then Top legs, Hot players, Every game\'s price, Search props, Moneylines, each given the game picked');
ok(/const NB_JUMPS = \[\['\.nb-legs', 'Top legs', 'legs'\], \['\.nb-hot', 'Hot players', 'hot'\], \['\.nb-price', 'Prices', 'price'\], \['\.nb-search', 'Search props', 'props'\], \['\.nb-mls', 'Moneylines', 'ml'\]\];/.test(src),
  'the jump menu, a colour a section');
// 2026-12-12 (the NHL board): one game picked a tab, state.nbGame[sport].
ok(/case 'nba-game':/.test(src) && /nbPer\('nbGame'\)/.test(lift('nbGamePicked')), 'a game picked on the strip is kept (state.nbGame.nba)');
ok(/Search a player, team or stat \(points, assists, PRA…\)/.test(src) && /Every player with a line, under \$\{PROP_STRONG\}% too|Every player with a line, under 54% too/.test(src), 'search box and the every-line link in the board\'s words');
ok(/function tabCount\(/.test(src) && /tabCount\(tab, Number\(x\.today\) \|\| 0\)/.test(lift('applyTabs')), 'the header tabs carry today\'s count');
ok(!/1-800-GAMBLER/.test(src.slice(src.indexOf('// ---- The NBA board'), src.indexOf('  function renderNba('))), 'no second footer: the page\'s own stays');

console.log('\n-- 4. the board\'s colours --');
const nb = css.slice(css.indexOf('/* The NBA board (2026-12-12'));
ok(nb.length > 2000, 'the NBA board\'s styles');
ok(/\.nb-card\.lead \{[^}]*border-top:4px solid var\(--secLegs\);[^}]*box-shadow:/.test(nb), 'the lead card: amber top edge and glow');
ok(/\.nb-hc \{[^}]*border-top:4px solid var\(--secHot\);/.test(nb) && /\.nb-ml \{[^}]*border-left:4px solid var\(--secMl\);/.test(nb), 'Hot players pink on top, Moneylines indigo on the left');
ok(/\.nb-cards \{[^}]*minmax\(min\(100%, 460px\), 1fr\)/.test(nb) && /\.nb-hgrid \{[^}]*minmax\(min\(100%, 340px\), 1fr\)/.test(nb), 'Top legs two across, Hot players three, at 1280');
ok(/@media \(max-width:640px\) \{[\s\S]*\.nb-pr \{[^}]*grid-template-areas:/.test(nb), 'on a phone each price row is a card');
ok(!/--positive|--danger|--neg\b|--pos\b|#e5484d|#30a46c/i.test(nb), 'no red and no green');
ok(/\.nb-tile\.bk b \{ color:var\(--hit\); \}/.test(nb) && /\.nb-bs \{[^}]*color:var\(--hit\);/.test(nb), 'sky for the books\' chance and the 54%+ count');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
