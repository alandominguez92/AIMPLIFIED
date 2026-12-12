// The leg card on Picks (2026-11-16, step 2 of the page brief): the star on the
// left, the name with the pick beside it, the game line and its tags under
// them, the chance big on the right, then tiles for what used to be a run of
// chips -- the sharp books (or what a moneyline's price needs), the record for
// legs like this, and that record against the entry's break-even. Since
// 2026-12-01 (the design review's step 4) those facts are lines in For and
// Against instead (tests/legcase.mjs has their rules); here, that each is
// still on the card, once.
//
// Read on the Picks payload recorded on Nov 16 at 09:10 UTC (the one the
// preview drew): Jabari Smith Jr's blocks More, Derik Queen's rebounds Less
// above the sharp line, the Nuggets at -420.
//
//   node tests/legcard.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js').replace('const fold = !compact && !PICK_OPEN.has(lg.id);', 'const fold = false; // read opened on Why (pickrows.mjs has the fold)'), css = read('style.css');
const D = JSON.parse(read('tests/fixtures/picks-20261116-0040.json'));
const D14 = JSON.parse(read('tests/fixtures/picks-20261114-2200.json'));
const RealDate = Date;
const NOW = RealDate.parse(D.asOf);
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
// The text from `at` to the bracket that closes what it opens.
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
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  const out = closeFrom(src, at, isConst);
  if (!out) throw new Error(`could not close ${name}`);
  return out;
}
// legRow lives inside renderPicks.
const rp = lift('renderPicks');
const lrAt = rp.indexOf('const legRow = (x, compact, foot, best) =>');
const legRowSrc = "const legRow = (x, compact, foot, best) => legCardHtml(x, compact, foot, best);" /* 2026-12-12: renderPicks no longer has legRow (the Picks refresh draws rows with rfRowHtml and opens legCardHtml under them); the alias it was, kept here so the card's checks run */;
const names = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'mlStakeTitle', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml'];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const state = { slip: {} };
let F;
try {
  if (!legRowSrc) throw new Error('renderPicks has no legRow(x, compact, foot, best)');
  F = new Function('state', 'esc', names.filter((n) => src.includes(`function ${n}(`) || src.includes(`const ${n} =`)).map(lift).join('\n')
    + `\n${legRowSrc}\nreturn { legRow, PICK_OPEN, pickLeg, offerLeg, pct0, mlChanceLineHtml, trendBarsHtml, legTrendHtml, PICK_SAME, pickGameKey, pickShortName, PICK_TOP };`)(state, esc);
} catch (e) { console.log(`  FAIL  the card lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

const all = [...D.legs, ...D.ppPool, ...D.mlPool];
const leg = (t) => all.find((x) => x.title === t);
const jabari = leg('Jabari Smith Jr Over 0.5 BLK'), queen = leg('Derik Queen Under 6 REB'), nuggets = leg('Nuggets ML');
// For and Against (in the tiles' place since 2026-12-01): "+ " a line for, "- " against, as read.
const caseOf = (h) => { const at = h.indexOf('<div class="lc-case">'); if (at < 0) return [];
  const ag = h.indexOf('<div class="lc-against">', at), end = h.indexOf('</div></div>', ag);
  const lis = (s) => [...s.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&amp;/g, '&'));
  return [...lis(h.slice(at, ag)).map((t) => `+ ${t}`), ...lis(h.slice(ag, end)).map((t) => `- ${t}`)]; };
const line = (h, re) => caseOf(h).find((l) => re.test(l)) || '';
// What the big number's title says.
const bigTitle = (h) => ((/<b class="lc-pct[^"]*"(?: title="([^"]*)")?>/.exec(h) || [])[1] || '').replace(/&#39;/g, "'");
const tagsOf = (h) => (/<span class="lc-tags">([\s\S]*?)<\/span><\/div><div class="lc-p">/.exec(h) || [])[1] || '';
for (const x of [jabari, queen, nuggets]) console.log(`        ${x.title}: p ${x.p}${x.sharp != null ? `, sharp ${x.sharp}, model ${x.modelP}` : ''}${x.odds != null ? `, ${x.odds}, kelly ${x.kellyP}` : ''}, record ${x.record.hit} of ${x.record.n} (${x.record.hitRate}%)`);

console.log('-- 1. the face of the card --');
const J = F.legRow(jabari, false);
console.log('        ' + text(J).slice(0, 160));
ok(J.startsWith('<li class="lc"><div class="lc-top"><button type="button" class="lc-star" data-action="leg-add"') && J.endsWith('</li>'), 'one card a leg, the star first');
ok(J.includes(`data-leg="${esc(F.pickLeg(jabari).id)}" aria-pressed="false" aria-label="Add ${esc(jabari.title)} to your slip">☆</button>`), 'the star adds that leg to the slip, and says so to a screen reader');
ok(/<span class="lc-name"><b>Jabari Smith Jr<\/b> <span class="lc-pick">Over <b class="lc-ln">0\.5<\/b> BLK<\/span><\/span>/.test(J), 'the name, and the pick beside it: "Jabari Smith Jr" and "Over 0.5 BLK"');
// Coloured by what it says at the entry size picked since 2026-11-30, with whose chance it is
// under it (tests/verdictcolor.mjs has the rule): his 62.1 is 4.4 over a 2-pick Power's 57.7.
ok(new RegExp(`<div class="lc-p"><b class="lc-pct v-up" title="4\\.4 over the 57\\.7% a 2-pick power needs a leg">${F.pct0(jabari.p)}</b><span class="lc-pk">model <br>chance</span></div>`).test(J) && F.pct0(jabari.p) === '62%',
  `the chance Picks has always shown, big on the right: ${F.pct0(jabari.p)} (x.p, ${jabari.p}), teal, "model chance" under it`);
ok(/<span class="lc-game">[\s\S]*<span class="pk-sport">NBA<\/span> · [^<]+ · <span class="pk-when">/.test(J), 'the game line under the name: team, sport, game, time');
const N = F.legRow(nuggets, false);
ok(/<span class="lc-name"><b>Nuggets<\/b> <span class="lc-pick">to win<\/span><\/span>/.test(N), 'a moneyline reads "Nuggets" and "to win"');
state.slip[F.offerLeg(F.pickLeg(jabari))] = true;
const Jon = F.legRow(jabari, false);
delete state.slip[F.offerLeg(F.pickLeg(jabari))];
ok(/class="lc-star on"/.test(Jon) && /aria-pressed="true" aria-label="Remove [^"]+ from your slip">★<\/button>/.test(Jon), 'on the slip: the star fills, and the label says it takes it off');

console.log('\n-- 2. For and Against in place of the chips (the tiles 2026-11-16 to 12-01) --');
const rec = (x) => ({ pct: F.pct0(x.record.hitRate), of: `${x.record.hit} of ${x.record.n}`, d: Math.round((x.record.hitRate - 57.7) * 10) / 10 });
const jr = rec(jabari);
console.log('        ' + caseOf(J).join(' | '));
ok(line(J, /Legs like this/) === `+ Legs like this landed ${jr.pct} (${jr.of}), ${jr.d} over a 2-pick Power's 57.7%. Since the rule (Oct 27): 31 of 55 (56%)` && jr.pct === '60%' && jr.of === '47 of 78',
  `the record for legs like this, the payload's own (${jr.pct}, ${jr.of}), with its count since the rule changed, as the record line had it`);
ok(jr.d === 2.6 && line(J, /Legs like this/).startsWith('+ '), "2.6 over a 2-pick Power's 57.7%: for it");
ok(line(J, /sharp/i) === "- No sharp book prices 0.5, so the 62% is the model's alone", "no sharp chance in the payload (a blocks More): against it, the chance the model's alone");
const Q = F.legRow(queen, false), qr = rec(queen);
console.log('        ' + caseOf(Q).join(' | '));
// Each read as the big % is, against what the entry needs a leg (tests/legcase.mjs has the rule).
ok(line(Q, /Sharp books/) === `- Sharp books ${F.pct0(queen.sharp)}, model ${F.pct0(queen.modelP)}: both short of 57.7%`,
  `the sharp books' chance and the model's, both well short of a 2-pick Power's 57.7: one line against it (${F.pct0(queen.sharp)}, model ${F.pct0(queen.modelP)})`);
ok(line(Q, /Legs like this/) === `- Legs like this landed ${qr.pct} (${qr.of}), ${Math.abs(qr.d)} short of a 2-pick Power's 57.7%` && qr.d === -5.1, 'a record under the break-even: "5.1 short of", against it');
ok(!/tc-sharp|>model \d+%<|vs book/.test(tagsOf(Q)) && line(Q, /PrizePicks' line/) === "+ PrizePicks' line is 0.5 above the books'",
  'the sharp, model and "PP +0.5 vs book" chips leave the tags; above the books is for an Under');
ok(/PP \+0\.5 vs book/.test(tagsOf(F.legRow(queen, true))), 'folded (Simple), "PP +0.5 vs book" stays a tag');
// Its 56.1 is last season's rate for the kind (REB_GAP_P), not a blend: the big number's title (the
// tile's note until 2026-12-01) says what it is.
ok(/^Last season's rate for rebounds Less above the sharp books' line\. /.test(bigTitle(Q)) && !/a quarter the model's/.test(bigTitle(Q)),
  "the rebounds leg's chance is last season's rate for the kind, not a blend of these two, on its hover");
const blended = { ...queen, kind: 'nba_pp', p: Math.round((0.25 * queen.modelP + 0.75 * queen.sharp) * 10) / 10 };
ok(/^A quarter the model's chance and three quarters the sharp books'\. /.test(bigTitle(F.legRow(blended, false))), 'an unders leg keeps the blend note');
const same = { ...queen, kind: 'nba_pp', modelP: queen.p };
ok(caseOf(F.legRow(same, false)).filter((l) => /Sharp books|Model/.test(l)).join(' | ') === `- Sharp books ${F.pct0(queen.sharp)}: short of 57.7%`, 'no model figure where it is the chance itself');

console.log('\n-- 3. a moneyline: what its price needs --');
// Measured from the chance shown since 2026-11-27 (tests/mlgap.mjs): the Nuggets' 79.5 is both.
const need = 420 / 520 * 100, gap = Math.round((nuggets.p - need) * 10) / 10;
console.log('        ' + caseOf(N).join(' | '));
ok(line(N, /price needs/) === `- ${Math.abs(gap)} points short of the ${Math.round(need * 10) / 10}% its -420 price needs` && gap === -1.3 && Math.round(need * 10) / 10 === 80.8,
  `-420 needs 80.8%, and the Nuggets' ${nuggets.p} sits 1.3 short of it: against`);
const mlBar = text(F.mlChanceLineHtml(nuggets));
ok(mlBar.includes('1.3 points short') && !N.includes(F.mlChanceLineHtml(nuggets)), 'the gap the old bar drew ("1.3 points short"), on the card; the bar itself is gone');
const dog = { ...nuggets, odds: 150 };
ok(line(F.legRow(dog, false), /price needs/) === '+ 39.5 points over the 40% its +150 price needs', 'at +150: needs 40%, 39.5 points over: for it');
const nr = rec(nuggets);
ok(line(N, /Legs like this/) === `+ Legs like this landed ${nr.pct} (${nr.of}), ${nr.d} over a 2-pick Power's 57.7%`, `its record and the break-even, as a prop's: ${nr.pct}, ${nr.d} over`);
const jag = D14.legs.find((x) => x.title === 'Jaguars ML');
const JG = F.legRow(jag, false);
ok(!jag.record.proven && jag.record.n === 21 && line(JG, /legs like this/i) === `- Only 21 legs like this graded so far, ${jag.record.hit} landed`, "a record still short of proven is against it, by its count (the NFL's 17 of 21)");

console.log('\n-- 4. the entry size sets the break-even --');
state.entrySize = 6;
const J6 = F.legRow(jabari, false), Q6 = F.legRow(queen, false);
delete state.entrySize;
ok(line(J6, /Legs like this/).startsWith("+ Legs like this landed 60% (47 of 78), 6.1 over a 6-pick Flex's 54.2%") && line(Q6, /Legs like this/) === "- Legs like this landed 53% (102 of 194), 1.6 short of a 6-pick Flex's 54.2%",
  "a 6-pick Flex: Jabari clears 54.2% by 6.1, Queen's record is 1.6 short");
ok(/a 2-pick Power's 57\.7%/.test(line(J, /Legs like this/)), 'with none picked yet, the 2-pick Power');

console.log('\n-- 5. what opens with them --');
const more = (h) => (/<div class="lc-more">([\s\S]*?)<\/div>(?=<div class="pp-step|<\/li>|$)/.exec(h) || [])[1] || '';
// His last games as bars with the hit rates over them since 2026-11-30 (step 3, tests/lastgames.mjs).
ok(/pp-projbar/.test(J) && /class="lgm"/.test(J) && J.includes(F.legTrendHtml(jabari)), 'a full card keeps the projection bar and the last ten games');
ok(/class="sp-line pp-line"/.test(Q) && /data-action="pp-line"/.test(Q) && !/sp-line pp-line/.test(J), 'the rebounds leg keeps its line stepper ("PP shows − 6 +"); the blocks leg has none');
const NC = F.legRow(nuggets, true), JC = F.legRow(jabari, true);
// compact is the Simple view since step 4: the top row alone.
ok(!/lc-more|lc-case/.test(NC) && !/lc-more|lc-case|sp-line/.test(JC) && caseOf(NC).length === 0, 'Simple (compact): the top row alone, no For or Against, nothing under it');
ok(/<b class="lc-pct v-up"[^>]*>80%<\/b><span class="lc-pk">win <br>chance<\/span>/.test(NC) &&/<span class="lc-name"><button type="button" class="lc-nb" data-action="leg-open"[^>]*><b>Nuggets<\/b>/.test(NC) && /data-action="leg-add"/.test(NC), 'and that row keeps the star, the name and pick, and the chance');
ok(/<span class="tc-gap"[^>]*>over in 7 of last 10<\/span>/.test(tagsOf(JC)) && !/over in 7 of last 10/.test(tagsOf(J)), "his run against the line is a tag in Simple, where his last games aren't drawn");
ok(/pk-books/.test(N) && !/pk-books/.test(NC), 'every book folds under a full moneyline card');

console.log('\n-- 6. today\'s legs: one list, a size to read it at (step 3) --');
// Nov 14's 00:04 payload has Seth Jarvis's points More in the PrizePicks pool and the Hurricanes in
// the moneyline pool: the same game, Kraken @ Hurricanes.
const D4 = JSON.parse(read('tests/fixtures/picks-20261114-0004.json'));
const jarvis = D4.ppPool.find((x) => /^Seth Jarvis/.test(x.title)), canes = D4.mlPool.find((x) => x.title === 'Hurricanes ML');
ok(F.pickGameKey(jarvis) === F.pickGameKey(canes) && F.pickGameKey(jarvis) !== F.pickGameKey(D4.ppPool[0]), 'a player leg and a moneyline from one game share its key (the feed\'s game id)');
F.PICK_SAME.set(F.pickLeg(jarvis).id, F.pickShortName(canes));
const JV = F.legRow(jarvis, false);
F.PICK_SAME.clear();
console.log('        ' + (/<span class="tc-wait"[^>]*>(Same game as [^<]+)</.exec(JV) || [])[1]);
ok(/<span class="tc-wait" title="Legs from one game tend to land or miss together">Same game as Hurricanes<\/span>/.test(tagsOf(JV)), 'the second leg from a game says whose game it shares, in amber');
ok(!/Same game/.test(F.legRow(jarvis, false)), 'and only while the list has the other one');
const rpSrc = rp;
ok(/for \(const x of \[\.\.\.ppLegs, \.\.\.mlLegs, \.\.\.legs\]\) \{\n\s+const id = x\.legId \|\| x\.title;\n\s+if \(seenLeg\.has\(id\)\) continue;/.test(rpSrc) && /\(pickIsTeam\(x\) \? allMls : allProps\)\.push\(x\);/.test(rpSrc),
  'the PrizePicks pool, the moneyline pool and the likeliest legs, each once, a team pick among the moneylines');
ok(/const byChance = \(a, b\) => \(b\.p \|\| 0\) - \(a\.p \|\| 0\);/.test(rpSrc) && /const sortKey = \['record', 'time'\]\.includes\(state\.legSort\) \? state\.legSort : 'chance';/.test(rpSrc), 'best chance first in each group, until another order is picked');
// One helper draws the size for Picks and the tabs since 2026-11-30 (the design review's step 5).
const sizeSrc = lift('legSizeToolHtml');
ok(/\[2, 3, 4, 5, 6\]\.map\(\(n\) => `<button type="button" class="pk-sz\$\{n === size \? ' on' : ''\}" data-action="entry-size" data-n="\$\{n\}" aria-pressed="\$\{n === size\}">\$\{n\}<\/button>`\)/.test(sizeSrc)
  && /<span class="pk-szk">Entry size · <\/span><span class="pk-szn">\$\{esc\(name\)\}<\/span> <span class="pk-szb">needs \$\{be\[1\]\}% a leg<\/span>/.test(sizeSrc)
  // Picks draws its own since the Picks refresh (2026-12-12): the board's segmented 2-6 in rfTopHtml; the tabs keep legSizeToolHtml.
  && /\[2, 3, 4, 5, 6\]\.map\(\(n\) => `<button type="button" class="pk-sz\$\{n === size \? ' on' : ''\}" data-action="entry-size" data-n="\$\{n\}" aria-pressed="\$\{n === size\}">/.test(lift('rfTopHtml')), 'five buttons, 2 to 6, the chosen one pressed, its break-even named with them');
// 2026-12-12 (the Picks refresh): the board's line, "2-pick Power needs 57.7% a leg"; it said "Entry size sets each leg's break-even and the color of its chance. Every prop and moneyline stays listed." from 2026-11-30.
ok(/<span class="rf-sb">\$\{esc\(kind\)\} needs <b>\$\{be\[1\]\}%<\/b> a leg<\/span>/.test(lift('rfTopHtml')), 'and the size names its break-even a leg');
ok(/case 'entry-size': \{\n\s+const n = Number\(target\.dataset\.n\);\n\s+if \(PP_BREAK_EVEN\[n\]\) \{ state\.entrySize = n; try \{ localStorage\.setItem\('aimplified_entry_size', String\(n\)\);/.test(src)
  && /const n = Number\(localStorage\.getItem\('aimplified_entry_size'\)\);\n\s+if \(n >= 2 && n <= 6\) state\.entrySize = n;/.test(src), 'a tap sets it and keeps it for the next visit');
ok(/\.pk-sz \{[^}]*min-height:44px;/.test(css) && /\.pk-sz\.on \{[^}]*border-color:var\(--accentFill\);[^}]*background:var\(--tintAccent\);/.test(css), 'the buttons are 44px, the chosen one gold');

console.log('\n-- 7. Simple or Detailed, a sport, an order (step 4) --');
ok(/case 'leg-view': \{\n\s+state\.legView = target\.dataset\.view === 'simple' \? 'simple' : 'detailed';\n\s+try \{ localStorage\.setItem\('aimplified_leg_view', state\.legView\); \}/.test(src)
  && /const v = localStorage\.getItem\('aimplified_leg_view'\);\n\s+if \(v === 'simple' \|\| v === 'detailed'\) state\.legView = v;/.test(src), 'the reader\'s choice of view is kept for the next visit');
ok(/const pickLegView = \(\) => state\.legView \|\| 'simple';/.test(src),
  'until they choose: Simple on every screen (since 2026-12-06: its rows are a table on a wide one; Simple on a phone, Detailed wider before)');
// 2026-12-12 (the Picks refresh): Picks has no Simple or Detailed; every leg is the board's row (rfRowHtml) and the best
// one its hero (rfBestHtml). From 2026-12-06 Simple drew rows and Detailed the cards, two buttons over the list.
ok(/rest\.map\(\(x\) => rfRowHtml\(x, ctx\)\)/.test(rpSrc) && /rfBestHtml\(best, ctx\)/.test(rpSrc), 'every leg a row; the best leg stays large');
ok(!/data-action="leg-view"/.test(rpSrc), 'no Simple / Detailed buttons on Picks');
// 2026-12-12 (the Picks refresh): no sport buttons on Picks; the games strip picks a game. From 2026-11-30 a button a sport.
ok(!/leg-sport/.test(rpSrc) && /const shown = \(x\) => game === 'all' \|\| pickGameKey\(x\) === game;/.test(rpSrc), 'no sport buttons; a game picked or every game');
ok(/const props = allProps\.filter\(shown\)\.sort\(byChance\);\n\s+const best = props\[0\] \|\| null;\n\s+const rest = props\.slice\(1\)\.sort\(bySort\);\n\s+const mls = allMls\.filter\(shown\)\.sort\(bySort\);/.test(rpSrc),
  'the large card is the best prop by chance; the order is the rest\'s, props and moneylines each');
const sortSrc = (/const bySort = [\s\S]*?: byChance;/.exec(rpSrc) || [''])[0];
const hitOf = (x) => (x.record && typeof x.record.hitRate === 'number' && x.record.n ? x.record.hitRate : -1);
const byChance = (a, b) => (b.p || 0) - (a.p || 0);
const sortWith = (key) => new Function('sortKey', 'hitOf', 'byChance', `${sortSrc}\nreturn bySort;`)(key, hitOf, byChance);
const pool = [...D.mlPool];
const byTime = pool.slice().sort(sortWith('time')).map((x) => x.commence);
ok(byTime.every((t, i) => i === 0 || Date.parse(byTime[i - 1]) <= Date.parse(t)), `Start time: earliest first (${byTime.map((t) => t.slice(11, 16)).join(', ')})`);
const recPool = [jabari, queen, nuggets, jag];
ok(recPool.slice().sort(sortWith('record')).map((x) => x.record.hitRate).join(',') === '81,80.9,60.3,52.6', 'Legs like this: the best record first (81, 80.9, 60.3, 52.6)');
ok(/case 'leg-sport': state\.legSport = target\.dataset\.sport \|\| 'all'; renderPicks\(\); break;/.test(src) && /if \(t\.dataset\.action === 'leg-sort'\) \{ state\.legSort = t\.value \|\| 'chance'; renderPicks\(\); \}/.test(src),
  'a sport button or the sort redraws the list, and the slip keeps what is starred');
ok(/\.pk-vw \{[^}]*min-height:44px;/.test(css) && /\.pk-sel \{[^}]*height:44px;/.test(css), 'the buttons and the dropdowns are 44px');

console.log('\n-- 8. the styles --');
ok(/\.lc-star \{[^}]*width:44px;[^}]*height:44px;/.test(css), 'the star is a 44px target');
ok(/\.lc-case \{[^}]*grid-template-columns:1fr 1fr;/.test(css) && /@media \(max-width:520px\) \{ \.lc-case \{ grid-template-columns:1fr; \} \}/.test(css), 'For and Against side by side where there is room, For above Against on a phone');
ok(/\.lc-pct \{[^}]*font-family:var\(--display\)/.test(css) && /@media \(max-width:520px\) \{[^@]*\.lc-pct \{ font-size:28px; \}/.test(css), 'the chance in the display face, a size down on a phone');
ok(/\[data-theme="light"\] \.pk-card \.tc-legs li\.lc \{ box-shadow:var\(--lift\); \}/.test(css), 'lifted off the page in light');
ok(!/#[0-9a-fA-F]{3,8}\b/.test((css.slice(css.indexOf('li.lc')) || '')), 'colours from the theme tokens only');

console.log('\n-- 9. step 6: today\'s best leg, the card at full size --');
// The mock's big card: gold border, always open, the game across the top, four tiles (projection,
// legs like this, break-even, market; For and Against since 2026-12-01), the last games, and a
// full-width button for the slip.
state.entrySize = 2;
// Since 2026-12-06 Picks' large card opens on its Why button (pickrows.mjs has it shut): read open here.
const bestOpen = F.legRow; F.legRow = (x, c, f, b) => { if (b) F.PICK_OPEN.add(F.pickLeg(x).id); const h = bestOpen(x, c, f, b); if (b) F.PICK_OPEN.delete(F.pickLeg(x).id); return h; };
const B = F.legRow(jabari, true, '', true);
ok(/^<article class="lc lc-best" aria-labelledby="lcBestH"><div class="lc-bh"><h3 class="lc-kick" id="lcBestH">Today’s best leg<\/h3>/.test(B) && B.endsWith('</article>'),
  'an article of its own, "Today’s best leg": Jabari plays at 4:40 PM PT on Nov 16, read at 1:10 AM that day');
ok(/<span class="lc-meta"><b class="tc-team">HOU<\/b> · <span class="pk-sport">NBA<\/span> · Rockets @ Heat · <span class="pk-when">/.test(B), 'the game across the top');
ok(!/class="lc-star/.test(B) && /<button type="button" class="lc-add" data-action="leg-add" data-leg="[^"]+" aria-pressed="false">Add to slip<\/button><\/article>$/.test(B),
  'no star: a full-width "Add to slip"');
ok(/<b class="lc-bn">Jabari Smith Jr<\/b><span class="lc-bp">Over <b class="lc-ln">0\.5<\/b> BLK<\/span>/.test(B) && /<b class="lc-pct v-up"[^>]*>62%<\/b><span class="lc-pk">model <br>chance<\/span>/.test(B), 'his name large, the pick under it, the chance');
ok(/class="lc-case"/.test(B) && /class="lc-more"/.test(B), 'opened on Why: Simple does not fold it to a row');
console.log('        ' + caseOf(B).join(' | '));
ok(line(B, /^\+ Projection/) === '+ Projection 1 blocks, 0.5 above the line', 'projection 1 against a 0.5 line: 0.5 above it, for it');
ok(line(B, /sharp/i) === "- No sharp book prices 0.5, so the 62% is the model's alone" && /Legs like this landed 60%/.test(line(B, /Legs like this/)),
  "no sharp book on his blocks, against it, as the market tile said; legs like this, the record and break-even tiles' facts");
const QB = F.legRow(queen, false, '', true);
ok(line(QB, /Projection/) === '+ Projection 5.7 rebounds, 0.3 below the line', 'an Under: 5.7 projected under a 6 line is 0.3 below it, for it');
ok(line(QB, /Sharp books/) === '- Sharp books 45%, model 51%: both short of 57.7%' && /^Last season's rate for rebounds Less/.test(bigTitle(QB)),
  'the sharp books and the model (the market tile\'s "sharp books 45% · model 51%"), the note on what the chance is on the big number');
ok(caseOf(QB).filter((l) => /Sharp books/.test(l)).length === 1, 'and not twice');
ok(/data-action="pp-line"/.test(QB), 'a rebounds Less keeps its line stepper');
const wrong = F.legRow({ ...jabari, proj: 0.3 }, false, '', true);
ok(line(wrong, /Projection/) === '- Projection 0.3 blocks, 0.2 below the line', 'a projection on the wrong side says by how much, against it');
// The tile in the bar's own numbers (2026-11-19): Bouchard's card read "1.1 vs line 0.5, 0.6
// cushion" over the bar's "proj 1.05 · line 0.5 · 0.55 cushion". Matthew Tkachuk's assists More in
// the pool recorded Nov 14 at 22:00 UTC, projected 1.09, is the same case; For keeps the bar's numbers.
const tkc = D14.ppPool.find((x) => x.title === 'Matthew Tkachuk Over 0.5 AST');
const TK = F.legRow(tkc, false, '', true);
ok(line(TK, /Projection/) === '+ Projection 1.09 assists, 0.59 above the line' && text(TK).includes('proj 1.09 · line 0.5 · 0.59 cushion'),
  `Tkachuk's 1.09 against 0.5: the line says what the bar under it says ("${line(TK, /Projection/)}")`);
state.slip[F.offerLeg(F.pickLeg(jabari))] = true;
ok(/class="lc-add on" data-action="leg-add" data-leg="[^"]+" aria-pressed="true">On your slip · tap to remove<\/button>/.test(F.legRow(jabari, false, '', true)), 'on the slip: "On your slip · tap to remove"');
delete state.slip[F.offerLeg(F.pickLeg(jabari))];
const L = F.legRow(jabari, false);
// The list cards had no projection or market tile; For and Against is one list for both.
ok(/^<li class="lc">/.test(L) && caseOf(L).join(' | ') === caseOf(B).join(' | '), 'a list card says what the big card does');
F.PICK_TOP.ml = F.pickLeg(nuggets).id;
ok(/<span class="lc-tags"><span class="lc-bestml">Today’s best moneyline<\/span>/.test(F.legRow(nuggets, false)), 'the best moneyline is tagged first');
ok(!/lc-bestml/.test(F.legRow(jabari, false)), 'and only it');
F.PICK_TOP.ml = null;
ok(/const bestMl = mls\.length \? \[\.\.\.mls\]\.sort\(byChance\)\[0\] : null;\n\s+PICK_TOP\.ml = bestMl \? pickLeg\(bestMl\)\.id : null;/.test(rp), 'by chance, whatever the sort');
ok(/\.lc-best \{[^}]*border:1px solid var\(--accentFill\);/.test(css) && /\.lc-add \{[^}]*min-height:48px;/.test(css), 'gold border; a 48px button');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
