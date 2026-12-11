// Picks made short (2026-12-06, the owner, of a PFF props table: "lets make the page smaller. The for and
// against information let's hide it, maybe show it once we click on that pick. Let's do something similar
// for the moneyline ... Perhaps we can get some take aways"; then "All of it" and "All, with arrows").
// What has to hold:
//   - the Simple view's props and moneylines are rows: the face with the club's mark, the name, the game and
//     its start; a box with the stat, the line and DraftKings' price (a moneyline's best price and fair
//     one); the chance on a half ring; the star; two takeaways under. A tap opens the card in full.
//   - from 1000px the rows are a table: a head, then the line, the projection, his average and hits at the
//     line over his last ten, and the edge over the entry's break-even take columns
//   - takeaways are For and Against in a few words (legCase's short), the first for and the first against
//     leading, then the notes to check, ▲ ▼ ! •; a moneyline adds Pinnacle's price and its fair one
//   - every card in full is folded (the owner, of Detailed and the NBA tab: "the page is not smaller ... I do
//     not see any changes"): Picks' and the tabs', the large card too, show their takeaways and a Why
//     button; tapped, For and Against, his games, team form, the price and every book as before, and Less.
//     A moneyline's injury report folds to one note. A row opened in Simple is in full already.
//   - Simple until the reader chooses, on every screen
//
// Real data: production's Picks of Nov 14 (tests/fixtures/picks-20261114-2200.json).
//
//   node tests/pickrows.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const PK = JSON.parse(read('tests/fixtures/picks-20261114-2200.json'));
const RealDate = Date;
const NOW = RealDate.parse('2026-11-15T06:10:00Z');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function closeFrom(text, at, isConst) {
  let depth = 0, seen = false;
  for (let i = at; i < text.length; i++) {
    const c = text[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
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
  return closeFrom(src, at, isConst);
}
// The leg card's own lift list (tests/legcard.mjs), and the rows'.
const lc = read('tests/legcard.mjs');
const base = new Function(`return ${lc.slice(lc.indexOf('const names = [') + 'const names = '.length, lc.indexOf('];', lc.indexOf('const names = [')) + 1)};`)();
const names = [...new Set([...base.filter((n) => n !== 'legCardHtml'), 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'ROW_HEAD', 'legRowHeadHtml', 'chanceGaugeHtml', 'teamFormHtml', 'legRowHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml'])];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<span class="sr">[^<]*<\/span>/g, '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const state = { slip: {}, entrySize: 2 };
let F;
try {
  F = new Function('state', 'esc', names.filter((n) => src.includes(`function ${n}(`) || src.includes(`const ${n} =`)).map(lift).join('\n')
    + '\nreturn { legCardHtml, legTakeaways, legRowHeadHtml, PICK_OPEN, pickLeg };')(state, esc);
} catch (e) { console.log(`  FAIL  the rows lift out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

const seen = new Set();
const legs = [...PK.legs, ...(PK.ppPool || []), ...(PK.mlPool || [])].filter((x) => !seen.has(x.legId) && seen.add(x.legId));
const legOf = (who) => legs.find((x) => x.title.startsWith(who));
const PICKS = { same: new Map(), topMl: null, sport: null };
const row = (x, more = {}) => F.legCardHtml(x, true, '', false, { ...PICKS, row: true, ...more });
const takes = (h) => [...h.matchAll(/<li class="lt-(\w+)"><i aria-hidden="true">([^<]*)<\/i>(?:<span class="sr">[^<]*<\/span>)?([^<]*)<\/li>/g)].map((m) => `${m[2]} ${m[3]}`);

// Since 2026-12-11 (the owner's canvas redesign, rollout step 7: "I want the final result to look
// like 'picks page refresh'") a row is the board's: the face with the club's mark, the name and his
// club over the sport, game, start and stat; the pick and its price; the chance; a chevron and the
// star; under them the projection and cushion (a moneyline: what its price needs) and his last ten as
// squares; then the card's tags as chips. It was a table row with a half ring and takeaways.
console.log('\n-- a player\'s row --');
const dj = legOf('Daniel Jones'), djH = row(dj);
console.log('  ' + text(djH));
const order = ['br-face', 'br-who', 'br-pick', 'br-m', 'br-chev', 'lc-star', 'br-l2', 'br-chips'].map((k) => djH.indexOf(`class="${k}`));
ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), 'the face, the name, the pick, the chance, a chevron, the star, then the line under and the chips: the board\'s order');
ok(/<span class="br-face"><span class="hs hs-none" style="--hs-size:40px"[^>]*><span class="hs-mono">DJ<\/span><\/span><span class="gr-badge"><span class="hs hs-team" style="--hs-size:18px"[^>]*><span class="hs-mono">IND<\/span><img class="hs-img" src="[^"]*\/ind\.png/.test(djH),
  'his face (initials: no ESPN id in this read) with the Colts\' mark on its corner');
ok(/<span class="br-nl"><button type="button" class="gr-nm lc-nb" data-action="leg-open" data-leg="[^"]+" aria-expanded="false">Daniel Jones<\/button><b class="tc-team">IND<\/b><\/span><span class="br-sub">NFL · Dolphins @ Colts · Sun 10:00 AM · Passing TDs<\/span>/.test(djH),
  'the name, a button that opens the card, his club; the sport, the game without its note, the start and the stat');
ok(/<span class="br-pick">Under 1\.5<small>-223<\/small><\/span>/.test(djH), 'the pick, Under 1.5, and his price');
ok(/<span class="br-m"><b class="lc-pct v-up"[^>]*>67%<\/b><small>sharp<\/small><\/span>/.test(djH), 'the chance, sky blue over the 2-pick bar, the sharp books\'');
ok(/<span class="br-l10k">L5 <b>5\/5<\/b><\/span><span class="sp-sq">(<i class="h"><\/i>){5}<\/span>/.test(djH), 'his last five at the line (all the log has): five squares, all his way');
ok(/<span class="br-chips"><span class="tc-wait"[^>]*>check injuries<\/span><\/span>/.test(djH) && !/His last games against this line/.test(djH), 'the chips: the note to check; his run is in the squares, not a chip');
ok(/<div class="gr-in br-in" data-action="leg-open" data-leg="[^"]+">/.test(djH), 'a tap anywhere opens the card');
F.PICK_OPEN.add(F.pickLeg(dj).id);
const djOpen = row(dj);
F.PICK_OPEN.clear();
ok(/^<li class="lc lc-opened">/.test(djOpen) && /class="lc-case"/.test(djOpen) && /class="pk-books/.test(djOpen), 'opened: the card in full, For and Against and every book');

console.log('\n-- a projection --');
const tk = legOf('Matthew Tkachuk'), tkH = row(tk);
ok(/<span class="br-proj">Proj <b>1\.09<\/b> <span class="br-cush up">0\.59 cushion<\/span><\/span>/.test(tkH), 'the projection over the line and its cushion, sky blue');
ok(/<span class="br-l10k">L10 <b>7\/10<\/b><\/span>/.test(tkH) && !/sp-flag/.test(tkH), 'seven of ten his way: no "History disagrees"');
ok(/<span class="br-pick">Over 0\.5<\/span>/.test(tkH) && /<span class="br-pick">Over 0\.5<small>DK 1\.5 \+140<\/small><\/span>/.test(row({ ...tk, dkOu: [1.5, 140, -180] })), 'no DraftKings price in this read; its price on his side, its line where it differs');

console.log('\n-- a moneyline\'s row --');
const jag = legOf('Jaguars'), jagH = row(jag, { topMl: F.pickLeg(jag).id }), jag2 = row(jag);
console.log('  ' + text(jagH));
ok(/<span class="br-face"><span class="hs hs-team"[^>]*>.*\/teamlogos\/nfl\/500\/jax\.png&/.test(jagH) && !/gr-badge/.test(jagH), 'the club\'s mark as its face, no badge');
ok(/<span class="br-pick">ML -590<small>fair -454<\/small><\/span>/.test(jagH) && /<small>win chance<\/small>/.test(jagH), 'ML -590, fair -454; the win chance');
ok(/<span class="br-proj">-590 needs <b>85\.5%<\/b> <span class="br-cush">2\.5 short<\/span><\/span>/.test(jagH), 'what its price needs, and how far short its chance is');
ok(/^<li class="gr br gr-ml br-best">/.test(jagH) && /<span class="br-kick"><span class="lc-bestml">Tomorrow’s best moneyline<\/span><\/span>/.test(jagH) && /^<li class="gr br gr-ml">/.test(jag2) && !/br-kick/.test(jag2),
  'the best moneyline is the board\'s card, its tag over its name; another is a row');

console.log('\n-- the best card --');
const wa = legOf('Deshaun Watson');
const shut = F.legCardHtml(wa, true, '', true, PICKS);
ok(!/class="lc-case"|class="lc-more"/.test(shut) && /<ul class="lt lc-take" aria-label="Takeaways"><li class="lt-up">/.test(shut), 'shut: no For and Against, no chart or books; its takeaways');
ok(/<button type="button" class="lc-why" data-action="leg-open" data-leg="[^"]+" aria-expanded="false">Why: for and against, his games, every book ▾<\/button><\/div><button type="button" class="lc-add/.test(shut), 'Why under its takeaways, then the slip button');
F.PICK_OPEN.add(F.pickLeg(wa).id);
const open = F.legCardHtml(wa, true, '', true, PICKS);
F.PICK_OPEN.clear();
ok(/class="lc-case"/.test(open) && /class="lc-more"/.test(open) && /aria-expanded="true">Less ▴<\/button>/.test(open) && !/lc-take/.test(open), 'tapped: For and Against, his games, the books, and Less');
// Folded, his games ride along for a wide screen only (2026-12-08, the owner's "bigger, and open on
// desktop"; tests/deskcharts.mjs): set aside, the card is as it was.
const noDesk = (h) => h.replace(/<div class="lc-trend-d">[\s\S]*?(?=<ul class="lt lc-take"|<button type="button" class="lc-why")/, '');
const tab = F.legCardHtml(wa, true, '', true, { ...PICKS, sport: 'nfl' });
ok(!/class="lc-case"|lgm-/.test(noDesk(tab)) && /class="lc-why"[^>]*aria-expanded="false"/.test(tab), 'a sport tab\'s large card folds the same');
const djD = F.legCardHtml(dj, false, '', false, PICKS);
ok(/^<li class="lc"><div class="lc-top">/.test(djD) && !/class="lc-case"|lgm-|pk-books/.test(noDesk(djD)) && /<div class="lc-more lc-folded"><ul class="lt lc-take" aria-label="Takeaways">/.test(noDesk(djD))
  && /class="lc-why"[^>]*aria-expanded="false">Why: for and against, his games, every book ▾/.test(djD), 'Detailed: each card its takeaways and Why, no For and Against, bars or books');
// Since 2026-12-08 the wide screen's block sits above the takeaways and opens with the pick's bar,
// as the open card has it.
ok(/<div class="lc-more lc-folded"><div class="lc-trend-d">[\s\S]*?<span class="lgm">[\s\S]*?<ul class="lt lc-take"/.test(djD), 'and his games for a wide screen, above the takeaways');
F.PICK_OPEN.add(F.pickLeg(dj).id);
const djDo = F.legCardHtml(dj, false, '', false, PICKS);
F.PICK_OPEN.clear();
ok(/class="lc-case"/.test(djDo) && /class="pk-books/.test(djDo) && /aria-expanded="true">Less ▴<\/button>/.test(djDo) && !/lc-take/.test(djDo), 'tapped: in full, and Less');
const jagD = F.legCardHtml(jag, false, '', false, PICKS);
ok(/Why: for and against, team form, injuries, every book ▾/.test(jagD) && !/class="lc-case"|tf-wrap|pk-books/.test(jagD), 'a moneyline: no team form or books until Why');
ok(src.includes("if (fold && team && injTags.length > 1) tags.splice(injFrom, injTags.length,") && src.includes('${injTags.length} injury notes · in Why</span>`);'), 'its injury report folded to one note, the report in its title');
ok(/const fold = !compact && !PICK_OPEN\.has\(lg\.id\);/.test(src) && !/const shut = /.test(src), 'one fold for every card, Picks\' and the tabs\'');

console.log('\n-- where, and the style --');
const fnBody = (name) => { const a = src.indexOf(`function ${name}(`); return src.slice(a, src.indexOf('\n  function ', a + 10)); };
const rp = fnBody('renderPicks');
ok(/const itemHtml = \(x\) => \(simple \? legCardHtml\(x, true, '', false, \{ same: PICK_SAME, topMl: PICK_TOP\.ml, sport: null, row: true \}\) : legRow\(x, simple\)\);/.test(rp)
  && /<ol class="tc-legs pk-pool\$\{simple \? ' pk-rows' : ''\}">\$\{xs\.map\(itemHtml\)\.join\(''\)\}<\/ol>/.test(rp), 'Simple asks for the board\'s rows, no table head; Detailed for the cards');
ok((src.match(/row: true/g) || []).length === 1 && !/legTileHtml|pk-tiles|\.gt-in/.test(src + css), 'only Picks asks for rows; the tiles are gone');
ok(/const pickLegView = \(\) => state\.legView \|\| 'simple';/.test(src), 'Simple until the reader chooses, on every screen');
ok(/\.gr-in\.br-in \{ display:grid; grid-template-columns:40px minmax\(0, 1fr\) auto auto 18px 40px;\n  grid-template-areas:"fc who pk m ch st" "fc l2 l2 l2 l2 l2" "fc tg tg tg tg tg";/.test(css), 'a wide screen: the face, the name, the pick, the chance, the chevron, the star; the line and the chips under');
ok(/@media \(max-width:640px\) \{\n  \.gr-in\.br-in \{ grid-template-columns:40px minmax\(0, 1fr\) auto 40px; grid-template-areas:"fc who m st" "fc pk pk pk" "fc l2 l2 l2" "fc tg tg tg";/.test(css), 'a phone: the pick takes a line of its own');
ok(/\.tc-legs li\.gr\.br \{ border:1px solid var\(--border\); border-radius:12px; background:var\(--card\); \}/.test(css), 'each leg a card');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
