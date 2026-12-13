// The NFL board (2026-12-12, the owner's approved "NFL board": design/nfl/): the NBA, NHL and Soccer
// boards' parts with the NFL's data.
//   - the week's games on the strip (every game still to kick off, Sunday's and Monday's), each with
//     the favourite's spread and the total
//   - the record line by band: favourites at 75%+ (on Picks) and at 65-75% (off Picks)
//   - Every game's price: spread, O/U, the likelier winner with an indigo 75%+ tag, fair, best price, value
//   - Moneylines with none on Picks: the likeliest within a day, and the big favourites still to come
//     with when they join Picks (a day before kickoff)
//   - the tab's order: Top legs, Search props, Prices, Hot players, Moneylines
//
// Read on the live answers of Dec 12, 2026 at 21:11 UTC (1:11 PM PT): /api/nfl-board (the per-book
// prices dropped), /api/nfl-props' games and record, and Picks' NFL legs (the Lions at 80.9%).
//
//   node tests/nflweekboard.mjs
import fs from 'node:fs';
import path from 'node:path';

process.env.TZ = 'America/Los_Angeles';
const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const BOARD = JSON.parse(read('tests/fixtures/nflboard-20261212.json'));
const PROPS = JSON.parse(read('tests/fixtures/nflpropgames-20261212.json'));
const LEGS = JSON.parse(read('tests/fixtures/nfllegs-20261212.json'));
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
const NOW = Date.parse('2026-12-12T21:12:00Z');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

let A;
const state = { nfl: BOARD, props: { nfl: { ...PROPS, players: [] } }, picks: { legs: [] } };
try {
  // 2026-12-12: + the moneyline favorites strip (nfFavsHtml) and its bar, NF_ML_MIN.
  const F = new Function('state', 'esc', 'rfHead', 'nbMlHtml', 'scClock', 'propView', 'injOut', 'PROP_STATS', 'PROP_STRONG', 'NF_ML_MIN',
    ['ptDayOf', 'AM', 'BOOK_LABEL', 'bkLabel', 'rfAm', 'propKick', 'soccerKick', 'SC_NUM', 'scNum', 'scPlural', 'scWaitHtml', 'scDay', 'scTitle', 'propData',
      'nfNick', 'nfMinus', 'nfSpread', 'nflWeek', 'nfDayWord', 'nfFav', 'nfPropBest', 'nfInGames', 'nflRecordHtml', 'nfJoins', 'nflMlHtml', 'nfFavsHtml'].map(lift).join('\n')
    + '\nreturn { nflWeek, nfSpread, nfFav, nfInGames, nflRecordHtml, nfJoins, nflMlHtml, nfFavsHtml };');
  A = F(state, esc, (id, t, s, h) => `<h2>${t}</h2><span>${h}</span>`, (mls) => `ROWS ${mls.length}`, '<svg></svg>', () => ({}), () => false, { nfl: {} }, 54, Number(src.match(/const NF_ML_MIN = (\d+);/)[1]));
} catch (e) { console.log(`  FAIL  the NFL board lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

console.log('\n-- 1. the week on the strip --');
const wk = A.nflWeek(NOW);
console.log(`        week ${wk.week}: ${wk.list.map((g) => `${g.awayAb}@${g.homeAb} ${A.nfSpread(g)} O/U ${g.total}`).join(' · ')}`);
ok(wk.week === 14 && wk.list.length === 14 && wk.days.join() === '2026-12-13,2026-12-14' && wk.count('2026-12-13') === 13 && wk.count('2026-12-14') === 1,
  'Sunday\'s 13 and Monday\'s one (`later`) at once, week 14');
ok(wk.list.every((g, i) => i === 0 || Date.parse(wk.list[i - 1].commence) <= Date.parse(g.commence)), 'earliest first');
const g = (a) => wk.list.find((x) => x.awayAb === a);
ok(A.nfSpread(g('ATL')) === 'CLE −3.25' && A.nfSpread(g('CHI')) === 'CHI −15.5' && g('CHI').total === 40.5, 'the favourite\'s spread ("CLE −3.25", "CHI −15.5") and the total');
ok(g('LAR') && g('LAR').homeAb === 'SF' && g('NYG').awayNick === 'Giants', 'in the props read\'s codes (the board says LA for the Rams), nicknames from the full names');

console.log('\n-- 2. the record line --');
const rec = text(A.nflRecordHtml(BOARD.record));
ok(rec === 'Record so far 98–54 · favorites at 75%+ 23 of 29 (79% expected) · at 65–75% 33 of 47 (69.8% expected, off Picks)', `"${rec}"`);
ok(text(A.nflRecordHtml(null)) === 'Favorites logged from Week 1, graded each morning.', 'before the record has loaded');

console.log('\n-- 3. favourites and Picks --');
const favs = wk.list.map(A.nfFav).filter((f) => f && f.fair >= 75).map((f) => `${f.nick} ${f.fair}`);
ok(favs.join() === 'Bears 92.5,Lions 80.9,Seahawks 79.5', `three at 75%+, tagged in the table: ${favs.join(', ')}`);
const lions = LEGS.find((x) => x.kind === 'nfl_ml');
ok(lions && A.nfInGames(lions, [g('TEN')]) && !A.nfInGames(lions, [g('CHI')]), 'Picks\' Lions leg finds its game by the odds id in its leg id');
console.log('        ' + ['2026-12-13T21:25:00Z', '2026-12-13T18:00:00Z', '2026-12-15T01:15:00Z'].map((t) => A.nfJoins(Date.parse(t), NOW)).join(' | '));
ok(A.nfJoins(Date.parse('2026-12-13T21:25:00Z'), NOW) === 'today afternoon' && A.nfJoins(Date.parse('2026-12-13T18:00:00Z'), NOW) === 'now'
  && A.nfJoins(Date.parse('2026-12-15T01:15:00Z'), NOW) === 'Sunday evening', 'a favourite joins Picks a day before kickoff (Monday 5:15 PM: Sunday evening)');

console.log('\n-- 4. moneylines --');
state.picks = { legs: [] };
const none = text(A.nflMlHtml(wk, 'all', [], NOW));
ok(/Not on Picks yet: Bears 92\.5% Coming Sunday, on Picks from today afternoon: Seahawks 79\.5% \(−450 MGM\)\./.test(none), `none on Picks: "${none}"`);
const mon = text(A.nflMlHtml(wk, wk.list.find((x) => x.homeAb === 'JAX').id, [], NOW));
ok(/No favorite at 75%\+ within a day No favorite at 75%\+ in the rest of this week’s games\./.test(mon), `Monday's game, a 72% favourite: "${mon}"`);
ok(A.nflMlHtml(wk, 'all', [lions], NOW) === 'ROWS 1', 'with Picks\' favourite: its row');

console.log('\n-- 4b. the moneyline favorites (2026-12-12, the owner: "show the moneyline favorites on the NFL tab too") --');
ok(Number(read('worker.js').match(/nfl_ml: \{ sport: 'nfl', label: 'NFL moneyline favourite', min: (\d+) \}/)[1]) === Number(src.match(/const NF_ML_MIN = (\d+);/)[1]), 'the bar is Picks\' (nfl_ml in worker.js)');
const mlFavs = text(A.nfFavsHtml(wk, 'all', [lions], NOW));
console.log(`        ${mlFavs}`);
ok(mlFavs === 'Moneyline favorites · 75%+ go on Picks Bears v Dolphins · −1560 DK · Sun 10:00 AM · not on Picks yet 92.5% Lions v Titans · −530 BR · Sun 10:00 AM · on Picks 80.9% '
  + 'Seahawks v Giants · −450 MGM · Sun 1:25 PM · joins Picks today afternoon 79.5% 11 more games have their favorite under 75%: the closest is Jaguars at 72.4% (−278 BR).',
  'the week\'s favorites at 75%+, likeliest first: on Picks, not yet, or when they join; the rest counted, the closest named');
const jax = text(A.nfFavsHtml(wk, wk.list.find((x) => x.homeAb === 'JAX').id, [], NOW));
ok(jax === 'Moneyline favorites · 75%+ go on Picks No favorite at 75%+ this week: the closest is Jaguars at 72.4% (−278 BR).', `one game picked, under the bar: "${jax}"`);

console.log('\n-- 5. the tab --');
const rn = lift('renderNfl');
// 2026-12-12: the favorites strip between the amber card and the games strip (section 4b).
ok(/nflRecordHtml\(d\.record\)\}\$\{nbControlsHtml\(\)\}\$\{quiet \? nflTonightHtml\(wk, now\) : ''\}\$\{d\.error \? '' : nfFavsHtml\(wk, game, mls, now\)\}\$\{nflStripHtml\(wk, game\)\}\$\{nbJumpHtml\(NFL_JUMPS\)\}/.test(rn),
  'the record, the controls with Last games, the amber card on a quiet day, the week\'s games, the jump menu');
ok(/nflLegsHtml\(wk, game, legs\.concat\(mls\), ctx, now\) \+ nbSearchHtml\(game, wk\.list\) \+ nflPriceHtml\(wk, game, now\) \+ nbHotHtml\(game, wk\.list\) \+ nflMlHtml\(wk, game, mls, now\)/.test(rn),
  'Top legs (props and favourites), Search props, Prices, Hot players, Moneylines');
ok(/const NFL_JUMPS = \[\['\.nb-legs', 'Top legs', 'legs'\], \['\.nb-search', 'Search props', 'props'\], \['\.nb-price', 'Prices', 'price'\]/.test(src), 'the jump menu in the same order');
const pr = lift('nflPriceHtml');
ok(["'Game', 'Spread', 'O/U', 'Likelier winner', 'Fair', 'Best price', 'Value'"].every((h) => pr.includes(h)) && /f\.fair >= 75 \? ' <span class="nf-75">75%\+<\/span>'/.test(pr), 'the table\'s columns, the 75%+ tag');
ok(/\.nf-75 \{[^}]*border:1px solid var\(--secMl\); color:var\(--secMl\)/.test(css) && /\.nf-c2::before \{ content:"O\/U "; \}/.test(css), 'the tag indigo and outlined; on a phone the O/U keeps its label');
ok(/No side shown · too few NFL runs to put a % on them yet/.test(src) && /NFL runs haven't been tested yet, so no side is shown/.test(src), 'Hot players: no side shown, and why');
ok(/if \(nbSp === 'nfl' && !byStat && propStartTag\('nfl', p\)\.includes\('expected starter'\)\) out\.push\(rfChip\('n', 'Expected starter'\)\)/.test(src)
  && /propAgainstTag\(nbSp, v\)\) out\.push\(rfChip\('w', nbSp !== 'nba' \?/.test(src), 'Search: "Expected starter", "Projection over the line"');
ok(PROPS.record.at54.n === 65 && /sharp \$\{PROP_STRONG\}%\+: \$\{d\.record\.at54\.hit\} of \$\{d\.record\.at54\.n\}/.test(src), 'Search\'s helper carries the 54%+ record (32 of 65)');
ok(!/--positive|--danger|#e5484d|#30a46c/i.test(css.slice(css.indexOf('/* The NFL board (2026-12-12'))), 'the new styles: no red, no green');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
