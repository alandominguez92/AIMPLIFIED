// The moneyline favorites on the NBA and NHL tabs (2026-12-12, the owner: "show the moneyline
// favorites on the NBA and NHL tabs too. I want it to show next to each pick, as it did before",
// both chosen):
//   - the UFC/NFL strip: each game's sharp-book favorite at Picks' bar (nba_ml / nhl_ml, 65%+),
//     likeliest first, "on Picks" only where Picks lists it
//   - in "Every game's price", beside the likelier winner, the old table's star (adds its moneyline
//     to the slip) and its bar: the fair chance against the chance the price needs
//
// Read on the live /api/nba-board, /api/nhl-board and /api/picks of Dec 12, 2026 at 21:11 UTC
// (1:11 PM PT): Grizzlies 74.9% on Picks, Nuggets 66.7% not yet; Kings 69.2% and Mammoth 65.8%.
//
//   node tests/nbmlfavs.mjs
import fs from 'node:fs';
import path from 'node:path';

process.env.TZ = 'America/Los_Angeles';
const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css'), worker = read('worker.js');
// The boards' games as read at 1:11 PM (every book's prices and links dropped).
const NBA = JSON.parse(read('tests/fixtures/nbaml-20261212.json'));
const NHL = JSON.parse(read('tests/fixtures/nhlml-20261212.json'));
const PM = JSON.parse(read('tests/fixtures/picksml-20261212.json'));
const NOW = Date.parse('2026-12-12T21:12:00Z');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(name) {
  let at = src.indexOf(`  function ${name}(`);
  if (at >= 0) {
    let depth = 0;
    for (let i = at; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}' && --depth === 0) return src.slice(at, i + 1);
    }
  }
  at = src.indexOf(`  const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  return src.slice(at, src.indexOf(';\n', at) + 1);
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

const env = { sp: 'nba', board: NBA, slip: {} };
const nbCfg = () => ({ board: () => env.board });
const nick = (n) => String(n || '').trim().split(/\s+/).pop().replace(/^Blazers$/, 'Blazers');
const nbTime = (iso) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
const ptDay = (t) => new Date(t).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
let A;
try {
  A = new Function('env', 'esc', 'nbCfg', 'nbNick', 'nbTime', 'mlDaySplit', 'mlTableGames', 'ML_TABS', 'offerLeg', 'rfStarSvg', 'miniBar', 'state',
    `let nbSp = env.sp;\n${['SC_NUM', 'scNum', 'scTitle', 'rfAm', 'BOOK_LABEL', 'bkLabel', 'AM', 'impliedPct', 'r1', 'NB_ML_MIN', 'nbFavOf', 'nbFavsHtml', 'nbWinnerHtml'].map(lift).join('\n')}`
    + '\nreturn { set: (s) => { nbSp = s; }, nbFavOf, nbFavsHtml, nbWinnerHtml, NB_ML_MIN };')(
    env, esc, nbCfg, nick, nbTime, (g) => g, (sp, g) => g.filter((x) => ptDay(x.commence) === ptDay(NOW)),   // the slate: today's, as mlDaySplit shows it at 1:11 PM
    { nba: { leg: (g, sd) => ({ id: `nba:ml:${g.id}:${sd}`, title: 'ML' }) }, nhl: { leg: (g, sd) => ({ id: `nhl:ml:${g.id}:${sd}`, title: 'ML' }) } },
    (l) => l.id, '<svg></svg>', (f, t) => `BAR(${f},${t == null ? '' : Math.round(t * 10) / 10})`, { slip: env.slip });
} catch (e) { console.log(`  FAIL  the favorites lift out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
const mls = (kind) => PM.legs.filter((x) => x.kind === kind);

console.log('\n-- 1. the bars are Picks\' --');
const bar = (k) => Number(worker.match(new RegExp(`${k}: \\{ sport: '[a-z]+', label: '[^']+', min: (\\d+) \\}`))[1]);
ok(A.NB_ML_MIN.nba === bar('nba_ml') && A.NB_ML_MIN.nhl === bar('nhl_ml'), `nba_ml ${bar('nba_ml')}, nhl_ml ${bar('nhl_ml')} in worker.js`);

console.log('\n-- 2. the NBA strip --');
const nba = text(A.nbFavsHtml('all', mls('nba_ml'), NOW));
console.log(`        ${nba}`);
ok(/^Moneyline favorites · 65%\+ go on Picks Grizzlies v Bucks · −344 DK · [^·]+ · on Picks 74\.9% Nuggets v Jazz · −220 FD · [^·]+ · not on Picks yet 66\.7% Six more games have their favorite under 65%: the closest is Cavaliers at 56\.3% \(−141 CZR\)\.$/.test(nba),
  'Grizzlies on Picks, Nuggets not yet, the rest counted');
const one = text(A.nbFavsHtml(String(NBA.games.find((g) => /Cavaliers/.test(g.home)).id), mls('nba_ml'), NOW));
ok(/No favorite at 65%\+ in this game: the closest is Cavaliers at 56\.3%/.test(one), `one game picked, under the bar: "${one}"`);
ok(A.nbFavsHtml('all', [], Date.parse('2026-12-13T12:00:00Z')) === '', 'nothing once the slate has started');

console.log('\n-- 3. the NHL strip --');
A.set('nhl'); env.board = NHL;
const nhl = text(A.nbFavsHtml('all', mls('nhl_ml'), NOW));
console.log(`        ${nhl}`);
ok(/Kings v Canucks · −250 BR · [^·]+ · not on Picks yet 69\.2% Mammoth v Blackhawks · −205 BR · [^·]+ · not on Picks yet 65\.8%/.test(nhl), 'Kings and Mammoth, neither listed by Picks yet');

console.log('\n-- 4. beside each pick in "Every game\'s price" --');
A.set('nba'); env.board = NBA;
const g = { ...NBA.games.find((x) => /Grizzlies/.test(x.home)), commence: '2099-01-01T00:00:00Z' };
const w = A.nbWinnerHtml(g, g.pickSide, g.homeFair, g.homePrice);
console.log(`        ${text(w)} · ${w.match(/BAR\([^)]*\)/)[0]}`);
ok(/data-action="leg-add" data-leg="nba:ml:[^"]+:home"/.test(w) && /aria-label="Add Grizzlies ML to your slip"/.test(w), 'a star that adds the Grizzlies moneyline');
ok(/BAR\(74\.9,77\.5\)/.test(w) && /fair 74\.9% · price needs 77\.5%/.test(text(w)), 'the bar: fair 74.9% against the 77.5% −344 needs');
const past = A.nbWinnerHtml({ ...g, commence: '2026-01-01T00:00:00Z' }, g.pickSide, g.homeFair, g.homePrice);
ok(!/leg-add/.test(past) && /fair 74\.9%/.test(text(past)), 'no star once the game has started, the bar stays');
const row = lift('nbPriceHtml');
ok(/nb-pc1">\$\{side \? nbWinnerHtml\(g, side, fair, price\)/.test(row), 'the table\'s likelier-winner cell draws it');
ok(/@media \(max-width:640px\) \{ \.nb-pr \.nb-pc2 \{ display:none; \}/.test(css), 'a phone shows the fair chance once, under the bar');

console.log('\n-- 5. the tabs --');
ok(/\$\{nbControlsHtml\(\)\}\$\{nbFavsHtml\(game, mls\)\}\$\{nbStripHtml\(games, game\)\}/.test(lift('renderNba')), 'the NBA tab draws the strip under the controls');
ok(/\$\{nbControlsHtml\(\)\}\$\{nbFavsHtml\(game, mls\)\}\$\{nbStripHtml\(games, game\)\}/.test(lift('renderNhl')), 'the NHL tab too');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
