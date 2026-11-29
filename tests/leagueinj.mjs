// ESPN's injury report on the NFL's and the NHL's legs (2026-11-29, the owner's "for Soccer,
// Football etc let's also show if any outstanding injuries").
//
// The NBA's legs have carried ESPN's report since Nov 1, from each game's own feed. That feed stops
// at five names a team, newest first: on Nov 29 the Chargers' game listed five Questionables and
// Doubtfuls and not Justin Herbert, ruled out with a concussion. The NFL's and the NHL's come from
// ESPN's list for the whole league (site.api /injuries), one read a league every half hour. What
// has to hold:
//   - the list: each team's players who aren't Active, by ESPN's athlete id, with position, status
//     and what is wrong; the NFL's Active entries (practice-squad moves, a player cleared) dropped
//   - out of the game: Out (an NFL inactive too), injured reserve, a suspension; Questionable,
//     Doubtful and Day-To-Day may play
//   - the read: on the five-minute trigger, every half hour, with no user agent (the host refuses
//     the Worker when it sends one); a refused or empty read keeps the list it has
//   - Picks: a moneyline names each side's outs and those who may sit, the picked side first, an
//     NFL quarterback first of each; a player leg says what the list has for him, by name; one it
//     lists out leaves the list and the PrizePicks entry, and the day's drops say why
//   - the NHL tab's Mores and the NFL's and NHL's props cards flag a player the list names, and only
//     him: by ESPN's id where the box scores keep it (the NFL's), else by name (the NHL's)
//   - the page says it in each league's words: the NHL's day-to-day, the NFL's questionable and
//     doubtful, IR for injured reserve; the NBA's as it was
//
// Real data: ESPN's NFL and NHL lists at 1:32 AM Pacific on Nov 29 (tests/fixtures/espn-injuries-
// {nfl,nhl}-20261129.json), cut to the teams read here and to the fields the worker reads, every
// entry of those teams kept; and Picks as served at 12:43 AM (picks-20261129.json), its game-line
// legs written back as their log rows, as tests/legdk.mjs does. Stand-ins: Justin Herbert's passing-
// TD under and a Chargers moneyline at their game; the NHL log's rows (Pastrnak, Hagens, McAvoy,
// Chytil, Guhle) and the props cards' slates and players.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const fx = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const FX = fx('picks-20261129.json'), NFL = fx('espn-injuries-nfl-20261129.json'), NHL = fx('espn-injuries-nhl-20261129.json');
const NFL_URL = 'https://site.api.espn.com/apis/site/v2/sports/football/nfl/injuries';
const NHL_URL = 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/injuries';
const RealDate = Date;
let NOW = RealDate.parse(FX.asOf);
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
// ESPN's two lists, or what a test sets in their place; every other read refused.
const served = { [NFL_URL]: () => NFL, [NHL_URL]: () => NHL };
const reads = [];
globalThis.fetch = async (u, init) => {
  const url = String((u && u.url) || u);
  const h = (init && init.headers) || {};
  if (served[url]) {
    reads.push({ url, ua: h['user-agent'] || h['User-Agent'] || null });
    const body = served[url]();
    return body === 403 ? new Response('Forbidden', { status: 403 }) : new Response(JSON.stringify(body), { status: 200 });
  }
  return new Response('{}', { status: 404 });
};
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; },
  batch: async (sts) => sts.map((x) => exec(x.sql, x.args, /^\s*SELECT/i.test(x.sql) ? 'all' : 'run')) };
const env = { DB };
const worker = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(worker).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();
const tick = async () => { const held = []; await mod.default.scheduled({ cron: '*/5 * * * *', scheduledTime: NOW }, env, { waitUntil: (p) => held.push(p) }); await Promise.allSettled(held); };
const row = (key) => { const r = sq.prepare('SELECT data FROM feed_cache WHERE key = ?').get(key); return r ? JSON.parse(r.data) : null; };

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const names = (l) => (l || []).map((p) => p.n).join(', ');

// ---- Picks before the first read ---------------------------------------------------------------
await get('/api/picks');                         // the tables
const before = new Map();
for (const s of ['legs', 'ppPool', 'mlPool']) for (const x of FX[s]) before.set(x.legId, x);
const BENGALS = 'nfl:ml:f7d3ae7a8fe2438cef7d7d7bc67e31db:CIN', BRUINS = 'nhl:ml:181ab785c9c2ca31d695c5e51238f74e:home',
  MCCORD = 'nfl:ptd:5ea0e3ea5944b0ad5169f21c0787b331:Kyle McCord', MACJONES = 'nfl:ptd:d68dced0b26726890b9c79bd19a5ffe5:Mac Jones';
const LAC_EV = 'c0ffee00c0ffee00c0ffee00c0ffee00', HERBERT = `nfl:ptd:${LAC_EV}:Justin Herbert`, CHARGERS = `nfl:ml:${LAC_EV}:LAC`;
const ROWS = {
  [BENGALS]: { sport: 'nfl', market: 'h2h', league: 'REG', away: 'NO', home: 'CIN', side: 'home', pick: 'CIN' },
  [BRUINS]: { sport: 'nhl', market: 'h2h', league: 'reg', away: 'Vancouver Canucks', home: 'Boston Bruins', side: 'home', pick: 'Boston Bruins' },
  [MCCORD]: { sport: 'nflptd', away: 'New York Jets', home: 'Miami Dolphins' },
  [MACJONES]: { sport: 'nflptd', away: 'Seattle Seahawks', home: 'San Francisco 49ers' },
};
const ins = sq.prepare(`INSERT INTO gmpicks (sport, date, game_id, market, league, commence, side, point, pick, home, away, win_prob, entry_price, close_price,
  book, fair_src, model_ver, entry_at, close_at, link, book_prices) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
for (const [id, r] of Object.entries(ROWS)) {
  const x = before.get(id);
  const ptd = r.sport === 'nflptd';
  const [, event, player] = ptd ? id.match(/^nfl:ptd:([^:]+):(.+)$/) : [];
  const bp = Object.fromEntries(x.books.map((b) => [b.book, b.link ? [b.price, b.hold, b.link] : [b.price, b.hold]]));
  ins.run(r.sport, '2026-11-29', ptd ? `${event}|${player}` : id.split(':')[2], ptd ? 'pass_tds' : r.market, ptd ? 'REG' : r.league, x.commence, ptd ? 'under' : r.side, ptd ? 1.5 : null,
    ptd ? `${player} under 1.5` : r.pick, r.home, r.away, x.p, x.odds, x.odds, 'draftkings', 'pinnacle', 'gm-v2',
    '2026-11-29T08:01:26.259Z', '2026-11-29T08:01:26.259Z', x.link, JSON.stringify(bp));
}
// The Chargers' game (NE @ LAC, 1:05 PM Pacific): Herbert's under, a stand-in. Its moneyline joins
// once he has left: the list takes one leg a game, and the moneyline would take his place on it.
const LAC_AT = '2026-11-29T21:05:00Z', DK = 'https://sportsbook.draftkings.com/event/stand-in';
ins.run('nflptd', '2026-11-29', `${LAC_EV}|Justin Herbert`, 'pass_tds', 'REG', LAC_AT, 'under', 1.5, 'Justin Herbert under 1.5', 'Los Angeles Chargers', 'New England Patriots',
  66.4, -190, -190, 'draftkings', 'pinnacle', 'gm-v2', '2026-11-29T08:01:26.259Z', '2026-11-29T08:01:26.259Z', DK, JSON.stringify({ draftkings: [-190, 4.6, DK] }));

console.log('-- Picks before ESPN\'s lists are read --');
let P = await get('/api/picks');
if (P.error) console.log(`        error: ${P.error}`);
const legsOf = (p) => { const m = new Map(); for (const s of ['legs', 'ppPool', 'mlPool']) for (const x of p[s] || []) if (!m.has(x.legId)) m.set(x.legId, x); return m; };
let L = legsOf(P);
ok((P.legs || []).some((x) => x.legId === HERBERT) && !('inj' in L.get(HERBERT)) && !('inj' in L.get(BRUINS)) && L.size === 5,
  "Herbert's under on the list with the four legs written back, no report on any yet");

// ---- the read ----------------------------------------------------------------------------------
console.log('\n-- the read --');
await tick();
const nflRow = row('nfl_inj'), nhlRow = row('nhl_inj');
ok(reads.filter((r) => r.url === NFL_URL).length === 1 && reads.filter((r) => r.url === NHL_URL).length === 1, 'the five-minute trigger reads each league\'s list once');
ok(reads.every((r) => r.ua == null), 'with no user agent');
ok(nflRow && nflRow.at === NOW && nflRow.teams.length === 10 && nhlRow && nhlRow.at === NOW && nhlRow.teams.length === 5, 'a row a league: every team the list names, read now');
const team = (r, n) => (r.teams || []).find((t) => t.team === n) || {};
const lac = team(nflRow, 'Los Angeles Chargers'), lacIn = Object.values(lac.inj || {});
const espnLac = NFL.injuries.find((t) => t.displayName === 'Los Angeles Chargers').injuries;
ok(espnLac.length === 25 && lacIn.length === 11 && espnLac.filter((i) => i.status !== 'Active').length === 11,
  "the Chargers: 25 entries, 14 of them Active (dropped), 11 kept; the game's own feed had five");
const herb = lac.inj && lac.inj['4038941'];
ok(lac.ab === 'LAC' && herb && herb.name === 'Justin Herbert' && herb.pos === 'QB' && herb.s === 'Out' && herb.f === 'OUT' && herb.what === 'concussion',
  'Justin Herbert by ESPN\'s id (4038941, from his player card link): QB, Out, "concussion", not "concussion concussion"');
ok(!lacIn.some((i) => i.name === 'Ladd McConkey'), 'Ladd McConkey, Active, not on it');
ok(team(nflRow, 'Los Angeles Rams').ab === 'LAR' && team(nflRow, 'Washington Commanders').ab === 'WSH', "ESPN's codes kept: LAR, WSH (the NFL log's LA and WAS)");
const nflF = new Set(nflRow.teams.flatMap((t) => Object.values(t.inj).map((i) => `${i.s}/${i.f}`)));
ok(nflF.has('Out/INACTIVE') && nflF.has('Injured Reserve/IR-R') && nflF.has('Doubtful/DOUBTFUL'), `the NFL's statuses as ESPN has them: ${[...nflF].sort().join(', ')}`);
const bos = team(nhlRow, 'Boston Bruins'), pas = bos.inj && bos.inj['3114778'];
ok(pas && pas.s === 'Out' && pas.pos === 'RW' && pas.what === 'lower body' && bos.inj['5275337'].s === 'Injured Reserve', 'the NHL: Pastrnak Out (lower body), Hagens on injured reserve');
ok(Object.values(team(nhlRow, 'New Jersey Devils').inj).some((i) => i.name === 'Brenden Dillon' && i.s === 'Suspension'), 'a suspension kept (Brenden Dillon)');

// No read inside half an hour; one after. A refused or empty read keeps the list.
reads.length = 0;
NOW += 20 * 60e3; await tick();
ok(reads.length === 0, 'twenty minutes on: no read');
NOW += 15 * 60e3; served[NFL_URL] = () => 403; served[NHL_URL] = () => ({ timestamp: '2026-11-29T10:07:00Z', status: 'success', injuries: [] });
await tick();
ok(reads.length === 2 && row('nfl_inj').at === nflRow.at && row('nhl_inj').at === nhlRow.at && row('nfl_inj').teams.length === 10 && row('nhl_inj').teams.length === 5,
  'thirty-five minutes on: read again; refused (NFL) and empty (NHL), the lists already read stand');
served[NFL_URL] = () => NFL; served[NHL_URL] = () => NHL;
reads.length = 0; NOW += 5 * 60e3; await tick();
ok(reads.length === 2 && row('nfl_inj').at === NOW, 'and the next good read replaces them');

// ---- Picks -------------------------------------------------------------------------------------
console.log('\n-- Picks --');
P = await get('/api/picks');
L = legsOf(P);
ok(!L.has(HERBERT) && !(P.ppPool || []).some((x) => x.legId === HERBERT), 'Herbert, listed out, off the list and the PrizePicks entry');
ok([BENGALS, BRUINS, MCCORD, MACJONES].every((id) => L.has(id)) && L.size === 4, 'the other four still on it');
ins.run('nfl', '2026-11-29', LAC_EV, 'h2h', 'REG', LAC_AT, 'home', null, 'LAC', 'LAC', 'NE',
  76.5, -360, -360, 'draftkings', 'pinnacle', 'gm-v2', '2026-11-29T08:01:26.259Z', '2026-11-29T08:01:26.259Z', DK, JSON.stringify({ draftkings: [-360, 4.4, DK] }));
P = await get('/api/picks');
L = legsOf(P);
const br = L.get(BRUINS), be = L.get(BENGALS), ch = L.get(CHARGERS), mj = L.get(MACJONES), mc = L.get(MCCORD);
const t0 = (x, k) => x && x.inj && x.inj.teams && x.inj.teams[k];
ok(br && t0(br, 0).team === 'Bruins' && names(t0(br, 0).out) === 'Pastrnak, Hagens' && t0(br, 0).gtd.length === 0,
  `the Bruins' moneyline: the Bruins first, out ${names(t0(br, 0) && t0(br, 0).out)} (out of the game before injured reserve)`);
ok(br && t0(br, 1).team === 'Canucks' && names(t0(br, 1).out) === 'Pettersson, Gallagher, Brisebois, MacEachern, Demko' && names(t0(br, 1).gtd) === 'Chytil',
  `the Canucks: six listed, the game's own feed five (Demko, the sixth, missing); ${names(t0(br, 1) && t0(br, 1).out)} out, Chytil day-to-day`);
ok(br && t0(br, 0).out[0].pos === 'RW' && t0(br, 0).out[0].what === 'lower body' && t0(br, 0).out[1].s === 'Injured Reserve' && br.inj.at === new RealDate(NOW).toISOString(),
  'each with his position, status and what is wrong, and when the list was read');
ok(be && t0(be, 0).team === 'Bengals' && names(t0(be, 0).out) === 'Risner, Davis, Burks' && names(t0(be, 0).gtd) === 'Iosivas, Higgins'
  && t0(be, 1).team === 'Saints' && names(t0(be, 1).out) === 'Johnson' && names(t0(be, 1).gtd) === 'Richards, Fuaga, Fant',
  "the Bengals' (CIN, the NFL log's code): Bengals out Risner, then IR Davis and Burks; Saints out Johnson, questionable Richards, Fuaga, Fant");
ok(ch && names(t0(ch, 0).out) === 'Herbert, Henley, Mitchell, Leonard' && names(t0(ch, 0).gtd) === 'Thompson, Mesidor, Williamson, Tuipulotu, Still, Njoku, Tomlinson'
  && names(t0(ch, 1).out) === 'Maye, Davis III, Brown, Doubs',
  'the Chargers: the quarterback first (Herbert, then the newest), the doubtful before the questionable; the Patriots\' Maye first too');
ok(mj && mj.inj && mj.inj.status === null && !mj.inj.out && mc && mc.inj && mc.inj.status === null,
  "Mac Jones (the 49ers' Purdy is out) and McCord: not listed, so { status: null }");

// The day's drops say why, once his game has started.
NOW = RealDate.parse(LAC_AT) + 10 * 60e3;
P = await get('/api/picks');
const days = (P.record && P.record.history && P.record.history.days) || [];
const drop = days.flatMap((d) => d.dropped || []).find((x) => /Herbert/.test(x.label));
ok(drop && drop.why === 'ESPN listed him out (concussion)', `in the day's drops: "${drop && drop.why}"`);
NOW = RealDate.parse(FX.asOf) + 40 * 60e3;

// ---- the NHL tab's Mores -----------------------------------------------------------------------
console.log('\n-- the NHL tab\'s Mores --');
await get('/api/nhl-pp');                        // the table
const nh = sq.prepare(`INSERT INTO nhlpp (date, game_id, player, market, commence, home, away, team, player_id, point, proj, model_under, captured_at)
  VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`);
const BOS_EV = '181ab785c9c2ca31d695c5e51238f74e', MTL_EV = 'feedface0feedface0feedface0feed0', BOS_AT = '2026-11-29T22:00:00Z';
for (const [pl, mk, team, id] of [['David Pastrnak', 'pts', 'BOS', '8477956'], ['James Hagens', 'pts', 'BOS', '8485000'], ['Charlie McAvoy', 'pts', 'BOS', '8479325'], ['Filip Chytil', 'ast', 'VAN', '8480078']]) {
  nh.run('2026-11-29', BOS_EV, pl, mk, BOS_AT, 'Boston Bruins', 'Vancouver Canucks', team, id, 0.5, 0.9, 40.1, '2026-11-29T08:00:00Z');
}
nh.run('2026-11-29', MTL_EV, 'Kaiden Guhle', 'pts', '2026-11-30T00:00:00Z', 'Montréal Canadiens', 'Ottawa Senators', 'MTL', '8482087', 0.5, 0.4, 66.2, '2026-11-29T08:00:00Z');
// A name on both sides of a game (2026-11-29, found on the live check): Carolina's and the Islanders'
// Sebastian Aho are two players. Stand-ins here, since these lists have neither club: a Bruin named
// as the Canucks' Elias Pettersson (on injured reserve), and at Devils @ Kings a King named as the
// Devils' Brenden Dillon (suspended), the log's NHL codes (NJD, LAK) where ESPN's list has NJ and LA.
const NJ_EV = 'deadbeef0deadbeef0deadbeef0dead0', NJ_AT = '2026-11-30T03:00:00Z';
nh.run('2026-11-29', BOS_EV, 'Elias Pettersson', 'ast', BOS_AT, 'Boston Bruins', 'Vancouver Canucks', 'BOS', '9999001', 0.5, 0.5, 45.0, '2026-11-29T08:00:00Z');
nh.run('2026-11-29', NJ_EV, 'Brenden Dillon', 'pts', NJ_AT, 'Los Angeles Kings', 'New Jersey Devils', 'NJD', '9999003', 0.5, 0.3, 70.0, '2026-11-29T08:00:00Z');
nh.run('2026-11-29', NJ_EV, 'Brenden Dillon', 'ast', NJ_AT, 'Los Angeles Kings', 'New Jersey Devils', 'LAK', '9999002', 0.5, 0.3, 70.0, '2026-11-29T08:00:00Z');
const NP = await get('/api/nhl-pp');
const nl = new Map((NP.legs || []).map((x) => [x.player, x]));
const pst = nl.get('David Pastrnak'), chy = nl.get('Filip Chytil'), gu = nl.get('Kaiden Guhle');
ok(pst && pst.inj && pst.inj.status === 'Out' && pst.inj.out === true && pst.inj.what === 'lower body', 'Pastrnak: Out, lower body, by name (the NHL log keeps the NHL\'s id)');
ok(chy && chy.inj && chy.inj.status === 'Day-To-Day' && chy.inj.out === false, 'Chytil: day-to-day, not out');
ok(gu && gu.inj && gu.inj.status === 'Out', "Guhle: out, his game the odds feed's \"Montréal Canadiens\", ESPN's \"Montreal Canadiens\"");
ok(nl.get('Charlie McAvoy') && !('inj' in nl.get('Charlie McAvoy')) && nl.get('James Hagens').inj.status === 'Injured Reserve',
  'McAvoy, not listed: nothing on his row; Hagens on injured reserve');
const legBy = (pl, team) => (NP.legs || []).find((x) => x.player === pl && x.team === team);
const bep = legBy('Elias Pettersson', 'BOS'), djd = legBy('Brenden Dillon', 'NJD'), dlk = legBy('Brenden Dillon', 'LAK');
ok(bep && !('inj' in bep), "a Bruin named as the Canucks' Elias Pettersson: his own side's list, so nothing on his row");
ok(djd && djd.inj && djd.inj.status === 'Suspension' && djd.inj.out === true && dlk && !('inj' in dlk),
  "Dillon of the Devils (the log's NJD, ESPN's NJ) suspended; a King of that name (LAK, ESPN's LA) not");

// ---- the props cards ---------------------------------------------------------------------------
console.log('\n-- the props cards --');
const save = (key, data) => sq.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?,?,?,0)').run(key, JSON.stringify(data), NOW);
const form = (p) => ({ log: [], proj: {}, st: [5, 5], ...p });
const wlift = (name) => {
  const fn = worker.indexOf(`\nfunction ${name}(`);
  if (fn >= 0) { let d = 0; for (let i = worker.indexOf('{', fn); i < worker.length; i++) { if (worker[i] === '{') d++; else if (worker[i] === '}' && --d === 0) return worker.slice(fn + 1, i + 1); } }
  const at = worker.search(new RegExp(`\\n(const|let) ${name} =`));
  if (at < 0) throw new Error(`worker.js has no ${name}`);
  let d = 0;
  for (let i = at + 1; i < worker.length; i++) { const c = worker[i]; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === ';' && d === 0) return worker.slice(at + 1, i + 1); }
  return null;
};
const nameKey = new Function(['normName', 'NFL_NAME_SUFFIX', 'nflBaseName', 'nbaBaseName'].map(wlift).join('\n') + '\nreturn nbaBaseName;')();
save('pp_props_slate:nhl', { at: NOW, games: [{ id: '2025020414', commence: BOS_AT, home: 'BOS', away: 'VAN', homeNick: 'Bruins', awayNick: 'Canucks' }] });
save('pp_props_form:nhl', { v: 3, builtAt: NOW, done: 1, players: [
  form({ id: '8477956', k: nameKey('David Pastrnak'), name: 'David Pastrnak', team: 'BOS', min: 19.4 }),
  form({ id: '8479325', k: nameKey('Charlie McAvoy'), name: 'Charlie McAvoy', team: 'BOS', min: 23.1 }),
  form({ id: '8480078', k: nameKey('Filip Chytil'), name: 'Filip Chytil', team: 'VAN', min: 15.6 }),
  // As the live card had them on Nov 29: the box score's names, the season's lists lacking theirs.
  form({ id: '8478465', k: 'g brisebois', name: 'G. Brisebois', team: 'VAN', min: 16, st: [0, 5] }),
  form({ id: '8483017', k: 'f brunet', name: 'F. Brunet', team: 'BOS', min: 15, st: [0, 5] }),
  // A stand-in Bruin named as the Canucks' Elias Pettersson, on injured reserve.
  form({ id: '9999001', k: nameKey('Elias Pettersson'), name: 'Elias Pettersson', team: 'BOS', min: 18 }),
] });
const HP = await get('/api/nhl-props');
if (HP.error) console.log(`        error: ${HP.error}`);
const hp = new Map((HP.players || []).map((x) => [x.name, x]));
ok(hp.get('David Pastrnak') && hp.get('David Pastrnak').inj && hp.get('David Pastrnak').inj.out === true && hp.get('David Pastrnak').inj.status === 'Out',
  "the NHL card: Pastrnak, with the log's points line up, kept and flagged out (the page blanks his numbers)");
ok(hp.get('Filip Chytil') && hp.get('Filip Chytil').inj && hp.get('Filip Chytil').inj.status === 'Day-To-Day' && hp.get('Charlie McAvoy') && !('inj' in hp.get('Charlie McAvoy')),
  'Chytil flagged day-to-day by name (the box scores keep the NHL\'s ids); McAvoy, not listed, plain');
ok(hp.get('James Hagens') && hp.get('James Hagens').inj && hp.get('James Hagens').inj.status === 'Injured Reserve',
  "Hagens, in the log and not the box scores: flagged too, by name");
ok(!hp.has('G. Brisebois') && hp.get('F. Brunet') && !('inj' in hp.get('F. Brunet')),
  'the box score\'s "G. Brisebois", Guillaume Brisebois on injured reserve with no number up: off the card, as an out player is; "F. Brunet", not listed, plain');
ok(hp.get('Elias Pettersson') && !('inj' in hp.get('Elias Pettersson')) && hp.get('Elias Pettersson').team === 'BOS',
  "the Bruin named as the Canucks' Pettersson: read against the Bruins' list, so kept and plain");
save('pp_props_slate:nfl', { at: NOW, games: [{ id: '401873093', commence: LAC_AT, home: 'LAC', away: 'NE', homeNick: 'Chargers', awayNick: 'Patriots' }] });
save('pp_props_form:nfl', { v: 3, builtAt: NOW, done: 1, players: [
  form({ id: '4038941', k: nameKey('Justin Herbert'), name: 'Justin Herbert', team: 'LAC', min: 3.2, qb1: true }),
  form({ id: '3123076', k: nameKey('David Njoku'), name: 'David Njoku', team: 'LAC', min: 1.1 }),
  form({ id: '4612826', k: nameKey('Ladd McConkey'), name: 'Ladd McConkey', team: 'LAC', min: 1.4 }),
] });
const FP = await get('/api/nfl-props');
if (FP.error) console.log(`        error: ${FP.error}`);
const fp = new Map((FP.players || []).map((x) => [x.name, x]));
ok(fp.get('David Njoku') && fp.get('David Njoku').inj && fp.get('David Njoku').inj.status === 'Questionable' && fp.get('David Njoku').inj.what === 'shoulder' && !fp.get('David Njoku').inj.out,
  "the NFL card: Njoku questionable (shoulder), by ESPN's id, kept");
ok(!fp.has('Justin Herbert') && fp.get('Ladd McConkey') && !('inj' in fp.get('Ladd McConkey')),
  'Herbert, out with no number up, left off it, as the NBA card does; McConkey, Active, plain');

// ---- the page ----------------------------------------------------------------------------------
console.log('\n-- the page --');
const src = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
function closeFrom(text, at, isConst) {
  let depth = 0, seen = false;
  for (let i = at; i < text.length; i++) {
    const c = text[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; }
    else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return text.slice(at, i + 1);
      if (isConst && (text[i + 1] === ';' || text[i + 1] === '\n')) return text.slice(at, i + 2);
    }
  }
  return null;
}
function lift(name) {
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  return closeFrom(src, at, isConst);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let F = null;
try { F = new Function('esc', ['INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'nbaCardInjTag'].map(lift).join('\n') + '\nreturn { injuryTag, nbaCardInjTag };')(esc); }
catch (e) { ok(false, `the injury tag lifts out of app.js (${e.message})`); }
if (F) {
  const tb = F.injuryTag(br), tc = F.injuryTag(ch), tbe = F.injuryTag(be);
  ok(tb && tb.warn && JSON.stringify(tb.parts) === JSON.stringify(['Bruins out: Pastrnak (RW), Hagens (C, IR)',
    'Canucks out: Pettersson (C, IR), Gallagher (RW, IR), Brisebois (D, IR) +2', 'Canucks day-to-day: Chytil (C)']),
    `the Bruins: ${tb && JSON.stringify(tb.parts)}`);
  ok(tb && /Bruins out: Pastrnak \(RW; lower body\), Hagens \(C, IR; back\)\./.test(tb.title) && /Demko \(G, IR; /.test(tb.title) && /ESPN's injury report, read \d+ min ago$/.test(tb.title),
    "its title names everyone, with what is wrong, and when the list was read");
  ok(tc && JSON.stringify(tc.parts) === JSON.stringify(['Chargers out: Herbert (QB), Henley (LB), Mitchell (RB) +1',
    'Chargers questionable: Thompson (WR, doubtful), Mesidor (LB, doubtful), Williamson (S) +4',
    'Patriots out: Maye (QB), Davis III (CB), Brown (WR, IR) +1', 'Patriots questionable: Vera-Tucker (G), Rouse (OL), Barmore (DT) +1']),
    `the Chargers: ${tc && JSON.stringify(tc.parts)}`);
  ok(tbe && tbe.parts[0] === 'Bengals out: Risner (G), Davis (CB, IR), Burks (LB, IR)' && tbe.parts[1] === 'Bengals questionable: Iosivas (WR), Higgins (WR)', `the Bengals: ${tbe && tbe.parts.slice(0, 2).join(' · ')}`);
  const tm = F.injuryTag(mj);
  ok(tm && !tm.warn && tm.text === 'no injury listed', "Mac Jones's under: \"no injury listed\"");
  ok(F.injuryTag({ spec: { sport: 'nfl', market: 'pass_tds' } }).text === 'check injuries' && F.injuryTag({ spec: { sport: 'nhl', market: 'ml' } }).title === 'Who is out on either side',
    'before the first read: "check injuries", as the NBA\'s');
  ok(F.injuryTag({ spec: { sport: 'nhl', market: 'pts' }, inj: null, injUnread: true }) === null, "a tab's row with nothing on it says nothing");
  const row2 = (x, sport) => F.nbaCardInjTag(x, sport).replace(/<[^>]+>/g, '').trim();
  ok(row2(chy, 'nhl') === 'Day-to-day: undisclosed' && row2(pst, 'nhl') === 'Out: lower body' && row2(nl.get('James Hagens'), 'nhl') === 'IR: back',
    `the NHL card: "${row2(chy, 'nhl')}", "${row2(pst, 'nhl')}", "${row2(nl.get('James Hagens'), 'nhl')}"`);
  ok(row2(fp.get('David Njoku'), 'nfl') === 'Questionable: shoulder' && row2(nl.get('Charlie McAvoy'), 'nhl') === '', `the NFL card: "${row2(fp.get('David Njoku'), 'nfl')}"; a plain row, nothing`);
  const at = new RealDate(NOW - 5 * 60e3).toISOString();
  ok(F.injuryTag({ spec: { sport: 'nba', playerId: '1' }, inj: { status: 'Day-To-Day', what: 'hamstring', at } }).text === 'GTD: hamstring'
    && F.injuryTag({ spec: { sport: 'nba', playerId: '1' }, inj: { status: 'OUT', what: 'ankle', at } }).text === 'Out: ankle'
    && row2({ inj: { status: 'GTD', what: 'knee', at } }) === 'GTD: knee',
    "the NBA's as it was: GTD, Out");
  const nbaMl = F.injuryTag({ spec: { sport: 'nba', market: 'ml' }, inj: { at, teams: [{ team: 'Thunder', out: [{ n: 'Williams', what: 'wrist', role: { r: 1, st: ['pts'] } }], gtd: [{ n: 'Holmgren', what: 'hip' }] }] } });
  ok(JSON.stringify(nbaMl.parts) === JSON.stringify(['Thunder out: Williams (1st in points)', 'Thunder GTD: Holmgren']) && /Williams \(wrist; 1st in points\)/.test(nbaMl.title),
    `an NBA moneyline as it was: ${JSON.stringify(nbaMl.parts)}`);
  ok(F.injuryTag({ spec: { sport: 'soccer', market: 'ml' } }) === null && F.injuryTag({ spec: { sport: 'ufc', market: 'ml' } }) === null, 'soccer and UFC: no tag (ESPN keeps no soccer list)');
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
