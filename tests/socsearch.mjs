// Soccer in /new's Search props (2027-01-02, the owner: "does soccer not have a search tab?" ...
// "make it similar to the NBA's one").
//
// /new listed Search props for the NBA, NHL and NFL only: its Soccer tab had none, and the search
// on Picks skipped soccer, while the live page's Soccer tab has had one since Dec 14. /new now reads
// /api/soccer-props, lays each starter's stat out as an NBA row (chance, last starts over the clubs
// he played, the open row's side, line and game log), saves a line as PrizePicks' number the way
// the live page does (/api/soc-lines, by this device's entries key), and adds soccer to the search
// on Picks. A soccer leg taken from it carries the live page's spec, so the log grades it.
//
// Real payload: production's /api/soccer-props at 11:17 UTC Jan 2 (Genoa at Cagliari posted,
// the rest waiting), tests/fixtures/soccer-props-20270102.json. The functions are lifted out of
// new.html, so the test runs what ships.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const html = fs.readFileSync(path.join(ROOT, 'new.html'), 'utf8');
const feed = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests/fixtures/soccer-props-20270102.json'), 'utf8'));
let fails = 0;
const ok = (c, msg) => { if (c) console.log('ok  ', msg); else { fails++; console.log('FAIL', msg); } };

// Wiring: the feed, the Picks search, the tab's section.
ok(/const SOC_SP_STATS=\["shots","sot","goal_ast","fouls","saves"\];/.test(html) && /saves:"saves",save:"saves",goalie:"saves"/.test(html), 'soccer search stats: shots, SOT, G+A, fouls, goalie saves; "saves" or "goalie" finds the keepers');
ok(/const SOC_EP="\/api\/soccer-props\?expected=1"/.test(html), '/new reads /api/soccer-props with the expected starters, so players show two days out, not only an hour before kickoff');
ok(/if\(k==="soccer"\)\{const X=PX\.soccer/.test(html) && /const ok=k=>k&&\(PROPS_EP\[k\]\|\|k==="soccer"\)&&hasBoard\(k\);/.test(html), 'the Jump bar\'s Search props goes to soccer\'s on the Soccer tab');
ok(/const SP_ALL=\["nba","nhl","nfl","soccer"\]/.test(html), 'the search on Picks covers soccer');
ok(/if\(k==="soccer"\)\{const X=PX\.soccer;if\(!X\|\|!X\.sp\)return \[\];/.test(html), 'propRows builds the soccer rows from that feed');
ok(/if\(r\.k==="soccer"\)return socDetail\(r,side,ln\);/.test(html) && /if\(r\.k==="soccer"\)return socFoot\(r\);/.test(html), 'the open row and the foot line have soccer versions');
ok(/return k==="soccer"\?socWaitHTML\(\):"";/.test(html), 'no lineup yet: the section says when, not nothing');
ok(/fetch\("\/api\/soc-lines",\{method:"POST"/.test(html) && /"x-entry-key":k/.test(html), 'a saved line goes to /api/soc-lines under this device\'s key');
ok(/if\(SOC_SX\.loaded\|\|SX_TEST\)return;SOC_SX\.loaded=true;\s*let k=null;try\{k=SX_LS&&SX_LS\.getItem\(SX_EKEY\)\}catch\(e\)\{\}if\(!k\)return;/.test(html),
  'saved lines are read back only by a device that already holds a key (no key made just to look)');

// Lift the pieces out of new.html.
const lift = (re, name) => { const m = html.match(re); if (!m) { fails++; console.log('FAIL lift', name); return ''; } return m[0]; };
const src = [
  lift(/function nbCdf\(k,mean,phi\)\{[\s\S]*?return Math\.min\(1,s\);\n\}/, 'nbCdf'),
  lift(/const socUnder=.*\n/, 'socUnder'),
  lift(/const socKeyOf=.*\n/, 'socKeyOf'),
  lift(/const SOC_SP_STATS=.*\n/, 'SOC_SP_STATS'),
  lift(/function socRows\(\)\{[\s\S]*?\n return rows;\n\}/, 'socRows'),
  lift(/function socFoot\(r\)\{[\s\S]*?\n\}/, 'socFoot'),
].join('\n');
const NOW = Date.parse('2027-01-02T11:17:39Z');
const env = new Function('PX', 'NOWT', 'sxPT', 'SOC_SX', 'esc', src + '\nreturn {nbCdf,socUnder,socOver,socRows,socFoot};');
const sxPT = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
const SOC_SX = { saved: {}, lines: {}, saving: {}, loaded: false };
const esc = (s) => String(s);
const F = env({ soccer: { sp: feed } }, () => NOW, sxPT, SOC_SX, esc);

// The chance is the worker's: at the app's line it matches the feed's pUnder/pOver on every row.
let worst = 0, n = 0;
for (const m of feed.matches) for (const r of m.rows) {
  if (typeof r.proj !== 'number') continue; n++;
  worst = Math.max(worst, Math.abs(F.socUnder(r.line, r.proj, r.phi) - r.pUnder), Math.abs(F.socOver(r.line, r.proj, r.phi) - r.pOver));
}
// The feed rounds the projection to 0.01 and phi to 0.1, so a low-phi row can drift a few tenths.
ok(n === 100 && worst < 0.35, `chance at the app's line matches the worker's on all ${n} rows, within the feed's rounding (worst gap ${worst.toFixed(2)} pts)`);

// The rows: the posted match's five search stats, one row a player and stat. Fouls drawn and goals
// conceded came out and goalie saves went in on Jan 2 2027 (the owner); passes and dribbles wait for a source.
const rows = F.socRows();
const players = new Set(rows.map((r) => r.pid));
ok(rows.length === 39 && players.size === 20, `Genoa at Cagliari: ${rows.length} lines, ${players.size} players (the five search stats only)`);
ok(rows.every((r) => ['shots', 'sot', 'goal_ast', 'fouls', 'saves'].includes(r.m)), 'no fouls drawn, goals conceded, passes, tackles or clearances');
ok(rows.every((r) => r.key === `soccer:${r.gid}:${r.pid}:${r.m}` && r.k === 'soccer'), 'keys read soccer:match:player:stat, so spRowByKey finds them');
const osm = rows.find((r) => r.name === 'Milutin Osmajic' && r.m === 'fouls');
ok(osm && osm.line === 1.5 && osm.side === 'Under' && Math.round(osm.ch) === 68, `Osmajic fouls: Under 1.5 at 68% (${osm && osm.side} ${osm && osm.line} ${osm && osm.ch.toFixed(1)})`);
ok(osm && osm.last.length === 10 && osm.last.filter((v) => v < 1.5).length === 7 && osm.og.length === 10 && osm.ogid.every((x) => /^\d+$/.test(x)),
  'his last 10 starts come from the match logs, with the clubs he played and their ESPN ids (for the logos)');
ok(osm && osm.tid === '3263' && osm.oid === '2925' && osm.oppName === 'Cagliari', 'his club and the opponent by ESPN id, the opponent by name');
const gk = rows.filter((r) => r.m === 'saves');
const cap = gk.find((r) => r.name === 'Elia Caprile');
ok(gk.length === 2 && cap && cap.line === 3.5 && cap.side === 'Under' && Math.round(cap.ch) === 65 && cap.last.length === 10 && cap.last.filter((v) => v < 3.5).length === 5,
  `goalie saves: both keepers, Caprile Under 3.5 at 65% with his last 10 (${gk.map((r) => r.name).join(', ')})`);
const foot = (m) => rows.find((r) => r.m === m && r.ctx != null && (r.ctx < 0.9 || r.ctx > 1.1));
const fOut = foot('fouls') || foot('shots'), fGk = gk.find((r) => r.ctx != null && (r.ctx < 0.9 || r.ctx > 1.1));
ok(fOut && /allow \d+% (less|more) of it than the league/.test(F.socFoot(fOut)), 'the foot line says what the opponent allows');
ok(!fGk || /give keepers \d+% (fewer|more) saves than the league/.test(F.socFoot(fGk)), `a keeper's says how many saves the opponent gives keepers${fGk ? ` ("${F.socFoot(fGk).replace(/<[^>]+>/g, '')}")` : ' (none out of range here)'}`);

// A saved PrizePicks line moves the row to that number; the chance follows.
SOC_SX.lines[`${osm.gid}:${osm.pid}:fouls`] = 0.5;
const osm2 = F.socRows().find((r) => r.name === 'Milutin Osmajic' && r.m === 'fouls');
ok(osm2.line === 0.5 && osm2.appLine === 1.5 && osm2.side === 'Over' && Math.abs(osm2.ch - F.socOver(0.5, osm2.proj, osm2.phi)) < 1e-9, `at a saved 0.5 the row leans Over, at the chance there (${osm2.side} ${osm2.ch.toFixed(1)})`);
delete SOC_SX.lines[`${osm.gid}:${osm.pid}:fouls`];

// Past kickoff the match leaves the list.
const late = env({ soccer: { sp: feed } }, () => Date.parse('2027-01-02T11:31:00Z'), sxPT, SOC_SX, esc);
ok(late.socRows().length === 0, 'after kickoff no row is left (waiting note instead)');

// A leg from the search carries the live page's spec, so the log grades it from ESPN's box score.
ok(/\.\.\.\(r\.k==="soccer"\?\{spec:\{sport:"soccer",date:sxPT\(new Date\(r\.commence\)\.getTime\(\)\),gamePk:r\.gid,playerId:Number\(r\.pid\),player:r\.name,team:r\.team\|\|null,market:r\.m,side,book:\{line:null,price:null,under:null\},pp:\{line:ln,/.test(html),
  'a soccer leg has the spec the log grades from (gamePk, playerId, market, PrizePicks\' line)');

console.log(fails ? `\n${fails} failed` : '\nall passed');
process.exit(fails ? 1 : 0);
