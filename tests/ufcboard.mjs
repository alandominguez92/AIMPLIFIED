// The UFC board (2026-12-12, the owner's approved "UFC board": design/ufc/):
//   - four record tiles: Moneyline 65%+ (on Picks), fight time at DraftKings' line (off Picks until it
//     clears), the likeliest ending (information only), the PrizePicks lines saved
//   - the amber card until the moneylines open, 36 hours before the first fight, from the card itself
//   - the strongest fight-time reads past the 2-pick bar, either side, "not on Picks yet"
//   - a card a fight: how it ends as one stacked bar in grays (the old bar was red), its likeliest named
//   - no flag on repeated numbers (DraftKings prices fights alike; the KO share is per weight class)
//
// Read on the live /api/ufc-board of Dec 12, 2026 at 21:11 UTC (1:11 PM PT), fight day for UFC 335
// (the props and the fight history dropped). The fight-week state is the same card with its
// moneylines taken out, on the Thursday before.
//
//   node tests/ufcboard.mjs
import fs from 'node:fs';
import path from 'node:path';

process.env.TZ = 'America/Los_Angeles';
const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const D = JSON.parse(read('tests/fixtures/ufcboard-20261212.json'));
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
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

let A;
const state = {};
try {
  // 2026-12-12: the strongest reads name the fight's moneyline favourite (ufFavOf, rfAm; tests/legmlopps.mjs).
  const F = new Function('state', 'esc', 'avatarHtml', 'ufcTimeHtml', 'ufcEndsHtml', 'UF_OPEN_H', 'rfAm',
    ['soccerKick', 'PP_BREAK_EVEN', 'scPlural', 'ufcClock', 'ufcLineOf', 'ufcOverAt', 'ufBar', 'ufLast', 'ufFavOf', 'ufFirstAt', 'ufPriced',
      'ufRecTiles', 'ufNextHtml', 'ufRead', 'ufStrongHtml', 'ufEndsHtml', 'ufTimeHtml'].map(lift).join('\n')
    + '\nreturn { ufRecTiles, ufNextHtml, ufRead, ufStrongHtml, ufEndsHtml, ufTimeHtml };');
  A = F(state, esc, () => '', () => 'OLD TIME', () => 'OLD ENDS', Number(src.match(/const UF_OPEN_H = (\d+);/)[1]), (p) => (p > 0 ? `+${p}` : `−${-p}`));
} catch (e) { console.log(`  FAIL  the UFC board lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

console.log('\n-- 1. the record tiles --');
const tiles = text(A.ufRecTiles(D, 'time'));
ok(tiles === 'Moneyline 65%+ 4–3 on Picks Fight time at DK line 16 of 22 off Picks until it clears Likeliest ending 11 of 22 information only At your PP lines — none graded yet', `"${tiles}"`);
ok(/At your PP lines — none graded yet/.test(text(A.ufRecTiles(D, 'sig'))), 'strikes and takedowns keep their own tiles');

console.log('\n-- 2. the amber card --');
const week = { ...D, bouts: D.bouts.map(({ ml, ...b }) => b) };
const thu = Date.parse('2026-12-10T20:00:00Z');
const card = text(A.ufNextHtml(week, thu));
console.log(`        ${card}`);
ok(card === 'Moneylines open Fri 2:00 AM UFC 335: Oliveira vs. Lopes · Sat · 13 fights Moneylines are read from 36 hours before the first fight (Sat 2:00 PM). Favorites at 65%+ go on Picks then. Fight time and endings are here now.',
  'fight week: when they open, 36 hours before the first fight (Sat 2:00 PM)');
ok(A.ufNextHtml(D, Date.parse('2026-12-12T21:12:00Z')) === '', 'once the moneylines are read, the card goes (the favourites show on the fighters)');

console.log('\n-- 3. the strongest reads --');
const strong = text(A.ufStrongHtml(D));
console.log(`        ${strong}`);
ok(/^Strongest fight-time reads · not on Picks yet Moreno vs Johnson More than 12\.5 min · goes the distance 73\.4% · ML Moreno −250 · 70% 77\.4% Pinas vs Ewert Less than 7\.5 min · KO\/TKO 69\.9% · ML Pinas −900 · 89% 75\.2%/.test(strong), 'past the 2-pick bar, either side, best first, each with its fight\'s moneyline favourite');
state.ufcLines = Object.fromEntries(D.bouts.map((b) => [b.id, b.rounds * 5 - 0.5]));
ok(A.ufStrongHtml(D) === '' || !/Moreno/.test(A.ufStrongHtml(D)), 'at the line on show: a stepped line moves the read');
state.ufcLines = {};

console.log('\n-- 4. a fight --');
const main = D.bouts.find((b) => b.mainEvent);
const ends = text(A.ufEndsHtml(main));
ok(/^How it ends Likeliest: KO\/TKO 49\.3% KO\/TKO 49\.3% Sub 22\.2% Decision 28\.5%$/.test(ends), `"${ends}"`);
ok(/^Fight time · DK 2\.5 rounds \(12:30\) Over 50% · distance 28\.5%$/.test(text(A.ufTimeHtml(main))), 'fight time: DraftKings\' line, the Over and the distance');
ok(A.ufTimeHtml({ ...main, time: null }) === 'OLD TIME' && A.ufEndsHtml({ ...main, ends: { src: 'avg' } }) === 'OLD ENDS', 'no DraftKings number: the old rows\' "no line yet"');
const same = D.bouts.filter((b) => b.time && b.time.pOver === main.time.pOver);
ok(!/⚠/.test(src.slice(src.indexOf('function ufCardHtml('), src.indexOf('function ufTimeHtml('))), `repeated numbers carry no flag (${same.length} fights at Over ${main.time.pOver}%)`);

console.log('\n-- 5. the tab --');
const r = lift('renderUfc');
// 2026-12-12: the moneyline favorites between the amber card and the switch (section 6).
ok(/\$\{ufRecTiles\(d, view\)\}\$\{ufNextHtml\(d, now\)\}\$\{ufFavsHtml\(d\)\}\$\{sw\}\$\{view === 'time' \? ufStrongHtml\(d\) : ''\}/.test(r) && /ufCardHtml\(b, view\)/.test(r), 'tiles, the amber card, the market switch, the strongest reads, the cards by section');
const block = css.slice(css.indexOf('/* The UFC board (2026-12-12'));
ok(/\.uf-ko \{ background:var\(--text\); \} \.uf-sub \{ background:var\(--text3\); \}/.test(block) && !/--danger|--positive|#e5484d|#30a46c/i.test(block), 'endings in grays: no red, no green');

console.log('\n-- 6. the moneyline favorites (2026-12-12, the owner: "show the money line favorites on the UFC") --');
// Picks' bar is ufc_ml's 65 in worker.js; the strip and the card's ★ follow it, not the logged side
// (b.ml.pick), which took Oliveira at 58% and missed Pinas at 88.5% on this card.
let FV;
// 2026-12-12 (later): "on Picks" is Picks' own list (ufOnPicks), read here from Picks' moneylines at
// 1:11 PM (fixtures/picksml-20261212.json): five of the eight 65%+ favorites.
const PM = JSON.parse(read('tests/fixtures/picksml-20261212.json'));
const tabMlCardLegs = (kind) => PM.legs.filter((x) => x.kind === kind);
try {
  FV = new Function('esc', 'UF_ML_MIN', 'tabMlCardLegs', ['SC_NUM', 'scNum', 'scTitle', 'ufLast', 'rfAm', 'bkLabel', 'ufFavOf', 'ufOnPicks', 'ufFavsHtml'].map((n) => {
    if (n === 'rfAm' || n === 'bkLabel') return n === 'rfAm' ? 'const rfAm = (p) => (p > 0 ? `+${p}` : `−${-p}`);' : 'const bkLabel = (b) => ({ fanduel: \'FD\', draftkings: \'DK\' })[b] || b;';
    return lift(n);
  }).join('\n') + '\nreturn { ufFavOf, ufOnPicks, ufFavsHtml };')(esc, Number(src.match(/const UF_ML_MIN = (\d+);/)[1]), tabMlCardLegs);
} catch (e) { FV = null; ok(false, `the favorites lift out of app.js (${e.message})`); }
if (FV) {
  ok(Number(read('worker.js').match(/ufc_ml: \{ sport: 'ufc', label: 'UFC moneyline favourite', min: (\d+) \}/)[1]) === Number(src.match(/const UF_ML_MIN = (\d+);/)[1]), 'the bar is Picks\' (ufc_ml in worker.js)');
  const favs = text(FV.ufFavsHtml(D));
  console.log(`        ${favs.slice(0, 200)}…`);
  ok(/^Moneyline favorites · 65%\+ go on Picks Damian Pinas v Ewert · −900 FD · Main card · not on Picks yet 88\.5% Cody Haddon v Gutierrez · −375 FD · Prelims · on Picks 77\.9%/.test(favs), 'the favorites at 65%+, likeliest first, with the best price and whether Picks has them');
  const said = (who) => (favs.match(new RegExp(`${who} v [^%]* · (on Picks|not on Picks yet) \\d`)) || [])[1];
  ok(['Cody Haddon', 'Quentin Pasley', 'Shanelle Dyer', 'Ethyn Ewing', 'Brandon Moreno'].every((n) => said(n) === 'on Picks')
    && ['Damian Pinas', 'King Green', 'Roque Conceição'].every((n) => said(n) === 'not on Picks yet'), 'on Picks only where Picks lists it: five of eight at 1:11 PM');
  ok((favs.match(/ v [A-Z]/g) || []).length === 8 && /Five more fights have their favorite under 65%, on the cards below\.$/.test(favs), 'eight on the strip, the other five counted');
  const oli = D.bouts.find((b) => b.mainEvent), pin = D.bouts.find((b) => /Pinas/.test(b.fighters[0].name));
  ok(FV.ufFavOf(oli).fair < 65 && FV.ufFavOf(pin).fair >= 65 && oli.ml.pick && !pin.ml.pick, 'the logged side is not Picks\' list: Oliveira 58% logged, Pinas 88.5% not');
  ok(/pick = !!\(fv && fv\.f\.id === f\.id && fv\.fair >= UF_ML_MIN && ufOnPicks\(b\)\)/.test(lift('ufCardHtml')), 'the card\'s ★ marks a favorite Picks lists');
  ok(FV.ufFavsHtml({ ...D, bouts: D.bouts.map(({ ml, ...b }) => b) }) === '', 'no strip before the moneylines are read (the amber card says when)');
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
