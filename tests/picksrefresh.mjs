// The Picks page as the redesign's "Picks refresh" board draws it (2026-12-11, the owner's canvas
// redesign, rollout step 7; redesign-spec.md). The order is checked in podcard, edgebets and
// gamestrip; here:
//   - the best leg's projection bar names its line and projection where they sit
//   - a Simple row shows his last ten as squares from the pick's side, with its count, and
//     "History disagrees" when the pick hit 4 or fewer of 10
//   - Today's best moneyline shows both clubs' record and last five under its row
//   - Hot players sits on Picks under today's legs, read once if Picks opens first
// Run: node tests/picksrefresh.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const fn = (name) => {
  const at = src.indexOf(`  function ${name}(`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  return src.slice(at, src.indexOf('\n  }\n', at) + 4);
};
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

console.log('-- the best leg\'s bar --');
const projLineHtml = new Function('esc', `${fn('miniBar')}\n${fn('projLineHtml')}\nreturn projLineHtml;`)(esc);
const big = projLineHtml(1.3, 1.5, 'Under', true), plain = projLineHtml(1.3, 1.5, 'Under');
ok(/class="pp-projbar pb-big"/.test(big) && /<span class="pb-l" style="left:37\.5%">Line 1\.5<\/span>/.test(big) && /<span class="pb-p" style="left:32\.5%">Proj 1\.3<\/span>/.test(big),
  'labelled: "Line 1.5" over the tick, "Proj 1.3" over the fill\'s end, on the bar\'s own axis');
ok(!/pb-lab|pb-big/.test(plain) && /proj <b>1\.3<\/b>/.test(plain), 'every other bar as before');
ok(/const deskBar = fold && \(!team \|\| formBlock\) \? pickBarHtml\(x, x\.spec, !!best\) : '';/.test(src), 'only the best leg\'s');

console.log('\n-- a row, as the board draws it --');
const rowSrc = fn('legRowHtml');
ok(/<span class="br-face">/.test(rowSrc) && /<span class="br-pick">\$\{pickTxt\}/.test(rowSrc) && /<span class="br-m">\$\{c\.pctB\}/.test(rowSrc) && /<span class="br-chev" aria-hidden="true"><\/span>' \+ c\.star/.test(rowSrc),
  'the face, the name over the sport, game, start and stat, the pick and its price, the chance, a chevron, the star');
ok(/Proj <b>\$\{esc\(String\(x\.proj\)\)\}<\/b>/.test(rowSrc) && /needs <b>\$\{Math\.round\(need \* 10\) \/ 10\}%<\/b>/.test(rowSrc), 'under it the projection and cushion; a moneyline, what its price needs');
ok(/<span class="br-l10k">L\$\{ten\.length\} <b>\$\{hits\}\/\$\{ten\.length\}<\/b><\/span><span class="sp-sq">/.test(rowSrc) && /const won = \(v\) => \(t\.side === 'under' \? v < t\.line : v > t\.line\);/.test(rowSrc), 'his last ten as squares from the pick\'s side, with the count');
ok(/ten\.length === 10 && hits <= 4 \? `<span class="sp-flag">History disagrees · hit \$\{hits\} of 10<\/span>`/.test(rowSrc), 'History disagrees at 4 of 10 or fewer');
ok(/!g\.includes\('His last games against this line'\)/.test(rowSrc), 'the run\'s own chip goes: the squares say it');
ok(/const bestMl = c\.team && c\.tags\.some\(\(g\) => g\.includes\('class="lc-bestml"'\)\);/.test(rowSrc) && /teamFormHtml\(sp, aw, hm, Date\.parse\(x\.commence \|\| ''\), null, true\)/.test(rowSrc),
  "today's best moneyline: the board's card, both clubs' record and last five under it");
ok(!/legRowHeadHtml\(/.test(src.slice(src.indexOf('  function renderPicks() {'))), 'no table head over the rows');

console.log('\n-- the best leg --');
ok(/const deskTrend = best && !team \? legLastTenHtml\(x\) \|\| trendBlock : trendBlock;/.test(src), 'folded: his last ten as numbers beside its bar');
const l10 = fn('legLastTenHtml');
ok(/<div class="bl-grid" role="img"/.test(l10) && /<span class="\$\{won\(e\.v\) \? 'h' : 'm'\}"><b>/.test(l10), 'a game a cell, the pick\'s way tinted');

console.log('\n-- Last night and the page --');
ok(/<div class="rc-ent rc-eb"><div class="rc-cw"><b>Edge bets<\/b>/.test(src), 'the night\'s edge bets, a third card');
ok(/const PICKS_PAGE_HEAD = '<header class="pk-page"><h1 class="pk-h1">Picks of the day<\/h1>'/.test(src), 'the page\'s own title');

console.log('\n-- Hot players on Picks --');
const hot = fn('picksHotHtml');
ok(/fetchJson\('\/api\/nba-pp'\)/.test(hot) && /picksHotAsked = true;/.test(hot) && /if \(state\.sport === 'picks'\) renderPicks\(\);/.test(hot), 'read once if Picks opens first, then drawn');
ok(/h && h\.ready && h\.players && h\.players\.length \? nbaHotCardHtml\(\) : ''/.test(hot), 'only with players on a run; no waiting card on Picks');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
