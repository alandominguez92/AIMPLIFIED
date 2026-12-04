// No wrapping grid has a minimum column wider than a 320 phone (2026-11-29 phone check).
//
// At 320 wide the page's column is 288px (16px a side). Track Record's two cards side by side,
// .tr-two, were repeat(auto-fit, minmax(320px, 1fr)): one 320px column in 288px, so the page laid
// out 336 wide and scrolled sideways on the closing-line and what-would-change-our-mind cards.
// Every phone under 352 wide had it; 360 and up did not. min(100%, 320px), as .pod-cols already
// does, keeps the two side by side where they fit and lets one column shrink to the phone. Measured
// in the browser after the change: Track Record lays out 320 wide at 320 with nothing past the
// edge, and the two cards still share a row at 1280. A font can't be measured here, so this holds
// the rule: an auto-fit or auto-fill minimum wider than 288px must be written min(100%, …).
import fs from 'node:fs';
import path from 'node:path';

const BOARD = path.join(import.meta.dirname, '..');
let fail = 0;
const ok = (c, m) => { console.log(`  ${c ? 'PASS' : 'FAIL'}  ${m}`); if (!c) fail++; };

const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const PHONE_COL = 288;   // 320 less 16px a side

// Each wrapping grid's minimum: repeat(auto-fit|auto-fill, minmax(<min>, …)), with its selector.
const grids = [];
for (const m of css.matchAll(/([^{}]+)\{[^{}]*grid-template-columns:\s*repeat\(\s*auto-(?:fit|fill)\s*,\s*minmax\(\s*((?:min\([^)]*\))|[^,]+?)\s*,/g)) {
  grids.push({ sel: m[1].trim().split('\n').pop().trim(), min: m[2].replace(/\s+/g, ' ') });
}
// Seven since 2026-12-01: the leg card's tiles (two grids) became For and Against, two set columns.
ok(grids.length >= 7, `found the page's wrapping grids (${grids.length})`);
const tooWide = grids.filter((g) => { const px = /^(\d+(?:\.\d+)?)px$/.exec(g.min); return px && Number(px[1]) > PHONE_COL; });
ok(!tooWide.length, `no bare minimum wider than ${PHONE_COL}px (${tooWide.map((g) => `${g.sel} ${g.min}`).join('; ') || 'none'})`);
const tr = grids.find((g) => g.sel === '.tr-two');
ok(tr && /^min\(100%, ?320px\)$/.test(tr.min), `Track Record's two cards: min(100%, 320px) (${tr ? tr.min : 'not found'})`);
const pod = grids.find((g) => g.sel === '.pod-cols');
ok(pod && /^min\(100%, ?320px\)$/.test(pod.min), `and Picks of the day's columns, the same way (${pod ? pod.min : 'not found'})`);

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
