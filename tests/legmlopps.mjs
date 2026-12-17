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
ok(/\.\.\.hotBoxes\(vals, prior, counted\.map\(\(x\) => x\.opp\)\)/.test(worker) && (worker.match(/games\.map\(\(b\) => b\.opp\)\)/g) || []).length === 3,
  'every league\'s Hot list passes its games\' clubs (the NHL, NFL and soccer list, the NBA\'s two, and its Cold players since 2026-12-16)');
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
ok(/oppRowHtml\(m\.o10, 'nba'\)/.test(liftFrom(src, 'rfHotRunCardHtml', '  ')) && /oppRowHtml\(m\.o10, 'nba'\)/.test(liftFrom(src, 'rfColdCardHtml', '  ')), "Picks' Hot and Cold players (the runs' o10, 2026-12-17)");
ok(/oppRowHtml\(m\.o10, nbSp\)/.test(liftFrom(src, 'nbHotCardHtml', '  ')) && /oppRowHtml\(m\.o10, sport, 'tb'\)/.test(liftFrom(src, 'hotBoxesHtml', '  ')), 'the tabs\' Hot cards');
ok(/\.opp-row \{ --opp-n:10; display:grid; grid-template-columns:repeat\(var\(--opp-n\)/.test(css), 'a column a game, as the row above it');

// The soccer tab (2026-12-12, later: "show the moneyline and teams played on the soccer tab too"), on the
// live /api/soccer-board (19:35 UTC) and /api/soccer-props (21:11 UTC) of the same day: Andrés García
// (GET @ RSO, Sunday) has the fixture's moneyline from the board's later list, named by the row's code.
console.log('\n-- 5. the soccer tab --');
const SB = JSON.parse(read('tests/fixtures/soccerboard-20261212.json')), SPR = JSON.parse(read('tests/fixtures/soccerprops-20261212.json'));
let S;
try {
  S = new Function('state', 'esc', 'rfAm', 'nhlNick', 'nbaNick', 'r1', 'pickIsTeam', 'clubLogoPath', 'clubMarkHtml',
    ['socNorm', 'socMatchOf', 'CLUB_DROP', 'shortClub', 'oppRowHtml', 'legGameMl', 'legMlHtml'].map((n) => liftFrom(src, n, '  ')).join('\n') + '\nreturn { legGameMl, legMlHtml, oppRowHtml };')(
    { soccer: SB, socProps: SPR }, esc, rfAm, nhlNick, nhlNick, (v) => Math.round(v * 10) / 10, (x) => (x.spec || {}).market === 'ml',
    (sp, c) => (/^\d+$/.test(String(c)) ? `soccer/500/${c}.png` : null), (sp, c, size, label) => `<img data-c="${c}" data-l="${label}">`);
} catch (e) { ok(false, `the soccer helpers lift out of app.js (${e.message})`); }
if (S) {
  const rso = SPR.matches.find((m) => m.home === 'RSO' && m.away === 'GET');
  const chip = text(S.legMlHtml({ spec: { sport: 'soccer', gamePk: rso.id } }));
  ok(/^ML (RSO|GET) [−+]\d+ · \d+%$/.test(chip), `a props fixture (ESPN's id) finds its board fixture in later: "${chip}"`);
  const fav = S.legGameMl({ spec: { sport: 'soccer', gamePk: rso.id } });
  const g = SB.later.find((y) => y.home === 'Real Sociedad' && /Getafe/.test(y.away));
  const best = g.oneXtwo.filter((o) => o.selection !== 'Draw').sort((a, b) => b.fair - a.fair)[0];
  ok(fav && fav.p === best.fair && fav.odds === best.price && fav.code === (best.selection === g.home ? 'RSO' : 'GET'), 'the likelier winner of the two, its fair and price; the draw is never named');
  const row = S.oppRowHtml([{ o: 'MIL', c: '103' }, 'INT', null], 'soccer', 'sq');
  ok(/data-c="103" data-l="MIL"/.test(row) && /<span class="opp-c">INT<\/span>/.test(row), "a soccer club's crest by its ESPN id, its code where it has none");
}
ok(/const sq = l10 \? `<span class="rf-l10">L10[^]*rfL10Opps\(l10, \{ sport: 'soccer' \}\)/.test(liftFrom(src, 'socSearchRowHtml', '  '))
  && /\$\{sq\}\$\{ml\}<\/div>/.test(liftFrom(src, 'socSearchRowHtml', '  ')), 'soccer search rows: his last ten over the clubs, then the moneyline, closed or open');
ok(/rowOpps \? '<span class="rf-sqw">' : ''/.test(src) && /\+ sq \+ legMlHtml\(\{ spec: \{ sport, gamePk: g\.id \} \}\);/.test(src), 'the NBA, NHL and NFL search rows the same, the clubs under the squares (not beside them)');

// The UFC tab (2026-12-12, later: "show the moneyline and teams played on the UFC tab too"), on the live
// /api/ufc-board of that day (UFC 335): each fighter's last five under his name, over the faces of the
// fighters he met; the fight-time reads name the fight's moneyline favourite.
console.log('\n-- 6. the UFC tab --');
const UB = JSON.parse(read('tests/fixtures/ufcboard-20261212.json'));
let U;
try {
  U = new Function('esc', 'avatarHtml', ['UFC_HOW_SHORT', 'ufcDay', 'ufL5Html'].map((n) => liftFrom(src, n, '  ')).join('\n') + '\nreturn { ufL5Html };')(
    esc, (o) => `<img data-id="${o.playerId}" data-n="${o.name}" data-s="${o.size}">`);
} catch (e) { ok(false, `ufL5Html lifts out of app.js (${e.message})`); }
if (U) {
  const ob = UB.bouts.find((b) => b.mainEvent), oli = ob.fighters.find((f) => /Oliveira/.test(f.name));
  const h = U.ufL5Html(ob.last[oli.id]);
  console.log(`        ${text(h)} · ${(h.match(/data-n="[^"]+"/g) || []).join(' ')}`);
  ok(text(h) === 'L W L W W', 'Oliveira: oldest to latest, L W L W W');
  ok(/data-id="4419372" data-n="Arman Tsarukyan" data-s="20"[^]*data-id="2614933" data-n="Max Holloway"/.test(h), 'each over the face of the fighter he met, Tsarukyan first, Holloway last');
  ok(/aria-label="Last 5, oldest first: L v Arman Tsarukyan, W v Michael Chandler/.test(h), 'read aloud the same');
  ok(U.ufL5Html([]) === '' && U.ufL5Html(undefined) === '', 'no row for a fighter with no UFC fight in the history');
}
ok(/\+ \(b\.last && !b\.result \? ufL5Html\(b\.last\[f\.id\]\) : ''\)/.test(liftFrom(src, 'ufCardHtml', '  ')), 'every fight card, under each fighter\'s moneyline, until the result is in');
ok(/const fv = ufFavOf\(b\), ml = fv \? `ML \$\{ufLast\(fv\.f\)\}/.test(liftFrom(src, 'ufStrongHtml', '  ')), 'the strongest fight-time reads name the fight\'s moneyline favourite');

// The NFL tab (2026-12-12, later: "show the moneyline and teams played on the NFL tab too"): its search rows
// key a game by the odds feed's id, which the board shares; the lookup took only Picks' "AWAY @ HOME|day".
console.log('\n-- 7. the NFL tab --');
const NB = JSON.parse(read('tests/fixtures/nflboard-20261212.json')), NPG = JSON.parse(read('tests/fixtures/nflpropgames-20261212.json')).games;
let N;
try {
  N = new Function('state', 'esc', 'rfAm', 'nhlNick', 'nbaNick', 'r1', 'pickIsTeam', 'socMatchOf', 'shortClub',
    ['legGameMl', 'legMlHtml'].map((n) => liftFrom(src, n, '  ')).join('\n') + '\nreturn { legGameMl, legMlHtml };')(
    { nfl: NB }, esc, rfAm, nhlNick, nhlNick, (v) => Math.round(v * 10) / 10, (x) => (x.spec || {}).market === 'ml', () => null, (n) => n);
} catch (e) { ok(false, `the NFL helpers lift out of app.js (${e.message})`); }
if (N) {
  const all = NB.games.concat(NB.later || []), shared = NPG.filter((g) => all.some((y) => y.id === g.id));
  const kc = NPG.find((g) => g.awayAb === 'KC' && g.homeAb === 'CIN'), b = all.find((y) => y.id === kc.id);
  const chip = text(N.legMlHtml({ spec: { sport: 'nfl', gamePk: kc.id } }));
  console.log(`        ${shared.length} of ${NPG.length} props games share the board's id · KC @ CIN: "${chip}"`);
  const h = b.home_fair >= b.away_fair, want = `ML ${h ? b.home : b.away} ${rfAm(h ? b.home_price : b.away_price)} · ${Math.round(h ? b.home_fair : b.away_fair)}%`;
  ok(chip === want, `a search row (the board's id) gets its game's favourite: "${want}"`);
  const g0 = NB.games[0], pk = `${g0.away} @ ${g0.home}|2026-12-13`;
  ok(!!N.legGameMl({ spec: { sport: 'nfl', gamePk: pk } }), `a Picks leg's "${pk}" still finds it`);
  ok(N.legGameMl({ spec: { sport: 'nfl', gamePk: 'nope' } }) === null, 'a game not on the board: no chip');
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
