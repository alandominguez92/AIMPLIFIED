// Top legs get the Hot cards' line (2026-12-28, the owner, over a Hot card's "Minutes 23.5 → 24 (up 0.5) ·
// Warriors allow the 11th most pts+ast": "For the top legs let's also add this. Can we do something similar
// to the NFL and also the NHL"). What has to hold:
//   - the worker ranks what each club allows a game, stat by stat, from the same box rows as the props
//     form (1 = the most), combined stats as their parts added up, clubs with under 3 games left out
//   - it is saved with the NBA's, NHL's and NFL's form and passed on the props board as `allow`
//   - the NHL's form carries ice time over ten games beside the last five's (mw), as the NBA's minutes do
//   - the page's prop legs say it under their last ten in the Hot cards' words: minutes (NBA), ice time
//     (NHL), none for the NFL, whose box scores have no minutes; then the opponent's rank
//
// Real data: every NBA box row to Nov 1 (nba-box-league-to-20261101.json).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.join(import.meta.dirname, '..');
let fail = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FAIL'}  ${m}`); if (!c) fail++; };
const lifter = (code) => (name) => {
  const at = code.indexOf(`function ${name}(`);
  if (at < 0) throw new Error(`no ${name}`);
  let d = 0;
  for (let i = at; i < code.length; i++) {
    const c = code[i];
    if ('{(['.includes(c)) d++;
    else if ('})]'.includes(c)) { d--; if (c === '}' && d === 0) return code.slice(at, i + 1); }
  }
  throw new Error(`could not close ${name}`);
};

console.log('-- the worker: what each club allows --');
const wsrc = fs.readFileSync(path.join(ROOT, 'worker.js'), 'utf8').replace(/\r\n/g, '\n');
let W = null;
try { W = new Function(['ppPropOpps', 'ppPropAllow'].map(lifter(wsrc)).join('\n') + '\nreturn { ppPropAllow };')(); }
catch (e) { ok(false, `the ranking lifts out of worker.js (${e.message})`); }
if (W) {
  const L = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'nba-box-league-to-20261101.json'), 'utf8'));
  const rows = L.rows.map(([gi, pi, team, min, pts, reb, ast, threes]) => ({ game_id: L.games[gi][0], date: L.games[gi][1], player_id: L.players[pi][0], team, min, pts, reb, ast, threes }));
  const a = W.ppPropAllow(rows, { cols: ['pts', 'reb', 'ast', 'threes'], sums: { pts_ast: ['pts', 'ast'] } });
  ok(a && a.pts && a.pts.of === 30, 'all 30 NBA clubs ranked on points');
  const pos = a ? Object.values(a.pts.t).sort((x, y) => x - y) : [];
  ok(pos.length === 30 && pos.every((v, i) => v === i + 1), 'each rank 1 to 30 once');
  const per = (team, st) => { const g = new Set(rows.filter((r) => r.team === team).map((r) => r.game_id)); let t = 0; for (const r of rows) if (g.has(r.game_id) && r.team !== team) t += st.reduce((s, k) => s + (r[k] || 0), 0); return t / g.size; };
  const by = (st, parts) => Object.keys(a[st].t).sort((x, y) => a[st].t[x] - a[st].t[y]).map((t) => per(t, parts));
  const ptsOrder = by('pts', ['pts']);
  ok(ptsOrder.every((v, i) => i === 0 || v <= ptsOrder[i - 1] + 1e-9), `1 = the most a game (CHI ${ptsOrder[0].toFixed(1)} to Nov 1), 30 the fewest (${ptsOrder[29].toFixed(1)})`);
  const pa = by('pts_ast', ['pts', 'ast']);
  ok(a.pts_ast && pa.every((v, i) => i === 0 || v <= pa[i - 1] + 1e-9), 'pts+ast: points and assists added up, ranked the same way');
  const few = W.ppPropAllow(rows.filter((r) => r.date <= '2026-10-23'), { cols: ['pts'], sums: {} });
  ok(few === null || Object.values(few).every((x) => x.of >= 8), 'clubs under 3 games are left out, and a stat under 8 clubs is not ranked');
}
ok(/minTrend: true/.test(wsrc) && /c\.minTrend \? ppPropMinutes\(last, 0, null\)/.test(wsrc), "the NHL's form carries ice time over ten games beside the last five's");
ok((wsrc.match(/players, allow: /g) || []).length === 3, "saved with the NBA's, NHL's and NFL's form");
// Over the whole season, as the Hot cards rank (2026-12-29, the owner: "Lakers allow the 14th most 3's" on a Hot
// card and "6th fewest" on a Top leg; both were right, over the season and over the form's 45 days).
ok(/FROM nba_box\s+WHERE date >= \? AND season_type IN \(2,3\) AND dnp = 0`\)\.bind\(NBA_SEASON_FROM\)[\s\S]{0,200}allow: ppPropAllow\(season, c\)/.test(wsrc), "the NBA's ranks are over the season, not the form's 45 days");
ok(/FROM nhl_box WHERE date >= \?'\)\.bind\(NHL_SEASON_FROM\)/.test(wsrc) && /FROM nhl_goalie_box WHERE date >= \?'\)\.bind\(NHL_SEASON_FROM\)/.test(wsrc), "the NHL's too, goalies' saves with them");
ok(/if \(form\.present && form\.data && form\.data\.allow\) out\.allow = form\.data\.allow;/.test(wsrc), 'passed on the props board as allow');
ok(/const PP_PROP_FORM_V = 6;/.test(wsrc), 'forms saved before are built again');

console.log('-- the page: the line under a prop leg --');
const html = fs.readFileSync(path.join(ROOT, 'new.html'), 'utf8').replace(/\r\n/g, '\n');
const grab = (start, end) => { const a = html.indexOf(start), b = html.indexOf(end, a); return a < 0 || b < 0 ? '' : html.slice(a, b); };
const src = ['const HC_MK=', 'const HC_ALLOW=', 'const HC_ALLOW_SP='].map((k) => grab(k, '\n') ).join('\n') + '\n'
  + grab('const HC_ALLOW_SP={', '};\n') + '};\n' + grab('function hcAllow(', '\n}\n') + '\n}\n' + grab('function hcMins(', '\n}\n') + '\n}\n'
  + grab('const n1=', '\n') + '\n' + grab('const hcNick=', '\n') + '\n' + grab('function propFootParts(', 'function l10HTML(');
let F = null;
try { F = new Function('mkl', 'ordn', src.replace(/^const HC_ALLOW_SP=\{\n?$/m, '') + '\nconst hcLately = () => ""; // the recent rank (tests/topfoot.mjs)\nreturn propFoot;')((m) => ({ pass_td: 'Pass TDs', ast: 'AST', pts_ast: 'Pts+Ast' }[m] || m), (n) => n + (['th', 'st', 'nd', 'rd'][(n % 100 - 20) % 10] || ['th', 'st', 'nd', 'rd'][n % 100] || 'th')); }
catch (e) { ok(false, `the line lifts out of new.html (${e.message})`); }
if (F) {
  ok(F({ sport: 'nba', m: 'pts_ast', mt: [23.5, 24], al: { pos: 11, of: 30 }, oppName: 'Golden State Warriors' }) === 'Minutes 23.5 \u2192 24 (up 0.5) \u00B7 Warriors allow the 11th most pts+ast', 'NBA: "Minutes 23.5 \u2192 24 (up 0.5) \u00B7 Warriors allow the 11th most pts+ast", as the Hot card');
  ok(F({ sport: 'nhl', m: 'ast', mt: [18.2, 20.1], al: { pos: 30, of: 32 }, oppName: 'Toronto Maple Leafs' }) === 'Ice time 18.2 \u2192 20.1 (up 1.9) \u00B7 Maple Leafs allow the 3rd fewest assists', 'NHL: ice time, then "allow the 3rd fewest assists"');
  ok(F({ sport: 'nfl', m: 'pass_td', mt: null, al: { pos: 4, of: 32 }, oppName: 'Detroit Lions' }) === 'Lions allow the 4th most passing TDs', 'NFL: the opponent only');
  ok(F({ sport: 'nba', m: 'pts', mt: null, al: null }) === '', 'nothing known: no line');
}
ok(/\+\(ft\?`<p class="hcf pft">\$\{esc\(ft\)\}<\/p>`:""\)\}/.test(html), 'drawn under the last ten on every prop leg (Top legs rows, cards and the best leg)');
ok(/if\(PF\.mt\)F\.push\(\[x\.sport==="nhl"\?"Ice time":"Minutes"/.test(html) && /if\(PF\.al\)F\.push\(\["Opponent",esc\(PF\.al\)\]\)/.test(html), 'the opened Top legs row: the Minutes (Ice time) row shows the move, and an Opponent row');
ok(/al:P&&pr&&pr\.allow&&pr\.allow\[m\]\?\{pos:pr\.allow\[m\]\.t\[home\?G\.awayAb:G\.homeAb\]/.test(html), "tonight's opponent's rank, read from the board");

console.log(fail ? `\n${fail} FAILED` : '\nall passed');
process.exit(fail ? 1 : 0);
