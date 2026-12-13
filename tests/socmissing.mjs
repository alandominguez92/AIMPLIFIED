// Soccer's regulars missing from a posted eleven (2026-11-29).
//
// The owner asked for injuries on soccer as on the other sports. ESPN's injury list is empty for
// every soccer league, so of the three ways offered they picked the first ("go with option 1 for
// soccer"): once ESPN posts a lineup, about an hour out, name each club's regulars who aren't in it.
// A regular is one the expected-starters card already names (socRegulars): 4 or 5 starts in the
// club's last 5 whole matches. What has to hold:
//   - a soccer favourite on Picks says "lineup not out yet" until then, with nothing read that far out
//   - once the elevens are up, each side's missing regulars, the picked side first, with how many of
//     the last 5 each started; kept by match, so a later read works nothing out again
//   - a note only: the leg stays on Picks and in the moneyline entry, at its chance
//   - the Soccer tab's props card says the same in each posted match's header, away side first
//   - a club with too few matches read says so, rather than "every regular starts"
//   - a league the box scores don't cover has no note, and nothing is read for it
//
// Real data: Fulham 2, Tottenham 1 on Mar 1, 2026 (tests/fixtures/espn-soc-740870.json, both real
// lineups) and the sixteen matches of theirs before it (tests/fixtures/soc-expected-ful-tot.json), as
// tests/socexpected.mjs reads them. Joachim Andersen wasn't in Fulham's squad and Pape Matar Sarr
// started on Tottenham's bench: the two regulars not in the elevens. The game-line row the Picks leg
// comes from is a stand-in: the odds feed's names for the two clubs, at 66%.
//
//   node tests/socmissing.mjs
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
const preSb = { ...realSb, events: realSb.events.map((e) => ({ ...e, status: { ...e.status, type: { ...e.status.type, state: 'pre', completed: false } } })) };
let lineupUp = false;
let sbReads = 0, summaryReads = 0;
const otherReads = [];
globalThis.fetch = async (u) => {
  const url = String(u);
  if (url === SB_URL) { sbReads++; return new Response(JSON.stringify(preSb), { status: 200 }); }
  if (url === SUM_URL) {
    summaryReads++;
    return new Response(JSON.stringify(lineupUp ? REC[SUM_URL] : { ...REC[SUM_URL], rosters: [] }), { status: 200 });
  }
  otherReads.push(url);
  if (REC[url]) return new Response(JSON.stringify(REC[url]), { status: 200 });
  if (url.includes('/scoreboard')) return new Response(JSON.stringify({ events: [] }), { status: 200 });
  return new Response('{}', { status: 404 });
};
const src = fs.readFileSync(BOARD + '/worker.js', 'utf8');
const mod = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));
const ctx = { waitUntil: () => {} };
const hit = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, ctx)).json();
const tick = async (cron) => { const held = []; await mod.default.scheduled({ cron }, env, { waitUntil: (p) => held.push(p) }); await Promise.allSettled(held); };

// The tables, by a first read of each, then the real past matches into them.
await hit('/api/soccer-props');
await hit('/api/picks');
const ptDay = (iso) => new RealDate(Date.parse(iso) - 8 * 3600e3).toISOString().slice(0, 10);
function seed() {
  sq.exec('DELETE FROM soc_box; DELETE FROM soc_box_games;');
  sq.exec("DELETE FROM feed_cache WHERE key LIKE 'soc_exp%' OR key LIKE 'soc_miss:%'");
  const ins = sq.prepare('INSERT OR IGNORE INTO soc_box_games (game_id, league, date, home, away, home_cid, away_cid, done, tries) VALUES (?,?,?,?,?,?,?,1,0)');
  const box = sq.prepare('INSERT OR IGNORE INTO soc_box (game_id, league, date, player_id, player, team, opp, starter, min, gk, shots, sot, fouls, saves) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
  for (const g of PAST) {
    const lg = g.slug === 'eng.1' ? 'epl' : g.slug === 'uefa.champions' ? 'ucl' : 'uel';
    ins.run(g.id, lg, ptDay(g.date), g.home, g.away, g.home_cid, g.away_cid);
    for (const r of g.rows) box.run(g.id, lg, ptDay(g.date), r.player_id, r.player, r.team, r.opp, r.starter, r.min, r.gk, r.shots, r.sot, r.fouls, r.saves);
  }
}
seed();

// The regulars and the elevens, worked out here from the same records, not by the worker's code.
function regulars(team) {
  const mine = PAST.filter((g) => [g.home, g.away].includes(team)).sort((a, b) => (a.date < b.date ? 1 : -1))
    .filter((g) => g.rows.filter((r) => r.team === team && r.starter === 1).length === 11).slice(0, 5);
  const n = new Map();
  for (const g of mine) for (const r of g.rows) if (r.team === team && r.starter === 1) n.set(r.player, (n.get(r.player) || 0) + 1);
  return new Map([...n].filter(([, k]) => k >= 4));
}
const FUL = regulars('FUL'), TOT = regulars('TOT');
const XI = new Set(REC[SUM_URL].rosters.flatMap((t) => t.roster.filter((p) => p.starter).map((p) => p.athlete.displayName)));
const missFUL = [...FUL.keys()].filter((p) => !XI.has(p)), missTOT = [...TOT.keys()].filter((p) => !XI.has(p));
console.log('\n-- the real elevens against the regulars --');
ok(missFUL.join() === 'Joachim Andersen' && missTOT.join() === 'Pape Matar Sarr',
  `not in the elevens: Fulham's ${missFUL.join(', ')} (${FUL.get('Joachim Andersen')} of 5), Tottenham's ${missTOT.join(', ')} (${TOT.get('Pape Matar Sarr')} of 5)`);
const AND_N = FUL.get('Joachim Andersen');

// The game-line row a soccer favourite comes from, in the odds feed's names (a stand-in, at 66%).
const gm = (gid, league, commence, side, pick, home, away) => sq.prepare(
  'INSERT INTO gmpicks (sport, date, game_id, market, league, commence, side, pick, home, away, win_prob, entry_price, close_price) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
  .run('soccer', ptDay(commence), gid, 'fav', league, commence, side, pick, home, away, 66, -180, -180);
gm('evFULTOT', 'epl', '2026-03-01T14:00:00Z', 'home', 'Fulham', 'Fulham', 'Tottenham Hotspur');
const legOf = (d, t) => (d.legs || []).find((x) => x.title === t);
const stored = () => sq.prepare("SELECT data FROM feed_cache WHERE key = 'soc_miss:740870'").get();
const counts = () => { sbReads = 0; summaryReads = 0; otherReads.length = 0; };
const names = (t) => (t.out || []).map((p) => `${p.n} ${p.started}`).join(', ');

console.log('\n-- before the lineup --');
NOW = KICK - 5 * 3600e3;
counts();
let d = await hit('/api/picks');
const far = legOf(d, 'Fulham ML');
ok(far && JSON.stringify(far.inj) === '{"lineup":true,"posted":false}', `five hours out: a lineup still to come (${far && JSON.stringify(far.inj)})`);
ok(sbReads === 0 && summaryReads === 0, `and nothing read for it that far out (${sbReads} scoreboards, ${summaryReads} summaries)`);
NOW = KICK - 90 * 60e3;
counts();
d = await hit('/api/picks');
ok(JSON.stringify(legOf(d, 'Fulham ML').inj) === '{"lineup":true,"posted":false}', '90 minutes out, the elevens not up: the same');
ok(summaryReads === 1 && !stored(), `the lineup was looked for (${summaryReads}), and nothing kept while it isn't up`);

console.log('\n-- the elevens post --');
lineupUp = true;
NOW += 6 * 60e3;   // past the five minutes "not posted" is kept for (socLineup)
counts();
d = await hit('/api/picks');
const leg = legOf(d, 'Fulham ML');
const inj = (leg && leg.inj) || {};
const T = inj.teams || [];
console.log(`        ${JSON.stringify(inj)}`);
ok(inj.lineup === true && inj.posted === true && typeof inj.at === 'string', 'the leg says the elevens are up, and when they were read');
ok(T.length === 2 && T[0].team === 'Fulham' && T[1].team === 'Tottenham Hotspur', `the picked side first, in the leg's own names: ${T.map((t) => t.team).join(', ')}`);
ok(T[0] && T[0].known && names(T[0]) === `Joachim Andersen ${AND_N}`, `Fulham's regular not in the eleven: ${T[0] && names(T[0])}`);
ok(T[1] && T[1].known && names(T[1]) === 'Pape Matar Sarr 4', `Tottenham's: ${T[1] && names(T[1])}`);
ok(T.every((t) => (t.out || []).every((p) => !p.gk)), 'neither is a keeper, so neither is marked one');
ok(leg && leg.p === 66 && (d.mlPool || []).some((x) => x.title === 'Fulham ML'), 'a note only: the leg stays on Picks at 66, and in the moneyline entry');
ok(!!stored() && JSON.parse(stored().data).posted === true, 'and what was missing is kept, by ESPN\'s match id');

console.log('\n-- kept --');
sq.exec('DELETE FROM soc_box; DELETE FROM soc_box_games;');
counts();
d = await hit('/api/picks');
const kept = (legOf(d, 'Fulham ML').inj || {}).teams || [];
ok(names(kept[0] || {}) === `Joachim Andersen ${AND_N}` && names(kept[1] || {}) === 'Pape Matar Sarr 4' && summaryReads === 0,
  'the box scores gone, a later read says the same, read from what was kept, with no lineup read');
seed();

console.log('\n-- the other side picked, and the feeds at odds over who is home --');
sq.exec("UPDATE gmpicks SET side = 'away', pick = 'Tottenham Hotspur' WHERE game_id = 'evFULTOT'");
d = await hit('/api/picks');
let t = (legOf(d, 'Tottenham Hotspur ML') || {}).inj;
ok(t && t.teams[0].team === 'Tottenham Hotspur' && names(t.teams[0]) === 'Pape Matar Sarr 4' && names(t.teams[1]) === `Joachim Andersen ${AND_N}`,
  'Tottenham picked: Tottenham\'s first');
// A neutral ground: the odds feed calls Tottenham home where ESPN has Fulham (soccerPickLogos, the grader).
sq.exec("UPDATE gmpicks SET home = 'Tottenham Hotspur', away = 'Fulham', side = 'away', pick = 'Fulham' WHERE game_id = 'evFULTOT'");
d = await hit('/api/picks');
t = (legOf(d, 'Fulham ML') || {}).inj;
ok(t && t.teams[0].team === 'Fulham' && names(t.teams[0]) === `Joachim Andersen ${AND_N}` && t.teams[1].team === 'Tottenham Hotspur' && names(t.teams[1]) === 'Pape Matar Sarr 4',
  'home and away swapped in the odds feed: each club still gets its own regulars');
sq.exec("UPDATE gmpicks SET home = 'Fulham', away = 'Tottenham Hotspur', side = 'home', pick = 'Fulham' WHERE game_id = 'evFULTOT'");

console.log('\n-- a club with too few matches read --');
const keepFul = PAST.filter((g) => [g.home, g.away].includes('FUL')).sort((a, c) => (a.date < c.date ? 1 : -1)).slice(0, 4).map((g) => g.id);
sq.exec(`DELETE FROM soc_box_games WHERE (home_cid = '370' OR away_cid = '370') AND game_id NOT IN (${keepFul.map((x) => `'${x}'`).join(',')})`);
sq.exec("DELETE FROM feed_cache WHERE key = 'soc_miss:740870'");
d = await hit('/api/picks');
const thin = legOf(d, 'Fulham ML').inj || { teams: [{}, {}] };
ok(thin.teams[0].known === false && !(thin.teams[0].out || []).length && thin.teams[1].known === true && names(thin.teams[1]) === 'Pape Matar Sarr 4',
  'Fulham with four matches read: not known, so no names; Tottenham as before');
seed();
d = await hit('/api/picks');
const full = legOf(d, 'Fulham ML') || {};
const AT = (full.inj || {}).at;

console.log('\n-- a league the box scores don\'t cover --');
gm('evCAZ', 'ligamx', new RealDate(NOW + 30 * 60e3).toISOString(), 'home', 'Cruz Azul', 'Cruz Azul', 'FC Juarez');
counts();
d = await hit('/api/picks');
const caz = legOf(d, 'Cruz Azul ML');
ok(caz && caz.inj === undefined, `Liga MX, half an hour out: no note (${caz && JSON.stringify(caz.inj)})`);
ok(!otherReads.some((u) => u.includes('site.api.espn.com') && u.includes('/mex.1/')), 'and no lineup read for it');
sq.exec("DELETE FROM gmpicks WHERE game_id = 'evCAZ'");

console.log('\n-- the Soccer tab\'s props card --');
const board = await hit('/api/soccer-props?expected=1');
const pm = (board.matches || []).find((x) => x.id === '740870');
ok(pm && pm.lineup === 'posted' && pm.missing && pm.missing.posted, 'the posted match carries who is missing');
const sidesOf = (m) => (m && m.missing && m.missing.sides) || {};
ok(names(sidesOf(pm).FUL || {}) === `Joachim Andersen ${AND_N}` && names(sidesOf(pm).TOT || {}) === 'Pape Matar Sarr 4',
  'by club code: FUL Andersen, TOT Sarr');
ok(pm && pm.missing && !!AT && pm.missing.at === AT, 'the same reading Picks shows, kept once');

console.log('\n-- kept three days --');
const missAt = (sq.prepare("SELECT updated_at FROM feed_cache WHERE key = 'soc_miss:740870'").get() || { updated_at: NOW }).updated_at;
NOW = missAt + 2 * 86400e3;
sq.exec("DELETE FROM feed_cache WHERE key = 'soc_exp_tick'");
await tick('1-59/2 * * * *');
ok(!!stored(), 'two days on, still there');
NOW = missAt + 3 * 86400e3 + 60e3;
sq.exec("DELETE FROM feed_cache WHERE key = 'soc_exp_tick'");
await tick('1-59/2 * * * *');
ok(!stored(), 'after three, cleared with the expected rows');

// ---- the page --------------------------------------------------------------------------
NOW = KICK - 84 * 60e3;
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n').replace('const fold = !compact && !PICK_OPEN.has(lg.id);', 'const fold = false; // read opened on Why (pickrows.mjs has the fold)');
const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n');
// The text from `at` to the end of what it defines: a function's closing brace, or a const's
// semicolon at the end of its line (`const SOC_BEST_N = 8;` has no bracket to close).
function closeFrom(text, at, isConst) {
  let depth = 0, seen = false;
  for (let i = at; i < text.length; i++) {
    const c = text[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; }
    else if (c === '}' || c === ')' || c === ']') depth--;
    if (depth !== 0) continue;
    if (isConst && c === ';' && text[i + 1] === '\n') return text.slice(at, i + 1);
    if (seen && !isConst && c === '}') return text.slice(at, i + 1);
    if (seen && isConst && (text[i + 1] === ';' || text[i + 1] === '\n')) return text.slice(at, i + 2);
  }
  return null;
}
const has = (n) => app.includes(`function ${n}(`) || app.includes(`const ${n} =`);
function lift(name) {
  let at = app.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${name} =`);
  const out = at < 0 ? null : closeFrom(app, at, isConst);
  if (!out) throw new Error(`app.js has no ${name}`);
  return out;
}
const rp = lift('renderPicks');
const lrAt = rp.indexOf('const legRow = (x, compact, foot, best) =>');
const legRowSrc = "const legRow = (x, compact, foot, best) => legCardHtml(x, compact, foot, best);" /* 2026-12-12: renderPicks no longer has legRow (the Picks refresh draws rows with rfRowHtml and opens legCardHtml under them); the alias it was, kept here so the card's checks run */;
// The leg card and the hero card as tests/legcard.mjs and tests/faces.mjs lift them, the props card as
// tests/socexpected.mjs does, and the new pair.
const NAMES = [...new Set(['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'mlStakeTitle', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'socMissWho', 'socMissTag', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml', 'heroInjLine', 'heroLegHtml',
  'socKeepExpected', 'SOC_STAT', 'socChanceAt', 'socKey', 'socLineOf', 'socLean', 'socStatWords', 'SOC_POS', 'socPosWords', 'pct1',
  'socpLeg', 'socSaveHtml', 'socRecB', 'propFace', 'socTrendOf', 'socPropRow', 'SOC_BEST_N', 'socRankP', 'socSideLineHtml', 'spBarHtml', 'PROP_GAME_HOURS', 'propDay', 'propDayName', 'propDayTitle', 'propDayWait', 'propKick', 'socPropsCardHtml'])];
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const ui = { slip: {}, socProps: board, socLines: {}, socSaved: {}, socSaving: {}, socOpen: {}, soccerLeague: 'all', socStat: 'best', socQuery: '', socMatchOpen: {}, socAll: {} };
let F;
try {
  if (!legRowSrc) throw new Error('renderPicks has no legRow(x, compact, foot, best)');
  F = new Function('state', 'esc', NAMES.filter(has).map(lift).join('\n')
    + `\n${legRowSrc}\nreturn { legRow, heroLegHtml, injuryTag, socPropsCardHtml };`)(ui, esc);
} catch (e) { console.log(`  FAIL  the cards lift out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
ok(has('socMissTag') && has('socMissWho'), 'app.js has the soccer tag\'s helpers');

console.log('\n-- the tag --');
const tagOf = (i) => F.injuryTag({ sport: 'soccer', spec: { sport: 'soccer', market: 'ml' }, inj: i });
let g = tagOf(far.inj);
ok(g && g.warn === false && g.text === 'lineup not out yet' && /about an hour before kickoff/.test(g.title), `before the elevens: "${g && g.text}", not a warning`);
g = tagOf(full.inj);
ok(g && g.warn === true && JSON.stringify(g.parts) === JSON.stringify([`Fulham not starting: Joachim Andersen (${AND_N} of last 5)`, 'Tottenham Hotspur not starting: Pape Matar Sarr (4 of last 5)']),
  `after: ${g && JSON.stringify(g.parts)}`);
ok(g && /injured, suspended, rested or on the bench/.test(g.title) && /Lineups read \d+ min ago/.test(g.title), 'the title says what a missing regular can mean, and when it was read');
g = tagOf(thin);
ok(g && g.warn && g.parts.length === 1 && g.parts[0].startsWith('Tottenham Hotspur not starting') && /Too few of Fulham’s matches are read/.test(g.title),
  'a club not known: only the other\'s names, and the title says why');
const side = (team, known, out = []) => ({ team, known, out });
g = tagOf({ lineup: true, posted: true, at: AT, teams: [side('Fulham', true), side('Tottenham Hotspur', true)] });
ok(g && g.warn === false && g.text === 'every regular starts' && !g.parts, `none missing: "${g && g.text}"`);
g = tagOf({ lineup: true, posted: true, at: AT, teams: [side('Fulham', true), side('Tottenham Hotspur', false)] });
ok(g && g.warn === false && g.text === 'Fulham: every regular starts', `none missing on the one known: "${g && g.text}"`);
g = tagOf({ lineup: true, posted: true, at: AT, teams: [side('Fulham', false), side('Tottenham Hotspur', false)] });
ok(g && g.warn === false && g.noRegulars && g.text === 'lineup out, no regulars on record', `neither known: "${g && g.text}"`);
const five = ['Bernd Leno', 'Calvin Bassey', 'Issa Diop', 'Kenny Tete', 'Sander Berge'].map((n, i) => ({ n, started: i ? 4 : 5, ...(i ? {} : { gk: true }) }));
g = tagOf({ lineup: true, posted: true, at: AT, teams: [side('Fulham', true, five), side('Tottenham Hotspur', true)] });
ok(g && g.parts[0] === 'Fulham not starting: Bernd Leno (GK, 5 of last 5), Calvin Bassey (4 of last 5), Issa Diop (4 of last 5) +2' && /Kenny Tete \(4 of last 5\), Sander Berge/.test(g.title),
  'a keeper is marked, three are named on the tag and the rest counted, all of them in the title');
ok(F.injuryTag({ sport: 'soccer', spec: { sport: 'soccer', market: 'ml' } }) === null, 'a soccer leg with no note (another league): no tag, as before');

console.log('\n-- on the cards --');
const tagsOf = (h) => (/<span class="lc-tags">([\s\S]*?)<\/span><\/div><div class="lc-p">/.exec(h) || [])[1] || '';
const L0 = F.legRow(far, false), L1 = F.legRow(full, false);
ok(/<span class="pk-asof" title="[^"]*">lineup not out yet<\/span>/.test(tagsOf(L0)), 'the leg card before: a plain "lineup not out yet"');
ok(new RegExp(`<span class="tc-wait" title="[^"]*">Fulham not starting: Joachim Andersen \\(${AND_N} of last 5\\)</span> <span class="tc-wait" title="[^"]*">Tottenham Hotspur not starting: Pape Matar Sarr \\(4 of last 5\\)</span>`).test(tagsOf(L1)),
  'after: a warning tag a club');
const H = F.heroLegHtml(full, {});
ok(/<span class="hl-inj" title="[^"]*"><span><b>Fulham not starting:<\/b> Joachim Andersen/.test(H) && /<span><b>Tottenham Hotspur not starting:<\/b> Pape Matar Sarr \(4 of last 5\)<\/span>/.test(H),
  'the hero card gives each club its own line, as the other sports\' moneylines do');
const heads = (h) => [...h.matchAll(/<button type="button" class="sp-mh"[\s\S]*?<\/button>/g)].map((x) => x[0]);
let card = F.socPropsCardHtml();
let head = heads(card).find((h) => h.includes('data-id="740870"')) || '';
ok(/<span class="sp-mmiss" title="[^"]*">Tottenham Hotspur not starting: Pape Matar Sarr \(4 of last 5\)<\/span><span class="sp-mmiss" title="[^"]*">Fulham not starting: Joachim Andersen/.test(head),
  'the props card: in the match header, a line a club, away first as the match is named');
// A Saturday's fifteen matches fold to their headers: the note is in the header, so it shows folded.
ui.socProps = { ...board, matches: [...board.matches, { ...pm, id: 'OTHER', missing: { posted: true, at: AT, sides: { FUL: { known: true, out: [] }, TOT: { known: true, out: [] } } } }] };
card = F.socPropsCardHtml();
head = heads(card).find((h) => h.includes('data-id="740870"')) || '';
const other = heads(card).find((h) => h.includes('data-id="OTHER"')) || '';
ok(/aria-expanded="false"/.test(head) && /Pape Matar Sarr/.test(head), 'folded, it still shows');
ok(/<span class="sp-mmiss ok" title="[^"]*">every regular starts<\/span>/.test(other), 'a match with none missing says so, plainly');
ui.socProps = { ...board, matches: [{ ...pm, missing: { posted: true, at: AT, sides: { FUL: { known: false, out: [] }, TOT: { known: false, out: [] } } } }] };
ok(!/sp-mmiss/.test(F.socPropsCardHtml()), 'and one with neither club known has no line');
ui.socProps = board;
ok(/\.sp-mmiss \{[^}]*color:var\(--caution\)/.test(css) && /\.sp-mmiss\.ok \{[^}]*color:var\(--textFaint\)/.test(css), 'the warning colour, and faint where nobody is missing');

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
