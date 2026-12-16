// The 2024-25 test pull (2026-12-16, the owner: "run the test pull", quoted at 100-200 credits):
// one game on each of four dates spread over 2024-25, points and rebounds only, run once by the
// history cron with no key, to learn whether the feed kept PrizePicks' NBA numbers that far back
// and what a game costs, before a second season's replay is priced.
// What has to hold:
//   - nothing without the odds key; with it, a date per ten minutes, each one read once
//   - each read is the day's events (1 credit) and one game's points and rebounds an hour before
//     tip at the backtest's books (20 credits): about 84 in all
//   - what came back is kept: the books, whether PrizePicks was among them, its legs with the
//     sharp Under, the credits each read took, the body itself
//   - a failed read is kept as it failed and never retried; once the four are in, nothing more
//   - the results read free at /api/hist-props?probed=nba2425, open (not one of the locked forms)
//
// Real data: the Odds API's historical events list and one game's props for Jan 15 2026, as the
// feed sent them to production's probe on Oct 29 (hist-props-nba-20260115.json), each probe date
// served that day's response with its dates moved to the probe's and the markets cut to the two
// asked for, as the feed itself answers. Real SQLite, real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const FIX = path.join(BOARD, 'tests', 'fixtures');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const P = JSON.parse(fs.readFileSync(path.join(FIX, 'hist-props-nba-20260115.json'), 'utf8'));
const DATES = ['2024-11-15', '2025-01-15', '2025-03-05', '2025-04-02'];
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
  // The 2024-25 replay (it starts itself) set aside, so only the test pull reads here.
  sq.exec('CREATE TABLE IF NOT EXISTS feed_cache (key TEXT PRIMARY KEY, data TEXT, updated_at INTEGER NOT NULL DEFAULT 0, claimed_until INTEGER NOT NULL DEFAULT 0)');
  sq.prepare('INSERT INTO feed_cache (key, data) VALUES (?, ?)').run('hist_props:nba2425', JSON.stringify({ done: true, active: false, stopped: 'set aside in this test' }));
  const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
  const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
    if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
    if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: st.all(...a), meta: {} };
    return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
  const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
    all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
    run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')) };
  return { sq, env: { DB, ...(key ? { ODDS_API_KEY: key } : {}) }, fails, noPP, events: [], odds: [] };
}
globalThis.fetch = async (u) => {
  const url = String(u);
  const evs = url.match(/api\.the-odds-api\.com\/v4\/historical\/sports\/basketball_nba\/events\?(.*)$/);
  if (evs) {
    const d = new URLSearchParams(evs[1]).get('date').slice(0, 10);
    S.events.push(d);
    const events = movedTo(P.events, d).map((e) => { const [away, home] = e.game.split(' @ '); return { id: e.id, commence_time: e.commence, home_team: home, away_team: away }; });
    return J({ timestamp: movedTo(P.eventsTimestamp, d), data: events }, { 'x-requests-last': '1', 'x-requests-remaining': '90000' });
  }
  const odds = url.match(/api\.the-odds-api\.com\/v4\/historical\/sports\/basketball_nba\/events\/([^/]+)\/odds\?(.*)$/);
  if (odds) {
    const q = new URLSearchParams(odds[2]);
    const asked = q.get('markets').split(','), snap = q.get('date');
    S.odds.push({ id: odds[1], asked, snap, books: q.get('bookmakers').split(',') });
    const d = DATES.find((x) => snap.startsWith(x) || snap.startsWith(nextDay(x)));
    if (S.fails[d]) return J({ message: 'Historical data not available', error_code: 'HISTORICAL_UNAVAILABLE' }, { 'x-requests-last': '0', 'x-requests-remaining': '90000' }, 422);
    const body = movedTo(P.odds, d);
    body.data.bookmakers = body.data.bookmakers.filter((b) => !(S.noPP && b.key === 'prizepicks'))
      .map((b) => ({ ...b, markets: b.markets.filter((m) => asked.includes(m.key)) })).filter((b) => b.markets.length);
    return J(body, { 'x-requests-last': String(asked.length * 10), 'x-requests-remaining': '90000' });
  }
  return new Response('{}', { status: 404 });
};
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
let mod = null, scenes = 0;
const loadWorker = async () => { mod = await import('data:text/javascript;base64,' + Buffer.from(`${src}\n// scene ${++scenes}`).toString('base64')); };
const get = async (u, h = {}) => { const r = await mod.default.fetch(new Request('https://x' + u, { headers: h }), S.env, { waitUntil: () => {} }); return { status: r.status, body: await r.json().catch(() => null) }; };
const tick = async () => { const held = []; await mod.default.scheduled({ cron: '1-59/2 * * * *', scheduledTime: NOW }, S.env, { waitUntil: (p) => held.push(p) }); await Promise.all(held); };
const stored = () => { const r = S.sq.prepare("SELECT data FROM feed_cache WHERE key = 'hist_probe_once:nba2425'").get(); return r ? JSON.parse(r.data) : {}; };

// PrizePicks' legs in the recorded game, worked out the long way: one per player whose Under it
// posted with a number, points and rebounds.
const pp = P.odds.data.bookmakers.find((b) => b.key === 'prizepicks');
const ppLegs = ['player_points', 'player_rebounds'].reduce((n, mk) => { const m = pp.markets.find((x) => x.key === mk);
  return n + (m ? new Set(m.outcomes.filter((o) => o.name === 'Under' && o.point != null).map((o) => o.description)).size : 0); }, 0);
const tip = Date.parse(P.events[0].commence);

console.log('\n-- no odds key: nothing --');
S = scene({ key: null });
await loadWorker();
await tick();
ok(S.events.length === 0 && S.odds.length === 0, 'not one call');

console.log('\n-- the first date --');
S = scene();
await loadWorker();
await tick();
ok(S.events.length === 1 && S.events[0] === '2024-11-15' && S.odds.length === 1, 'one events read and one game, Nov 15 2024 first');
const o0 = S.odds[0];
ok(o0 && o0.asked.join(',') === 'player_points,player_rebounds', 'points and rebounds only');
ok(o0 && o0.books.includes('prizepicks') && o0.books.includes('pinnacle') && o0.books.length <= 10, "the backtest's books, PrizePicks and Pinnacle among them, ten at most (one region's price)");
ok(o0 && o0.snap === new Date(Date.parse(movedTo(P.events, '2024-11-15')[0].commence) - 3600e3).toISOString().replace(/\.\d{3}Z$/, 'Z'), 'an hour before the first game');
let st = stored()['2024-11-15'];
console.log(`  ${st && st.game}: ${st && st.ppLegs} PrizePicks legs, events ${st && st.eventsCredits} + odds ${st && st.oddsCredits} credits`);
ok(st && st.prizepicks === true && st.ppLegs === ppLegs && ppLegs > 0, `PrizePicks found, its ${ppLegs} legs worked out here`);
ok(st && st.legs.length === ppLegs && st.legs.every((l) => typeof l.pp === 'number' && (l.mk === 'pts' || l.mk === 'reb')) && st.legs.some((l) => typeof l.under === 'number'), 'each leg kept with its number and the sharp Under');
ok(st && st.eventsCredits === '1' && st.oddsCredits === '20' && st.games === 9, 'the credits each read took, as the feed said them; the day\'s nine games');
ok(st && st.body && st.body.data && st.body.data.bookmakers.length > 0, 'the body kept, for a fixture');
ok(st && st.books.some((b) => b.key === 'pinnacle' && b.markets.every((m) => m.players > 0)), 'which books priced it, and how many players');

console.log('\n-- inside ten minutes: nothing --');
NOW += 4 * 60e3;
await tick();
ok(S.events.length === 1 && S.odds.length === 1, 'the probe\'s own lease holds it');

console.log('\n-- a date each ten minutes, then nothing --');
for (let i = 0; i < 8; i++) { NOW += 10 * 60e3 + 1000; await tick(); }
ok(S.odds.length === 4 && S.events.join(',') === DATES.join(','), 'the four dates, each once, in order');
ok(Object.keys(stored()).sort().join(',') === DATES.join(','), 'all four kept');
const usage = Object.values((await get('/api/usage')).body.routes || {}).flat();
const spent = usage.filter((x) => /^hist-props:nba2425:/.test(x.route)).reduce((a, x) => a + x.credits, 0);
ok(spent === 84, `84 credits on its own usage lines (${spent})`);

console.log('\n-- the results: free, and open --');
const before = S.odds.length + S.events.length;
const r = await get('/api/hist-props?probed=nba2425');
ok(r.status === 200 && r.body && Object.keys(r.body.results).length === 4 && r.body.results['2025-01-15'].prizepicks === true, 'four dates, read with no key');
ok(r.body.results['2025-01-15'].body === '(?body=1)' && (await get('/api/hist-props?probed=nba2425&body=1')).body.results['2025-01-15'].body.data, 'the body on asking');
ok(S.odds.length + S.events.length === before, 'not one call to the odds feed');
ok((await get('/api/hist-props?job=nba&probe=2025-01-15')).status === 401 || (await get('/api/hist-props?job=nba&probe=2025-01-15')).status === 403, 'the hand-run probe stays locked');

console.log('\n-- a read that fails: kept as it failed, never again --');
NOW = Date.parse('2026-12-17T20:01:00Z');
S = scene({ fails: { '2025-01-15': true } });
await loadWorker();
for (let i = 0; i < 12; i++) { await tick(); NOW += 10 * 60e3 + 1000; }
st = stored();
ok(S.odds.length === 4 && st['2025-01-15'] && st['2025-01-15'].status === 422 && st['2025-01-15'].prizepicks === false && st['2025-01-15'].ppLegs === 0, 'the failed date kept with its status');
ok(st['2025-03-05'] && st['2025-03-05'].prizepicks === true, 'the others read');

console.log('\n-- PrizePicks not in the feed then --');
S = scene({ noPP: true });
await loadWorker();
for (let i = 0; i < 6; i++) { await tick(); NOW += 10 * 60e3 + 1000; }
st = stored();
ok(DATES.every((d) => st[d] && st[d].prizepicks === false && st[d].ppLegs === 0 && st[d].books.length > 0), 'said plainly: books there, PrizePicks not');

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
