// "Leans first / Most over" on every tab with Hot players (2026-12-18, the owner: "add the lean
// first/Most over to NBA, NHL, NFL and other sports where hot and cold shows").
//   - the worker puts PrizePicks' last number on the NHL's and NFL's runs (hotWithLastLine), from the
//     props cards' form row, by the card's name for the stat; none where PrizePicks posted none
//   - the NHL and NFL tabs: "n of 10 / Over x", the reason line, "Soft teams first / Most over"
//   - the NBA tab: the same switch as Picks, Cold "Fewest over"; soccer as it was
//   - one choice for every tab, kept
//
// Read on the live answers of Dec 18, 2026 at 22:46 UTC (2:46 PM PT): /api/hot-players?sport=nhl and
// ?sport=nfl as they came, and /api/nhl-props and /api/nfl-props cut to those players' id and `last`.
//
//   node tests/hotsort.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), wsrc = read('worker.js'), css = read('style.css');
const HOT = { nhl: JSON.parse(read('tests/fixtures/hot-nhl-20261218.json')).hot, nfl: JSON.parse(read('tests/fixtures/hot-nfl-20261218.json')).hot };
const PROPS = { nhl: JSON.parse(read('tests/fixtures/nhlprops-last-20261218.json')), nfl: JSON.parse(read('tests/fixtures/nflprops-last-20261218.json')) };
const NOW = Date.parse('2026-12-18T22:46:00Z');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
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
function liftFrom(text, name, indent) {
  let at = text.indexOf(`${indent}function ${name}(`);
  if (at < 0) at = text.indexOf(`${indent}async function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = text.indexOf(`${indent}const ${name} =`);
  if (at < 0) throw new Error(`no ${name}`);
  return closeFrom(text, at, isConst);
}
const lift = (n) => liftFrom(src, n, '  ');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();

console.log('\n-- 1. the worker: PrizePicks\' last number on the NHL\'s and NFL\'s runs --');
let W;
try {
  W = new Function(['ptDateOf', 'HOT_LAST_LINE', 'hotWithLastLine', 'HIST_PROP_SHARP', 'PP_PROP_BOOKS', 'histMain', 'ppPropQuotes', 'ppPropDk', 'ppNewest'].map((n) => liftFrom(wsrc, n, '')).join('\n')
    + '\nreturn { HOT_LAST_LINE, hotWithLastLine, HIST_PROP_SHARP, PP_PROP_BOOKS, ppPropQuotes, ppPropDk, ppNewest };')();
} catch (e) { console.log(`  FAIL  the worker's pieces lift out (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
const lastOf = (s) => new Map(PROPS[s].players.filter((x) => x.last).map((x) => [String(x.id), x.last]));
const withLines = (s) => ({ ...HOT[s], players: HOT[s].players.map((p) => W.hotWithLastLine(p, lastOf(s), W.HOT_LAST_LINE[s])) });
const L = { nhl: withLines('nhl'), nfl: withLines('nfl') };
const count = (h) => { let n = 0, w = 0; h.players.forEach((p) => p.markets.forEach((m) => { n++; if (m.lastLine) w++; })); return [w, n]; };
ok(count(L.nhl).join() === '13,35' && count(L.nfl).join() === '14,24', `13 of the NHL's 35 runs, 14 of the NFL's 24 get a number (${count(L.nhl).join(' of ')}, ${count(L.nfl).join(' of ')})`);
const sten = L.nhl.players.find((p) => p.name === 'Ivar Stenberg').markets[0];
ok(sten.market === 'pts' && JSON.stringify(sten.lastLine) === JSON.stringify({ l: 0.5, d: '2026-12-16', cleared: 10 }), 'Stenberg: points, PrizePicks\' 0.5 of Dec 16, all ten over it');
const bry = L.nfl.players.find((p) => p.name === 'Pat Bryant'), bm = (k) => bry.markets.find((m) => m.market === k);
ok(bm('rec_yds').lastLine && bm('rec_yds').lastLine.l === 36.5 && bm('rec_yds').lastLine.cleared === bm('rec_yds').last10.filter((v) => v > 36.5).length, `Bryant: receiving yards over 36.5, ${bm('rec_yds').lastLine.cleared} of his ${bm('rec_yds').last10.length}`);
ok(!bm('rush_rec_yds').lastLine && W.HOT_LAST_LINE.nfl.rush_rec_yds === 'rush_rec', 'rush + receiving read as the card\'s "rush_rec", none posted: no number, never another stat\'s');
const hits = L.nhl.players.flatMap((p) => p.markets).filter((m) => m.market === 'hits' || m.market === 'blocks');
const cars = L.nfl.players.flatMap((p) => p.markets).filter((m) => m.market === 'car');
ok(hits.length && hits.every((m) => !m.lastLine) && cars.length && cars.every((m) => !m.lastLine), 'NHL hits and blocks, NFL carries: PrizePicks posted none, none put on');
ok(W.hotWithLastLine(HOT.nhl.players[0], null, {}) === HOT.nhl.players[0] && W.hotWithLastLine(HOT.nhl.players[0], new Map(), {}) === HOT.nhl.players[0], 'no form row, the player as he was');
const route = liftFrom(wsrc, 'hotPlayersRoute', '');
ok(/const lastOf = HOT_LAST_LINE\[sport\] && coming\.length \? await hotLastLines\(env\.DB, sport\) : null;/.test(route) && /hotWithLastLine\(\{ \.\.\.p, commence: hotFeedStart\(p, events, sport\) \}, lastOf, HOT_LAST_LINE\[sport\], todayOf\)/.test(route)
  && /loadFeedCache\(db, PP_PROP_FORM \+ sport\)/.test(liftFrom(wsrc, 'hotLastLines', '')) && !('nba' in W.HOT_LAST_LINE) && !('soccer' in W.HOT_LAST_LINE),
  '/api/hot-players reads the form row for the NHL and NFL only, a saved row: no credits');

console.log('\n-- 1b. today\'s number first, DraftKings beside it (2026-12-18) --');
// The owner: Brooks' card said Dec 16's 19.5 while PrizePicks had 22.5. A run whose game the props card
// has read takes that read, its time and DraftKings' line; the last posted number only where none is.
const sp0 = HOT.nhl.players.find((p) => p.name === 'Ivar Stenberg'), gday = new Date(Date.parse(sp0.commence) - 8 * 3600e3).toISOString().slice(0, 10);
const todayNhl = new Map([[`${sp0.id}|pts`, { l: 1.5, at: '2026-12-19T22:10:00.000Z', dk: 1.5, date: gday }]]);
const st2 = W.hotWithLastLine(sp0, lastOf('nhl'), W.HOT_LAST_LINE.nhl, todayNhl).markets[0];
ok(st2.line === 1.5 && st2.lineAt === '2026-12-19T22:10:00.000Z' && st2.dk === 1.5 && st2.cleared === sp0.markets[0].last10.filter((v) => v > 1.5).length && !st2.lastLine,
  `Stenberg read today at 1.5: that number, its time, DK 1.5, ${st2.cleared} of 10, no "Dec 16's"`);
const st3 = W.hotWithLastLine(sp0, lastOf('nhl'), W.HOT_LAST_LINE.nhl, new Map([[`${sp0.id}|pts`, { l: 1.5, at: null, dk: null, date: '2026-12-01' }]])).markets[0];
ok(st3.line == null && st3.lastLine && st3.lastLine.l === 0.5, 'a read for another day is not his game\'s: the last posted number as before');
ok(W.ppNewest({ l: 19.5, at: '2026-12-18T04:00:00Z' }, { l: 22.5, at: '2026-12-18T21:15:26Z' }, null).l === 22.5
  && W.ppNewest({ l: 22.5, at: '2026-12-18T21:15:26Z' }, { l: 23.5, at: '2026-12-18T23:40:00Z' }).l === 23.5
  && W.ppNewest({ l: 20.5, at: null }, { l: 22.5, at: '2026-12-18T21:15:26Z' }).l === 22.5 && W.ppNewest({ l: 20.5, at: null }).l === 20.5 && W.ppNewest(null, { l: null }) === null,
  'the newest read wins; one with a time beats one without; none, none');
const LEGS = JSON.parse(read('tests/fixtures/nbapp-legs-dk-20261218.json')).legs;
const dkOf = (l) => W.ppPropDk(W.ppPropQuotes(l.bookUnders));
ok(LEGS.filter((l) => Array.isArray(l.dk_ou)).every((l) => dkOf(l) === l.dk_ou[0]) && LEGS.some((l) => l.dk_ou == null && dkOf(l) == null),
  `DraftKings' line out of the log's real quotes, as the log's own dk_ou has it (${LEGS.map((l) => `${l.player.split(' ').pop()} ${l.market} ${dkOf(l)}`).join(', ')})`);
ok(W.PP_PROP_BOOKS.includes('draftkings') && W.PP_PROP_BOOKS.length <= 10 && !W.HIST_PROP_SHARP.includes('draftkings'),
  `the props read asks ${W.PP_PROP_BOOKS.length} named books, ten or fewer: one region, the same credits; DraftKings in no sharp chance`);
ok(/dk: ppPropDk\(l\.q\)/.test(wsrc) && /dk_point = COALESCE\(excluded\.dk_point, dk_point\)/.test(wsrc) && /addColumns\(db, 'pp_props', \[\['dk_point', 'REAL'\]\]\)/.test(wsrc), 'kept on the props card\'s row as dk_point');
ok(/const GRADE_CRON = '4-59\/5 \* \* \* \*';/.test(wsrc) && /"4-59\/5 \* \* \* \*"/.test(read('wrangler.toml')) && !/4-59\/10/.test(read('wrangler.toml')), 'today\'s games graded every five minutes (free score feeds)');

console.log('\n-- 2. the NHL and NFL tabs --');
let F;
try {
  F = new Function('state', 'esc', 'rfChip', 'nbTime', 'avatarHtml', 'nbaCardInjTag', 'nbGameOfTeam', 'coldPlayers', 'nbColdHtml',
    'let nbSp = "nhl";\n'
    + ['nbaNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'nhlNick', 'nbNick', 'HOT_LEAGUE', 'NBA_HOT_MK', 'NBA_HOT_ALLOW', 'NBA_HOT_EARLY_THIN', 'NBA_HOT_EARLY_LAND', 'NBA_HOT_TOP',
      'SOC_HOT_REPLAYED', 'injOut', 'outLast', 'rfHead', 'hotColdSw', 'nbaHotOrd', 'hotAvg', 'nbHotMk', 'nbHotCardHtml', 'nbHotHtml', 'nbaHotRead', 'oppRowHtml', 'PP_BREAK_EVEN',
      'coldDay', 'rfNum', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'hcWhy', 'hcAlso', 'hcAlsoHtml', 'hcOld', 'hcByCount', 'hcSortSw'].map(lift).join('\n')
    + '\nconst allowLately = () => ""; // the recent rank (tests/topfoot.mjs has the real one)'
    + '\nreturn { nbHotHtml, setSp: (s) => { nbSp = s; } };');
} catch (e) { console.log(`  FAIL  the tab's Hot section lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
const RealDate = Date;
const tab = (sp, st) => {
  const A = F({ hot: { nhl: L.nhl, nfl: L.nfl }, ...st }, esc, (k, t) => `<span class="rf-chip rf-${k}">${esc(t)}</span>`, () => '4:10 PM', () => '', () => '', () => null, () => [], () => '');
  A.setSp(sp);
  return A.nbHotHtml('all', []);
};
const cardsOf = (h) => h.split('<article class="nb-hc">').slice(1);
const nameOf = (c) => (c.match(/<h3>([^<]*)<\/h3>/) || [])[1];
const countOf = (c) => { const m = c.match(/<div class="nb-ht nb-hit"><b(?: class="old")?>(\d+) of (\d+)<\/b>/); return m ? +m[1] / +m[2] : null; };

const N0 = tab('nhl', {}), nc0 = cardsOf(N0);
ok(/data-action="hot-sort" data-by="lean" aria-pressed="true">Soft teams first<\/button>/.test(N0) && /data-by="count" aria-pressed="false">Most over<\/button>/.test(N0) && !/Leans first/.test(N0),
  'NHL: "Soft teams first" pressed, "Most over" beside it (no lean tested, so no "Leans first")');
ok(nameOf(nc0[0]) === 'Ivar Stenberg' && nc0[0].includes('<div class="nb-ht nb-hit"><b class="old">10 of 10</b><span>Over 0.5</span><i class="nb-hdk"><span>Posted Dec 16</span> · <span>not read today yet</span></i></div>'),
  'Stenberg first as before: "10 of 10 / Over 0.5", greyed, "Posted Dec 16 · not read today yet" (2026-12-20)');
ok(text(nc0[0]).includes("11 straight above his average (0.8 now) · PP's last 0.5 (Dec 16) sits 0.3 lower"), 'and why: "11 straight above his average (0.8 now) · PP\'s last 0.5 (Dec 16) sits 0.3 lower"');
ok((nc0[0].match(/<b class="u">/g) || []).length === 10 && /No side shown · not tested in the NHL/.test(nc0[0]), 'the ten boxes over 0.5 lit; still no side');
const noNum = nc0.find((c) => countOf(c) == null);
ok(noNum && !/nb-hit/.test(noNum) && /straight above his average/.test(text(noNum)) && !/PP's/.test(text(noNum)), `no number posted (${nameOf(noNum)}): no count tile, the run alone`);
const N1 = tab('nhl', { rfHotSort: 'count' }), nc1 = cardsOf(N1), v1 = nc1.map(countOf);
const nn = v1.indexOf(null), num1 = nn < 0 ? v1 : v1.slice(0, nn);
ok(/data-by="count" aria-pressed="true">Most over/.test(N1) && nc1.length === 5 && num1.length >= 3 && num1.every((v, i) => i === 0 || v <= v1[i - 1]),
  `Most over: the top five by count (${nc1.map((c) => `${nameOf(c)} ${(c.match(/nb-hit"><b>([^<]*)/) || [])[1] || '-'}`).join(', ')})`);
ok(nameOf(nc1[1]) === 'Mattias Ekholm' && /Show every run \(33 players\) ▾/.test(N1), 'Ekholm (9 of 10) second, a team not soft still counted; the rest behind the button');
const N2 = tab('nhl', { rfHotSort: 'count', hotAll: { nhl: true } }), v2 = cardsOf(N2).map(countOf), f2 = v2.indexOf(null);
ok(v2.length === 33 && f2 > 0 && v2.slice(f2).every((v) => v == null) && /Show the top 5 ▴/.test(N2), `opened: all 33, the ${v2.length - f2} with no number last, "Show the top 5"`);

const F0 = tab('nfl', {}), fc0 = cardsOf(F0);
ok(/Soft teams first/.test(F0) && nameOf(fc0[0]) === 'Rome Odunze' && fc0[0].includes('<b class="old">8 of 10</b><span>Over 3.5</span><i class="nb-hdk"><span>Posted Dec 13</span>') && /too few NFL runs/.test(fc0[0]), 'NFL: Odunze "8 of 10 / Over 3.5", posted Dec 13, still no side');
const fb = fc0.find((c) => nameOf(c) === 'Pat Bryant');
ok(fb && text(fb).includes("7 straight above his last-season average (25.2) · PP's last 36.5 (Dec 13) sits 11.3 higher"), 'Bryant\'s run is against last season\'s average, so the line says so');
const F1 = cardsOf(tab('nfl', { rfHotSort: 'count' }));
ok(nameOf(F1[0]) === 'Kyle Pitts Sr.' && countOf(F1[0]) === 0.9, 'Most over: Pitts, 9 of 10, first');

const withToday = { ...L.nhl, players: L.nhl.players.map((p) => (p.id === sp0.id ? W.hotWithLastLine(p, lastOf('nhl'), W.HOT_LAST_LINE.nhl, todayNhl) : p)) };
const T0 = cardsOf(F({ hot: { nhl: withToday } }, esc, () => '', () => '4:10 PM', () => '', () => '', () => null, () => [], () => '').nbHotHtml('all', [])), t0 = T0.find((c) => nameOf(c) === 'Ivar Stenberg');
ok(t0 && new RegExp(`<b>${st2.cleared} of 10</b><span>Over 1\\.5</span><i class="nb-hdk"><span>DK 1\\.5</span> · <span>read \\d{1,2}:\\d{2}\\s?[AP]M</span></i>`).test(t0) && !/Dec 16/.test(t0),
  `read today: "Over 1.5", "DK 1.5 · read …" under it, no date (${(t0.match(/nb-hdk">([^<]*)/) || [])[1]})`);
ok(/\.rf-hdk span, \.nb-hdk span \{ display:inline; white-space:nowrap; font:inherit; text-transform:none; color:inherit; \}/.test(css) && !/\.rf-hdk, \.nb-hdk \{[^}]*nowrap/.test(css) && /rf-hdk">\$\{hcAlsoHtml\(also\)\}/.test(lift('rfHotRunCardHtml')),
  'Picks\' corner the same; each piece kept whole, the line free to break between them (2026-12-20: "DK 233.5 · read 12:00 AM" ran past an NFL tile at 375)');

console.log('\n-- 3. soccer, the NBA tab, the wiring --');
const soc = { ...L.nhl, players: [] };
const S = F({ hot: { soccer: soc } }, esc, () => '', () => '', () => '', () => '', () => null, () => [], () => '');
S.setSp('soccer');
ok(!/hot-sort/.test(S.nbHotHtml('all', [])), 'soccer: no switch (no number on its cards)');
ok(/coldN \? hotColdSw\('nba', 'hot', n, coldN\) : ''\}\$\{hcSortSw\('hot', nhl \|\| nfl \? 'Soft teams first' : 'Leans first'\)\}/.test(lift('nbHotHtml')), 'the NBA tab: "Leans first / Most over" beside Hot and Cold');
ok(/hcSortSw\('cold'\)/.test(lift('nbColdHtml')) && /state\.rfHotSort === 'count' \? hcByCount\(all\.filter\(inGame\), coldCount, -1\)/.test(lift('nbColdHtml')) && /hcWhy\('below', m, ln\)/.test(lift('nbColdCardHtml')),
  'its Cold: "Fewest over", the count rising, the reason line on each card');
ok(/case 'hot-sort': \{[\s\S]{0,300}if \(state\.sport === 'picks'\) renderPicks\(\); else if \(state\.sport === 'nba'\) renderNba\(\); else if \(state\.sport === 'nhl'\) renderNhl\(\); else if \(state\.sport === 'nfl'\) renderNfl\(\);/.test(src),
  'one choice for every tab: the switch re-draws the tab it is on');
ok(/\.cd-sort \.pk-sz \{ flex:0 0 auto; \}/.test(css), '"Soft teams first" its own width, not clipped sharing half');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
