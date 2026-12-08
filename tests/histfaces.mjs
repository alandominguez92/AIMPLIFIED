// Photos on the Picks rows too (2026-12-08, the owner's "add photos to the Picks rows too", after
// the props cards got theirs). The Picks history's days had faces on their NBA, NHL and UFC legs
// since Dec 6, but none on a soccer favourite, a passing-TD under or any leg that left the list
// before its start ("off"). What has to hold:
//   - a passing-TD under shows the quarterback's photo by ESPN's id, from the NFL props card's list
//   - a soccer favourite shows its club's mark, from its league's ESPN scoreboard that day
//   - the legs off the list before their start show their faces too, on the page as well
//   - a quarterback the list doesn't have (Rattler) keeps his name alone
//   - the record waits on the scoreboards only so long: with ESPN down it comes back, names alone
//   - the rows the faces were read from are not sent
//
// Real data (tests/fixtures/histfaces-20261206.json): production's log rows behind the Dec 5-7
// history legs (AC Milan, Juventus, Sevilla and Bayer Leverkusen ML; Stroud's, McCarthy's and
// Rattler's passing-TD unders), the quarterbacks' ESPN ids as /api/nfl-props served them, and
// ESPN's soccer scoreboards for those leagues and days, all read Dec 8. The daypicks rows are
// written as the log keeps them. Real SQLite and the real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'histfaces-20261206.json'), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-12-08T06:00:00Z');                 // Dec 7, 10 PM Pacific
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
let espnDown = false;
const reads = [];
globalThis.fetch = async (u) => {
  const url = String(u && u.url ? u.url : u);
  const m = /cdn\.espn\.com\/core\/soccer\/scoreboard\?xhr=1&league=([^&]+)&date=(\d{8})$/.exec(url);
  if (m) {
    reads.push(`${m[1]}-${m[2]}`);
    const sb = F.scoreboards[`${m[1]}-${m[2]}`];
    if (espnDown || !sb) return new Response('', { status: 503 });
    return new Response(JSON.stringify(sb), { status: 200, headers: { 'content-type': 'application/json' } });
  }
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

// ---- the log ----------------------------------------------------------------------------------
await get('/api/picks'); await get('/api/gmpicks-export');        // the tables
const gcols = (r) => Object.keys(r).filter((k) => sq.prepare("SELECT 1 FROM pragma_table_info('gmpicks') WHERE name = ?").get(k));
for (const r of F.gmpicks) { const c = gcols(r); sq.prepare(`INSERT OR REPLACE INTO gmpicks (${c.join(',')}) VALUES (${c.map(() => '?').join(',')})`).run(...c.map((k) => norm(r[k]))); }
sq.prepare('CREATE TABLE IF NOT EXISTS feed_cache (key TEXT PRIMARY KEY, data TEXT, updated_at INTEGER, claimed_until INTEGER)').run();
sq.prepare("INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES ('pp_props_form:nfl', ?, ?, 0)").run(JSON.stringify({ players: F.nflPlayers }), NOW);
const G = (pick) => F.gmpicks.find((r) => r.pick === pick || String(r.game_id).endsWith('|' + pick));
// [date, label, kind, gmpicks row, team, on the list?, result]
const legs = [
  ['2026-12-05', 'Bayer Leverkusen ML', 'soccer_fav', G('Bayer Leverkusen'), 'Bayer Leverkusen', 1, 'hit'],
  ['2026-12-06', 'AC Milan ML', 'soccer_fav', G('AC Milan'), 'AC Milan', 1, 'hit'],
  ['2026-12-06', 'Juventus ML', 'soccer_fav', G('Juventus'), 'Juventus', 0, null],
  ['2026-12-06', 'C.J. Stroud Under 1.5 Pass TDs', 'nfl_ptd', G('C.J. Stroud'), null, 1, 'hit'],
  ['2026-12-06', 'J.J. McCarthy Under 1.5 Pass TDs', 'nfl_ptd', G('J.J. McCarthy'), null, 1, 'miss'],
  ['2026-12-06', 'Spencer Rattler Under 1.5 Pass TDs', 'nfl_ptd', G('Spencer Rattler'), null, 0, null],
  ['2026-12-07', 'Sevilla ML', 'soccer_fav', G('Sevilla'), 'Sevilla', 1, 'hit'],
];
ok(legs.every((l) => l[3]), 'every leg has its real log row');
for (const [date, label, kind, g, team, on, result] of legs) {
  const leg = kind === 'nfl_ptd' ? `nfl:ptd:${g.game_id.split('|')[0]}:${g.game_id.split('|')[1]}` : `soc:${g.game_id}:${g.side}`;
  sq.prepare(`INSERT INTO daypicks (date, leg_id, kind, src_date, game_id, market, team, label, p, commence, rank, on_list, seen_at, result, in_pool)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(date, leg, kind, g.date, g.game_id, g.market, team, label, g.win_prob, g.commence, on ? 1 : null, on,
    '2026-12-05T12:00:00Z', result, kind === 'nfl_ptd' && on ? 1 : 0);
}

// ---- the faces ----------------------------------------------------------------------------------
let p = await get('/api/picks');
const days = (p.record && p.record.history && p.record.history.days) || [];
const day = (d) => days.find((x) => x.date === d) || {};
const legOf = (d, re) => [...(day(d).legs || []), ...(day(d).pool || []), ...(day(d).dropped || [])].filter((x) => re.test(x.label));
const logo = (team) => { for (const sb of Object.values(F.scoreboards)) for (const e of sb.content.sbData.events) for (const c of e.competitions[0].competitors) if (c.team.displayName === team) return c.team.logo.replace(/^.*\/teamlogos\//, '').toLowerCase(); return null; };
console.log(`  ${days.length} days; Dec 6: ${(day('2026-12-06').legs || []).length} legs, ${(day('2026-12-06').dropped || []).length} off`);
const stroud = legOf('2026-12-06', /Stroud/);
ok(stroud.length >= 1 && stroud.every((x) => x.face && x.face.sport === 'nfl-espn' && x.face.pid === '4432577'), `Stroud's under: his photo by ESPN's id (${JSON.stringify(stroud[0] && stroud[0].face)})`);
ok(legOf('2026-12-06', /McCarthy/).every((x) => x.face && x.face.pid === '4433970'), "McCarthy's too");
for (const [d, team] of [['2026-12-05', 'Bayer Leverkusen'], ['2026-12-06', 'AC Milan'], ['2026-12-07', 'Sevilla']]) {
  const x = legOf(d, new RegExp(team))[0] || {};
  ok(x.face && x.face.sport === 'soccer' && x.face.logo === logo(team), `${team} ML: the club's mark (${x.face && x.face.logo})`);
}
const juve = (day('2026-12-06').dropped || []).find((x) => /Juventus/.test(x.label)) || {};
ok(juve.face && juve.face.logo === logo('Juventus'), `off before the start, Juventus ML: its mark too (${juve.face && juve.face.logo})`);
const ratt = (day('2026-12-06').dropped || []).find((x) => /Rattler/.test(x.label));
ok(ratt && !ratt.face, 'Rattler, not on the NFL list: his name alone');
ok(!JSON.stringify(p.record).includes('"row"') && !JSON.stringify(p.record).includes('src_date'), 'the rows the faces came from are not sent');
ok(reads.length > 0 && reads.every((r) => ['ita.1-20261206', 'esp.1-20261207', 'ger.1-20261205'].includes(r)), `the scoreboards read: ${[...new Set(reads)].join(', ')}`);

// ---- saved (2026-12-08, the owner's "save the crests") ------------------------------------------
const saved = (re) => sq.prepare('SELECT logo, photo_id FROM daypicks WHERE label LIKE ?').get(re) || {};
ok(saved('AC Milan%').logo === logo('AC Milan') && saved('Sevilla%').logo === logo('Sevilla') && saved('Juventus%').logo === logo('Juventus'),
  `each club's mark is saved on its row, the off one's too (${saved('AC Milan%').logo})`);
ok(saved('C.J. Stroud%').photo_id === '4432577' && saved('J.J. McCarthy%').photo_id === '4433970', "the quarterbacks' ESPN ids too");
ok(saved('Spencer Rattler%').photo_id == null, 'and nothing on the one not found');

// ---- ESPN down and a cold server: the saved marks stay; one never found waits, then its name --
espnDown = true; NOW += 11 * 60e3;                                // past the ten-minute memo
sq.prepare("UPDATE daypicks SET logo = NULL WHERE label LIKE 'Sevilla%'").run();   // as if never found
sq.prepare("DELETE FROM feed_cache WHERE key = 'pp_props_form:nfl'").run();          // the NFL list gone too
reads.length = 0;
const t0 = RealDate.now();
p = await get('/api/picks');
const legAt = (d, re) => ((p.record && p.record.history.days.find((x) => x.date === d)) || { legs: [] }).legs.find((x) => re.test(x.label)) || {};
const sevilla = legAt('2026-12-07', /Sevilla/);
ok(!sevilla.face && RealDate.now() - t0 < 10000, 'with ESPN down the record still comes back, the unsaved soccer leg with its name alone');
ok(legAt('2026-12-06', /AC Milan/).face && legAt('2026-12-06', /AC Milan/).face.logo === logo('AC Milan'), 'AC Milan keeps its saved mark with ESPN down');
ok(legAt('2026-12-05', /Leverkusen/).face && legAt('2026-12-05', /Leverkusen/).face.logo === logo('Bayer Leverkusen'), 'so does Leverkusen');
ok(reads.every((r) => r === 'esp.1-20261207'), `only the unsaved one's scoreboard is asked for (${[...new Set(reads)].join(', ') || 'none'})`);
ok((legAt('2026-12-06', /Stroud/).face || {}).pid === '4432577', "and the quarterback's photo stays with the NFL list gone");
espnDown = false; NOW += 11 * 60e3;
p = await get('/api/picks');

// ---- the page: the off rows draw their faces ---------------------------------------------------
const app = fs.readFileSync(path.join(BOARD, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
function lift(name) {
  let at = app.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0;
  for (let i = at; i < app.length; i++) {
    const c = app[i];
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') { depth--; if (!isConst && c === '}' && depth === 0) return app.slice(at, i + 1); }
    else if (isConst && c === ';' && depth === 0 && app[i + 1] === '\n') return app.slice(at, i + 1);
  }
  throw new Error(`could not close ${name}`);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let H;
try {
  H = new Function('state', 'esc', ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'faceHtml',
    'shortDay', 'pct0', 'HIST_DAY_KEYS', 'HIST_DAYS_SHOWN', 'movedLineHtml', 'ppEntryRecordHtml', 'pickHistoryHtml'].map((n) => lift(n)).join('\n') + '\nreturn { pickHistoryHtml };')({}, esc);
} catch (err) { console.log(`  FAIL  the history card lifts out of app.js (${err.message})`); process.exit(1); }
const hist = H.pickHistoryHtml(p.record.history, true);
const offRow = (re) => hist.split('<li class="pk-off">').slice(1).map((r) => r.split('</li>')[0]).find((r) => re.test(r)) || '';
ok(offRow(/Juventus/).includes(`/i/teamlogos/${logo('Juventus')}&`), 'the page: Juventus\'s off row draws its mark');
ok(/<span class="pk-ll">Spencer Rattler/.test(offRow(/Rattler/)), "and Rattler's his name alone");
ok(/\/headshots\/nfl\/players\/full\/4432577\.png/.test(hist), "Stroud's row his photo");
const dec6 = hist.split('<details class="pk-day">').find((x) => /Dec 6/.test(x.split('</summary>')[0])) || '';
ok(/<ul class="pk-legs pk-faces">/.test(dec6), "the day keeps a face's slot on every row");

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
