// Calm tags and room on a phone (2026-12-09). The owner: "how can we make the page look more 'cool'?
// more aesthetic? user friendly?", then "yes, mock up 1 and 2" and, after the before/after page,
// "yes, ship it". What has to hold:
//   - a leg card's tags read as one line, dots between, no tinted pills; the light theme's tinted
//     .tc-wait is outranked, so a warning is coloured text, not a box
//   - colour only for meaning: a warning in the text's colour behind a ⚠ (caution until 2026-12-11, the
//     owner's canvas redesign), a lower gap dim, teal for a gap that helps, gold (accent) for
//     "Today's best moneyline"
//   - on a phone (640px and narrower) the card's top is a grid: face and name with the star in the
//     corner, the game line across, the price chip beside the chance, the tags under; the best-leg
//     card the same without a star
//   - the star stays a 36px target there; desktop keeps the old columns (no grid areas outside the
//     phone query)
//   - the markup the rules rely on: tags are spans straight inside .lc-tags, and .lc-what holds
//     the name, game line, chip and tags
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const css = read('style.css'), src = read('app.js');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const body = (sel, from = css) => {
  const at = from.indexOf(sel + ' {');
  return at < 0 ? null : from.slice(at, from.indexOf('}', at) + 1);
};

console.log('-- tags as one line --');
const span = body('.lc-tags > span, [data-theme] .lc-tags > span');
ok(!!span && /display:inline/.test(span) && /background:none/.test(span) && /border:0/.test(span) && /padding:0/.test(span),
  'each tag inline, no box, no tint, in either theme');
ok(/\.lc-tags \{ display:block;[^}]*font-size:13px/.test(css), 'the tags a block of text at 13px (typefloor holds)');
// A dot leading a wrapped line read as a stray bullet at 320px (page check 2026-12-09): the dot
// ends a tag, and the line breaks at the space after it.
ok(/\.lc-tags > span:not\(:last-child\)::after \{ content:"·";/.test(css) && !/\.lc-tags > span \+ span::before/.test(css), 'a dot ends each tag but the last, so a wrapped line never starts with one');
ok(/\.lc-tags > \.tc-wait \{ color:var\(--text\); \}/.test(css) && /\.lc-tags > \.tc-gap\.lower \{ color:var\(--textDim\); \}/.test(css) && /\.tc-wait::before \{ content:'\\26A0/.test(css), 'a warning in the text\'s colour with its ⚠, a lower gap dim');
ok(/\.lc-tags > \.tc-gap \{ color:var\(--positive\); \}/.test(css), 'a helping gap in teal');
ok(/\.lc-tags > \.lc-bestml \{ color:var\(--accent\); font-weight:700; \}/.test(css), "today's best moneyline in gold, bold");

console.log('\n-- room on a phone --');
const phone = (/@media \(max-width:640px\) \{\n  \.lc-top \{ grid-template-columns:auto minmax\(0, 1fr\) auto[ ;][\s\S]*?\n\}/.exec(css) || [''])[0];
ok(!!phone, 'a 640px query lays the card top out as a grid');
ok(/grid-template-areas:"face name name star" "game game game game" "chip chip pct pct" "tags tags tags tags"/.test(phone), 'face, name and star; game across; chip beside chance; tags under');
// The star's own 36px column, the chance across it and the one before (2026-12-10): in one shared
// column the chance set its width, and at 320px "Timberwolves" broke mid-word.
ok(/\.lc-top \{ grid-template-columns:auto minmax\(0, 1fr\) auto 36px;/.test(phone), "the star's column 36px, so the chance doesn't narrow the name");
ok(/\.lc-top > \.lc-what \{ display:contents; \}/.test(phone), "the text's own box gives way so its parts take the grid");
ok(/\.lc-top > \.lc-star \{ grid-area:star;[^}]*justify-self:end; width:36px; height:36px;/.test(phone), 'the star in the corner, 36px');
ok(/\.lc-top > \.lc-p \{ grid-area:pct; display:flex;/.test(phone), 'the chance on one line beside the chip');
ok(/\.lc-best \.lc-top \{[^}]*grid-template-areas:"face bn bn" "face bp bp" "chip chip pct" "tags tags tags"/.test(phone), 'the best-leg card the same, no star');
const outside = css.replace(phone, '');
ok(!/\.lc-top[^{]*\{[^}]*grid-template-areas/.test(outside), 'no grid areas outside the phone query: desktop keeps its columns');

console.log('\n-- the markup the rules rely on --');
ok(src.includes('`<span class="lc-tags">${(out ? injTags : tags).join(\' \')}</span>`') && src.includes('`<span class="lc-tags">${tags.join(\' \')}</span>`'),
  "a card's tags are spans straight inside .lc-tags");
ok(/<div class="lc-what"><span class="lc-name">/.test(src) && /<span class="lc-game">/.test(src) && /<div class="lc-what"><b class="lc-bn">/.test(src),
  'the name, game line, chip and tags sit in .lc-what');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
