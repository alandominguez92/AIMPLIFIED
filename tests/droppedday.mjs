// A day whose every leg left the list before its start (2026-12-10). Dec 9's list had the Devils
// and the Kings; both fell under the NHL moneyline's 65% bar before the puck dropped (closing near
// 63%), both won, and with no leg on the list at a start the night showed nowhere: not in the
// history, not on the Last night card, its dropped legs included. The owner: "yes, show the
// dropped legs on those days". What has to hold:
//   - the history has the day, nothing counted (0 decided, no units), its legs off the list under it,
//     each with why it left and how it went
//   - newest first, the day between its neighbours; a day with legs keeps them as before
//   - the Last night card says no leg was on the list at its start, and names the legs that left
//   - the day's card in the history says "none on the list at the start · 2 off before the start"
//
// Real data (tests/fixtures/droppedday-20261209.json): production's game-model rows for the Dec 9
// Devils and Kings and the Dec 8 Hurricanes, as /api/gmpicks-export served them Dec 10, 00:15 PT.
// The daypicks rows are written as the log keeps them. Real SQLite and the real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'droppedday-20261209.json'), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-12-10T08:30:00Z');                 // Dec 10, 12:30 AM Pacific
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
globalThis.fetch = async () => new Response('{}', { status: 404 });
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
const G = (team) => F.gmpicks.find((r) => r.pick === team);
// [label, gmpicks row, its chance when last on the list, on the list at the start?, result, last seen]
const legs = [
  ['Hurricanes ML', G('Carolina Hurricanes'), 79.2, 1, 'hit', '2026-12-08T23:55:00Z'],
  ['Devils ML', G('New Jersey Devils'), 68, 0, null, '2026-12-09T20:00:00Z'],
  ['Kings ML', G('Los Angeles Kings'), 67, 0, null, '2026-12-09T22:00:00Z'],
];
ok(legs.every((l) => l[1]), 'every leg has its real log row');
for (const [label, g, p, on, result, seen] of legs) {
  const day = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new RealDate(g.commence));
  sq.prepare(`INSERT INTO daypicks (date, leg_id, kind, src_date, game_id, market, team, label, p, commence, rank, on_list, seen_at, result, first_p, first_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(day, `nhl:ml:${g.game_id}:${g.side}`, 'nhl_ml', g.date, g.game_id, g.market, g.pick, label, p, g.commence,
    on ? 1 : null, on, seen, result, p, seen);
}

// ---- the history --------------------------------------------------------------------------------
const P = await get('/api/picks');
const days = (P.record && P.record.history && P.record.history.days) || [];
console.log('  days: ' + days.map((d) => `${d.date} (${d.legs.length} on, ${(d.dropped || []).length} off)`).join(' · '));
const d9 = days.find((d) => d.date === '2026-12-09');
ok(!!d9, 'Dec 9 is in the history');
ok(!!d9 && d9.legs.length === 0 && d9.decided === 0 && d9.hit === 0 && d9.pending === 0 && !Object.keys(d9.entries || {}).length, 'nothing counted that day: no legs, no units');
const off = (d9 && d9.dropped) || [];
console.log('  off: ' + off.map((x) => `${x.label} ${x.p} ${x.result} (${x.why})`).join(' | '));
ok(off.length === 2 && off.every((x) => x.result === 'hit'), 'its two legs off the list, both landed');
ok(off.some((x) => x.label === 'Kings ML' && /63\.1% by the start, under the 65% bar/.test(x.why)) && off.some((x) => x.label === 'Devils ML' && /63\.3%/.test(x.why)),
  'each says why it left: its chance by the start, under the bar');
ok(days.map((d) => d.date).join() === [...days.map((d) => d.date)].sort().reverse().join() && days.findIndex((d) => d.date === '2026-12-09') < days.findIndex((d) => d.date === '2026-12-08'),
  'newest first, Dec 9 above Dec 8');
const d8 = days.find((d) => d.date === '2026-12-08');
ok(!!d8 && d8.legs.length === 1 && d8.legs[0].result === 'hit' && !d8.dropped, 'Dec 8 keeps its leg, as before');
ok(P.record.legs.n === 1 && P.record.legs.hit === 1, "the list's record counts only the leg on it at its start");

// ---- the page --------------------------------------------------------------------------------
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
function lift(name) {
  let at = app.search(new RegExp(`\\n  (async )?function ${name}\\(`));
  if (at >= 0) { at++; let d = 0; for (let i = app.indexOf(') {', at) + 2; i < app.length; i++) { if (app[i] === '{') d++; else if (app[i] === '}' && --d === 0) return app.slice(at, i + 1); } }
  throw new Error(`app.js has no ${name}`);
}
const constLine = (name) => { const m = app.match(new RegExp(`\\n  (const ${name} = [^]*?;)\\n`)); if (!m) throw new Error(`app.js has no ${name}`); return m[1]; };
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (x) => x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const penv = {
  esc, Date: globalThis.Date, faceHtml: () => '', ppEntryRecordHtml: () => '', movedLineHtml: () => '', pct0: (v) => `${Math.round(v)}%`,
  localStorage: { getItem: () => null, setItem: () => {} },
  AM: (n) => (n == null ? '—' : (n > 0 ? '+' + n : String(n))), bkLabel: (k) => String(k).toUpperCase(),
  ptDayOf: (ms) => (ms ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new RealDate(ms)) : null),
  shortDay: (ymd) => new RealDate(ymd + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
};
const C = new Function(...Object.keys(penv), `let recapSeenAtLoad = null;\n${constLine('RECAP_ENTRY_MAX')}\n${constLine('HIST_DAY_KEYS')}\n${constLine('HIST_DAYS_SHOWN')}\n`
  + `${['shortLeg', 'recapDay', 'pickHistoryHtml'].map(lift).join('\n')}\nreturn { recapDay, pickHistoryHtml };`)(...Object.values(penv));
const H = P.record.history;
const card = text(C.recapDay(H, P.edgeRecord, '2026-12-09', false, true));
console.log('  Last night: ' + card);
ok(/No leg was on the list at its start\./.test(card), 'the Last night card says no leg was on the list at its start');
ok(/Off before the start: Devils, would have landed · Kings, would have landed/.test(card), 'and names the two that left, each "would have landed"');
ok(C.recapDay(H, P.edgeRecord, '2026-12-08', false, true).includes('rc-chip'), "Dec 8's card shows its leg as before");
const hist = C.pickHistoryHtml(H, true);
const sum9 = text((/<details class="pk-day"><summary><span class="pk-dd"><b>Dec 9<\/b>[^]*?<\/summary>/.exec(hist) || [''])[0]);
console.log('  history: ' + sum9);
ok(sum9 === 'Dec 9 none on the list at the start · 2 off before the start', 'its day in the history: "none on the list at the start · 2 off before the start"');
ok(/Dec 9[^]*?Off the list before the start[^]*?Devils ML[^]*?would have landed/.test(text(hist)), "and the legs under it, with how they'd have gone");

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
