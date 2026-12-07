// Live Now follows the NFL passing-TD unders on Picks of the day (2026-12-07, the owner's
// "NFL legs on Live", chosen Dec 5). What has to hold:
//   - a leg on the list or in the PrizePicks entry, its game under way, gets a card on Live Now:
//     the quarterback, his passing TDs against the line, Under, on Picks, his team from the box
//   - the stat and the clock come from site.api's summary, which ran ahead of the cdn box score
//     at every read through HOU @ PIT; the box is read when the summary fails
//   - the card wears the clock of whichever read is further on, the summary's or the scoreboard's,
//     and Final once the summary has it
//   - cashing/live/cooling by liveUnderState at the mean the sharp chance implies (Poisson)
//   - a leg off the list and out of the entry, or not yet started, gets no card
//
// Real data (tests/fixtures/espn-nfl-live-ptd-20261206.json): ESPN's reads recorded through
// HOU @ PIT on Dec 6 (the cdn scoreboard, site.api summary and cdn box score at three moments,
// trimmed to status, score and passing), and Stroud's row as production's
// /api/gmpicks-export?sport=nflptd served it. Real SQLite and the real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'espn-nfl-live-ptd-20261206.json'), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = 0;
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
// The recorded reads by URL, at the moment the test is at.
let moment = null, summaryDown = false;
const reads = [];
const reply = (j) => new Response(JSON.stringify(j), { status: 200, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u) => {
  const url = String(u && u.url ? u.url : u);
  reads.push(url);
  if (moment && /cdn\.espn\.com\/core\/nfl\/scoreboard\?xhr=1$/.test(url)) return reply(moment.sb);
  if (moment && /site\.api\.espn\.com\/apis\/site\/v2\/sports\/football\/nfl\/summary\?event=401873107$/.test(url)) return summaryDown ? new Response('', { status: 503 }) : reply(moment.sum);
  if (moment && /cdn\.espn\.com\/core\/nfl\/boxscore\?xhr=1&gameId=401873107$/.test(url)) return reply(moment.box);
  return new Response('{}', { status: 404 });
};
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
function exec(sql, args, mode) {
  const st = sq.prepare(sql);
  const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} };
  if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } };
}
const DB = {
  prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
    all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
    run: async () => exec(s.sql, s.args, 'run') }; return s; },
  batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')),
};
const env = { DB };
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

// ---- the log: Stroud's row as production has it, and his leg on Picks ------------------------
NOW = RealDate.parse('2026-12-06T20:00:00Z');
await get('/api/gmpicks-export?sport=nflptd');                    // the gmpicks table
await get('/api/live-now');                                       // the daypicks table
const g = F.gmpicks;
const cols = Object.keys(g).filter((k) => sq.prepare('SELECT * FROM pragma_table_info(\'gmpicks\') WHERE name = ?').get(k));
sq.prepare(`INSERT INTO gmpicks (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map((k) => norm(g[k])));
sq.prepare('UPDATE gmpicks SET result = NULL, home_score = NULL').run();   // in progress, as it was then
const [event, player] = g.game_id.split('|');
const legId = `nfl:ptd:${event}:${player}`;
sq.prepare(`INSERT INTO daypicks (date, leg_id, kind, src_date, game_id, market, label, p, commence, on_list, in_pool)
  VALUES (?, ?, 'nfl_ptd', ?, ?, 'pass_tds', ?, ?, ?, 0, 1)`).run('2026-12-06', legId, g.date, g.game_id, `${player} Under 1.5 Pass TDs`, g.win_prob, g.commence);

const at = async (t, opts = {}) => {
  moment = F.moments[t]; summaryDown = !!opts.summaryDown; reads.length = 0;
  NOW = RealDate.parse(t.replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, '$1-$2-$3T$4:$5:$6Z'));
  const rows = await get('/api/live-now');
  return (Array.isArray(rows) ? rows : []).filter((c) => c.sport === 'nfl');
};

// ---- before kickoff: nothing -------------------------------------------------------------------
moment = F.moments['20261207T030642Z'];
NOW = RealDate.parse('2026-12-07T01:00:00Z');
let cards = (await get('/api/live-now')).filter((c) => c.sport === 'nfl');
ok(cards.length === 0, 'before kickoff (6:00 PM PT, kickoff 6:20) Stroud has no card');

// ---- 3rd quarter: no touchdown yet ---------------------------------------------------------------
cards = await at('20261207T030642Z');
let c = cards[0] || {};
console.log('    3rd quarter:', JSON.stringify(c));
ok(cards.length === 1 && c.name === 'C.J. Stroud' && c.team === 'HOU', 'in the 3rd quarter the entry\'s leg has a card: C.J. Stroud, HOU');
ok(c.stat === 0 && c.line === 1.5 && c.side === 'Under' && c.statLabel === 'Pass TDs' && c.onPicks === true, '0 Pass TDs, Under 1.5, on Picks');
ok(c.inning === 'Q3 9:33', `the summary's clock, further on than the scoreboard's (${c.inning})`);
ok(c.state === 'live', `0 with the 4th to come is live, not yet cashing (${c.state})`);
ok(/^\d+\/\d+, \d+ yds$/.test(c.note || ''), `the note gives his passing line (${c.note})`);
ok(/^HOU \d+ – PIT \d+$/.test(c.matchup || ''), `the score, away first (${c.matchup})`);
ok(reads.some((u) => /site\.api\.espn\.com.*summary\?event=401873107/.test(u)) && !reads.some((u) => /core\/nfl\/boxscore/.test(u)),
  'the summary is read, and with it answering, the cdn box is not');

// ---- 4th quarter, 12:15 left: one touchdown, under 1.5 -------------------------------------------
cards = await at('20261207T033349Z');
c = cards[0] || {};
console.log('    4th quarter:', JSON.stringify(c));
ok(c.stat === 1 && c.inning === 'Q4 12:15', `his touchdown and the summary's clock (${c.stat}, ${c.inning}; scoreboard 13:37, box 15:00)`);
ok(c.state === 'live', `1 against Under 1.5 with 12:15 left, at 1.19 a game: about 78% to stay under, short of the 80% that calls it cashing (${c.state})`);

// ---- the summary down: the cdn box, and the scoreboard's clock -----------------------------------
cards = await at('20261207T033349Z', { summaryDown: true });
c = cards[0] || {};
ok(c.stat === 1 && reads.some((u) => /core\/nfl\/boxscore\?xhr=1&gameId=401873107/.test(u)), 'with the summary down the box is read and still has his touchdown');
ok(c.inning === 'Q4 13:37', `the box at 15:00 is behind the scoreboard at 13:37: the scoreboard's clock (${c.inning})`);
ok(c.state === 'live', `about 76% with 13:37 left: live, not cashing (${c.state})`);

// ---- Final on the summary, the scoreboard still at 1:52 ------------------------------------------
cards = await at('20261207T040959Z');
c = cards[0] || {};
console.log('    final:', JSON.stringify(c));
ok(c.inning === 'Final' && c.state === 'cashing' && c.stat === 1, `the summary's Final, 1 under 1.5, cashing (${c.inning}, ${c.state})`);

// ---- off Picks: no card --------------------------------------------------------------------------
sq.prepare('UPDATE daypicks SET in_pool = 0').run();
cards = await at('20261207T033349Z');
ok(cards.length === 0, 'off the list and out of the entry, the leg is not followed');
sq.prepare('UPDATE daypicks SET on_list = 1').run();
cards = await at('20261207T033349Z');
ok(cards.length === 1, 'on the list, it is');

// ---- the mean a chance implies ---------------------------------------------------------------------
const lift = (name) => { const s = src.indexOf(`function ${name}(`); let d = 0, i = src.indexOf('{', s);
  for (; i < src.length; i++) { if (src[i] === '{') d++; else if (src[i] === '}' && --d === 0) break; } return src.slice(s, i + 1); };
const mean = new Function(lift('poissonMeanForUnder') + '\nreturn poissonMeanForUnder;')();
const m = mean(0.668, 1.5);
ok(Math.abs(Math.exp(-m) * (1 + m) - 0.668) < 1e-6 && Math.abs(m - 1.19) < 0.01, `66.8% under 1.5 is ${m.toFixed(3)} touchdowns a game`);
ok(mean(null, 1.5) === null && mean(1, 1.5) === null, 'no chance, no mean');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
