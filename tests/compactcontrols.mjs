// Today's legs' controls in fewer rows on a phone (2026-11-30, the design review's step 5). The
// heading, Simple / Detailed and a "?" share a line; a button for each sport on the list, with its
// count of legs, and the sort sit on the next; the entry size, its break-even beside it, on the
// third. The lines that explain the list fold behind the "?" on a phone: on Picks the line under
// the heading, the slip hint and the size note; on a sport tab the hint and the note only, the
// tab's own line staying out. Wider, everything shows as before and the "?" hides. The sport
// dropdown it replaces listed NBA, NHL, NFL, soccer and MLB: UFC and LoL legs showed under All
// only.
//
// Read on the Picks payload recorded on Nov 29 at 08:43 UTC: four NFL passing-TD unders, the
// Bengals, two soccer favourites, two NBA and one NHL moneyline.
//
//   node tests/compactcontrols.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const D = JSON.parse(read('tests/fixtures/picks-20261129.json'));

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
// A function or const from app.js, or null where it has none.
function lift(name) {
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  return at < 0 ? null : closeFrom(src, at, isConst);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const make = (names, args, ret) => {
  const parts = names.map(lift);
  if (parts.some((p) => !p)) return null;
  try { return new Function(...args, `${parts.join('\n')}\nreturn ${ret};`); } catch (e) { return null; }
};
const rp = lift('renderPicks') || '';
const PBE = make(['PP_BREAK_EVEN'], [], 'PP_BREAK_EVEN')();
const PICK_SPORT = make(['PICK_SPORT'], [], 'PICK_SPORT')();
const pickIsTeam = make(['pickIsTeam'], [], 'pickIsTeam')();

console.log('\n-- 1. a button for each sport on the list, with its count --');
// The list's own loop, its sports and the count, run on Nov 29's pools.
const pick = (re) => (re.exec(rp) || [''])[0];
const loop = pick(/const seenLeg = new Set\(\), allProps = \[\], allMls = \[\];\n[\s\S]*?\n {4}\}\n/);
const sportsLine = pick(/const sports = \[[^\]]+\]\.filter\([^\n]+\n/);
const nOfLine = pick(/const nOf = [^\n]+\n/), chipLine = pick(/const chip = [^\n]+\n/);
ok(!!(loop && sportsLine && nOfLine && chipLine), 'renderPicks builds the list, its sports, a count for each and a button for each');
let R = null;
try {
  R = new Function('ppLegs', 'mlLegs', 'legs', 'state', 'pickIsTeam', 'esc', 'PICK_SPORT',
    `${loop}${sportsLine}const sport = sports.includes(state.legSport) ? state.legSport : 'all';\n${nOfLine}${chipLine}return { sports, sport, nOf, chip, allProps, allMls };`);
} catch (e) { R = null; }
const run = (legSport) => { try { return R ? R(D.ppPool, D.mlPool, D.legs, { legSport }, pickIsTeam, esc, PICK_SPORT) : null; } catch (e) { return null; } };
const A = run('all');
console.log('        ' + (A ? ['all', ...A.sports].map((s) => `${s} ${A.nOf(s)}`).join(' · ') : 'none'));
ok(!!A && A.sports.join() === 'nba,nhl,nfl,soccer', 'the sports on the list, in the tabs\' order: NBA, NHL, NFL, soccer');
ok(!!A && ['all', ...A.sports].map((s) => A.nOf(s)).join() === '10,2,1,5,2', 'All 10: NBA 2, NHL 1, NFL 5 (four TD unders and the Bengals), Soccer 2');
ok(!!A && A.sports.reduce((n, s) => n + A.nOf(s), 0) === A.nOf('all'), 'and they add up to All');
ok(!!A && A.chip('all', 'All') === '<button type="button" class="pk-chip on" data-action="leg-sport" data-sport="all" aria-pressed="true">All <span class="pk-chn">10</span></button>',
  'All is pressed to start');
const N = run('nfl');
ok(!!N && N.sport === 'nfl' && N.chip('nfl', 'NFL') === '<button type="button" class="pk-chip on" data-action="leg-sport" data-sport="nfl" aria-pressed="true">NFL <span class="pk-chn">5</span></button>'
  && N.chip('all', 'All').includes('aria-pressed="false"'), 'NFL picked: its button pressed, All not');
ok(!!run('mlb') && run('mlb').sport === 'all', 'a sport with no legs today falls back to All');
ok(/const sports = \['nba', 'nhl', 'nfl', 'soccer', 'mlb', 'ufc', 'lol'\]\.filter/.test(rp), 'UFC and LoL legs get a button too (the dropdown showed them under All only)');
ok(/\+ \(nAll \? `<div class="pk-chips" role="group" aria-label="Show one sport">\$\{chip\('all', 'All'\)\}\$\{sports\.map\(\(s\) => chip\(s, PICK_SPORT\[s\] \|\| s\)\)\.join\(''\)\}<\/div>`/.test(rp),
  'All first, then each sport, only while the list has a leg');
ok(/case 'leg-sport': state\.legSport = target\.dataset\.sport \|\| 'all'; renderPicks\(\); break;/.test(src) && !/t\.dataset\.action === 'leg-sport'/.test(src)
  && !/id="pkSport"|Filter these legs/.test(src), 'a tap shows that sport; the dropdown is gone');

console.log('\n-- 2. the sort beside them, then the entry size --');
ok(/`<label class="pk-srt"><span class="pk-tl">Sort<\/span><select id="pkSort" class="pk-sel" data-action="leg-sort">\$\{opt\('chance', 'Chance', sortKey\)\}\$\{opt\('record', 'Legs like this', sortKey\)\}\$\{opt\('time', 'Start time', sortKey\)\}<\/select><\/label>`/.test(rp),
  '"Sort" beside its list, the three orders as before');
// Since 2026-11-30 (step 3) the "Last games as" setting sits beside it (tests/lastgames.mjs).
ok(/\+ legSizeToolHtml\('pkSizeLbl'\) \+ trendLookHtml\('pkLookLbl'\) \+ '<\/div>'/.test(rp) && /return `<div class="pk-tools">\$\{legSizeToolHtml\(`\$\{sport\}SizeLbl`\)\}\$\{trendLookHtml\(`\$\{sport\}LookLbl`\)\}<\/div>`/.test(src),
  'Picks and the tabs draw the size from one helper');
const size = make(['legSizeToolHtml'], ['state', 'PP_BREAK_EVEN', 'esc'], 'legSizeToolHtml');
const s6 = size ? size({ entrySize: 6 }, PBE, esc)('pkSizeLbl') : '';
console.log('        ' + text(s6));
ok(/^<div class="pk-tool pk-size"><span class="pk-tl" id="pkSizeLbl"><span class="pk-szk">Entry size · <\/span><span class="pk-szn">6-pick Flex<\/span> <span class="pk-szb">needs 54\.2% a leg<\/span><\/span>/.test(s6)
  && text(s6).startsWith('Entry size · 6-pick Flex needs 54.2% a leg'), 'the label reads as before, in three parts a phone can set beside the buttons');
ok((s6.match(/class="pk-sz( on)?" data-action="entry-size"/g) || []).length === 5 && /class="pk-sz on" data-action="entry-size" data-n="6" aria-pressed="true"/.test(s6)
  && /<div class="pk-seg" role="group" aria-labelledby="pkSizeLbl">/.test(s6), 'five buttons, the 6 pressed, named by the label');
const s2 = size ? size({}, PBE, esc)('x') : '';
ok(text(s2).startsWith('Entry size · 2-pick Power needs 57.7% a leg'), 'unset, the 2-pick Power');

console.log('\n-- 3. the "?" and what folds behind it --');
const helpBtn = make(['legHelpBtnHtml'], ['state'], 'legHelpBtnHtml');
ok(!!helpBtn && helpBtn({})() === '<button type="button" class="pk-help" data-action="leg-help" aria-expanded="false" aria-label="How this list works">?</button>', 'a "?" button, folded to start');
ok(!!helpBtn && helpBtn({ legHelp: true })() === '<button type="button" class="pk-help on" data-action="leg-help" aria-expanded="true" aria-label="How this list works">?</button>', 'pressed and expanded once open');
ok(/case 'leg-help': \{\n\s+state\.legHelp = !state\.legHelp;\n\s+document\.querySelectorAll\('\.pk-today'\)\.forEach\(\(s\) => s\.classList\.toggle\('help-open', state\.legHelp\)\);\n\s+document\.querySelectorAll\('\.pk-help'\)\.forEach\(\(b\) => \{ b\.classList\.toggle\('on', state\.legHelp\); b\.setAttribute\('aria-expanded', String\(state\.legHelp\)\); \}\);/.test(src),
  'a tap opens or folds them on every Today\'s legs at once, without a redraw');
ok(/const todayCard = `<section class="nba-pp pk-card pk-today\$\{state\.legHelp \? ' help-open' : ''\}" aria-labelledby="pkTodayH">`/.test(rp)
  && /`<div class="pk-th"><h2 class="pk-h2" id="pkTodayH">Today’s legs<\/h2><div class="pk-hctl">\$\{viewBtns\}\$\{legHelpBtnHtml\(\)\}<\/div>`/.test(rp),
  'Picks: the heading, Simple / Detailed and the "?" in one header, the state kept across redraws');
ok(/'<div class="pk-tt pk-hlp"><p class="pk-tsub">Every prop and moneyline that clears the bar, for your PrizePicks entry\. The call is yours\.<\/p>'/.test(rp)
  && /'<p class="pk-tnote pk-hlp">Entry size sets each leg/.test(rp), 'Picks folds its line, the slip hint with it, and the size note');
const tab = make(['pickLegView', 'legSizeToolHtml', 'trendLookHtml', 'tabLegSizeHtml', 'legHelpBtnHtml', 'tabLegViewHtml', 'tabTodayHtml'], ['state', 'PP_BREAK_EVEN', 'esc', 'window'], 'tabTodayHtml');
const phoneWin = { matchMedia: () => ({ matches: true }) };
const sub = 'The NHL props and moneylines that clear the bar, for your PrizePicks entry. The call is yours.';
const T = tab ? tab({ slip: {} }, PBE, esc, phoneWin)('nhl', sub, '<ol class="tc-legs"></ol>') : '';
ok(T.startsWith('<section class="nba-pp pk-card pk-today tab-legs" aria-labelledby="nhlTodayH"><div class="pk-th"><h2 class="pk-h2" id="nhlTodayH">Today’s legs</h2><div class="pk-hctl"><div class="pk-view"')
  && /<\/div><button type="button" class="pk-help"[^>]*>\?<\/button><\/div><div class="pk-tt"><p class="pk-tsub">/.test(T), 'a tab: the same header');
ok(T.includes(`<p class="pk-tsub">${sub}</p>`) && /<p class="pks-hint pk-hlp">Tap the star on any leg to start your slip\.<\/p>/.test(T)
  && /<p class="pk-tnote pk-hlp">Entry size sets each leg's break-even and the color of its chance\.<\/p>/.test(T), 'its own line stays out; the hint and the size note fold');
const T2 = tab ? tab({ slip: { a: 1 }, legHelp: true }, PBE, esc, phoneWin)('nba', 'x', '') : '';
ok(/^<section class="nba-pp pk-card pk-today tab-legs help-open"/.test(T2) && !/pks-hint/.test(T2), 'open once the "?" is; no hint once a leg is starred');
ok(/data-action="leg-view" data-view="simple" aria-pressed="true"/.test(T), 'Simple pressed on a phone until the reader picks');

console.log('\n-- 4. the styles --');
const phone = (/\n@media \(max-width:640px\) \{\n {2}\.pk-th \{[\s\S]*?\n\}\n/.exec(css) || [''])[0];
ok(/\n\.pk-help \{ display:none; \}\n/.test(css) && phone.length > 0, 'the "?" hides wider than a phone');
ok(/\.pk-today:not\(\.help-open\) \.pk-hlp \{ display:none; \}/.test(phone), 'on a phone the lines wait behind it');
ok(/\.pk-th \{ display:flex; flex-wrap:wrap; align-items:center;/.test(phone) && /\.pk-th \.pk-h2 \{ flex:1 1 auto; font-size:18px; \}/.test(phone) && /\.pk-th \.pk-tt \{ flex:1 1 100%; \}/.test(phone),
  'the heading and its buttons share a line, which wraps at 320; the lines under them take the width');
ok(/\.pk-th \{ display:grid; grid-template-columns:minmax\(0,1fr\) auto; grid-template-areas:"h ctl" "tt ctl";/.test(css), 'wider, the lines sit under the heading and the buttons beside both, as before');
ok(/\.pk-chip \{ min-height:44px;/.test(css) && /\.pk-chip\.on \{ border-color:var\(--accentFill\); background:var\(--tintAccent\); color:var\(--accent\); \}/.test(css), 'sport buttons 44px, the pressed one gold');
ok(/\.pk-help \{ display:inline-flex;[^}]*width:46px; height:46px;/.test(phone) && /\.pk-today \.pk-seg \.pk-sz \{ flex:none; width:44px;/.test(phone), 'the "?" 46px, the size buttons 44px wide');
ok(/\.pk-th \.pk-view, \.pk-today \.pk-seg \{ gap:0; border:1px solid var\(--border\); border-radius:10px; overflow:hidden; \}/.test(phone)
  && /\.pk-th \.pk-vw:focus-visible, \.pk-today \.pk-seg \.pk-sz:focus-visible \{ outline-offset:-2px; \}/.test(phone), 'Simple / Detailed and the sizes as one control each, their focus ring inside');
ok(/\.pk-today \.pk-tool\.pk-size \{ flex:1 1 100%; display:flex; align-items:center; gap:10px; \}/.test(phone) && /\.pk-szn, \.pk-szb \{ display:block; \}/.test(phone)
  && /\.pk-szk \{ position:absolute; width:1px; height:1px; overflow:hidden; clip:rect\(0 0 0 0\); white-space:nowrap; \}/.test(phone),
  'the break-even beside the buttons in two lines, "Entry size" for screen readers only');
const narrow = (/\n@media \(max-width:369px\) \{\n[\s\S]*?\n\}\n/.exec(css) || [''])[0];
ok(/\.pk-today \.pk-tool\.pk-size \{ display:block; \}/.test(narrow) && /\.pk-today \.pk-seg \.pk-sz \{ flex:1 1 0; width:auto; \}/.test(narrow)
  && /\.pk-szk \{ position:static; width:auto; height:auto; overflow:visible; clip:auto; white-space:normal; \}/.test(narrow),
  'under 370, where those two lines don\'t fit, the label goes back above the buttons whole, and the buttons share the width');

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
