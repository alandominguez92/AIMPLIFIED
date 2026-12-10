// Team form (2026-12-05, the owner: "yes build team form"): each club's season beside a moneyline --
// the record and its run, the last five with their scores, home or road, rest, the season's
// meetings -- and a player leg's games where he plays tonight, home or away, among his hit rates.
//
// What has to hold:
//   - the Worker reads a league's clubs from ESPN's /teams, then each club's schedule, and keeps
//     its regular-season games ([start, other club, at home, its score, theirs, past regulation]);
//     a club whose schedule doesn't answer is left out, and a read inside the hour isn't redone
//   - the page counts the record from the games before the one shown: at a club's next game it is
//     ESPN's own sum, the NHL's overtime losses included; before a game, that game isn't in it
//   - the last five newest first with their scores, rest as days off (a back-to-back flagged), the
//     season's meetings, home or road by tonight's game
//   - a club is found by ESPN's code, the NHL's own (LAK, TBL), its nickname or the odds feed's full
//     name ("Los Angeles Clippers", "Montréal Canadiens")
//   - a player leg's games are matched to his club's schedule by the club he played and the day, so
//     his row gets a Home or Away box, which takes L20's place (six boxes at most with Books)
//
// Real data: ESPN's team lists and six clubs' schedules as read on Dec 5 2026 at 9:40 PM Pacific
// (tests/fixtures/espn-teams-*-20261205.json, espn-sched-*-20261205.json; trimmed to the fields the
// code reads and nothing else changed: whole, a schedule is about a megabyte), and production's
// /api/nba-pp and /api/nhl-pp read that morning, the legs of Celtics at Pistons and Panthers at
// Canadiens (nba-pp-bosdet-20261205.json, nhl-pp-flamtl-20261205.json). Real SQLite and the real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
const TEAMS = { nba: read('espn-teams-nba-20261205.json'), nhl: read('espn-teams-nhl-20261205.json'), nfl: read('espn-teams-nfl-20261205.json') };
const SCHED = { nba: { BOS: read('espn-sched-nba-bos-20261205.json'), DET: read('espn-sched-nba-det-20261205.json') },
  nhl: { FLA: read('espn-sched-nhl-fla-20261205.json'), MTL: read('espn-sched-nhl-mtl-20261205.json') },
  nfl: { GB: read('espn-sched-nfl-gb-20261205.json'), LAR: read('espn-sched-nfl-lar-20261205.json') } };
const NBA_LEGS = read('nba-pp-bosdet-20261205.json').legs, NHL_LEGS = read('nhl-pp-flamtl-20261205.json').legs;
// Injuries on every game (2026-12-05, later that night): ESPN's NHL and NFL league lists as
// leagueInjuryTick reads them, and the Celtics at Hawks game feed (Dec 7) as nbaInjuryTick does,
// read at ~10 PM Pacific and trimmed to the fields their parsers read. The Celtics at Pistons
// feed, read after that game, had no injuries left in it: ESPN drops a finished game's report.
const INJ = { nhl: read('espn-injuries-nhl-20261205.json'), nfl: read('espn-injuries-nfl-20261205.json') };
const NBA_GAME = read('espn-nba-game-injuries-bosatl-20261205.json');
// A back-to-back (the owner's "fix the back-to-back", same night): the Pistons at the Pacers Dec 13
// and the Nets at the Pistons Dec 14, both feeds read then, the same way.
const NBA_B2B = read('espn-nba-game-injuries-det-b2b-20261205.json').games;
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
  W = new Function(['TEAM_FORM', 'TEAM_FORM_AHEAD_MS', 'teamFormClubs', 'teamFormOf', 'espnAthleteId', 'leagueInjuriesOf', 'nbaInjuriesOf'].map(wlift).join('\n')
    + '\nreturn { teamFormClubs, teamFormOf, leagueInjuriesOf, nbaInjuriesOf };')();
} catch (e) { console.log(`  FAIL  team form lifts out of worker.js (${e.message})`); process.exit(1); }

console.log('-- ESPN\'s lists and schedules --');
const clubs = Object.fromEntries(Object.keys(TEAMS).map((s) => [s, W.teamFormClubs(TEAMS[s])]));
ok(clubs.nba.length === 30 && clubs.nhl.length === 32 && clubs.nfl.length === 32 && clubs.nba.some((c) => c.ab === 'BOS' && c.id === '2'),
  `every club of each league: NBA ${clubs.nba.length}, NHL ${clubs.nhl.length}, NFL ${clubs.nfl.length}`);
const form = {};
const codes = Object.fromEntries(Object.keys(clubs).map((s) => [s, new Map(clubs[s].map((c) => [c.id, c.ab]))]));
for (const s of Object.keys(SCHED)) for (const [ab, f] of Object.entries(SCHED[s])) (form[s] ||= {})[ab] = W.teamFormOf(f, NOW, codes[s]);
// ESPN's schedules call Utah UTA, its list UTAH: each club is named by the list's code, by its id.
const utaIn = SCHED.nhl.MTL.events.filter((e) => e.competitions[0].competitors.some((x) => x.team.abbreviation === 'UTA')).length;
ok(utaIn === 2 && form.nhl.MTL.games.filter((g) => g[1] === 'UTAH').length === 2 && !form.nhl.MTL.games.some((g) => g[1] === 'UTA')
  && clubs.nhl.some((c) => c.ab === 'UTAH') && clubs.nba.some((c) => c.ab === 'UTAH'),
'the Canadiens\' two games against Utah, "UTA" in their schedule, are kept against UTAH, the list\'s code');
const done = (f) => f.events.filter((e) => e.competitions[0].status.type.completed && [2, 3].includes(Number(e.seasonType.type))).length;
for (const s of Object.keys(SCHED)) for (const [ab, f] of Object.entries(SCHED[s])) {
  const t = form[s][ab], played = t.games.filter((g) => typeof g[3] === 'number');
  ok(t.ab === ab && t.rec === f.team.recordSummary && played.length === done(f) && t.games.every((g, i) => i === 0 || t.games[i - 1][0] <= g[0])
    && t.games.filter((g) => g[3] == null).every((g) => Date.parse(g[0]) < NOW + 10 * 86400e3),
  `${s.toUpperCase()} ${ab}: ESPN's ${t.rec}, ${played.length} games played kept oldest first, and the games to come of the next ten days`);
}
const bosDet = form.nba.BOS.games.find((g) => g[1] === 'DET' && g[0].startsWith('2026-12-06'));
ok(same(bosDet, ['2026-12-06T00:30:00.000Z', 'DET', 0, 117, 103, 0]), `Celtics at Pistons on Dec 5: ${JSON.stringify(bosDet)}`);
ok(form.nhl.FLA.games.filter((g) => g[5] === 1).length === 5, 'the Panthers\' five games past regulation are marked so (ESPN\'s "Final/OT")');

// The route: the real worker, its feed_cache in real SQLite, ESPN answering for two clubs a league.
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  if (/^\s*(SELECT|WITH)/i.test(sql)) return { results: st.all(...a), meta: {} };
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const asked = [];
globalThis.fetch = async (u, o) => {
  const url = String(u);
  asked.push({ url, ua: !!(o && o.headers && (o.headers['user-agent'] || o.headers['User-Agent'])) });
  const m = url.match(/^https:\/\/site\.api\.espn\.com\/apis\/site\/v2\/sports\/(basketball\/nba|hockey\/nhl|football\/nfl)\/teams(?:\/(\d+)\/schedule)?$/);
  if (!m) return new Response('{}', { status: 404 });
  const s = { 'basketball/nba': 'nba', 'hockey/nhl': 'nhl', 'football/nfl': 'nfl' }[m[1]];
  if (!m[2]) return new Response(JSON.stringify(TEAMS[s]), { status: 200 });
  const f = Object.values(SCHED[s]).find((x) => x.team.id === m[2]);
  return f ? new Response(JSON.stringify(f), { status: 200 }) : new Response('{}', { status: 404 });
};
const mod = await import('data:text/javascript;base64,' + Buffer.from(worker).toString('base64'));
const env = { DB };
const get = async (u) => { const r = await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} }); return { body: await r.json(), cc: r.headers.get('cache-control') }; };
console.log('\n-- /api/team-form --');
const r1 = await get('/api/team-form?sport=nba');
ok(same(Object.keys(r1.body.teams).sort(), ['BOS', 'DET']) && same(r1.body.teams.BOS, form.nba.BOS) && r1.body.at === new RealDate(NOW).toISOString(),
  'the two clubs ESPN answered for, as teamFormOf keeps them; the 28 it refused are left out');
ok(asked.length === 31 && asked.every((a) => !a.ua) && /max-age=900/.test(r1.cc), `one list and 30 schedules asked, no user agent (site.api refuses the Worker with one); kept 15 minutes at the edge (its injuries move faster than its records)`);
ok(r1.body.inj === null, 'no injury list read yet: none given');
NOW += 40 * 60e3;
await get('/api/team-form?sport=nba');
ok(asked.length === 31, 'forty minutes on, nothing asked again: the read is an hour old at most');
NOW += 25 * 60e3;
const r3 = await get('/api/team-form?sport=nba');
ok(asked.length === 62 && Object.keys(r3.body.teams).length === 2, 'past the hour, read again');
ok((await get('/api/team-form?sport=mlb')).body.error && (await get('/api/team-form?sport=nhl')).body.teams.FLA, 'the NBA, NHL and NFL only');
// The edge cache as Cloudflare keeps it, by the key the Worker builds. On Dec 5 the route wasn't
// keyed by its query: live, ?sport=nhl and ?sport=nfl answered with the NBA's read, HIT.
const edge = new Map();
globalThis.caches = { default: { match: async (k) => (edge.has(k.url) ? edge.get(k.url).clone() : undefined), put: async (k, r) => { edge.set(k.url, r); } } };
const viaEdge = {};
for (const s of ['nba', 'nhl', 'nfl']) viaEdge[s] = (await get(`/api/team-form?sport=${s}`)).body;
ok(viaEdge.nba.sport === 'nba' && viaEdge.nhl.sport === 'nhl' && viaEdge.nfl.sport === 'nfl' && viaEdge.nhl.teams.FLA && viaEdge.nfl.teams.GB && !viaEdge.nhl.teams.BOS,
  `through the edge cache each sport is its own: ${['nba', 'nhl', 'nfl'].map((s) => viaEdge[s].sport).join(', ')}`);
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };

console.log('\n-- each club\'s injuries --');
// The rows the ticks keep, as they keep them: { at, teams } a league, and the NBA's day of games,
// each with its report. Nothing is fetched for them by the route.
const keep = (key, data) => sq.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?,?,?,0)').run(key, JSON.stringify(data), NOW);
NOW = RealDate.parse('2026-12-07T18:00:00Z');                    // 10 AM Pacific, Dec 7: the Celtics at the Hawks tonight
const listAt = NOW - 10 * 60e3;
for (const s of ['nhl', 'nfl']) keep(`${s}_inj`, { at: listAt, teams: W.leagueInjuriesOf(INJ[s]) });
const comp = NBA_GAME.gamepackageJSON.header.competitions[0], side = (h) => comp.competitors.find((c) => c.homeAway === h).team;
keep('nba_inj:2026-12-07', { sbAt: listAt, games: [{ id: NBA_GAME.gamepackageJSON.header.id, home: side('home').displayName, away: side('away').displayName,
  homeAb: side('home').abbreviation, awayAb: side('away').abbreviation, commence: comp.date, at: listAt, inj: W.nbaInjuriesOf(NBA_GAME) }] });
const before = asked.length;
const ij = {};
for (const s of ['nba', 'nhl', 'nfl']) ij[s] = (await get(`/api/team-form?sport=${s}`)).body.inj;
ok(asked.every((a, i) => i < before || /\/teams(\/\d+\/schedule)?$/.test(a.url)), 'the injuries come from the kept reads: nothing else is asked');
// The fixture's own count of a club's listed players, ESPN's "Active" left out (as leagueInjuriesOf does).
const listed = (s, name) => (INJ[s].injuries.find((t) => t.displayName === name) || { injuries: [] }).injuries.filter((i) => i.status && !/^active$/i.test(i.status)).length;
const named = (r, name) => r.teams.find((t) => t.team === name);
const flaI = named(ij.nhl, 'Florida Panthers'), gbI = named(ij.nfl, 'Green Bay Packers');
ok(ij.nhl.league === true && ij.nhl.teams.length === INJ.nhl.injuries.length && ij.nhl.at === new RealDate(listAt).toISOString()
  && flaI && flaI.out.length + flaI.gtd.length === listed('nhl', 'Florida Panthers') && flaI.out.every((p) => /^(out|injured reserve|suspension)$/i.test(p.s)),
  `NHL: the whole league's list, ${ij.nhl.teams.length} clubs named; the Panthers ${flaI && flaI.out.length} out, ${flaI && flaI.gtd.length} who may play`);
ok(ij.nfl.league === true && gbI && gbI.out.length + gbI.gtd.length === listed('nfl', 'Green Bay Packers') && gbI.gtd.every((p) => !/^(injured reserve|suspension)$/i.test(p.s)),
  `NFL: the Packers ${gbI && gbI.out.length} out, ${gbI && gbI.gtd.length} questionable or doubtful`);
const hawks = named(ij.nba, 'Atlanta Hawks'), celts = named(ij.nba, 'Boston Celtics');
ok(ij.nba.league === false && ij.nba.teams.length === 2 && hawks && hawks.out.length + hawks.gtd.length === NBA_GAME.gamepackageJSON.injuries.find((t) => t.team.displayName === 'Atlanta Hawks').injuries.length
  && celts && same([celts.out, celts.gtd], [[], []]) && hawks.t === comp.date && celts.t === comp.date,
  `NBA: tonight's report for both sides, the Hawks' ${hawks && hawks.out.length + hawks.gtd.length} and the Celtics' none, with the game's start; the clubs with no report read aren't listed`);
NOW = RealDate.parse('2026-12-09T18:00:00Z');
ok((await get('/api/team-form?sport=nba')).body.inj === null, 'two days on, that report is no longer today\'s or tomorrow\'s: none');
// The back-to-back: on the morning of the first night both nights' reports are read (today's and
// tomorrow's), and the Pistons are listed once a night, each with that game's start -- not once,
// with tonight's list standing in for tomorrow's.
NOW = RealDate.parse('2026-12-13T18:00:00Z');                    // 10 AM Pacific, Dec 13
const b2bRow = (gp) => { const c = gp.header.competitions[0], s = (h) => c.competitors.find((x) => x.homeAway === h).team;
  return { id: gp.header.id, home: s('home').displayName, away: s('away').displayName, homeAb: s('home').abbreviation, awayAb: s('away').abbreviation,
    commence: c.date, at: NOW - 10 * 60e3, inj: W.nbaInjuriesOf({ gamepackageJSON: gp }) }; };
const [night1, night2] = ['401910100', '401910105'].map((id) => b2bRow(NBA_B2B[id].gamepackageJSON));
keep('nba_inj:2026-12-13', { sbAt: NOW, games: [night1] });
keep('nba_inj:2026-12-14', { sbAt: NOW, games: [night2] });
ij.b2b = (await get('/api/team-form?sport=nba')).body.inj;
const pistons = ij.b2b.teams.filter((x) => x.team === 'Detroit Pistons');
ok(night1.commence === '2026-12-13T22:00Z' && night2.commence === '2026-12-15T00:00Z' && pistons.length === 2
  && same(pistons.map((x) => x.t), [night1.commence, night2.commence]) && pistons.every((x) => x.out.length + x.gtd.length === 5)
  && same(ij.b2b.teams.map((x) => `${x.team} ${x.t}`), [`Detroit Pistons ${night1.commence}`, `Indiana Pacers ${night1.commence}`, `Brooklyn Nets ${night2.commence}`, `Detroit Pistons ${night2.commence}`]),
  `a back-to-back: the Pistons once a night, each night's own report and start (${pistons.map((x) => x.t).join(', ')})`);
NOW = RealDate.parse('2026-12-06T05:45:00Z');

// ---- the page -----------------------------------------------------------------------------------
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
  P = new Function('state', ['esc', 'ptDayOf', 'nbaNick', 'nhlNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'PP_BREAK_EVEN', 'TEAM_FORM_SPORTS', 'tfKey',
    'TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'trendGamesOf', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml'].map(lift).join('\n')
    + '\nreturn { teamFormClub, teamFormLine, teamRestText, teamFormHtml, teamFormInjOf, mlGameInj, legVenue, trendWindows, trendHtml };')(state);
} catch (e) { console.log(`  FAIL  team form lifts out of app.js (${e.message})`); process.exit(1); }
// The page's read: the clubs whose schedules are recorded, and every other club by name with no games.
const tf = (s) => { const teams = {}; for (const c of TEAMS[s].sports[0].leagues[0].teams) teams[c.team.abbreviation] = { ab: c.team.abbreviation, name: c.team.displayName, rec: null, games: [] };
  return { sport: s, teams: { ...teams, ...form[s] } }; };
state.teamForm = { nba: tf('nba'), nhl: tf('nhl'), nfl: tf('nfl') };

console.log('\n-- a club by any of its names --');
const code = (s, n) => (P.teamFormClub(s, n) || {}).code;
ok(code('nba', 'Los Angeles Clippers') === 'LAC' && code('nba', 'Boston Celtics') === 'BOS' && code('nba', 'Blazers') === 'POR' && code('nba', 'UTAH') === 'UTAH',
  'NBA: the odds feed\'s "Los Angeles Clippers" (ESPN\'s "LA Clippers"), a full name, "Blazers", ESPN\'s code');
ok(code('nhl', 'Montréal Canadiens') === 'MTL' && code('nhl', 'St Louis Blues') === 'STL' && code('nhl', 'LAK') === 'LA' && code('nhl', 'TBL') === 'TB' && code('nhl', 'Maple Leafs') === 'TOR',
  'NHL: "Montréal Canadiens", "St Louis Blues", the NHL\'s LAK and TBL (ESPN\'s LA and TB), "Maple Leafs"');
ok(code('nfl', 'Los Angeles Rams') === 'LAR' && code('nfl', 'Green Bay Packers') === 'GB' && P.teamFormClub('nba', 'Nobodies') === null, 'NFL by full name; a name no club has finds none');

console.log('\n-- the form before a game --');
// At each club's next game its record is ESPN's own sum: the losses past regulation as the NHL counts them.
for (const s of Object.keys(SCHED)) for (const ab of Object.keys(SCHED[s])) {
  const c = P.teamFormClub(s, ab), next = c.games.find((g) => g[3] == null);
  const t = next ? Date.parse(next[0]) : NOW + 86400e3;
  ok(P.teamFormLine(c, s, t, null).rec === SCHED[s][ab].team.recordSummary, `${s.toUpperCase()} ${ab} at its next game: ${P.teamFormLine(c, s, t, null).rec}, ESPN says ${SCHED[s][ab].team.recordSummary}`);
}
const GAME = RealDate.parse('2026-12-06T00:40:00Z');            // the odds feed's start for Celtics at Pistons
const bos = P.teamFormLine(P.teamFormClub('nba', 'BOS'), 'nba', GAME, 'DET');
ok(bos.rec === '14-8' && bos.home === false && bos.days === 3, `the Celtics before it: 14-8 (15-8 counts the win), on the road, 3 days since their last game: ${JSON.stringify({ rec: bos.rec, home: bos.home, days: bos.days })}`);
ok(same(bos.last5.slice(0, 2).map((g) => [g.r, g.s, g.o, g.h]), [['W', '105-99', 'CHA', true], ['W', '125-101', 'DAL', false]]) && bos.last5.length === 5,
  'their last five newest first: W 105-99 v CHA (Dec 2), W 125-101 @DAL (Nov 30), ...');
// ESPN starts the game at 00:30, the odds feed at 00:40: the game itself is not before itself.
const run = (() => { const p = form.nba.BOS.games.filter((g) => g[3] != null && g[0] < bosDet[0]); let n = 0; for (let i = p.length - 1; i >= 0 && p[i][3] > p[i][4]; i--) n++; return n; })();
ok(bos.run === `W${run}`, `their run: ${bos.run}`);
const roadW = form.nba.BOS.games.filter((g) => g[3] != null && g[2] === 0 && g[0] < bosDet[0]);
ok(bos.at === `${roadW.filter((g) => g[3] > g[4]).length}-${roadW.filter((g) => g[3] < g[4]).length}`, `on the road this season: ${bos.at}`);
const after = P.teamFormLine(P.teamFormClub('nba', 'BOS'), 'nba', NOW + 86400e3, 'DET');
ok(after.h2h.some((g) => g.r === 'W' && g.s === '117-103' && g.h === false), 'after it, the meeting is in the season\'s: W 117-103 at Detroit');
ok(P.teamRestText('nba', 1) === 'Back-to-back' && P.teamRestText('nba', 2) === '1 day off' && P.teamRestText('nba', 3) === '2 days off' && P.teamRestText('nhl', 1) === 'Back-to-back'
  && P.teamRestText('nfl', 14) === 'Off a bye' && P.teamRestText('nfl', 4) === 'Short week, 4 days' && P.teamRestText('nfl', 7) === '7 days' && P.teamRestText('nba', null) === null,
'rest: back-to-back, 1 day off, 2 days off; the NFL\'s bye, short week, 7 days');
// A real back-to-back in the Panthers' schedule, if they had one; else the Canadiens'.
const b2b = (() => { for (const ab of ['FLA', 'MTL']) { const gs = form.nhl[ab].games.filter((g) => g[3] != null); for (let i = 1; i < gs.length; i++) {
  const d = (Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new RealDate(gs[i][0]))) - Date.parse(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new RealDate(gs[i - 1][0])))) / 86400e3;
  if (d === 1) return { ab, t: Date.parse(gs[i][0]) }; } } return null; })();
ok(b2b && P.teamFormLine(P.teamFormClub('nhl', b2b.ab), 'nhl', b2b.t, null).days === 1, `a real back-to-back reads as one: ${b2b && b2b.ab} on ${b2b && new RealDate(b2b.t).toISOString().slice(0, 10)}`);

console.log('\n-- the block --');
const html = P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', GAME, () => [{ team: 'Pistons', out: [{ n: 'Jaden Ivey' }], gtd: [] }]);
const cells = (k) => { const m = html.match(new RegExp(`<th scope="row">${k}</th><td>([\\s\\S]*?)</td><td>([\\s\\S]*?)</td>`)); return m ? [m[1].replace(/<[^>]+>/g, ''), m[2].replace(/<[^>]+>/g, '')] : null; };
const det = P.teamFormLine(P.teamFormClub('nba', 'DET'), 'nba', GAME, 'BOS');
console.log('  ' + ['Record', 'Venue', 'Rest', 'Injuries'].map((k) => `${k}: ${JSON.stringify(cells(k))}`).join(' | '));
// Each column under its club's mark since 2026-12-06 (tests/clubmarks.mjs).
ok(/<th scope="col"><span class="hs hs-team"[^>]*><span class="hs-mono">BOS<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nba\/500\/bos\.png&[^"]*"[^>]*><\/span><span class="tf-nm">Celtics<\/span><\/th><th scope="col"><span class="hs hs-team"[^>]*><span class="hs-mono">DET<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nba\/500\/det\.png&/.test(html),
  'the away side first, as the game is written: Celtics, Pistons, each under its mark');
ok(same(cells('Record'), [`14-8 ${bos.run}`, `${det.rec} ${det.run}`]) && same(cells('Venue'), [`Road ${bos.at}`, `Home ${det.at}`]) && cells('Rest')[0] === '2 days off',
  'record and run, road and home, rest');
ok(same(cells('Injuries'), ['—', 'Jaden Ivey']) && /This season: /.test(html) && (html.match(/class="tf-g"/g) || []).length === 10,
  'the injuries a moneyline leg knows; the season\'s meetings under; five games a side');
// Each meeting as who won and where: "Pistons 121-113 at Pistons" read oddly when the home side won.
const metOf = (h) => (h.match(/<p class="tf-met">([\s\S]*?)<\/p>/) || [])[1].replace(/<[^>]+>/g, '');
const met0 = metOf(html), met1 = metOf(P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', NOW + 86400e3, null));
console.log(`  before: ${met0}\n  after:  ${met1}`);
ok(met0 === 'This season: Pistons 1-0. Oct 20: Pistons won 121-113 at home.'
  && met1 === 'This season: Even 1-1. Oct 20: Pistons won 121-113 at home; Dec 5: Celtics won 117-103 on the road.',
  'the meetings: the winner, the winner\'s score first, at home or on the road');
ok(P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', GAME, () => null).indexOf('Injuries') < 0, 'no injuries known: no row');
// Every game's injuries (2026-12-05): a price row Picks has no moneyline from reads each club's
// list from the route, as the route gave it above.
state.teamForm.nba.inj = ij.nba; state.teamForm.nhl.inj = ij.nhl; state.teamForm.nfl.inj = ij.nfl;
const cellsOf = (h, k) => { const m = h.match(new RegExp(`<th scope="row">${k}</th><td>([\\s\\S]*?)</td><td>([\\s\\S]*?)</td>`)); return m ? [m[1].replace(/<[^>]+>/g, ''), m[2].replace(/<[^>]+>/g, '')] : null; };
const injText = (x) => { const l = [...x.out.map((p) => p.n), ...x.gtd.map((p) => `${p.n} (?)`)]; return l.length ? l.slice(0, 4).join(', ') + (l.length > 4 ? ` +${l.length - 4}` : '') : 'None listed'; };
const atl = P.teamFormHtml('nba', 'Boston Celtics', 'Atlanta Hawks', RealDate.parse(comp.date), () => null);
ok(same(cellsOf(atl, 'Injuries'), ['None listed', injText(hawks)]), `the NBA, with no Picks moneyline: each side's report, ${JSON.stringify(cellsOf(atl, 'Injuries'))}`);
ok(P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', GAME, () => null).indexOf('Injuries') < 0
  && P.teamFormInjOf('nba', { name: 'Boston Celtics' }, { name: 'Detroit Pistons' }, GAME) === null,
  'a game whose report isn\'t read is unknown, not "none": the Celtics\' list is for their game at the Hawks, not this one');
ok(same(cellsOf(P.teamFormHtml('nba', 'Boston Celtics', 'Atlanta Hawks', RealDate.parse(comp.date), () => [{ team: 'Hawks', out: [{ n: 'Picks' }], gtd: [] }]), 'Injuries'), ['—', 'Picks']),
  "Picks' moneyline leg's list comes first where there is one");
const mtlI = named(ij.nhl, 'Montreal Canadiens') || named(ij.nhl, 'Montréal Canadiens');
const fm = P.teamFormHtml('nhl', 'Florida Panthers', 'Montréal Canadiens', RealDate.parse('2026-12-05T18:10:00Z'), () => null);
ok(same(cellsOf(fm, 'Injuries'), [injText(flaI), mtlI ? injText(mtlI) : 'None listed']), `the NHL's from its league list: ${JSON.stringify(cellsOf(fm, 'Injuries'))}`);
const unnamed = ij.nhl.teams.length < 32 && TEAMS.nhl.sports[0].leagues[0].teams.map((t) => t.team.displayName).find((n) => !named(ij.nhl, n));
ok(unnamed && same(P.teamFormInjOf('nhl', { name: unnamed }, { name: 'Florida Panthers' })[0], { team: unnamed, out: [], gtd: [] }),
  `a club the league list doesn't name has nobody listed (${unnamed})`);
ok(P.teamFormHtml('nba', 'Boston Celtics', 'Atlanta Hawks', RealDate.parse(comp.date), null).indexOf('Injuries') < 0, 'an open moneyline card still leaves them to its tags');
// The back-to-back: each night's row reads that night's report, matched by its start (the odds
// feed's a few minutes off ESPN's), and a night past the two read is unknown.
state.teamForm.nba.inj = ij.b2b;
const DET = { name: 'Detroit Pistons' }, IND = { name: 'Indiana Pacers' }, BKN = { name: 'Brooklyn Nets' };
const t1 = RealDate.parse(night1.commence) + 10 * 60e3, t2 = RealDate.parse(night2.commence) + 10 * 60e3;
const n1 = P.teamFormInjOf('nba', DET, IND, t1), n2 = P.teamFormInjOf('nba', BKN, DET, t2);
ok(n1 && n2 && same(n1.map((x) => `${x.team} ${x.t}`), [`Detroit Pistons ${night1.commence}`, `Indiana Pacers ${night1.commence}`])
  && same(n2.map((x) => `${x.team} ${x.t}`), [`Brooklyn Nets ${night2.commence}`, `Detroit Pistons ${night2.commence}`]),
  'a back-to-back: the first night\'s row has the first night\'s report, the second night\'s its own');
ok(P.teamFormInjOf('nba', DET, BKN, t2 + 2 * 86400e3) === null && P.teamFormInjOf('nba', DET, IND, NaN) === null,
  'a night with no report read, or a row with no start: unknown, not the nearest night\'s');
state.teamForm.nba.inj = state.teamForm.nhl.inj = state.teamForm.nfl.inj = undefined;
let asked2 = 0;
ok(P.teamFormHtml('soccer', 'A', 'B', GAME, () => { asked2++; return []; }) === '' && P.teamFormHtml('nba', 'Nobodies', 'Pistons', GAME, () => { asked2++; return []; }) === '' && asked2 === 0,
  'a sport or a club it has no read of: nothing, and its injuries never looked up');
const saved = state.teamForm; state.teamForm = undefined;
ok(P.teamFormHtml('nba', 'Boston Celtics', 'Detroit Pistons', GAME, null) === '' && P.legVenue(NBA_LEGS[0]) === null, 'before the read: nothing');
state.teamForm = saved;
state.picks = { legs: [{ kind: 'nba_ml', spec: { gamePk: 'ev1' }, inj: { teams: [{ team: 'Pistons', out: [], gtd: [] }] } }] };
ok(same(P.mlGameInj('nba', 'ev1'), [{ team: 'Pistons', out: [], gtd: [] }]) && P.mlGameInj('nba', 'ev2') === null && P.mlGameInj('nhl', 'ev1') === null, "a price row's injuries are Picks' moneyline leg's for that game");

console.log('\n-- a player\'s games, home or away --');
const asLeg = (l, sport) => ({ sport, commence: l.commence, spec: { sport, team: l.team, pp: { line: l.point }, side: 'Under' }, trend: { vals: l.g.slice(-10).map((e) => e[0]), line: l.point, side: 'under', g: l.g } });
const ptDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new RealDate(iso)).slice(5);
// The schedule's own answer for a game in his log: the game against that club whose Pacific or Eastern day it was.
const etDay = (iso) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York' }).format(new RealDate(iso)).slice(5);
const NHL_ESPN = { LAK: 'LA', NJD: 'NJ', SJS: 'SJ', TBL: 'TB', UTA: 'UTAH' };
const truth = (sport, team, e) => { const club = P.teamFormClub(sport, team); const o = sport === 'nhl' ? NHL_ESPN[e[1]] || e[1] : e[1];
  const g = club.games.find((x) => x[1] === o && typeof x[3] === 'number' && (ptDay(x[0]) === e[2] || etDay(x[0]) === e[2])); return g ? g[2] : null; };
for (const [sport, legs] of [['nba', NBA_LEGS], ['nhl', NHL_LEGS]]) {
  let n = 0, matched = 0, right = 0;
  const missed = [];
  for (const l of legs) {
    const v = P.legVenue(asLeg(l, sport));
    for (const e of l.g) { n++; const f = v && v.of({ v: e[0], o: e[1], d: e[2] }); if (f === 0 || f === 1) { matched++; if (f === truth(sport, l.team, e)) right++; } else missed.push(`${l.team} ${e[1]} ${e[2]}`); }
  }
  if (missed.length) console.log(`  unplaced: ${missed.join(', ')}`);
  ok(n > 0 && matched === n && right === n, `${sport.toUpperCase()}: ${matched} of ${n} logged games placed home or away, ${right} as the schedule has them`);
}
const tat = NBA_LEGS.find((l) => l.player === 'Jayson Tatum'), jen = NBA_LEGS.find((l) => l.player === 'Daniss Jenkins');
ok(P.legVenue(asLeg(tat, 'nba')).home === false && P.legVenue(asLeg(jen, 'nba')).home === true, 'tonight: Tatum away (at Detroit), Jenkins at home');
const boxes = (l, sport, venue) => P.trendWindows({ g: l.g, line: l.point, side: 'under', vals: l.g.slice(-10).map((e) => e[0]) }, null, false, venue).map((w) => `${w.k} ${w.hit}/${w.n}`);
const jb = boxes(jen, 'nba', P.legVenue(asLeg(jen, 'nba'))), jb0 = boxes(jen, 'nba', null);
const jHome = jen.g.filter((e) => truth('nba', 'DET', e) === 1), jHit = jHome.filter((e) => e[0] < jen.point).length;
console.log(`  Jenkins (${jen.g.length} games): ${jb.join(', ')} | without: ${jb0.join(', ')}`);
ok(jb0.includes(`L20 ${jen.g.slice(-20).filter((e) => e[0] < jen.point).length}/20`) && !jb.some((k) => k.startsWith('L20')) && jb.includes(`Home ${jHit}/${jHome.length}`),
  `his row: Home ${jHit}/${jHome.length} after Season, in L20's place`);
const suz = NHL_LEGS.find((l) => l.player === 'Nick Suzuki');
const sb = boxes(suz, 'nhl', P.legVenue(asLeg(suz, 'nhl')));
ok(sb.some((k) => k.startsWith('Home ')) && sb.length <= 5, `an NHL leg too: Suzuki ${sb.join(', ')}`);
const row = P.trendHtml({ g: jen.g, line: jen.point, side: 'under', vals: jen.g.slice(-10).map((e) => e[0]) }, { venue: P.legVenue(asLeg(jen, 'nba')), books: { p: 55, src: 'sharp', title: 't' } });
ok((row.match(/class="lgm-w /g) || []).length <= 6 && /<span class="lgm-wk">Home<\/span>/.test(row), 'with the Books box, six boxes at most');

console.log('\n-- the wiring --');
ok(/teamFormHtml\(sport, g\.away, g\.home, Date\.parse\(g\.commence \|\| ''\), \(\) => mlGameInj\(sport, g\.id\)\)/.test(lift('mlTabDetail')), 'an opened NBA or NHL price row draws it');
ok(/teamFormHtml\('nfl', g\.awayFull \|\| g\.away, g\.homeFull \|\| g\.home/.test(lift('nflDetail')), 'an NFL one too, by the full names');
ok(/const formBlock = ul \? ufcLastHtml\(ul\.me, ul\.opp, ul\.met, fold\)\n\s+: ll \? lolLastHtml\(ll\.me, ll\.opp, ll\.met, fold\)\n\s+: tfAway && tfHome \? teamFormHtml\(/.test(lift('legCardHtml')) && /caseBlock,\n\s+formBlock,/.test(lift('legCardHtml')), 'an open moneyline card, under For and Against');
ok(/venue: legVenue\(x\)/.test(lift('legTrendHtml')), "a player leg's row asks for his venue");
ok(/for \(const s of TEAM_FORM_SPORTS\) \{\n\s+teamFormFetch\(s\)/.test(lift('refreshPicks')) && /teamFormFetch\('nba'\)/.test(lift('refreshNba')) && /teamFormFetch\('nhl'\)/.test(lift('refreshNhl')) && /teamFormFetch\('nfl'\)/.test(lift('refreshNfl')),
  'read with Picks and with each tab, apart from the lists');
// The page keeps an answer only for the sport it asked: a phone that cached Dec 5's NBA body for
// ?sport=nhl shows no form for half an hour, not the Celtics' as the Bruins'.
const fetchOf = (st, body) => new Function('state', 'TEAM_FORM_SPORTS', 'TEAM_FORM_TTL', 'fetchJson', 'async ' + lift('teamFormFetch') + '\nreturn teamFormFetch;')(st, ['nba', 'nhl', 'nfl'], 30 * 60e3, async () => body);
const wrongSt = {}, rightSt = {};
const kept = await fetchOf(wrongSt, { sport: 'nba', at: 'x', teams: { BOS: {} } })('nhl');
const keptRight = await fetchOf(rightSt, { sport: 'nhl', at: 'x', teams: { FLA: {} } })('nhl');
ok(kept === false && !(wrongSt.teamForm && wrongSt.teamForm.nhl) && keptRight === true && rightSt.teamForm.nhl.teams.FLA, "an answer for another sport isn't kept; the right one is");

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
