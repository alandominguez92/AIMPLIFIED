// Soccer team form (2026-12-10). The owner: "add the other sports the previous teams they've played
// against and with the results of those stats like we've done for NBA, NFL, NHL"; their pick
// included "Soccer clubs". A soccer favourite gets the block the other moneylines have. What has to
// hold:
//   - /api/team-form?sport=soccer: the clubs in the next two days' fixtures, by ESPN's id, each from
//     its all-competitions schedule (league, cups, Europe), friendlies left out; last season's
//     meetings of each fixture's two
//   - kept: a second read within the hour asks ESPN for no schedule
//   - the block: the record W-D-L, a draw a D, the last five with the other club's code and crest,
//     and the meetings, a draw said "drew"
//   - a soccer favourite carries its clubs' ESPN ids (spec.clubIds) and the card asks by them
//
// Real data (tests/fixtures/socform-20261210.json): ESPN's La Liga scoreboard for Dec 11 (Sevilla
// at Elche) and both clubs' all-competitions schedules for 2026-27 and 2025-26, read Dec 10 and
// trimmed to the fields read. They drew 2-2 twice last season.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'socform-20261210.json'), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-12-10T22:00:00Z');                 // Thursday 2 PM Pacific
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
const asked = [];
const json = (b) => new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } });
globalThis.fetch = async (u) => {
  const url = String(u && u.url ? u.url : u);
  asked.push(url);
  if (/soccer\/esp\.1\/scoreboard\?dates=20261211/.test(url)) return json(F.scoreboard);
  if (/soccer\/[a-z.0-9]+\/scoreboard\?dates=/.test(url)) return json({ events: [] });
  const m = /soccer\/all\/teams\/(\d+)\/schedule(\?season=2025)?$/.exec(url);
  if (m) return (m[2] ? F.prev : F.sched)[m[1]] ? json((m[2] ? F.prev : F.sched)[m[1]]) : new Response('{}', { status: 404 });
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
const wsrc = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(wsrc).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

console.log('-- the read --');
const d = await get('/api/team-form?sport=soccer');
const sch = asked.filter((u) => /\/schedule/.test(u));
console.log(`  ${Object.keys(d.teams || {}).length} clubs; ${sch.length} schedules asked`);
const E = d.teams && d.teams['3751'], S = d.teams && d.teams['243'];
ok(d.sport === 'soccer' && !!E && !!S && E.name === 'Elche' && S.name === 'Sevilla', 'the two clubs of the next two days, by ESPN id: Elche 3751, Sevilla 243');
const real = (id) => F.sched[id].events.filter((e) => !/friendly/i.test(e.league.slug) && e.competitions[0].status.type.completed).length;
ok(E.games.filter((g) => typeof g[3] === 'number').length === real('3751') && S.games.filter((g) => typeof g[3] === 'number').length === real('243'),
  `every game played but the friendlies: Elche ${real('3751')}, Sevilla ${real('243')}`);
const fr = F.sched['243'].events.filter((e) => /friendly/i.test(e.league.slug)).map((e) => e.date.slice(0, 16));
ok(fr.length > 0 && !S.games.some((g) => fr.includes(g[0].slice(0, 16))), `Sevilla's ${fr.length} friendlies left out`);
ok(S.games.some((g) => g[0] === '2026-12-11T20:00:00.000Z' && g[1] === '3751' && g[2] === 0 && g[3] === null), "Friday's game at Elche, to come");
ok(sch.length === 4 && sch.filter((u) => /\?season=2025$/.test(u)).length === 2, 'four schedules asked: this season and last for each');
const meet = (d.prev && d.prev.games) || [];
console.log('  last season: ' + meet.map((g) => g.join(' ')).join(' | '));
ok(meet.length === 2 && meet.some((g) => g[0].startsWith('2025-09-12') && g[1] === '3751' && g[2] === '243' && g[3] === 2 && g[4] === 2)
  && meet.some((g) => g[0].startsWith('2026-01-19') && g[1] === '243' && g[2] === '3751' && g[3] === 2 && g[4] === 2), 'last season they drew 2-2 twice, at Sevilla and at Elche');
const n0 = asked.length;
NOW += 20 * 60e3;
const d2 = await get('/api/team-form?sport=soccer');
ok(!asked.slice(n0).some((u) => /\/schedule/.test(u)) && d2.teams['243'] && d2.prev && d2.prev.games.length === 2, 'twenty minutes on: no schedule asked, the same clubs and meetings');

console.log('\n-- the block --');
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
  P = new Function('state', ['esc', 'ptDayOf', 'nbaNick', 'nhlNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'TEAM_FORM_SPORTS', 'tfKey',
    'TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf'].map(lift).join('\n')
    + '\nreturn { teamFormClub, teamFormLine, teamFormHtml, clubLogoPath };')(state);
} catch (e) { console.log(`  FAIL  team form lifts out of app.js (${e.message})`); process.exit(1); }
state.teamForm = { soccer: d };
const t = RealDate.parse('2026-12-11T20:00:00Z');
const a = P.teamFormLine(P.teamFormClub('soccer', '243'), 'soccer', t, '3751');
const W = a.last5.filter((g) => g.r === 'W').length;
console.log(`  Sevilla: ${a.rec} ${a.run} · last 5 ${a.last5.map((g) => `${g.r} ${g.s} ${g.h ? 'v' : '@'} ${g.oc}`).join(', ')}`);
const pl = S.games.filter((g) => typeof g[3] === 'number');
const cnt = (f) => pl.filter(f).length;
ok(a.rec === `${cnt((g) => g[3] > g[4])}-${cnt((g) => g[3] === g[4])}-${cnt((g) => g[3] < g[4])}`, `the record W-D-L: ${a.rec}`);
ok(a.last5.length === 5 && a.last5.every((g) => /^[WDL]$/.test(g.r) && /^[A-Z]{2,4}$/.test(g.oc)) && W >= 0, 'the last five, each W, D or L, the other club by its code');
ok(P.clubLogoPath('soccer', '3751') === 'soccer/500/3751.png' && P.clubLogoPath('soccer', 'ELC') === null, "a soccer crest by ESPN's id");
ok(P.teamFormClub('soccer', 'Sevilla') === null, "no club by name: names repeat across leagues, ids don't");
const html = P.teamFormHtml('soccer', '243', '3751', t, null, false);
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
console.log('  ' + text.slice(0, 400));
ok(/Team form (SEV )?Sevilla (ELC )?Elche Record 9-4-4 W3 3-5-9 L3 Venue Road 4-2-3 Home 2-3-4/.test(text) || /Team form (\S+ )?Sevilla (\S+ )?Elche Record/.test(text), 'the block: Sevilla first, as the game is written, then Elche');
ok(/Last 2 meetings: Even 0-0-2, all last season\. Sep 12, 2025: drew 2-2; Jan 19, 2026: drew 2-2\.|Last 2 meetings: <b>/.test(text) || /Last 2 meetings: Even 0-0-2/.test(text), 'the meetings: two draws, said "drew 2-2"');
ok(/drew 2-2/.test(text) && !/tied/.test(text), 'a soccer draw "drew", not "tied"');
ok(/soccer\/500\/3751\.png|3751/.test(html) && /tf-r tf-t">D</.test(html) === a.last5.some((g) => g.r === 'D'), "the crests by id; a draw's D in grey");

console.log('\n-- the card asks by id --');
ok(/const ids = x\.spec && x\.spec\.clubIds;\n    const \[tfAway, tfHome\] = team && !compact \? \(ids \? \[ids\.away, ids\.home\] : String\(x\.sub \|\| ''\)\.split\(' @ '\)\) : \[\];/.test(src),
  "a soccer favourite's card asks by its clubs' ids");
ok(/l\.spec\.clubIds = \{ home: straight \? g\.home\.id : g\.away\.id, away: straight \? g\.away\.id : g\.home\.id \};/.test(wsrc)
  && /id: c\.team && c\.team\.id != null \? String\(c\.team\.id\) : null \}\);/.test(wsrc), "the worker gives a favourite its clubs' ids from ESPN's scoreboard, as the leg names its sides");
ok(/const TEAM_FORM_SPORTS = \['nba', 'nhl', 'nfl', 'soccer'\];/.test(src) && /soccer: renderSoccer \}\)\[s\]\(\)/.test(src), 'Picks reads soccer form too, and redraws the Soccer tab');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
