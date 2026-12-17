// The Picks refresh (2026-12-12, the owner's approved "Picks refresh" board, design/picks-*): the
// page in the board's order, its tokens, and the parts it computes itself.
//   - Hot players (2026-12-17, the owner: match the NBA tab): the NBA tab's runs, five+ games in a row
//     above his own average, soft teams first, with the chance at PrizePicks' number; the top three
//   - Last night: the PrizePicks entry, the moneyline entry and the edge bets, a card each, every leg
//     marked, each entry's units
//   - a row's Chance where a sharp book prices the line, else its Edge (the cushion as a share of
//     the line), never both
//   - the board's colours: no red, green or brown; hits sky blue, misses gray
//
// Read on the live answers of Dec 12, 2026: /api/nba-props at 08:59 UTC (01:00 Pacific, Saturday's
// slate) and /api/picks at 08:42 UTC (Dec 11's results graded).
//
//   node tests/picksrefresh.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css'), html = read('index.html');
const PROPS = JSON.parse(read('tests/fixtures/nbaprops-20261212.json'));
const PICKS = JSON.parse(read('tests/fixtures/picks-20261212.json'));
// /api/nba-pp at 09:58 UTC Dec 17, 2026 (01:58 Pacific): its `hot`, the NBA tab's runs.
const HOT = JSON.parse(read('tests/fixtures/nbapp-hot-20261217.json')).hot;
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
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
  let at = src.indexOf(`  function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`  const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  return closeFrom(src, at, isConst);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// Date held at a moment: Date.now() and new Date() read it.
const clockAt = (iso) => { const t = Date.parse(iso), D = Date; return class extends D { constructor(...a) { super(...(a.length ? a : [t])); } static now() { return t; } }; };

let F;
try {
  F = new Function('state', 'esc', 'Date', 'nbaNick', 'avatarHtml',
    ['PROP_STATS', 'propGames', 'propVals', 'rfNum', 'rfHotRuns', 'nbaHotRead', 'rfHotRunCardHtml', 'rfHotData', 'injOut', 'NBA_HOT_EARLY_THIN', 'NBA_HOT_EARLY_LAND', 'rfHotWhen', 'rfHotHtml', 'oppRowHtml', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'rfHead', 'ptDayOf', 'shortDay', 'shortLeg', 'faceHtml', 'RECAP_ENTRY_MAX',
      'rfAm', 'rfUnits', 'AM', 'rfLastNightHtml', 'rfCushion', 'PP_BREAK_EVEN', 'pct0', 'pickIsTeam', 'rfMeasure',
      // The Hot/Cold switch (2026-12-16, tests/nbacold.mjs): no cold list here, so Hot as it was.
      'COLD_TAG', 'coldPlayers', 'hotColdSw', 'coldLine', 'coldDay', 'coldAllows', 'coldRate', 'rfColdCardHtml', 'NBA_HOT_MK', 'NBA_HOT_ALLOW', 'nbaHotOrd'].map(lift).join('\n')
    + '\nreturn { rfHotRuns, rfHotWhen, rfHotHtml, propVals, rfLastNightHtml, rfMeasure, rfCushion, PP_BREAK_EVEN };');
} catch (e) { console.log(`  FAIL  the refresh lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
const state = { props: { nba: PROPS }, nbaHotPk: HOT, entrySize: 2 };
const nick = (n) => String(n).split(' ').pop();
// A logo or a face as a mark with the name (the faces' own checks are tests/faces.mjs).
const avatar = (o) => `<span class="hs">${esc(o && (o.name || o.team) || '')}</span>`;
const at = (iso) => F(state, esc, clockAt(iso), nick, avatar);

console.log('\n-- 1. Hot players --');
const A = at('2026-12-12T09:00:00Z'), AH = at('2026-12-17T09:58:00Z');
const NOWH = Date.parse('2026-12-17T09:58:00Z');
const hot = AH.rfHotRuns(HOT, NOWH);
console.log('        ' + hot.slice(0, 5).map((x) => `${x.p.name} ${x.m.market} ${x.m.run} in a row v a ${x.m.third} team`).join(' · '));
// Worked out here apart from the page's loop: soft and replayed first, then soft, then the rest, the tab's order within each.
const softOf = (p) => p.markets.filter((m) => m.third === 'soft');
const want = HOT.players.filter((p) => Date.parse(p.commence) > NOWH).map((p, i) => ({ p, i, k: softOf(p).some((m) => m.tested !== false) ? 0 : softOf(p).length ? 1 : 2 }))
  .sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.p.name);
ok(hot.length === HOT.players.length && JSON.stringify(hot.map((x) => x.p.name)) === JSON.stringify(want), `every run the NBA tab lists (${hot.length}), soft teams first: ${want.slice(0, 3).join(', ')}`);
ok(hot.every((x) => x.m.run >= 5 && (softOf(x.p).length ? x.m.third === 'soft' : true)), 'each card his run against a soft team where he has one');
const scoot = hot.find((x) => x.p.name === 'Scoot Henderson');
const H = AH.rfHotHtml(), HT = text(H);
ok(scoot && scoot.m.market === 'reb' && scoot.m.read.rate === 55.9, 'Henderson: rebounds v a soft team, the Under 55.9% over two seasons (the tab\'s own figure)');
const cards = H.split('<div class="rf-hc">').slice(1);
ok(/<section class="rf-sec rf-hot"/.test(H) && cards.length === 3 && /Hot players/.test(HT) && /'Hot: five\+ games in a row above his own average'/.test(lift('rfHotHtml')), 'drawn as three cards, "Hot: five+ games in a row above his own average"');
ok(!/ of 10<\/b>|Over \d/.test(H), 'no "n of 10, Over the line": that read as an Over');
ok(text(cards[0]).includes('Scoot Henderson') && text(cards[0]).includes('Rebounds · 10 in a row above avg') && text(cards[0]).includes('1,019 priced legs over two seasons') && text(cards[0]).includes('~56% Under at PP') && /class="hr-tag"/.test(cards[0]) && text(cards[0]).includes('Under lean · '),
  'Henderson: "~56% Under at PP", the Under lean tagged (it clears 54.2)');
const even = hot.slice(0, 3).find((x) => { const r = x.m.read; return r && r.rate < 54.2; });
ok(!even || text(cards[hot.indexOf(even)]).includes('About even: short of the 54.2% a flex needs'), 'a chance short of a flex says so, untagged');
ok(/A lead, not a pick\. By the time a run shows, PrizePicks' number has usually caught up: the Under is the side that leaned/.test(HT), 'and says the Under is the side that leaned');
ok(/data-action="rf-hot-all" data-side="hot" aria-expanded="false">Show every hot player \(12\) ▾/.test(H), 'the rest behind "Show every hot player (12)"');
const Ho = F({ ...state, rfHotAll: true }, esc, clockAt('2026-12-17T09:58:00Z'), nick, avatar).rfHotHtml();
const untested = hot.find((x) => x.m.tested === false && !softOf(x.p).some((m) => m.tested !== false));
ok(Ho.split('<div class="rf-hc">').length - 1 === 12 && untested && text(Ho).includes('Not replayed on this stat: no side'), `opened: all twelve, an untested stat (${untested && untested.p.name}) with no side`);
ok(!/data-action="leg-add"/.test(H), 'a look, not a pick: no star');
ok(/oppRowHtml\(m\.o10, 'nba'\)/.test(lift('rfHotRunCardHtml')), 'the clubs he played under his last ten');
// The day he plays (2026-12-14, the owner's "add the day they are playing"): each card under his team line.
const T = '(?:1[0-2]|[1-9]):[0-5]\\d\\s?[AP]M';
const whens = [...H.matchAll(/<span class="rf-hw">([^<]*)<\/span>/g)].map((m) => m[1]);
ok(whens.length === 3 && whens.every((w, i) => w === AH.rfHotWhen(hot[i].p.commence) && new RegExp(`^Today ${T}$`).test(w)), `each card says when he plays: ${whens.join(' · ')}`);
const g0 = hot[0].p.commence, d = (h) => new Date(Date.parse(g0) + h * 3600e3).toISOString();
ok(new RegExp(`^Tomorrow ${T}$`).test(AH.rfHotWhen(d(24))) && new RegExp(`^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) ${T}$`).test(AH.rfHotWhen(d(48))) && !/^(Today|Tomorrow)/.test(AH.rfHotWhen(d(48))),
  `a later day by name: ${AH.rfHotWhen(d(24))} · ${AH.rfHotWhen(d(48))}`);
ok(A.rfHotWhen('') === '' && A.rfHotWhen(null) === '', 'no start, nothing said');
ok(/\.rf-hh > div:first-child \.rf-hw \{[^}]*color:var\(--text2\)[^}]*white-space:nowrap/.test(css), 'set apart from the team line, kept on one line');
ok(AH.rfHotRuns(HOT, Date.parse('2026-12-18T03:00:00Z')).length === 0, 'once the games have started, nobody');
ok(AH.rfHotRuns({ ...HOT, ready: false }, NOWH).length === 0 && F({ props: {} }, esc, clockAt('2026-12-17T09:58:00Z'), nick, avatar).rfHotHtml() === '', 'and no section before the runs are in');
ok(/const nbaHot = state\.sport === 'picks' && \(!state\.nbaHotPkAt \|\| Date\.now\(\) - state\.nbaHotPkAt > 300e3\) \? fetchJson\('\/api\/nba-pp'\)/.test(src) && /if \(pp && pp\.hot\) \{ state\.nbaHotPk = pp\.hot;/.test(src), 'Picks reads /api/nba-pp every five minutes, the NBA tab\'s read fills the same copy');

console.log('\n-- 2. Last night --');
const ln = A.rfLastNightHtml(PICKS.record.history, PICKS.edgeRecord, false), lt = text(ln);
console.log('        ' + lt.slice(0, 260));
ok(/Last night · Dec 11/.test(lt), 'dated Dec 11');
ok(/PrizePicks entry 3 of 3 landed/.test(lt) && /Moneyline entry 2 of 2 landed/.test(lt), 'the PrizePicks entry 3 of 3, the moneyline entry 2 of 2');
ok(/2 Power \+2\.00u/.test(lt) && /3 Flex as 2 \+2\.00u/.test(lt), 'each entry\'s units: the 2 Power +2u, the 3 Flex played as a 2 +2u');
ok((ln.match(/rf-mk rf-mk-h/g) || []).length === 5 && (ln.match(/rf-mk rf-mk-v/g) || []).length === 1 && !/rf-mk-m/.test(ln), 'five ✓ and the void, no ✗');
ok(/class="rf-sec rf-ln pk-pod"/.test(ln) && /data-action="pod-min"/.test(ln), 'Minimize folds it as before (pod-min)');
const lmin = A.rfLastNightHtml(PICKS.record.history, PICKS.edgeRecord, true);
ok(/rf-ln pk-pod min/.test(lmin) && /\.rf-ln\.min \.rf-lls, \.rf-ln\.min \.rf-ucs/.test(css), 'minimized, the counts alone');
const none = at('2027-03-01T20:00:00Z').rfLastNightHtml(PICKS.record.history, PICKS.edgeRecord, false);
ok(/once they are graded, after midnight PT/.test(none) && !/rf-lc/.test(none), 'a night not in the record says when it comes');

console.log('\n-- 3. Chance or Edge --');
const sharpLeg = { title: 'A Under 1.5 REB', p: 63, pIsSharp: true, proj: 1.1, spec: { side: 'Under', pp: { line: 1.5 } } };
const modelLeg = { title: 'B Over 0.5 BLK', p: 67, proj: 1.2, spec: { side: 'Over', pp: { line: 0.5 } } };
const m1 = A.rfMeasure(sharpLeg), m2 = A.rfMeasure(modelLeg);
ok(m1.lbl === 'Chance' && m1.big === '63%' && m1.up, 'a sharp-priced line: its chance, sky blue 5.3 over the 2-pick Power\'s 57.7%');
ok(m2.lbl === 'Edge' && m2.big === '+140%', 'a line no sharp book prices: its edge, 0.7 over a 0.5 line');
ok(A.rfCushion(sharpLeg).c === 0.4 && A.rfCushion({ ...sharpLeg, proj: 1.8 }).c === -0.3, 'the cushion is on the pick\'s side, negative the wrong way');

console.log('\n-- 4. the page --');
const rp = lift('renderPicks');
ok(/grid\.innerHTML = rfTopHtml\(games, game, nAll\) \+ mlbUnreadHtml\(d\) \+ night \+ bestSec \+ legsCols \+ rfHotHtml\(\) \+ mlSec \+ rfEdgeHtml\(d\) \+ rfRecordHtml\(hist\);/.test(rp),
  'the board\'s order: title, Last night, best leg, legs, Hot players, Moneylines, edge bets, record');
ok(!/legView|leg-sport|bankHtml|siteCard|socBestStripHtml|trendLookHtml|pk-rules/.test(rp), 'none of what the board left off');
ok(/const PICK_JUMPS = \[\['\.rf-ln', 'Last night', 'rec'\], \['\.rf-bsec', 'Best leg', 'legs'\], \['\.rf-legs', 'Legs', 'legs'\], \['\.rf-hot', 'Hot players', 'hot'\],\n\s+\['\.rf-mls', 'Moneylines', 'ml'\], \['\.rf-edge', 'Edge bets', 'price'\], \['\.rf-rec', 'Record', 'rec'\]\];/.test(src), 'the jump menu, one a section');
// The owner, Dec 12: the board's shorter footer was placeholder text. Every sentence of the live one stays,
// word for word, set in the board's style (a top border, 13px, --flag, line-height 1.6).
const foot = (html.match(/<footer>([\s\S]*?)<\/footer>/) || [])[1] || '';
ok(foot.includes('Aimplified is a sports analytics and entertainment product. Nothing here is gambling advice. Projections are model outputs with stated uncertainty — respect the intervals. 21+ where applicable. If you or someone you know has a gambling problem, call 1-800-GAMBLER.')
  && /is not affiliated with, endorsed by, or licensed by the NBA, the NHL, the NFL, MLB, any soccer league or federation, any team, PrizePicks or any sportsbook\./.test(foot)
  && /© 2026 Aimplified · Data: /.test(foot) && ['Methodology', 'Terms &amp; Disclaimer', 'Privacy', 'Responsible Play'].every((w) => foot.includes(w)), 'the live footer, every sentence');
ok(/footer \{ border-top-color:var\(--headerRule\); margin-top:56px; font-size:13px; line-height:1\.6; color:var\(--flag\); \}/.test(css) && /--flag:#8a93a3;/.test(css) && /--flag:#6b7383;/.test(css), 'in the board\'s style: 13px, #8A93A3 (light #6B7383), line-height 1.6');

console.log('\n-- 5. the board\'s colours --');
const dark = (css.match(/:root[^{]*\{([\s\S]*?)\n\}/) || [])[1] || '', light = (css.match(/\[data-theme="light"\] \{([\s\S]*?)\n\}/) || [])[1] || '';
ok(/--card:#121824;/.test(dark) && /--border:#222B3A;/.test(dark) && /--field:#0a0d12;/.test(dark) && /--accent:#ffb020;/.test(dark), 'dark: card #121824, border #222B3A, page #0A0D12, amber #FFB020');
ok(/--mono:'JetBrains Mono'/.test(css) && /family=JetBrains\+Mono/.test(html) && !/IBM\+Plex\+Mono/.test(html), 'JetBrains Mono for the numbers');
ok(/--accent:#12161D;/.test(light) && /--accentFill:#F5A400;/.test(light) && /--onAccent:#12161D;/.test(light) && !/#8a610a/i.test(light.replace(/\/\*[\s\S]*?\*\//g, '')), 'light: gold a #F5A400 fill with dark text, no brown');
const rf = css.slice(css.indexOf('/* The Picks refresh (2026-12-12'));
ok(!/--positive|--danger|--neg\b|--pos\b|#e5484d|#30a46c/i.test(rf), 'no red and no green in the refresh\'s styles');
ok(/\.rf-cell\.h b \{ color:var\(--hit\); \}/.test(rf) && /\.rf-sq i \{[^}]*background:var\(--miss\);/.test(rf), 'hits sky blue, misses gray');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
