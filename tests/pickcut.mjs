// A long pick name on a folded moneyline row ends in "…" on a phone (2026-12-04 page check).
//
// On a phone (≤640px) a folded moneyline row keeps its pick on one line (white-space:nowrap)
// beside the price, the chance and the edge. The cell was cut to its grid column but the name
// was not: in headless Edge on Dec 4, soccer's "Borussia Monchengladbach" ran 61px past its cell
// over "+700 FD" at 390 and over "11.2%" at 320, and NFL's "Buccaneers" touched its price at 320.
// The owner: "fold it in with step 4 and ship it". What has to hold:
//   - the folded row's pick cuts with overflow:hidden and text-overflow:ellipsis, and its grid
//     cell can shrink under the name (min-width:0), or the ellipsis never shows
//   - every board's pick is built by ctxPick, which carries the whole name as the title
//   - where the row shows a nickname or a code, the title is the club's full name: NFL rows pick
//     by code (NYG), the NBA and NHL tabs show nicknames; soccer shows the selection whole
// A font can't be measured here; the shipped change was measured in headless Edge.
//
// Real data: the recorded board reads of Nov 11 (tests/fixtures/nfl-board-20261111.json,
// nba-board-20261111.json, nhl-board-20261111.json, soccer-board-all-20261111.json).
import fs from 'node:fs';
import path from 'node:path';

const BOARD = path.join(import.meta.dirname, '..');
const fx = (n) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', n), 'utf8'));
let fail = 0;
const ok = (c, m) => { console.log(`  ${c ? 'PASS' : 'FAIL'}  ${m}`); if (!c) fail++; };
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');

// The body of a function or a parenthesised call, by matching brackets from `at`.
function balanced(src, at, open) {
  let depth = 0;
  for (let i = src.indexOf(open, at); i < src.length; i++) {
    const c = src[i];
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') { depth--; if (depth === 0) return src.slice(at, i + 1); }
  }
  throw new Error('unbalanced from ' + at);
}
const fn = (name) => { const at = app.indexOf(`function ${name}(`); if (at < 0) throw new Error(`app.js has no ${name}`); return balanced(app, at, '{'); };

console.log('-- the phone rule --');
const phone = (() => { const at = css.indexOf('@media (max-width:640px)'); return at < 0 ? '' : css.slice(at); })();
const rule = (sel) => { const i = phone.indexOf(sel + ' {'); return i < 0 ? null : phone.slice(i, phone.indexOf('}', i)); };
const pick = rule('.board.view-moneyline .board-row:not(.expanded) .ctx-pick');
ok(pick && /white-space:\s*nowrap/.test(pick), 'a folded moneyline row keeps its pick on one line');
ok(pick && /overflow:\s*hidden/.test(pick) && /text-overflow:\s*ellipsis/.test(pick), `and a name longer than its cell ends in "…" (${pick ? pick.replace(/^[^{]*\{\s*/, '').trim() : 'no rule'})`);
const cell = (() => { const i = css.indexOf('.board-row > span:not([class]) {'); return i < 0 ? '' : css.slice(i, css.indexOf('}', i)); })();
ok(/grid-area:\s*pick/.test(cell) && /min-width:\s*0/.test(cell), 'the pick cell can shrink under the name (min-width:0), so the cut shows');

console.log('-- one builder, with the whole name --');
const literal = (app.match(/class="ctx-pick"/g) || []).length;
ok(literal === 1, `the pick span is written once, in ctxPick (${literal} in app.js)`);
let ctxPick;
try { ctxPick = new Function('esc', fn('esc') + '\n' + fn('ctxPick') + '\nreturn ctxPick;')(); } catch (e) { ok(false, `ctxPick lifts out of app.js (${e.message})`); }
if (ctxPick) {
  ok(ctxPick('Raptors', 'Toronto Raptors') === '<span class="ctx-pick" title="Toronto Raptors">Raptors</span>', 'a nickname row carries the full name as its title');
  ok(ctxPick('Brighton & Hove Albion') === '<span class="ctx-pick" title="Brighton &amp; Hove Albion">Brighton &amp; Hove Albion</span>', 'a whole name is its own title, escaped');
}

// Each board's ctxPick(...) call, run on a recorded game: [shown, title].
function callIn(name) {
  const body = fn(name), at = body.indexOf('ctxPick(');
  if (at < 0) return null;
  return balanced(body, at + 'ctxPick'.length, '(').slice(1, -1);
}
const run = (args, vars) => new Function(...Object.keys(vars), `return [${args}];`)(...Object.values(vars));
const shown = (pair) => (pair[1] === undefined ? pair[0] : pair[1]);

console.log('-- NFL: a code on the row, the club in the title --');
const nflG = fx('nfl-board-20261111.json').games.find((g) => g.pickTeam);
const nflArgs = callIn('nflRow');
ok(nflArgs, 'the NFL row builds its pick with ctxPick');
if (nflArgs) {
  const r = run(nflArgs, { g: nflG, nick: (t) => `nick(${t})` });
  ok(r[0] === `nick(${nflG.pickTeam})` && shown(r) === nflG.homeFull, `${nflG.pickTeam}: shows its nickname, title "${shown(r)}" (want "${nflG.homeFull}")`);
}

console.log('-- NBA and NHL tabs: a nickname on the row, the club in the title --');
const tabArgs = callIn('mlTabRow');
ok(tabArgs, 'the NBA/NHL row builds its pick with ctxPick');
for (const f of ['nba-board-20261111.json', 'nhl-board-20261111.json']) {
  const g = fx(f).games.find((x) => x.pickSide);
  if (!tabArgs || !g) continue;
  const side = g.pickSide, want = side === 'home' ? g.home : g.away;
  const r = run(tabArgs, { g, side, nick: (t) => `nick(${t})` });
  ok(r[0] === `nick(${want})` && shown(r) === want, `${f.split('-')[0].toUpperCase()} ${g.away} @ ${g.home}: title "${shown(r)}" (want "${want}")`);
}

console.log('-- soccer: the selection whole --');
const socArgs = callIn('soccerRow');
ok(socArgs, 'the soccer row builds its pick with ctxPick');
if (socArgs) {
  const g = fx('soccer-board-all-20261111.json').games.filter((x) => x.lead).sort((a, b) => b.lead.selection.length - a.lead.selection.length)[0];
  const r = run(socArgs, { lead: g.lead });
  ok(r[0] === g.lead.selection && shown(r) === g.lead.selection, `the longest on the read, "${g.lead.selection}", shown and titled whole`);
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
