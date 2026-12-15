// Men's college basketball, the moneyline tab (2026-12-14, the owner: "yes spend the credit and build
// the moneyline tab"):
//   1. ESPN's scoreboard read as the worker reads it: school, short name, code, record, rank
//   2. each odds-feed game found on ESPN's board by both teams (cbbFind): exact names, a school the
//      two feeds name differently, a neutral court the feeds orient differently, no match off-time
//   3. the grader: wins and losses by the row's side, a game not on the board left ungraded
//   4. each team's last five from the finished days the HIST tick keeps
//   5. the board: ESPN's names, marks, records and ranks on the moneyline read's games
//   6. the tab: the game card, the favorites, the record tiles
//   7. off Picks: no Picks kind for a 'cbb' row; the tab, the route and the marks wired in
//   8. the favorites strip: the top five at 75%+, the rest behind "Show all"
//
// Real reads (and, since the first live read, the Odds API's names: section 2): ESPN's site.api D1 scoreboards of Dec 13 (36 finals) and Dec 14, 2026 (16 to play),
// read 00:37 PT Dec 14, and DraftKings' moneylines for the Dec 14 games from ESPN's core odds feed
// (10 of 16 priced). The Odds API's own college payload has not been read yet: the Worker holds the
// key, so its first read is the deploy's. Its shape is the NBA's (h2hGames, tested there); what can
// differ is the school names, which is what section 2 covers.
//
//   node tests/cbbboard.mjs
import fs from 'node:fs';
import path from 'node:path';

process.env.TZ = 'America/Los_Angeles';
const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const W = read('worker.js'), A = read('app.js'), css = read('style.css'), html = read('index.html');
const DONE = JSON.parse(read('tests/fixtures/cbb-espn-20261213.json')).events;
const NEXT = JSON.parse(read('tests/fixtures/cbb-espn-20261214.json')).events;
const DK = JSON.parse(read('tests/fixtures/cbb-dk-20261214.json'));
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function liftFrom(src, name, indent) {
  let at = src.indexOf(`\n${indent}function ${name}(`);
  if (at < 0) at = src.indexOf(`\n${indent}async function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`\n${indent}const ${name} =`);
  if (at < 0) throw new Error(`no ${name}`);
  at++;
  if (isConst) return src.slice(at, src.indexOf(';\n', at) + 1);
  let depth = 0;
  for (let i = src.indexOf('{', src.indexOf(')', at)); i < src.length; i++) {
    if (src[i] === '{') depth++;
    else if (src[i] === '}' && --depth === 0) return src.slice(at, i + 1);
  }
  return null;
}
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, ' ').trim();

// ---- the worker's pieces ----
const ptDateOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const cache = new Map();
const loadFeedCache = async (db, k) => (cache.has(k) ? { present: true, data: cache.get(k) } : { present: false });
const saveFeedCache = async (db, k, v) => { cache.set(k, v); };
let espnDays = {};
const fetchStub = async (url) => {
  const ymd = (String(url).match(/dates=(\d{8})/) || [])[1];
  if (!espnDays[ymd]) return { ok: false, status: 404, json: async () => ({}) };
  return { ok: true, status: 200, json: async () => ({ events: espnDays[ymd] }) };
};
let K;
try {
  const names = ['cbbInSeason', 'cbbWords', 'cbbSideScore', 'cbbEvent', 'cbbFind', 'cbbEspnDay', 'cbbYmd', 'cbbEspnDaysOf', 'cbbDaysTick', 'cbbLastFive', 'cbbBoardData', 'cbbGradeRows'];
  K = new Function('ptDateOf', 'loadFeedCache', 'saveFeedCache', 'fetch', 'h2hBoardData', 'cbbSlate', 'gmBand', 'UFC_FETCH',
    "const ESPN_CBB_SB = 'https://x/sb'; const CBB_DAYS_BACK = 28; const CBB_ML = { sport: 'cbb' };\n"
    + names.map((n) => liftFrom(W, n, '')).join('\n') + `\nreturn { ${names.join(', ')} };`)(
    ptDateOf, loadFeedCache, saveFeedCache, fetchStub,
    async () => ({ games: JSON.parse(JSON.stringify(BOARD)), asOf: '2026-12-14T08:30:00.000Z' }),
    async () => NEXT.map((e) => K.cbbEvent(e)).filter(Boolean),
    (g, lo, hi) => { const b = g.filter((r) => r.win_prob >= lo && r.win_prob < hi); return { n: b.length, record: `${b.filter((r) => r.result === 'win').length}–${b.filter((r) => r.result !== 'win').length}`, expected: b.length ? b.reduce((x, r) => x + r.win_prob, 0) / b.length : null }; },
    {});
} catch (e) { console.log(`  FAIL  the college basketball code lifts out of worker.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }

console.log('\n-- 1. ESPN\'s scoreboard --');
const done = DONE.map(K.cbbEvent), next = NEXT.map(K.cbbEvent);
ok(done.length === 36 && done.every((e) => e && e.final && e.home.score != null) && next.every((e) => e && !e.final), 'Dec 13: 36 finals with scores; Dec 14: 16 still to play');
const sh = next.find((e) => e.home.name === 'Sacred Heart Pioneers');
ok(sh && sh.home.short === 'Sacred Heart' && sh.home.rec === '4-6' && sh.home.rank === null && /^\d+$/.test(sh.home.id), `Sacred Heart: short name, record 4-6, unranked (ESPN's 99 dropped), id ${sh && sh.home.id}`);
const ranked = [...done, ...next].flatMap((e) => [e.home, e.away]).filter((t) => t.rank);
ok(ranked.every((t) => t.rank >= 1 && t.rank <= 25), `${ranked.length} ranked teams, every rank 1-25 (${ranked.slice(0, 3).map((t) => `${t.rank} ${t.short}`).join(', ')})`);

console.log('\n-- 2. finding a game on ESPN\'s board --');
const same = done.filter((e) => { const f = K.cbbFind(done, e.home.name, e.away.name, e.date); return f && f.ev === e && !f.flip; }).length;
ok(same === 36, `each of the 36 finals found by its own two names, the right way round (${same})`);
// The odds feed's name for a school can be another word for it ("Connecticut" for ESPN's "UConn"): its
// nickname, the other team's name and the start find it, among every game of the day.
const renamed = done.filter((e) => { const nick = e.home.name.split(' ').pop(); const f = K.cbbFind(done, `Othername ${nick}`, e.away.name, e.date); return f && f.ev === e; }).length;
ok(renamed === 36, `a home school named differently, by its nickname, the opponent and the start: ${renamed} of 36`);
ok(K.cbbSideScore('Connecticut Huskies', 'UConn Huskies') === 1 && K.cbbSideScore("St. John's Red Storm", "St John's Red Storm") === 2
  && K.cbbSideScore('Saint Mary\'s Gaels', "Saint Mary's Gaels") === 2 && K.cbbSideScore('Kansas Jayhawks', 'Kansas State Wildcats') === 0
  && K.cbbSideScore('Miami Hurricanes', 'Miami (OH) RedHawks') === 0 && K.cbbSideScore('Michigan St Spartans', 'Michigan State Spartans') === 2,
  'names: Connecticut/UConn by nickname, St./Saint and State/St made one, Kansas not Kansas State, Miami not Miami (OH)');
const e0 = done[0];
const flip = K.cbbFind(done, e0.away.name, e0.home.name, e0.date);
ok(flip && flip.ev === e0 && flip.flip, `a neutral court the feeds orient differently: found, flipped (${e0.away.short} v ${e0.home.short})`);
const late = new Date(Date.parse(e0.date) + 5 * 3600e3).toISOString();
ok(K.cbbFind(done, `Othername ${e0.home.name.split(' ').pop()}`, e0.away.name, late) === null && !!K.cbbFind(done, e0.home.name, e0.away.name, late),
  'five hours off: a nickname-only match is refused; both full names still find it');
ok(K.cbbFind(done, 'Nowhere Narwhals', 'Elsewhere Eels', e0.date) === null, 'two schools not playing: nothing found');
// The Odds API's own names (2026-12-14): the first live read, 1 AM PT, 11 games, as /api/cbb-board
// served it (tests/fixtures/cbb-board-live-20261214.json). The feed shortens schools its own way --
// "Tenn-Martin Skyhawks" (ESPN's UT Martin), "Northwestern St Demons", "N Colorado Bears" -- and each
// was matched in production; ESPN's Dec 14 board, read 37 minutes earlier, must find the same games.
const LIVE = JSON.parse(read('tests/fixtures/cbb-board-live-20261214.json')).games;
// One of them is a neutral court the feeds orient differently: the odds feed's "McNeese @ Santa Clara" is
// ESPN's Santa Clara at McNeese, neutral site -- found flipped, as the live board drew it (Santa Clara home).
const flipped = (g) => g.home === 'Santa Clara Broncos';
const byOdds = LIVE.map((g) => { const f = K.cbbFind(next, g.home, g.away, g.commence); return f && f.ev.id === g.espnId && f.flip === flipped(g) && (!f.flip || f.ev.neutral) ? 1 : 0; });
ok(LIVE.length === 11 && byOdds.every(Boolean), `the odds feed's own names, all 11 found on ESPN's board, the McNeese game flipped at its neutral court and no other (${byOdds.reduce((a, b) => a + b, 0)} of ${LIVE.length})`);
const sc = LIVE.find(flipped);
ok(sc && sc.homeShort === 'Santa Clara' && sc.awayShort === 'McNeese' && sc.neutral === true, 'the live board kept the odds feed\'s sides: Santa Clara home, McNeese away, marked neutral');
const tm = LIVE.find((g) => g.home === 'Tenn-Martin Skyhawks');
ok(tm && K.cbbSideScore(tm.home, 'UT Martin Skyhawks') === 1 && K.cbbSideScore(tm.away, 'Northwestern State Demons') === 2, '"Tenn-Martin" is UT Martin by nickname; "Northwestern St" is Northwestern State by name');
ok(new Set(LIVE.map((g) => g.fairSrc)).size === 3 && LIVE.filter((g) => g.fairSrc === 'pinnacle').length === 4, 'and the first read says Pinnacle posts college games: 4 on Pinnacle alone, 5 on 3-4 sharp books, 2 with none yet');

console.log('\n-- 3. the grader --');
espnDays = { 20261213: DONE, 20261214: NEXT };
const stmts = [];
const env = { DB: { prepare: (q) => ({ bind: (...a) => { stmts.push(a); return a; } }) } };
const rows = done.slice(0, 6).map((e, i) => ({ sport: 'cbb', date: '2026-12-13', game_id: `odds${i}`, market: 'h2h', home: e.home.name, away: e.away.name, commence: e.date, side: i % 2 ? 'away' : 'home' }));
rows.push({ sport: 'cbb', date: '2026-12-13', game_id: 'oddsX', market: 'h2h', home: 'Nowhere Narwhals', away: 'Elsewhere Eels', commence: e0.date, side: 'home' });
const out = { graded: 0, unmatched: [] };
await K.cbbGradeRows(env, rows, false, out);
const want = rows.slice(0, 6).map((r, i) => { const e = done[i]; const w = e.home.score > e.away.score ? 'home' : 'away'; return w === r.side ? 'win' : 'loss'; });
ok(out.graded === 6 && stmts.length === 6 && stmts.every((s, i) => s[0] === want[i] && s[1] === done[i].home.score && s[2] === done[i].away.score && s[3] === 'cbb' && s[5] === `odds${i}`),
  `six rows graded by their side from the finals (${stmts.map((s) => s[0]).join(', ')})`);
ok(out.unmatched.length === 1 && /Narwhals/.test(out.unmatched[0]), 'a game not on the board stays ungraded, listed');

console.log('\n-- 4. each team\'s last five --');
cache.clear();
espnDays = { 20261213: DONE };
const now = Date.parse('2026-12-14T09:00:00Z');
const tick = await K.cbbDaysTick({ DB: {} }, now);
ok(tick && tick.read === 2 && cache.get('cbb_day:20261213').games.length === 36 && cache.get('cbb_day:20261213').done && !cache.has('cbb_day:20261212'),
  'the tick keeps Dec 13: 36 finals, the day done; ESPN failing on Dec 12 stops it there, nothing kept');
const t0 = done[0];
const l5 = await K.cbbLastFive({ DB: {} }, [t0.home.id, t0.away.id], now);
const h0 = l5[t0.home.id] && l5[t0.home.id][0];
ok(done.some((e) => !e.home.logo || !e.away.logo) && done.some((e) => e.home.logo), `ESPN's mark known per school (${done.flatMap((e) => [e.home, e.away]).filter((t) => !t.logo).length} of 72 without one on Dec 13)`);
ok(h0 && h0.r === (t0.home.score > t0.away.score ? 'W' : 'L') && h0.s === `${t0.home.score}-${t0.away.score}` && h0.o === t0.away.ab && h0.oid === t0.away.id && h0.h === true,
  `${t0.home.short}'s last game: ${h0 && `${h0.r} ${h0.s} v ${h0.o}`}`);

console.log('\n-- 5. the board --');
const amp = (a) => (a < 0 ? -a / (-a + 100) : 100 / (a + 100));
var BOARD = DK.filter((g) => g.homePrice != null).map((g) => {
  const h = amp(g.homePrice), a = amp(g.awayPrice), f = Math.round(h / (h + a) * 1000) / 10;
  return { id: 'odds-' + g.espnId, league: 'reg', commence: g.commence.replace('Z', ':00Z'), home: g.home, away: g.away, homePrice: g.homePrice, awayPrice: g.awayPrice, homeBook: 'draftkings', awayBook: 'draftkings',
    homeFair: f, awayFair: Math.round((100 - f) * 10) / 10, pickSide: f >= 50 ? 'home' : 'away', fairSrc: 'pinnacle', sharpN: 1 };
});
const B = await K.cbbBoardData({ DB: { prepare: () => ({ all: async () => ({ results: [{ sport: 'cbb', market: 'h2h', win_prob: 80, result: 'win' }, { sport: 'cbb', market: 'h2h', win_prob: 70, result: 'loss' }, { sport: 'cbb', market: 'h2h', win_prob: 77, result: null }] }) }) } });
const matched = B.games.filter((g) => g.espnId && g.homeLogo && g.awayLogo);
ok(B.games.length === 10 && matched.length === 10, `the 10 priced games found on ESPN's board, each with both marks (${matched.length})`);
const g1 = B.games.find((g) => g.home === 'Sacred Heart Pioneers');
ok(g1 && g1.homeShort === 'Sacred Heart' && g1.homeRec === '4-6' && g1.homeLogo === `ncaa/500/${g1.homeId}.png` && Array.isArray(g1.homeLast), `Sacred Heart's row: short name, 4-6, mark ${g1 && g1.homeLogo}`);
ok(B.record && B.record.logged === 3 && B.record.pending === 1 && B.record.byBand['75+'].n === 1 && B.record.byBand['65-75'].n === 1, 'the record: 3 logged, 1 pending, one graded at 75%+ and one at 65-75%');
ok(/not on Picks/.test(B.note) && typeof B.inSeason === 'boolean', 'the note says it is not on Picks; the board says whether it is the season');

console.log('\n-- 6. the tab --');
const avatarHtml = (o) => `<span class="hs" data-logo="${o.logo || ''}">${esc(o.name)}</span>`;
const rfAm = (n) => (n > 0 ? '+' + n : '−' + Math.abs(n));
const bkLabel = (k) => ({ draftkings: 'DK', fanduel: 'FD' }[k] || k);
const nbTime = () => '8:00 AM';
const rfHead = (id, title, sec, help) => `<h2>${title}</h2><span>${help}</span>`;
let T;
try {
  T = new Function('esc', 'avatarHtml', 'rfAm', 'bkLabel', 'nbTime', 'rfHead', ['CBB_BAR', 'cbbName', 'cbbL5Html', 'cbbFavOf', 'cbbSrc', 'cbbTeamHtml', 'cbbGameHtml', 'cbbRecHtml'].map((n) => liftFrom(A, n, '  ')).join('\n')
    + '\nreturn { cbbName, cbbL5Html, cbbFavOf, cbbGameHtml, cbbRecHtml };')(esc, avatarHtml, rfAm, bkLabel, nbTime, rfHead);
} catch (e) { console.log(`  FAIL  the tab lifts out of app.js (${e.message})`); fail++; }
if (T) {
  const card = T.cbbGameHtml(g1);
  console.log(`        ${text(card)}`);
  const fav = T.cbbFavOf(g1);
  ok(fav && fav.side === 'away' && /Queens/.test(fav.name) && fav.fair > 60, `the favorite: ${fav && `${fav.name} ${fav.fair}%`}`);
  ok(/class="cb-t fav"/.test(card) && /Sacred Heart/.test(text(card)) && /4-6/.test(text(card)) && /−225/.test(text(card)) && /\+184/.test(text(card)) && /Pinnacle/.test(text(card)),
    'the card: both schools, the record, both prices, the favorite marked, where fair comes from');
  const l5h = T.cbbL5Html([{ r: 'W', s: '80-70', o: 'AAA', oid: '1', h: true }, { r: 'L', s: '60-70', o: 'BBB', oid: '2', h: false }]);
  ok(/aria-label="Last 2, oldest first: L @ BBB, W v AAA"/.test(l5h) && /ncaa\/500\/2\.png[\s\S]*ncaa\/500\/1\.png/.test(l5h), 'last five: oldest first, W/L over each opponent\'s mark');
  ok(!/ncaa\/500\/9\.png/.test(T.cbbL5Html([{ r: 'W', s: '90-40', o: 'SMLL', oid: '9', ol: false, h: true }])), 'an opponent ESPN has no mark for shows its initials, no broken image');
  const recT = text(T.cbbRecHtml(B));
  console.log(`        ${recT}`);
  ok(/75%\+ 1 of 1 shown 80%/.test(recT) && /65–75% 0 of 1 shown 70%/.test(recT) && /1,495 of 1,724/.test(recT) && /off Picks for now/.test(recT), 'the record tiles and the 2025-26 replay line');
}

console.log('\n-- 7. off Picks, and wired in --');
const kind = new Function(liftFrom(W, 'gmPickKind', '').replace(/^const gmPickKind =/, 'return'))();
ok(kind({ sport: 'cbb', market: 'h2h', league: 'reg' }) === null && kind({ sport: 'nba', market: 'h2h', league: 'reg' }) === 'nba_ml', 'a college row has no Picks kind (an NBA one still does)');
ok(/'\/api\/cbb-board'/.test(W.slice(W.indexOf('const API_ROUTES'), W.indexOf(']);', W.indexOf('const API_ROUTES')))) && /p === '\/api\/cbb-board'/.test(W), 'the route is listed and answered');
ok(/cbbMaybeIngest\(d1Env\(env, 'cbbMaybeIngest'\)\)/.test(W) && /lolTick, cbbDaysTick, socHotTick,/.test(W) && /'ufc','cbb'\) AND result IS NULL AND date = \?/.test(W), 'the cron reads it, the HIST tick keeps the days, tonight\'s grading takes it');
ok(/cbbFind[\s\S]{0,40}cbb: async/.test(W) || /cbb: async \(\) => \{[\s\S]{0,400}cbb_board:reg/.test(W), 'the tab count reads the moneyline snapshot');
ok(/data-sport="cbb"[\s\S]{0,700}<span>NCAAB<\/span>/.test(html) && /<section id="cbbBoard" hidden>[\s\S]*id="cbbGrid"/.test(html), 'the NCAAB tab and its board in the page');
ok(/HASH_SPORTS = \[[^\]]*'cbb'/.test(A) && /cbb: \(\) => refreshCbb\(\)/.test(A) && /\(nba\|nfl\|nhl\|soccer\|countries\|ncaa\)/.test(A), 'the app: its hash, its read every five minutes, ESPN\'s ncaa marks');
ok(/#lolGrid, #cbbGrid \{ display:flex;/.test(css) && /#lolBoard \.sec-head h2, #cbbBoard \.sec-head h2 \{/.test(css), 'the board takes the other boards\' title and section spacing');
ok(/\.cb-t \{[^}]*grid-template-areas:"av n pr f" "av l l l"/.test(css) && /@media \(max-width:900px\) \{ \.cb-gs \{ grid-template-columns:minmax\(0, 1fr\)/.test(css), 'the styles: last five under the name, one card a row on a phone');

console.log('\n-- 8. the favorites strip: the top five, the rest behind a tap (2026-12-15) --');
let S;
try {
  S = new Function('esc', 'rfAm', 'bkLabel', 'nbTime', ['CBB_BAR', 'CBB_FAV_TOP', 'cbbFavStripHtml'].map((n) => liftFrom(A, n, '  ')).join('\n')
    + '\nreturn { CBB_FAV_TOP, cbbFavStripHtml };')(esc, rfAm, bkLabel, nbTime);
} catch (e) { console.log(`  FAIL  the strip lifts out of app.js (${e.message})`); fail++; }
if (S) {
  const fav = (i, fair) => ({ name: `School ${i}`, opp: `Opp ${i}`, price: -1000 - i, book: 'draftkings', fair, g: { commence: '2026-12-16T00:00:00Z' } });
  const sixteen = Array.from({ length: 16 }, (_, i) => fav(i + 1, 98 - i));
  const tiles = (h) => (h.match(/class="uf-st uf-fav"/g) || []).length;
  const cut = S.cbbFavStripHtml(sixteen, [], false);
  ok(S.CBB_FAV_TOP === 5 && tiles(cut) === 5 && /School 1</.test(cut) && /School 5</.test(cut) && !/School 6</.test(cut), `16 favorites: the top five shown (${tiles(cut)})`);
  ok(/data-action="cbb-fav-all" aria-expanded="false">Show all 16 ▾</.test(cut), 'a "Show all 16" button under them');
  const all = S.cbbFavStripHtml(sixteen, [], true);
  ok(tiles(all) === 16 && /aria-expanded="true">Show the top 5 ▴</.test(all), 'opened: all 16, and a button back to the top five');
  const five = S.cbbFavStripHtml(sixteen.slice(0, 5), [fav(9, 60)], false);
  ok(tiles(five) === 5 && !/cbb-fav-all/.test(five), 'five or fewer: all shown, no button');
  const none = S.cbbFavStripHtml([], [fav(9, 70)], false);
  ok(tiles(none) === 0 && /No favorite at 75%\+ on this slate: the closest is School 9 at 70%/.test(none) && S.cbbFavStripHtml([], [], false) === '', 'none at 75%+: the closest named; no games: no strip');
}
ok(/case 'cbb-fav-all': state\.cbbFavAll = !state\.cbbFavAll; renderCbb\(\); break;/.test(A) && /const strip = cbbFavStripHtml\(on, under, !!state\.cbbFavAll\);/.test(A), 'the button toggles the strip and redraws the tab');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASS');
process.exit(fail ? 1 : 0);
