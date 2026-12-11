// For and Against (2026-12-01, the design review's step 4): an open leg card sorts the facts it
// already has into two short lists, each by the way it leans at the entry size picked, in place of
// the tiles and of the tags that leaned. Nothing new is predicted. What has to hold:
//   - each fact by its lean, on the margins the big % and the rate boxes use: how legs like it have
//     landed against the entry's break-even (right at it is for it; a record not yet proven, or
//     none, is against it); a moneyline's chance against what its price needs; the sharp books'
//     chance and the model's where either isn't the chance shown, each read as the big % is (more
//     than a point over the entry's break-even for it, more than a point short against it, within
//     a point a plain tag, no side), one line where both lean one way;
//     his last ten and his season at the line, one line where both lean one way, none for a window
//     within a point of the bar or under five games; the projection against the line; the chance
//     since the leg joined the list; NBA minutes 4 or more off his usual; PrizePicks' line against
//     the books'; a kind held off Picks
//   - each fact once: open, the leaning tags move into the lists; folded (Simple), they stay tags
//     and no lists are drawn
//   - injuries, goalies, an old line read and a second leg from one game stay tags, open or not:
//     risks to check and context, never a side
//   - the tiles are gone; what the chance shown is (the sharp tile's note) is the big number's title
//   - side by side where there is room, For above Against on a phone (520px and under); the heads
//     and the bullets sky blue for and gray against (teal and coral until 2026-12-11, the owner's
//     canvas redesign)
//
// Read on recorded payloads: Picks on Nov 16 at 09:10 UTC (picks-20261116-0040.json: Jabari Smith
// Jr's blocks More, Derik Queen's rebounds Less, the Nuggets at -420, Iceland's moneyline up 4,
// Jacoby Brissett's passing TDs) and Nov 15 at 06:02 UTC (picks-20261114-2200.json: Matthew
// Tkachuk's assists More against Dallas, Deshaun Watson's passing TDs, the Jaguars); the Heat's
// moneyline down 4 on Nov 10 and the Celtics' at -480 on Nov 4; Tkachuk's game log recorded Nov 30
// (nhl-gamelog-20261130.json), cut where it stood on Nov 1, 15 and 22 and built into his rates by
// the worker's own code; the NBA tab's feed on Nov 15 and 16 with the minutes the props board had
// on Nov 8 (no recorded day has a leg and a player 4 minutes off his usual, so tests/nbacards.mjs
// pairs them too); the NHL tab's feed on Nov 15, Brock Boeser's points More held off Picks.
//
//   node tests/legcase.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const fx = (f) => JSON.parse(read(`tests/fixtures/${f}`));
const src = read('app.js').replace('const fold = !compact && !PICK_OPEN.has(lg.id);', 'const fold = false; // read opened on Why (pickrows.mjs has the fold)'), css = read('style.css'), wsrc = read('worker.js');
const D = fx('picks-20261116-0040.json'), D14 = fx('picks-20261114-2200.json');
const D10 = fx('picks-20261110.json'), D4 = fx('picks-pool-teams-20261104.json'), DJ = fx('picks-20261114-0004.json');
const TK = fx('nhl-gamelog-20261130.json').logs['8479314'];
const PP15 = fx('nba-pp-20261115.json'), PP16 = fx('nba-pp-20261116.json'), BOARD8 = fx('nba-props-board-20261108.json');
const NHL15 = fx('nhl-pp-20261115.json');
const RealDate = Date;
let NOW = RealDate.parse(D.asOf);
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
// The text from `at` to the bracket that closes what it opens.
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
  const out = closeFrom(src, at, isConst);
  if (!out) throw new Error(`could not close ${name}`);
  return out;
}
const have = (n) => src.includes(`function ${n}(`) || src.includes(`const ${n} =`);
const names = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'mlStakeTitle', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK',
  'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'legLastTenHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml',
  'propData', 'propGames', 'propVals', 'propTrend', 'MARKET_SHORT', 'NBA_MK', 'nbaPpLeg', 'ppMovedTag', 'ppLineTags', 'ppBookLine', 'sharpBooksText', 'injOut', 'NBA_SHARP_BOOKS', 'sharpAtLine', 'PP_LINE_MARKETS', 'nbaLegAtLine',
  'NBA_BANDS', 'NBA_BAND_MIN', 'nbaModelBit', 'nbaNick', 'NBA_SHARP_BANDS', 'NBA_PROVEN_N', 'nbaUnderRecord', 'nbaGameSub', 'nbaBookChip', 'nbaUnderCardLeg',
  'NHL_MK', 'PP_MORE_MIN', 'ppMoreP', 'ppMoreMk', 'ppMoreLeg', 'ppMoreTop', 'ppMoreLineHtml', 'nhlNick', 'NHL_PROVEN_N', 'nhlMoreRecord', 'nhlTrend', 'nhlGoaliesOf', 'nhlMoreCardLeg'].filter(have);
const state = { slip: {} };
let F;
try {
  // The page's own esc: it writes an apostrophe as &#39;.
  const esc = new Function(`${lift('esc')}\nreturn esc;`)();
  F = new Function('state', 'esc', names.map(lift).join('\n')
    + `\nreturn { legCardHtml, PICK_OPEN, pickLeg, pct0, nbaUnderCardLeg, nbaLegAtLine, nhlMoreCardLeg, nhlMoreRecord,
      legCase: typeof legCase === 'function' ? legCase : null };`)(state, esc);
} catch (e) { console.log(`  FAIL  the card lifts out of app.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
// His season as the worker builds it: the log kept as nhlGameLog keeps it, then trendOf.
const wcst = (name) => { const at = wsrc.indexOf(`const ${name} =`); if (at < 0) throw new Error(`worker.js has no ${name}`); return wsrc.slice(at, wsrc.indexOf(';\n', at) + 1); };
const wfn = (name) => { const at = wsrc.indexOf(`function ${name}(`); if (at < 0) throw new Error(`worker.js has no ${name}`);
  let dd = 0; for (let i = wsrc.indexOf(') {', at) + 2; i < wsrc.length; i++) { if (wsrc[i] === '{') dd++; else if (wsrc[i] === '}' && --dd === 0) return wsrc.slice(at, i + 1); } return null; };
const keptLine = (/const games = \(j\.gameLog \|\| \[\]\)\.map\(\(g\) => \(\{[^\n]*\}\)\);/.exec(wsrc) || [])[0];
let W;
try {
  if (!keptLine) throw new Error('nhlGameLog no longer keeps the log as it did');
  W = new Function([...['TREND_N', 'NHL_LOG_STAT', 'trendGames', 'nhlGamesOf'].map(wcst), wfn('trendOf')].join('\n')
    + `\nreturn { trendOf, nhlGamesOf, kept: (j) => { ${keptLine} return games; } };`)();
} catch (e) { console.log(`  FAIL  the trends lift out of worker.js (${e.message})`); console.log('\n1 FAILED'); process.exit(1); }
const at = (size, f) => { state.entrySize = size; try { return f(); } finally { delete state.entrySize; } };
const plain = (h) => String(h).replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
// What legCase says of a leg: "+ " a line for it, "- " against, as read.
const caseLines = (x) => { if (!F.legCase) return []; const { pro, con } = F.legCase(x); return [...pro.map((i) => `+ ${plain(i.html)}`), ...con.map((i) => `- ${plain(i.html)}`)]; };
const keysOf = (x) => { if (!F.legCase) return ''; const { pro, con } = F.legCase(x); return `${pro.map((i) => i.key).join(',')} / ${con.map((i) => i.key).join(',')}`; };
const lineOf = (x, re) => caseLines(x).find((l) => re.test(l)) || '';
// The same, off the card's HTML.
const caseOf = (h) => { const a = h.indexOf('<div class="lc-case">'); if (a < 0) return [];
  const ag = h.indexOf('<div class="lc-against">', a), end = h.indexOf('</div></div>', ag);
  const lis = (s) => [...s.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/g)].map((m) => plain(m[1]));
  return [...lis(h.slice(a, ag)).map((t) => `+ ${t}`), ...lis(h.slice(ag, end)).map((t) => `- ${t}`)]; };
const tagsOf = (h) => plain(((/<span class="lc-tags">([\s\S]*?)<\/span><\/div><div class="lc-p">/.exec(h) || [])[1] || '').replace(/<\/span>/g, ' | '));
const bigTitle = (h) => plain((/<b class="lc-pct[^"]*"(?: title="([^"]*)")?>/.exec(h) || [])[1] || '');
const card = (x, compact = false, ctx) => F.legCardHtml(x, compact, '', false, ctx);
const all = (d) => [...(d.legs || []), ...(d.ppPool || []), ...(d.mlPool || [])];
const legIn = (d, t) => all(d).find((x) => x.title === t);
const jabari = legIn(D, 'Jabari Smith Jr Over 0.5 BLK'), queen = legIn(D, 'Derik Queen Under 6 REB'), nuggets = legIn(D, 'Nuggets ML');
const iceland = all(D).find((x) => /^Iceland/.test(x.title)), brissett = all(D).find((x) => /Brissett/.test(x.title));
const tkachuk = legIn(D14, 'Matthew Tkachuk Over 0.5 AST'), watson = legIn(D14, 'Deshaun Watson Under 1.5 Pass TDs'), jaguars = legIn(D14, 'Jaguars ML');
const heat = legIn(D10, 'Heat ML'), celtics = legIn(D4, 'Celtics ML');
const show = (who, x) => console.log(`        ${who}: ${caseLines(x).join(' | ')}`);

console.log('-- 1. legs like it, against what the entry needs a leg --');
show('Jabari', jabari);
ok(keysOf(jabari) === 'record,rates,proj / price' && lineOf(jabari, /Legs like this/) === "+ Legs like this landed 60% (47 of 78), 2.6 over a 2-pick Power's 57.7%. Since the rule (Oct 27): 31 of 55 (56%)",
  "Jabari's blocks More: 60% (47 of 78) is 2.6 over a 2-pick Power's 57.7, for it, first; its count since the rule changed, as the record line had it");
const qAt = [2, 3, 4, 5, 6].map((n) => at(n, () => lineOf(queen, /Legs like this/)));
console.log(`        Queen at 2 to 6: ${qAt.map((l) => l.replace(/^. Legs like this landed 53% \(102 of 194\), /, '')).join(' | ')}`);
ok(qAt.join(' | ') === ["5.1 short of a 2-pick Power's 57.7%", "5.1 short of a 3-pick Flex's 57.7%", "2.4 short of a 4-pick Flex's 55%", "1.7 short of a 5-pick Flex's 54.3%", "1.6 short of a 6-pick Flex's 54.2%"]
  .map((t) => `- Legs like this landed 53% (102 of 194), ${t}`).join(' | '), "Queen's 52.6 is short of every size's bar, by what each needs: against it at all five");
const tk = (n) => at(n, () => lineOf(tkachuk, /Legs like this/));
console.log(`        Tkachuk at 2, 5, 6: ${tk(2)} | ${tk(5)} | ${tk(6)}`);
ok(tkachuk.record.hit === 136 && tkachuk.record.n === 251 && tk(2) === "- Legs like this landed 54% (136 of 251), 3.5 short of a 2-pick Power's 57.7%"
  && tk(5) === "- Legs like this landed 54% (136 of 251), 0.1 short of a 5-pick Flex's 54.3%" && tk(6) === "+ Legs like this landed 54% (136 of 251), right at a 6-pick Flex's 54.2%",
  "the size sets the side: the NHL Mores' 54.2 (136 of 251) is 3.5 short of a 2-pick Power, 0.1 short of a 5-Flex, and right at a 6-Flex's 54.2, for it");
show('Jaguars', jaguars);
ok(!jaguars.record.proven && lineOf(jaguars, /legs like this/i) === '- Only 21 legs like this graded so far, 17 landed',
  "a record not yet proven is against it by its count, however it has gone (the NFL moneylines' 17 of 21)");
ok(lineOf({ ...jaguars, record: null }, /legs like this/i) === '- No legs like this graded yet', 'no record at all (the worker sends null): against it');

console.log('\n-- 2. the price --');
show('Nuggets', nuggets);
ok(lineOf(nuggets, /price needs/) === '- 1.3 points short of the 80.8% its -420 price needs', "the Nuggets' 79.5 against the 80.8% -420 needs: 1.3 short, against it");
show('Celtics', celtics);
const cel = F.legCase ? F.legCase(celtics).pro.find((i) => i.key === 'price') : null;
ok(lineOf(celtics, /price needs/) === '+ 0.2 points over the 82.8% its -480 price needs' && !!cel
  && cel.attrs === ' title="The stake is sized on 82.2%: the 83% shown, brought toward how legs like it have landed"',
  "the Celtics' 83 against the 82.8% -480 needs (Nov 4): 0.2 over, for it, with the stake's own chance on hover, as the tile had it");
ok(lineOf(nuggets, /price needs/) && F.legCase && F.legCase(nuggets).con.find((i) => i.key === 'price').attrs === '', "the Nuggets' stake is sized on the chance shown (79.5): no title");
show('Queen', queen);
ok(lineOf(queen, /Sharp books/) === '- Sharp books 45%, model 51%: both short of 57.7%' && !caseLines(queen).some((l) => /^. Model/.test(l)),
  "Queen's rebounds Less: the sharp books' 44.5 and the model's 50.6 both well short of a 2-pick Power's 57.7, one line against it");
ok(lineOf(jabari, /sharp/i) === "- No sharp book prices 0.5, so the 62% is the model's alone", "Jabari's blocks More, no sharp book at 0.5: against it, the chance the model's alone");
show('Brissett', brissett);
ok(!caseLines(brissett).some((l) => /[Ss]harp|[Mm]odel/.test(l)) && /^The sharp books' chance at the line shown, de-vigged\. /.test(bigTitle(card(brissett))),
  "Brissett's passing TDs: the chance shown is the sharp books' own, so no price line; the big number's title says whose it is");
// The NBA tab's unders lead with the sharp books' chance (pIsSharp); the model's is the tab's own bit.
state.nbaPp = PP16;
const nb16 = (who, mk) => { const r = PP16.legs.find((l) => l.player === who && l.market === mk); return r ? F.nbaUnderCardLeg(r, PP16.record || {}) : null; };
const dos = nb16('Ayo Dosunmu', 'ast'), george = nb16('Paul George', 'stl');
show('Dosunmu', dos);
const dosPrice = F.legCase ? F.legCase(dos).pro.find((i) => i.key === 'price') : null;
ok(dos && dos.pIsSharp && dos.p === dos.sharp && lineOf(dos, /Model/) === '+ Model 61% (its 60-65% landed 52%): over 57.7%' && !caseLines(dos).some((l) => /Sharp books/.test(l))
  && !!dosPrice && /<span class="tc-model" title="[^"]*Its graded legs at 60-65% landed 195 of 374">Model <b>61%<\/b> \(its 60-65% landed 52%\)<\/span>: over 57\.7%$/.test(dosPrice.html),
  "Dosunmu's assists Under on the NBA tab: the big number is the sharp books' 52.6, not said again; the model's 60.8 is 3.1 over 57.7, for it, its count on hover");
show('George', george);
ok(lineOf(george, /Model/) === '- Model 49% (its under 55% landed 51%): short of 57.7%' && !caseLines(george).some((l) => /Sharp books/.test(l)),
  "George's steals Under: the model's 49 against it; his sharp 57 is the big number");
// Within a point of the bar a chance leans neither way, as the big % is plain there: Kyshawn George's
// rebounds model at 57.6 is left out of a 2-pick Power's lists and for a 6-Flex (54.2); Jabari Smith
// Jr's at 55.3 is against the first and for the second.
const kg = nb16('Kyshawn George', 'reb'), jr = nb16('Jabari Smith Jr', 'reb');
for (const [who, x] of [['K. George', kg], ['Jabari reb', jr]]) console.log(`        ${who}, models at 2 and 6: ${lineOf(x, /Model/) || 'none'} | ${at(6, () => lineOf(x, /Model/)) || 'none'}`);
ok(kg && kg.modelP === 57.6 && !caseLines(kg).some((l) => /Model/.test(l)) && at(6, () => lineOf(kg, /Model/)) === '+ Model 58% (its 55-60% landed 51%): over 54.2%'
  && /^- Model 55% \(its 55-60% landed 51%\): short of 57\.7%$/.test(lineOf(jr, /Model/)) && at(6, () => lineOf(jr, /Model/)) === '+ Model 55% (its 55-60% landed 51%): over 54.2%',
  "the size moves a model's chance across the bar: Kyshawn George's 57.6 within a point of 57.7 (no line), 3.4 over 54.2; Jabari Smith Jr's 55.3 short of one, over the other");
// Within a point it is a plain tag on the open card, no side, so the card still has it: the tab's own
// bit for Kyshawn George at a 2-pick Power (at a 6-Flex a line in For and no tag); a Picks leg's
// sharp books with the bar on hover (Queen's moved to 57.2: her model's 50.6 stays a line against).
// Folded, there are no lists and no such tag.
const kgH = card(kg), kgH6 = at(6, () => card(kg)), q57 = { ...queen, sharp: 57.2 }, q57H = card(q57);
console.log(`        tags: K. George at 2: ${tagsOf(kgH)} || at 6: ${tagsOf(kgH6)} || Queen, sharp 57.2: ${tagsOf(q57H)}`);
ok(!!F.legCase && /<span class="tc-model" title="[^"]*Its graded legs at 55-60% landed \d+ of \d+">model 58% \(its 55-60% landed 51%\)<\/span>/.test(kgH.split('<div class="lc-p">')[0])
  && !caseOf(kgH).some((l) => /[Mm]odel/.test(l)) && !/tc-model/.test(kgH6.split('<div class="lc-p">')[0]) && caseOf(kgH6).includes('+ Model 58% (its 55-60% landed 51%): over 54.2%')
  && !/tc-model/.test(card(kg, true)),
  "Kyshawn George's 57.6: the tab's bit among the tags at a 2-pick Power, a line in For at a 6-Flex; folded, neither");
ok(/<span class="pk-asof" title="Within a point of the 57\.7% a 2-pick Power needs a leg: neither for nor against">sharp books 57%<\/span>/.test(q57H)
  && caseOf(q57H).includes('- Model 51%: short of 57.7%') && !caseOf(q57H).some((l) => /Sharp books/.test(l))
  && !/sharp books 57%/.test(card(q57, true)) && at(6, () => caseOf(card(q57))).includes('+ Sharp books 57%: over 54.2%'),
  "a sharp 57.2 against 57.7: a plain tag with the bar on hover, the model's line against alone; at a 6-Flex, 3 over 54.2, a line in For");
ok(!!F.legCase && !caseLines(nuggets).some((l) => /Sharp books|Model|No sharp/.test(l)), 'a moneyline has no sharp-or-model line: its price says it');

console.log('\n-- 3. his last ten and his season at the line --');
// The log as the worker keeps it (nhlGameLog), then his assists at 0.5 as trendOf builds them, the
// games before each date: Nov 1, Nov 15 (what Picks had the night of Nov 14) and Nov 22.
const keptTk = W.kept(TK);
const tkBy = (cut) => ({ ...tkachuk, trend: W.trendOf(W.nhlGamesOf(keptTk.filter((g) => g.d < cut), 'ast'), 0.5, 'Over') });
const rates = (x) => caseLines(x).filter((l) => / in \d+ of /.test(l));
for (const cut of ['2026-11-01', '2026-11-15', '2026-11-22']) console.log(`        before ${cut}: ${rates(tkBy(cut)).join(' | ')}`);
ok(keptTk.length === 27 && rates(tkBy('2026-11-01')).join(' | ') === '+ Over 0.5 in 6 of his last 10 | - Over 0.5 in 7 of 14 this season',
  'Nov 1: an assist in 6 of his last 10 (60%, for it) and 7 of 14 this season (50%, against it): they lean apart, a line each');
ok(rates(tkBy('2026-11-15')).join(' | ') === '+ Over 0.5 in 8 of his last 10, 14 of 21 this season', 'Nov 15: 8 of 10 and 14 of 21, both for it: one line');
ok(rates(tkBy('2026-11-22')).join(' | ') === '+ Over 0.5 in 7 of his last 10' && !caseLines(tkBy('2026-11-22')).some((l) => /DAL|Dallas/.test(l)),
  "Nov 22: 14 of 24 (58.3%) is within a point of 57.7, so his season is left out; Dallas, met once (Nov 15), gets no line");
ok(at(6, () => rates(tkBy('2026-11-22'))).join(' | ') === '+ Over 0.5 in 7 of his last 10, 14 of 24 this season', 'at a 6-Flex the same 58.3% is 4.1 over 54.2: one line again');
ok(F.legCase && F.legCase(tkBy('2026-11-15')).pro.filter((i) => i.key === 'rates').length === 1 && /<b>8 of his last 10<\/b>/.test(F.legCase(tkBy('2026-11-15')).pro.find((i) => i.key === 'rates').html),
  'the recent count in bold, as the box on the bars has it');
show('Watson', watson);
ok(!!F.legCase && watson.trend.vals.length === 4 && !rates(watson).length,"Watson's four logged games (3 of 4 under): too few to lean, as the boxes leave them plain");
ok(lineOf(queen, / in \d+ of /) === '+ Under 6 in 6 of his last 10' && lineOf(brissett, / in \d+ of /) === '- Under 1.5 in 3 of his last 6',
  "an Under's own count: Queen under 6 in 6 of 10, for it; Brissett under 1.5 in 3 of 6, against it");
ok(have('legCase') && /\$\{side\} in <b>\$\{vs\.hit\} of \$\{vs\.n\}<\/b> against \$\{esc\(vs\.k\.slice\(2\)\)\} \$\{logged \? 'in the log' : 'this season'\}/.test(lift('legCase')),
  "a club met five times or more gets its own line, \"against DAL this season\" (no skater has five yet: a box needs five games to lean)");

console.log('\n-- 4. the projection against the line --');
ok(lineOf(jabari, /Projection/) === '+ Projection 1 blocks, 0.5 above the line' && lineOf(queen, /Projection/) === '+ Projection 5.7 rebounds, 0.3 below the line',
  "on the leg's side, for it: Jabari's 1 over a 0.5 More, Queen's 5.7 under a 6 Less");
ok(lineOf(george, /Projection/) === '- Projection 1.8 steals, 0.3 above the line', "on the other side, against it: George's 1.8 over a 1.5 Under");
ok(F.legCase && !lineOf({ ...jabari, proj: 0.5 }, /Projection/) && !caseLines(nuggets).some((l) => /Projection/.test(l)), 'a projection on the line leans neither way, and a moneyline has none');

console.log('\n-- 5. the chance since it joined the list --');
show('Iceland', iceland);
const IC = card(iceland), ICf = card(iceland, true);
ok(lineOf(iceland, /chance is/) === '+ Its chance is up 4 points since Sun 10:00 AM' && caseOf(IC).includes('+ Its chance is up 4 points since Sun 10:00 AM') && !/▲/.test(tagsOf(IC)),
  "Iceland's 78.1, 74.1 when it joined at 10 AM Sunday: up 4, for it; open, it leaves the tags");
ok(/▲ 4 since Sun 10:00 AM/.test(tagsOf(ICf)) && !/lc-case/.test(ICf), 'folded, the tag says it, and no lists');
show('Heat', heat);
ok(lineOf(heat, /chance is/) === '- Its chance is down 4 points since Mon 6:12 PM', "the Heat's 76.8, 80.9 when they joined on Nov 9: down 4, against it");

console.log('\n-- 6. NBA minutes well off his usual --');
state.props = { nba: BOARD8 };
const dosM = card(dos), dosMf = card(dos, true);
console.log(`        Dosunmu, Nov 8's minutes: ${caseLines(dos).filter((l) => /Playing/.test(l)).join(' | ')} || folded tags: ${tagsOf(dosMf)}`);
ok(lineOf(dos, /Playing/) === '- Playing more: 35.6 min last 5, usually 30.1' && !/playing more/.test(tagsOf(dosM)) && /playing more/.test(tagsOf(dosMf)),
  "Dosunmu's assists Under, 35.6 minutes a game over his last five against 30.1: more minutes, against an Under; open it leaves the tags, folded it stays");
state.nbaPp = PP15;
const murray = F.nbaUnderCardLeg(PP15.legs.find((l) => l.player === 'Keegan Murray' && l.market === 'reb'), PP15.record || {});
ok(lineOf(murray, /Playing/) === '+ Playing less: 27 min last 5, usually 32.4', "Keegan Murray's rebounds Under (Nov 15), 27 against 32.4: fewer minutes, for an Under");
state.nbaPp = PP16;
ok(!!F.legCase && !caseLines(jabari).some((l) => /Playing/.test(l)) && /35\.6 min last 5, usually 35/.test(tagsOf(card(jabari))),
  "Jabari, 35.6 against 35: not 4 off, no line; his minutes stay a tag, context");
delete state.props;

console.log('\n-- 7. PrizePicks\' line against the books\' --');
ok(lineOf(queen, /PrizePicks/) === "+ PrizePicks' line is 0.5 above the books'" && !/vs book/.test(tagsOf(card(queen))) && /PP \+0\.5 vs book/.test(tagsOf(card(queen, true))),
  "Queen's Less with PrizePicks half a point above the books: for an Under; open it leaves the tags, folded it stays");
// A line set on the NBA tab's leg is PrizePicks' number: Aaron Gordon's assists Under at 2.5, set at 1.5.
const gRaw = PP16.legs.find((l) => l.player === 'Aaron Gordon' && l.market === 'ast');
const gSet = (line) => { state.ppLines = { [`nbapp:${gRaw.game_id}:${gRaw.player}:${gRaw.market}`]: { line, at: NOW + 1000, commence: gRaw.commence } };
  try { return F.nbaUnderCardLeg(F.nbaLegAtLine(gRaw), PP16.record || {}); } finally { delete state.ppLines; } };
ok(lineOf(gSet(3.5), /PrizePicks/) === "+ PrizePicks' line is 1 above the books'" && lineOf(gSet(1.5), /PrizePicks/) === "- PrizePicks' line is 1 below the books'",
  "Gordon set at 3.5, a point above the books' 2.5: for his Under; set at 1.5, a point below: against it");
ok(F.legCase && !caseLines(jabari).some((l) => /PrizePicks/.test(l)), 'none where the books and PrizePicks agree (Jabari)');

console.log('\n-- 8. a kind held off Picks --');
state.nhlPp = NHL15;
const boeser = F.nhlMoreCardLeg(NHL15.legs.find((l) => l.player === 'Brock Boeser' && l.market === 'pts'), F.nhlMoreRecord(NHL15.record));
const BO = card(boeser, false, { sport: 'nhl', same: new Map(), topMl: null }), BOf = card(boeser, true, { sport: 'nhl', same: new Map(), topMl: null });
const held = F.legCase ? F.legCase(boeser).con[0] : null;
console.log(`        Boeser: ${caseLines(boeser).join(' | ')}`);
ok(!!held && held.key === 'offPicks' && plain(held.html) === 'Off Picks: at 55-60% these landed 48 of 96'
  && held.attrs === ' title="NHL points and assists Mores go on Picks only where legs like them have landed 57.7% or better, what a 2-pick Power needs"',
  "Boeser's points More (Nov 15), held off Picks: first against it, with the record it went by and the bar on hover");
ok(!/off Picks/.test(tagsOf(BO)) && /off Picks: at 55-60% these landed 48 of 96/.test(tagsOf(BOf)), 'open it leaves the tags; folded, the amber tag says it');
delete state.nhlPp;

console.log('\n-- 9. what stays a tag, open or folded --');
NOW = RealDate.parse(D14.asOf);
const TKc = card(tkachuk);
console.log(`        Tkachuk open, tags: ${tagsOf(TKc)}`);
ok(/class="lc-case"/.test(TKc) && /PP line read 57 min ago/.test(tagsOf(TKc)) &&/check injuries/.test(tagsOf(TKc)) && /Schmid @ DeSmith, expected/.test(tagsOf(TKc)) && !caseOf(TKc).some((l) => /read|injur|Schmid|DeSmith/i.test(l)),
  "Tkachuk's card: the line's read, the injuries to check and the goalies stay tags, in neither list");
NOW = RealDate.parse(D.asOf);
const Qc = card(queen);
console.log(`        Queen open, tags: ${tagsOf(Qc)}`);
ok(/class="lc-case"/.test(Qc) && /PP line read 6h ago: check the app/.test(tagsOf(Qc)) &&/<span class="tc-wait"[^>]*>PP line read 6h ago: check the app<\/span>/.test(Qc) && !caseOf(Qc).some((l) => /read|check the app/.test(l)),
  "Queen's line read six hours before: an amber tag still, a risk to check, not a side");
NOW = RealDate.parse(DJ.asOf);
const jarvis = DJ.ppPool.find((x) => /^Seth Jarvis/.test(x.title)), canes = DJ.mlPool.find((x) => x.title === 'Hurricanes ML');
const JV = card(jarvis, false, { sport: null, same: new Map([[F.pickLeg(jarvis).id, 'Hurricanes']]), topMl: null });
NOW = RealDate.parse(D.asOf);
ok(/class="lc-case"/.test(JV) && /Same game as Hurricanes/.test(tagsOf(JV)) &&!caseOf(JV).some((l) => /Same game|Hurricanes/.test(l)) && !!canes, 'a second leg from one game: a tag, in neither list');

console.log('\n-- 10. the card --');
const J = card(jabari), Jf = card(jabari, true), WA = card(watson), JG = card(jaguars);
ok(/<div class="lc-case"><div class="lc-for"><span class="lc-case-h">For<\/span><ul aria-label="For"><li>/.test(J) && /<div class="lc-against"><span class="lc-case-h">Against<\/span><ul aria-label="Against"><li>/.test(J),
  'two lists, For then Against, each a head and a list a screen reader names');
ok(caseOf(J).length === 4 && caseOf(J).join(' | ') === caseLines(jabari).join(' | '), "the card's lists are legCase's, in its order");
ok(caseOf(WA).join(' | ') === "+ Legs like this landed 72% (39 of 54), 14.5 over a 2-pick Power's 57.7%" && /<p class="lc-case-none">Nothing on the card against it<\/p>/.test(WA),
  'Watson: one fact for it, and "Nothing on the card against it"');
ok(/<div class="lc-for"><span class="lc-case-h">For<\/span><p class="lc-case-none">Nothing on the card for it<\/p>/.test(JG), 'the Jaguars: "Nothing on the card for it"');
ok(!/lc-case/.test(Jf) && !/lc-tile/.test(J + Jf + WA + JG + Qc + IC + BO + dosM) && !/lc-tile/.test(src) && !/\.lc-t(ile|v|s|k)\b/.test(css),
  'folded, no lists; the tiles are gone, from the cards, the page and the styles');
ok(/^The sharp books' chance at the line shown, de-vigged\. 10\.1 over the 57\.7% a 2-pick power needs a leg$/.test(bigTitle(WA)) && bigTitle(J) === '4.4 over the 57.7% a 2-pick power needs a leg',
  "the sharp tile's note on the big number's title, where the chance is the sharp books' (Watson); the model's own (Jabari) says only the margin");
F.PICK_OPEN.add(F.pickLeg(jabari).id);
const B = F.legCardHtml(jabari, true, '', true);
F.PICK_OPEN.clear();
ok(caseOf(B).length === 4 && caseOf(B).join(' | ') === caseOf(J).join(' | '), "today's best leg, opened on Why (since 2026-12-06): the same lists");

console.log('\n-- 11. the styles --');
const rule = (sel) => (new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(css) || [])[1] || '';
ok(/display:grid;/.test(rule('.lc-case')) && /grid-template-columns:1fr 1fr;/.test(rule('.lc-case')) && /@media \(max-width:520px\) \{ \.lc-case \{ grid-template-columns:1fr; \} \}/.test(css),
  'side by side where there is room, For above Against at 520px and under');
ok(/list-style:disc;/.test(rule('.lc-case ul')) && /color:var\(--hit\);/.test(rule('.lc-for li::marker')) && /color:var\(--missText\);/.test(rule('.lc-against li::marker')),
  "bullets of their own (the legs' list has none), sky blue for and gray against");
// The legs' list sets every item in it to display:block (.tc-legs li, and on the NBA tab .nba-pp
// .tc-legs li), which takes a bullet away: the lists' items are list items again, by two classes
// and an element, after both (the first shots, Dec 1, drew no bullets without it).
const itemAt = css.indexOf('\n.lc-case .lc-for li, .lc-case .lc-against li { display:list-item; }');
ok(itemAt > 0 && /display:block;/.test(rule('.tc-legs li')) && itemAt > css.indexOf('\n.tc-legs li {') && css.indexOf('\n.nba-pp .tc-legs li {') > 0 && itemAt > css.indexOf('\n.nba-pp .tc-legs li {'),
  "list items again: the legs' list's display:block for every item in it would take the bullets");
ok(/color:var\(--hit\);/.test(rule('.lc-for .lc-case-h')) && /color:var\(--missText\);/.test(rule('.lc-against .lc-case-h')), "For's head sky blue, Against's gray, from the theme");
ok(/font-family:var\(--sans\);/.test(rule('.lc-case ul')) && /font-size:13px;/.test(rule('.lc-case ul')) && /--sans:'Archivo'/.test(css) && /font-size:var\(--fsSm\);/.test(rule('.lc-case-h')),
  'sentences in Archivo at 13px (the 12px floor), the heads at the small size');
ok(/background:var\(--board3\);/.test(rule('.lc-case > div')) && !/#[0-9a-fA-F]{3,8}\b/.test(['.lc-case', '.lc-case > div', '.lc-case-h', '.lc-case ul', '.lc-case li b', '.lc-case-none'].map(rule).join('')),
  'each list on the board colour, every colour a theme token');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
