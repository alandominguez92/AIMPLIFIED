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
ok(/const shown = \(x\) => inSport\(x\) && \(game === 'all' \|\| pickGameKey\(x\) === game\);/.test(rp), 'a game picked shows its legs alone, within the sport shown');
ok(/const game = games\.some\(\(g\) => g\.k === state\.legGame\) \? state\.legGame : 'all';/.test(rp), 'a game no longer on the strip falls back to all of them');
ok(/const strip = games\.length > 1 \?/.test(rp) && /gameBtn\('all', 'Every game', 'All games'/.test(rp), 'from two games up, "All games" first');
ok(/case 'leg-game': state\.legGame = target\.dataset\.game \|\| 'all'; renderPicks\(\); break;/.test(src), 'a tap redraws the list for that game');

console.log('\n-- the jump menu --');
const jumps = /const PICK_JUMPS = (\[[\s\S]*?\]\]);/.exec(src);
const J = jumps ? new Function(`return ${jumps[1]};`)() : [];
ok(J.map((j) => j[1]).join(',') === 'Last night,Best leg,Today’s legs,Hot players,Moneylines,Edge bets,Soccer props,Record', 'one button a section, in the page\'s order (step 7\'s)');
ok(J.every((j) => ['legs', 'ml', 'price', 'props', 'rec', 'hot'].includes(j[2])) && /\.pk-jd\.jd-ml \{ background:var\(--secMl\); \}/.test(css), 'each in its section\'s colour');
ok((rp.match(/for \(const b of grid\.querySelectorAll\('\.pk-jl'\)\) b\.hidden = !pickJumpTarget\(grid, b\.dataset\.to\);/g) || []).length === 2, 'a section not on the page hides its button, with legs or without');
ok(/\.pk-jump \{ position:sticky; top:calc\(var\(--hdrH\) \+ var\(--sportsH\)\);/.test(css), 'it stays under the sports bar');
ok(/scroll-margin-top:calc\(var\(--hdrH\) \+ var\(--sportsH\) \+ 64px\)/.test(css), 'a section it jumps to lands clear of the bars');
ok(/if \(to\.tagName === 'DETAILS'\) to\.open = true;/.test(src) && /prefers-reduced-motion: reduce/.test(src), 'a folded section opens; no smooth scroll for reduced motion');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
