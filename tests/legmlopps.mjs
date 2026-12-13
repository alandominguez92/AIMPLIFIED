// Every pick shows its game's moneyline and the teams he played (2026-12-12, the owner: "i want every
// pick to show the money line and the teams played against"; "for hot players let's add teams played
// against too. Maybe small too"):
//   - the worker puts each player leg's game moneyline on it (gameMl, from the game-line log the Picks
//     build already reads) and the club of each game on a Hot run (o10, beside last10)
//   - the page shows "ML Sabres −130 · 54%" beside DraftKings' price (a tab's card that has no gameMl
//     reads its own board) and a row of small club marks under every last-ten row: Today's legs'
//     squares, the cards' boxes (the Squares setting), Picks' Hot players and the tabs' Hot cards
//
// Read on the live /api/picks and /api/nhl-board of Dec 12, 2026 at 21:11 UTC: Jackson LaCombe Over
// 0.5 assists (ANA @ BUF), the Sabres favored at −130, 54%.
//
//   node tests/legmlopps.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), worker = read('worker.js'), css = read('style.css');
const LEGS = JSON.parse(read('tests/fixtures/picksprops-20261212.json')).legs;
const NHL = JSON.parse(read('tests/fixtures/nhlml-20261212.json'));
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function liftFrom(text, name, indent) {
  let at = text.indexOf(`${indent}function ${name}(`);
  if (at < 0) { at = text.indexOf(`${indent}const ${name} =`); if (at < 0) throw new Error(`no ${name}`); return text.slice(at, text.indexOf(';\n', at) + 1); }
  let depth = 0;
  for (let i = text.indexOf('{', at); i < text.length; i++) {
    if (text[i] === '{') depth++;
    else if (text[i] === '}' && --depth === 0) return text.slice(at, i + 1);
  }
  throw new Error(`unclosed ${name}`);
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

console.log('\n-- 1. the worker --');
let hotBoxes;
try {
  hotBoxes = new Function('NBA_HOT_AVG_FROM', `${liftFrom(worker, 'hotBoxes', '')}\nreturn hotBoxes;`)(5);
} catch (e) { ok(false, `hotBoxes lifts out of worker.js (${e.message})`); }
if (hotBoxes) {
  const vals = [1, 3, 2, 1, 1, 1, 1, 2, 1, 1, 2, 0], opps = ['A', 'B', 'MTL', 'BOS', 'PIT', 'OTT', 'WPG', 'TOR', 'NYI', 'TBL', 'WSH', 'EDM'];
  const b = hotBoxes(vals, 0.97, opps);
  ok(b.last10.length === 10 && JSON.stringify(b.o10) === JSON.stringify(opps.slice(2)), 'a run\'s last ten carry the club of each game (o10)');
  ok(!('o10' in hotBoxes(vals, 0.97)), 'a list built without clubs sends none');
}
ok(/\.\.\.hotBoxes\(vals, prior, counted\.map\(\(x\) => x\.opp\)\)/.test(worker) && (worker.match(/games\.map\(\(b\) => b\.opp\)\)/g) || []).length === 2,
  'every league\'s Hot list passes its games\' clubs (the NHL, NFL and soccer list, the NBA\'s two)');
ok(/\.\.\.\(m\.o10 \? \{ o10: m\.o10 \} : \{\}\)/.test(liftFrom(worker, 'nbaHotBoard', 'async ')), 'the NBA Hot route keeps them');
const cand = liftFrom(worker, 'picksCandidates', 'async ');
ok(/l\.gameMl = \{ pick: r\.pick, p: round1\(r\.win_prob\), odds/.test(cand) && /for \(const r of gm\)/.test(cand), 'each player leg gets its game\'s moneyline from the game-line log already read');
ok(/`nfl:\$\{NFL_ABBR\[r\.away\] \|\| r\.away\} @ \$\{NFL_ABBR\[r\.home\] \|\| r\.home\}\|\$\{ptDateOf\(Date\.parse\(r\.commence\)\)\}`/.test(cand), 'an NFL leg finds its game by matchup and day, as its gamePk says it');
ok(/\.\.\.\(l\.gameMl \? \{ gameMl: l\.gameMl \} : \{\}\)/.test(worker), 'Picks sends it');

console.log('\n-- 2. the moneyline chip --');
const state = { nhl: NHL };
const marks = new Set(['BUF', 'MTL', 'OTT', 'WPG', 'BOS', 'PIT']);
const rfAm = (p) => (p > 0 ? `+${p}` : `−${-p}`);
const nhlNick = (n) => String(n).split(' ').pop();
let A;
try {
  A = new Function('state', 'esc', 'rfAm', 'nhlNick', 'nbaNick', 'r1', 'pickIsTeam', 'clubLogoPath', 'clubMarkHtml', 'trendGamesOf',
    ['oppRowHtml', 'legGameMl', 'legMlHtml', 'trendOppsOf'].map((n) => liftFrom(src, n, '  ')).join('\n') + '\nreturn { oppRowHtml, legGameMl, legMlHtml, trendOppsOf };')(
    state, esc, rfAm, nhlNick, nhlNick, (v) => Math.round(v * 10) / 10, (x) => x.spec.market === 'ml', (sp, c) => (marks.has(c) ? `${sp}/${c}.png` : null),
    (sp, c, size) => `<img data-c="${c}" data-s="${size}">`, (t) => t.g.map((e) => ({ v: e[0], o: e[1], d: e[2] })));
} catch (e) { ok(false, `the helpers lift out of app.js (${e.message})`); }
if (A) {
  const la = LEGS.find((x) => /LaCombe/.test(x.title));
  const chip = text(A.legMlHtml(la));
  ok(chip === 'ML Sabres −130 · 54%', `a tab's card reads its own board: "${chip}"`);
  const sent = text(A.legMlHtml({ ...la, gameMl: { pick: 'Buffalo Sabres', p: 54.4, odds: -131 } }));
  ok(sent === 'ML Sabres −131 · 54%', `Picks' leg uses what the worker sent: "${sent}"`);
  ok(A.legMlHtml({ ...la, spec: { ...la.spec, market: 'ml' } }) === '', 'a moneyline leg has its price already: no chip');

  console.log('\n-- 3. the teams played --');
  const tk = LEGS.find((x) => /Tkachuk/.test(x.title));
  const row = A.oppRowHtml(A.trendOppsOf({ ...tk.trend, vals: tk.trend.vals }), 'nhl', 'tb');
  console.log(`        ${row.slice(0, 160)}…`);
  ok(/class="opp-row tb" style="--opp-n:10"/.test(row) && (row.match(/class="opp-c"/g) || []).length === 10, 'ten clubs under ten boxes');
  ok(/data-c="MTL" data-s="16"><\/span><span class="opp-c"><img data-c="BOS"[^]*data-c="PIT"[^]*<\/span><\/span>$/.test(row), 'oldest first, the last game last (MTL, BOS, PIT), each club\'s mark');
  ok(/<span class="opp-c">EDM<\/span>/.test(row) || /<span class="opp-c">[A-Z]{3}<\/span>/.test(row), 'a club with no mark shows its code');
  ok(A.oppRowHtml([null, null], 'nhl') === '', 'nothing where no club is known');
}

console.log('\n-- 4. where they show --');
ok(/\+ legMlHtml\(x\);/.test(liftFrom(src, 'rfRowHtml', '  ')) && /rfL10Opps\(l, x\)/.test(liftFrom(src, 'rfRowHtml', '  ')), "Today's legs: the squares over the clubs, then the moneyline");
ok(/\$\{rfDkHtml\(x\)\}\$\{legMlHtml\(x\)\}/.test(liftFrom(src, 'rfBestHtml', '  ')), "Today's best leg: beside DraftKings' price");
ok(/const dk = rfDkHtml\(x\) \+ legMlHtml\(x\);/.test(liftFrom(src, 'nbCardHtml', '  ')), 'the NBA, NHL and NFL Top legs cards: beside DraftKings\' price');
ok(/oppRowHtml\(trendOppsOf\(t\), sport, 'tb'\)/.test(liftFrom(src, 'trendBarsHtml', '  ')), 'the Squares setting\'s boxes');
ok(/oppRowHtml\(r\.opps, 'nba'\)/.test(liftFrom(src, 'rfHotHtml', '  ')) && /opps: propGames\(d, p, s\)\.slice\(-10\)/.test(liftFrom(src, 'rfHotList', '  ')), "Picks' Hot players");
ok(/oppRowHtml\(m\.o10, nbSp\)/.test(liftFrom(src, 'nbHotCardHtml', '  ')) && /oppRowHtml\(m\.o10, sport, 'tb'\)/.test(liftFrom(src, 'hotBoxesHtml', '  ')), 'the tabs\' Hot cards');
ok(/\.opp-row \{ --opp-n:10; display:grid; grid-template-columns:repeat\(var\(--opp-n\)/.test(css), 'a column a game, as the row above it');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
