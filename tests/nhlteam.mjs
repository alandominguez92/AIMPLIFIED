// NHL skaters read whole, so a leg takes this season's club and games (2026-12-01).
//
// On Nov 30 /api/nhl-pp listed Darren Raddysh (NHL id 8478178) as TBL in Flyers @ Maple Leafs.
// All 29 of his games this season are Toronto's: the NHL's stats API says TOR, and so does his
// landing page. Neither a name (Taylor Raddysh keys apart) nor a stale copy: the stats API now
// sends 100 rows a request whatever `limit` asks. The worker asked `start=0&limit=-1`, kept the
// first 100 of this season's 796 skaters, and Raddysh was not among them, so his leg went by last
// season's row alone: Tampa Bay, last season's rate and minutes, no games this season. Of the 12
// legs listed from Vegas at Los Angeles that night, 9 had no games this season.
//
// What has to hold:
//   - a season is read whole, a page at a time (sort=playerId, limit=100), and a leg takes this
//     season's club, games and minutes from it; the old request is not made
//   - a copy kept as a bare list, from before the pages, is read again (last season's too), and
//     the copy kept after says how many skaters it holds
//   - a page refused (429, the API's answer to a burst) keeps nothing: the copy kept stands, and
//     the read stops at that page
//   - a leg logged from the 100-row copy (last season's club, no games this season) takes this
//     season's club, games, rate and minutes at its next read (the user's yes, Dec 1), its first
//     line and chance kept as read; a leg read with this season's row is left as it was. So ESPN's
//     injury list is read on the side he plays for
//
// Real data: tests/fixtures/nhl-skaters-pages-20261201.json, the stats API's answers on Dec 1:
// the old request's 100 for each season, and every page as the worker now asks for them. And
// tests/fixtures/odds-nhl-pp-50ca2b6f-20261130.json: Vegas at Los Angeles as the odds feed sent
// it (production's /api/nhl-pp?raw=1), the legs /api/nhl-pp listed from it, and the Flyers at
// Leafs start from the NHL's score feed. That game's odds payload was not kept, so its event is
// the recorded one's v4 shape carrying Raddysh's 0.5 points line. ESPN's NHL injury list of Nov 29
// (tests/fixtures/espn-injuries-nhl-20261129.json) as it came, the Kings on it and Vegas not, with
// one entry added in the shape of the Kings' own. Real SQLite, the real worker, its own cron. Run
// against the worker before these fixes, it fails.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };

const PAGES = read('nhl-skaters-pages-20261201.json').responses;
const VL = read('odds-nhl-pp-50ca2b6f-20261130.json');
const STATS = 'https://api.nhle.com/stats/rest/en/skater/summary';
const page = (season, start) => `${STATS}?isAggregate=false&isGame=false&sort=playerId&start=${start}&limit=100&cayenneExp=gameTypeId=2%20and%20seasonId=${season}`;
const oldAsk = (season) => `${STATS}?isAggregate=false&isGame=false&start=0&limit=-1&cayenneExp=gameTypeId=2%20and%20seasonId=${season}`;
const seasonRows = (season) => Object.entries(PAGES).filter(([u]) => u.includes('sort=playerId') && u.includes(`seasonId=${season}`)).flatMap(([, v]) => v.data);
const CUR = seasonRows('20262027'), PRI = seasonRows('20252026');
const curById = new Map(CUR.map((x) => [String(x.playerId), x])), priById = new Map(PRI.map((x) => [String(x.playerId), x]));
const club = (x) => String(x.teamAbbrevs || '').split(',').pop();
if (CUR.length !== 796 || PRI.length !== 940) throw new Error(`fixture: ${CUR.length} and ${PRI.length} skaters`);

const RealDate = Date;
let NOW = RealDate.parse('2026-11-30T23:30:00Z');             // an hour before the Flyers at the Maple Leafs
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};

// Flyers at Maple Leafs, Nov 30 (NHL game 2026020433): the recorded payload's shape, Raddysh's line.
const o = (name, desc, point, price) => ({ name, description: desc, price, point });
const PHI_TOR = { id: 'e-phi-tor-20261130', sport_key: 'icehockey_nhl', sport_title: 'NHL', commence_time: VL.phiTor.startTimeUTC,
  home_team: 'Toronto Maple Leafs', away_team: 'Philadelphia Flyers',
  bookmakers: [{ key: 'prizepicks', title: 'PrizePicks', markets: [
    { key: 'player_points', last_update: '2026-11-30T22:40:00Z', outcomes: [o('Over', 'Darren Raddysh', 0.5, -137), o('Under', 'Darren Raddysh', 0.5, -137)] },
  ] }] };
if (VL.phiTor.away !== 'PHI' || VL.phiTor.home !== 'TOR') throw new Error('fixture: not the Flyers at the Leafs');

// The stats API answers only the requests recorded, a refused page as it answers a burst.
let REFUSE = null;
const BURST = '{"type":"https://developers.cloudflare.com/support/troubleshooting/http-status-codes/cloudflare-1xxx-errors/error-1015/","title":"Error 1015: You are being rate limited","status":429}';
let LISTED = new Set([PHI_TOR.id]);
let INJ_LIST = null;                                            // ESPN's NHL list, once a scene sets one
const statsAsked = [], oddsAsked = [];
globalThis.fetch = async (u) => {
  const url = String(u);
  const J = (x, h) => new Response(JSON.stringify(x), { status: 200, headers: { 'content-type': 'application/json', ...(h || {}) } });
  if (url === 'https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/injuries') return INJ_LIST ? J(INJ_LIST) : new Response('{}', { status: 404 });
  if (url.startsWith('https://api.nhle.com/')) {
    statsAsked.push(url);
    if (url === REFUSE) return new Response(BURST, { status: 429, headers: { 'content-type': 'application/problem+json' } });
    return PAGES[url] ? J(PAGES[url]) : new Response('{}', { status: 404 });
  }
  if (url.includes('api.the-odds-api.com')) {
    oddsAsked.push(url);
    for (const ev of [PHI_TOR, VL.payload]) {
      if (url.includes(`/events/${ev.id}/odds`)) return J(ev, { 'x-requests-last': '2', 'x-requests-remaining': '90000' });
    }
    // The events list (free): the game the feed lists, until it starts.
    if (/\/sports\/icehockey_nhl\/events\?/.test(url)) {
      return J([PHI_TOR, VL.payload].filter((e) => LISTED.has(e.id) && RealDate.parse(e.commence_time) > NOW).map(({ bookmakers, ...e }) => e), { 'x-requests-last': '0' });
    }
    return J([], { 'x-requests-last': '0' });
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
const env = { ODDS_API_KEY: 'k', DB };
const src = fs.readFileSync(path.join(BOARD, 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
if (!src.includes('const NHL_PP_PAUSED = false;')) throw new Error('the NHL reads are paused in worker.js');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const tick = async () => { const held = []; await mod.default.scheduled({}, env, { waitUntil: (p) => held.push(p) }); await Promise.allSettled(held); };
const hit = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const put = (key, data, at) => sq.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?,?,?,0)').run(key, JSON.stringify(data), at);
const kept = (key) => { const r = sq.prepare('SELECT data, updated_at FROM feed_cache WHERE key = ?').get(key); return r ? { data: JSON.parse(r.data), at: r.updated_at } : null; };
const leg = (game, player, market) => sq.prepare('SELECT * FROM nhlpp WHERE game_id = ? AND player = ? AND market = ?').get(game, player, market);
const askedOf = (season, since) => statsAsked.slice(since).filter((u) => u.includes('/skater/') && u.includes(`seasonId=${season}`));
const startOf = (u) => Number(new URL(u).searchParams.get('start'));

await hit('/api/nhl-pp');                                     // the tables
sq.exec(src.match(/CREATE TABLE IF NOT EXISTS feed_cache \([^)]*\)/)[0]);
// As production kept them on Nov 30: last season whole since October, this season the old
// request's 100, an hour old. Both as the worker before this fix stored them, bare lists.
const asKept = (x) => ({ id: String(x.playerId), name: x.skaterFullName, team: club(x) || null, pos: x.positionCode, gp: x.gamesPlayed,
  g: x.goals, a: x.assists, p: x.points, toi: x.timeOnIcePerGame != null ? x.timeOnIcePerGame / 60 : null });
const OLD_CUR = PAGES[oldAsk('20262027')];
ok(OLD_CUR.total === 796 && OLD_CUR.data.length === 100 && !OLD_CUR.data.some((x) => x.playerId === 8478178) && PRI.some((x) => x.playerId === 8478178),
  `the old request's answer: ${OLD_CUR.data.length} of ${OLD_CUR.total} skaters, Raddysh not among them (last season's list has him)`);
put('nhl_sk:20252026', PRI.map(asKept), NOW - 40 * 864e5);
put('nhl_sk:20262027', OLD_CUR.data.map(asKept), NOW - 3600e3);
const keptCurAt = NOW - 3600e3;

console.log('-- Nov 30, a page of this season refused --');
REFUSE = page('20262027', 300);
let since = statsAsked.length;
await tick();
let asked = askedOf('20262027', since);
ok(asked.some((u) => u === REFUSE) && !asked.some((u) => startOf(u) > 300) && !statsAsked.slice(since).some((u) => u.includes('limit=-1')),
  `this season read a page at a time and stopped at the refused one (${asked.map(startOf).join(', ') || 'nothing asked'})`);
let c = kept('nhl_sk:20262027');
ok(c && Array.isArray(c.data) && c.data.length === 100 && c.at === keptCurAt, 'nothing kept from the refused read: the copy kept stands as it was');
const p = kept('nhl_sk:20252026');
ok(p && p.data && p.data.n === 940 && Array.isArray(p.data.rows) && p.data.rows.length === 940,
  `last season's bare copy read again, whole, and kept with its count (${p && p.data && p.data.n})`);
let r = leg(PHI_TOR.id, 'Darren Raddysh', 'pts');
ok(r && r.team === 'TBL' && r.gp_cur === 0, `so the leg went by the copy kept, as production had it: ${r ? `${r.team}, ${r.gp_cur} games` : 'not logged'}`);

console.log('\n-- the same read, nothing refused --');
REFUSE = null;
sq.prepare("DELETE FROM nhlpp WHERE game_id = ?").run(PHI_TOR.id);
sq.prepare("DELETE FROM feed_cache WHERE key = 'nhl_pp_games'").run();
since = statsAsked.length;
await tick();
asked = askedOf('20262027', since);
const want = [0, 100, 200, 300, 400, 500, 600, 700];
ok(want.every((s) => asked.includes(page('20262027', s))) && asked.every((u) => PAGES[u]) && !statsAsked.slice(since).some((u) => u.includes('limit=-1')),
  `every page of this season asked (${[...new Set(asked.map(startOf))].join(', ')}), never the old request`);
c = kept('nhl_sk:20262027');
ok(c && c.data && c.data.n === 796 && c.data.rows.length === 796 && c.at === NOW, `and kept whole: ${c && c.data && c.data.n} skaters`);
r = leg(PHI_TOR.id, 'Darren Raddysh', 'pts');
const rc = curById.get('8478178'), rp = priById.get('8478178');
const rate = (rc.points + 5 * rp.points / rp.gamesPlayed) / (rc.gamesPlayed + 5);
const toi = (rc.timeOnIcePerGame / 60 * rc.gamesPlayed + 5 * rp.timeOnIcePerGame / 60) / (rc.gamesPlayed + 5);
console.log(`  Raddysh: ${r ? `${r.team}, ${r.gp_cur} games this season, ${r.prior_gp} last, rate ${r.proj}, ${r.toi_proj} min, under ${r.model_under}%` : 'not logged'}`);
ok(r && r.team === 'TOR' && r.player_id === '8478178', 'Raddysh is a Maple Leaf, by the NHL id the box score grades him by');
ok(r && r.gp_cur === rc.gamesPlayed && r.gp_cur === 29 && r.prior_gp === rp.gamesPlayed,
  `with his ${rc.gamesPlayed} games this season blended with last season's ${rp.gamesPlayed}`);
ok(r && Math.abs(r.proj - rate) < 0.006 && Math.abs(r.toi_proj - toi) < 0.06 && Math.abs(r.model_under - Math.exp(-rate) * 100) < 0.06,
  `rate ${rate.toFixed(3)} a game and ${toi.toFixed(1)} minutes from both seasons, not last season's ${(rp.points / rp.gamesPlayed).toFixed(3)} and ${(rp.timeOnIcePerGame / 60).toFixed(1)}`);
const board = await hit('/api/nhl-pp');
const shown = (board.legs || []).find((l) => l.player === 'Darren Raddysh');
ok(shown && shown.team === 'TOR' && shown.gp_cur === 29 && shown.game === 'Philadelphia Flyers @ Toronto Maple Leafs', `/api/nhl-pp lists him so: ${shown ? `${shown.team} in ${shown.game}` : 'missing'}`);

console.log('\n-- Dec 1, Vegas at Los Angeles: a page refused, the whole copy stands in --');
NOW = RealDate.parse('2026-12-02T02:10:00Z');                   // an hour before its 7:10 PM puck drop
LISTED = new Set([VL.payload.id]);
const atB = kept('nhl_sk:20262027').at;
REFUSE = page('20262027', 500);
since = statsAsked.length;
await tick();
asked = askedOf('20262027', since);
ok(asked.includes(REFUSE) && !asked.some((u) => startOf(u) > 500), `the day-old copy read again, stopped at the refused page (${asked.map(startOf).join(', ')})`);
c = kept('nhl_sk:20262027');
ok(c && c.at === atB && c.data.n === 796, 'and the whole copy kept stands, untouched');
const legs = sq.prepare('SELECT * FROM nhlpp WHERE game_id = ? ORDER BY model_under DESC').all(VL.payload.id);
const wrong = legs.filter((l) => { const x = curById.get(String(l.player_id)); return !x || l.team !== club(x) || l.gp_cur !== x.gamesPlayed; });
ok(legs.length > 0 && !wrong.length,
  `${legs.length} legs, each with this season's club and games (${wrong.map((l) => `${l.player} ${l.team}`).join(', ') || 'none off'})`);
// Minutes as the leg's blend has them: this season's with NHL_PRIOR_K games of last season's.
const blendToi = (id) => { const x = curById.get(id), y = priById.get(id), n = x ? x.gamesPlayed : 0;
  const prior = y && y.gamesPlayed >= 10 ? y.timeOnIcePerGame / 60 : null, sum = x ? x.timeOnIcePerGame / 60 * n : 0;
  return prior != null ? (sum + 5 * prior) / (n + 5) : n >= 3 ? sum / n : null; };
for (const pr of VL.production) {
  const l = legs.find((x) => x.player === pr.player && x.market === pr.market);
  console.log(`  ${pr.player.padEnd(18)} ${pr.market}  production ${pr.team} ${String(pr.gp_cur).padStart(2)} games, under ${pr.model_under}%  ->  `
    + (l ? `${l.team} ${String(l.gp_cur).padStart(2)} games, under ${l.model_under}%` : `not logged (${(blendToi(pr.player_id) || 0).toFixed(1)} min with this season in)`));
}
const z = legs.find((l) => l.player === 'Mats Zuccarello'), zp = VL.production.find((l) => l.player === 'Mats Zuccarello');
ok(zp && zp.team === 'MIN' && zp.gp_cur === 0 && z && z.team === club(curById.get(z.player_id)) && z.team !== 'MIN' && z.gp_cur > 0,
  `Zuccarello: production said ${zp && zp.team} with no games this season; this season's list says ${z ? `${z.team}, ${z.gp_cur} games` : '?'}`);
const none = VL.production.filter((pr) => !pr.gp_cur);
const placed = none.filter((pr) => { const l = legs.find((x) => x.player === pr.player && x.market === pr.market); return l ? l.gp_cur > 0 : blendToi(pr.player_id) < 15; });
ok(none.length === 9 && placed.length === none.length,
  `the ${none.length} legs production gave no games this season: each has its games now, or is off for under 15 minutes with them (${placed.length})`);
const added = legs.filter((l) => !VL.production.some((pr) => pr.player === l.player && pr.market === l.market));
console.log(`  logged now and not then: ${added.map((l) => `${l.player} ${l.market} (${l.team}, ${l.gp_cur} games, ${l.toi_proj} min)`).join('; ') || 'none'}`);

console.log('\n-- Dec 1, Vegas at Los Angeles as production logged it, then the noon re-read --');
// The legs as the 100-row copy gave them at production's read (10:15 PM Pacific on Nov 30), the
// day's pages refused as a burst would be; then the re-read inside eight hours of the puck drop,
// every page answered. The legs above, read whole, are what each should come to.
const whole = new Map(legs.map((l) => [`${l.player}|${l.market}`, l]));
sq.prepare('DELETE FROM nhlpp WHERE game_id = ?').run(VL.payload.id);
sq.prepare("DELETE FROM feed_cache WHERE key = 'nhl_pp_games'").run();
NOW = RealDate.parse(VL.at);
put('nhl_sk:20262027', OLD_CUR.data.map(asKept), NOW - 3600e3);
REFUSE = page('20262027', 0);
// Zuccarello added to the Kings' list as out: a skater of a club the list names, logged under
// another club's code, at a game whose other side the list doesn't name.
const INJ = read('espn-injuries-nhl-20261129.json');
const kings = INJ.injuries.find((t) => t.displayName === 'Los Angeles Kings');
const k0 = kings.injuries[0];
kings.injuries.push({ ...k0, id: '999901', shortComment: 'out', status: 'Out', date: '2026-12-01T05:00Z',
  athlete: { ...k0.athlete, firstName: 'Mats', lastName: 'Zuccarello', displayName: 'Mats Zuccarello', shortName: 'M. Zuccarello' },
  details: { ...k0.details, fantasyStatus: { description: 'OUT', abbreviation: 'OUT' } } });
ok(kings.injuries.length === 3 && !INJ.injuries.some((t) => /Golden Knights/.test(t.displayName)), "ESPN's list names the Kings (Zuccarello added) and not Vegas");
INJ_LIST = INJ;
await tick();
const asLogged = sq.prepare('SELECT * FROM nhlpp WHERE game_id = ?').all(VL.payload.id);
const keyOf = (l) => `${l.player}|${l.market}`;
const was = new Map(asLogged.map((l) => [keyOf(l), l]));
const asProd = VL.production.filter((pr) => { const l = was.get(keyOf(pr));
  return l && l.team === pr.team && l.gp_cur === pr.gp_cur && l.model_under === pr.model_under && l.proj === pr.proj && l.toi_proj === pr.toi_proj; });
ok(asLogged.length === 12 && asProd.length === 12, `logged as production had them, club, games, rate, minutes and chance: ${asProd.length} of ${VL.production.length}`);
let card = await hit('/api/nhl-pp');
let zc = (card.legs || []).find((l) => l.player === 'Mats Zuccarello');
ok(zc && zc.team === 'MIN' && !zc.inj, `the card: Zuccarello ${zc && zc.team}, and the Kings' list not read for him (${zc && zc.inj ? zc.inj.status : 'nothing said'})`);

NOW = RealDate.parse('2026-12-01T20:00:00Z');                   // noon Pacific, 7 h 10 before the puck drop
REFUSE = null;
await tick();
c = kept('nhl_sk:20262027');
const after = sq.prepare('SELECT * FROM nhlpp WHERE game_id = ?').all(VL.payload.id);
ok(c && c.data && c.data.n === 796 && after.length === 12 && after.every((l) => l.close_at && Date.parse(l.close_at) === NOW),
  `the re-read: this season read whole (${c && c.data && c.data.n}) and all ${after.filter((l) => l.close_at && Date.parse(l.close_at) === NOW).length} legs read again`);
for (const l of after) {
  const b = was.get(keyOf(l));
  console.log(`  ${l.player.padEnd(18)} ${l.market}  ${b.team} ${String(b.gp_cur).padStart(2)} games, rate ${b.proj}, ${b.toi_proj} min  ->  ${l.team} ${String(l.gp_cur).padStart(2)} games, rate ${l.proj}, ${l.toi_proj} min;`
    + ` first ${l.point} at ${l.model_under}%, now ${l.close_point} at ${l.close_under}%`);
}
const stale = after.filter((l) => !was.get(keyOf(l)).gp_cur);
const mended = stale.filter((l) => { const x = curById.get(String(l.player_id)), w = whole.get(keyOf(l));
  return x && w && l.team === club(x) && l.gp_cur === x.gamesPlayed && l.proj === w.proj && l.toi_proj === w.toi_proj; });
ok(stale.length === 9 && mended.length === 9,
  `the ${stale.length} legs logged with no games this season: this season's club, games, rate and minutes now (${mended.length}), as a whole read logs them`);
const kept1st = after.filter((l) => { const b = was.get(keyOf(l)), w = whole.get(keyOf(l));
  return l.point === b.point && l.model_under === b.model_under && l.captured_at === b.captured_at && l.close_point === w.point && l.close_under === w.model_under; });
ok(kept1st.length === 12, `every leg's first line and chance kept as read, the re-read's beside them as a whole read has it (${kept1st.length})`);
const right = after.filter((l) => was.get(keyOf(l)).gp_cur);
ok(right.length === 3 && right.every((l) => { const b = was.get(keyOf(l)); return l.team === b.team && l.gp_cur === b.gp_cur && l.proj === b.proj && l.toi_proj === b.toi_proj; }),
  `the ${right.length} read with this season's row first left as first read`);
card = await hit('/api/nhl-pp');
zc = (card.legs || []).find((l) => l.player === 'Mats Zuccarello');
const off = (card.legs || []).filter((l) => l.game_id === VL.payload.id && (() => { const x = curById.get(String(l.player_id)); return !x || l.team !== club(x) || l.gp_cur !== x.gamesPlayed; })());
ok(zc && zc.team === 'LAK' && zc.gp_cur === 15 && zc.inj && zc.inj.out === true && zc.inj.status === 'Out',
  `the card: Zuccarello LAK with his 15 games, and the Kings' list read for him: ${zc && zc.inj ? zc.inj.status : 'nothing said'}`);
ok(!off.length, `every Vegas at Los Angeles leg on the card with this season's club and games (${off.map((l) => `${l.player} ${l.team}`).join(', ') || 'none off'})`);

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
