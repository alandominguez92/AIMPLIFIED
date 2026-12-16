// The 2024-25 NBA replay (2026-12-16, the owner: "if you recommend yes, as long as we have enough
// credit until the subscription renews"): the streak log's seven stats, every other day of
// 2024-25, about 615 games at 70 credits (~43,000).
// What has to hold:
//   - it starts itself with the odds key, no call to the locked start route; once only
//   - opening night first, then every other day, three games a tick, the seven stats each
//   - what the live site needs to the renewal is kept (histReserve): below it, paused
//   - never over the 45,000 cap: a game that would cross it is not read; done stays done
//   - its progress reads free at /api/hist-props?job=nba2425
//
// Real data: the Odds API's historical events and one game's props for Jan 15 2026 as the feed
// sent them (hist-props-nba-20260115.json), served for each 2024-25 day asked with the dates
// moved and the markets cut to those asked. Grading against ESPN is tests/histprops.mjs's.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const FIX = path.join(BOARD, 'tests', 'fixtures');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const P = JSON.parse(fs.readFileSync(path.join(FIX, 'hist-props-nba-20260115.json'), 'utf8'));
let LEFT = '90000';
const nextDay = (d) => new Date(Date.parse(d + 'T12:00:00Z') + 864e5).toISOString().slice(0, 10);
const movedTo = (x, d) => JSON.parse(JSON.stringify(x).split('2026-01-16').join(nextDay(d)).split('2026-01-15').join(d));

const RealDate = Date;
let NOW = Date.parse('2026-12-16T20:01:00Z');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const J = (x, h = {}, status = 200) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json', ...h } });

let pass = 0, fail = 0;
const ok = (c, m) => { if (c) { pass++; console.log('  PASS  ' + m); } else { fail++; console.log('  FAIL  ' + m); } };

let S = null;
function scene({ key = 'k', fails = {}, noPP = false } = {}) {
  const sq = new DatabaseSync(':memory:');
  const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
  const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
    if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
    if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: st.all(...a), meta: {} };
    return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
  const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
    all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
    run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')) };
  return { sq, env: { DB, ...(key ? { ODDS_API_KEY: key } : {}) }, fails, noPP, events: [], odds: [], byId: {}, espn: 0 };
}
globalThis.fetch = async (u) => {
  const url = String(u);
  const evs = url.match(/api\.the-odds-api\.com\/v4\/historical\/sports\/basketball_nba\/events\?(.*)$/);
  if (evs) {
    const d = new URLSearchParams(evs[1]).get('date').slice(0, 10);
    S.events.push(d);
    const events = movedTo(P.events, d).map((e) => { const [away, home] = e.game.split(' @ '); const id = `${d}-${e.id}`; S.byId[id] = { date: d, home, away, t: e.commence }; return { id, commence_time: e.commence, home_team: home, away_team: away }; });
    return J({ timestamp: movedTo(P.eventsTimestamp, d), data: events }, { 'x-requests-last': '1', 'x-requests-remaining': LEFT });
  }
  const odds = url.match(/api\.the-odds-api\.com\/v4\/historical\/sports\/basketball_nba\/events\/([^/]+)\/odds\?(.*)$/);
  if (odds) {
    const q = new URLSearchParams(odds[2]);
    const asked = q.get('markets').split(','), snap = q.get('date');
    S.odds.push({ id: odds[1], asked, snap, books: q.get('bookmakers').split(',') });
    const ev = S.byId[odds[1]];
    const body = movedTo(P.odds, ev.date);
    body.data = { ...body.data, id: odds[1], home_team: ev.home, away_team: ev.away, commence_time: ev.t };
    body.data.bookmakers = body.data.bookmakers.filter((b) => !(S.noPP && b.key === 'prizepicks'))
      .map((b) => ({ ...b, markets: b.markets.filter((m) => asked.includes(m.key)) })).filter((b) => b.markets.length);
    return J(body, { 'x-requests-last': String(asked.length * 10), 'x-requests-remaining': LEFT });
  }
  if (/espn\.com/.test(url)) S.espn++;
  return new Response('{}', { status: 404 });
};
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
let mod = null, scenes = 0;
const loadWorker = async () => { mod = await import('data:text/javascript;base64,' + Buffer.from(`${src}\n// scene ${++scenes}`).toString('base64')); };
const get = async (u) => { const r = await mod.default.fetch(new Request('https://x' + u), S.env, { waitUntil: () => {} }); return { status: r.status, body: await r.json().catch(() => null) }; };
const tick = async () => { const held = []; await mod.default.scheduled({ cron: '1-59/2 * * * *', scheduledTime: NOW }, S.env, { waitUntil: (p) => held.push(p) }); await Promise.all(held); };
const state = () => { const r = S.sq.prepare("SELECT data FROM feed_cache WHERE key = 'hist_props:nba2425'").get(); return r ? JSON.parse(r.data) : null; };
const setState = (x) => S.sq.prepare("UPDATE feed_cache SET data = ? WHERE key = 'hist_props:nba2425'").run(JSON.stringify(x));
// The earlier jobs and the test pull, as production has them: done.
const doneJobs = async () => { await S.env.DB.prepare('CREATE TABLE IF NOT EXISTS feed_cache (key TEXT PRIMARY KEY, data TEXT, updated_at INTEGER NOT NULL DEFAULT 0, claimed_until INTEGER NOT NULL DEFAULT 0)').run(); for (const k of ['nba', 'nba3', 'nba4', 'nhl', 'nfl']) await S.env.DB.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?,?,0,0)').bind(`hist_props:${k}`, JSON.stringify({ done: true, active: false, stopped: 'season read' })).run();
  // And the test pull, done Dec 16.
  const probe = Object.fromEntries(['2024-11-15', '2025-01-15', '2025-03-05', '2025-04-02'].map((d) => [d, { prizepicks: true }]));
  await S.env.DB.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?,?,0,0)').bind('hist_probe_once:nba2425', JSON.stringify(probe)).run(); };
const SEVEN = ['player_points', 'player_points_rebounds_assists', 'player_points_rebounds', 'player_points_assists', 'player_rebounds_assists', 'player_rebounds', 'player_threes'];
const firstDay = movedTo(P.events, '2024-10-22').filter((e) => new Date(Date.parse(e.commence) - 8 * 3600e3).toISOString().slice(0, 10) === '2024-10-22').length;

console.log('\n-- no odds key: it does not start --');
S = scene({ key: null });
await loadWorker();
await get('/api/usage');
await doneJobs();
await tick();
ok(S.events.length === 0 && S.odds.length === 0 && state() === null, 'nothing read, nothing written: it starts when the key is there');

console.log('\n-- the first tick: it starts itself --');
S = scene();
await loadWorker();
await get('/api/usage');
await doneJobs();
await tick();
let s = state();
ok(s && s.active === true && s.started, 'started, with no call to the locked start route');
ok(S.events[0] === '2024-10-22' && S.odds.length === 3, `opening night first (Oct 22 2024), three games a tick (${S.odds.length})`);
ok(S.odds.every((o) => o.asked.slice().sort().join(',') === SEVEN.slice().sort().join(',')), "the streak log's seven stats on each");
ok(S.odds.every((o) => o.books.includes('prizepicks') && o.books.includes('pinnacle') && o.books.length <= 10), 'PrizePicks and the sharp books, one region');
ok(s.credits === 1 + 3 * 70 && s.games === 3, `credits as the feed said them: 1 + 3 x 70 (${s.credits})`);
const rows = S.sq.prepare("SELECT * FROM histpropgames WHERE job = 'nba2425'").all();
ok(rows.length === 3 && rows.every((r) => JSON.parse(r.legs).length > 0), "each game's PrizePicks legs stored");
ok(S.espn > 0, 'graded from ESPN, free');

console.log('\n-- every other day --');
for (let i = 0; i < 6; i++) { NOW += 120e3; await tick(); }
ok(S.events.slice(0, 2).join(',') === '2024-10-22,2024-10-24', `then Oct 24, a day skipped (${S.events.slice(0, 3).join(' ')})`);
ok(state().games === S.odds.length, 'each game read once');

console.log('\n-- the reserve: what the live site needs to the renewal stays --');
LEFT = '10000';
NOW += 120e3; await tick();
const n0 = S.odds.length;
s = state();
ok(/reserve/.test(s.paused || ''), `10,000 left with ~15 days to the renewal: paused (${s.paused})`);
NOW += 120e3; await tick();
ok(S.odds.length === n0, 'and nothing more read while it is');
LEFT = '90000';
await S.env.DB.prepare("UPDATE odds_usage SET remaining = 90000").run();
NOW += 120e3; await tick();
ok(S.odds.length > n0 && !state().paused, 'credits back: it goes on');

console.log('\n-- the cap: never over 45,000 --');
setState({ ...state(), credits: 44950 });
const n1 = S.odds.length;
NOW += 120e3; await tick();
s = state();
ok(S.odds.length === n1 && s.done === true && s.stopped === 'credit cap' && s.credits <= 45000, `44,950 spent: the next game (70) would cross it, so it stops unread (${s.credits})`);
NOW += 120e3; await tick();
ok(S.odds.length === n1, 'done stays done: nothing more');

console.log('\n-- the report: free --');
const before = S.odds.length + S.events.length;
const r = await get('/api/hist-props?job=nba2425');
ok(r.status === 200 && r.body && r.body.cap === 45000 && r.body.creditsSpent === 44950, 'progress, spend and cap, read with no key');
ok(S.odds.length + S.events.length === before, 'not one call to the odds feed');

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
