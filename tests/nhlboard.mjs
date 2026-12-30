// The NHL board (2026-12-12, the owner's approved "NHL board": design/nhl-board/): the NBA board's
// sections drawn for hockey, the NHL's own data in them.
//   - the games strip: Saturday's nine games from the props read and the price board, one id a game
//   - "DK says X%": DraftKings' own chance at the leg's line, its two prices de-vigged (the worker's
//     dk_ou), left off where DraftKings has no price at that line
//   - Hot players: the site's NHL runs, no side shown (runs aren't tested in the NHL)
//   - the tab in the board's order, the record line kept under the title; the NBA tab unchanged
//
// Read on the live answers of Dec 12, 2026 at 20:40 UTC (12:40 PM PT): /api/nhl-pp, /api/nhl-board,
// /api/hot-players?sport=nhl and /api/nhl-props (cut to the players PrizePicks has a leg for).
//
//   node tests/nhlboard.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css'), html = read('index.html');
const PROPS = JSON.parse(read('tests/fixtures/nhlprops-20261212.json'));
const PP = JSON.parse(read('tests/fixtures/nhlpp-20261212.json'));
const BOARD = JSON.parse(read('tests/fixtures/nhlboard-20261212.json'));
const HOT = JSON.parse(read('tests/fixtures/nhlhot-20261212.json'));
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
const NOW = Date.parse('2026-12-12T20:40:00Z');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let A;
try {
  const F = new Function('state', 'teamFormClub', 'esc', 'rfChip', 'nbTime', 'avatarHtml', 'nbaCardInjTag',
    'let nbSp = "nhl";\n'
    + ['ptDayOf', 'nbaNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'nhlNick', 'PROP_GAME_HOURS', 'propData', 'propDay', 'mlDaySplit',
      'NB_SPORTS', 'nbCfg', 'nbNick', 'nbCode', 'nbGames', 'legBooksOf', 'HOT_LEAGUE', 'NBA_HOT_MK', 'NBA_HOT_ALLOW', 'NBA_HOT_EARLY_THIN',
      'NBA_HOT_EARLY_LAND', 'nbaHotOrd', 'hotAvg', 'nbHotMk', 'nbHotCardHtml', 'nbaHotRead', 'oppRowHtml', 'PP_BREAK_EVEN', 'coldDay', 'rfNum', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'hcWhy', 'hcAlso', 'hcAlsoHtml', 'hcOld', 'hcByCount', 'hcSortSw'].map(lift).join('\n')
    + '\nconst allowLately = () => ""; // the recent rank (tests/topfoot.mjs has the real one)'
    + '\nreturn { nbGames, legBooksOf, nbHotCardHtml, setSp: (s) => { nbSp = s; } };');
  A = F({ props: { nhl: PROPS }, nhl: BOARD }, () => null, esc, (k, t) => `<span class="rf-chip rf-${k}">${esc(t)}</span>`,
    () => '4:10 PM', () => '', () => '');
} catch (e) { console.log(`  FAIL  the NHL board lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

console.log('\n-- 1. the games strip --');
const games = A.nbGames(NOW);
console.log('        ' + games.map((g) => `${g.awayAb} @ ${g.homeAb}`).join(' · '));
ok(games.length === 9 && BOARD.games.length === 13, 'Saturday\'s 9 games, not the 13 the price board carries into Sunday and Monday');
ok(!games.some((g) => PROPS.underway.some((u) => u.id === g.id)), 'the four games under way at 12:40 PM are off the strip');
ok(games.every((g) => BOARD.games.some((b) => String(b.id) === g.id)), 'one id a game: the odds feed\'s, the same on the props read and the price board');
ok(PP.legs.filter((l) => Date.parse(l.commence) < Date.parse('2026-12-13T08:00:00Z')).every((l) => games.some((g) => g.id === l.game_id)),
  'every PrizePicks leg of the day sits on a game of the strip');
ok(games.every((g, i) => i === 0 || Date.parse(games[i - 1].commence) <= Date.parse(g.commence)), 'earliest first');
ok(games.some((g) => g.awayAb === 'ANA' && g.homeAb === 'BUF') && games.some((g) => g.awayAb === 'NSH' && g.homeAb === 'SEA'), 'in the clubs\' codes: ANA @ BUF … NSH @ SEA');

console.log('\n-- 2. DK says --');
const leg = (l) => ({ kind: 'nhl_more', sport: 'nhl', dkOu: Array.isArray(l.dk_ou) ? l.dk_ou : null, spec: { side: 'Over', pp: { line: l.point } } });
const imp = (a) => (a > 0 ? 100 / (a + 100) : -a / (-a + 100));
const priced = PP.legs.filter((l) => Array.isArray(l.dk_ou) && l.dk_ou[0] === l.point);
console.log(`        ${priced.length} of ${PP.legs.length} legs priced at DraftKings at PrizePicks' line`);
ok(priced.length >= 30, 'most of the day\'s legs carry DraftKings\' two prices');
ok(priced.every((l) => { const b = A.legBooksOf(leg(l)); return b && b.src === 'DK' && Math.abs(b.p - imp(l.dk_ou[1]) / (imp(l.dk_ou[1]) + imp(l.dk_ou[2])) * 100) < 0.06; }),
  'each one\'s chance is the Over\'s price with the vig taken out');
const tk = PP.legs.find((l) => l.player === 'Matthew Tkachuk' && l.market === 'ast');
ok(tk && String(tk.dk_ou) === '0.5,-120,-115' && Math.round(A.legBooksOf(leg(tk)).p) === 51, 'Matthew Tkachuk\'s assists: DK O0.5 −120 · U0.5 −115, "DK says 51%"');
ok(PP.legs.filter((l) => !Array.isArray(l.dk_ou)).every((l) => A.legBooksOf(leg(l)) === null), 'no DraftKings price: no chip');
ok(A.legBooksOf(leg({ ...tk, point: 1.5 })) === null, 'DraftKings at another line than PrizePicks\': no chip');
const chips = lift('nbCardChips');
ok(/DK says \$\{Math\.round\(bk\.p\)\}%/.test(chips) && /bk\.src === 'DK'/.test(chips), 'the card\'s chip reads it');
ok(/Goalies: \$\{gn\.text\}/.test(chips) && /on ice last 5/.test(chips), 'and the goalies and his time on ice beside it');

console.log('\n-- 3. Hot players --');
ok(HOT.hot && HOT.hot.ready && HOT.hot.players.length === 22, 'the day\'s 22 NHL runs');
const p = HOT.hot.players.find((x) => x.name === 'Owen Zellweger') || HOT.hot.players[0];
const card = A.nbHotCardHtml(p, p.markets[0], p.markets.slice(1));
ok(/No side shown · not tested in the NHL/.test(card), 'no side: "No side shown · not tested in the NHL"');
ok(!/Run goes on|at PP number/.test(card), 'and not the NBA\'s two numbers');
ok(card.includes(esc(`${p.oppNick} `)) && /nb-pink/.test(card), 'the run in pink, the opponent by its own name');
A.setSp('nba');
ok(/Run goes on/.test(A.nbHotCardHtml({ ...p, oppName: 'Boston Celtics' }, { ...p.markets[0], market: 'reb' }, [])), 'the NBA card keeps its two numbers');

console.log('\n-- 3b. the NBA tab\'s hot cards, as Picks\' (2026-12-17) --');
// The owner: "switch the NBA tab hot cards to match". The live /api/nba-pp of Dec 17, 1:08 PM PT.
A.setSp('nba');
const NH = JSON.parse(read('tests/fixtures/nbapp-hot-20261217-1308.json')).hot;
const card2 = (p, m) => A.nbHotCardHtml(p, m, p.markets.filter((x) => x !== m));
const lit = (h) => (h.match(/<b class="u">/g) || []).length, words = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const fl = NH.players.find((x) => x.name === 'Cooper Flagg'), flm = fl.markets.find((m) => m.market === 'reb'), fc = card2(fl, flm);
ok(fc.includes('<div class="nb-ht nb-hit"><b>7 of 10</b><span>Over 6.5</span></div>') && lit(fc) === flm.last10.filter((v) => v > 6.5).length && lit(fc) === 7,
  `Flagg: "7 of 10" over "Over 6.5", the seven boxes over the line lit (${flm.last10.join(' ')})`);
ok(!/at PP number/.test(fc) && /Run goes on/.test(fc) && words(fc).includes('About even: Over 53.5%, short of the 54.2% a flex needs') && /allow the 6th most rebounds/.test(fc),
  'the percentage tile gone, its chance at the foot; "run goes on" and the opponent kept');
const sh = NH.players.find((x) => x.name === 'Scoot Henderson'), shm = sh.markets.find((m) => m.market === 'reb'), sc = card2(sh, shm);
ok(sc.includes('<b>10 in a row</b><span>above his average</span>') && lit(sc) === shm.up.filter((u) => u === 1).length && sc.includes('<span class="hr-tag">Under lean · 55.9% over two seasons</span>'),
  'Henderson, no number posted: the run, the boxes over his average, the Under lean tagged');
const fl2 = { ...fl, min5: 34, minBefore: 30.2 }, sm2 = { ...shm, lastLine: { l: 4.5, d: '2026-12-15', cleared: shm.last10.filter((v) => v > 4.5).length } };
ok(card2(fl2, flm).includes('<div class="cd-min"><span>Minutes</span><b>30.2 → 34</b><span>last 5 v the 15 before</span></div>') && !/cd-min/.test(fc),
  'his minutes as the cold cards have them, none when none are sent');
ok(card2(sh, sm2).includes(`<b class="old">${sm2.lastLine.cleared} of 10</b><span>Over 4.5</span><i class="nb-hdk"><span>Posted Dec 15</span> · <span>not read today yet</span></i>`), 'no number tonight: the last one posted, greyed, "Posted Dec 15 · not read today yet"');
ok(/\.nb-hit b \{[^}]*color:var\(--secHot\)/.test(css), 'the count in the hot colour, on top');
A.setSp('nhl');
ok(!/nb-hit|cd-min|hr-tag/.test(A.nbHotCardHtml(p, p.markets[0], p.markets.slice(1))), 'the NHL\'s cards unchanged');

console.log('\n-- 4. the tab --');
const rn = lift('renderNhl');
ok(/nbSp = 'nhl';/.test(rn) && /nbSp = 'nba';/.test(lift('renderNba')), 'each tab draws the board for its own sport');
// 2026-12-12: the moneyline favorites strip between the controls and the games strip (tests/nbmlfavs.mjs).
ok(/nhlRecordHtml\(d\.record\)[\s\S]*nbControlsHtml\(\)\}\$\{nbFavsHtml\(game, mls\)\}\$\{nbStripHtml\(games, game\)\}\$\{nbJumpHtml\(\)\}/.test(rn), 'the record line, then controls, the moneyline favorites, the games strip, the jump menu');
ok(/nbNhlLegsHtml\(game, ctx, legs\) \+ nbHotHtml\(game, games\) \+ nbPriceHtml\(game\) \+ nbSearchHtml\(game, games\) \+ nbMlHtml\(mls, game\)/.test(rn),
  'then Top legs, Hot players, Every game\'s price, Search props, Moneylines');
ok(/best \? \[best, \.\.\.more\.filter/.test(rn), 'the best NHL leg still open leads');
const lg = lift('nbNhlLegsHtml');
ok(/PrizePicks: More · model chance/.test(lg) && /Unders are no longer listed/.test(lg), 'Top legs in the board\'s words');
ok(/case 'nba-game': \{ const sp = target\.dataset\.sport/.test(src), 'a game picked on one tab\'s strip stays on that tab');
ok(/Search a player, team or stat \(points, shots, saves…\)/.test(src) && /goals: 'G', blocks: 'BLK', hits: 'HIT', saves: 'SV'/.test(src), 'search in hockey\'s stats');
// 2026-12-12: the jump menu looked only inside #picksGrid and #nbaGrid, so on the NHL tab it fell back
// to the hidden Picks grid and went nowhere.
ok(/target\.closest\('[^']*#nhlGrid[^']*'\)/.test(src), 'the jump menu scrolls within the NHL tab');
ok(/id="nhlBoard"/.test(html) && /#nbaBoard \.sec-head h2, #nhlBoard \.sec-head h2[, ]/.test(css), 'the NHL title styled as the NBA\'s');
ok(/\.nb-noside \{/.test(css) && !/--positive|--danger|#e5484d|#30a46c/i.test(css.slice(css.indexOf('/* The NHL board (2026-12-12'))), 'the new styles: no red, no green');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
