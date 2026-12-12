// The LoL board (2026-12-12, the owner's approved "LoL board": design/lol/):
//   - "Off-season" beside the title between seasons; the leagues as chips
//   - the amber card between seasons: "No matches scheduled", when the next league starts (from the
//     worker's schedule read, or "when the first match is scheduled"), the maps read and the teams
//   - how the model did: three tiles (★ 75%+ with both teams 8+ maps, 65–75%, under 65%) and the 2026
//     replay, 131 of 160
//   - the series and props behind a four-way switch, "Nothing to show until Jan 15" between seasons
//
// Read on the live /api/lol-board of Dec 12, 2026 at 21:11 UTC (1:11 PM PT): no matches, LEC 2027
// Winter from Jan 15.
//
//   node tests/lolboard.mjs
import fs from 'node:fs';
import path from 'node:path';

process.env.TZ = 'America/Los_Angeles';
const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const D = JSON.parse(read('tests/fixtures/lolboard-20261212.json'));
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(name) {
  let at = src.indexOf(`  function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`  const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  if (isConst) return src.slice(at, src.indexOf(';\n', at) + 1);
  let depth = 0;
  for (let i = at; i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(at, i + 1);
  }
  return null;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const rfHead = (id, title, sec, help) => `<h2>${title}</h2><span>${help}</span>`;

let A;
try {
  A = new Function('esc', 'rfHead', ['shortDay', 'LOL_LEAGUE_WORDS', 'loBetween', 'loLeagueChips', 'loNextHtml', 'loRecHtml'].map(lift).join('\n')
    + '\nreturn { loBetween, loLeagueChips, loNextHtml, loRecHtml };')(esc, rfHead);
} catch (e) { console.log(`  FAIL  the LoL board lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

console.log('\n-- 1. between seasons --');
ok(D.matches.length === 0 && A.loBetween(D) && !A.loBetween({ ...D, error: 'unreachable' }), 'no matches is between seasons; an unreachable board is not');
const chips = text(A.loLeagueChips([], 'all'));
ok(chips === 'LCK LPL LEC LCS' && !/data-action/.test(A.loLeagueChips([], 'all')), `the four leagues as chips, nothing to filter yet ("${chips}")`);
ok(/data-action="lol-league"/.test(A.loLeagueChips(['LCK', 'LEC'], 'all')), 'in season they filter, as before');
const card = text(A.loNextHtml(D));
console.log(`        ${card}`);
ok(card === 'No matches scheduled Next: LEC 2027 Winter · from Jan 15 LCK, LPL, LEC and LCS are all between seasons. Series chances and props come back with the first matches. 2026 maps read 1,832 Teams 46',
  'the amber card: when LEC starts, the maps read, the teams');
ok(/Next: when the first match is scheduled/.test(text(A.loNextHtml({ ...D, next: null }))), 'no date from the worker: "when the first match is scheduled"');
ok(A.loNextHtml({ ...D, matches: [{ id: 'x' }] }) === '', 'in season the card goes');

console.log('\n-- 2. how the model did --');
const rec = text(A.loRecHtml(D));
console.log(`        ${rec}`);
ok(/^How the model did Each series’ favorite at the chance shown when it started ★ 75%\+, both teams 8\+ maps — none graded yet · goes on Picks 65–75% — none graded yet · noisy in replay Under 65% — none graded yet 2026 replay: ★ 75%\+ favorites won 131 of 160 82% won vs about 83% shown/.test(rec), 'three tiles and the replay');
const graded = text(A.loRecHtml({ ...D, record: { picks: { n: 9, hit: 7, stated: 81.2 }, byBand: { '50-55': { n: 2, hit: 1, stated: 52 }, '55-65': { n: 2, hit: 1, stated: 60 }, '65-75': { n: 3, hit: 2, stated: 70 } } } }));
ok(/maps 7 of 9 shown 81\.2% · goes on Picks 65–75% 2 of 3 shown 70% · noisy in replay Under 65% 2 of 4 shown 56%/.test(graded), `once graded, hit of n at the chance shown ("${graded.slice(0, 160)}…")`);

console.log('\n-- 3. the tab --');
const r = lift('renderLol');
ok(/between \? 'Off-season' :/.test(r), '"Off-season" beside the title between seasons');
ok(/Nothing to show until \$\{nDay\}/.test(r) && /When \$\{n\.league \|\| 'the first league'\} starts/.test(r), 'the series panel waits for the first matches');
ok(/rfHead\('lolSerH', 'Series and props', 'props', between \? 'Back with the first matches'/.test(r) && /data-action="lol-stat"/.test(r), 'the series and props behind the four-way switch');
ok(/\.lo-mk \.rf-seg \{ grid-template-columns:repeat\(4, minmax\(0, 1fr\)\); \}/.test(css), 'Series · Kills · Assists · Deaths side by side');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
