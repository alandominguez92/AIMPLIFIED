// Team logos and pictures on every stat (2026-12-06, the owner's "let's show team logos and pictures
// on all stats").
//
// What has to hold:
//   - a club's code finds ESPN's own logo file: every club on ESPN's NBA, NHL and NFL lists by its
//     code, the NHL's own codes (LAK, TBL, UTA), the site's NFL ones (WAS, LA) and the NBA's official
//     ones (GSW, NOP); a code no list knows finds none
//   - a leg's chart: each game's opponent as its mark over its code, tonight's ringed; a code with no
//     mark, or a chart with no sport, keeps the code as text as before
//   - the history's legs, each with a face from the log row alone: a moneyline's club by its name, an
//     NBA or NHL player's photo by the id the log now keeps, his club's mark on a row from before,
//     none for a soccer side or a passing-TD under; the id kept is the one the leg first had; the
//     chips show them
//   - a passing-TD leg's quarterback by ESPN's id, off the NFL props card's own list
//   - the edge bets: an NBA or NHL side with its club's mark; a bet with none shows initials
//   - Track Record's log: the player's MLB photo by the row's id, his initials under it
//   - the CSS: the chart's marks and their phone size, the team form's, the chips', the log's
//
// Real data: ESPN's NBA, NHL and NFL team lists with each club's logo (tests/fixtures/
// espn-team-logos.json, recorded Oct 14); the NBA and NHL prop feeds of Celtics at Pistons and
// Panthers at Canadiens on Dec 5 (nba-pp-bosdet-20261205.json, nhl-pp-flamtl-20261205.json), each
// game's opponent as its league writes it (the NHL's LAK, TBL, UTA); Picks legs as production sent
// them (picks-20261129.json, picks-entry-20261028.json, picks-20261110.json, picks-20261116-0040.json,
// picks-20261114-2200.json); production's NBA and NHL boards of Nov 11 (nba-board-20261111.json,
// nhl-board-20261111.json); and the NFL props card of Nov 5 (nfl-props-board-20261105.json), its
// players as the card's list keeps them. The MLB rows are written as the record's tables keep them,
// with a real MLB id (Aaron Judge's, as tests/faces.mjs). Real SQLite and the real worker.
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', f), 'utf8'));
globalThis.caches = { default: { match: async () => undefined, put: async () => {} } };
const RealDate = Date;
let NOW = RealDate.parse('2026-12-06T20:00:00Z');            // Sunday, noon Pacific
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
const asked = [];
globalThis.fetch = async (u) => { asked.push(String(u)); return new Response('{}', { status: 404 }); };
const sq = new DatabaseSync(':memory:');
const norm = (v) => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : v);
const exec = (sql, args, mode) => { const st = sq.prepare(sql); const a = args.map(norm);
  if (mode === 'all') return { results: st.all(...a), meta: {} }; if (mode === 'first') return st.get(...a) || null;
  return { success: true, meta: { changes: Number(st.run(...a).changes) } }; };
const DB = { prepare: (sql) => { const s = { sql, args: [], bind: (...x) => { s.args = x; return s; },
  all: async () => exec(s.sql, s.args, 'all'), first: async (c) => { const r = exec(s.sql, s.args, 'first'); return c && r ? r[c] : r; },
  run: async () => exec(s.sql, s.args, 'run') }; return s; }, batch: async (sts) => sts.map((x) => exec(x.sql, x.args, 'run')) };
const env = { DB };
const worker = fs.readFileSync(BOARD + '/worker.js', 'utf8').replace(/\r\n/g, '\n');
const mod = await import('data:text/javascript;base64,' + Buffer.from(worker).toString('base64'));
const get = async (u) => (await mod.default.fetch(new Request('https://x' + u), env, { waitUntil: () => {} })).json();
const wlift = (name) => { const fn = worker.indexOf(`\nfunction ${name}(`) >= 0 ? worker.indexOf(`\nfunction ${name}(`) : worker.indexOf(`\nasync function ${name}(`);
  if (fn >= 0) { let d = 0; for (let i = worker.indexOf('{', fn); i < worker.length; i++) { if (worker[i] === '{') d++; else if (worker[i] === '}' && --d === 0) return worker.slice(fn + 1, i + 1); } }
  const at = worker.search(new RegExp(`\\n(const|let) ${name} =`));
  if (at < 0) throw new Error(`worker.js has no ${name}`);
  let d = 0;
  for (let i = at + 1; i < worker.length; i++) { const c = worker[i]; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === ';' && d === 0) return worker.slice(at + 1, i + 1); } };
const src = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
function lift(name, from = src) {
  let at = from.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = from.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`${from === src ? 'app.js' : 'that file'} has no ${name}`);
  let depth = 0, seen = false;
  for (let i = at; i < from.length; i++) {
    const c = from[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return from.slice(at, i + 1);
      if (isConst && (from[i + 1] === ';' || from[i + 1] === '\n')) return from.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${name}`);
}
const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\//g, '');
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

const state = { entrySize: 2, slip: {} };
let P;
try {
  P = new Function('state', 'esc', ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml',
    'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'faceHtml', 'trendGamesOf', 'trendChartHtml', 'pickIsTeam', 'pickFace', 'shortDay', 'shortLeg', 'RECAP_ENTRY_MAX', 'recapDay']
    .map((n) => lift(n)).join('\n') + '\nlet recapSeenAtLoad = null;\nreturn { clubLogoPath, clubMarkHtml, faceHtml, trendChartHtml, pickFace, recapDay };')(state, esc);
} catch (e) { console.log(`  FAIL  the marks lift out of app.js (${e.message})`); process.exit(1); }

// ---- a club's code to ESPN's file -----------------------------------------------------------------
console.log('-- a club\'s code to ESPN\'s own logo --');
const LOGOS = read('espn-team-logos.json');
const espn = (lg) => LOGOS[`https://site.api.espn.com/apis/site/v2/sports/${lg}/teams`].sports[0].leagues[0].teams.map((t) => t.team);
const fileOf = (t) => t.logos[0].href.replace('https://a.espncdn.com/i/teamlogos/', '');
const LISTS = { nba: espn('basketball/nba'), nhl: espn('hockey/nhl'), nfl: espn('football/nfl') };
for (const [s, ts] of Object.entries(LISTS)) {
  const bad = ts.filter((t) => P.clubLogoPath(s, t.abbreviation) !== fileOf(t));
  ok(ts.length >= 30 && !bad.length, `all ${ts.length} ${s.toUpperCase()} clubs by ESPN's code to the logo ESPN lists for each (wrong: ${bad.map((t) => t.abbreviation).join(', ') || 'none'})`);
}
const byNick = (s, nick) => LISTS[s].find((t) => t.name.split(' ').pop() === nick || t.displayName.split(' ').pop() === nick);
const nhlCodes = ['LAK', 'NJD', 'SJS', 'TBL', 'UTA'];
const nhlNick = { LAK: 'Kings', NJD: 'Devils', SJS: 'Sharks', TBL: 'Lightning', UTA: 'Mammoth' };
ok(nhlCodes.every((c) => byNick('nhl', nhlNick[c]) && P.clubLogoPath('nhl', c) === fileOf(byNick('nhl', nhlNick[c]))),
  `the NHL's own codes find ESPN's file: ${nhlCodes.map((c) => `${c} ${P.clubLogoPath('nhl', c)}`).join(', ')}`);
const W0 = new Function(wlift('NFL_ABBR') + '\nreturn { NFL_ABBR };')();
const nflBad = Object.entries(W0.NFL_ABBR).filter(([full, code]) => { const t = LISTS.nfl.find((x) => x.displayName === full); return !t || P.clubLogoPath('nfl', code) !== fileOf(t); });
ok(Object.keys(W0.NFL_ABBR).length === 32 && !nflBad.length, `all 32 NFL clubs by the site's own code too: WAS ${P.clubLogoPath('nfl', 'WAS')}, LA ${P.clubLogoPath('nfl', 'LA')} (wrong: ${nflBad.map(([f]) => f).join(', ') || 'none'})`);
ok(P.clubLogoPath('nba', 'GSW') === 'nba/500/gs.png' && P.clubLogoPath('nba', 'NOP') === 'nba/500/no.png' && P.clubLogoPath('nba', 'UTA') === 'nba/500/utah.png',
  'and the NBA\'s official codes (GSW, NOP, UTA) find ESPN\'s gs, no and utah');
ok(P.clubLogoPath('nba', 'XYZ') === null && P.clubLogoPath('nhl', '') === null && P.clubLogoPath('soccer', 'LIV') === null && P.clubLogoPath('nba', 'nba/500/x') === null,
  'a code no list knows, none, or another sport: no mark');

// ---- a leg's chart ---------------------------------------------------------------------------------
console.log('\n-- the leg chart: each game\'s opponent --');
const NBAPP = read('nba-pp-bosdet-20261205.json').legs.find((l) => Array.isArray(l.g) && l.g.length >= 10);
const NHLPP = read('nhl-pp-flamtl-20261205.json').legs.find((l) => Array.isArray(l.g) && l.g.length >= 10 && l.g.slice(-10).some((e) => /^(LAK|TBL|SJS|NJD|UTA)$/.test(e[1])));
const oppsOf = (h) => ((h.match(/<span class="lgm-opps"[^>]*>([\s\S]*)<\/span><\/span>$/) || [])[1] || '');
const cols = (h) => oppsOf(h).split('<span class="lgm-c').slice(1);
const nbaT = { g: NBAPP.g, line: NBAPP.point, side: 'under' };
const nba = P.trendChartHtml(nbaT, 'BOS', 'nba');
const last10 = NBAPP.g.slice(-10).map((e) => e[1]);
console.log(`  ${NBAPP.player} (${NBAPP.team}): ${last10.join(' ')} · tonight BOS`);
ok(cols(nba).length === 11 && last10.every((o, i) => cols(nba)[i].includes(`teamlogos/${P.clubLogoPath('nba', o)}`) && cols(nba)[i].includes(`hs-mono">${o}<`)),
  'NBA: ten games, each opponent as its mark from ESPN with its code under it');
ok(/^ lgm-tn">[^]*teamlogos\/nba\/500\/bos\.png/.test(cols(nba)[10]), 'tonight\'s slot, the Celtics, as their mark in the tonight column');
const nhlT = { g: NHLPP.g, line: NHLPP.point, side: 'under' };
const nhl = P.trendChartHtml(nhlT, 'FLA', 'nhl');
const nl10 = NHLPP.g.slice(-10).map((e) => e[1]);
console.log(`  ${NHLPP.player} (${NHLPP.team}): ${nl10.join(' ')} · tonight FLA`);
ok(nl10.every((o, i) => cols(nhl)[i].includes(`teamlogos/${P.clubLogoPath('nhl', o)}`)) && nl10.some((o) => /^(LAK|TBL|SJS|NJD|UTA)$/.test(o)),
  `NHL: the league's own codes (${nl10.filter((o) => /^(LAK|TBL|SJS|NJD|UTA)$/.test(o)).join(', ')}) find ESPN's marks`);
ok(/teamlogos\/nhl\/500\/fla\.png/.test(cols(nhl)[10]), 'and tonight\'s Panthers');
const odd = P.trendChartHtml({ g: [[3, 'XYZ', '12-01'], [5, 'BOS', '12-03']], line: 4.5, side: 'under' }, 'DET', 'nba');
ok(cols(odd)[0] === '">XYZ</span>' && /teamlogos\/nba\/500\/bos\.png/.test(cols(odd)[1]), 'a code with no mark stays the text it was, beside one with');
const bare = P.trendChartHtml(nbaT, 'BOS');
ok(!/class="hs/.test(bare) && cols(bare)[0] === `">${last10[0]}</span>`, 'with no sport, the codes as text, as before');
ok(/aria-label="Last 10 games, oldest first: [^"]* v [A-Z]+/.test(nba) && /<span class="lgm-opps" aria-hidden="true">/.test(nba),
  'a screen reader still hears each game\'s team in the chart\'s own label; the marks are hidden from it');
ok(/sport: s\.sport \|\| \(x && x\.sport\)/.test(lift('legTrendHtml')) && /trendChartHtml\(t, o\.opp, o\.sport\)/.test(lift('trendHtml')),
  'a Picks or tab leg passes its sport through to the chart');

// ---- the history's faces ---------------------------------------------------------------------------
console.log('\n-- the history: each leg\'s face from its row --');
await get('/api/picks');                                             // the tables
let W;
try {
  W = new Function(['NBA_LOGO', 'NFL_LOGO', 'NHL_LOGO', 'NFL_ABBR', 'lastWord', 'moneylineLogo', 'NHL_ESPN_AB', 'NHL_ESPN_CODES', 'nhlEspnAb', 'NBA_LOGO_FILES', 'histFace',
    'legPhotoId', 'COLUMNS_CONFIRMED', 'addColumns', 'ensureDayPickSchema', 'ptDateOf', 'logDayPicks', 'normName', 'NFL_NAME_SUFFIX', 'nflBaseName', 'nbaBaseName', 'PP_PROP_FORM', 'ensureFeedCacheSchema', 'loadFeedCache', 'nflPlayerIds', 'ptdFaces'].map(wlift).join('\n')
    + '\nreturn { histFace, legPhotoId, logDayPicks, ptdFaces, moneylineLogo };')();
} catch (e) { console.log(`  FAIL  the faces lift out of worker.js (${e.message})`); process.exit(1); }
// Production's legs, each with the source logDayPicks writes from, as picksCandidates sets it: a
// game line's club is its pick (the full name; the NFL's code), a player's his row's club and name.
const legs29 = read('picks-20261129.json').legs;
const blazers = legs29.find((l) => l.kind === 'nba_ml'), bruins = legs29.find((l) => l.kind === 'nhl_ml'), bengals = legs29.find((l) => l.kind === 'nfl_ml'), roma = legs29.find((l) => l.kind === 'soccer_fav');
const wcj = read('picks-entry-20261028.json').ppPool.find((l) => l.kind === 'nba_pp');
const anyLeg = (f, k) => { const j = read(f); return [...(j.legs || []), ...(j.ppPool || []), ...(j.mlPool || [])].find((l) => l.kind === k); };
const suzuki = anyLeg('picks-20261110.json', 'nhl_more');
const queen = anyLeg('picks-20261116-0040.json', 'nba_reb_gap');
const watson = anyLeg('picks-20261114-2200.json', 'nfl_ptd');
const game = (l) => ({ date: '2026-12-05', game_id: String(l.spec.gamePk || l.legId), market: l.spec.market });
const asLogged = (l, i) => ({ ...l, legId: `t${i}:${l.legId}`, commence: `2026-12-06T0${i % 6}:00:00Z`,
  src: { ...game(l), team: /_(ml|fav)$/.test(l.kind) ? l.spec.player : l.kind === 'nfl_ptd' ? `${l.spec.player} under ${l.spec.pp.line}` : l.spec.team, ...(/_(ml|fav)$/.test(l.kind) || l.kind === 'nfl_ptd' ? {} : { player_key: l.spec.player }) } });
const L = [blazers, bruins, bengals, roma, wcj, suzuki, queen, watson].map(asLogged);
console.log(`  ${L.map((l) => `${l.kind} ${l.spec.player} ${l.spec.team || ''} ${l.spec.playerId || ''}`.trim()).join(' · ')}`);
NOW = RealDate.parse('2026-12-05T20:00:00Z');
await W.logDayPicks(DB, L, new Set(), NOW);
const rows = sq.prepare('SELECT kind, team, player_key, photo_id FROM daypicks WHERE date = ? ORDER BY leg_id').all('2026-12-05');
ok(rows.length === 8 && rows.filter((r) => r.photo_id).map((r) => r.photo_id).sort().join(',') === [wcj, suzuki, queen].map((l) => String(l.spec.playerId)).sort().join(','),
  `the log keeps each player's photo id as the leg had it (${rows.filter((r) => r.photo_id).map((r) => r.photo_id).join(', ')}); a club's leg none`);
// A later read with the id gone (a feed that dropped it) keeps the first.
await W.logDayPicks(DB, L.map((l) => ({ ...l, spec: { ...l.spec, playerId: null } })), new Set(), NOW + 600e3);
ok(sq.prepare('SELECT COUNT(*) n FROM daypicks WHERE photo_id IS NOT NULL').get().n === 3, 'a later read without the id keeps the one first kept');
// A row from before photo_id: Suzuki's id taken away, as every row before today has none.
sq.prepare("UPDATE daypicks SET photo_id = NULL WHERE kind = 'nhl_more'").run();
sq.prepare("UPDATE daypicks SET result = 'hit' WHERE date = '2026-12-05'").run();
NOW = RealDate.parse('2026-12-06T20:00:00Z');
const d = await get('/api/picks');
const day5 = ((d.record && d.record.history && d.record.history.days) || []).find((x) => x.date === '2026-12-05');
const faceOf = (l) => ((day5 && day5.legs) || []).find((x) => x.label === l.title);
const fa = Object.fromEntries([['blazers', blazers], ['bruins', bruins], ['bengals', bengals], ['roma', roma], ['wcj', wcj], ['suzuki', suzuki], ['queen', queen], ['watson', watson]].map(([k, l]) => [k, faceOf(l)]));
const lg = (k) => fa[k] && fa[k].face;
console.log('  ' + Object.entries(fa).map(([k, x]) => `${k}: ${JSON.stringify(x && x.face)}`).join(' · '));
ok(!!day5 && lg('blazers') && lg('blazers').logo === fileOf(LISTS.nba.find((t) => t.displayName === 'Portland Trail Blazers'))
  && lg('bruins').logo === fileOf(LISTS.nhl.find((t) => t.displayName === 'Boston Bruins')) && lg('bengals').logo === fileOf(LISTS.nfl.find((t) => t.abbreviation === 'CIN')),
  'the moneylines: the Blazers, the Bruins and the Bengals, each by its club\'s ESPN logo');
ok(lg('wcj') && lg('wcj').sport === 'nba' && lg('wcj').pid === String(wcj.spec.playerId) && lg('queen').pid === String(queen.spec.playerId),
  `NBA players by the photo id kept: ${wcj.spec.player} ${lg('wcj') && lg('wcj').pid}, ${queen.spec.player} ${lg('queen') && lg('queen').pid}`);
ok(lg('suzuki') && !lg('suzuki').pid && lg('suzuki').logo === fileOf(LISTS.nhl.find((t) => t.abbreviation === 'MTL')),
  `a row kept before the id (${suzuki.spec.player}): his club's mark, by the NHL's ${suzuki.spec.team}`);
ok(fa.roma && !fa.roma.face && fa.watson && !fa.watson.face, 'a soccer side and a passing-TD under: no face, the chip stays text');
ok(W.histFace({ kind: 'nhl_more', team: 'LAK', photo_id: null }).logo === 'nhl/500/la.png' && W.histFace({ kind: 'nhl_more', team: 'UTA' }).logo === 'nhl/500/utah.png'
  && W.histFace({ kind: 'nhl_more', team: 'CAR,NYI' }) === null && W.histFace({ kind: 'nba_pp', team: 'XYZ' }) === null,
  'the NHL\'s own codes find ESPN\'s marks; a traded player\'s "CAR,NYI" or a code no table knows, none');
// MLB's photo server gave every player one home-plate graphic on Dec 6 (Judge's too): an MLB leg shows its club.
const judgeLeg = W.histFace({ kind: 'mlb_pp', player_key: '592450', photo_id: '592450', team: 'NYY' });
ok(judgeLeg && judgeLeg.sport === 'mlb' && !judgeLeg.pid && judgeLeg.team === 'NYY' && W.histFace({ kind: 'mlb_ml', team: 'LAD' }).team === 'LAD'
  && W.histFace({ kind: 'nhl_more', team: 'MTL', photo_id: '8480018' }).pid === '8480018' && W.histFace({ kind: 'nba_pp', team: 'ORL', photo_id: '12"><x' }).pid === undefined,
  'an MLB batter and an MLB side by their club, not his id; an NHL player by his id; only digits make a photo id');
const ufc = W.histFace({ kind: 'ufc_ml', team: 'Akbar Abdullaev', photo_id: '5210077' });
ok(ufc && ufc.sport === 'ufc' && ufc.pid === '5210077' && !('team' in ufc) && W.histFace({ kind: 'nhl_more', team: 'MTL', photo_id: '8480018' }).team === 'MTL',
  'a UFC fighter by his id, his name not taken for a club; an NHL player keeps the club his photo is filed under');

console.log('\n-- the chips --');
const recap = P.recapDay({ days: [day5] }, null, '2026-12-05', false, false);
const chip = (l) => (recap.match(new RegExp(`<span class="rc-chip [^"]*">(?:(?!</span></span>|class="rc-chip).)*${l.title.split(' ')[0]}`)) || [])[0] || '';
ok(/class="rc-chip rc-hit has-hs">✓ <span class="hs hs-team"[^>]*><span class="hs-mono">POR<\/span><img class="hs-img" src="https:\/\/a\.espncdn\.com\/combiner\/i\?img=\/i\/teamlogos\/nba\/500\/por\.png/.test(recap),
  'the Blazers\' chip: the result, the club\'s mark, the leg');
ok(new RegExp(`<span class="hs"[^>]*><span class="hs-mono">[A-Z]+</span><img class="hs-img" src="https://a\\.espncdn\\.com/combiner/i\\?img=/i/headshots/nba/players/full/${wcj.spec.playerId}\\.png`).test(recap),
  `${wcj.spec.player}'s chip: his photo`);
ok(/class="rc-chip rc-hit">✓ Roma|class="rc-chip rc-hit">✓ AS Roma/.test(recap), 'a leg with no face: the chip as it was');
ok(/\.rc-chip\.has-hs\s*\{[^}]*display:inline-flex[^}]*\}/.test(css) && /\.rc-chip \.hs\s*\{[^}]*--hs-size:22px/.test(css), 'the chip lines its face up with the text, at 22px');
// The history card's rows, each day's legs under it: the same faces before each label.
let H;
try {
  H = new Function('state', 'esc', ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'faceHtml',
    'shortDay', 'pct0', 'HIST_DAY_KEYS', 'HIST_DAYS_SHOWN', 'movedLineHtml', 'ppEntryRecordHtml', 'pickHistoryHtml'].map((n) => lift(n)).join('\n') + '\nreturn { pickHistoryHtml };')(state, esc);
} catch (err) { console.log(`  FAIL  the history card lifts out of app.js (${err.message})`); process.exit(1); }
const hist = H.pickHistoryHtml(d.record.history, true);
const rowOf = (l) => (hist.match(new RegExp(`<li><span class="pk-lr [^"]*">[^<]*</span><span class="pk-ll">((?:(?!</span><span class="pk-lp">).)*)${l.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}</span>`)) || [])[1];
ok(/^<span class="hs hs-team"[^>]*><span class="hs-mono">POR<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nba\/500\/por\.png&/.test(rowOf(blazers) || '')
  && new RegExp(`/headshots/nba/players/full/${queen.spec.playerId}\\.png`).test(rowOf(queen) || '') && rowOf(roma) === '',
  'the history card\'s rows: the Blazers\' mark, Derik Queen\'s photo, Roma\'s row as it was');
ok(/\.pk-ll \.hs\s*\{[^}]*--hs-size:18px/.test(css), 'at 18px before the label');
// The Dec 6 shots: inline, a mark sat below the line and a faceless label (a passing-TD under) started
// where the faces did. A day with any face keeps a slot for one on every row; a day with none, no slot.
const uls = [...hist.matchAll(/<ul class="(pk-legs[^"]*)">([\s\S]*?)<\/ul>/g)].map((m) => ({ faces: / pk-faces$/.test(m[1]), hs: /class="hs[ "]/.test(m[2]) }));
console.log(`  ${uls.length} days: ${uls.filter((u) => u.faces).length} with faces`);
const noFace = (xs) => (xs || []).map(({ face, ...x }) => x);
const bareDay = { ...d.record.history.days[0], legs: noFace(d.record.history.days[0].legs), pool: noFace(d.record.history.days[0].pool), ml: noFace(d.record.history.days[0].ml) };
const histBare = H.pickHistoryHtml({ ...d.record.history, days: [bareDay, ...d.record.history.days] }, true);
const bareUls = [...histBare.matchAll(/<ul class="(pk-legs[^"]*)">([\s\S]*?)<\/ul>/g)].map((m) => ({ faces: / pk-faces$/.test(m[1]), hs: /class="hs[ "]/.test(m[2]) }));
ok(uls.some((u) => u.faces) && uls.every((u) => u.faces === u.hs) && bareUls.length === uls.length + 1 && !bareUls[0].faces && !bareUls[0].hs && bareUls[1].faces,
  'a day with a face lines every row up behind a face\'s slot; the same day with none has no slot');
ok(/\.pk-faces \.pk-ll\s*\{[^}]*padding-left:26px/.test(css) && /\.pk-faces \.pk-ll > \.hs\s*\{[^}]*position:absolute[^}]*left:0/.test(css), 'the face in its own 26px slot');

// ---- a passing-TD leg's quarterback ---------------------------------------------------------------
console.log('\n-- a passing-TD leg\'s quarterback --');
const CARD = read('nfl-props-board-20261105.json');
sq.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?, ?, ?, 0)').run('pp_props_form:nfl', JSON.stringify({ v: 1, builtAt: NOW, players: CARD.players }), NOW);
const daniels = CARD.players.find((p) => p.name === 'Jayden Daniels');
const qbLegs = [{ kind: 'nfl_ptd', spec: { sport: 'nfl', player: 'Jayden Daniels', team: 'WAS' } }, { kind: 'nfl_ptd', spec: { sport: 'nfl', player: 'Malik Willis', team: null } },
  { kind: 'nfl_ptd', spec: { sport: 'nfl', player: 'Deshaun Watson', team: 'CLE' } }, { kind: 'nba_pp', spec: { sport: 'nba', player: 'Jayden Daniels' } }];
await W.ptdFaces(DB, qbLegs);
console.log(`  ${qbLegs.map((l) => `${l.spec.player} ${l.spec.espnId || '-'}`).join(' · ')}`);
ok(qbLegs[0].spec.espnId === daniels.id && qbLegs[1].spec.espnId === CARD.players.find((p) => p.name === 'Malik Willis').id,
  'Daniels and Willis by ESPN\'s ids, from the NFL props card\'s own list');
ok(!qbLegs[2].spec.espnId && !qbLegs[3].spec.espnId, 'a quarterback not on the card\'s list, and a leg that is not a passing-TD under: none');
const face = P.pickFace({ ...qbLegs[0], sport: 'nfl', title: 'Jayden Daniels Under 1.5 Pass TDs', spec: { ...qbLegs[0].spec, market: 'pass_tds' } });
ok(new RegExp(`headshots/nfl/players/full/${daniels.id}\\.png`).test(face) && /hs-mono">JD</.test(face), 'his leg shows his photo, his initials under it');
ok(!/<img/.test(P.pickFace({ kind: 'nfl_ptd', sport: 'nfl', title: 'Deshaun Watson Under 1.5 Pass TDs', spec: { sport: 'nfl', player: 'Deshaun Watson', market: 'pass_tds' } })),
  'one with no id: his initials, as before');
ok(/try \{ await ptdFaces\(legDb, onCard\); \}/.test(worker), 'the Picks build looks each one up, after its team');

// ---- the edge bets ---------------------------------------------------------------------------------
console.log('\n-- the edge bets --');
NOW = RealDate.parse('2026-11-11T08:30:00Z');
const putBoard = (k, b) => sq.prepare('INSERT OR REPLACE INTO feed_cache (key, data, updated_at, claimed_until) VALUES (?, ?, ?, 0)').run(k, JSON.stringify(b), RealDate.parse(b.asOf));
const NBA11 = read('nba-board-20261111.json'), NHL11 = read('nhl-board-20261111.json');
// Neither board had a DraftKings price past the bar (tests/edgedk.mjs): each board's first home side
// DraftKings quoted, at -300 to +250, is given a fair chance its price beats by 4%.
const decOf = (am) => (am > 0 ? 1 + am / 100 : 1 + 100 / -am);
const nudged = [];
for (const b of [NBA11, NHL11]) {
  const g = b.games.find((x) => x.fairSrc && x.fairSrc !== 'MKT' && Date.parse(x.commence) > NOW && x.bookPrices && x.bookPrices.home && x.bookPrices.home.draftkings
    && x.bookPrices.home.draftkings[0] >= -300 && x.bookPrices.home.draftkings[0] <= 250);
  g.homeFair = Math.round(1.04 / decOf(g.bookPrices.home.draftkings[0]) * 1000) / 10;
  g.homePrice = g.bookPrices.home.draftkings[0]; g.homeBook = 'draftkings';
  nudged.push(g.home);
}
putBoard('nba_board:reg', NBA11); putBoard('nhl_board:reg', NHL11);
const e = await get('/api/picks');
const bets = (e.evBets || []).filter((b) => b.market === 'ml' && (b.sport === 'nba' || b.sport === 'nhl'));
console.log(`  ${nudged.join(', ')} made bets · ${bets.map((b) => `${b.label} ${b.face ? b.face.logo : '-'}`).join(' · ')}`);
const plain = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\./g, '').toLowerCase();
const espnOf = (sport, name) => LISTS[sport].find((t) => plain(t.displayName) === plain(name));
ok(bets.length === 2 && nudged.every((n, i) => { const s = i ? 'nhl' : 'nba', b = bets.find((x) => x.sport === s); return b && espnOf(s, n) && b.face && b.face.sport === s && b.face.logo === fileOf(espnOf(s, n)); }),
  `each side at DraftKings carries its club's ESPN logo: ${bets.map((b) => `${b.label} ${b.face && b.face.logo}`).join(', ')}`);
ok(!asked.some((u) => u.includes('the-odds-api.com')), 'nothing bought');
ok(/face: \{ sport: 'nba', pid: String\(r\.player_id\)/.test(worker) && /face: \{ sport: 'nfl-espn', pid: qb\.id \}/.test(worker) && /const logo = moneylineLogo\('nfl', r\.pick\)/.test(worker),
  'an NBA under with the player\'s ESPN id, a passing-TD under with the quarterback\'s, an NFL side with its club\'s');
let B;
try {
  const alift = (name) => { const at2 = src.indexOf(`function ${name}(`); let dd = 0;
    for (let i = src.indexOf('{', at2); i < src.length; i++) { if (src[i] === '{') dd++; else if (src[i] === '}' && --dd === 0) return src.slice(at2, i + 1); } };
  const ui = { bank: { amount: null, cap: 5 } };
  B = new Function('esc', 'AM', 'pct0', 'soccerKick', 'PICK_SPORT', 'state', 'shortDay',
    [...['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'faceHtml', 'BOOK_LABEL', 'bkLabel', 'moneyTxt', 'stakeTxt', 'LINK_BOOK', 'STATE_SLOT'].map((n) => lift(n)),
      ...['betLinkHtml', 'legLink', 'booksHtml', 'chkNorm', 'priceCheckSides', 'priceCheckFind', 'priceCheckHitsHtml', 'priceCheckHtml', 'priceCheckText', 'priceSparkHtml', 'evBetsHtml', 'edgeRecordHtml'].map(alift), lift('impPct')].join('\n')
    + '\nreturn { evBetsHtml };')(esc, (o) => (o > 0 ? '+' + o : String(o)), (v) => `${Math.round(v)}%`, (t) => t, { nba: 'NBA', nhl: 'NHL', soccer: 'Soccer', nfl: 'NFL' }, ui, (x) => x);
} catch (err) { console.log(`  FAIL  the bets list lifts out of app.js (${err.message})`); process.exit(1); }
const later = RealDate.parse('2026-11-11T08:30:00Z');
const RD = globalThis.Date; globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [later])); } static now() { return later; } };
const list = B.evBetsHtml({ ...e, evBets: [...(e.evBets || []), { sport: 'soccer', market: 'ml', label: 'AS Roma ML', sub: 'x', commence: '2026-11-12T00:00:00Z', fair: 60, price: 120, book: 'draftkings', ev: 3, stake: 1, betAt: -150 }] });
globalThis.Date = RD;
const rowsHtml = list.split('<li>').slice(1);
ok(rowsHtml.length === (e.evBets || []).length + 1 && rowsHtml.every((h) => /^<div class="tc-leg has-hs"><span class="hs/.test(h)), 'every bet row leads with a face');
ok(bets.every((b) => rowsHtml.some((h) => h.includes(`teamlogos/${b.face.logo}`) && h.includes(esc(b.label)))), 'the NBA and NHL sides with their clubs\' marks');
ok(/<span class="hs hs-team hs-none"[^>]*><span class="hs-mono">AR<\/span><\/span>/.test(rowsHtml.at(-1)), 'a side with no mark: its initials, so the rows line up');

// ---- Track Record's log ----------------------------------------------------------------------------
console.log('\n-- Track Record\'s log --');
const tr = fs.readFileSync(BOARD + '/track-record.js', 'utf8').replace(/\r\n/g, '\n');
// Each row's club, not the player: MLB's photo server gave every player one home-plate graphic on
// Dec 6 (Judge's too, at any size or referrer); the clubs' marks load.
const T = new Function('esc', ((tr.match(/var MLB_TEAM_ID = \{[\s\S]*?\};/) || [''])[0]) + '\n' + lift('rowFace', tr) + '\nreturn { rowFace, MLB_TEAM_ID };')(esc);
const appIds = new Function(lift('MLB_TEAM_ID') + '\nreturn MLB_TEAM_ID;')();
ok(JSON.stringify(T.MLB_TEAM_ID) === JSON.stringify(appIds), `the log's team ids are app.js's (${Object.keys(appIds).length} codes)`);
ok(/^<span class="hs hs-team" aria-hidden="true"><span class="hs-mono">NYY<\/span><img class="hs-img" src="https:\/\/www\.mlbstatic\.com\/team-logos\/147\.svg"/.test(T.rowFace({ player: 'Aaron Judge', team: 'NYY' }))
  && /team-logos\/158\.svg/.test(T.rowFace({ player: null, team: 'MIL' })), 'a batter\'s row and a strikeout row: the club\'s MLB mark, its code under it');
ok(/^<span class="hs hs-team hs-none"[^>]*><span class="hs-mono">XYZ<\/span><\/span>$/.test(T.rowFace({ team: 'XYZ' })) && T.rowFace({ team: '"><x' }) === '' && T.rowFace({ team: null }) === '',
  'a code no table knows: the code alone; no code, or a stray one, nothing');
ok(/'<span class="tr-pick">' \+ rowFace\(r\) \+ '<span>' \+ who/.test(tr) && /addEventListener\('error'[\s\S]{0,200}hs-img[\s\S]{0,120}hs-none/.test(tr) && !/mlb-photos/.test(tr),
  'each log row leads with it; a mark that fails leaves the code; no MLB photo address left');
await get('/api/track-record');                                            // the tables
sq.prepare(`INSERT INTO bpicks (date, game_id, player_id, player, team, market, line, side, price, tier, result) VALUES ('2026-09-20', 'g1', 592450, 'Aaron Judge', 'NYY', 'TB', 1.5, 'Under', -120, '1', 'win')`).run();
sq.prepare("DELETE FROM feed_cache WHERE key = 'track-record:v1'").run();                 // the record built again, as after its hour
const trd = await get('/api/track-record');
const jr = [...(trd.log || []), ...(trd.logAll || [])].find((r) => r.player === 'Aaron Judge');
ok(jr && jr.team === 'NYY' && !('pid' in jr) && /team-logos\/147\.svg/.test(T.rowFace(jr)), `the record's row for Judge: NYY's mark, no id sent (${jr && jr.team})`);

// ---- the CSS ---------------------------------------------------------------------------------------
console.log('\n-- the CSS --');
ok(/\.lgm-opps \.hs\s*\{[^}]*--hs-size:22px/.test(css) && /@media \(max-width:350px\)\s*\{[^@]*\.lgm-opps \.hs\s*\{[^}]*--hs-size:20px/.test(css),
  'the chart\'s marks at 22px, 20px on a 320 phone (18 and 16 until 2026-12-09; the columns measure 22px there)');
ok(/\.lgm-opps \.lgm-tn \.hs:not\(\.hs-none\)\s*\{[^}]*box-shadow:0 0 0 2px var\(--accent\)/.test(css) && /\.lgm-opps \.hs\.hs-none\s*\{[^}]*background:none/.test(css),
  'tonight\'s mark ringed; a code with no mark is plain text');
ok(/\.tf thead th \.hs\s*\{[^}]*--hs-size:28px/.test(css) && /\.tf-o \.hs\s*\{[^}]*--hs-size:20px/.test(css), 'the team form\'s marks: 28px over a column, 20px in Last 5');
ok(/\.tr-pick\s*\{[^}]*display:flex[^}]*justify-content:flex-end/.test(css) && /\.tr-pick \.hs\s*\{[^}]*--hs-size:36px/.test(css),
  'the log\'s mark beside the name at 30px, both at the right of the column as the name was (on a phone they sat apart)');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASS');
process.exit(fail ? 1 : 0);
