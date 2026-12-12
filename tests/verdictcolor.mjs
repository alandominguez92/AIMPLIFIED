// The big % on a leg card by what it says at the entry size picked (2026-11-30, the design
// review's step 1, with the owner's option B): teal more than a point over that entry's
// break-even a leg, plain within a point, coral more than a point short, and plain whatever its
// number on a leg held off Picks. Under it, whose chance it is. It was blue on Picks whatever it
// said, and green at a 6-Flex's 54% on the NBA tab whatever size was picked. "Short", a miss and
// a losing day are coral; amber is kept for a risk to the leg, and in light mode it no longer
// sits on top of the gold text (#7d5119 was 12.8 from #8a610a).
//
// Read on the Picks payload recorded on Nov 16 at 09:10 UTC: Jabari Smith Jr's blocks More (the
// model's 62.1), Derik Queen's rebounds Less above the sharp line (its past rate, 56.1), the
// Nuggets at 79.5 and Jacoby Brissett's passing TDs under (the sharp books' 63).
//
//   node tests/verdictcolor.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js').replace('const fold = !compact && !PICK_OPEN.has(lg.id);', 'const fold = false; // read opened on Why (pickrows.mjs has the fold)'), css = read('style.css');
const D = JSON.parse(read('tests/fixtures/picks-20261116-0040.json'));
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
// legRow lives inside renderPicks; the card itself is legCardHtml.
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
    + `\n${legRowSrc}\nreturn { legRow, pct0 };`)(state, esc);
} catch (e) { console.log(`  FAIL  the card lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

const all = [...D.legs, ...D.ppPool, ...D.mlPool];
const leg = (t) => all.find((x) => x.title === t);
const jabari = leg('Jabari Smith Jr Over 0.5 BLK'), queen = leg('Derik Queen Under 6 REB'), nuggets = leg('Nuggets ML'), brissett = leg('Jacoby Brissett Under 1.5 Pass TDs');
// The big number: its classes, its hover and the number; and the word under it.
const big = (h) => {
  const m = /<div class="lc-p"><b class="lc-pct([^"]*)"(?: title="([^"]*)")?>([^<]*)<\/b><span class="lc-pk">([\s\S]*?)<\/span>/.exec(h);
  return m ? { cls: m[1].trim(), title: m[2] || '', pct: m[3], word: text(m[4]) } : { cls: null, title: '', pct: '', word: '' };
};
const at = (n, f) => { state.entrySize = n; try { return f(); } finally { delete state.entrySize; } };
for (const x of [jabari, queen, nuggets, brissett]) console.log(`        ${x.title}: p ${x.p} (${x.kind})`);

console.log('-- 1. at a 2-pick Power, 57.7% a leg (the size with none picked) --');
const J = big(F.legRow(jabari, false)), Q = big(F.legRow(queen, false)), N = big(F.legRow(nuggets, false)), B = big(F.legRow(brissett, false));
console.log(`        ${[J, Q, N, B].map((b) => `${b.pct} [${b.cls}] "${b.word}"`).join(' · ')}`);
ok(J.pct === '62%' && J.cls === 'v-up' && J.word === 'model chance', `Jabari's 62%: teal, 4.4 over, and "model chance" under it (${J.cls}, "${J.word}")`);
ok(J.title.includes('4.4 over the 57.7% a 2-pick power needs a leg'), `the margin on hover: "${J.title}"`);
ok(N.pct === '80%' && N.cls === 'v-up' && N.word === 'win chance', `the Nuggets' 80%: teal, "win chance" (${N.cls}, "${N.word}")`);
ok(B.pct === '63%' && B.cls === 'v-up' && B.word === 'sharp chance', `Brissett's 63%, the sharp books' number: teal, "sharp chance" (${B.cls}, "${B.word}")`);
ok(Q.pct === '56%' && Q.cls === 'v-down' && Q.word === 'past rate', `Queen's 56%, a rate from the past: coral, 1.6 short, "past rate" (${Q.cls}, "${Q.word}")`);
ok(Q.title.includes('1.6 short of the 57.7% a 2-pick power needs a leg'), `and on hover how far short: "${Q.title}"`);
const near = big(F.legRow({ ...jabari, p: 58.2 }, false));
ok(near.cls === 'v-even' && near.pct === '58%', `the same leg at 58.2, half a point over: plain (${near.cls})`);
const nearDown = big(F.legRow({ ...jabari, p: 56.9 }, false));
ok(nearDown.cls === 'v-even' && nearDown.title.includes('0.8 short'), `and at 56.9, 0.8 short: plain too (${nearDown.cls})`);

console.log('\n-- 2. the entry size picked moves it --');
const q5 = at(5, () => big(F.legRow(queen, false))), q4 = at(4, () => big(F.legRow(queen, false))), q3 = at(3, () => big(F.legRow(queen, false)));
ok(q5.cls === 'v-up' && q5.title.includes('1.8 over the 54.3% a 5-pick flex needs a leg'), `Queen at a 5-pick Flex: teal, 1.8 over 54.3 (${q5.cls})`);
ok(q4.cls === 'v-up' && q4.title.includes('1.1 over the 55% a 4-pick flex needs a leg'), `at a 4-pick Flex: teal, 1.1 over 55 (${q4.cls})`);
ok(q3.cls === 'v-down', `at a 3-pick Flex, the same 57.7 as a Power: coral (${q3.cls})`);
const n5 = at(5, () => big(F.legRow({ ...jabari, p: 58.2 }, false)));
ok(n5.cls === 'v-up', `the 58.2 leg, plain at a Power, is teal at a 5-pick Flex (${n5.cls})`);
ok(at(9, () => big(F.legRow(queen, false))).cls === 'v-down', 'a size the page has no payout for reads as a 2-pick Power');

console.log('\n-- 3. a leg held off Picks stays plain (option B) --');
const heldNba = { ...jabari, offPicks: { text: 'off Picks: these landed 59 of 114 since Oct 27', title: 'Blocks Mores came off Picks of the day from Nov 24, under the 54.2% a 6-Flex needs a leg' } };
const HN = F.legRow(heldNba, false), hn = big(HN);
ok(hn.cls === 'v-held' && hn.pct === '62%', `Jabari's 62% held off Picks, as the NBA blocks Mores are: plain, not teal (${hn.cls})`);
ok(hn.title.includes('4.4 over the 57.7%') && hn.title.includes('Held off Picks, so left plain'), `the margin still on hover, and why it isn't coloured: "${hn.title}"`);
// Open, why is a line in Against since 2026-12-01 (tests/legcase.mjs), its title kept; folded, the amber tag.
ok(/<li title="Blocks Mores came off Picks of the day from Nov 24[^"]*">Off Picks: these landed 59 of 114 since Oct 27<\/li>/.test(HN)
  && /<span class="tc-wait"[^>]*>off Picks: these landed 59 of 114 since Oct 27<\/span>/.test(F.legRow(heldNba, true)), 'Against still says why, and a folded card\'s amber tag');
const heldNhl = big(F.legRow({ ...jabari, offPicks: { band: '55-60', hit: 9, n: 20 } }, false));
ok(heldNhl.cls === 'v-held', `an NHL More held by its band's record: plain (${heldNhl.cls})`);
ok(at(5, () => big(F.legRow(heldNba, false))).cls === 'v-held', 'and plain at any size');
ok(big(F.legRow({ ...queen, offPicks: { text: 'off Picks: x' } }, false)).cls === 'v-held', 'one short of the bar held off Picks: plain, not coral');

console.log('\n-- 4. a player ruled out keeps the dash --');
const outRow = F.legRow({ ...jabari, inj: { status: 'Out', out: true } }, false);
ok(/<b class="lc-pct lc-out"[^>]*>—<\/b><span class="lc-pk">ruled out<\/span>/.test(outRow) && !/class="lc-pct[^"]*\bv-/.test(outRow), 'no colour and no percentage, "ruled out" under the dash');

console.log('\n-- 5. the stylesheet --');
const rule = (sel) => { const m = new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(css); return m ? m[1] : ''; };
ok(/color:var\(--text\)/.test(rule('.lc-pct')) && !/--model/.test(rule('.lc-pct')), 'the number is plain by default, no longer the model\'s blue');
// Sky blue over, plain short from 2026-12-11 (the owner's canvas redesign, rollout step 2: hits sky
// blue, misses gray, nothing on a leg red). It was teal over, coral short.
ok(/color:var\(--hit\)/.test(rule('.lc-pct.v-up')) && /color:var\(--text\)/.test(rule('.lc-pct.v-down')), 'sky blue over, plain short');
ok(!/\.lc-pct\.v-(even|held)[^{]*\{[^}]*color/.test(css), 'nothing colours one within a point or one held off Picks');
ok(!/\.lc-pct\.tc-band-(good|weak)/.test(css), "the NBA tab's 54% green rule is gone");
// The tiles' short marks (.lc-tv.o, .lc-ts .o) gave way to Against's head on 2026-12-01.
const coral = ['.lc-against .lc-case-h', '.pk-hist .pk-down', '.pk-lr.pk-miss', '.pod-sum .o', '.lol-miss', '.tc-sharp.down', '.pk-rec.tc-band-weak', '.tc-p.tc-band-weak'];
const notCoral = coral.filter((s) => !/color:var\(--missText\)/.test(rule(s)) && !/color:var\(--text\)/.test(rule(s)));
ok(!notCoral.length, `short, a miss and a losing day in the miss gray, never red: ${notCoral.length ? `not yet ${notCoral.join(', ')}` : coral.join(', ')}`);
ok(/^\.tc-sharp-chip\.down \{ color:var\(--missText\); border-color:var\(--border\); \}/m.test(css), "the NBA card's sharp chip below the line, gray with a plain border");
ok(/border:1px solid var\(--flag\)/.test(css.slice(css.indexOf('.tc-wait {'), css.indexOf('.tc-wait {') + 300)) && /\.tc-wait::before \{ content:'\\26A0/.test(css), 'the risk tags are outlined chips with a ⚠ (amber text until 2026-12-11)');

// Light mode: the second definition of each token is the light theme's.
const tok = (name) => [...css.matchAll(new RegExp(`--${name}:(#[0-9a-fA-F]{6})`, 'g'))].map((m) => m[1]);
const [caution, tint, gold] = [tok('caution')[1], tok('cautionTint')[1], tok('accent')[1]];
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const lum = (h) => { const [r, g, b] = hex(h).map(lin); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const lab = (h) => {
  const [r, g, b] = hex(h).map(lin);
  const X = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047, Y = 0.2126 * r + 0.7152 * g + 0.0722 * b, Z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
};
const dE = (a, b) => { const [p, q] = [lab(a), lab(b)]; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
console.log(`        light: caution ${caution}, its tint ${tint}, gold text ${gold}`);
ok(caution && ratio(caution, '#ffffff') >= 4.5 && ratio(caution, tint) >= 4.5, `light amber reads as small text on white (${ratio(caution, '#ffffff').toFixed(2)}:1) and on its own tint (${ratio(caution, tint).toFixed(2)}:1)`);
ok(caution && gold && dE(caution, gold) >= 20, `and sits well apart from the gold text: ${dE(caution, gold).toFixed(1)} apart (the old #7d5119 was ${dE('#7d5119', gold).toFixed(1)})`);

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exitCode = fail ? 1 : 0;
