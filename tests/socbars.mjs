// Soccer players' last starts as bars, with the clubs they played (2026-12-10). The owner: "add the
// other sports the previous teams they've played against and with the results of those stats like
// we've done for NBA, NFL, NHL"; their pick included "Soccer players". What has to hold:
//   - /api/soccer-props sends each match's logs: a player's last ten starts, oldest first, the
//     other club's code and ESPN id, a number for each stat in logCols; expected rows keep theirs
//     (stored by the two-minute trigger), a posted lineup's come with its rows; the summary has none
//   - each match carries its two clubs' ESPN ids, for tonight's crest
//   - the Soccer tab's row draws the bars at its line, with each club's crest by id and tonight's
//     at the end; a soccer prop on Picks draws the same from the tab's logs
//
// Real data: socexpected.mjs's, Fulham 2, Tottenham 1 on Mar 1, 2026 and the sixteen matches of
// theirs before it, real box scores, the real worker, real SQLite.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const BOARD = path.join(import.meta.dirname, '..');
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const KICK = Date.parse('2026-03-01T14:00:00Z');
let NOW = KICK - 30 * 3600e3;
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};

let fail = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FAIL'}  ${m}`); if (!c) fail++; };

// ---- the database ----------------------------------------------------------------------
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
const PRIORS = fs.readFileSync(path.join(BOARD, 'soccer-priors.json'), 'utf8');
const env = { DB, ASSETS: { fetch: async (r) => (new URL(r.url).pathname === '/soccer-priors.json'
  ? new Response(PRIORS, { status: 200 }) : new Response('{}', { status: 404 })) } };

// ---- the feeds -------------------------------------------------------------------------
const REC = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'espn-soc-740870.json'), 'utf8'));
const { games: PAST } = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'soc-expected-ful-tot.json'), 'utf8'));
const SB_URL = Object.keys(REC).find((u) => u.includes('/scoreboard'));
const SUM_URL = Object.keys(REC).find((u) => u.includes('/summary'));
const realSb = REC[SB_URL];
const preSb = (events) => ({ ...realSb, events: events.map((e) => ({ ...e, status: { ...e.status, type: { ...e.status.type, state: 'pre', completed: false } } })) });
let sbNow = preSb(realSb.events);       // the fixture before it's played
let lineupUp = false;
let summaryReads = 0;
globalThis.fetch = async (u) => {
  const url = String(u);
  if (url === SB_URL) return new Response(JSON.stringify(sbNow), { status: 200 });
  if (url === SUM_URL) {
    summaryReads++;
    if (!lineupUp) return new Response(JSON.stringify({ ...REC[SUM_URL], rosters: [] }), { status: 200 });
    return new Response(JSON.stringify(REC[SUM_URL]), { status: 200 });
  }
  if (REC[url]) return new Response(JSON.stringify(REC[url]), { status: 200 });
  if (url.includes('/scoreboard')) return new Response(JSON.stringify({ events: [] }), { status: 200 });
  return new Response('{}', { status: 404 });
};
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8');
// The matches are last season's (March 2026): the season the worker reads from starts a year earlier
// here, so their starts count as this season's, as a current club's do.
const SEASON = "const SOC_SEASON_FROM = { epl: '2026-07-01', laliga: '2026-07-01', seriea: '2026-07-01', bundesliga: '2026-07-01', mls: '2026-01-01', ucl: '2026-07-01', uel: '2026-07-01' };";
if (!src.includes(SEASON)) { console.log('  FAIL  SOC_SEASON_FROM is not as this test knows it'); process.exit(1); }
const srcRun = src.replace(SEASON, SEASON.replace(/2026-07-01/g, '2025-07-01'));
const mod = await import('data:text/javascript;base64,' + Buffer.from(srcRun).toString('base64'));
const ctx = { waitUntil: () => {} };
const hit = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, ctx)).json();
const tick = async (cron) => { const held = []; await mod.default.scheduled({ cron }, env, { waitUntil: (p) => held.push(p) }); await Promise.allSettled(held); };
const histTick = () => tick('1-59/2 * * * *');
const boxTick = () => tick('2-59/5 * * * *');
const KEY = 'phone-key-0123456789abcdef';
const lines = async (method, body) => {
  const r = await mod.default.fetch(new Request('https://x/api/soc-lines', { method, headers: { 'content-type': 'application/json', 'x-entry-key': KEY }, body: body ? JSON.stringify(body) : undefined }), env, ctx);
  return { status: r.status, body: await r.json() };
};

// The tables, by a first read, then the real past matches into them.
await hit('/api/soccer-props');
const ptDay = (iso) => new RealDate(Date.parse(iso) - 8 * 3600e3).toISOString().slice(0, 10);
function seed() {
  sq.exec('DELETE FROM soc_box; DELETE FROM soc_box_games; DELETE FROM socprops; DELETE FROM soc_pp_lines;');
  sq.exec("DELETE FROM feed_cache WHERE key LIKE 'soc_exp%'");
  const ins = sq.prepare('INSERT OR IGNORE INTO soc_box_games (game_id, league, date, home, away, home_cid, away_cid, done, tries) VALUES (?,?,?,?,?,?,?,1,0)');
  const box = sq.prepare('INSERT OR IGNORE INTO soc_box (game_id, league, date, player_id, player, team, opp, starter, min, gk, shots, sot, fouls, saves) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  for (const g of PAST) {
    const lg = g.slug === 'eng.1' ? 'epl' : g.slug === 'uefa.champions' ? 'ucl' : 'uel';
    ins.run(g.id, lg, ptDay(g.date), g.home, g.away, g.home_cid, g.away_cid);
    for (const r of g.rows) box.run(g.id, lg, ptDay(g.date), r.player_id, r.player, r.team, r.opp, r.starter, r.min, r.gk, r.shots, r.sot, r.fouls, r.saves);
  }
}
seed();

// The regulars, worked out here from the same matches, not by the worker's code.
function regulars(team, skip = () => false) {
  const mine = PAST.filter((g) => [g.home, g.away].includes(team)).sort((a, b) => (a.date < b.date ? 1 : -1))
    .filter((g) => !skip(g) && g.rows.filter((r) => r.team === team && r.starter === 1).length === 11).slice(0, 5);
  const n = new Map();
  for (const g of mine) for (const r of g.rows) if (r.team === team && r.starter === 1) n.set(r.player, (n.get(r.player) || 0) + 1);
  return new Map([...n].filter(([, k]) => k >= 4));
}
const FUL = regulars('FUL'), TOT = regulars('TOT');
const playersOf = (m) => new Set((m.rows || []).map((r) => r.player));
const FIX = '740870';
const fixOf = (b) => (b.matches || []).find((m) => m.id === FIX);
const stored = () => sq.prepare("SELECT COUNT(*) AS n FROM feed_cache WHERE key LIKE 'soc_exp:%'").get().n;
const afterGate = () => { NOW += 5 * 60e3 + 1000; };

console.log('\n-- expected rows bring their starts --');
NOW = KICK - 30 * 3600e3;
await histTick();
let m = fixOf(await hit('/api/soccer-props?expected=1'));
ok(m && m.lineup === 'expected' && m.logs && typeof m.logs === 'object', `expected, with logs (${m && m.lineup})`);
const top = await hit('/api/soccer-props?expected=1');
const cols = top.logCols || [];
ok(Array.isArray(cols) && cols[0] === 'shots' && cols.includes('fouls') && cols.includes('saves'), `the columns: ${cols.join(', ')}`);
// What the logs should say, from the same past matches, not the worker's code.
const startsOf = (pid) => PAST.flatMap((g) => g.rows.filter((r) => r.player_id === pid && r.starter === 1).map((r) => ({ g, r })))
  .sort((a, b) => (a.g.date < b.g.date ? -1 : 1)).slice(-10);
const check = (mm, name) => {
  const row = (mm.rows || []).find((x) => x.player === name);
  const log = row && mm.logs[row.id];
  const want = row ? startsOf(row.id) : [];
  const sh = cols.indexOf('shots'), fo = cols.indexOf('fouls');
  const same = !!log && log.length === want.length && want.every(({ g, r }, i) => {
    const e = log[i], oppCid = r.team === g.home ? g.away_cid : g.home_cid;
    return e[0] === ptDay(g.date).slice(5) && e[1] === r.opp && e[2] === String(oppCid) && e[3 + sh] === r.shots && e[3 + fo] === r.fouls;
  });
  console.log(`  ${name}: ${(log || []).map((e) => `${e[0]} ${e[1]}(${e[2]}) ${e[3 + sh]}sh`).join(', ')}`);
  return same;
};
ok(check(m, 'Alex Iwobi'), "Iwobi's last ten starts, oldest first: day, the club, its ESPN id, his shots and fouls as the box scores have them");
ok(check(m, 'Bernd Leno'), "and Leno's, a keeper's");
const ids = new Set((m.rows || []).map((x) => String(x.id)));
ok(Object.keys(m.logs).every((k) => ids.has(k)) && [...ids].every((k) => m.logs[k]), 'one log a listed player, and no one else');
ok(m.homeId === '363' || m.homeId === String(realSb.events[0].competitions[0].competitors.find((c) => c.homeAway === 'home').id), `the match's clubs by ESPN id: home ${m.homeId}, away ${m.awayId}`);
const sum = fixOf(await hit('/api/soccer-props?summary=1'));
ok(sum && !('logs' in sum), 'the summary sends none');

console.log('\n-- a posted lineup brings them with its rows --');
NOW = KICK - 90 * 60e3;
sq.exec("DELETE FROM feed_cache WHERE key LIKE 'soc_fix:%'");
await hit('/api/soccer-props?expected=1');
lineupUp = true;
NOW += 6 * 60e3;
m = fixOf(await hit('/api/soccer-props?expected=1'));
ok(m.lineup === 'posted' && check(m, 'Alex Iwobi') && check(m, 'Dominic Solanke'), 'posted: Iwobi and Solanke, who started, with their starts');
const posted = m;

console.log('\n-- the bars --');
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
function lift(name) {
  let at = app.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0, seen = false;
  for (let i = at; i < app.length; i++) {
    const c = app[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return app.slice(at, i + 1);
      if (isConst && (app[i + 1] === ';' || app[i + 1] === '\n')) return app.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${name}`);
}
const ui = { entrySize: 2, socProps: top };
let P;
try {
  P = new Function('state', ['esc', 'TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'CLUB_FILES', 'CLUB_FILE_ALIAS',
    'clubLogoPath', 'clubMarkHtml', 'PP_BREAK_EVEN', 'trendGamesOf', 'trendWindows', 'trendRateCls', 'trendBarsHtml', 'trendChartHtml', 'trendHtml', 'socTrendOf', 'socLegTrend', 'trendAtLeg'].map(lift).join('\n')
    + '\nreturn { socTrendOf, socLegTrend, trendAtLeg, trendHtml };')(ui);
} catch (e) { console.log(`  FAIL  the bars lift out of app.js (${e.message})`); process.exit(1); }
ui.socProps = { ...top, matches: [posted] };
const iw = posted.rows.find((x) => x.player === 'Alex Iwobi' && x.stat === 'shots') || posted.rows.find((x) => x.player === 'Alex Iwobi');
const t = P.socTrendOf(posted, String(iw.id), iw.stat, iw.line, 'Under', iw.opp);
const want = startsOf(iw.id).map(({ r }) => r[iw.stat]).filter((v) => typeof v === 'number');
ok(t && t.vals.join() === want.join() && t.hit === want.filter((v) => v < iw.line).length, `Iwobi's ${iw.stat} under ${iw.line}: ${t && t.vals.join(' ')}, ${t && t.hit} under`);
ok(t && t.ocid === String(iw.opp === posted.home ? posted.homeId : posted.awayId) && t.vc.every((c) => /^\d+$/.test(c)), "tonight's club and each one played by ESPN id");
const html = P.trendHtml(t, { stat: 'Shots', opp: iw.opp, sport: 'soccer', lineWord: 'Line' });
ok(/lgm-bars/.test(html) && (html.match(/soccer\/500\/\d+\.png/g) || []).length === t.vals.length + 1, `the bars, a crest under each and tonight's at the end (${(html.match(/soccer\/500\/\d+\.png/g) || []).length})`);
ok(new RegExp(`Last ${t.vals.length} games, oldest first: [^"]*v [A-Z]{3}`).test(html) && html.includes(`tonight v ${iw.opp}`), 'the words name each club by its code');
const leg = { kind: 'soccer_pp', spec: { sport: 'soccer', gamePk: posted.id, playerId: iw.id, market: iw.stat, side: 'Under', opp: iw.opp, pp: { line: iw.line } } };
const lt = P.trendAtLeg(leg);
ok(lt && lt.vals.join() === t.vals.join() && lt.line === iw.line, 'a soccer prop on Picks draws the same, from the tab\'s logs');
ok(P.trendAtLeg({ ...leg, spec: { ...leg.spec, gamePk: 'nope' } }) === null, 'and nothing where its match is not on the board');
ok(/const st = socTrendOf\(m, String\(r\.id\), r\.stat, l\.line, l\.side, r\.opp\);/.test(app) && /\+ \(!open && trend \? `<div class="sp-trend-d">\$\{trend\}<\/div>` : ''\)\n      \/\/ Both sides/.test(app)
  && /\$\{socSaveHtml\(key, l\.line\)\}<\/span>\$\{trend\}<\/div>/.test(app), 'the Soccer tab row: under a closed row on a wide screen, in the open row');
ok(/rows: had\.get\(m\.id\)\.rows, logs: had\.get\(m\.id\)\.logs/.test(app), 'expected rows kept across a refresh keep their logs');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
