// The games strip and the jump menu over Picks (2026-12-11, the owner's canvas redesign, rollout
// step 4; redesign-spec.md):
//   - the day's games of the sport shown, in start-time order, a button each with its count of
//     legs, "All games" first; a tap shows that game's legs alone (state.legGame); the strip
//     shows from two games up
//   - a game's name is the matchup part of its leg's sub line
//   - the jump menu: one button a section in the page's order, each in its section's colour, a
//     section not on the page hiding its button; it stays under the sports bar as the page scrolls
// Run: node tests/gamestrip.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js');
const css = read('style.css');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const lift = (name) => {
  const at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  const end = src.indexOf('};\n', at);
  return src.slice(at, end + 2);
};

console.log('-- a game\'s name --');
const label = new Function(lift('pickGameLabel') + '\nreturn pickGameLabel;')();
ok(label({ sub: 'Pistons @ Celtics' }) === 'Pistons @ Celtics', 'a moneyline\'s sub line is the matchup');
ok(label({ sub: 'NBA · CHI @ ORL · 4:10 PM' }) === 'CHI @ ORL', 'the matchup part of a longer sub line');
ok(label({ sub: 'Arsenal v Chelsea · EPL' }) === 'Arsenal v Chelsea', 'a soccer match, "v"');
ok(label({ sub: '', sport: 'ufc' }) === 'ufc', 'no sub line: the sport');

console.log('\n-- the strip --');
const rp = src.slice(src.indexOf('  function renderPicks() {'), src.indexOf('  function picksAnimate('));
ok(/const games = \[\.\.\.gameOf\.values\(\)\]\.sort\(\(a, b\) => a\.at - b\.at/.test(rp), 'the games in start-time order');
// Every sport since the Picks refresh (2026-12-12) took the sport buttons off; within the sport shown before.
ok(/const shown = \(x\) => game === 'all' \|\| pickGameKey\(x\) === game;/.test(rp), 'a game picked shows its legs alone');
ok(/const game = games\.some\(\(g\) => g\.k === state\.legGame\) \? state\.legGame : 'all';/.test(rp), 'a game no longer on the strip falls back to all of them');
// The board's first button, "Every game / All · 10 legs", since 2026-12-12 (rfTopHtml); "All games" before.
const top = src.slice(src.indexOf('  function rfTopHtml('), src.indexOf('  function renderPicks() {'));
ok(/const strip = games\.length > 1 \?/.test(top) && /gb\('all', 'Every game', `All · \$\{nAll\} leg\$\{nAll === 1 \? '' : 's'\}`\)/.test(top), 'from two games up, "Every game" first');
ok(/case 'leg-game': state\.legGame = target\.dataset\.game \|\| 'all'; renderPicks\(\); break;/.test(src), 'a tap redraws the list for that game');

console.log('\n-- the jump menu --');
const jumps = /const PICK_JUMPS = (\[[\s\S]*?\]\]);/.exec(src);
const J = jumps ? new Function(`return ${jumps[1]};`)() : [];
// The board's seven since the Picks refresh (2026-12-12); Today's legs, Moneylines, Edge bets, Soccer props, Last night, Record before.
ok(J.map((j) => j[1]).join(',') === 'Last night,Best leg,Legs,Hot players,Moneylines,Edge bets,Record', 'one button a section, in the page\'s order');
ok(J.every((j) => ['legs', 'ml', 'price', 'hot', 'rec'].includes(j[2])) && /\.pk-jd\.jd-hot \{ background:var\(--secHot\); \}/.test(css) && /\.pk-jd\.jd-ml \{ background:var\(--secMl\); \}/.test(css), 'each in its section\'s colour');
ok(/const jumps = \(\) => \{ for \(const b of grid\.querySelectorAll\('\.pk-jl'\)\) b\.hidden = !pickJumpTarget\(grid, b\.dataset\.to\); \};/.test(rp) && (rp.match(/\n\s+jumps\(\);/g) || []).length === 2, 'a section not on the page hides its button, with legs or without');
ok(/\.pk-jump \{ position:sticky; top:calc\(var\(--hdrH\) \+ var\(--sportsH\)\);/.test(css), 'it stays under the sports bar');
ok(/scroll-margin-top:calc\(var\(--hdrH\) \+ var\(--sportsH\) \+ 64px\)/.test(css), 'a section it jumps to lands clear of the bars');
ok(/if \(to\.tagName === 'DETAILS'\) to\.open = true;/.test(src) && /prefers-reduced-motion: reduce/.test(src), 'a folded section opens; no smooth scroll for reduced motion');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
