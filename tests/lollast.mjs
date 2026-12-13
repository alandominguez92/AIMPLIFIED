// LoL teams' last series (2026-12-10). The owner: "add the other sports the previous teams they've
// played against and with the results of those stats like we've done for NBA, NFL, NHL"; their pick
// included "LoL teams". What has to hold:
//   - /api/lol-board: each series to come carries both teams' last five finished series from the LoL
//     log, newest first -- the day in California, the other team, won or lost, the maps each way,
//     the format, the league -- and every series of the pair in the last two years; a forfeit left
//     out; nothing read from Leaguepedia for it
//   - one feed_cache row for all of it (lol_last), kept half an hour, and cleared when results come
//     in, so a series just played shows on the next read
//   - a LoL leg on Picks carries its two teams', the picked one first, and the page draws it in team
//     form's place; the tab folds it under each series to come
//
// Real data: lolpicks.mjs's -- the 2026 maps before Aug 6 and Leaguepedia's answers to the Worker's
// own reads at Aug 8 12:00 and Aug 9 08:00 UTC -- the real worker, real SQLite.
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
console.log(`        seeded ${GAMES.length} maps and ${PLAYERS.length} player lines`);

console.log('\n-- Aug 8, 12:00 UTC: the series to come, and Picks --');
await fire();

console.log('\n-- Aug 8, 12:00 UTC --');
const ptDay = (ms) => new RealDate(ms).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
// What the lists should be, from the log itself, not lolLastOf.
function expect(at) {
  const all = sq.prepare('SELECT * FROM lolseries').all();
  const done = all.filter((s) => Date.parse(s.start) < at && Date.parse(s.start) >= at - 730 * 864e5 && (s.winner === 1 || s.winner === 2) && !s.ff)
    .sort((a, b) => (a.start < b.start ? 1 : a.start > b.start ? -1 : 0));
  const last = (team) => done.filter((s) => s.team1 === team || s.team2 === team).slice(0, 5).map((s) => {
    const one = s.team1 === team;
    return [ptDay(Date.parse(s.start)), one ? s.team2 : s.team1, (one ? s.winner === 1 : s.winner === 2) ? 1 : 0, one ? s.score1 : s.score2, one ? s.score2 : s.score1, s.bo, s.league];
  });
  const met = (a, b) => done.filter((s) => (s.team1 === a && s.team2 === b) || (s.team1 === b && s.team2 === a)).map((s) => [ptDay(Date.parse(s.start)), s.team1, s.team2, s.score1, s.score2, s.bo, s.league]);
  return { last, met, done };
}
let board = (await get('/api/lol-board')).body;
let E = expect(NOW);
const pre = board.matches.filter((m) => m.state === 'pre');
let bad = 0, withSeries = 0;
for (const m of pre) {
  const [a, b] = m.teams.map((t) => t.name);
  const want = { [a]: E.last(a), [b]: E.last(b), met: E.met(a, b) };
  if (want[a].length) withSeries++;
  if (JSON.stringify(m.last) !== JSON.stringify(want)) { bad++; if (bad < 3) console.log(`  ${a} v ${b}: ${JSON.stringify(m.last).slice(0, 200)} v ${JSON.stringify(want).slice(0, 200)}`); }
}
console.log(`  ${E.done.length} finished series in the log; ${pre.length} to come`);
ok(pre.length > 0 && bad === 0 && withSeries > 0, `every series to come: both teams' last five and their meetings as the log has them (${withSeries} teams with one)`);
ok(board.matches.filter((m) => m.state !== 'pre').every((m) => m.last === null), 'a series under way or played carries none');
ok(!asked.some((u) => /lol_last/.test(u)) && sq.prepare("SELECT 1 FROM feed_cache WHERE key = 'lol_last'").get(), 'one stored row, nothing asked of Leaguepedia for it');
const one = pre.find((m) => (m.last[m.teams[0].name] || []).length);
console.log(`  ${one.teams[0].name}: ${JSON.stringify(one.last[one.teams[0].name])}`);

console.log('\n-- Picks --');
let pk = (await get('/api/picks')).body;
let legs = lolLegs(pk.legs);
ok(legs.length > 0 && legs.every((l) => l.lolLast && l.lolLast.me.name === l.spec.player), `${legs.length} LoL legs, each with its teams' last series, the picked one first`);
ok(legs.every((l) => { const s = series(l.spec.gamePk), opp = l.spec.player === s.team1 ? s.team2 : s.team1;
  return JSON.stringify(l.lolLast.me.series) === JSON.stringify(E.last(l.spec.player)) && l.lolLast.opp.name === opp && JSON.stringify(l.lolLast.opp.series) === JSON.stringify(E.last(opp))
    && JSON.stringify(l.lolLast.met) === JSON.stringify(E.met(s.team1, s.team2)); }), 'as the log has them');

console.log('\n-- Aug 9, 08:00 UTC: results in --');
NOW = RealDate.parse('2026-08-09T08:00:00Z');
await fire();
E = expect(NOW);
const newly = E.done.filter((s) => Date.parse(s.start) > RealDate.parse('2026-08-08T12:00:00Z'));
board = (await get('/api/lol-board')).body;
const pre2 = board.matches.filter((m) => m.state === 'pre');
const teamsNew = new Set(newly.flatMap((s) => [s.team1, s.team2]));
const shows = pre2.filter((m) => m.teams.some((t) => teamsNew.has(t.name)));
ok(newly.length > 0 && shows.length > 0 && shows.every((m) => m.teams.every((t) => JSON.stringify(m.last[t.name]) === JSON.stringify(E.last(t.name)))),
  `${newly.length} series finished since: the next read has them (${shows.length} series to come with a team in one)`);

console.log('\n-- the page --');
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
function lift(nm) {
  let at = app.indexOf(`function ${nm}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${nm} =`);
  if (at < 0) throw new Error(`app.js has no ${nm}`);
  let depth = 0, seenB = false;
  for (let i = at; i < app.length; i++) {
    const c = app[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seenB = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seenB && depth === 0) {
      if (!isConst && c === '}') return app.slice(at, i + 1);
      if (isConst && (app[i + 1] === ';' || app[i + 1] === '\n')) return app.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${nm}`);
}
let P;
// lolName's regex has a bracket in it the lifter would miscount: taken whole, as one line.
const lolNameSrc = app.split('\n').find((l) => /^\s*const lolName = /.test(l));
try { P = new Function(lolNameSrc + '\n' + ['esc', 'ufcDay', 'lolLastHtml'].map(lift).join('\n') + '\nreturn { lolLastHtml };')(); }
catch (e) { console.log(`  FAIL  the block lifts out of app.js (${e.message})`); process.exit(1); }
// A series whose first team has played one (Aug 8's board), the leg's shape.
const L0 = { me: { name: one.teams[0].name, series: one.last[one.teams[0].name] }, opp: { name: one.teams[1].name, series: one.last[one.teams[1].name] } };
const html = P.lolLastHtml(L0.me, L0.opp, [['2026-07-20', L0.me.name, L0.opp.name, 2, 1, 3, 'LCS'], ['2026-06-01', L0.me.name, L0.opp.name, 0, 2, 3, 'LCS']], false);
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
console.log('  ' + text.slice(0, 320));
const s0 = L0.me.series[0];
ok(new RegExp(`Last series ${short(L0.me.name)} \\d-\\d in its last ${L0.me.series.length} series`).test(text) && /no finished series in the log/.test(P.lolLastHtml({ name: 'A', series: [] }, L0.me, [], false)), 'each team: "W-L in its last N series", or none in the log');
ok(text.includes(`${s0[2] ? 'W' : 'L'} ${s0[3]}-${s0[4]} v ${short(s0[1])}`) && text.includes(`Best of ${s0[5]} · ${s0[6]}`), `a series: "${s0[2] ? 'W' : 'L'} ${s0[3]}-${s0[4]} v ${short(s0[1])}", its format and league`);
ok(new RegExp(`Last 2 meetings: Jul 20, 2026: ${short(L0.me.name)} won 2-1; Jun 1, 2026: ${short(L0.opp.name)} won 2-0\\.`).test(text), 'the meetings: who won, the maps the winner\'s way first');
ok(/ufl short/.test(P.lolLastHtml(L0.me, L0.opp, [], true)) && !/meeting/.test(P.lolLastHtml(L0.me, L0.opp, [], true)), 'folded: the results alone');
ok(/const formBlock = ul \? ufcLastHtml\(ul\.me, ul\.opp, ul\.met, fold\)\n\s+: ll \? lolLastHtml\(ll\.me, ll\.opp, ll\.met, fold\)/.test(app), "the Picks card draws it in team form's place");
ok(/<details class="ufl-fold"><summary>Last series/.test(app), 'the LoL tab folds it under each series to come');
ok(P.lolLastHtml({ name: 'A', series: [] }, { name: 'B', series: [] }, [], false) === '' && /lastIn \? `<details class="ufl-fold"><summary>Last series/.test(app), 'neither with a series and no meeting: no block, no fold');

// 2026-12-12, the owner: "show the moneyline and teams played on the LoL tab too": each team's last five
// series under its name on the tab, oldest to latest, each over the team it played (its broadcast code).
let Q;
try { Q = new Function(lolNameSrc + '\n' + ['esc', 'ufcDay', 'LOL_CODES', 'lolShort', 'lolL5Html'].map(lift).join('\n') + '\nreturn { lolShort, lolL5Html };')(); }
catch (e) { ok(false, `the row lifts out of app.js (${e.message})`); }
if (Q) {
  const ss = L0.me.series, row = Q.lolL5Html(ss), marks = row.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  console.log(`  ${L0.me.name}: ${marks}`);
  const want = ss.slice(0, 5).reverse().map((x) => `${x[2] ? 'W' : 'L'} ${Q.lolShort(x[1])}`).join(' ');
  ok(marks === want && row.includes(`title="${ss[0][2] ? 'W' : 'L'} ${ss[0][3]}-${ss[0][4]} v ${short(ss[0][1])}`), `oldest to latest, each over the team it played, the full name and score on hover ("${want}")`);
  ok(Q.lolShort('Bilibili Gaming') === 'BLG' && Q.lolShort('G2 Esports') === 'G2' && Q.lolShort('Hanwha Life Esports') === 'HLE'
    && Q.lolShort('LYON (2024 American Team)') === 'LYON' && Q.lolShort('Shifters') === 'SHI' && Q.lolShort('DN SOOPers') === 'DS', 'broadcast codes, initials for a team without one');
  ok(Q.lolL5Html([]) === '' && Q.lolL5Html(undefined) === '', 'no series in the log: no row');
}
ok(/\$\{m\.state === 'pre' && m\.last && x\.name \? lolL5Html\(m\.last\[x\.name\]\) : ''\}<\/span>/.test(lift('lolMatchHtml')), 'each series to come draws it under both names');
ok(/% to win the series<\/span>/.test(lift('lolPropsHtml')), "the kills/assists/deaths views name each team's series chance");

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
