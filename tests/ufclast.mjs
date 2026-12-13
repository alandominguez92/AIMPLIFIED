// UFC fighters' last fights (2026-12-10). The owner: "add the other sports the previous teams they've
// played against and with the results of those stats like we've done for NBA, NFL, NHL"; their pick
// included "UFC fighters". What has to hold:
//   - /api/ufc-board: each bout to come carries both fighters' last five UFC fights from the history
//     (ufcfights, every card since January 2024, already read for the strikes model: no new read),
//     newest first, with the opponent's name and id, W/L/D, how it ended, minutes, rounds, strikes and
//     takedowns; and any fight the two have had
//   - only fights before the card
//   - a UFC leg on Picks carries the same for its two fighters, the picked one first, and the page
//     draws it where a team moneyline has team form
//   - the block reads as a fight record: "W KO/TKO R2 3:14 v <name>", "Dec 3 rds", the meetings named
//
// Real data: ufcprops.mjs's -- ESPN's 2024-2026 UFC calendars and the fight centers of Nov 21 (to
// come), Nov 14 (UFC 334), Nov 8 and Sep 5 -- read by the real worker into real SQLite.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const FIX = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-11-20T20:00:00Z');        // Friday noon Pacific
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };

const SB21 = FIX('ufc-sb-20261121.json'), FC21 = FIX('ufc-fc-600061665.json');
const SB14 = FIX('ufc-sb-20261114.json');
const CAL = { 20240615: FIX('ufc-sb-20240615.json'), 20250615: FIX('ufc-sb-20250615.json'), 20260615: FIX('ufc-sb-20260615.json') };
const FCS = { 600061665: FC21, 600061400: FIX('ufc-fc-600061400.json'), 600061268: FIX('ufc-fc-600061268.json'), 600059993: FIX('ufc-fc-600059993.json') };

const asked = [];
let card = 'nov21';
globalThis.fetch = async (u, init) => {
  const url = String(u);
  const h = (init && init.headers) || {};
  asked.push({ url, ua: Object.keys(h).some((k) => k.toLowerCase() === 'user-agent') });
  const json = (o, extra = {}) => new Response(JSON.stringify(o), { status: 200, headers: { 'content-type': 'application/json', ...extra } });
  if (url.startsWith('https://site.api.espn.com/apis/site/v2/sports/mma/ufc/scoreboard')) {
    const m = /dates=(\d+)/.exec(url);
    if (m && CAL[m[1]]) return json(CAL[m[1]]);
    if (m && m[1] === '20261114') return json(SB14);
    if (m) return json({ events: [] });
    return json(card === 'nov21' ? SB21 : SB14);
  }
  const fc = /^https:\/\/site\.api\.espn\.com\/apis\/common\/v3\/sports\/mma\/ufc\/fightcenter\/(\d+)/.exec(url);
  if (fc) return FCS[fc[1]] ? json(FCS[fc[1]]) : new Response('{}', { status: 404 });
  if (url.includes('api.the-odds-api.com')) return json([], { 'x-requests-last': '0', 'x-requests-remaining': '9999' });
  return new Response('{}', { status: 404 });
};
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')) };
const env = { DB, ODDS_API_KEY: 'k' };
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const call = (u, init) => mod.default.fetch(new Request('https://x' + u, init), env, { waitUntil: () => {} });
const get = async (u) => (await call(u)).json();
const KEY = 'k'.repeat(24);
const post = async (body, key = KEY) => { const r = await call('/api/ufc-lines', { method: 'POST', headers: { 'content-type': 'application/json', 'x-entry-key': key }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() }; };
const fire = async (cron) => { const jobs = []; await mod.default.scheduled({ cron, scheduledTime: NOW }, env, { waitUntil: (p) => jobs.push(p) }); await Promise.allSettled(jobs); };
const MAIN_CRON = '*/5 * * * *', HIST_CRON = '1-59/2 * * * *';
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const fcReads = () => asked.filter((a) => a.url.includes('/fightcenter/')).map((a) => a.url.split('/').pop());
const meta = () => JSON.parse((sq.prepare("SELECT data FROM feed_cache WHERE key = 'ufc_hist_meta'").get() || {}).data || 'null');
const HOOKER = '3109135', ORTEGA = '3045737';

console.log('-- the history, then the board --');
for (let i = 0; i < 20 && !fcReads().includes('600059993'); i++) await fire(HIST_CRON);
const rows = sq.prepare('SELECT * FROM ufcfights').all();
ok(rows.length === 82, `the history: ${rows.length / 2} fights`);
const b = await get('/api/ufc-board');
const nameOf = (bout, fid) => (rows.find((r) => r.bout_id === bout && r.fighter_id === fid) || {}).name;
// What his last fights should be, from the table, not ufcLastFights.
const ptDay = (iso) => new RealDate(Date.parse(iso)).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
const want = (fid, before) => rows.filter((r) => r.fighter_id === fid && r.commence < before).sort((x, y) => (x.commence < y.commence ? 1 : -1)).slice(0, 5)
  .map((r) => [ptDay(r.commence), nameOf(r.bout_id, r.opp_id), r.opp_id, r.method === 'draw' ? 'D' : r.won ? 'W' : 'L', r.method, r.minutes, r.rounds, r.sig, r.td]);
const first = b.bouts.map((x) => x.commence).sort()[0];
let checked = 0, withFights = 0;
for (const bt of b.bouts) {
  for (const f of bt.fighters) {
    checked++;
    const w = want(f.id, first);
    if (w.length) withFights++;
    if (!bt.last || JSON.stringify(bt.last[f.id]) !== JSON.stringify(w)) { ok(false, `${f.name}: ${JSON.stringify(bt.last && bt.last[f.id])} v ${JSON.stringify(w)}`); }
  }
}
ok(checked === 24 && withFights > 0, `all 24 fighters' last fights as the history has them (${withFights} with a fight in it)`);
const hb = b.bouts.find((x) => x.fighters.some((f) => f.id === HOOKER));
const hl = hb && hb.last && hb.last[HOOKER];
console.log('  Hooker: ' + JSON.stringify(hl));
ok(hl && hl.length === 1 && hl[0][1] && /^[WLD]$/.test(hl[0][3]) && typeof hl[0][7] === 'number', "Hooker's one fight: who against, the result, his strikes");
ok(hb.last[ORTEGA] && hb.last[ORTEGA].length === 0 && Array.isArray(hb.last.met) && hb.last.met.length === 0, 'Ortega has none in it, and they have not met');

console.log('-- a meeting, and only fights before --');
// Two fighters who met on UFC 334, as if matched again.
const m = rows.find((r) => r.event_id === '600061400' && r.won === 1);
const lost = rows.find((r) => r.bout_id === m.bout_id && r.fighter_id !== m.fighter_id);
const bt0 = b.bouts[0];
const fake = { ...SB21 };
const fc = JSON.parse(JSON.stringify(FC21));
// Put the two into the card's first bout by id and name, in the fight center as ESPN lists them.
const swap = JSON.stringify(fc).split(bt0.fighters[0].id).join(m.fighter_id).split(bt0.fighters[1].id).join(lost.fighter_id);
FCS[600061665] = JSON.parse(swap);
sq.exec("DELETE FROM feed_cache WHERE key LIKE 'ufc_card%'");
const b2 = await get('/api/ufc-board');
const again = b2.bouts.find((x) => x.fighters.some((f) => f.id === m.fighter_id) && x.fighters.some((f) => f.id === lost.fighter_id));
console.log('  met: ' + JSON.stringify(again && again.last && again.last.met));
ok(again && again.last.met.length === 1 && again.last.met[0][0] === ptDay(m.commence) && again.last.met[0][1] === m.fighter_id && again.last.met[0][2] === m.method,
  `the rematch names their fight: ${ptDay(m.commence)}, won by ${m.name} (${m.method})`);
ok(again.last[m.fighter_id][0][2] === lost.fighter_id && again.last[m.fighter_id][0][3] === 'W' && again.last[lost.fighter_id][0][3] === 'L', 'and each one\'s last fight is the other');
FCS[600061665] = FC21;

console.log('-- the page --');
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
let P;
try {
  P = new Function(['esc', 'TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'UFC_HOW', 'UFC_HOW_SHORT', 'ufcWhen', 'ufcDay', 'ufcLastHtml'].map(lift).join('\n')
    + '\nreturn { ufcWhen, ufcLastHtml };')();
} catch (e) { console.log(`  FAIL  the block lifts out of app.js (${e.message})`); process.exit(1); }
ok(P.ufcWhen('ko', 8.2333, 3) === 'R2 3:14' && P.ufcWhen('sub', 4.5, 3) === 'R1 4:30' && P.ufcWhen('dec', 15, 3) === '3 rds' && P.ufcWhen('ko', 25, 5) === 'R5 5:00', 'when it ended: R2 3:14, R1 4:30, 3 rds, R5 5:00');
// The card kept its own names when the ids were swapped in: the history's names, as a real rematch has.
const W = { ...again.fighters.find((f) => f.id === m.fighter_id), name: m.name }, L = { ...again.fighters.find((f) => f.id === lost.fighter_id), name: lost.name };
const html = P.ufcLastHtml({ ...W, fights: again.last[W.id] }, { ...L, fights: again.last[L.id] }, again.last.met, false);
const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
console.log('  ' + text.slice(0, 300));
const how = { ko: 'KO/TKO', sub: 'Sub', dec: 'Dec' }[m.method];
ok(new RegExp(`Last fights .*${W.name}.* 1-0 in his last 1 .*W ${how} .* v ${L.name}`).test(text), `the winner: "1-0 in his last 1", "W ${how} ... v ${L.name}"`);
ok(new RegExp(`${L.name}.* 0-1 in his last 1 .*L ${how}`).test(text), 'the loser: "0-1", "L"');
ok(/They met before: Nov 14, 2026: Ciryl Gane won by decision, 5 rds\./.test(text), 'and the meeting, said');
const short = P.ufcLastHtml({ ...W, fights: again.last[W.id] }, { ...L, fights: again.last[L.id] }, again.last.met, true);
ok(/ufl short/.test(short) && !/They met/.test(short) && (short.match(/tf-r tf-[wl]/g) || []).length === 2, 'folded: the results alone');
ok(/no UFC fight since January 2024/.test(P.ufcLastHtml({ id: '1', name: 'A', fights: [] }, { ...W, fights: again.last[W.id] }, [], false)), 'a fighter with none says so, beside one with fights');

console.log('-- the wiring --');
const w = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
ok(/ufcLast: hist \? \{ me: \{ id: f\.id, name: f\.name/.test(w) && /\.\.\.\(l\.ufcLast \? \{ ufcLast: l\.ufcLast \} : \{\}\),/.test(w), 'a UFC leg carries its fighters\' last fights, the picked one first, and Picks sends it');
ok(/const formBlock = ul \? ufcLastHtml\(ul\.me, ul\.opp, ul\.met, fold\)/.test(app), "the Picks card draws it in team form's place");
ok(/<details class="ufl-fold"><summary>Last fights/.test(app), 'the UFC tab: folded under each bout to come');
ok(P.ufcLastHtml({ id: '1', name: 'A', fights: [] }, { id: '2', name: 'B', fights: [] }, [], false) === '' && /lastIn \? `<details class="ufl-fold"><summary>Last fights/.test(app), 'neither with a fight and no meeting: no block, no fold');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
