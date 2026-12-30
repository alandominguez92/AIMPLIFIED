// Cold players (2026-12-16, the owner: "as we have the hot streaks, let's also add the missing streak
// on players", then, after the replay and the mock-ups, "go with the hot/cold switch, build it").
// What has to hold:
//   - a player is listed on 5+ games in a row below his own average as it stood, 10+ games, 20+
//     minutes over his last five, the log's seven stats, only on a stat PrizePicks has posted for him
//   - or, with no run, where tonight's number makes the Under lead: cleared 0-2 of his last ten,
//     against the tough third, the number still above his season average
//   - the Over lead is the run with his minutes down 4+, last five v the fifteen before; both at
//     once say nothing
//   - no credits: the cron's list, the stored numbers; the log rides on the reads already made
//   - the page: a Hot/Cold switch on the NBA tab and on Picks, a lean only where a lead applies,
//     outlined, no red and no green
//
// Real data: the league's real box rows to Jan 15 2026 and that day's real ESPN slate (as
// tests/nbahotlist.mjs), the real PrizePicks numbers and sharp Unders stored for that slate
// (hist-props-legs-20260115.json, 7 of the 9 games), the real odds payload for the read. Every run,
// rank, minute and lead is worked out here the long way, from the box rows. Real SQLite, real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const FIX = path.join(BOARD, 'tests', 'fixtures');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const read = (f) => JSON.parse(fs.readFileSync(path.join(FIX, f), 'utf8'));
const yearOn = (s) => String(s).replace(/2026-01-1(\d)/g, '2027-01-1$1').replace(/2026-01-0(\d)/g, '2027-01-0$1').replace(/2025-(1[0-2])/g, '2026-$1');
const shifted = (x) => JSON.parse(yearOn(JSON.stringify(x)));
const P = read('hist-props-nba-20260115.json'), SB = read('espn-nba-sb-20260115.json');
const INJ = read('espn-nba-game-injuries-20261101.json').games, LEAGUE = read('nba-box-league-to-20260115.json');
const NBAPP = read('nbapp-20261101.json');
const expand = (r) => ({ game_id: LEAGUE.games[r[0]][0], date: yearOn(LEAGUE.games[r[0]][1]), player_id: LEAGUE.players[r[1]][0], player: LEAGUE.players[r[1]][1], team: r[2], min: r[3], pts: r[4], reb: r[5], ast: r[6], threes: r[7] });
const HISTORY = LEAGUE.rows.map(expand);
const MAVS = '401810438', MAGIC = '401810433';
const MAVS_EVENT = P.events.find((e) => /Utah Jazz/.test(e.game)).id, MAGIC_EVENT = P.odds.data.id;
const TIP = { [MAVS]: Date.parse('2027-01-16T01:30:00Z'), [MAGIC]: Date.parse('2027-01-15T19:00:00Z') };
const TEAMS = { [MAVS]: ['DAL', 'UTAH'], [MAGIC]: ['ORL', 'MEM'] };

const RealDate = Date;
let NOW = 0;
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const J = (x, h = {}) => new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json', ...h } });

// Real report entries, the player swapped: one Out both ways, one day-to-day.
const entries = Object.values(INJ).flatMap((f) => (f.gamepackageJSON || f).injuries || []).flatMap((t) => t.injuries || []);
const realOut = entries.find((i) => i.status === 'Out' && i.details && i.details.fantasyStatus && i.details.fantasyStatus.abbreviation === 'OUT');
const realGtd = entries.find((i) => i.details && i.details.fantasyStatus && i.details.fantasyStatus.abbreviation === 'GTD');
const listed = (real, id, name) => { const e = JSON.parse(JSON.stringify(real)); Object.assign(e.athlete, { id, displayName: name, lastName: name.split(' ').pop() }); return e; };
const feedOf = (teams) => ({ gamepackageJSON: { injuries: Object.entries(teams).map(([displayName, injuries]) => ({ team: { displayName }, injuries })) } });

const SWAPS = { 'Cam Spencer': 'Naji Marshall', 'Paolo Banchero': 'Cody Williams', 'Cedric Coward': 'Ryan Nembhard', 'Jock Landale': 'Anthony Davis',
  'Tristan da Silva': 'Jusuf Nurkic', 'Noah Penda': 'Daniel Gafford', 'Desmond Bane': 'Klay Thompson' };
const mavsBody = () => { let text = JSON.stringify(shifted(P.odds.data));
  for (const [a, b] of Object.entries(SWAPS)) text = text.split(a).join(b);
  return { ...JSON.parse(text), id: MAVS_EVENT, home_team: 'Dallas Mavericks', away_team: 'Utah Jazz', commence_time: '2027-01-16T01:40:00Z' }; };
const magicBody = () => shifted(P.odds.data);

let S = null;
function scene({ games, report = {}, body = () => mavsBody(), rows = HISTORY, key = 'k' }) {
  const sq = new DatabaseSync(':memory:');
  const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
  const sqls = [];
  const exec = (sql, args, mode) => { sqls.push(sql); const st = sq.prepare(sql); const a = args.map(norm);
    if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
    if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: st.all(...a), meta: {} };
    return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
  const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
    all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
    run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')) };
  return { sq, sqls, env: { DB, ...(key ? { ODDS_API_KEY: key } : {}) }, games, report, body, rows, reads: [], oddsCalls: 0 };
}
globalThis.fetch = async (u) => {
  const url = String(u);
  if (/the-odds-api\.com/.test(url)) S.oddsCalls++;
  if (/cdn\.espn\.com\/core\/nba\/scoreboard\?xhr=1&date=20270115/.test(url)) {
    const j = shifted(SB);
    j.content.sbData.events = j.content.sbData.events.filter((e) => S.games.includes(String(e.id)));
    for (const e of j.content.sbData.events) { if (e.status && e.status.type) e.status.type.name = 'STATUS_SCHEDULED'; }
    return J(j);
  }
  if (/cdn\.espn\.com\/core\/nba\/scoreboard/.test(url)) return J({ content: { sbData: { events: [] } } });
  const inj = url.match(/\/nba\/game\?xhr=1&gameId=(\d+)/);
  if (inj) return J(S.report[inj[1]] || feedOf({}));
  const ev = url.match(/\/sports\/basketball_nba\/events\/([^/]+)\/odds\?(.*)$/);
  if (ev) {
    const q = new URLSearchParams(ev[2]);
    if (!(q.get('markets') || '').includes('player_points')) return J({ id: ev[1], bookmakers: [] }, { 'x-requests-last': '0', 'x-requests-remaining': '60000' });
    S.reads.push({ id: ev[1] });
    return J(S.body(ev[1]), { 'x-requests-last': '7', 'x-requests-remaining': '60000' });
  }
  if (/\/sports\/basketball_nba\/events\?/.test(url)) {
    return J(P.events.map((e) => { const [away, home] = e.game.split(' @ '); return { id: e.id, commence_time: yearOn(e.commence), home_team: home, away_team: away }; }), { 'x-requests-last': '0' });
  }
  return new Response('{}', { status: 404 });
};
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
let mod = null, scenes = 0;
const loadWorker = async () => { mod = await import('data:text/javascript;base64,' + Buffer.from(`${src}\n// scene ${++scenes}`).toString('base64')); };
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), S.env, { waitUntil: () => {} })).json();
const tick = async () => { const held = []; await mod.default.scheduled({ cron: '*/5 * * * *', scheduledTime: NOW }, S.env, { waitUntil: (p) => held.push(p) }); await Promise.all(held); };
const insBox = (rows) => { const ins = S.sq.prepare('INSERT INTO nba_box (game_id, date, season_type, player_id, player, team, min, pts, reb, ast, threes, dnp) VALUES (?,?,2,?,?,?,?,?,?,?,?,0)');
  for (const r of rows) ins.run(r.game_id, r.date, r.player_id, r.player, r.team, r.min, r.pts, r.reb, r.ast, r.threes); };
// The first tick reads the slate and the second, with the report in, can build from it.
const begin = async (at) => { await loadWorker(); await get('/api/nba-pp'); insBox(S.rows); NOW = at; await tick(); NOW += 5 * 60e3; await tick(); };

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

// ---- The long way, from the box rows ------------------------------------------------------
const STAT = { pts: (r) => r.pts, pra: (r) => r.pts + r.reb + r.ast, pts_reb: (r) => r.pts + r.reb, pts_ast: (r) => r.pts + r.ast, reb_ast: (r) => r.reb + r.ast, reb: (r) => r.reb, threes: (r) => r.threes, ast: (r) => r.ast };
const played = HISTORY.filter((r) => r.min > 0);
const gamesOf = (id, rows = played) => rows.filter((r) => r.player_id === id);
function runOf(id, mk) {
  const v = gamesOf(id).map(STAT[mk]);
  let run = 0;
  for (let j = v.length - 1; j >= 5; j--) { if (v[j] > v.slice(0, j).reduce((a, x) => a + x, 0) / j) run++; else break; }
  return run;
}
function allowedTable(mk, rows = played) {
  const games = new Map();
  for (const r of rows) { if (!games.has(r.game_id)) games.set(r.game_id, new Map()); const g = games.get(r.game_id); g.set(r.team, (g.get(r.team) || 0) + STAT[mk](r)); }
  const t = new Map();
  for (const g of games.values()) { const [a, b] = [...g.keys()]; if (b == null) continue;
    for (const [me, them] of [[a, b], [b, a]]) { const c = t.get(me) || { n: 0, sum: 0 }; c.n++; c.sum += g.get(them); t.set(me, c); } }
  return t;
}
// 1 allows the most. Of the teams with 10+ games.
function posOf(team, mk) {
  const list = [...allowedTable(mk)].filter(([, c]) => c.n >= 10).map(([k, c]) => [k, c.sum / c.n]).sort((a, b) => b[1] - a[1]);
  return { pos: list.findIndex(([k]) => k === team) + 1, of: list.length };
}
function expectedFor(game, oppOf) {
  const out = [];
  for (const team of TEAMS[game]) {
    const ids = new Set(played.filter((r) => r.team === team).map((r) => r.player_id));
    for (const id of ids) {
      const gs = gamesOf(id);
      if (gs[gs.length - 1].team !== team || gs.length < 10) continue;
      if (gs.slice(-5).reduce((a, r) => a + r.min, 0) / 5 < 20) continue;
      for (const mk of Object.keys(STAT)) { const run = runOf(id, mk); if (run >= 5) out.push({ id, name: gs[gs.length - 1].player, mk, run, ...posOf(oppOf[team], mk) }); }
    }
  }
  return out;
}
const flat = (hot) => hot.players.flatMap((p) => p.markets.map((m) => ({ ...m, id: p.id, name: p.name, team: p.team, player: p })));
const of = (hot, name, mk) => flat(hot).find((x) => x.name === name && x.market === mk);
const key = (x) => `${x.name}|${x.mk || x.market}|${x.run}|${x.pos}/${x.of}`;
// Every stat since 2026-11-18 (the card's own list, NBA_HOTLIST_MARKETS): the same rows.
const LIST_SCAN = /SELECT game_id, date, player_id, player, team, min, pts, reb, ast, threes(, \w+)* FROM nba_box/;


// ---- Cold, the long way ------------------------------------------------------------------
const LEGS = read('hist-props-legs-20260115.json');
const COLD_MK = ['pts', 'pra', 'pts_reb', 'pts_ast', 'reb_ast', 'reb', 'threes'];
const EV = shifted(SB).content.sbData.events, SLATE = EV.map((e) => String(e.id)), OPP = {}, GAME_OF = {};
for (const e of EV) { const [a, b] = e.competitions[0].competitors.map((x) => x.team.abbreviation); OPP[a] = b; OPP[b] = a; GAME_OF[a] = GAME_OF[b] = String(e.id); }
const avgOf = (xs) => xs.reduce((a, x) => a + x, 0) / xs.length;
const round1 = (v) => Math.round(v * 10) / 10;
function coldRunOf(id, mk) { const v = gamesOf(id).map(STAT[mk]); let run = 0; for (let j = v.length - 1; j >= 5; j--) { if (v[j] < avgOf(v.slice(0, j))) run++; else break; } return run; }
function minsOf(id) { const g = gamesOf(id), before = g.slice(-20, -5); return { min5: avgOf(g.slice(-5).map((r) => r.min)), before: before.length >= 10 ? avgOf(before.map((r) => r.min)) : null }; }
const toughOf = (team, mk) => { const { pos, of } = posOf(team, mk); return 1 - (pos - 1) / (of - 1) < 1 / 3; };
// PrizePicks' numbers that night, by ESPN id and stat, where the box rows spell the name the same.
const idByName = new Map(played.map((r) => [r.player, r.player_id]));
const PP = new Map();
for (const g of LEGS.games) for (const l of g.legs) { const id = idByName.get(l.p); if (id && COLD_MK.includes(l.mk)) PP.set(`${id}|${l.mk}`, l.pp); }
function leadOf(id, team, mk, line) {
  const v = gamesOf(id).map(STAT[mk]), run = coldRunOf(id, mk), { min5, before } = minsOf(id);
  const over = run >= 5 && before != null && min5 - before <= -4;
  const under = line != null && v.slice(-10).filter((x) => x > line).length <= 2 && toughOf(OPP[team], mk) && line > avgOf(v);
  return over && under ? null : over ? 'over' : under ? 'under' : null;
}
function expectCold(lines, last = new Map(), teams = Object.keys(OPP), outIds = new Set()) {
  const out = [];
  for (const team of teams) {
    for (const id of new Set(played.filter((r) => r.team === team).map((r) => r.player_id))) {
      const gs = gamesOf(id);
      if (gs[gs.length - 1].team !== team || gs.length < 10 || outIds.has(id) || minsOf(id).min5 < 20) continue;
      for (const mk of COLD_MK) {
        const line = lines.has(`${id}|${mk}`) ? lines.get(`${id}|${mk}`) : null;
        if (line == null && !last.has(`${id}|${mk}`)) continue;
        // Since 2026-12-17 the Under lead (it failed on 2024-25) is logged, never shown: the card lists
        // runs of 5+ and tags the Over alone.
        const run = coldRunOf(id, mk), lead = leadOf(id, team, mk, line) === 'over' ? 'over' : null;
        if (run < 5) continue;
        out.push({ id, name: gs[gs.length - 1].player, mk, run, lead, line, ...posOf(OPP[team], mk) });
      }
    }
  }
  return out;
}
const flatC = (c) => c.players.flatMap((p) => p.markets.map((m) => ({ ...m, id: p.id, name: p.name, team: p.team, player: p })));
const keyC = (x) => `${x.name}|${x.mk || x.market}|${x.run}|${x.lead}|${x.line}|${x.pos}/${x.of}`;
const same = (a, b) => JSON.stringify(a.map(keyC).sort()) === JSON.stringify(b.map(keyC).sort());
const diff = (a, b) => { const A = new Set(a.map(keyC)), B = new Set(b.map(keyC)); return `worker only: ${[...A].filter((k) => !B.has(k)).join(', ') || '-'} | long way only: ${[...B].filter((k) => !A.has(k)).join(', ') || '-'}`; };
const DAY = '2027-01-15';
// Tonight's numbers where the worker keeps them: the props read's (points and the combos) in
// pp_props, the unders log's (rebounds, threes) in nbapp, as production has them.
function putLines(lines, at) {
  const pr = S.sq.prepare("INSERT OR REPLACE INTO pp_props (sport, date, pkey, market, player, player_id, read_point, read_at) VALUES ('nba', ?, ?, ?, ?, ?, ?, ?)");
  const lg = S.sq.prepare('INSERT OR REPLACE INTO nbapp (date, game_id, player, market, player_id, point, model_under, captured_at, commence) VALUES (?, ?, ?, ?, ?, ?, 50, ?, ?)');
  for (const [k, pp] of lines) {
    const [id, mk] = k.split('|'), g = gamesOf(id), name = g[g.length - 1].player, team = g[g.length - 1].team;
    if (mk === 'reb' || mk === 'threes') lg.run(DAY, GAME_OF[team], name, mk, id, pp, at, '2027-01-16T03:00:00Z');
    else pr.run(DAY, name.toLowerCase(), mk, name, id, pp, at);
  }
}

console.log('-- 1. the morning: the cron\'s list, no credits, nothing PrizePicks hasn\'t posted --');
NOW = TIP[MAVS] - 8 * 3600e3;
S = scene({ games: SLATE, key: null });
await begin(NOW);
let cold = (await get('/api/nba-pp')).cold;
ok(S.oddsCalls === 0, 'not one call to the odds feed');
ok(cold && cold.ready === true && cold.players.length === 0, 'before PrizePicks has posted a number, no one is listed');
const LIST = JSON.parse(S.sq.prepare("SELECT data FROM feed_cache WHERE key = 'nba_hot_list_v3'").get().data);
const anderson = (LIST.cold.find((p) => p.name === 'Kyle Anderson') || { markets: [] }).markets.find((m) => m.market === 'threes');
ok(anderson && anderson.run === coldRunOf(anderson && LIST.cold.find((p) => p.name === 'Kyle Anderson').id, 'threes') && anderson.run >= 5 && anderson.seasonAvg <= 0.1,
  `the list holds Kyle Anderson's ${anderson && anderson.run} threes-less games under an average of ${anderson && anderson.seasonAvg}, and PrizePicks has no number on it: not a cold run worth a card`);
ok(LIST.cold.every((p) => p.markets.every((m) => COLD_MK.includes(m.market))), 'the log\'s seven stats only: the replay never ran the rest');

console.log('\n-- 2. tonight\'s numbers in: every cold player and both leads --');
await get('/api/nba-props');
putLines(PP, new RealDate(NOW).toISOString());
cold = (await get('/api/nba-pp')).cold;
const want = expectCold(PP), got = flatC(cold);
console.log(`  ${got.filter((x) => x.lead).map((x) => `${x.name} ${x.market} ${x.lead} (run ${x.run}, ${x.cleared} of 10 v ${x.line}, ${x.pos}/${x.of})`).join(' | ')}`);
ok(want.length >= 15 && same(got, want), `every listed run and lead, worked out the long way: ${want.length} (${want.filter((x) => x.lead === 'over').length} Over, ${want.filter((x) => x.lead === 'under').length} Under)${same(got, want) ? '' : ' -- ' + diff(got, want)}`);
const underLong = [];
for (const team of Object.keys(OPP)) for (const id of new Set(played.filter((r) => r.team === team).map((r) => r.player_id))) {
  const gs = gamesOf(id); if (gs[gs.length - 1].team !== team || gs.length < 10 || minsOf(id).min5 < 20) continue;
  for (const mk of COLD_MK) if (PP.has(`${id}|${mk}`) && leadOf(id, team, mk, PP.get(`${id}|${mk}`)) === 'under') underLong.push(`${gs[gs.length - 1].player} ${mk}`);
}
ok(want.some((x) => x.lead === 'over') && underLong.length >= 1, `the Over lead on this real slate; the Under would have been ${underLong.length} (${underLong.slice(0, 3).join(', ')}...)`);
const clubsIn = new Map();
for (const r of HISTORY) if (r.team) (clubsIn.get(r.game_id) || clubsIn.set(r.game_id, new Set()).get(r.game_id)).add(r.team);
const opp10 = (id) => gamesOf(id).slice(-10).map((r) => [...clubsIn.get(r.game_id)].find((t) => t !== r.team) || null);
ok(got.every((x) => JSON.stringify(x.o10) === JSON.stringify(opp10(x.id)) && x.o10.length === 10 && x.o10.every(Boolean)), `each cold run's last ten opponents, worked out here: ${got[0].name} ${got[0].o10.join(' ')}`);
ok(got.every((x) => x.cleared === gamesOf(x.id).slice(-10).filter((r) => STAT[x.market](r) > x.line).length && x.last10.length === 10), 'each one\'s last ten against tonight\'s number, counted here');
ok(cold.players.every((p) => { const m = minsOf(p.id); return p.min5 === round1(m.min5) && p.minBefore === (m.before == null ? null : round1(m.before)); }), 'his minutes, last five and the fifteen before, as worked out here');
const hach = got.find((x) => x.name === 'Rui Hachimura' && x.lead === 'over');
ok(hach && hach.player.minBefore === 31.5 && hach.player.min5 === 27.2, `Hachimura: 6 below his average, minutes 31.5 to 27.2: the Over lead (${hach && hach.market})`);
ok(!got.some((x) => x.lead === 'under') && got.every((x) => x.run >= 5), 'no Under tag, and no one listed for it alone: every one a run of 5+');
const leadFirst = cold.players.map((p) => !!p.markets[0].lead);
ok(leadFirst[0] && leadFirst.every((x, i) => !i || leadFirst[i - 1] >= x), 'players with a lead first');
ok(cold.players.every((p) => p.markets.every((m, i, a) => !i || !!a[i - 1].lead >= !!m.lead)), 'and each player\'s lead ahead of his other runs');
const alone = await get('/api/nba-cold');
ok(JSON.stringify(alone.players) === JSON.stringify(cold.players), 'Picks\' own route answers the same list');
ok(cold.rates.over.join() === '57,49.7,445' && cold.rates.under === undefined && cold.rates.none.join() === '51,50.3,1897', 'two seasons\' rates: the Over 57.0 v 49.7 (445), a run alone 51.0 v 50.3 (1,897), no Under');

console.log('\n-- 3. before tonight\'s number: his last one, dated --');
const lastPick = LIST.cold.flatMap((p) => p.markets.filter((m) => m.run >= 5 && !PP.has(`${p.id}|${m.market}`)).map((m) => ({ p, m })))
  .find(({ p }) => GAME_OF[p.team] && minsOf(p.id).before != null);
S.sq.prepare("INSERT OR REPLACE INTO feed_cache (key, data, updated_at) VALUES ('pp_props_form:nba', ?, ?)").run(JSON.stringify({ players: [{ id: lastPick.p.id, k: lastPick.p.name.toLowerCase(), last: { [lastPick.m.market]: [lastPick.m.seasonAvg + 0.5, '2027-01-13'] } }] }), NOW);
cold = (await get('/api/nba-pp')).cold;
const dated = flatC(cold).find((x) => x.id === lastPick.p.id && x.market === lastPick.m.market);
ok(dated && dated.line === null && dated.lastLine.l === lastPick.m.seasonAvg + 0.5 && dated.lastLine.d === '2027-01-13'
  && dated.cleared === gamesOf(dated.id).slice(-10).filter((r) => STAT[dated.market](r) > dated.lastLine.l).length && dated.lead === (leadOf(dated.id, dated.team, dated.market, null) === 'over' ? 'over' : null),
  `${lastPick.p.name} ${lastPick.m.market}: listed on Jan 13's number, his last ten held against it, no Under lead without tonight's (${dated && dated.lead})`);
ok(same(flatC(cold).filter((x) => !(x.id === dated.id && x.market === dated.market)), want), 'no one else moved');

console.log('\n-- 4. out on the report: off the list --');
const wag = want.find((x) => x.name === 'Franz Wagner');
NOW = TIP[MAVS] - 8 * 3600e3;
S = scene({ games: [MAGIC], key: null, report: { [MAGIC]: feedOf({ 'Orlando Magic': [listed(realOut, wag.id, 'Franz Wagner')] }) } });
await begin(NOW);
await get('/api/nba-props');
putLines(PP, new RealDate(NOW).toISOString());
cold = (await get('/api/nba-pp')).cold;
const wantMagic = expectCold(PP, new Map(), ['ORL', 'MEM'], new Set([wag.id]));
ok(!cold.players.some((p) => p.name === 'Franz Wagner') && same(flatC(cold), wantMagic) && wantMagic.length >= 1, `Franz Wagner ruled out: gone, the rest of Grizzlies @ Magic as before (${wantMagic.length})`);

console.log('\n-- 5. the log: on the read the hot log already makes --');
NOW = TIP[MAVS] - 8 * 3600e3;
S = scene({ games: [MAVS] });
await begin(NOW);
NOW = TIP[MAVS] - 55 * 60e3;
await tick();
ok(S.reads.length === 1 && S.reads[0].id === MAVS_EVENT, 'one read, the one the other logs make: cold players add none');
const rows = S.sq.prepare('SELECT * FROM nbacold').all();
const rowOk = (r) => r.run === coldRunOf(r.player_id, r.market) && r.form === gamesOf(r.player_id).slice(-10).filter((x) => STAT[r.market](x) > r.pp_line).length
  && r.lead === leadOf(r.player_id, r.team, r.market, r.pp_line) && r.min5 === round1(minsOf(r.player_id).min5) && (r.run >= 3 || toughOf(r.opp, r.market)) && r.date === DAY && r.result === null;
console.log(`  ${rows.length} legs: ${rows.slice(0, 6).map((r) => `${r.player} ${r.market} ${r.pp_line} run ${r.run} ${r.form}/10 ${r.lead || '-'}`).join(' | ')}`);
ok(rows.length >= 3 && rows.every(rowOk), `each leg logged with his run, the number, how often he cleared it, his minutes and the lead, as worked out here (${rows.length})`);
ok(rows.some((r) => r.sharp_under != null), 'with the sharp books\' Under at PrizePicks\' number');
const rec = (await get('/api/nba-cause')).cold;
ok(rec && rec.logged === rows.length && rec.pending === rows.length && rec.overLead.n === 0 && /LOGGED ONLY/.test(rec.note), 'on /api/nba-cause: logged, waiting on results');
ok(typeof rec.unread === 'object', 'with the leads the reads missed, kept by day');

console.log('\n-- 6. a game no other log reads: read for the cold log itself (2026-12-16) --');
const PHX_GAME = GAME_OF.PHX, tipPhx = Date.parse(EV.find((e) => String(e.id) === PHX_GAME).date);
const PHX_EVENT = P.events.find((e) => /Phoenix Suns/.test(e.game)).id;
NOW = tipPhx - 8 * 3600e3;
S = scene({ games: [PHX_GAME] });
await begin(NOW);
await get('/api/nba-props');
putLines(PP, new RealDate(NOW).toISOString());
NOW = tipPhx - 55 * 60e3;
await tick();
let leadsLong = 0;
for (const team of ['DET', 'PHX']) for (const id of new Set(played.filter((r) => r.team === team).map((r) => r.player_id))) {
  const gs = gamesOf(id);
  if (gs[gs.length - 1].team !== team || gs.length < 10 || minsOf(id).min5 < 20) continue;
  for (const mk of COLD_MK) if (leadOf(id, team, mk, PP.has(`${id}|${mk}`) ? PP.get(`${id}|${mk}`) : null)) leadsLong++;
}
ok(leadsLong >= 2, `Suns @ Pistons: ${leadsLong} leads, as worked out here`);
ok(S.reads.length === 1 && S.reads[0].id === PHX_EVENT, 'the game is read, no other log asking');
const usage6 = Object.values((await get('/api/usage')).routes || {}).flat();
ok(usage6.some((x) => x.route === 'nba:reg:hotcold' && x.credits === 7), 'seven credits, on its own usage line');
const un6 = S.sq.prepare("SELECT data FROM feed_cache WHERE key = 'nba_cold_unread'").get();
ok(!un6 || !(JSON.parse(un6.data)[DAY] || {}).leads, 'no lead left unread');
const st6 = JSON.parse(S.sq.prepare("SELECT data FROM feed_cache WHERE key = 'nba_cause_games'").get().data);
ok(st6[PHX_GAME] && st6[PHX_GAME].done && st6[PHX_GAME].why !== 'no one', 'and the game is done with, read');

// ---- The page ---------------------------------------------------------------------------
console.log('\n-- 7. the page: a Hot/Cold switch, a lean only where a lead applies --');
const APP = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n'), CSS = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n');
function closeFrom(text, at, isConst) {
  let depth = 0, seen = false;
  for (let i = at; i < text.length; i++) {
    const c = text[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) { if (!isConst && c === '}') return text.slice(at, i + 1); if (isConst && (text[i + 1] === ';' || text[i + 1] === '\n')) return text.slice(at, i + 2); }
  }
  return null;
}
function lift(name) { let at = APP.indexOf(`  function ${name}(`); const isConst = at < 0; if (isConst) at = APP.indexOf(`  const ${name} =`); if (at < 0) throw new Error(`app.js has no ${name}`); return closeFrom(APP, at, isConst); }
const esc2 = (x) => String(x == null ? '' : x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const txt = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const nick = (n) => String(n || '').split(' ').pop();
const PAGE_NOW = TIP[MAVS] - 8 * 3600e3;
// The full slate's list (section 2's), as the page gets it.
NOW = PAGE_NOW;
S = scene({ games: SLATE, key: null });
await begin(NOW);
await get('/api/nba-props');
putLines(PP, new RealDate(NOW).toISOString());
const COLD = (await get('/api/nba-pp')).cold;
NOW = PAGE_NOW;
let F;
try {
  F = new Function('state', 'esc', 'nbNick', 'nbaNick', 'nbTime', 'avatarHtml', 'nbaCardInjTag', 'oppRowHtml', 'rfNum', 'nbGameOfTeam', 'rfHead', 'rfChip', 'PROP_STATS', 'propVals', 'propGames', 'ptDayOf',
    ['COLD_TAG', 'coldPlayers', 'hotColdSw', 'coldLine', 'coldDay', 'coldAllows', 'coldRate', 'rfColdCardHtml', 'nbColdHtml', 'nbColdCardHtml', 'NBA_HOT_MK', 'NBA_HOT_ALLOW', 'nbaHotOrd', 'NBA_HOT_TOP',
      'rfHotRuns', 'nbaHotRead', 'rfHotRunCardHtml', 'rfHotData', 'injOut', 'NBA_HOT_EARLY_THIN', 'NBA_HOT_EARLY_LAND', 'PP_BREAK_EVEN', 'rfHotWhen', 'rfHotHtml', 'hcWhy', 'hcAlso', 'hcAlsoHtml', 'hcOld', 'hcByCount', 'hcSortSw'].map(lift).join('\n')
    + '\nconst allowLately = () => ""; // the recent rank (tests/topfoot.mjs has the real one)'
    + '\nreturn { coldPlayers, nbColdHtml, rfHotHtml, hotColdSw };');
} catch (e) { console.log(`  FAIL  the cold cards lift out of app.js (${e.message})`); fail++; }
const rfHeadReal = new Function(`${lift('rfHead')}\nreturn rfHead;`)();
const rfChipReal = new Function('esc', `${lift('rfChip')}\nreturn rfChip;`)(esc2);
const pst = { nbaCold: COLD, props: {} };
const PG = F(pst, esc2, nick, nick, () => '4:10 PM', (o) => `<span class="hs">${esc2(o.name)}</span>`, () => '', () => '', (v) => String(v), () => null, rfHeadReal, rfChipReal,
  { nba: {} }, () => [], () => [], (t) => new RealDate(t).toISOString().slice(0, 10));
const onList = PG.coldPlayers();
const H = PG.nbColdHtml('all', [], { players: new Array(57).fill({}) }), HT = txt(H);
ok(/class="rf-sh rf-c-cold"/.test(H) && /Hot and cold/.test(HT) && new RegExp(`Hot · 57 Cold · ${onList.length}`).test(HT), `the NBA tab: "Hot and cold", the switch "Hot · 57 | Cold · ${onList.length}"`);
ok(/data-action="hot-side" data-where="nba" data-side="cold" aria-pressed="true"/.test(H) && /data-side="hot" aria-pressed="false"/.test(H), 'Cold pressed, Hot not');
const cards = H.split('<article class="nb-hc cd-hc">').slice(1);
ok(cards.length === Math.min(5, onList.length) && onList.length > 5 && new RegExp(`Show every cold player \\(${onList.length}\\) ▾`).test(HT), `the top five, the rest behind "Show every cold player (${onList.length})"`);
const shownP = onList.slice(0, 5);
ok(cards.every((c, i) => { const m = shownP[i].markets[0], t = txt(c);
  return (m.lead ? /class="cd-tag"/.test(c) && t.includes('Over lean · minutes down') : !/cd-tag/.test(c)) && !t.includes('Under lean')
    && t.includes(m.lead === 'over' ? 'Over at PP number ~57%' : 'Under at PP number ~51%') && t.includes('over two seasons'); }), 'the Over tag only where it applies, ~57% beside it, ~51% where none does, over two seasons; no Under tag');
const c0 = txt(cards[0]), p0 = shownP[0], m0 = p0.markets[0];
ok(c0.includes(`${p0.name}`) && c0.includes(`${m0.run} below his average`) && c0.includes(`Minutes ${p0.minBefore} → ${p0.min5}`) && c0.includes(`Last 10 v the ${m0.line} line: ${m0.cleared} over`), `${p0.name}: the run, his minutes, his last ten against tonight's number`);
const allH = txt(F({ nbaCold: COLD, props: {}, nbaColdAll: true }, esc2, nick, nick, () => '4:10 PM', (o) => `<span class="hs">${esc2(o.name)}</span>`, () => '', () => '', (v) => String(v), () => null, rfHeadReal, rfChipReal, { nba: {} }, () => [], () => [], (t) => t).nbColdHtml('all', [], null));
ok((allH.match(/\d+ below his average/g) || []).length === onList.length && !/of 10 over the line/.test(allH) && /Show the top 5 ▴/.test(allH) && !/Under lean/.test(allH), `opened: all ${onList.length} of them, each on a run, none listed for the Under alone`);
const R = PG.rfHotHtml(), RT = txt(R);
ok(/rf-c-cold/.test(R) && /Hot and cold/.test(RT) && (R.match(/class="rf-hc cd-rc"/g) || []).length === 3 && /data-where="picks" data-side="cold" aria-pressed="true"/.test(R), 'Picks: no hot player read yet, so the cold side: three compact cards and the switch');
ok(RT.includes(`${onList[0].name}`) && RT.includes(`${onList[0].markets[0].cleared} of 10`) && RT.includes(`Over ${onList[0].markets[0].line}`), 'each "n of 10, Over the line", as the Hot cards say it');
ok(!/data-action="leg-add"/.test(H + R), 'a look, not a pick: no star on either');
// The reason line and "Fewest over" (2026-12-18, the owner: cold "starts off showing some that are 5 for 10").
const m00 = onList[0].markets[0], ln00 = typeof m00.line === 'number' ? m00.line : m00.lastLine.l, dd = Math.round((ln00 - m00.seasonAvg) * 10) / 10;
ok(RT.includes(`${m00.run} straight below his average (${Math.round(m00.seasonAvg * 10) / 10} now) · PP's ${ln00} sits`) && !/\d+ below avg/.test(RT), `each Cold card says why: "${m00.run} straight below his average … PP's ${ln00} sits ${Math.abs(dd)} ${dd > 0 ? 'higher' : 'lower'}"`);
const RF = F({ ...pst, rfColdAll: true, rfHotSort: 'count' }, esc2, nick, nick, () => '4:10 PM', (o) => `<span class="hs">${esc2(o.name)}</span>`, () => '', () => '', (v) => String(v), () => null, rfHeadReal, rfChipReal,
  { nba: {} }, () => [], () => [], (t) => new RealDate(t).toISOString().slice(0, 10)).rfHotHtml();
const fc = RF.split('<div class="rf-hc cd-rc">').slice(1).map((c) => +(c.match(/<div class="rf-hn"><b(?: class="old")?>(\d+) of 10<\/b>/) || [])[1]);
ok(fc.length === onList.length && fc.every((v, i) => i === 0 || v >= fc[i - 1]) && fc[0] < onList[0].markets[0].cleared && /data-by="count" aria-pressed="true">Fewest over/.test(RF),
  `Fewest over: the coldest against the number first (${fc.slice(0, 6).join(', ')} … of 10), every card kept`);
// Past the first three on Picks (2026-12-17, the owner: on desktop "it won't allow to view more than the 3 shown").
ok(onList.length > 3 && new RegExp(`data-action="rf-hot-all" data-side="cold" aria-expanded="false">Show every cold player \\(${onList.length}\\) ▾`).test(R), `Picks: "Show every cold player (${onList.length})" under the three`);
const PGo = F({ ...pst, rfColdAll: true }, esc2, nick, nick, () => '4:10 PM', (o) => `<span class="hs">${esc2(o.name)}</span>`, () => '', () => '', (v) => String(v), () => null, rfHeadReal, rfChipReal,
  { nba: {} }, () => [], () => [], (t) => new RealDate(t).toISOString().slice(0, 10));
const Ro = PGo.rfHotHtml();
ok((Ro.match(/class="rf-hc cd-rc"/g) || []).length === onList.length && /aria-expanded="true">Show the top 3 ▴/.test(Ro), 'opened: every one, and the way back to three');
ok(/case 'rf-hot-all': \{[\s\S]{0,200}target\.dataset\.side === 'cold' \? 'rfColdAll' : 'rfHotAll';[\s\S]{0,60}state\[k\] = !state\[k\]; renderPicks\(\);/.test(APP) && /\.rf-hmore \{ align-self:flex-start; \}/.test(CSS), 'each side folds on its own, the button its own width');

ok(F({ props: {} }, esc2, nick, nick, () => '', () => '', () => '', () => '', String, () => null, rfHeadReal, rfChipReal, { nba: {} }, () => [], () => [], (t) => t).rfHotHtml() === '', 'nothing hot and no cold list: no section');
ok(/case 'hot-side': \{[\s\S]{0,300}state\.rfHotSide = side; renderPicks\(\);[\s\S]{0,80}state\.nbHotSide = side; renderNba\(\);/.test(APP) && /case 'nba-cold-all': state\.nbaColdAll = !state\.nbaColdAll; renderNba\(\);/.test(APP), 'the switch and the fold are wired, one each a tab');
const fnOf = (n) => APP.slice(APP.indexOf(`  async function ${n}(`), APP.indexOf('\n  }\n', APP.indexOf(`  async function ${n}(`)));
ok(/fetchJson\('\/api\/nba-cold'\)/.test(fnOf('refreshPicks')) && /if \(pp && pp\.cold\) \{ state\.nbaCold = pp\.cold;/.test(fnOf('refreshNba')), 'Picks reads /api/nba-cold, the NBA tab keeps the copy on /api/nba-pp');
ok(/if \(coldN && \(state\.nbHotSide === 'cold' \|\| !h\)\) return nbColdHtml\(game, games, h\);/.test(lift('nbHotHtml')) && /const coldN = nhl \|\| soc \|\| nfl \? 0 :/.test(lift('nbHotHtml')), 'the NBA tab only: the NHL, soccer and NFL Hot sections as they were');
ok(/--secCold:#67d4f0;/.test(CSS) && /--secCold:#0c6c8a;/.test(CSS) && /\.rf-c-cold \{ --sec:var\(--secCold\); \}/.test(CSS), 'an icy blue of its own, dark and light');
const cdCss = CSS.split('\n').filter((l) => /^\.cd-/.test(l)).join('\n');
ok(cdCss.length > 200 && !/--positive|--negative|--hit\b|#[a-f0-9]{3,6}|red|green/i.test(cdCss), 'no red, no green, tokens only');
ok(/\.cd-sw \.pk-sz \{[^}]*white-space:nowrap/.test(CSS), 'the switch\'s labels kept on one line');

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
