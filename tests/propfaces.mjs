// The props cards show each player's photo (2026-12-07, the owner's "for players lets show their
// images", over a screenshot of the NBA card's Strongest points). What has to hold, on the NBA,
// NHL and NFL cards:
//   - every row has a face, inside the row's tap (a tap on the face opens the row)
//   - a player with an id: his photo by it -- ESPN's for the NBA and NFL, the NHL's own by his
//     club -- over his initials, which show until it loads or if it fails
//   - one with no id: his initials alone
//   - a player ESPN lists out keeps his face on his flagged row
// Soccer's card rows are held to the same in tests/socbest.mjs.
//
// Real data: the boards the worker built from real payloads (tests/propsnba.mjs and its NHL and NFL
// counterparts), Nov 5.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOARD = path.join(HERE, '..');
const B = Object.fromEntries(['nba', 'nhl', 'nfl'].map((s) => [s, JSON.parse(fs.readFileSync(path.join(HERE, 'fixtures', `${s}-props-board-20261105.json`), 'utf8'))]));
let NOW = 0;
const RealDate = Date;
globalThis.Date = class extends RealDate {
  constructor(...a) { super(...(a.length ? a : [NOW])); }
  static now() { return NOW; }
};
let fail = 0;
const ok = (c, m) => { console.log(`  ${c ? 'ok  ' : 'FAIL'}  ${m}`); if (!c) fail++; };

const app = fs.readFileSync(path.join(BOARD, 'app.js'), 'utf8').replace(/\r\n/g, '\n');
function lift(name) {
  let at = app.indexOf(`function ${name}(`);
  const isConst = at < 0;
  if (isConst) at = app.indexOf(`const ${name} =`);
  if (at < 0) throw new Error(`app.js has no ${name}`);
  let depth = 0;
  for (let i = at; i < app.length; i++) {
    const c = app[i];
    if (c === '{' || c === '(' || c === '[') depth++;
    else if (c === '}' || c === ')' || c === ']') { depth--; if (!isConst && c === '}' && depth === 0) return app.slice(at, i + 1); }
    else if (isConst && c === ';' && depth === 0 && app[i + 1] === '\n') return app.slice(at, i + 1);
  }
  throw new Error(`could not close ${name}`);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const state = { slip: {}, props: B, prStat: { nba: 'pts', nhl: 'sog', nfl: 'rec_yds' }, prTopAll: {} };
const CARD = ['LEG_OFFERS', 'offerLeg', 'pct0', 'r1', 'miniBar', 'projLineHtml', 'trendBarsHtml', 'PP_BREAK_EVEN', 'trendGamesOf', 'trendFromGames', 'trendAtLeg', 'trendWindows', 'trendRateCls', 'trendChartHtml', 'trendHtml', 'legOppCode', 'legStatWord', 'TEAM_FORM_SPORTS', 'tfKey', 'teamFormClub', 'teamFormLine', 'teamRestText', 'teamFormMeets', 'teamFormHtml', 'teamFormInjOf', 'mlGameInj', 'legVenue', 'legTrendHtml', 'legLastTenHtml', 'soccerKick', 'shortDay', 'INJ_ROLE_WORD', 'injRoleText', 'injuryTag', 'nbaCardInjTag', 'injOut', 'outLast',
  'nbaNick', 'nhlNick', 'NBA_CODE_NICK', 'NHL_CODE_NICK', 'NFL_CODE_NICK', 'legOppText', 'propStartTag', 'PROP_STATS', 'PROP_NOTE', 'propNick', 'propCodes', 'PROP_STRONG', 'PROP_TOP_N', 'propKey', 'propData', 'propGames', 'propVals', 'propView', 'propLeg', 'propFind', 'propSlipSync',
  'propSaveHtml', 'PROP_AGAINST', 'propAgainstTag', 'PROP_MIN_MOVE', 'propMinTag', 'legMinutes', 'toiText', 'minutesTagHtml', 'propLateTag', 'PROP_PARTS', 'propFairAt', 'propDisagreeTag', 'NHL_PHOTO_SEASON', 'headshotUrl', 'initialsOf', 'avatarHtml', 'propFace', 'propRow', 'spBarHtml', 'ptDayOf', 'PROP_GAME_HOURS', 'propDay', 'propDayName', 'propDayTitle', 'propDayWait', 'propKick', 'propsCardHtml'];
let C;
try {
  C = new Function('state', 'esc', 'persistSlip', 'renderSlip', CARD.map(lift).join('\n') + '\nreturn { propsCardHtml };')(state, esc, () => {}, () => {});
} catch (e) { console.log(`  FAIL  the card lifts out of app.js (${e.message})`); process.exit(1); }
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const nameOf = (row) => (/<b>([^<]+)<\/b>/.exec(row) || [])[1];
const URL_OF = {
  nba: (p) => `https://a.espncdn.com/combiner/i?img=/i/headshots/nba/players/full/${p.id}.png&amp;w=96&amp;h=70`,
  nfl: (p) => `https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/${p.id}.png&amp;w=96&amp;h=70`,
  nhl: (p) => `https://assets.nhle.com/mugs/nhl/20262027/${p.team}/${p.id}.png`,
};

for (const sport of ['nba', 'nhl', 'nfl']) {
  console.log(`\n-- ${sport} --`);
  const d = B[sport];
  NOW = Date.parse(d.games[0].commence) - 3 * 3600e3;
  const h = C.propsCardHtml(sport);
  const rows = h.split('<li class="sp-row').slice(1).map((r) => r.split('</li>')[0]);
  const P = (n) => d.players.find((p) => p.name === n);
  const withId = rows.filter((r) => /^\d+$/.test(String((P(nameOf(r)) || {}).id || '')));
  const noId = rows.filter((r) => !withId.includes(r));
  ok(rows.length >= 5, `${rows.length} rows on the card`);
  ok(rows.every((r) => /class="sp-tap[^"]*sp-hs"[^>]*>\s*<span class="hs/.test(r)), 'every row has a face, first inside its tap');
  ok(withId.length > 0 && withId.every((r) => r.includes(`src="${URL_OF[sport](P(nameOf(r)))}"`)),
    `${withId.length} with an id show his photo by it (${URL_OF[sport](P(nameOf(withId[0]) || '') || {}).replace(/&amp;/g, '&')})`);
  const ini = (n) => { const w = n.replace(/[^\p{L}\s.'-]/gu, '').split(/[\s.]+/).filter(Boolean); return (w[0][0] + w[w.length - 1][0]).toUpperCase(); };
  ok(withId.every((r) => r.includes(`<span class="hs-mono">${ini(nameOf(r))}</span>`)), 'over his initials, for while it loads or if it fails');
  if (noId.length) ok(noId.every((r) => /class="hs hs-none"/.test(r) && !/hs-img/.test(r)), `${noId.length} with no id: initials alone`);
  // Listed out: his face stays on the flagged row.
  const p0 = P(nameOf(withId[0]));
  const had = p0.inj;
  p0.inj = { out: true, status: 'Out', type: 'Ankle' };
  const outRow = C.propsCardHtml(sport).split('<li class="sp-row').slice(1).find((r) => r.startsWith(' sp-out') && nameOf(r) === p0.name) || '';
  ok(outRow.includes(`src="${URL_OF[sport](p0)}"`), `listed out, ${p0.name} keeps his face on the flagged row`);
  if (had === undefined) delete p0.inj; else p0.inj = had;
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
