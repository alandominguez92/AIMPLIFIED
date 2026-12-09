// Team form, the last six meetings and points a game (2026-12-06, the owner's "yes, add both after
// the NFL build"): the meetings run back past this season into last season's, and each club's points
// (the NHL's goals) for and against a game, the season's and the last five's.
//
// What has to hold:
//   - last season as ESPN numbers it: in December 2026 the NBA's and the NHL's 2026 (2025-26), the
//     NFL's 2025; the NFL's stays 2025 through its playoffs, the NBA's turns over in July
//   - last season's games kept once though both clubs' schedules have them, regular season and
//     playoffs, the playoffs marked, away and home the right way round, OT and shootouts marked
//   - the read is on HIST_CRON's tick, one league a tick, no user agent, ?season=&seasontype=2 and 3
//     a club; most clubs refused: nothing saved and nothing asked again inside the hour; a saved
//     league isn't read again for a week
//   - the route sends last season's meetings of the clubs that play soon, and none before the read
//   - the page: the last six newest first, last season's with its year, playoffs marked, who leads
//     and this season's split; one meeting; none; without last season's read, this season's as before
//   - Scored and Allowed: the season's and the last five's a game, before the game shown, the NHL's
//     to two places
//
// Real data: last season's schedules of the six clubs tests/teamform.mjs reads, regular season and
// playoffs, read from ESPN on Dec 6 2026 ~12 AM Pacific and trimmed the same way
// (tests/fixtures/espn-sched-prev-20261206.json), and that test's own fixtures for this season.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
const TEAMS = { nba: read('espn-teams-nba-20261205.json'), nhl: read('espn-teams-nhl-20261205.json'), nfl: read('espn-teams-nfl-20261205.json') };
const SCHED = { nba: { BOS: read('espn-sched-nba-bos-20261205.json'), DET: read('espn-sched-nba-det-20261205.json') },
  nhl: { FLA: read('espn-sched-nhl-fla-20261205.json'), MTL: read('espn-sched-nhl-mtl-20261205.json') },
  nfl: { GB: read('espn-sched-nfl-gb-20261205.json'), LAR: read('espn-sched-nfl-lar-20261205.json') } };
const PREV = read('espn-sched-prev-20261206.json');
const RealDate = Date;
let NOW = RealDate.parse('2026-12-06T05:45:00Z');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- the Worker ---------------------------------------------------------------------------------
const worker = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const wlift = (name) => { const fn = worker.indexOf(`\nfunction ${name}(`) >= 0 ? worker.indexOf(`\nfunction ${name}(`) : worker.indexOf(`\nasync function ${name}(`);
  if (fn >= 0) { let d = 0; for (let i = worker.indexOf('{', fn); i < worker.length; i++) { if (worker[i] === '{') d++; else if (worker[i] === '}' && --d === 0) return worker.slice(fn + 1, i + 1); } }
  const at = worker.search(new RegExp(`\\n(const|let) ${name} =`));
  if (at < 0) throw new Error(`worker.js has no ${name}`);
  let d = 0;
  for (let i = at + 1; i < worker.length; i++) { const c = worker[i]; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === ';' && d === 0) return worker.slice(at + 1, i + 1); } };
let W;
try {
  W = new Function(['TEAM_FORM', 'TEAM_FORM_AHEAD_MS', 'TEAM_FORM_LANES', 'TEAM_FORM_PREV_EVERY_MS', 'TEAM_FORM_PREV_LEASE_MS', 'ESPN_SITE_V2', 'teamFormClubs', 'teamFormOf',
    'teamFormPrevSeason', 'teamFormPrevKey', 'teamFormMeetings', 'teamFormPrevTick', 'teamFormPrevFor', 'ensureFeedCacheSchema', 'claimFeedRefresh', 'saveFeedCache', 'loadFeedCache'].map(wlift).join('\n')
    + '\nreturn { teamFormClubs, teamFormOf, teamFormPrevSeason, teamFormPrevKey, teamFormMeetings, teamFormPrevTick, teamFormPrevFor, loadFeedCache };')();
} catch (e) { console.log(`  FAIL  last season's meetings lift out of worker.js (${e.message})`); process.exit(1); }

console.log("-- last season, as ESPN numbers it --");
const at = (iso) => RealDate.parse(iso);
ok(W.teamFormPrevSeason('nba', NOW) === 2026 && W.teamFormPrevSeason('nhl', NOW) === 2026 && W.teamFormPrevSeason('nfl', NOW) === 2025,
  'Dec 6 2026: the NBA\'s and the NHL\'s 2026, the NFL\'s 2025');
ok(PREV.nba.BOS.reg.events[0].date.startsWith('2025-10') && PREV.nba.BOS.reg.events.at(-1).date.startsWith('2026-04') && PREV.nhl.FLA.reg.events[0].date.startsWith('2025-10')
  && PREV.nfl.GB.reg.events[0].date.startsWith('2025-09') && PREV.nfl.GB.reg.events.at(-1).date.startsWith('2026-01'),
  'and ESPN agrees: its NBA and NHL 2026 ran Oct 2025 to Apr 2026, its NFL 2025 Sep 2025 to Jan 2026');
ok(W.teamFormPrevSeason('nfl', at('2027-02-10T00:00:00Z')) === 2025 && W.teamFormPrevSeason('nfl', at('2027-03-10T00:00:00Z')) === 2026
  && W.teamFormPrevSeason('nba', at('2027-06-10T00:00:00Z')) === 2026 && W.teamFormPrevSeason('nba', at('2027-07-10T00:00:00Z')) === 2027,
  'the NFL\'s last season is still 2025 at its Super Bowl, 2026 from March; the NBA\'s turns over in July');
ok(W.teamFormPrevKey('nba', NOW) === 'team_form_prev:nba:2026' && W.teamFormPrevKey('nfl', NOW) === 'team_form_prev:nfl:2025', 'a row a league and season');

console.log("\n-- last season's games, each once --");
const clubs = Object.fromEntries(Object.keys(TEAMS).map((s) => [s, W.teamFormClubs(TEAMS[s])]));
const codes = Object.fromEntries(Object.keys(clubs).map((s) => [s, new Map(clubs[s].map((c) => [c.id, c.ab]))]));
const readsOf = (s, cm = codes[s]) => Object.values(PREV[s]).filter((x) => x && x.reg).flatMap((x) => [['reg', 0], ['po', 1]].map(([k, po]) => { const f = W.teamFormOf(x[k], NOW, cm); return { ab: f.ab, games: f.games, po }; }));
const meet = Object.fromEntries(Object.keys(TEAMS).map((s) => [s, W.teamFormMeetings(readsOf(s))]));
// ESPN's own count: the events of the two schedules, by id, finished with both scores.
const uniq = (s) => { const ids = new Set(); for (const x of Object.values(PREV[s])) if (x && x.reg) for (const f of [x.reg, x.po]) for (const e of f.events) {
  const c = e.competitions[0]; if (c.status.type.completed && c.competitors.every((y) => y.score && typeof y.score.value === 'number')) ids.add(e.id); } return ids.size; };
for (const s of ['nba', 'nhl', 'nfl']) ok(meet[s].length === uniq(s) && meet[s].every((g, i) => i === 0 || meet[s][i - 1][0] <= g[0]), `${s.toUpperCase()}: ${meet[s].length} games, ESPN's ${uniq(s)} by id across both clubs' schedules, oldest first`);
const pairOf = (s, x, y) => meet[s].filter((g) => (g[1] === x && g[2] === y) || (g[1] === y && g[2] === x));
const bd = pairOf('nba', 'BOS', 'DET');
console.log('  ' + bd.map((g) => g.join(' ')).join(' | '));
ok(same(bd, [['2025-10-26T19:30:00.000Z', 'BOS', 'DET', 113, 119, 0, 0], ['2025-11-26T22:00:00.000Z', 'DET', 'BOS', 114, 117, 0, 0],
  ['2025-12-16T00:00:00.000Z', 'DET', 'BOS', 112, 105, 0, 0], ['2026-01-20T01:00:00.000Z', 'BOS', 'DET', 103, 104, 0, 0]]),
  'the Celtics and the Pistons, four times, away first, the away side\'s score first (both schedules list them)');
const detPo = PREV.nba.DET.po.events.length;
ok(detPo === 14 && meet.nba.filter((g) => g[6] === 1 && (g[1] === 'DET' || g[2] === 'DET')).length === detPo && meet.nba.filter((g) => g[6] === 1).every((g) => g[0] >= '2026-04-18'),
  `the Pistons' ${detPo} playoff games marked as playoffs, none of the regular season`);
const fm = pairOf('nhl', 'FLA', 'MTL');
ok(same(fm.map((g) => [g[0].slice(0, 10), g[1], g[3], g[2], g[4], g[5]]), [['2025-12-31', 'MTL', 3, 'FLA', 2, 1], ['2026-01-09', 'FLA', 2, 'MTL', 6, 0], ['2026-04-07', 'FLA', 3, 'MTL', 4, 1]]),
  'the Panthers and the Canadiens: past regulation marked, ESPN\'s "Final/OT" and "Final/SO" alike');
ok(pairOf('nfl', 'GB', 'LAR').length === 0, 'the Packers and the Rams didn\'t meet last season');

// ---- the read, on HIST_CRON's tick ----------------------------------------------------------------
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: st.all(...a), meta: {} };
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const env = { DB };
// ESPN as recorded: each league's list, this season's schedules of the two clubs a league, and last
// season's of the same two; every other club refused. whole: the list of just those two, a league
// ESPN answers for whole.
let whole = false;
const only = (s) => ({ sports: [{ leagues: [{ teams: TEAMS[s].sports[0].leagues[0].teams.filter((t) => SCHED[s][t.team.abbreviation]) }] }] });
const asked = [];
globalThis.fetch = async (u, o) => {
  const url = String(u);
  asked.push({ url, ua: !!(o && o.headers && (o.headers['user-agent'] || o.headers['User-Agent'])) });
  const m = url.match(/^https:\/\/site\.api\.espn\.com\/apis\/site\/v2\/sports\/(basketball\/nba|hockey\/nhl|football\/nfl)\/teams(?:\/(\d+)\/schedule(?:\?season=(\d+)&seasontype=(\d))?)?$/);
  if (!m) return new Response('{}', { status: 404 });
  const s = { 'basketball/nba': 'nba', 'hockey/nhl': 'nhl', 'football/nfl': 'nfl' }[m[1]];
  if (!m[2]) return new Response(JSON.stringify(whole ? only(s) : TEAMS[s]), { status: 200 });
  if (!m[3]) { const f = Object.values(SCHED[s]).find((x) => x.team.id === m[2]); return f ? new Response(JSON.stringify(f), { status: 200 }) : new Response('{}', { status: 404 }); }
  const x = Object.values(PREV[s]).find((y) => y && y.reg && y.reg.team.id === m[2]);
  if (!x || Number(m[3]) !== PREV[s].season) return new Response('{}', { status: 404 });
  return new Response(JSON.stringify(m[4] === '3' ? x.po : x.reg), { status: 200 });
};
console.log("\n-- the read --");
const T0 = RealDate.parse('2026-11-26T12:00:00Z');
NOW = T0;
const r1 = await W.teamFormPrevTick(env);
const nbaAsked = asked.filter((a) => /basketball\/nba/.test(a.url));
ok(r1 && r1.sport === 'nba' && r1.read === 2 && nbaAsked.length === 61 && asked.length === 61 && asked.every((a) => !a.ua),
  `one league a tick, the NBA first: its list and 60 schedules asked, no user agent; 2 of 30 clubs answered (${JSON.stringify(r1)})`);
ok(nbaAsked.filter((a) => /\?season=2026&seasontype=2$/.test(a.url)).length === 30 && nbaAsked.filter((a) => /\?season=2026&seasontype=3$/.test(a.url)).length === 30,
  'each club\'s 2026 regular season and its playoffs');
ok(!(await W.loadFeedCache(DB, 'team_form_prev:nba:2026')).present, 'most clubs refused: nothing saved');
NOW += 2 * 60e3; const r2 = await W.teamFormPrevTick(env);
NOW += 2 * 60e3; const r3 = await W.teamFormPrevTick(env);
const n3 = asked.length;
NOW += 2 * 60e3; const r4 = await W.teamFormPrevTick(env);
ok(r2.sport === 'nhl' && r3.sport === 'nfl' && r4 === null && asked.length === n3 && asked.filter((a) => /football\/nfl/.test(a.url) && /season=2025&/.test(a.url)).length === 64,
  'the next ticks the NHL, then the NFL (its 2025); then nothing is asked: each league waits out its hour');
whole = true;
NOW = T0 + 61 * 60e3;
const s1 = await W.teamFormPrevTick(env); NOW += 2 * 60e3;
const s2 = await W.teamFormPrevTick(env); NOW += 2 * 60e3;
const s3 = await W.teamFormPrevTick(env); NOW += 2 * 60e3;
const n4 = asked.length;
const s4 = await W.teamFormPrevTick(env);
const rows = {};
for (const k of ['nba:2026', 'nhl:2026', 'nfl:2025']) rows[k.split(':')[0]] = (await W.loadFeedCache(DB, `team_form_prev:${k}`)).data;
console.log(`  ${JSON.stringify(s1)} ${JSON.stringify(s2)} ${JSON.stringify(s3)}`);
ok(s1.sport === 'nba' && s1.games === meet.nba.length && s2.sport === 'nhl' && s3.sport === 'nfl' && s4 === null && asked.length === n4,
  'an hour on, with every club answering, the three leagues are read a tick apart; then nothing is asked');
// Named by the list the tick read: here the two clubs', so a club off it keeps its schedule's code
// (the Canadiens' Utah games stay "UTA"); live, the whole list, as the route's (teamFormOf).
const codesOf = (s) => new Map(W.teamFormClubs(only(s)).map((c) => [c.id, c.ab]));
const meetTwo = Object.fromEntries(Object.keys(TEAMS).map((s) => [s, W.teamFormMeetings(readsOf(s, codesOf(s)))]));
ok(['nba', 'nhl', 'nfl'].every((s) => rows[s] && same(rows[s].games, meetTwo[s]) && rows[s].clubs === 2 && rows[s].of === 2) && rows.nba.season === 2026 && rows.nfl.season === 2025,
  'each league\'s row: its season, the clubs read, and the games as teamFormMeetings keeps them');
NOW = T0 + 6 * 86400e3;
const w6 = await W.teamFormPrevTick(env), n6 = asked.length;
NOW = T0 + 61 * 60e3 + 7 * 86400e3 + 60e3;
const w7 = await W.teamFormPrevTick(env);
ok(w6 === null && n6 === n4 && w7 && w7.sport === 'nba' && asked.length > n6, 'not read again inside the week; read again past it');
ok(/socExpectedTick, teamFormPrevTick\]\) await job\(d1Env\(env, job\.name \|\| 'hist-job'\)\)/.test(worker) && worker.indexOf("event.cron === HIST_CRON") < worker.indexOf('socExpectedTick, teamFormPrevTick]'),
  "it's the last of HIST_CRON's jobs (its own requests, not the five-minute tick's)");

// ---- the route ------------------------------------------------------------------------------------
console.log('\n-- /api/team-form --');
const mod = await import('data:text/javascript;base64,' + Buffer.from(worker).toString('base64'));
const get = async (u) => (await (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json());
NOW = RealDate.parse('2026-12-06T05:45:00Z');
const sq0 = new DatabaseSync(':memory:');
const DB0 = { prepare: (sql) => ({ sql, args: [], bind(...x) { this.args = x; return this; }, all: async function () { return { results: sq0.prepare(this.sql).all(...this.args.map(norm)), meta: {} }; },
  first: async function () { return sq0.prepare(this.sql).get(...this.args.map(norm)) || null; }, run: async function () { return { success: true, meta: { changes: Number(sq0.prepare(this.sql).run(...this.args.map(norm)).changes) } }; } }) };
const before = await (await mod.default.fetch(new Request('https://x/api/team-form?sport=nba'), { DB: DB0 }, { waitUntil: () => {} })).json();
ok(before.prev === null && before.teams.BOS, 'before last season is read: none');
const body = { nba: await get('/api/team-form?sport=nba'), nhl: await get('/api/team-form?sport=nhl'), nfl: await get('/api/team-form?sport=nfl') };
// The pairs that play from two days back to ten days on, from this season's schedules as read.
const soon = (s) => { const p = new Set(); for (const [ab, t] of Object.entries(body[s].teams)) for (const g of t.games) { const x = RealDate.parse(g[0]); if (x > NOW - 2 * 86400e3 && x < NOW + 10 * 86400e3) p.add([ab, g[1]].sort().join('|')); } return p; };
for (const s of ['nba', 'nhl', 'nfl']) {
  const p = soon(s), want = rows[s].games.filter((g) => p.has([g[1], g[2]].sort().join('|')));
  ok(body[s].prev && body[s].prev.season === rows[s].season && same(body[s].prev.games, want) && want.length < rows[s].games.length,
    `${s.toUpperCase()}: last season's meetings of the ${p.size} pairs that play soon (${want.length} of ${rows[s].games.length} games)`);
}
ok(pairOf('nba', 'BOS', 'DET').every((g) => body.nba.prev.games.some((x) => same(x, g))), 'the Celtics and the Pistons\' among them (they met Dec 5)');

// ---- the page -------------------------------------------------------------------------------------
const src = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
function lift(name) {
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0, seen = false;
  for (let i = at; i < src.length; i++) {
    const c = src[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return src.slice(at, i + 1);
      if (isConst && (src[i + 1] === ';' || src[i + 1] === '\n')) return src.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${name}`);
}
const state = { entrySize: 2 };
let P;
try {
  P = new Function('state', ['esc', 'ptDayOf', 'nbaNick', 'nhlNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'TEAM_FORM_SPORTS', 'tfKey',
    'TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf'].map(lift).join('\n')
    + '\nreturn { teamFormClub, teamFormLine, teamFormMeets, teamFormHtml };')(state);
} catch (e) { console.log(`  FAIL  team form lifts out of app.js (${e.message})`); process.exit(1); }
// The page's read: the route's, with every other club by name and no games (as tests/teamform.mjs).
const tf = (s) => { const teams = {}; for (const c of TEAMS[s].sports[0].leagues[0].teams) teams[c.team.abbreviation] = { ab: c.team.abbreviation, name: c.team.displayName, rec: null, games: [] };
  return { ...body[s], teams: { ...teams, ...body[s].teams } }; };
state.teamForm = { nba: tf('nba'), nhl: tf('nhl'), nfl: tf('nfl') };
const metOf = (h) => ((h.match(/<p class="tf-met">([\s\S]*?)<\/p>/) || [])[1] || '').replace(/<[^>]+>/g, '');
const cellsOf = (h, k) => { const m = h.match(new RegExp(`<th scope="row">${k}</th><td>([\\s\\S]*?)</td><td>([\\s\\S]*?)</td>`)); return m ? [m[1].replace(/<[^>]+>/g, ''), m[2].replace(/<[^>]+>/g, '')] : null; };

console.log('\n-- the last six meetings --');
const GAME = RealDate.parse('2026-12-06T00:40:00Z');            // the odds feed's start for Celtics at Pistons
const bdBefore = metOf(P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', GAME, null));
const bdAfter = metOf(P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', NOW + 86400e3, null));
console.log(`  before: ${bdBefore}\n  after:  ${bdAfter}`);
const last4 = 'Jan 19, 2026: Pistons won 104-103 at home; Dec 15, 2025: Pistons won 112-105 on the road; Nov 26, 2025: Celtics won 117-114 at home; Oct 26, 2025: Pistons won 119-113 at home.';
ok(bdBefore === `Last 5 meetings: Pistons 4-1; this season, Pistons 1-0. Oct 20: Pistons won 121-113 at home; ${last4}`,
  'Celtics at Pistons: this season\'s one and last season\'s four, newest first, last season\'s with the year (Pacific days)');
ok(bdAfter === `Last 6 meetings: Pistons 4-2; this season, even 1-1. Dec 5: Celtics won 117-103 on the road; Oct 20: Pistons won 121-113 at home; ${last4}`,
  'after it: six, this season\'s split even');
// Six at most: the Pistons and the Magic, a playoff series last season.
state.teamForm.nba.prev = { season: 2026, games: meet.nba };
const dO = P.teamFormMeets('nba', P.teamFormClub('nba', 'DET'), P.teamFormClub('nba', 'ORL'), P.teamFormLine(P.teamFormClub('nba', 'DET'), 'nba', NOW, 'ORL').h2h);
const dAll = [...form('nba', 'DET').filter((g) => g[1] === 'ORL' && typeof g[3] === 'number' && RealDate.parse(g[0]) < NOW - 3600e3).map((g) => g[0]),
  ...pairOf('nba', 'DET', 'ORL').map((g) => g[0])].sort().reverse();
function form(s, ab) { return body[s].teams[ab].games; }
const dHtml = metOf(P.teamFormHtml('nba', 'Detroit Pistons', 'Orlando Magic', NOW, null));
console.log(`  ${dHtml}`);
ok(dAll.length > 6 && dO.length === 6 && same(dO.map((g) => RealDate.parse(g.d)), dAll.slice(0, 6).map((d) => RealDate.parse(d))) && /^Last 6 meetings: /.test(dHtml),
  `the Pistons and the Magic: ${dAll.length} meetings over the two seasons, the newest six shown`);
const poShown = dO.filter((g) => g.po).length;
ok(poShown > 0 && (dHtml.match(/\(playoffs\)/g) || []).length === poShown, `last season's playoff games marked: ${poShown} of the six`);
state.teamForm.nba = tf('nba');
// The Panthers at the Canadiens: three last season, two past regulation.
const FT = RealDate.parse('2026-12-05T18:10:00Z');
const flaNow = form('nhl', 'FLA').filter((g) => g[1] === 'MTL' && typeof g[3] === 'number' && RealDate.parse(g[0]) < FT - 3600e3);
const fmHtml = metOf(P.teamFormHtml('nhl', 'Florida Panthers', 'Montréal Canadiens', FT, null));
console.log(`  ${fmHtml}`);
ok(flaNow.length === 0 && fmHtml === 'Last 3 meetings: Canadiens 3-0, all last season. Apr 7, 2026: Canadiens won 4-3 at home in OT; Jan 8, 2026: Canadiens won 6-2 at home; Dec 30, 2025: Canadiens won 3-2 on the road in OT.',
  'Panthers at Canadiens: three, all last season, the two past regulation "in OT"');
// One meeting: a club the Packers played once last season and not this season.
const gbNow = new Set(form('nfl', 'GB').map((g) => g[1]));
const once = (() => { const n = new Map(); for (const g of meet.nfl) for (const c of [g[1], g[2]]) if (g[1] === 'GB' || g[2] === 'GB') if (c !== 'GB') n.set(c, (n.get(c) || 0) + 1);
  return [...n].find(([c, k]) => k === 1 && !gbNow.has(c)); })();
state.teamForm.nfl.prev = { season: 2025, games: meet.nfl };
const oneG = once && meet.nfl.find((g) => (g[1] === 'GB' && g[2] === once[0]) || (g[2] === 'GB' && g[1] === once[0]));
const oName = once && TEAMS.nfl.sports[0].leagues[0].teams.find((t) => t.team.abbreviation === once[0]).team.displayName;
const oneHtml = once ? metOf(P.teamFormHtml('nfl', 'Green Bay Packers', oName, NOW, null)) : '';
const gbWon = oneG && (oneG[1] === 'GB' ? oneG[3] > oneG[4] : oneG[4] > oneG[3]);
console.log(`  ${oneHtml}`);
ok(once && /^Last meeting, [A-Z][a-z]{2} \d{1,2}, 202[56]( \(playoffs\))?: /.test(oneHtml) && oneHtml.includes(gbWon ? 'Packers won' : `won`) && !/meetings/.test(oneHtml),
  `one meeting (the Packers and ${once && once[0]}): "Last meeting, <day>: who won"`);
// The Packers and the Rams met Nov 25: one meeting, this season's, no year.
const grHtml = metOf(P.teamFormHtml('nfl', 'Green Bay Packers', 'Los Angeles Rams', NOW, null));
ok(grHtml === 'Last meeting, Nov 25: Rams won 26-13 at home.', `the Packers and the Rams, this season only: "${grHtml}"`);
// None: a club the Packers played neither season.
const never = TEAMS.nfl.sports[0].leagues[0].teams.map((t) => t.team).find((t) => t.abbreviation !== 'GB' && !gbNow.has(t.abbreviation)
  && !meet.nfl.some((g) => (g[1] === 'GB' && g[2] === t.abbreviation) || (g[2] === 'GB' && g[1] === t.abbreviation)));
const neverHtml = never ? metOf(P.teamFormHtml('nfl', 'Green Bay Packers', never.displayName, NOW, null)) : '';
ok(never && neverHtml === 'No meeting this season or last.', `none (the Packers and ${never && never.abbreviation}): "${neverHtml}"`);
state.teamForm.nba.prev = undefined;
ok(metOf(P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', GAME, null)) === 'This season: Pistons 1-0. Oct 20: Pistons won 121-113 at home.',
  'before last season is read: this season\'s alone, as before');
state.teamForm.nba = tf('nba');

console.log('\n-- scored and allowed a game --');
// ESPN's own scores, the club's and its opponent's, in the games finished before the one shown.
const espnAvg = (f, t) => { const gs = f.events.filter((e) => e.competitions[0].status.type.completed && [2, 3].includes(Number(e.seasonType.type)) && RealDate.parse(e.date) < t - 3600e3)
  .sort((a, b) => RealDate.parse(a.date) - RealDate.parse(b.date)).map((e) => { const c = e.competitions[0], us = c.competitors.find((x) => x.team.id === f.team.id), them = c.competitors.find((x) => x !== us); return [us.score.value, them.score.value]; });
  const m = (l, i) => l.reduce((s, x) => s + x[i], 0) / l.length; const l5 = gs.slice(-5); return { pf: m(gs, 0), pa: m(gs, 1), pf5: m(l5, 0), pa5: m(l5, 1), n: gs.length }; };
const cell = (v, dp) => `${v.pf.toFixed(dp)} · L5 ${v.pf5.toFixed(dp)}`, cellA = (v, dp) => `${v.pa.toFixed(dp)} · L5 ${v.pa5.toFixed(dp)}`;
for (const [s, A, H, aN, hN, t, dp] of [['nba', 'BOS', 'DET', 'Boston Celtics', 'Detroit Pistons', GAME, 1], ['nhl', 'FLA', 'MTL', 'Florida Panthers', 'Montréal Canadiens', FT, 2],
  ['nfl', 'GB', 'LAR', 'Green Bay Packers', 'Los Angeles Rams', NOW + 86400e3, 1]]) {
  const h = P.teamFormHtml(s, aN, hN, t, null), a = espnAvg(SCHED[s][A], t), b = espnAvg(SCHED[s][H], t);
  console.log(`  ${s.toUpperCase()} ${A} ${JSON.stringify(cellsOf(h, 'Scored'))} ${JSON.stringify(cellsOf(h, 'Allowed'))} (${a.n}, ${b.n} games)`);
  ok(same(cellsOf(h, 'Scored'), [cell(a, dp), cell(b, dp)]) && same(cellsOf(h, 'Allowed'), [cellA(a, dp), cellA(b, dp)]),
    `${s.toUpperCase()}: scored and allowed a game, the season's then the last five's, as ESPN's scores average${dp === 2 ? ' (goals, to two places)' : ''}`);
}
const bdH = P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', GAME, null);
ok(bdH.indexOf('>Rest</th>') < bdH.indexOf('>Scored</th>') && bdH.indexOf('>Scored</th>') < bdH.indexOf('>Allowed</th>') && bdH.indexOf('>Allowed</th>') < bdH.indexOf('>Last 5</th>')
  && /<tr class="tf-pts"><th scope="row">Scored<\/th>/.test(bdH), 'after Rest, before the last five games');
const orl = P.teamFormHtml('nba', 'Detroit Pistons', 'Orlando Magic', NOW, null);
ok(same(cellsOf(orl, 'Scored').slice(1), ['—']), 'a side with no games read: a dash');

console.log('\n-- the style --');
const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n');
ok(/\.tf-l5v \{[^}]*white-space:nowrap/.test(css), 'the last five\'s figure stays on one line, dimmer');

// The clubs' marks (2026-12-06, the owner's "show team logos and pictures on all stats";
// tests/clubmarks.mjs holds the codes to ESPN's files): each Last 5 opponent's mark before its code.
console.log('\n-- the clubs\' marks --');
const l5Of = (h) => ((h.match(/<tr class="tf-l5"><th scope="row">Last 5<\/th><td>([\s\S]*?)<\/td><td>([\s\S]*?)<\/td>/) || []).slice(1));
const [bosL5, detL5] = l5Of(bdH);
const oppsIn = (cell) => [...cell.matchAll(/<span class="tf-g" title="([^"]*)">[\s\S]*?<span class="tf-o">([v@])(?:<span class="hs hs-team"[^>]*><span class="hs-mono">([A-Z]+)<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nba\/500\/([a-z]+)\.png&[^"]*"[^>]*><\/span>)?<span class="tf-oc">([A-Z]+)<\/span><\/span>/g)]
  .map((m) => ({ code: m[5], mark: m[4] || null, under: m[3] || null, title: m[1], at: m[2] }));
const bo = oppsIn(bosL5 || ''), dt = oppsIn(detL5 || '');
console.log(`  Celtics: ${bo.map((o) => `${o.code}:${o.mark}`).join(' ')} · Pistons: ${dt.map((o) => `${o.code}:${o.mark}`).join(' ')}`);
ok(bo.length === 5 && dt.length === 5 && [...bo, ...dt].every((o) => o.mark === o.code.toLowerCase() && o.under === o.code),
  'Celtics at Pistons: each Last 5 opponent\'s ESPN mark, its code under the mark and in a tf-oc after it');
ok([...bo, ...dt].every((o) => new RegExp(`^[A-Z][a-z]{2} \\d{1,2} ${o.at === 'v' ? 'v' : '@'} ${o.code}$`).test(o.title)),
  'each game\'s hover title names the opponent, the code no longer showing beside its mark');
// A phone's column is ~130px: mark and code side by side ran into the next column (Dec 6 shots, 390
// and 320). The code is hidden only beside a mark that has not failed; a failed mark is dropped.
ok(/\.tf-o \.hs\.hs-none \{[^}]*display:none/.test(css)
  && /\.tf-o \.hs:not\(\.hs-none\) \+ \.tf-oc \{[^}]*position:absolute[^}]*clip:rect\(0 0 0 0\)/.test(css)
  && /\.tf-o \.hs \{[^}]*vertical-align:middle/.test(css), 'the code shows only where the mark fails, the mark centred on the line');
const fmH = P.teamFormHtml('nhl', 'Florida Panthers', 'Montréal Canadiens', FT, null);
ok(/<th scope="col"><span class="hs hs-team"[^>]*><span class="hs-mono">FLA<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nhl\/500\/fla\.png&/.test(fmH)
  && /<span class="tf-nm">Canadiens<\/span><\/th>/.test(fmH), 'Panthers at Canadiens: each column under its club\'s mark, the name beside it');
ok(/\.tf-o \.hs \{[^}]*--hs-size:20px/.test(css) && /\.tf thead th \.hs \{[^}]*--hs-size:28px/.test(css), 'the marks at 20px in Last 5, 28px over a column');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
