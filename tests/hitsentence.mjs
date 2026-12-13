// The hit rates in a sentence, and the line set large (2026-12-05, the owner's "Yes, your three"
// after reading BettingPros' props page: "The Under hit 10/15 in the last 15 games at a line of
// 22.5" over its bars, and the line the biggest thing on a prop's card).
// What has to hold:
//   - over the rate boxes a leg's block says how its side did in the games the bars show: "The
//     Under hit 6 of the last 10 games at 7.5", the count bold, counted at the leg's own line and
//     side; a quarterback's log says "logged games"; a single game says hit or missed
//   - the books' chance follows it where the Books box has one ("· sharp books 51%", or
//     "· DraftKings 54%" where DraftKings' own is the one), so a run reads against its price
//   - Squares (the old boxes, a setting) is left as it was
//   - every leg card's pick sets its line apart, bold and larger: "Under <b class="lc-ln">7.5</b>
//     REB", in the list and on the best leg's card; a moneyline's "to win" is as it was
//
// Real data: production's /api/nba-pp of Dec 5 (Celtics at Pistons, tests/fixtures/nba-pp-bosdet-
// 20261205.json), each leg with his season's games; production's Picks of Nov 29 (picks-20261129.json)
// for two passing-TD legs whose logs hold 8 games (Brissett) and 1 (Ward).
//
//   node tests/hitsentence.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const NBA = JSON.parse(read('tests/fixtures/nba-pp-bosdet-20261205.json')).legs;
const PK = JSON.parse(read('tests/fixtures/picks-20261129.json'));
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(name) {
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0, seen = false;
  for (let i = at; i < src.length; i++) {
    const c = src[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return src.slice(at, i + 1);
      if (isConst && (src[i + 1] === ';' || src[i + 1] === '\n')) return src.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${name}`);
}
const state = { entrySize: 2 };
let P;
try {
  P = new Function('state', ['esc', 'PP_BREAK_EVEN', 'trendBarsHtml', 'trendOppsOf', 'oppRowHtml', 'trendGamesOf', 'trendFromGames', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legPickHtml']
    .map(lift).join('\n') + '\nreturn { trendFromGames, trendHtml, legPickHtml };')(state);
} catch (e) { console.log(`  FAIL  the block lifts out of app.js (${e.message})`); process.exit(1); }
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const sayOf = (h) => { const m = /<span class="lgm-say">([\s\S]*?)<\/span><span class="lgm-win/.exec(h); return m ? m[1] : null; };

console.log('\n-- the sentence --');
// His last ten as the bars draw them, counted here from the feed's own games.
const lastTen = (l) => l.g.slice(-10).map((e) => e[0]);
const ausar = NBA.find((l) => l.player === 'Ausar Thompson' && l.market === 'reb');
const aU = lastTen(ausar).filter((v) => v < ausar.point).length, aO = lastTen(ausar).filter((v) => v > ausar.point).length;
const books = { p: ausar.sharp_under, src: 'sharp', title: "The sharp books' chance at this line, de-vigged" };
const under = P.trendHtml(P.trendFromGames(ausar.g, ausar.point, 'under'), { books, stat: 'Rebounds' });
console.log(`  Ausar Thompson, last ten ${lastTen(ausar).join(',')} at ${ausar.point}: ${text(sayOf(under) || '')}`);
ok(sayOf(under) === `The Under hit <b>${aU} of the last 10</b> games at 7.5 <span class="lgm-say-bk">· sharp books ${Math.round(ausar.sharp_under)}%</span>`,
  `his Under at 7.5: ${aU} of the last 10, the count bold, the sharp books' ${Math.round(ausar.sharp_under)}% after it`);
ok(under.indexOf('lgm-say') < under.indexOf('lgm-win') && under.indexOf('lgm-win') < under.indexOf('lgm-bars'), 'over the rate boxes, the bars under them');
const over = P.trendHtml(P.trendFromGames(ausar.g, ausar.point, 'over'), {});
ok(text(sayOf(over) || '') === `The Over hit ${aO} of the last 10 games at 7.5` && !/lgm-say-bk/.test(over), `the Over at the same line: ${aO} of 10, and no books' part without a Books box`);
const dk = P.trendHtml(P.trendFromGames(ausar.g, 8.5, 'under'), { books: { p: 54.2, src: 'DK', title: "DraftKings' chance" } });
ok(text(sayOf(dk) || '') === `The Under hit ${lastTen(ausar).filter((v) => v < 8.5).length} of the last 10 games at 8.5 · DraftKings 54%`,
  'at a line set on it, counted at that line; DraftKings named where its own chance is the one');
const isaiah = NBA.find((l) => l.player === 'Isaiah Joe' && l.market === 'reb');
ok(/^The Under hit <b>\d+ of the last 10<\/b> games at 2\.5$/.test(sayOf(P.trendHtml(P.trendFromGames(isaiah.g, isaiah.point, 'under'), {})) || ''), 'a leg the sharp books haven\'t priced: the sentence alone');
const legOf = (who) => [...(PK.legs || []), ...(PK.ppPool || [])].find((x) => x.title.startsWith(who));
const bris = legOf('Jacoby Brissett'), ward = legOf('Cam Ward');
const bHits = bris.trend.vals.filter((v) => v < 1.5).length;
ok(text(sayOf(P.trendHtml(bris.trend, { logged: true, books: { p: bris.p, src: 'sharp', title: '' } })) || '') === `The Under hit ${bHits} of the last 8 logged games at 1.5 · sharp books ${Math.round(bris.p)}%`,
  `a quarterback's log: Brissett ${bHits} of the last 8 logged games`);
ok(text(sayOf(P.trendHtml(ward.trend, { logged: true })) || '') === 'The Under missed in the last logged game at 1.5', 'one game in the log (Ward, 2 TDs): missed, not "0 of the last 1"');
state.trendLook = 'squares';
ok(!/lgm-say/.test(P.trendHtml(P.trendFromGames(ausar.g, ausar.point, 'under'), { books })), 'Squares is as it was');
state.trendLook = undefined;

console.log('\n-- the line, large --');
ok(P.legPickHtml('Under 1.5 Pass TDs') === 'Under <b class="lc-ln">1.5</b> Pass TDs' && P.legPickHtml('Over 0.5 BLK') === 'Over <b class="lc-ln">0.5</b> BLK'
  && P.legPickHtml('Under 22 PTS') === 'Under <b class="lc-ln">22</b> PTS', 'Brissett\'s "Under 1.5 Pass TDs", a blocks More, a whole number');
ok(P.legPickHtml('to win') === 'to win' && P.legPickHtml('Under 2.5 Pts+Ast <x>') === 'Under <b class="lc-ln">2.5</b> Pts+Ast &lt;x&gt;', 'a moneyline\'s "to win" as it was; the stat escaped');
const card = lift('legCardHtml');
ok((card.match(/legPickHtml\(pick\)/g) || []).length === 2 && !/esc\(pick\)/.test(card), 'both cards set it: the list\'s and the best leg\'s');
ok(/\.lc-name \.lc-ln, \.lc-ln \{ font-family:var\(--display\); font-size:20px; font-weight:800;/.test(css) && /\.lc-bp \.lc-ln \{ font-size:26px; \}/.test(css),
  '20px and heavy on a list card (the name is 15), 26 on the best leg\'s (its pick is 17)');
ok(/\.lgm-say \{ display:block; margin-bottom:8px; font-family:var\(--sans\); font-size:14px;/.test(css) && /\.lgm-say-bk \{ color:var\(--textDim\);/.test(css), 'the sentence at 14px in the text colors');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
