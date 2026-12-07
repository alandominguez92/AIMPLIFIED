// "Every game's price" as odds, as %, or both, with every book's price and the best one outlined
// (2026-12-05, the design review's step 7). What has to hold:
//   1. one switch beside the heading, Odds / % / Both, the one in use pressed; it sets the format for
//      the NBA, NHL, NFL and soccer tables at once, redraws the tab on view, and is kept on the device
//   2. unset (or anything else saved) reads as odds, the table as it was
//   3. % is the chance the price needs (its implied probability, to the tenth); Both shows the odds
//      with the % under them in the row's price cell, "odds · %" everywhere else
//   4. an opened row lists every side over the five US books in one fixed order (DK, FD, MGM, BR,
//      CZR); a book that quoted the other side but not this one shows a dash in its place
//   5. the best price on each side is outlined -- the highest payout, so the lowest % -- and every
//      book tied at it is; a screen reader hears "best" on them
//   6. fewer than two of those books on a game: no lines (one book has nothing to compare)
//   7. the slip buttons keep their odds whatever the format; the soccer row's three prices follow it
//
// Real data: production's /api/nhl-board at 12:00 AM Pacific Nov 13 (tests/fixtures/
// nhl-board-20261113.json: Rangers @ Canucks, the Canucks +185 at DK and MGM both), /api/nfl-board
// on Nov 11 (nfl-board-20261111.json: WAS @ NYG, the Giants -134 at FD and BR both) and
// /api/soccer-board?league=all on Nov 11 (soccer-board-all-20261111.json: Espanyol @ Athletic
// Bilbao at DK and FD; Belgium @ Turkey at DK alone). The real app.js's own functions, the real
// style.css.
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(BOARD, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const NHL = JSON.parse(read('tests/fixtures/nhl-board-20261113.json'));
const NFL = JSON.parse(read('tests/fixtures/nfl-board-20261111.json'));
const SOC = JSON.parse(read('tests/fixtures/soccer-board-all-20261111.json'));
const RealDate = Date;
let NOW = RealDate.parse(NHL.asOf);
globalThis.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(name) {
  let at = src.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = src.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0, seen = false;
  for (let i = at; i < src.length; i++) {
    const c = src[i];
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; }
    else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return src.slice(at, i + 1);
      if (isConst && (src[i + 1] === ';' || src[i + 1] === '\n')) return src.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${name}`);
}

const store = {};
const localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
const state = {};
const drawn = { nhl: 0, nba: 0, nfl: 0, soccer: 0 };
const noop = () => '';
const ARGS = { state, localStorage, offerStar: noop, miniBar: noop, avatarHtml: noop, nflMlBar: noop,
  // The slip button's label is the app's own; the stub shows it as written.
  offerButton: (leg, label) => `<button class="slip-add">${label}</button>`,
  nhlMlLeg: (g, sd) => ({ odds: sd === 'home' ? g.homePrice : g.awayPrice }), nbaMlLeg: (g, sd) => ({ odds: sd === 'home' ? g.homePrice : g.awayPrice }),
  nflMlLeg: (g, t) => ({ odds: t === g.pickTeam ? g.pickPrice : t === g.home ? g.home_price : g.away_price }),
  soccerMlLeg: (g, p) => ({ odds: p.price }),
  renderNhl: () => { drawn.nhl++; }, renderNba: () => { drawn.nba++; }, renderNfl: () => { drawn.nfl++; }, renderSoccer: () => { drawn.soccer++; } };
const NAMES = ['esc', 'ctxPick', 'AM', 'BOOK_LABEL', 'bkLabel', 'signed', 'num', 'impliedPct', 'r1', 'soccerKick', 'kickWhole', 'nbaNick', 'nhlNick', 'nflNick',
  'ML_TABS', 'CLUB_DROP', 'shortClub', 'priceFmt', 'priceFmtHtml', 'pricePct', 'priceText', 'priceCellHtml', 'PRICE_BOOKS', 'bookLinesHtml', 'bookPriceMap',
  'mlTabRow', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'mlTabDetail', 'nflRow', 'nflDetail', 'soccerRow', 'soccerDetail', 'dispatchAction'];
let F = null;
try {
  F = new Function(...Object.keys(ARGS), NAMES.map(lift).join('\n')
    + '\nreturn { priceFmtHtml, priceText, priceCellHtml, bookLinesHtml, bookPriceMap, mlTabRow, nflRow, soccerRow, dispatchAction };')(...Object.values(ARGS));
} catch (e) { ok(false, `the tables come from app.js: ${e.message}`); }
if (!F) { console.log('\n1 FAILED'); process.exit(1); }

const setFmt = (f) => { if (f == null) delete state.priceFmt; else state.priceFmt = f; };
const cellOf = (row) => (/<span class="odds-cell mono">.*?<\/span>(?=\s*<span class="edge-cell")/s.exec(row) || [''])[0];
const block = (html) => (/<div class="nfd-k bk-lines-k">Every book · the best price outlined<\/div><div class="bk-lines[^"]*">(.*?)<\/div>\s*<div class="nfd-foot">/s.exec(html) || [])[1] || null;
// Each side's line as [name, [[book, shown, best], ...]].
const lines = (html) => {
  const b = block(html);
  if (b == null) return null;
  return [...b.matchAll(/<div class="bk-side"><span class="bk-side-k"[^>]*>([^<]*)<\/span><span class="bk-chips">(.*?)<\/span><\/div>/gs)].map((m) => [m[1],
    [...m[2].matchAll(/<span class="bk-chip( best| none)?"[^>]*><i>([^<]+)<\/i>([^<]*)(<span class="bk-best"> best<\/span>)?<\/span>/g)]
      .map((c) => [c[2], c[3], c[1] === ' best' && !!c[4]])]);
};
const say = (ls) => (ls || []).map(([n, cs]) => `${n}: ${cs.map(([b, s, best]) => `${b} ${s}${best ? '*' : ''}`).join(', ')}`).join(' / ');

// ---- 1. The switch.
console.log('\n1. One switch, Odds / % / Both');
for (const f of ['odds', 'pct', 'both']) {
  setFmt(f);
  const h = F.priceFmtHtml();
  const btns = [...h.matchAll(/<button type="button" class="pk-vw( on)?" data-action="price-fmt" data-fmt="(\w+)" aria-pressed="(true|false)"[^>]*>([^<]+)<\/button>/g)];
  ok(/^<div class="pk-view pf-view" role="group" aria-label="Show prices as">/.test(h) && btns.map((b) => `${b[2]}:${b[4]}`).join(',') === 'odds:Odds,pct:%,both:Both'
    && btns.every((b) => (b[2] === f) === (b[3] === 'true') && (b[2] === f) === (b[1] === ' on')), `${f}: three buttons in a labelled group, ${f} alone pressed`);
}
ok(/data-fmt="pct" aria-pressed="(true|false)" aria-label="Percent">%</.test(F.priceFmtHtml()), 'the % button reads as "Percent"');
setFmt(null);
ok(/data-fmt="odds" aria-pressed="true"/.test(F.priceFmtHtml()), 'unset: Odds pressed');

// The tap: one format for every table, kept, and the tab on view redrawn.
for (const [sport, f] of [['nhl', 'pct'], ['nfl', 'both'], ['soccer', 'odds'], ['nba', 'pct']]) {
  state.sport = sport;
  const before = { ...drawn };
  F.dispatchAction({ dataset: { action: 'price-fmt', fmt: f } }, null);
  ok(state.priceFmt === f && store.aimplified_price_fmt === f && drawn[sport] === before[sport] + 1
    && Object.keys(drawn).every((k) => k === sport || drawn[k] === before[k]), `on ${sport}, ${f}: set, kept on the device, ${sport} redrawn and nothing else`);
}
F.dispatchAction({ dataset: { action: 'price-fmt', fmt: 'decimal' } }, null);
ok(state.priceFmt === 'odds' && store.aimplified_price_fmt === 'odds', 'an unknown format falls back to odds');

// The saved choice read at load: app.js's own lines, run on a device that has each.
const loadSrc = (/\n  (try \{\n    const v = localStorage\.getItem\('aimplified_price_fmt'\);\n[^]*?\n  \} catch \(e\) \{\})/.exec(src) || [])[1];
ok(!!loadSrc, 'app.js reads the saved format at load');
if (loadSrc) {
  for (const [saved, want] of [['pct', 'pct'], ['both', 'both'], ['odds', 'odds'], ['decimal', undefined], [null, undefined]]) {
    const st = {};
    new Function('state', 'localStorage', loadSrc)(st, { getItem: () => saved });
    ok(st.priceFmt === want, `saved ${saved === null ? 'nothing' : JSON.stringify(saved)}: ${want ? want : 'left unset (odds)'}`);
  }
  const st = {};
  let threw = false;
  try { new Function('state', 'localStorage', loadSrc)(st, { getItem: () => { throw new Error('private mode'); } }); } catch (e) { threw = true; }
  ok(!threw && st.priceFmt === undefined, 'a device that refuses storage: odds, no error');
}

// ---- 2-3. The numbers.
console.log('\n2-3. Odds, % and Both');
const want = { odds: ['+185', '-218', '—'], pct: ['35.1%', '68.6%', '—'], both: ['+185 · 35.1%', '-218 · 68.6%', '—'] };
for (const f of ['odds', 'pct', 'both']) {
  setFmt(f);
  const got = [185, -218, null].map(F.priceText);
  ok(got.join(' | ') === want[f].join(' | '), `${f}: ${got.join(' | ')}`);
}
setFmt('banana');
ok(F.priceText(-218) === '-218', 'anything else in state reads as odds');

// The NHL row: the Rangers -218 at Caesars, the side the sharp books favour.
const [rangers, preds] = NHL.games;
ok(rangers.away === 'New York Rangers' && rangers.pickSide === 'away' && rangers.awayPrice === -218 && rangers.awayBook === 'williamhill_us', 'the recorded row: Rangers -218 at CZR');
const rowCell = {
  odds: '<span class="odds-cell mono">-218<i class="bk-tag">CZR</i></span>',
  pct: '<span class="odds-cell mono">68.6%<i class="bk-tag">CZR</i></span>',
  both: '<span class="odds-cell mono">-218<i class="bk-tag">CZR</i><span class="pf-sub">68.6%</span></span>',
};
for (const f of [null, 'odds', 'pct', 'both']) {
  setFmt(f);
  const c = cellOf(F.mlTabRow(rangers, 'nhl'));
  ok(c === rowCell[f || 'odds'], `NHL row, ${f || 'unset'}: ${c.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()}`);
}

// The NFL row: the Giants -134 at FanDuel.
const nyg = NFL.games[0];
ok(nyg.pickTeam === 'NYG' && nyg.pickPrice === -134 && nyg.pickBook === 'fanduel', 'the recorded NFL row: NYG -134 at FD');
setFmt('pct');
ok(cellOf(F.nflRow(nyg)) === '<span class="odds-cell mono">57.3%<i class="bk-tag">FD</i></span>', 'NFL row, %: 57.3% FD');
setFmt('both');
ok(cellOf(F.nflRow(nyg)) === '<span class="odds-cell mono">-134<i class="bk-tag">FD</i><span class="pf-sub">57.3%</span></span>', 'NFL row, Both: -134 FD over 57.3%');

// The soccer row: its three prices follow the format; its lead cell too.
NOW = RealDate.parse(SOC.asOf);
const bil = SOC.games.find((g) => g.home === 'Athletic Bilbao');
ok(bil && bil.lead && bil.lead.selection === 'Espanyol' && bil.lead.price === 550, 'the recorded soccer row: Espanyol +550');
const strip = (row) => [...((/<span class="soc-ml">(.*?)<\/span>/s.exec(row) || [])[1] || '').matchAll(/<i class="[^"]*"><b>([^<]+)<\/b>([^<]+)<\/i>/g)].map((m) => `${m[1]} ${m[2]}`).join(', ');
setFmt('odds');
ok(strip(F.soccerRow(bil)) === 'ATH -210, DRW +330, ESP +550', `odds: ${strip(F.soccerRow(bil))}`);
setFmt('pct');
ok(strip(F.soccerRow(bil)) === 'ATH 67.7%, DRW 23.3%, ESP 15.4%', `%: ${strip(F.soccerRow(bil))}`);
ok(cellOf(F.soccerRow(bil)) === '<span class="odds-cell mono">15.4%<i class="bk-tag">DK</i></span>', 'and its lead cell: 15.4% DK');
setFmt('both');
ok(strip(F.soccerRow(bil)) === 'ATH -210 · 67.7%, DRW +330 · 23.3%, ESP +550 · 15.4%', `Both: ${strip(F.soccerRow(bil))}`);

// ---- 4-5. Every book, the best outlined.
console.log('\n4-5. Every book, the best outlined');
NOW = RealDate.parse(NHL.asOf);
const open = (g, sport) => { state[sport === 'nfl' ? 'nflOpen' : sport === 'soccer' ? 'soccerOpen' : sport + 'Open'] = g.id; };
setFmt('odds');
open(rangers, 'nhl');
let ls = lines(F.mlTabRow(rangers, 'nhl'));
console.log('        ' + say(ls));
ok(say(ls) === 'Rangers: DK -225, FD -220, MGM -225, BR -220, CZR -218* / Canucks: DK +185*, FD +180, MGM +185*, BR +180, CZR +182',
  'Rangers @ Canucks: both sides over DK, FD, MGM, BR, CZR; Caesars alone best on the Rangers, DK and MGM tied best on the Canucks');
ok(!/novig|prophetx|pinnacle|NOVIG|PX|PIN|LV|BOL/.test(block(F.mlTabRow(rangers, 'nhl'))), 'the exchanges and the sharp books are left out: five US books');
setFmt('pct');
ls = lines(F.mlTabRow(rangers, 'nhl'));
ok(say(ls) === 'Rangers: DK 69.2%, FD 68.8%, MGM 69.2%, BR 68.8%, CZR 68.6%* / Canucks: DK 35.1%*, FD 35.7%, MGM 35.1%*, BR 35.7%, CZR 35.5%',
  `%: the same books outlined, at the lowest %: ${say(ls)}`);
setFmt('both');
ok(/<div class="bk-lines pf-both">/.test(F.mlTabRow(rangers, 'nhl')) && lines(F.mlTabRow(rangers, 'nhl'))[1][1][0][1] === '+185 · 35.1%', 'Both: "+185 · 35.1%", on wider chips (pf-both)');

// The other game, the ties the other way: the Predators +155 at BR and CZR.
setFmt('odds');
open(preds, 'nhl');
ls = lines(F.mlTabRow(preds, 'nhl'));
ok(say(ls) === 'Predators: DK +154, FD +152, MGM +154, BR +155*, CZR +155* / Golden Knights: DK -185, FD -184*, MGM -190, BR -186, CZR -190',
  `Predators @ Golden Knights: ${say(ls)}`);

// A book that quoted one side and not the other: Rangers @ Canucks with BetRivers' Canucks price taken out.
const gap = structuredClone(rangers);
open(gap, 'nhl');
delete gap.bookPrices.home.betrivers;
ls = lines(F.mlTabRow(gap, 'nhl'));
ok(say(ls) === 'Rangers: DK -225, FD -220, MGM -225, BR -220, CZR -218* / Canucks: DK +185*, FD +180, MGM +185*, BR —, CZR +182', 'a side a book did not quote: a dash, in that book\'s place');
ok(/<span class="bk-chip none"><i>BR<\/i>—<\/span>/.test(F.mlTabRow(gap, 'nhl')), 'the dash is greyed (none)');
delete gap.bookPrices.away.betrivers;
ls = lines(F.mlTabRow(gap, 'nhl'));
ok(ls.every(([, cs]) => cs.map((c) => c[0]).join(',') === 'DK,FD,MGM,CZR'), 'a book on neither side: no column for it');
const thin = structuredClone(rangers);
for (const s of ['home', 'away']) thin.bookPrices[s] = { draftkings: thin.bookPrices[s].draftkings, pinnacle: thin.bookPrices[s].pinnacle };
ok(lines(F.mlTabRow(thin, 'nhl')) === null && /<div class="nfd-grid">/.test(F.mlTabRow(thin, 'nhl')), 'DraftKings alone of the five: no lines, the rest of the breakdown kept');
const none = structuredClone(rangers);
delete none.bookPrices;
ok(lines(F.mlTabRow(none, 'nhl')) === null, 'a game with no book prices: no lines');

// NFL: WAS @ NYG, the Giants -134 at FD and BR both.
NOW = RealDate.parse(NFL.asOf);
setFmt('odds');
open(nyg, 'nfl');
ls = lines(F.nflRow(nyg));
console.log('        ' + say(ls));
ok(say(ls) === 'Commanders: DK +120*, FD +114, MGM +115, BR +108, CZR +117 / Giants: DK -142, FD -134*, MGM -140, BR -134*, CZR -137',
  'NFL: the Commanders best at DK; the Giants at FD and BR, tied');

// Soccer: three lines; DK and FD only, so two columns.
NOW = RealDate.parse(SOC.asOf);
open(bil, 'soccer');
ls = lines(F.soccerRow(bil));
console.log('        ' + say(ls));
ok(say(ls) === 'Athletic Bilbao: DK -210*, FD -220 / Draw: DK +330*, FD +330* / Espanyol: DK +550*, FD +550*', 'soccer: home, draw, away over DK and FD; the ties outlined both');
const tur = SOC.games.find((g) => g.home === 'Turkey');
open(tur, 'soccer');
ok(tur && lines(F.soccerRow(tur)) === null && /<div class="nfd-grid">/.test(F.soccerRow(tur)), 'Belgium @ Turkey, DraftKings alone: no lines');

// ---- 7. The slip buttons keep their odds.
console.log('\n7. The slip buttons keep their odds');
setFmt('pct');
NOW = RealDate.parse(NHL.asOf);
const adds = (h) => [...h.matchAll(/<button class="slip-add">([^<]+)<\/button>/g)].map((m) => m[1]).join(', ');
ok(adds(F.mlTabRow(rangers, 'nhl')) === 'Rangers ML -218, Canucks ML +185', `NHL, %: ${adds(F.mlTabRow(rangers, 'nhl'))}`);
NOW = RealDate.parse(NFL.asOf);
ok(adds(F.nflRow(nyg)) === 'WAS ML +120, NYG ML -134', `NFL, %: ${adds(F.nflRow(nyg))}`);
NOW = RealDate.parse(SOC.asOf);
open(bil, 'soccer');
ok(adds(F.soccerRow(bil)) === 'ATH -210, Draw +330, ESP +550', `soccer, %: ${adds(F.soccerRow(bil))}`);
// The breakdown's own cells follow the format.
ok(/<span>Espanyol<\/span><b>[\d.]+% fair · 15\.4% DK/.test(F.soccerRow(bil)), 'the breakdown\'s cells read "fair · %"');

// ---- The look.
console.log('\nThe look');
const rule = (sel) => (new RegExp(`(?:^|\\n)${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(css) || [])[1] || '';
ok(/border:1\.5px solid var\(--accent\)/.test(rule('.bk-chip.best')) && /color:var\(--accent\)/.test(rule('.bk-chip.best')), 'the best price outlined in gold, its number gold');
ok(/clip:rect\(0 0 0 0\)/.test(rule('.bk-chip .bk-best')), '"best" is for screen readers; the outline says it on screen');
ok(/display:block/.test(rule('.odds-cell .pf-sub')) && /font-size:12px/.test(rule('.odds-cell .pf-sub')), 'Both: the % on its own line under the odds, 12px');
ok(/grid-template-columns:repeat\(auto-fill, minmax\(96px, 1fr\)\)/.test(rule('.bk-chips')), 'the chips in fixed columns, so a book sits in the same place on every side');
ok(/@media \(max-width:640px\) \{\s*\.bk-side \{ grid-template-columns:minmax\(0,1fr\); \}\s*\}/.test(css), 'on a phone the side\'s name sits over its prices');
// The MLB board's book cell already has a .bk-line (its line tag, in .odds-books); the new lines
// must not restyle it.
ok(/<span class="bk-line">/.test(src) && [...css.replace(/\/\*[^]*?\*\//g, '').matchAll(/(^|[\s,}])([^{}\n]*\.bk-line\b[^{]*)\{/g)].every((m) => /^\s*\.odds-books \.bk-line\s*$/.test(m[2])),
  'the MLB board\'s .bk-line keeps its one rule, inside .odds-books');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
