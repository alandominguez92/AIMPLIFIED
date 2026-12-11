// The last-games chart without a tap on a wide screen, and DraftKings' line on the card's face
// (2026-12-08). The owner: "lets show more of the graphs for the under or overs. I like how it shows
// the teams and vs which it shows. Let's keep hiding the For model and against for when they click
// to enlarge the pick. Let's also show example: the U3.5 -122 perhaps be more visible. Should we also
// consider the Over where the line stands in sports bets", then their picks: "Bigger, and open on
// desktop" and "Chip with both sides + gap". What has to hold:
//   - a folded leg card carries its chart (bars over the clubs he played), shown 1000px and wider
//     only (style.css); For and Against stay behind Why, and the Why button stays
//   - a closed props-card row carries its chart in its markup, hidden at every width since 2026-12-11
//     (its ten squares show instead); an open row shows it once, in its setter
//   - a leg with DraftKings' line both ways shows a chip on its face, "DK U3.5 -116 · O3.5 -114", the
//     pick's side first and bold, the side letter not a mono zero; where DraftKings' line differs from
//     PrizePicks', it says by how much and which way
//   - a leg priced at another book's line alone keeps its "book u…" tag, now in bold
//   - the wide screen's chart is bigger: taller bars, larger marks
//
// Real data (tests/fixtures/deskcharts-20261208.json): production's /api/nba-pp, /api/picks and
// /api/nba-props as read Dec 8 2026 (the props form rebuilt with the clubs at 09:16 UTC): Paul
// George's assists Under 3.5 with DraftKings at U -116 / O -114, Cedric Coward's rebounds Under 7.5
// priced at FanDuel's line alone.
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js');
const css = read('style.css');
const FX = JSON.parse(read('tests/fixtures/deskcharts-20261208.json'));
const PP = FX.nbaPp, PK = FX.picks, PR = FX.props;
const RealDate = Date;
let NOW = RealDate.parse('2026-12-08T17:30:00Z');
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
// Ends a const at the semicolon that closes it (a bracket-only close takes in the next const too).
function lift(name) {
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0;
  for (let i = at; i < src.length; i++) {
    const c = src[i];
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') { depth--; if (!isConst && c === '}' && depth === 0) return src.slice(at, i + 1); }
    else if (isConst && c === ';' && depth === 0 && src[i + 1] === '\n') return src.slice(at, i + 1);
  }
  throw new Error(`could not close ${name}`);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const names = ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'initialsOf', 'avatarHtml', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'clubMarkHtml', 'LEG_OFFERS', 'offerLeg',
  'PICK_BOARD', 'PICK_SPORT', 'pickLeg', 'pct0', 'AM', 'soccerKick', 'pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'miniBar', 'projLineHtml', 'mlChanceLineHtml', 'mlStakeTitle', 'pickBarHtml', 'RING_C', 'chanceRingSvg', 'pickFace', 'ptDayOf', 'pickMoved',
  'trendTag', 'readAgeTag', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'goalieNote', 'PROP_MIN_MOVE', 'legMinutes', 'toiText', 'minutesTagHtml', 'trendBarsHtml', 'PROP_STATS', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'legLastTenHtml', 'impPct', 'priceSparkHtml', 'LINK_BOOK', 'STATE_SLOT', 'betLinkHtml', 'legLink', 'stakeTxt', 'moneyTxt', 'pickEdgeHtml',
  'nbCdf', 'r1', 'ppLineOf', 'ppChanceAt', 'pickAtLine', 'ppLineStepHtml', 'pickLineSetTag', 'shortDay', 'recSinceText',
  'PP_BREAK_EVEN', 'BOOK_LABEL', 'bkLabel', 'booksHtml', 'PICK_SAME', 'pickGameKey', 'pickShortName', 'PICK_TOP', 'pickDayWord', 'PICK_OPEN', 'legMinutesMoved', 'legCase', 'legCaseHtml', 'TAKE_MARK', 'legTakeaways', 'legTakeHtml', 'legPickHtml', 'halfPts', 'BOOK_CHIP', 'legDkChipHtml', 'mlBookChipHtml', 'legCardHtml',
  'NBA_MK', 'NHL_MK', 'MARKET_SHORT', 'PP_MORE_MIN', 'ppMoreP', 'ppMoreMk', 'ppMoreLeg', 'ppMoreTop', 'injOut', 'outLast', 'ppMoreLineHtml', 'propData', 'propGames', 'propVals', 'propTrend', 'sameGameMap', 'pickLegView',
  'tabLegViewHtml', 'legSizeToolHtml', 'trendLookHtml', 'tabLegSizeHtml', 'legHelpBtnHtml', 'tabTodayHtml', 'tabMlHtml', 'priceFmt', 'priceFmtHtml', 'tabMlCardLegs',
  'NBA_ROTATION_MIN', 'nbaPpLeg', 'nbaOversLineHtml', 'ppMovedTag', 'ppCloseLineHtml', 'sharpBooksText', 'ppGameLineHtml', 'PP_LINE_MARKETS', 'nbaLegAtLine', 'NBA_SHARP_BOOKS', 'sharpAtLine',
  'NBA_BANDS', 'NBA_BAND_MIN', 'nbaModelBit', 'nbaNick', 'sharpTag', 'ppBookLine', 'ppLineTags',
  'NBA_SHARP_BANDS', 'NBA_PROVEN_N', 'NBA_MORE_MODEL_W', 'nbaRot', 'nbaUnderRecord', 'nbaGameSub', 'nbaBookChip', 'nbaUnderCardLeg', 'nbaBlkCardLeg', 'nbaPicksProps', 'nbaUnderLegs', 'nbaBlkLegs',
  'nbaRebHeldHtml', 'nbaPpCardHtml', 'nbaBlkMoreHtml', 'nbaTodayParts'];
const state = { slip: {}, nbaPp: PP, picks: PK, props: { nba: PR }, legView: 'detailed', entrySize: 2, ppLines: {}, prStat: { nba: 'ast' }, prTopAll: {}, prOpen: {} };
let F;
try {
  F = new Function('state', 'esc', names.map(lift).join('\n') + '\nreturn { nbaPicksProps, nbaUnderLegs, nbaTodayParts, legCardHtml, legDkChipHtml, mlBookChipHtml, PICK_OPEN };')(state, esc);
} catch (e) { console.log(`  FAIL  the NBA cards lift out of app.js (${e.message})`); process.exit(1); }
const cards = (h) => h.split('<li class="lc').slice(1);
const cardOf = (h, name) => cards(h).find((r) => r.includes(`<b>${name}</b>`)) || '';

console.log('-- the folded leg card --');
const parts = F.nbaTodayParts();
const all = Object.values(parts).filter((v) => typeof v === 'string').join('');
const pg = cardOf(all, 'Paul George');
ok(!!pg, "Paul George's assists Under is on the NBA tab");
const desk = (/<div class="lc-trend-d">([\s\S]*?)<button type="button" class="lc-why"/.exec(pg) || [])[1] || '';
ok(/class="lgm-bars"/.test(desk) && /class="lgm-opps"/.test(desk), 'folded, it carries his chart, bars over the clubs he played');
ok((desk.match(/\/i\/teamlogos\/nba\/500\//g) || []).length >= 10, `with each club's mark (${(desk.match(/\/i\/teamlogos\/nba\/500\//g) || []).length})`);
ok(!/class="lc-case"/.test(pg) && /class="lc-why"[^>]*aria-expanded="false"/.test(pg), 'For and Against stay behind Why, its button still there');
ok(/class="lc-more lc-folded"/.test(pg) && /class="lt lc-take"/.test(pg), 'the takeaways as before');
F.PICK_OPEN.add((/data-leg="([^"]+)"/.exec(pg) || [])[1]);
const opened = cardOf(Object.values(F.nbaTodayParts()).filter((v) => typeof v === 'string').join(''), 'Paul George');
ok(/class="lc-case"/.test(opened) && !/lc-trend-d/.test(opened) && (opened.match(/class="lgm-bars"/g) || []).length === 1, 'opened on Why: For and Against, and his chart once');
F.PICK_OPEN.clear();

console.log('\n-- the DraftKings chip --');
const chip = (/<span class="lc-bk"[^>]*>([\s\S]*?)<\/span><\/span>(?:<span class="lc-tags">|<\/div>)/.exec(pg) || [])[0] || '';
ok(text(chip) === 'DK U3.5 -116 · O3.5 -114', `on the card's face: "${text(chip)}"`);
ok(/<span class="lc-bk-s on"><i>U<\/i>3\.5 -116<\/span>/.test(chip) && /<span class="lc-bk-s"><span class="lc-bk-dot">· <\/span><i>O<\/i>3\.5 -114<\/span>/.test(chip), "the pick's side first and bold, each letter in the sans face, the dot with the second side");
ok(!/lc-bk-gap/.test(chip), "DraftKings' line is PrizePicks': no gap said");
const geo = { spec: { side: 'Under' } };
ok(text(F.legDkChipHtml(geo, [3.5, -114, -116], 4.5)) === "DK U3.5 -116 · O3.5 -114DK's line a point below PrizePicks' 4.5", 'PrizePicks at 4.5: "DK\'s line a point below PrizePicks\' 4.5"');
ok(/half a point above PrizePicks' 3/.test(text(F.legDkChipHtml({ spec: { side: 'Over' } }, [3.5, -114, -116], 3))) && /^DK O3\.5 -114 · U3\.5 -116/.test(text(F.legDkChipHtml({ spec: { side: 'Over' } }, [3.5, -114, -116], 3))), 'an Over leads with the Over; half a point above');
ok(F.legDkChipHtml(geo, [3.5, null, null], null) === '', 'no price either side: no chip');
const cc = cardOf(all, 'Cedric Coward');
// Since 2026-12-08 FanDuel's line alone gets the chip too, named for FanDuel, and the small tag goes.
const ccChip = (cc.match(/<span class="lc-bk"[\s\S]*?<\/span><\/span>(?:<span class="lc-bk-gap">[^<]*<\/span>)?<\/span>/) || [''])[0];
ok(/^FD U7\.5 -122/.test(text(ccChip)) && /title="FanDuel's line/.test(ccChip) && !/tc-bk|book u/.test(cc), `Cedric Coward, at FanDuel's line alone: "${text(ccChip)}", no small tag`);

console.log("\n-- Picks' moneylines --");
// "Let's do the same for Picks" (2026-12-08): a moneyline's folded card on a wide screen shows its
// chance against the price and the two clubs' form where the takeaways were. The read is the page's
// own: production /api/team-form for the NBA and the NHL that day, as served.
const TF = JSON.parse(read('tests/fixtures/deskcharts-teamform-20261208.json'));
const spurs = PK.legs.find((x) => x.kind === 'nba_ml'), fav = PK.legs.find((x) => x.kind === 'soccer_fav');
const deskOf = (h) => (/<div class="lc-trend-d">([\s\S]*?)(?=<ul class="lt lc-take")/.exec(h) || [])[1] || '';
ok(!/lc-trend-d/.test(F.legCardHtml(spurs, false, '')), 'before the form is read: no block, the takeaways as they were');
state.teamForm = { nba: TF.nba, nhl: TF.nhl };
const sp = F.legCardHtml(spurs, false, ''), spDesk = deskOf(sp);
console.log(`        ${text(spDesk).slice(0, 150)}`);
// Its price on the card's face as a player leg's line is (2026-12-08, the owner: "for the money line
// let's also show above the line and price ... similar to the display the picks are").
const mlChip = (/<span class="lc-bk lc-bk-ml"[\s\S]*?<\/span><\/span>/.exec(sp) || [''])[0];
ok(text(mlChip) === 'DK ML -354' && /title="DraftKings' moneyline price on the Spurs"/.test(mlChip) && /<\/span>(?:<\/span>)*<span class="lc-bk lc-bk-ml"/.test(sp.split('lc-game')[1] || ''),
  `the Spurs' card: "${text(mlChip)}" under the game line, DraftKings' price (the books list it at -354)`);
const fdOnly = { ...spurs, odds: -350, books: spurs.books.filter((b) => b.book !== 'draftkings') };
ok(/^FD ML -350$/.test(text(F.mlBookChipHtml(fdOnly))) && F.mlBookChipHtml({ ...spurs, odds: null }) === '' && /^Book ML -354$/.test(text(F.mlBookChipHtml({ ...spurs, books: [] }))),
  "a price DraftKings doesn't quote names its book (FanDuel's -350 the first at it); no price, no chip; no books, \"Book\"");
ok(/^<span class="pp-projbar"/.test(spDesk) && /-354 needs 78%/.test(text(spDesk)) && /2\.4 points short/.test(text(spDesk)), 'the Spurs: their chance against -354 first, "2.4 points short"');
ok(/<div class="tf-wrap tf-short"><table class="tf">/.test(spDesk) && /\/teamlogos\/nba\/500\/sa\.png/.test(spDesk) && /\/teamlogos\/nba\/500\/mem\.png/.test(spDesk) && (spDesk.match(/class="tf-g"/g) || []).length === 10,
  "then both clubs' form, each under its mark, five games a side");
// Cut to Record and Last 5 (the owner, 2026-12-08: "cut the form table to record and last 5").
ok(/class="tf-wrap tf-short"/.test(spDesk) && (spDesk.match(/<th scope="row">([^<]+)<\/th>/g) || []).map((r) => r.replace(/<[^>]+>/g, '')).join(',') === 'Record,Last 5' && !/tf-met/.test(spDesk),
  'only Record and Last 5 there, no meetings');
ok(/<ul class="lt lc-take"/.test(sp) && /class="lc-why"[^>]*aria-expanded="false"/.test(sp) && !/class="lc-case"/.test(sp), 'the takeaways stay in the card for a phone; For and Against behind Why');
ok(!/lc-trend-d/.test(F.legCardHtml(fav, false, '')), 'a soccer favourite, with no form read: no block, its takeaways shown');
F.PICK_OPEN.add((/data-leg="([^"]+)"/.exec(sp) || [])[1]);
const spOpen = F.legCardHtml(spurs, false, '');
F.PICK_OPEN.clear();
ok(!/lc-trend-d|pp-projbar|tf-short/.test(spOpen) && /class="lc-case"/.test(spOpen) && /class="tf-wrap"/.test(spOpen) && /<th scope="row">Rest<\/th>/.test(spOpen) && /class="tf-met"/.test(spOpen),
  "open, as since 2026-11-16: the gap in Against, no bar; the whole form table under it");
state.teamForm = undefined;

console.log('\n-- the props card --');
const CARD = ['LEG_OFFERS', 'offerLeg', 'pct0', 'r1', 'miniBar', 'projLineHtml', 'trendBarsHtml', 'PP_BREAK_EVEN', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'soccerKick', 'shortDay', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'nbaCardInjTag', 'injOut', 'outLast',
  'nbaNick', 'nhlNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'legOppText', 'propStartTag', 'PROP_STATS', 'PROP_NOTE', 'propNick', 'propCodes', 'PROP_STRONG', 'PROP_TOP_N', 'propKey', 'propData', 'propGames', 'propVals', 'propView', 'propLeg', 'propFind', 'propSlipSync',
  'propSaveHtml', 'PROP_AGAINST', 'propAgainstTag', 'PROP_MIN_MOVE', 'propMinTag', 'legMinutes', 'toiText', 'minutesTagHtml', 'propLateTag', 'PROP_PARTS', 'propFairAt', 'propDisagreeTag',
  'TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'initialsOf', 'avatarHtml', 'clubMarkHtml', 'propFace', 'propRow', 'spBarHtml', 'ptDayOf', 'PROP_GAME_HOURS', 'propDay', 'propDayName', 'propDayTitle', 'propDayWait', 'propKick', 'propsCardHtml'];
let C;
try {
  C = new Function('state', 'esc', 'persistSlip', 'renderSlip', CARD.map(lift).join('\n') + '\nreturn { propsCardHtml, propKey };')(state, esc, () => {}, () => {});
} catch (e) { console.log(`  FAIL  the props card lifts out of app.js (${e.message})`); process.exit(1); }
const rowsOf = (h) => h.split('<li class="sp-row').slice(1).map((r) => r.split('</li>')[0]);
const pgP = PR.players.find((p) => p.name === 'Paul George'), g = PR.games[pgP.g];
state.prMatch = { [g.id]: true };                                  // the Celtics' game opened, as a tap does
const closed = rowsOf(C.propsCardHtml('nba')).find((r) => r.includes('<b>Paul George</b>')) || '';
ok(/<div class="sp-trend-d">[\s\S]*class="lgm-opps"/.test(closed), 'a closed row carries his chart, with the clubs');
// The compact row (2026-12-11, rollout step 3): Edge where no sharp book prices the number, never
// beside a chance; ten squares from the pick's side; History disagrees at 4 hits of 10 or fewer.
const allRows = rowsOf(C.propsCardHtml('nba'));
const edgeRows = allRows.filter((r) => /class="sp-edge/.test(r));
ok(edgeRows.length > 0 && edgeRows.every((r) => !/class="tc-p/.test(r)) && edgeRows.every((r) => /[+-]?\d+% edge</.test(r)), `Edge in the chance's place where no book prices it (${edgeRows.length} rows), never both`);
const sqRows = allRows.filter((r) => /class="sp-sq"/.test(r));
const hitsOf = (r) => (r.split('class="sp-sq"')[1].split('</span>')[0].match(/<i class="h">/g) || []).length;
ok(sqRows.length > 0 && sqRows.every((r) => (r.split('class="sp-sq"')[1].split('</span>')[0].match(/<i class="[hm]">/g) || []).length <= 10), `his last ten as squares (${sqRows.length} rows)`);
ok(sqRows.every((r) => /class="sp-flag"/.test(r) === ((r.split('class="sp-sq"')[1].split('</span>')[0].match(/<i class="[hm]">/g) || []).length === 10 && hitsOf(r) <= 4)), 'History disagrees exactly where the pick hit 4 or fewer of 10');
state.prOpen = { [C.propKey('nba', g, pgP, 'ast')]: true };
const open = rowsOf(C.propsCardHtml('nba')).find((r) => r.includes('<b>Paul George</b>') && r.includes('sp-set')) || '';
ok(open && !/sp-trend-d/.test(open) && (open.match(/class="lgm-bars"/g) || []).length === 1, 'open, it shows once, in the setter');

console.log('\n-- style.css --');
const rule = (sel, body) => new RegExp(sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '[^{]*\\{[^}]*' + body).test(css);
// A closed props row is compact at every width from 2026-12-11 (the owner's canvas redesign, rollout
// step 3): its last ten as squares on the row, the chart behind its tap. It showed at 1000px and wider.
const wide = (/@media \(min-width:1000px\) \{\n  \.lgm \{ max-width:560px; \}[\s\S]*?\n\}/.exec(css) || [''])[0];
// A phone too since 2026-12-09 (the owner: "For mobile let's keep it similar to desktop ... hide the
// for and the against and keep the rest just as desktop"); a props row's chart stays behind its tap.
const outside = css.replace(wide, '');
ok(/\n\.sp-trend-d \{ display:none; \}/.test(outside) && !/\.lc-trend-d[^+{]*\{[^}]*display:none/.test(css) && !/\.lc-trend-d, \.sp-trend-d/.test(css), "a card's block shows at every width");
ok(!/\.sp-trend-d \{ display:block/.test(css) && /class="sp-sq"/.test(closed), "a closed props row's chart stays behind its tap at every width; the row has its ten squares");
ok(!!wide && /\.lgm-plot \{ height:84px; \}/.test(wide) && /\.lgm-opps \.hs \{ --hs-size:32px; \}/.test(wide) && /\.lgm \{ max-width:560px; \}/.test(wide), 'at 1000px and wider: taller bars, larger marks, a wider chart');
ok(/\n\.lc-trend-d \+ \.lc-take \{ display:none; \}/.test(outside) && !/\.lc-take \{ display:none/.test(wide), "the chart takes the takeaways' place at every width (2026-12-08 on desktop, 2026-12-09 on a phone)");
// At 320px "FD U3.5 -122" at 18px ran out of the chip (measured: page check 2026-12-08).
const small = (/@media \(max-width:359px\) \{\n  \.lc-bk \{[^}]*\}[\s\S]*?\n\}/.exec(css) || [''])[0];
ok(/\.lc-bk-s\.on \{ font-size:15px; \}/.test(small) && /\.lc-bk \{ padding:3px 7px;/.test(small), 'under 360px the chip a step smaller, so the price stays inside it');
ok(/\.lc-bk-s\.on \{[^}]*font-weight:700/.test(css) && /\.lc-bk-s i \{[^}]*font-family:var\(--sans\)/.test(css), "the chip's side bold, its letter in the sans face");

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
