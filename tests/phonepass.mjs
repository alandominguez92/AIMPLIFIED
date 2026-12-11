// The phone pass (2026-12-11, the owner's canvas redesign, rollout step 6; redesign-spec.md), checked
// at 390px and 320px in the local preview:
//   - Picks opens with its jump menu, not 44px of space over it
//   - "The site's own entries today": the title beside its ▸, the note on its own line under it
//   - at 360px and under, a Simple row's name and game take the row's width beside the chance; the
//     pick's box and the star go under them, then the takeaways
//   - at 360px and under, a props row has a 32px face and less padding, so a long name breaks at a
//     hyphen, not mid-word
//   - a warning chip that wraps keeps a box's corners, not a pill's
//   - the legal links take a thumb
// Run: node tests/phonepass.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const css = fs.readFileSync(path.join(root, 'style.css'), 'utf8').replace(/\r\n/g, '\n');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const blocks = (q) => [...css.matchAll(new RegExp(`@media \\(${q.replace(/[()]/g, '\\$&')}\\) \\{\\n([\\s\\S]*?)\\n\\}`, 'g'))].map((m) => m[1]).join('\n');
const phone = blocks('max-width:900px'), narrow = blocks('max-width:360px');

ok(/#picksBoard \{ padding-top:12px; \}/.test(phone), 'Picks opens with its jump menu on a phone');
ok(/footer a \{ display:inline-block; padding:10px 0; \}/.test(phone), 'the legal links take a thumb');
ok(/\.pk-site > summary \.tc-title \{ flex:1 1 0; min-width:0; \}/.test(css) && /\.pk-site-k \{ flex-basis:100%; padding-left:22px; \}/.test(phone),
  "the site's entries: the title beside its ▸, the note under it");
ok(/\.gr-in \{ grid-template-columns:minmax\(0, 1fr\) 48px; grid-template-areas:"pl ch" "pk st" "tk tk";/.test(narrow), 'a Simple row at 360px: name beside the chance, the box and star under, then the takeaways');
ok(/\.gr-who > \.lc-bestml \{ white-space:nowrap; \}/.test(narrow), '"Today\'s best moneyline" on one line');
ok(/\.sp-tap\.sp-hs > \.hs \{ --hs-size:32px; \}/.test(narrow) && /\.sp-row \.tc-leg \{ padding-left:10px; padding-right:10px; \}/.test(narrow), 'a props row at 360px: a 32px face, less padding');
ok(/\.tc-wait \{[^}]*border-radius:10px;/.test(css) && /\.sp-flag \{[^}]*border-radius:10px;/.test(css), 'a chip that wraps keeps a box\'s corners');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
