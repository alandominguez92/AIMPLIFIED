// The Soccer board (2026-12-12, the owner's approved "Soccer board": design/soccer/): the NBA and NHL
// boards' parts with soccer's data.
//   - the fixtures strip: today's and the next day's fixtures at once (they waited behind "Show them
//     now" until today's last kicked off), earliest first, in the clubs' codes
//   - the clubs: one name across the odds feed, the props read and the team-form read ("Brighton
//     and Hove Albion", "St. Louis City SC" / "St. Louis CITY SC")
//   - the amber "Next" card and the waiting cards on a night with nothing to pick, their times from
//     the fixtures (lineups about an hour before kickoff)
//   - the 3-way table: home, draw and away, the favourite in bold, "Closest to value" (was "1X2 lead")
//   - Moneylines with no favourite at 65%+: the closest tonight and the next day's biggest, priced
//   - the copy fix: "All of today's matches with player props are under way"
//
// Read on the live answers of Dec 12, 2026 at 21:11 UTC (1:11 PM PT): /api/soccer-board,
// /api/soccer-props?expected=1 (12 rows a match kept), /api/track-record's soccerFav, the team-form
// read's codes and names, and Picks' soccer legs.
//
//   node tests/soccerboard.mjs
import fs from 'node:fs';
import path from 'node:path';

process.env.TZ = 'America/Los_Angeles';
const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const BOARD = JSON.parse(read('tests/fixtures/soccerboard-20261212.json'));
const PROPS = JSON.parse(read('tests/fixtures/soccerprops-20261212.json'));
const FAV = JSON.parse(read('tests/fixtures/soccerfav-20261212.json')).soccerFav;
const CLUBS = JSON.parse(read('tests/fixtures/soccerclubs-20261212.json'));
const LEGS = JSON.parse(read('tests/fixtures/soccerlegs-20261212.json'));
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
const state = { soccer: BOARD, socProps: PROPS, teamForm: { soccer: CLUBS }, trackRecord: { soccerFav: FAV } };
try {
  // scClock is a bare string (no brackets for the lifter to close on): its own line here.
  const F = new Function('state', 'esc', 'avatarHtml', 'rfHead', 'nbMlHtml', 'scClock',
    ['ptDayOf', 'CLUB_DROP', 'shortClub', 'AM', 'propKick', 'soccerKick', 'SC_NUM', 'scNum', 'scPlural', 'scWaitHtml', 'socNorm', 'SOC_ALIAS', 'socClub', 'socAb', 'scDay', 'scDayShort', 'scTitle',
      'socFixtures', 'socMatchOf', 'scLineupAt', 'socRecordHtml', 'socNextHtml', 'socLegGame', 'socMlHtml', 'propDayName', 'propDayTitle', 'propDayWait'].map(lift).join('\n')
    + '\nreturn { socNorm, socClub, socAb, socFixtures, socMatchOf, socRecordHtml, socNextHtml, socMlHtml, propDayWait };');
  A = F(state, esc, () => '', (id, t, s, h) => `<h2>${t}</h2><span>${h}</span>`, (mls) => `ROWS ${mls.length}`, '<svg></svg>');
} catch (e) { console.log(`  FAIL  the Soccer board lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

console.log('\n-- 1. the fixtures strip --');
const fx = A.socFixtures(NOW);
console.log(`        ${fx.days.join(', ')}: ${fx.list.map((g) => `${g.awayAb} @ ${g.homeAb}`).join(' · ')}`);
ok(fx.days.length === 2 && fx.count(fx.days[0]) === 2 && fx.count(fx.days[1]) === 17, 'today\'s two still to kick off and Sunday\'s 17, at once');
ok(BOARD.games.length === 4 && (BOARD.later || []).length === 17, 'the board sends Sunday\'s as `later`: the old table held them back');
ok(fx.list.every((g, i) => i === 0 || Date.parse(fx.list[i - 1].commence) <= Date.parse(g.commence)) && fx.list.every((g) => Date.parse(g.commence) > NOW), 'earliest first, none under way');
ok(fx.list[0].awayAb === 'CLT' && fx.list[0].homeAb === 'NE' && fx.list[1].awayAb === 'STL' && fx.list[1].homeAb === 'VAN', 'in the clubs\' codes: CLT @ NE, STL @ VAN');

console.log('\n-- 2. one club across the feeds --');
ok(A.socNorm('Brighton and Hove Albion') === A.socNorm('Brighton & Hove Albion') && A.socNorm('Atlético Madrid') === 'atletico madrid', '"and Hove", "&", accents and "FC" don\'t split a club');
ok(fx.list.filter((g) => A.socMatchOf(g)).length >= 15, 'the props read finds its match for nearly every fixture');
const stl = fx.list.find((g) => g.homeAb === 'VAN');
ok(stl && A.socMatchOf(stl) && A.socMatchOf(stl).away === 'STL', 'St. Louis City SC (the odds feed) is St. Louis CITY SC (the props read)');
ok(A.socClub('Inter Milan') && A.socClub('Inter Milan').ab === 'INT' && (!A.socClub('AC Milan') || A.socClub('AC Milan').ab !== 'INT'), 'Inter Milan is INT, and AC Milan is not');

console.log('\n-- 3. the record and the Next card --');
const rec = text(A.socRecordHtml());
ok(new RegExp(`^Favorites so far ${FAV.record.replace('-', '–')} · −${Math.abs(FAV.units)}u since Sep 26$`).test(rec) && FAV.units < 0, `"${rec}"`);
ok(/class="sc-u"/.test(A.socRecordHtml()) && !/sc-u up/.test(A.socRecordHtml()), 'units down: gray, not red');
const nx = text(A.socNextHtml(fx, NOW));
ok(/^Nothing to pick yet Next: Charlotte FC @ New England Revolution · Sat 3:30 PM Lineups post about 2:30 PM\. Props Unders at 70%\+ and favorites at 65%\+ show up then\. TODAY 2 matches SUNDAY 17 matches$/.test(nx), `"${nx}"`);

console.log('\n-- 4. moneylines --');
const none = text(A.socMlHtml(fx, 'all', [], NOW));
ok(/No favorite at 65%\+ within a day The closest tonight is Vancouver Whitecaps FC at −185 \(about 61%\)\. Sunday’s biggest favorite is Real Madrid at −800\./.test(none), `none at 65%+: "${none}"`);
const inter = LEGS.filter((x) => x.kind === 'soccer_fav');
ok(inter.length === 1 && inter[0].title === 'Inter Milan ML' && A.socMlHtml(fx, 'all', inter, NOW) === 'ROWS 1', 'with Picks\' favourite (Inter Milan, 77%): its row');

console.log('\n-- 5. the tab --');
const rg = lift('renderSoccerGrid');
ok(/socRecordHtml\(\)\}\$\{nbControlsHtml\(true\)\}\$\{quiet \? socNextHtml\(fx, now\) : ''\}\$\{socStripHtml\(fx, game, now\)\}\$\{nbJumpHtml\(SOC_JUMPS\)\}/.test(rg), 'the record, the controls with no Last games, the Next card on a quiet night, the strip, the jump menu');
ok(/socLegsHtml\(fx, game, legs, ctx, now\) \+ socPriceHtml\(fx, game, now\) \+ nbHotHtml\(game, fx\.list\) \+ socSearchHtml\(fx, game, now\) \+ socMlHtml\(fx, game, mls, now\)/.test(rg), 'then Top legs, Prices, Hot players, Search props, Moneylines: this tab\'s order');
ok(/const SOC_JUMPS = \[\['\.nb-legs', 'Top legs', 'legs'\], \['\.nb-price', 'Prices', 'price'\], \['\.nb-hot', 'Hot players', 'hot'\]/.test(src), 'the jump menu in the same order');
ok(/lgBox\.innerHTML = ''; lgBox\.hidden = true;/.test(rg), 'the strip filters the page: no league buttons over it');
const pr = lift('socPriceHtml');
ok(["'Fixture', 'Home', 'Draw', 'Away', 'Closest to value', 'Fair', 'Value'"].every((h) => pr.includes(h)) && !/1X2 lead/.test(pr), 'the 3-way table: "Closest to value", not "1X2 lead"');
ok(/fav === w \? ' fav' : ''/.test(pr) && /\.sc-c\.fav, \.sc-ct\.fav p \{ font-weight:800;/.test(css), 'the favourite\'s price in bold');
ok(/const SOC_SEARCH_STATS = \['shots', 'sot', 'goal_ast', 'fouls', 'saves'\];/.test(src), 'search in shots, shots on target, goals + assists, fouls and goalie saves (fouls drawn and conceded out, Jan 2 2027)');
ok(/Props open when lineups post/.test(lift('socSearchHtml')) && /No soccer leg on the board yet/.test(lift('socLegsHtml')), 'the waiting cards in the board\'s words');
ok(/No side vs PrizePicks\\' line \(no soccer line history yet\)/.test(src) && /Next start above his average/.test(src), 'Hot players: the next start\'s chance, no side vs PrizePicks');
const pd = { day: '2026-12-12', overBy: Date.parse('2026-12-13T04:00:00Z'), toStart: 0 };
ok(A.propDayWait(pd, NOW, 'match') === 'All of today’s matches with player props are under way.' && A.propDayWait(pd, NOW, 'game') === 'All of today’s games are under way.', 'the copy fix: "matches with player props"; other sports unchanged');
ok(!/--positive|--danger|#e5484d|#30a46c/i.test(css.slice(css.indexOf('/* The Soccer board (2026-12-12'))), 'the new styles: no red, no green');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
