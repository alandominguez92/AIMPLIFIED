// Top legs show the minutes and opponent line where it can be seen without opening a leg (2026-12-28, the
// owner, after 35581fa put it only inside an opened leg on /new: "on the top leg it still doesn't show
// those stats. Lets push and add it"). What has to hold:
//   - /new: a closed prop row in the Simple list (the phone's default) carries the line, as the Detailed
//     list, the tiles and the best card already did under their last ten
//   - the main page: the Top legs cards on the NBA, NHL and NFL tabs say it under their chips, in the Hot
//     cards' words: "Ice time 17.4 → 17 (down 0.4) · Predators allow the 15th most assists"; the NFL's
//     opponent only (no minutes in its box scores); a moneyline card says nothing
//
// Real data: the Dec 28 /api/picks response (picks-ptd-20261228.json) and that day's /api/nhl-props and
// /api/nfl-props, cut to `allow` and the players on Picks (props-allow-20261228.json).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
let fail = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FAIL'}  ${m}`); if (!c) fail++; };
// From `start` to the brace that closes its first `{`, and the statement's `;` if one follows.
const liftAt = (code, start) => {
  const at = code.indexOf(start);
  if (at < 0) throw new Error(`no ${start}`);
  let d = 0, open = false;
  for (let i = code.indexOf('{', at); i < code.length; i++) {
    const c = code[i];
    if ('{(['.includes(c)) { d++; open = true; }
    else if ('})]'.includes(c)) { d--; if (open && d === 0) { const end = code[i + 1] === ';' ? i + 2 : i + 1; return code.slice(at, end); } }
  }
  throw new Error(`could not close ${start}`);
};

console.log('-- /new: the closed Simple row --');
const html = fs.readFileSync(path.join(ROOT, 'new.html'), 'utf8').replace(/\r\n/g, '\n');
let listQ = '';
try { listQ = liftAt(html, 'function listQ('); } catch (e) { ok(false, `listQ is in new.html (${e.message})`); }
ok(/propFoot\(l\.x\)/.test(listQ), 'a closed Simple row asks for the minutes and opponent line');
ok(/l\.prop&&propFoot\(l\.x\)/.test(listQ), 'only a prop row does (a moneyline row has no such line)');
const lqm = listQ.slice(listQ.indexOf('class="lqm"'));
ok(lqm.indexOf('propFoot(') > 0 && lqm.indexOf('propFoot(') < lqm.indexOf('${whyIn('), 'it sits in the row itself, before the opened part');

// /new's sport tabs (2026-12-28, the owner over the NHL and NBA tabs' Top legs cards: "i want those stats
// to also show on the tabs ... For the NHL where the shots on goal are part of the time isnt fully showing").
console.log('-- /new: the sport tabs\' Top legs cards --');
let tl = '', pc = '';
try { tl = liftAt(html, 'function topLegs('); pc = liftAt(html, 'function propCard('); } catch (e) { ok(false, `topLegs and propCard are in new.html (${e.message})`); }
ok(/mt:p\.mw!=null&&p\.min!=null&&\(k==="nba"\|\|k==="nhl"\)\?\[p\.mw,p\.min\]:null/.test(tl), 'a card carries his minutes (NBA) or ice time (NHL), usual against the last five');
ok(/al:pr\.allow&&pr\.allow\[m\]\?\{pos:pr\.allow\[m\]\.t\[home\?g\.awayAb:g\.homeAb\]/.test(tl) && /oppName:/.test(tl), "and tonight's opponent's rank in the stat");
ok(/propFoot\(x\)\?`<p class="hcf pft prft">/.test(pc), 'the card prints the line under its hit counts');
ok(/x\.min&&!x\.mt&&/.test(pc), 'the plain "11.3 min" goes where the line says it');
ok(/\.prh \.lt small\{white-space:normal;overflow:visible;text-overflow:clip/.test(html), 'the line under the name wraps, so "1.5 Shots on goal · v LAK · 6:40 PM" shows whole');

console.log('-- the main page: Top legs cards --');
const app = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
let F = null;
try {
  const parts = ['const NBA_CODE_NICK = {', 'const NHL_CODE_NICK = {', 'const NFL_CODE_NICK = {', 'const NBA_HOT_MK = {', 'const NBA_HOT_ALLOW = {',
    'const nbaHotOrd = (n) => {', 'const HOT_LEAGUE = {', 'const NB_ALLOW_MK = {', 'function legMinutes(', 'function legOppCode(', 'function allowLately(', 'function footLine(', 'function nbCardFootText('].map((s) => liftAt(app, s));
  const propCodes = 'const propCodes = (sport) => (sport === \'nhl\' ? NHL_CODE_NICK : sport === \'nfl\' ? NFL_CODE_NICK : NBA_CODE_NICK);';
  F = new Function('state', 'pickIsTeam', 'SOC_HOT_REPLAYED', parts.join('\n') + '\n' + propCodes + '\nreturn { nbCardFootText, allowLately, footLine };');
} catch (e) { ok(false, `the card's line lifts out of app.js (${e.message})`); }
if (F) {
  const P = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'props-allow-20261228.json'), 'utf8'));
  const J = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'picks-ptd-20261228.json'), 'utf8'));
  const legs = (J.ppPool || []).concat(J.legs || []);
  const state = { props: { nhl: P.nhl, nfl: P.nfl }, picks: J };
  const team = (x) => /_ml$/.test(String(x.kind || '')) || /^(ml|moneyline|h2h)$/i.test(String((x.spec && x.spec.market) || ''));
  const { nbCardFootText, allowLately, footLine } = F(state, team, new Set());
  const leg = (who) => legs.find((l) => l.spec && l.spec.player === who && !team(l));
  const tk = leg('Matthew Tkachuk'), jj = leg('J.J. McCarthy'), ku = leg('Nikita Kucherov');
  const t1 = tk ? nbCardFootText(tk, 'nhl') : '';
  console.log(`     Tkachuk: ${t1}`);
  ok(t1 === 'Ice time 17.4 → 17 (down 0.4) · Predators allow the 15th most assists', "Tkachuk's card: ice time, then the Predators' rank in assists");
  const t2 = jj ? nbCardFootText(jj, 'nfl') : '';
  console.log(`     McCarthy: ${t2}`);
  ok(t2 === 'Lions allow the 2nd most passing TDs', "McCarthy's card: the Lions' rank in passing TDs, no minutes");
  const t3 = ku ? nbCardFootText(ku, 'nhl') : '';
  console.log(`     Kucherov: ${t3}`);
  ok(/^Ice time 20\.7 → 22\.7 \(up 2\) · Hurricanes allow the /.test(t3), "Kucherov's card: ice time up, the Hurricanes' rank");
  const ml = legs.find((l) => team(l));
  ok(ml && nbCardFootText(ml, 'nhl') === '' && nbCardFootText(ml, 'nfl') === '', 'a moneyline card has no line');
  const none = nbCardFootText({ spec: { sport: 'nhl', player: 'Nobody', market: 'ast', team: 'FLA', playerId: '1' }, sub: 'Predators @ Panthers' }, 'nhl');
  ok(none === 'Predators allow the 15th most assists', 'a player the read has no minutes for still gets the opponent');

  // "(5th fewest lately)" beside the season's rank (2026-12-29, the owner's pick of the two). The fixture's ranks
  // were the 45-day ones the read served on Dec 28, so they stand in as the recent table here.
  console.log('-- the recent rank beside the season\'s --');
  ok(!/lately/.test(t1), 'no "lately" while the read has no recent table');
  state.props.nhl = { ...P.nhl, allowRecent: P.nhl.allow };
  state.props.nfl = { ...P.nfl, allowRecent: P.nfl.allow };
  const r1 = nbCardFootText(tk, 'nhl'), r2 = nbCardFootText(jj, 'nfl');
  console.log(`     Tkachuk: ${r1}\n     McCarthy: ${r2}`);
  ok(r1 === 'Ice time 17.4 → 17 (down 0.4) · Predators allow the 15th most assists (15th most lately)', 'a Top leg: the season\'s rank, then the recent one');
  ok(r2 === 'Lions allow the 2nd most passing TDs (2nd most lately)', 'the NFL\'s too');
  ok(allowLately('nhl', 'ast', null, 'Nashville Predators') === ' (15th most lately)', 'a Hot card finds the club by its full name');
  ok(allowLately('nhl', 'ast', null, 'Carolina Hurricanes') === ' (fewest lately)', 'the last place reads "fewest", no ordinal');
  // Search props rows (2026-12-29, the owner: "For the search bar when looking up a player, let's also add that").
  ok(footLine('nhl', 'ast', { min: 17, mw: 17.4 }, 'NSH') === r1.replace(/^.*?(Ice)/, '$1'), 'a Search props row says it as the Top legs card does');
  ok(footLine('nfl', 'pass_td', null, 'DET') === 'Lions allow the 2nd most passing TDs (2nd most lately)', 'an NFL row: the opponent only');
  ok(allowLately('nhl', 'fga', 'NSH', null) === '' && allowLately('nba', 'pts', 'LAL', null) === '', 'nothing for a stat or a sport the read has no recent rank for');
}
const prow = liftAt(app, 'function nbPropRowHtml(');
ok(/footLine\(sport, s, sport !== 'nfl' && !p\.goalie && typeof p\.min === 'number' && typeof p\.mw === 'number' \? \{ min: p\.min, mw: p\.mw \} : null, tonight\)/.test(prow), "the main page's Search props rows (NBA, NHL, NFL tabs) print the line, a goalie's minutes left out");
const sprow = liftAt(html, 'function spRow('), spfoot = liftAt(html, 'function spFoot(');
ok(/\$\{spFoot\(r\)\}/.test(sprow) && /propFoot\(x\)/.test(spfoot) && /al:pr\.allow&&pr\.allow\[r\.m\]/.test(spfoot) && /oppName:/.test(spfoot), "/new's Search props rows print it too, the recent rank with it");
ok((app.match(/allowLately\(/g) || []).length >= 4, 'the Top legs line, the tabs\' Hot cards and Picks\' Hot and cold cards all add it');
ok(/if\(pr&&pr\.allowRecent&&HOTX\.lists\)HOTX\.lists=null;/.test(html), '/new: the Hot cards, built once, are built again when a props read with the recent ranks arrives');
ok(/hcLately\(k,m\.market,code,name\)/.test(html) && /hcAllow\(k,m,opp,mk,null,p\.oppName\)/.test(html) && /mk,x\.opp,x\.oppName\)/.test(html), '/new: the Hot cards and the prop legs add it too');
const wsrc = fs.readFileSync(path.join(ROOT, 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
ok((wsrc.match(/allowRecent: /g) || []).length === 3 && /out\.allowRecent = form\.data\.allowRecent/.test(wsrc), 'the worker saves the 45-day ranks beside the season\'s, all three sports, and the board passes them on');
ok(/\+ \(ft \? `<p class="nb-cmo">\$\{esc\(ft\)\}<\/p>` : ''\)/.test(app), 'the card prints it under its chips');

// The Picks tab's own legs (2026-12-28, the owner: "that only shows on the hot and cold but not on the top").
console.log('-- the main page: Picks tab legs --');
let row = '', best = '', foot = '', refresh = '';
try { row = liftAt(app, 'function rfRowHtml('); best = liftAt(app, 'function rfBestHtml('); foot = liftAt(app, 'function rfFootHtml('); refresh = liftAt(app, 'async function refreshPicks('); }
catch (e) { ok(false, `the Picks cards lift out of app.js (${e.message})`); }
ok(/\+ rfFootHtml\(x\)/.test(row), "every row of Today's legs prints the line");
ok(/\+ rfFootHtml\(x\)/.test(best), "Today's best leg prints the line");
ok(/nbCardFootText\(x, sp\)/.test(foot) && /sp !== 'nba' && sp !== 'nhl' && sp !== 'nfl'/.test(foot), "it is the Top legs cards' own words, NBA, NHL and NFL only");
ok(/for \(const s of \['nhl', 'nfl'\]\)/.test(refresh) && /fetchJson\(`\/api\/\$\{s\}-props`\)/.test(refresh), 'Picks reads the NHL and NFL props feeds it needs (it read only the NBA\'s)');
ok(/Date\.now\(\) - at <= 300e3/.test(refresh), 'at most every five minutes');
const css = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
ok(/\.nb-cmo \{[^}]*overflow-wrap:anywhere/.test(css), 'the line wraps on a narrow phone');
// Dec 30 page check: "Tomorrow 12:10 PM" was cut 6px on a Picks Hot card at 320 (Zuby Ejiofor, a wide corner).
ok(/\.rf-hh > div:first-child \.rf-hw \{[^}]*white-space:normal/.test(css) && (fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8').match(/rf-hw">\$\{esc\(rfHotWhen\(p\.commence\)\)\.replace\(\/ \(AM\|PM\)\$\/, '&nbsp;\$1'\)\}/g) || []).length === 2,
  'the Hot and cold cards\' start time wraps after the day, the time itself kept whole');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
