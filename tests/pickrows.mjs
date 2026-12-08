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
const names = [...new Set([...base.filter((n) => n !== 'legCardHtml'), 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'ROW_HEAD', 'legRowHeadHtml', 'chanceGaugeHtml', 'legRowHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml'])];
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

console.log('\n-- a player\'s row --');
const dj = legOf('Daniel Jones'), djH = row(dj);
console.log('  ' + text(djH));
const order = ['gr-pl', 'gr-c gr-ln', 'gr-pk', 'gr-c gr-pj', 'gr-c gr-av', 'gr-c gr-ht', 'gr-ch', 'gr-c gr-ed', 'gr-tk', 'lc-star'].map((k) => djH.indexOf(`class="${k}`));
ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), 'the face and name, line, pick, projection, average, hits, chance, edge, takeaways, star: in the table\'s order');
ok(/<span class="gr-face"><span class="hs hs-none" style="--hs-size:42px"[^>]*><span class="hs-mono">DJ<\/span><\/span><span class="gr-badge"><span class="hs hs-team" style="--hs-size:20px"[^>]*><span class="hs-mono">IND<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nfl\/500\/ind\.png&/.test(djH),
  'his face (initials: no ESPN id in this read) with the Colts\' mark on its corner');
ok(/<span class="gr-game"><b class="tc-team">IND<\/b> · Dolphins @ Colts<\/span><span class="gr-when">NFL · Sun 10:00 AM<\/span>/.test(djH), 'the game without its note, then the sport and start');
ok(/<span class="gr-pk"><small>Passing TDs<\/small><b><i>U<\/i>1\.5<\/b><em>-223<\/em><\/span>/.test(djH), 'the box: Passing TDs, U 1.5, his price');
ok(/<span class="gr-c gr-av">0\.6<small>last 5<\/small><\/span><span class="gr-c gr-ht r-up">5\/5<small>Under<\/small><\/span>/.test(djH), 'his average and hits at the line, his last five (all the log has), teal');
ok(/<span class="gr-c gr-ed up">\+8\.8<small>v 57\.7%<\/small><\/span>/.test(djH), 'the edge: 8.8 points over a 2-pick Power\'s 57.7%');
ok(/<svg class="gr-g v-up" viewBox="0 0 46 26"[^>]*>.*stroke-dasharray="37\.6 200"/.test(djH) && /<b class="lc-pct v-up"[^>]*>67%<\/b><small>sharp<\/small>/.test(djH), 'the chance on its ring (66.5% of the half), teal, the sharp books\'');
const djT = takes(djH);
console.log('  takeaways: ' + djT.join(' | '));
ok(djT[0] === '▲ Legs like it 39 of 54 (72%)' && djT[1] === '▲ Under 1.5 in 5 of last 5' && djT[2] === '! check PrizePicks has 1.5',
  'takeaways: legs like it, his five at the line, then the note to check, from the game line');
ok(/<div class="gr-in" data-action="leg-open" data-leg="[^"]+">/.test(djH) && /<button type="button" class="gr-nm lc-nb" data-action="leg-open" data-leg="[^"]+" aria-expanded="false">Daniel Jones<\/button>/.test(djH), 'a tap anywhere opens the card; the name is its button');
F.PICK_OPEN.add(F.pickLeg(dj).id);
const djOpen = row(dj);
F.PICK_OPEN.clear();
ok(/^<li class="lc lc-opened">/.test(djOpen) && /class="lc-case"/.test(djOpen) && /class="pk-books/.test(djOpen), 'opened: the card in full, For and Against and every book');

console.log('\n-- mixed: a for and an against --');
const tk = legOf('Matthew Tkachuk'), tkT = takes(row(tk));
console.log('  ' + tkT.join(' | '));
ok(tkT[0] === '▲ Over 0.5 in 7 of last 10' && tkT[1] === '▼ Legs like it 136 of 251 (54%)', 'the first for and the first against lead, so a mixed leg shows mixed');
ok(/<span class="gr-c gr-pj up">1\.09<small>Over<\/small><\/span>/.test(row(tk)) && /<em>not at DK<\/em>|<span class="gr-pk"><small>Assists<\/small><b><i>O<\/i>0\.5<\/b><\/span>/.test(row(tk)), 'the projection over the line, in teal; no DraftKings price in this read');
const dk = row(tk, {}).replace(/x/, 'x');
ok(/<em>DK -150<\/em>/.test(row({ ...tk, dkOu: [0.5, -150, 120] })) && /<em>DK 1\.5 \+140<\/em>/.test(row({ ...tk, dkOu: [1.5, 140, -180] })), 'DraftKings\' price on his side, its line where it differs');

console.log('\n-- a moneyline\'s row --');
const jag = legOf('Jaguars'), jagH = row(jag, { topMl: F.pickLeg(jag).id });
console.log('  ' + text(jagH));
ok(/<span class="gr-face"><span class="hs hs-team"[^>]*>.*\/teamlogos\/nfl\/500\/jax\.png&/.test(jagH) && !/gr-badge/.test(jagH), 'the club\'s mark as its face, no badge');
ok(/<span class="gr-pk"><small>To win<\/small><b>-590<\/b><em>fair -454<\/em><\/span>/.test(jagH), 'the box: to win at -590, fair -454');
ok(/<span class="gr-c gr-ed down">-4\.2%<small>EV at best<\/small><\/span>/.test(jagH), 'the edge: its EV at the best price');
ok(/<span class="lc-bestml">Tomorrow’s best moneyline<\/span><\/span><\/div>/.test(jagH), 'the best moneyline\'s tag under its start');
const jT = takes(jagH);
ok(jT.includes('• Pinnacle -563, fair -454') && jT[0].startsWith('▼ Only 21 like it graded'), 'Pinnacle\'s price and the fair one; what the card says first');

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
  && /<ol class="tc-legs pk-pool\$\{simple \? ' pk-rows' : ''\}">\$\{simple \? legRowHeadHtml\(title === 'Moneylines'\) : ''\}/.test(rp), 'Simple asks for rows under the table\'s head; Detailed for the cards');
ok((src.match(/row: true/g) || []).length === 1 && !/legTileHtml|pk-tiles|\.gt-in/.test(src + css), 'only Picks asks for rows; the tiles are gone');
ok(/const pickLegView = \(\) => state\.legView \|\| 'simple';/.test(src), 'Simple until the reader chooses, on every screen');
ok(/^<li class="gr-hd" aria-hidden="true"><span class="gr-h0">Player<\/span><span class="gr-h1">Market<\/span>/.test(F.legRowHeadHtml(true)), 'the head names the columns, Market for the moneylines');
ok(/\.tc-legs li\.gr-hd \{ display:none; \}/.test(css) && /\.gr-c \{ display:none; \}/.test(css) && /\.gr-in \{ display:grid; grid-template-columns:minmax\(0, 1fr\) 72px 48px; grid-template-areas:"pl pk ch" "tk tk st";/.test(css),
  'a phone: no head or extra columns; name, box, chance, then the takeaways and the star');
ok(/@media \(min-width:1000px\) \{\n  \.tc-legs li\.gr-hd, \.gr-in \{ display:grid;[^}]*grid-template-areas:"pl ln pk pj av ht ch ed tk st"/.test(css), 'from 1000px: the table, ten columns');
ok(/\.tc-legs \.gr-tk \.lt li:nth-child\(n\+3\) \{ display:none; \}/.test(css) && /legTakeHtml\(takes, 4\)/.test(src), 'four takeaways on a row: two on a phone (the mock), all four on a wide one');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
