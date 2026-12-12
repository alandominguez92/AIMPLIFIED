// Soccer player props on Picks (2026-12-10). The owner, asked what to add for soccer: "Soccer player
// props", on Picks and in the PrizePicks entry. The rule (PICK_KINDS.soccer_pp): an Under the Soccer
// tab's model gives 70%+, a starter in a posted lineup (the log only has those), at the line the card
// showed, or at the PrizePicks line you set on the card where there is one. What has to hold:
//   - the qualifying Unders are legs, titled "<player> Under <line> <stat>", the clubs on the game
//     line and, at the app's own line, "check PrizePicks has <line>"
//   - a line you set is the leg's line and chance; set where the Under no longer clears, it's off
//   - one leg a match on the list and in the PrizePicks entry, as every game
//   - the kind's record counts the log's graded 70%+ Unders; the rules list names it
//   - a listed leg grades at the line it was listed at: the card's row, or the line you set
//   - the lineup job reads the board only for a match inside the lineup window with no rows yet
//
// Real data (tests/fixtures/socpicks-20261210.json): production's /api/soccer-props?expected=1 rows
// for TSG Hoffenheim at Anderlecht (Europa League, Dec 10, 09:45 UTC; the expected starters, the
// shape the board logs once the lineup posts) and ESPN's Europa League scoreboard for that day.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'socpicks-20261210.json'), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-12-10T17:00:00Z');                 // 45 minutes before kickoff
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
const fetched = [];
globalThis.fetch = async (u) => {
  const url = String(u && u.url ? u.url : u);
  fetched.push(url);
  if (/soccer\/uefa\.europa\/scoreboard\?dates=20261210/.test(url)) return new Response(JSON.stringify(F.scoreboard), { status: 200, headers: { 'content-type': 'application/json' } });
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

// ---- the log, as the board writes a posted lineup's rows ---------------------------------------
await get('/api/picks');
const M = F.match;
const logRow = sq.prepare(`INSERT INTO socprops (date, game_id, player_id, market, player, team, opp, league, commence, proj, line, p_under, p_over, n_recent, logged_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
for (const r of M.rows) logRow.run('2026-12-10', M.id, r.id, r.stat, r.player, r.team, r.opp, M.league, M.commence, r.proj, r.line, r.pUnder, r.pOver, r.nRecent, '2026-12-10T16:50:00Z');
const top = M.rows.filter((r) => r.pUnder >= 70 && r.pUnder >= r.pOver).sort((a, b) => b.pUnder - a.pUnder);
console.log('  70%+ Unders in the log: ' + top.map((r) => `${r.player} ${r.stat} u${r.line} ${r.pUnder}`).join(' | '));

console.log('\n-- the legs --');
let P = await get('/api/picks');
const cand = () => [...(P.legs || []), ...(P.ppPool || []), ...(P.ppBench || [])];
const soc = [...new Map(cand().filter((l) => l.kind === 'soccer_pp').map((l) => [l.legId, l])).values()];
const lead = (P.legs || []).find((l) => l.kind === 'soccer_pp');
console.log('  on the list: ' + (lead ? `${lead.title} ${lead.p} · ${lead.sub}` : 'none'));
ok(!!P.kinds && !!P.kinds.soccer_pp && P.kinds.soccer_pp.min === 70, 'a kind of its own: "Soccer props Under (starters)", 70%+');
ok(!!lead && lead.title === `${top[0].player} Under ${top[0].line} Fouls` && lead.p === top[0].pUnder, `the match's best Under leads it: ${top[0].player} Under ${top[0].line} Fouls, ${top[0].pUnder}%`);
ok(!!lead && lead.sub === `TSG Hoffenheim @ Anderlecht · the app's line: check PrizePicks has ${top[0].line}` && lead.league === 'Europa League',
  "the clubs from ESPN's fixtures, and the app's line said");
ok((P.legs || []).filter((l) => l.kind === 'soccer_pp').length === 1, 'one leg a match on the list');
const pool = (P.ppPool || []).filter((l) => l.kind === 'soccer_pp');
ok(pool.length === 1 && pool[0].legId === lead.legId, 'and the same one in the PrizePicks entry');
const logged = sq.prepare("SELECT label, kind, on_list, in_pool, player_key, market, src_date FROM daypicks WHERE kind = 'soccer_pp'").all();
console.log('  logged: ' + logged.map((r) => `${r.label} list ${r.on_list} pool ${r.in_pool}`).join(' | '));
ok(logged.some((r) => r.on_list === 1 && r.in_pool === 1 && r.player_key === String(top[0].id) && r.market === top[0].stat && r.src_date === '2026-12-10'), 'logged on the list and in the pool, keyed to its row');

console.log('\n-- a line you set --');
// Prass's fouls set to 0.5 on the card: the chance there is the page's (the Over leans now).
sq.prepare(`INSERT INTO soc_pp_lines (game_id, player_id, market, date, league, commence, player, team, opp, line, side, p, p_under, p_over, proj, default_line, first_at, entered_at, edits)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(M.id, top[0].id, 'fouls', '2026-12-10', 'uel', M.commence, top[0].player, top[0].team, top[0].opp,
  0.5, 'Over', 64.1, 35.9, 64.1, top[0].proj, top[0].line, '2026-12-10T16:55:00Z', '2026-12-10T16:55:00Z', 1);
// Asllani's shots set to 4.5, where the Under clears further (the chance is the card's, typed here).
const asl = M.rows.find((r) => r.player === 'Fisnik Asllani' && r.stat === 'shots');
sq.prepare(`INSERT INTO soc_pp_lines (game_id, player_id, market, date, league, commence, player, team, opp, line, side, p, p_under, p_over, proj, default_line, first_at, entered_at, edits)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(M.id, asl.id, 'shots', '2026-12-10', 'uel', M.commence, asl.player, asl.team, asl.opp,
  4.5, 'Under', 84.6, 84.6, 15.4, asl.proj, asl.line, '2026-12-10T16:56:00Z', '2026-12-10T16:56:00Z', 1);
NOW += 3 * 60e3;
P = await get('/api/picks');
const all = cand().filter((l) => l.kind === 'soccer_pp');
const lead2 = (P.legs || []).find((l) => l.kind === 'soccer_pp');
console.log('  on the list: ' + (lead2 ? `${lead2.title} ${lead2.p} · ${lead2.sub}` : 'none'));
ok(!all.some((l) => l.legId.endsWith(':fouls') && l.spec.player === top[0].player), "Prass's fouls are off: at your 0.5 the Under doesn't clear");
ok(!!lead2 && lead2.title === 'Fisnik Asllani Under 4.5 Shots' && lead2.p === 84.6 && lead2.sub === 'TSG Hoffenheim @ Anderlecht' && lead2.lineMine === true,
  "Asllani's shots at your 4.5 lead, at its chance there, no line note");
// 2026-12-12: the stats the summary doesn't carry can't be graded, so never go on. His shots assisted
// Under is 70.5% at the card's 1.5, over the bar.
const sa = M.rows.find((r) => r.player === 'Fisnik Asllani' && r.stat === 'shot_ast');
ok(sa.pUnder >= 70 && sa.pUnder >= sa.pOver && !all.some((l) => /:(passes|tackles|clear|crosses|shot_ast)$/.test(l.legId)),
  `no passes, tackles, clearances, crosses or shots assisted (Asllani's shots assisted Under ${sa.pUnder}% stays off)`);

console.log('\n-- the rules and the record --');
const rules = await get('/api/pick-rules');
const rk = (rules.kinds || []).find((k) => k.kind === 'soccer_pp' || k.key === 'soccer_pp');
ok(!!rk, 'the Track Record rules list it');
ok(!(rules.loggedOnly || []).includes('soccer props') && (rules.loggedOnly || []).some((x) => /soccer props below the 70% Under bar/.test(x)), 'logged-only now says the soccer props under the bar');
// Graded: Prass's fouls under (0 fouls), Asllani's fouls over (2), a 64% Under over (not counted).
const res = sq.prepare('UPDATE socprops SET result = ?, actual = ? WHERE game_id = ? AND player_id = ? AND market = ?');
res.run('under', 0, M.id, top[0].id, 'fouls');
res.run('over', 2, M.id, M.rows.find((r) => r.player === 'Fisnik Asllani' && r.stat === 'fouls').id, 'fouls');
const low = M.rows.find((r) => r.pUnder < 70 && r.pUnder > r.pOver);
res.run('over', 3, M.id, low.id, low.stat);
NOW += 6 * 3600e3;
const rules2 = await get('/api/pick-rules');
const rk2 = (rules2.kinds || []).find((k) => k.kind === 'soccer_pp' || k.key === 'soccer_pp');
console.log('  record: ' + JSON.stringify(rk2 && (rk2.record || rk2.rec)));
const rr = rk2 && (rk2.record || rk2.rec);
ok(!!rr && rr.n === 2 && rr.hit === 1, "the kind's record: the log's graded 70%+ Unders, 1 of 2 (the 64% one aside)");

console.log('\n-- grading a listed leg --');
// Asllani's, listed at your 4.5, through the worker's own grader (the five-minute trigger) on your line.
sq.prepare("UPDATE soc_pp_lines SET result = 'under', actual = 3 WHERE player_id = ? AND market = 'shots'").run(asl.id);
await mod.default.scheduled({ cron: '*/5 * * * *' }, env, { waitUntil: (p) => p && p.catch && p.catch(() => null) }).catch((e) => console.log('  scheduled: ' + e.message));
await new Promise((r) => setTimeout(r, 300));
const graded = sq.prepare("SELECT label, result FROM daypicks WHERE kind = 'soccer_pp' AND (on_list = 1 OR in_pool = 1)").all();
console.log('  graded: ' + graded.map((r) => `${r.label} ${r.result}`).join(' | '));
ok(graded.length === 1 && graded[0].label === 'Fisnik Asllani Under 4.5 Shots' && graded[0].result === 'hit', "Asllani's at your 4.5, graded on your line: landed");
// Prass's left the list when you set 0.5; off before the start, it says how the app's 1.5 went.
const P2 = await get('/api/picks');
const d10 = ((P2.record && P2.record.history && P2.record.history.days) || []).find((d) => d.date === '2026-12-10');
const off = ((d10 && d10.dropped) || []).find((x) => x.kind === 'soccer_pp');
console.log('  off: ' + (off ? `${off.label} ${off.result} (${off.why})` : 'none'));
ok(!!off && off.label === `${top[0].player} Under ${top[0].line} Fouls` && off.result === 'hit' && off.actual === 0, "Prass's, off before the start, at the app's 1.5: 0 fouls, would have landed");
ok(!!off && off.why === "you set PrizePicks' line at 0.5, where the Under is 35.9%, under the 70% bar", 'and why it left: the line you set');

console.log('\n-- the lineup job --');
const wsrc = src;
ok(/for \(const job of \[[^\]]*ppPropsTick, socPropsLogTick, nhlBoxIngest,[^\]]*socExpectedTick, teamFormPrevTick\]\)/.test(wsrc), 'the lineup job runs with the two-minute jobs that write the record, ahead of the expected starters');
const tick = (/async function socPropsLogTick\([^]*?\n\}/.exec(wsrc) || [''])[0];
ok(/socUpcoming\(env, now, 0, true\)/.test(tick) && /Date\.parse\(f\.commence\) - now <= SOC_LINEUP_LEAD_MS/.test(tick) && /SELECT DISTINCT game_id FROM socprops WHERE game_id IN/.test(tick) && /if \(due\.length\) await socPropsBoard\(env, null\);/.test(tick)
  && /gate\.ageMs < SOC_LOG_TICK_MS/.test(tick), 'it reads the board only for a match inside the lineup window with no rows yet, every 6 minutes at most, from the fixtures as last read (nothing fetched)');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
