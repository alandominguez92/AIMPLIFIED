// League of Legends on Picks (2026-11-28, step two of the LoL plan; the owner: "yes PrizePicks has LoL
// team picks, go ahead with step 2"). What has to hold:
//   - each LCK, LPL, LEC and LCS series starting in the next day whose favourite the LoL tab gives 75%+
//     with both teams eight maps into the season (the tab's star) is a Picks leg at that chance, with
//     no price, no book link and no price history; none under the bar, none with a team under eight
//     maps, none further off than a day
//   - in the moneyline entry's pool (PrizePicks takes LoL team picks), and not the PrizePicks entry's,
//     which keeps its player picks and one NFL team pick; DraftKings, with no price, refuses it
//   - graded from the series' result: the list's legs, the dropped ones and why they left (the chance
//     under the bar, the favourite changed, a forfeit), a logged entry's legs; the kind's record from
//     the LoL log, rebuilt once a grade raises its flag
//   - the list's read of the LoL log goes through an index; the rules panel has the kind on, its line,
//     and LoL's props logged only; the page names the kind and draws the leg
//
// Real data: the 2026 maps before Aug 6 (lol-games-2026.json, lol-players-2026.json) and Leaguepedia's
// answers to the Worker's own queries at Aug 8 12:00, Aug 9 08:00 and Aug 9 10:00 UTC
// (lol-cargo-202608.json), as tests/lolprops.mjs replays them. Stand-ins, said where they are: a newly
// promoted team with no maps this season, and three listed series moved off the bar by hand after the
// last recorded read (none of the recorded reads moves a listed favourite under it), one a forfeit.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const FIX = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-08-08T12:00:00Z');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

const GAMES = FIX('lol-games-2026.json').games, PLAYERS = FIX('lol-players-2026.json').players, READS = FIX('lol-cargo-202608.json').reads;
const asked = [], unknown = [];
globalThis.fetch = async (u) => {
  const url = String(u);
  if (!url.startsWith('https://lol.fandom.com/')) return new Response('{}', { status: 404 });
  asked.push(url);
  const hit = READS.find((r) => r.url === url);
  if (!hit) { unknown.push(url); return new Response('{}', { status: 404 }); }
  return new Response(hit.body, { status: hit.status, headers: { 'content-type': 'application/json' } });
};
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
// D1 refuses a statement with more than 100 bound values. And the LoL log's reads, kept while asked.
let binds = 0, seen = null;
const exec = (sql, args, mode) => { if (args.length > 100) throw new Error('D1: too many SQL variables (' + args.length + ')'); binds = Math.max(binds, args.length);
  const a = args.map(norm);
  if (seen && /FROM lolseries/.test(sql)) seen.push({ sql, a });
  const st = sq.prepare(sql);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; },
  batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const env = { DB };
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const call = async (u, init) => { try { return await mod.default.fetch(new Request('https://x' + u, init), env, { waitUntil: () => {} }); } catch (e) { return new Response(JSON.stringify({ thrown: String(e) }), { status: 599 }); } };
const get = async (u, init) => { const r = await call(u, init); return { status: r.status, body: await r.json().catch(() => null) }; };
const fire = async () => { const jobs = []; await mod.default.scheduled({ cron: '1-59/2 * * * *', scheduledTime: NOW }, env, { waitUntil: (p) => jobs.push(p) }); await Promise.allSettled(jobs); };
const tablesOf = (u) => new URL(u).searchParams.get('tables');
const KEY = 'lol-picks-test-key-0001';
const entries = (body) => (body ? get('/api/entries', { method: 'POST', headers: { 'content-type': 'application/json', 'x-entry-key': KEY }, body: JSON.stringify(body) })
  : get('/api/entries', { headers: { 'x-entry-key': KEY } }));
const iso = (ms) => new RealDate(ms).toISOString();
const r1 = (x) => Math.round(x * 10) / 10;
const short = (n) => String(n).replace(/\s*\([^)]*\)\s*$/, '');
const series = (id) => sq.prepare('SELECT * FROM lolseries WHERE match_id = ?').get(id);
const favOf = (s) => (s.p1 >= 50 ? 1 : 2), pFavOf = (s) => (s.p1 >= 50 ? s.p1 : r1(100 - s.p1));
const warmOf = (s) => s.maps1 >= 8 && s.maps2 >= 8;
const barOf = (s) => s.p1 != null && !s.ff && warmOf(s) && pFavOf(s) >= 75;
// The series starting in the next day, from the log itself.
const nextDay = () => sq.prepare('SELECT * FROM lolseries WHERE start > ? AND start <= ? AND graded_at IS NULL ORDER BY start').all(iso(NOW), iso(NOW + 864e5));
const lolLegs = (list) => (list || []).filter((l) => l.kind === 'lol_ml');
const name = (s) => `${short(s.team1)} v ${short(s.team2)}`;
// A listed leg against its series' row.
function legBad(l, s) {
  const fav = favOf(s), team = fav === 1 ? s.team1 : s.team2, opp = fav === 1 ? s.team2 : s.team1, p = pFavOf(s), sp = l.spec || {};
  return [l.legId !== `lol:ml:${s.match_id}:${fav}` && `id ${l.legId}`, l.title !== `${short(team)} ML` && `title ${l.title}`,
    l.sub !== `v ${short(opp)} · Best of ${s.bo} · no book price` && `sub ${l.sub}`, l.league !== `LoL · ${s.league}` && `league ${l.league}`,
    l.p !== p && `p ${l.p} (${p})`, l.commence !== s.start && `start ${l.commence}`, l.odds !== null && `odds ${l.odds}`,
    (l.books || l.link || l.hist) && 'a book link or price history', l.sport !== 'lol' && `sport ${l.sport}`,
    l.kindLabel !== 'LoL series favourite, both teams 8+ maps' && `kind ${l.kindLabel}`,
    (sp.sport !== 'lol' || sp.gamePk !== s.match_id || sp.player !== team || sp.team !== short(team) || sp.market !== 'ml'
      || sp.side !== (fav === 1 ? 'team1' : 'team2') || sp.book.win !== p || sp.book.price !== null || sp.book.line !== null || sp.pp !== null) && `spec ${JSON.stringify(sp)}`]
    .filter(Boolean);
}
const legsSay = (ls) => ls.map((l) => `${l.title} ${l.p}%`).join(', ') || 'none';

console.log('-- the season to Aug 6, and a newly promoted team (a stand-in) --');
ok((await get('/api/lol-board')).status === 200, '/api/lol-board answers');
const ins = sq.prepare('INSERT INTO lolgames (game_id, match_id, league, year, start, blue, red, winner) VALUES (?,?,?,2026,?,?,?,?)');
for (const g of GAMES) ins.run(g[0], g[1], g[2], g[3], g[4], g[5], g[6]);
const byGame = new Map(GAMES.map((g) => [g[0], g]));
const insP = sq.prepare(`INSERT INTO lolplayers (game_id, player, match_id, league, year, start, team, role, champion, kills, deaths, assists, team_kills, win)
  VALUES (?,?,?,?,2026,?,?,?,?,?,?,?,?,?)`);
for (const p of PLAYERS) { const g = byGame.get(p[0]); insP.run(p[0], p[1], g[1], g[2], g[3], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9]); }
// Stand-in: a side with no maps this season, as every team has in January, against G2, at a time
// the schedule has nothing.
const NEWBIE = 'stand-in: Newcomers v G2 Esports';
sq.prepare(`INSERT INTO lolseries (match_id, league, page, year, start, date, bo, team1, team2, read_at) VALUES (?, 'LEC', 'LEC/2026 Season/Summer Season', 2026, ?, '2026-08-09', 3, 'Newcomers', 'G2 Esports', ?)`)
  .run(NEWBIE, '2026-08-09T09:30:00.000Z', iso(NOW));
console.log(`        seeded ${GAMES.length} maps and ${PLAYERS.length} player lines`);

console.log('\n-- Aug 8, 12:00 UTC: the series to come, and Picks --');
await fire();
ok(asked.map(tablesOf).join(',') === 'MatchSchedule=MS,ScoreboardPlayers=SP,Tournaments=T' && unknown.length === 0, `the reads are the recorded ones (${asked.map(tablesOf).join(', ')})`);
let board = (await get('/api/lol-board')).body;
seen = [];
let pk = (await get('/api/picks')).body;
const t1Reads = seen; seen = null;
ok(pk && !pk.error && !pk.logError && !pk.recordError, `/api/picks answers (${pk && (pk.error || pk.logError || pk.recordError || 'no error')})`);
let due = nextDay(), want = due.filter(barOf);
let got = lolLegs(pk.legs);
for (const s of due) console.log(`        ${s.start.slice(5, 16)} ${s.league} ${name(s)}: ${short(favOf(s) === 1 ? s.team1 : s.team2)} ${pFavOf(s)}%, maps ${s.maps1}/${s.maps2}${barOf(s) ? '  ★' : ''}`);
ok(want.length === 2 && got.length === want.length && want.every((s, i) => got.some((l) => l.legId === `lol:ml:${s.match_id}:${favOf(s)}`)),
  `the series starting in the next day at 75%+ with both teams eight maps in are on Picks: ${legsSay(got)}`);
const bad = got.flatMap((l) => { const s = due.find((x) => l.legId.startsWith(`lol:ml:${x.match_id}:`)); return s ? legBad(l, s).map((b) => `${l.title}: ${b}`) : [`${l.title}: no series`]; });
ok(bad.length === 0, `each at the tab's chance for the favourite, "<team> ML", the opponent and format, no price, no book link${bad.length ? '\n          ' + bad.join('\n          ') : ''}`);
const starred = board.matches.filter((m) => m.state === 'pre' && m.bar && Date.parse(m.start) <= NOW + 864e5);
ok(starred.length === got.length && starred.every((m) => got.some((l) => l.legId === `lol:ml:${m.id}:${m.fav}` && l.p === m.pFav)),
  `the same series the LoL tab stars, at the same chances (${starred.map((m) => `${short(m.teams[m.fav - 1].name)} ${m.pFav}%`).join(', ')})`);
const under = due.filter((s) => s.p1 != null && warmOf(s) && pFavOf(s) < 75);
ok(under.length >= 5 && under.every((s) => !got.some((l) => l.legId.startsWith(`lol:ml:${s.match_id}:`))), `none of the ${under.length} under 75% (the best of them ${Math.max(...under.map(pFavOf))}%)`);
const nb = series(NEWBIE);
ok(nb.p1 != null && pFavOf(nb) >= 75 && nb.maps1 === 0 && !got.some((l) => l.legId.startsWith(`lol:ml:${NEWBIE}:`))
  && !board.matches.find((m) => m.id === NEWBIE).bar, `G2 at ${pFavOf(nb)}% against a side with no maps this season (the stand-in): not on Picks, and no star on the tab`);
const later = sq.prepare('SELECT * FROM lolseries WHERE start > ? ORDER BY start').all(iso(NOW + 864e5)).filter(barOf)[0];
ok(later && !got.some((l) => l.legId.startsWith(`lol:ml:${later.match_id}:`)),
  `${name(later)}, ${pFavOf(later)}% but ${Math.round((Date.parse(later.start) - NOW) / 3600e3)} hours off: not yet`);
const plan = t1Reads.filter((x) => /start > \?/.test(x.sql)).map((x) => sq.prepare('EXPLAIN QUERY PLAN ' + x.sql).all(...x.a).map((r) => r.detail).join(' | '));
ok(plan.length === 1 && /SEARCH lolseries USING INDEX lolseries_start/.test(plan[0]), `the list reads the LoL log through lolseries_start (${plan.join(' ;; ') || 'no read'})`);
const C9 = got[0], TES = got[1];
ok(C9 && C9.title === 'Cloud9 ML' && TES && TES.title === 'Top Esports ML', 'Cloud9 (Aug 8, Pacific) first, Top Esports (Aug 9) second');
ok(pk.mlPool.length === 1 && pk.mlPool[0].legId === C9.legId && pk.mlNextAt === C9.commence,
  `the moneyline entry's pool is the first day's: ${legsSay(pk.mlPool)}; the next day's takes over at its start (${pk.mlNextAt})`);
ok(!lolLegs(pk.ppPool).length, 'none in the PrizePicks entry\'s pool, which keeps its player picks and one NFL team pick');
const kind = pk.kinds.lol_ml;
ok(kind && kind.min === 75 && kind.label === 'LoL series favourite, both teams 8+ maps' && kind.record && kind.record.n === 0 && C9.record.n === 0
  && pk.rules.lol_ml === 'LoL series favourite, both teams 8+ maps, 75%+', `the kind: "${pk.rules.lol_ml}", nothing graded yet`);
ok(typeof C9.kellyP === 'number' && C9.kellyP === C9.p && C9.betAt < 0 && C9.ev === undefined, `no price, so no edge: its fair price is ${C9.betAt}`);
const day = (id) => sq.prepare('SELECT * FROM daypicks WHERE leg_id = ?').get(id);
ok(day(C9.legId).on_list === 1 && day(C9.legId).in_ml === 1 && day(C9.legId).date === '2026-08-08' && day(TES.legId).on_list === 1 && day(TES.legId).date === '2026-08-09'
  && day(C9.legId).team === 'Cloud9' && day(C9.legId).game_id === C9.spec.gamePk, 'both logged as listed, Cloud9 in the moneyline entry too, each on its Pacific day');

console.log('\n-- an entry with both, and DraftKings --');
const legOf = (x) => ({ sport: x.spec.sport, date: x.spec.date, gamePk: x.spec.gamePk, player: x.spec.player, team: x.spec.team, market: 'ml',
  side: x.spec.side, price: x.spec.book.price, modelProb: x.spec.book.win });     // as the slip's entryLegFrom sends a moneyline
let e = await entries({ action: 'create', entry: { book: 'pp', kind: 'power', stake: 10, legs: [legOf(C9), legOf(TES)] } });
const eid = e.body && e.body.id;
const el = sq.prepare('SELECT * FROM entry_legs WHERE entry_id = ? ORDER BY idx').all(eid);
ok(e.status === 200 && el.length === 2 && el.every((l) => l.sport === 'lol' && l.market === 'ml' && l.result == null) && el[0].game_id === 'g' + C9.spec.gamePk
  && el[0].player === 'Cloud9' && el[1].side === TES.spec.side, `a 2-pick Power logged: ${el.map((l) => `${l.player} (${l.side})`).join(', ')}`);
e = await entries({ action: 'create', entry: { book: 'dk', kind: 'straight', stake: 10, legs: [legOf(C9)] } });
ok(e.status === 400 && /odds/.test(e.body.error), `DraftKings, which has no price for it: "${e.body.error}"`);

console.log('\n-- Aug 9, 08:00 UTC: Cloud9 v Disguised over --');
NOW = RealDate.parse('2026-08-09T08:00:00Z');
sq.prepare("UPDATE rec_dirty SET dirty = 0 WHERE k = 'pick-kinds'").run();
asked.length = 0;
await fire();
ok(asked.map(tablesOf).join(',') === 'MatchSchedule=MS,ScoreboardPlayers=SP' && unknown.length === 0, `the recorded reads (${asked.map(tablesOf).join(', ')})`);
const c9s = series(C9.spec.gamePk);
ok(c9s.result === 'win' && c9s.winner === 1, `${name(c9s)}: ${c9s.score1}-${c9s.score2}, the favourite's win in the LoL log`);
ok(sq.prepare("SELECT dirty FROM rec_dirty WHERE k = 'pick-kinds'").get().dirty === 1
  && sq.prepare("SELECT 1 FROM sqlite_master WHERE type = 'trigger' AND name = 'rec_pick_kinds_lolseries_u'").get(), 'the grade raised the kinds\' record flag (its trigger on lolseries)');
board = (await get('/api/lol-board')).body;
pk = (await get('/api/picks')).body;
ok(day(C9.legId).result === 'hit', `Cloud9 graded on the list: ${day(C9.legId).result}`);
const recNow = () => { let n = 0, hit = 0; for (const s of sq.prepare("SELECT * FROM lolseries WHERE result IN ('win','loss')").all()) if (barOf(s)) { n++; if (s.result === 'win') hit++; } return { n, hit }; };
let rn = recNow();
ok(rn.n === 1 && pk.kinds.lol_ml.record.n === rn.n && pk.kinds.lol_ml.record.hit === rn.hit && board.record.picks.n === rn.n && board.record.picks.hit === rn.hit,
  `the kind's record from the LoL log: ${pk.kinds.lol_ml.record.hit} of ${pk.kinds.lol_ml.record.n}, as the tab's ★ record`);
due = nextDay(); want = due.filter(barOf); got = lolLegs(pk.legs);
ok(want.length === 4 && got.length === 4 && want.every((s) => got.some((l) => l.legId === `lol:ml:${s.match_id}:${favOf(s)}` && !legBad(l, s).length)),
  `the next day's at the new chances: ${legsSay(got)}`);
const LYON = got.find((l) => /LYON/.test(l.title));
ok(LYON && LYON.title === 'LYON ML' && LYON.spec.player === 'LYON (2024 American Team)' && LYON.spec.team === 'LYON',
  `Leaguepedia's "${LYON && LYON.spec.player}" reads "${LYON && LYON.title}", the name its result is read by kept`);
const byP = [...got].sort((a, b) => b.p - a.p);
ok(pk.mlPool.length === 4 && pk.mlPool.every((l, i) => l.legId === byP[i].legId) && pk.mlEntries.length === 3
  && pk.mlEntries[0].allLand === r1(byP[0].p * byP[1].p / 100) && pk.mlEntries[2].legs === 4,
  `all four in the moneyline entry, best first; the 2-pick lands ${pk.mlEntries[0].allLand}% (${pk.mlEntries.map((x) => `${x.entry} EV ${x.ev}%`).join(', ')})`);
e = await entries();
let mine = e.body.entries.find((x) => x.id === eid);
ok(mine && mine.status === 'open' && mine.legs[0].result === 'win' && mine.legs[0].graded_by === 'auto' && mine.legs[1].result == null,
  `the entry's Cloud9 leg: ${mine && mine.legs[0].result}; Top Esports still to play`);

console.log('\n-- Aug 9, 10:00 UTC, the last recorded read; then three series moved off the bar (stand-ins) --');
NOW = RealDate.parse('2026-08-09T10:00:00Z');
asked.length = 0;
await fire();
ok(asked.map(tablesOf).join(',') === 'ScoreboardPlayers=SP' && unknown.length === 0, `the recorded read (${asked.map(tablesOf).join(', ')})`);
const tesS = series(TES.spec.gamePk);
ok(tesS.result === 'win' && day(TES.legId).on_list === 1 && day(TES.legId).result == null, `${name(tesS)} under way since 09:00, still listed as it was at the start`);
const [G2, KC] = [got.find((l) => /G2/.test(l.title)), got.find((l) => /Karmine/.test(l.title))];
ok(G2 && KC && LYON, 'G2, Karmine Corp and LYON were on the list');
sq.prepare('UPDATE lolseries SET p1 = 30 WHERE match_id = ?').run(G2.spec.gamePk);          // G2 to 70%
sq.prepare('UPDATE lolseries SET p1 = 60 WHERE match_id = ?').run(KC.spec.gamePk);          // Fnatic the favourite
sq.prepare("UPDATE lolseries SET ff = '1' WHERE match_id = ?").run(LYON.spec.gamePk);       // a forfeit
NOW = RealDate.parse('2026-08-09T10:30:00Z');
pk = (await get('/api/picks')).body;
ok(!lolLegs(pk.legs).length && [G2, KC, LYON].every((l) => day(l.legId).on_list === 0 && day(l.legId).seen_at === '2026-08-09T08:00:00.000Z'),
  'all three off the list, each last listed at 08:00');
ok(pk.kinds.lol_ml.record.n === 2 && pk.kinds.lol_ml.record.hit === 2, `the record with Top Esports' win, graded by the 10:00 read: ${pk.kinds.lol_ml.record.hit} of ${pk.kinds.lol_ml.record.n}`);

console.log('\n-- Aug 9, 11:05 and 22:30 UTC: the rest graded --');
NOW = RealDate.parse('2026-08-09T11:05:00Z');
pk = (await get('/api/picks')).body;
ok(day(TES.legId).result === 'hit', `Top Esports graded on the list: ${day(TES.legId).result}`);
e = await entries();
mine = e.body.entries.find((x) => x.id === eid);
ok(mine && mine.status === 'settled' && mine.legs.every((l) => l.result === 'win') && mine.payout === 30, `the entry settled: both legs won, ${mine && mine.payout} on 10 at the 2-pick Power's 3x`);
NOW = RealDate.parse('2026-08-09T22:30:00Z');
pk = (await get('/api/picks')).body;
const days = (pk.record && pk.record.history && pk.record.history.days) || [];
const aug9 = days.find((d) => d.date === '2026-08-09') || {};
const drop = (l) => (aug9.dropped || []).find((x) => x.label === l.title) || {};
ok(drop(G2).why === 'its chance was 70% by the start, under the 75% bar' && drop(G2).result === 'hit', `G2: "${drop(G2).why}", and it won (${drop(G2).result})`);
ok(drop(KC).why === 'the favourite became Fnatic' && drop(KC).result == null, `Karmine Corp: "${drop(KC).why}", no result for a leg that changed sides`);
ok(drop(LYON).why === 'a forfeit: the series was not played' && drop(LYON).result === 'void', `LYON: "${drop(LYON).why}" (${drop(LYON).result})`);
ok(pk.record.legs.n === 2 && pk.record.legs.hit === 2, `the list's record: the two listed at their start, ${pk.record.legs.hit} of ${pk.record.legs.n}`);

console.log('\n-- the rules panel --');
const rules = (await get('/api/pick-rules')).body;
const on = rules.kinds.filter((k) => k.status === 'on'), li = on.findIndex((k) => k.kind === 'lol_ml');
const lk = on[li] || {};
ok(lk.sport === 'lol' && lk.min === 75 && lk.record && lk.record.n === 2 && lk.changes.length === 1 && lk.changes[0].date === '2026-11-28' && /131 of 160/.test(lk.changes[0].what),
  `LoL on, its record ${lk.record && lk.record.hit} of ${lk.record && lk.record.n}: "${lk.changes && lk.changes[0].what}"`);
ok(li > 0 && on[li - 1].sport === 'ufc' && on.slice(li + 1).every((k) => k.sport === 'mlb'), 'listed after the UFC and before MLB, as the tabs run');
ok(rules.loggedOnly.some((x) => /^LoL kills, assists and deaths/.test(x)), `and LoL's props logged only: "${rules.loggedOnly.find((x) => /^LoL/.test(x))}"`);
ok(binds <= 100, `no statement past D1's 100 bound values (the most: ${binds})`);

console.log('\n-- the page --');
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
function lift(nm) {
  let at = app.indexOf(`function ${nm}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${nm} =`);
  if (at < 0) throw new Error(`app.js has no ${nm}`);
  let depth = 0, open = false;
  for (let i = at; i < app.length; i++) {
    const ch = app[i];
    if (ch === '{' || ch === '(' || ch === '[') { depth++; open = true; } else if (ch === '}' || ch === ')' || ch === ']') depth--;
    if (open && depth === 0) {
      if (!isConst && ch === '}') return app.slice(at, i + 1);
      if (isConst && (app[i + 1] === ';' || app[i + 1] === '\n')) return app.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${nm}`);
}
// As tests/faces.mjs lifts the big card.
const names = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'mlStakeTitle', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'PP_BREAK_EVEN', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'legLastTenHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText', 'heroInjLine', 'heroLegHtml'];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const P = new Function('state', 'esc', names.map((n) => lift(n)).join('\n') + '\nreturn { PICK_BOARD, PICK_SPORT, pickLeg, initialsOf, heroLegHtml };')({ slip: {} }, esc);
ok(P.PICK_BOARD.lol_ml === 'LoL ML' && P.PICK_SPORT.lol === 'LoL' && P.pickLeg(C9).board === 'LoL ML', 'the kind and the sport have names: "LoL ML", "LoL"');
ok(P.initialsOf('T1', 'T1') === 'T1' && P.initialsOf('G2 Esports', 'G2 Esports') === 'GE' && P.initialsOf('LAD', 'LAD') === 'LAD' && P.initialsOf('Liverpool', 'Liverpool') === 'LIV',
  `a short name with a digit stays whole: T1 reads ${P.initialsOf('T1', 'T1')} (G2 Esports ${P.initialsOf('G2 Esports', 'G2 Esports')}, LAD and Liverpool as before)`);
const hero = P.heroLegHtml(C9, {});
const text = hero.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
ok(/Cloud9/.test(text) && /Moneyline/.test(text) && /81%/.test(text) && /v Disguised · Best of 3 · no book price/.test(text) && /LoL · LCS/.test(text)
  && !/needs/.test(text) && !/hl-odds|hl-edge|bet-link/.test(hero), `the big card: Cloud9, Moneyline, 81%, "v Disguised · Best of 3 · no book price", no price line or book button`);

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
