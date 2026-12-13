// A moneyline leg's last five on Picks (2026-12-12). The owner: "show the moneyline and teams played on
// the Picks tab too". The moneyline rows showed the price and what it needs, nothing of who the side
// had played. What has to hold:
//   - an NBA, NHL, NFL or soccer leg: the picked club's last five from the team-form read, oldest to
//     latest, each result over the club it played, its W-L beside "L5"
//   - a UFC leg: the fighter's last fights (on the leg, ufcLast), "L3" when the history has three
//   - nothing when the read has no club or the leg no history
//   - rfRowHtml puts it on every moneyline row's second line
//
// Real data: /api/picks and /api/team-form?sport=nhl as the page read them on Dec 12 at 1:11 PM.
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const app = read('app.js');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(nm) {
  let at = app.indexOf(`  function ${nm}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`  const ${nm} =`);
  if (at < 0) throw new Error(`app.js has no ${nm}`);
  let depth = 0, seen = false;
  for (let i = at; i < app.length; i++) {
    const c = app[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return app.slice(at, i + 1);
      if (isConst && (app[i + 1] === ';' || app[i + 1] === '\n')) return app.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${nm}`);
}
const LEGS = JSON.parse(read('tests/fixtures/picksml-20261212.json')).legs;
const TF = JSON.parse(read('tests/fixtures/teamform-nhl-20261212.json'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const state = { teamForm: { nhl: TF } };
let F;
try {
  F = new Function('state', 'esc', 'avatarHtml', 'clubLogoPath', 'clubMarkHtml', 'socClub', 'NBA_CODE_NICK', 'NFL_CODE_NICK',
    ['ptDayOf', 'NHL_CODE_NICK', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'pickGameLabel', 'UFC_HOW_SHORT', 'ufcDay', 'ufL5Html', 'rfMlFormHtml'].map(lift).join('\n')
    + '\nreturn { rfMlFormHtml };')(state, esc, (o) => `<img data-f="${o.name}">`, (sp, c) => `${sp}/${c}.png`, (sp, c, size, label) => `<img data-c="${c}" data-l="${label}">`, () => null, {}, {});
} catch (e) { console.log(`  FAIL  the row lifts out of app.js (${e.message})`); process.exit(1); }

console.log('-- an NHL leg: the team-form read --');
const car = LEGS.find((l) => l.spec && l.spec.sport === 'nhl' && l.spec.market === 'ml');
const h = F.rfMlFormHtml(car), t = text(h);
const club = TF.teams.CAR, before = club.games.filter((g) => Date.parse(g[0]) < Date.parse(car.commence) - 3600e3 && typeof g[3] === 'number');
const want = before.slice(-5).map((g) => [g[3] > g[4] ? 'W' : g[5] ? 'OT' : 'L', g[1]]);
console.log(`  ${car.title}: ${t} · ${(h.match(/data-c="[^"]+"/g) || []).join(' ')}`);
const wins = want.filter((x) => x[0] === 'W').length;
ok(t === `L5 ${wins}-${5 - wins} ${want.map((x) => x[0]).join(' ')}`, `its last five oldest to latest, "L5 ${wins}-${5 - wins}"`);
ok(want.every((x, i) => (h.match(/data-c="([^"]+)"/g) || [])[i] === `data-c="${x[1]}"`), `each over the club it played (${want.map((x) => x[1]).join(', ')})`);

console.log('\n-- UFC legs: the fighter\'s last fights --');
const pas = LEGS.find((l) => l.spec && l.spec.sport === 'ufc' && /Pasley/.test(l.spec.player));
const more = LEGS.find((l) => l.spec && l.spec.sport === 'ufc' && /Moreno/.test(l.spec.player));
const tp = text(F.rfMlFormHtml(pas)), tm = text(F.rfMlFormHtml(more));
console.log(`  ${pas.spec.player}: ${tp} · ${more.spec.player}: ${tm}`);
const n = pas.ufcLast.me.fights.length, fm = more.ufcLast.me.fights.slice(0, 5);
ok(tp.startsWith(`L${Math.min(5, n)} `), `as many as the history has: "L${Math.min(5, n)}"`);
ok(tm === `L5 ${fm.filter((f) => f[3] === 'W').length}-${fm.filter((f) => f[3] !== 'W').length} ${fm.slice().reverse().map((f) => f[3]).join(' ')}`, 'Moreno: his last five, oldest to latest');

console.log('\n-- none --');
ok(F.rfMlFormHtml({ ...car, spec: { ...car.spec, player: 'Nobody FC' } }) === '' && F.rfMlFormHtml({ ...pas, ufcLast: null }) === '', 'no club in the read, no history on the leg: nothing');
ok(/const line2 = team \? \(rfNeeds\(x\) \? `<span>\$\{esc\(rfNeeds\(x\)\)\}<\/span>` : ''\) \+ rfMlFormHtml\(x\)/.test(lift('rfRowHtml')), 'every moneyline row, on its second line');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
