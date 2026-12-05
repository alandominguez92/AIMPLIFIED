// The PrizePicks entry on Track Record (2026-12-04, design step 6): the page leads with the entry
// the owner plays, so /api/pick-rules carries it. What has to hold:
//   - entries: each size's totals since the pool's first day, the same numbers /api/picks counts
//     (the same rows, the same histDayEntries), and every closed day's units for the chart, oldest
//     first; today is left out until it closes, as the totals leave it out
//   - kept until a pool leg grades or the day turns: a day whose legs all graded before midnight
//     has no write after, so the day is part of the kept copy's name
//   - edge: the DraftKings edge bets' record, as /api/picks' edgeRecord has it
//   - kept ten minutes at the edge, as before
//
// Real data: every closed day's pool from Oct 28 to Dec 3, each from the latest saved /api/picks
// read with all its legs graded (tests/fixtures/pp-pool-20261204.json), and production's own
// history.entries at 1:41 PM Pacific on Dec 4, which the rebuilt days have to match to the tenth.
// The edge bets are the eleven DraftKings bets and the six before them in that read's edgeRecord,
// each at its logged price and result; their closing chances are stand-ins on the side of the
// close each one was recorded on (beat or not), which is all the record reads of them. Dec 4's
// two pool legs are made up: one graded early, one under way.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'pp-pool-20261204.json'), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-12-04T22:00:00Z');             // Friday, 2 PM Pacific
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

globalThis.fetch = async () => new Response('{}', { status: 404 });
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
let reads = 0;
const exec = (sql, args, mode) => {
  const st = sq.prepare(sql); const a = args.map(norm);
  if (/FROM daypicks WHERE in_pool = 1$/.test(sql.trim())) reads++;
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; },
  batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const env = { DB };
const wsrc = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(wsrc).toString('base64'));
const call = (u) => mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} });
const get = async (u) => (await call(u)).json();

// The tables, empty: no pool yet.
const empty = await get('/api/pick-rules');
ok(empty.entries && empty.entries.since === null && Array.isArray(empty.entries.daily) && empty.entries.daily.length === 0,
  `before any pool: no first day and no days (${JSON.stringify(empty.entries && { since: empty.entries.since, daily: empty.entries.daily })})`);

const leg = sq.prepare('INSERT INTO daypicks (date, leg_id, kind, label, p, commence, on_list, result, in_pool, pool_p) VALUES (?,?,?,?,?,?,0,?,1,?)');
for (const d of F.days) d.pool.forEach((x, i) => leg.run(d.date, `${d.date}:${i}`, x.kind || 'nba_ml', x.label, x.p, `${d.date}T23:00:00Z`, x.result, x.p));
leg.run('2026-12-04', '2026-12-04:0', 'nba_ml', 'Early ML', 78, '2026-12-04T17:00:00Z', 'hit', 78);
leg.run('2026-12-04', '2026-12-04:1', 'nba_ml', 'Late ML', 72, '2026-12-04T21:30:00Z', null, 72);   // under way: a started leg stays in the pool

// The edge bets of that read's last seven days, each as it was logged: DraftKings' from Nov 27.
const decOf = (a) => (a > 0 ? 1 + a / 100 : 1 + 100 / -a);
const ER = F.edgeRecord;
const bet = sq.prepare('INSERT INTO edgebets (date, key, sport, market, label, book, first_price, first_fair, first_stake, close_fair, result, dk) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)');
let nBets = 0;
for (const [date, d] of Object.entries(ER.byDay)) for (const b of d.bets) {
  const fair = 100 / decOf(b.price);
  bet.run(date, `k${nBets++}`, 'nba', /ML$/.test(b.label) ? 'h2h' : 'prop', b.label, b.book, b.price, fair, 0, (b.beat ? 1.02 : 0.98) * fair, b.result,
    b.book === ER.book && date >= ER.bookFrom ? 1 : 0);
}

const res = await call('/api/pick-rules');
const j = await res.json();
const e = j.entries || {};
console.log('-- the entry, Oct 28 to Dec 3 --');
for (const x of e.sizes || []) console.log(`  ${x.key} ${x.label}: won ${x.won} of ${x.days}, ${x.units}u, ${x.roi}%, refunds ${x.refunds}`);
ok(/max-age=600/.test(res.headers.get('cache-control')), 'kept ten minutes at the edge, as before');
ok(e.since === '2026-10-28', `from the pool's first day (${e.since})`);
const want = F.entries.map((x) => JSON.stringify(x)).join('\n'), got = (e.sizes || []).map((x) => JSON.stringify(x)).join('\n');
ok(got === want, "each size as production counted it at 1:41 PM on Dec 4: 2 Power 14 of 30 +12u, Flex 6 4 of 19 +18.8u, and the rest to the tenth");
const daily = e.daily || [];
ok(daily.length === F.days.length && daily.every((d, i) => d.date === F.days[i].date), `a day for each closed pool day, oldest first (${daily.length}: ${daily[0] && daily[0].date} to ${daily.length && daily[daily.length - 1].date})`);
ok(!daily.some((d) => d.date >= '2026-12-04'), 'today left out: one leg graded, one under way');
const sums = (e.sizes || []).map((s) => [s.key, Math.round(daily.reduce((a, d) => a + (d.e[s.key] || 0), 0) * 10) / 10, s.units]);
ok(sums.length === 6 && sums.every(([, a, b]) => a === b), `each size's days add up to its units (${sums.map(([k, a]) => k + ' ' + a).join(', ')})`);
const d1101 = daily.find((d) => d.date === '2026-11-01');
ok(d1101 && d1101.e.p2h === 2 && daily.find((d) => d.date === '2026-11-14').e.f6 === undefined,
  'a size is in a day only when the day had its legs: Nov 1 the 2 Power on the half, Nov 14 two legs and no Flex 6');

const pk = await get('/api/picks');
const ph = pk.record && pk.record.history;
ok(ph && JSON.stringify(ph.entries) === JSON.stringify(e.sizes), "the same totals /api/picks shows on Picks of the day's record");
const er = pk.edgeRecord || {}, ed = j.edge || {};
console.log(`  edge: ${JSON.stringify(ed)}`);
ok(ed.book === 'draftkings' && ed.since === '2026-11-27' && ed.n === 11 && ed.hit === 6 && ed.units === 0.65 && ed.clv && ed.clv.n === 11 && ed.clv.beat === 8,
  'edge: the DraftKings bets since Nov 27, 6 of 11, +0.65u flat, beat the close 8 of 11');
ok(['book', 'since', 'n', 'hit', 'void', 'units', 'roi'].every((k) => ed[k] === er[k] && ed[k] === ER[k]) && ed.clv.n === er.clv.n && ed.clv.beat === er.clv.beat
  && ed.clv.n === ER.clv.n && ed.clv.beat === ER.clv.beat, "and as /api/picks' edgeRecord has it, here and in production's read");

// Kept: a read with nothing written reads no rows; a pool leg grading, or the day turning, rebuilds.
reads = 0;
await get('/api/pick-rules');
ok(reads === 0, `read again, nothing new: the kept copy, no rows read (${reads})`);
sq.prepare("UPDATE daypicks SET result = 'miss' WHERE leg_id = '2026-12-04:1'").run();
await get('/api/pick-rules');
ok(reads === 1, `Dec 4's last leg grades: read again (${reads})`);
NOW = RealDate.parse('2026-12-05T09:00:00Z');                  // 1 AM Pacific, nothing written since
const next = (await get('/api/pick-rules')).entries;
const d4 = next.daily.find((d) => d.date === '2026-12-04');
ok(reads === 2 && d4 && d4.e.p2 === -1 && next.daily.length === F.days.length + 1,
  `past midnight with no write, Dec 4 joins the days: one of two landed, the 2 Power lost (${JSON.stringify(d4)})`);
const p2 = next.sizes.find((s) => s.key === 'p2');
ok(p2.days === 31 && p2.units === 11, `and its totals (2 Power 14 of 31, ${p2.units}u)`);

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exitCode = fail ? 1 : 0;
