// Picks' Simple view as tiles (2026-12-06, the owner, of BettingPros' props page: "i like the
// structure on this page, on how it shows the information and the players image along side first";
// then their pick of Picks' Today's legs for it). What has to hold:
//   - in the Simple view Today's legs' Props and Moneylines are tiles, two across on a phone: the
//     face first (72px) with the club's mark on its corner, the name, the game and its start, a box
//     with the stat, the line big and the price, whose chance it is and the number at the foot
//   - the star stays on each tile; a tap anywhere else opens the card in full across the row
//     (PICK_OPEN, leg-open), its notes with it; a tile with a caution note says how many, the notes
//     in its title
//   - Detailed, the best leg's large card and the sport tabs' lists are as they were
//
// Real data: production's Picks of Nov 14 (tests/fixtures/picks-20261114-2200.json): passing-TD
// unders, an NHL assists More, an NBA blocks More, NFL and soccer moneylines.
//
//   node tests/picktiles.mjs
import fs from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r\n/g, '\n');
const src = read('app.js'), css = read('style.css');
const PK = JSON.parse(read('tests/fixtures/picks-20261114-2200.json'));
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
    if (c === '{' || c === '(' || c === '[') { depth++; seen = true; } else if (c === '}' || c === ')' || c === ']') depth--;
    if (seen && depth === 0) {
      if (!isConst && c === '}') return src.slice(at, i + 1);
      if (isConst && (src[i + 1] === ';' || src[i + 1] === '\n')) return src.slice(at, i + 2);
    }
  }
  throw new Error(`could not close ${name}`);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let T;
try {
  T = new Function('esc', ['TEAM_COLORS', 'MLB_TEAM_ID', 'NHL_PHOTO_SEASON', 'headshotUrl', 'teamMarkUrl', 'CLUB_FILES', 'CLUB_FILE_ALIAS', 'clubLogoPath', 'initialsOf', 'avatarHtml',
    'AM', 'pct0', 'pickIsTeam', 'pickTeamCode', 'pickFace', 'soccerKick', 'TILE_STAT', 'legTileHtml'].map(lift).join('\n') + '\nreturn { legTileHtml, pickIsTeam };')(esc);
} catch (e) { console.log(`  FAIL  the tile lifts out of app.js (${e.message})`); process.exit(1); }

const legs = [...(PK.legs || []), ...(PK.ppPool || []), ...(PK.mlPool || [])];
const legOf = (who) => legs.find((x) => x.title.startsWith(who));
// What legCardHtml hands the tile, as it works each out (its star, name, pick and chance).
const cOf = (x, more = {}) => {
  const team = T.pickIsTeam(x);
  const m = team ? null : String(x.title).match(/^(.*?) (Under|Over) (.+)$/);
  return { lg: { id: x.legId }, team, on: false, star: '<button type="button" class="lc-star" data-action="leg-add">☆</button>',
    name: m ? m[1] : x.title.replace(/ ML$/, ''), pick: m ? `${m[2]} ${m[3]}` : 'to win', pctB: `<b class="lc-pct v-up">${Math.round(x.p)}%</b>`,
    pSrc: team ? 'win' : 'sharp', dko: null, sportName: esc(x.league || x.sport.toUpperCase()), tags: [], ...more };
};
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();

console.log('\n-- a player\'s tile --');
const tk = legOf('Matthew Tkachuk');
const tkH = T.legTileHtml(tk, cOf(tk, { pSrc: 'model', tags: ['<span class="tc-wait" title="x">check injuries</span>', '<span class="pk-asof">PP line read 1h ago</span>', '<span class="tc-wait">Schmid @ DeSmith, expected</span>'] }));
console.log('  ' + text(tkH));
const order = ['lc-star', 'gt-face', 'gt-nm', 'gt-game', 'gt-when', 'gt-box', 'gt-note', 'gt-foot'].map((k) => tkH.indexOf(`class="${k}`));
ok(order.every((v, i) => v > 0 && (i === 0 || v > order[i - 1])), 'star, face, name, game, start, the stat box, the note, the foot: in that order');
ok(new RegExp(`<div class="gt-face"><span class="hs"[^>]*><span class="hs-mono">MT</span><img class="hs-img" src="https://assets\\.nhle\\.com/mugs/nhl/\\d+/FLA/${tk.spec.playerId}\\.png"`).test(tkH),
  `his photo first (the NHL's, under FLA), ${tk.spec.playerId}`);
ok(/<span class="gt-badge"><span class="hs hs-team" style="--hs-size:24px"[^>]*><span class="hs-mono">FLA<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nhl\/500\/fla\.png&/.test(tkH), 'the Panthers\' mark on its corner, 24px');
ok(/<span class="gt-stat">Assists<\/span><span class="gt-line" title="Over 0\.5"><i>O<\/i>0\.5<\/span>/.test(tkH), 'the box: ASSISTS, then O 0.5 big');
ok(/<span class="gt-note" title="check injuries · Schmid @ DeSmith, expected">2 notes to check<\/span>/.test(tkH), 'the two cautions counted, their words in its title; the plain note left to the card');
ok(/<div class="gt-foot"><span class="gt-pk">model chance<\/span><b class="lc-pct v-up">66%<\/b><\/div>/.test(tkH), 'the foot: whose chance, then the number in its verdict\'s colour');
ok(/<div class="gt-in" data-action="leg-open" data-leg="[^"]+">/.test(tkH) && /<button type="button" class="gt-nm lc-nb" data-action="leg-open" data-leg="[^"]+" aria-expanded="false">Matthew Tkachuk<\/button>/.test(tkH),
  'a tap anywhere on it opens the card; the name is its button');
// DraftKings' price on the pick's side where the read had one; its own line where it differs.
const dk = T.legTileHtml(tk, cOf(tk, { dko: [0.5, -150, 120] }));
const dk2 = T.legTileHtml(tk, cOf(tk, { dko: [1.5, 140, -180] }));
ok(/<span class="gt-px">DK O -150<\/span>/.test(dk) && /<span class="gt-px">DK 1\.5 O \+140<\/span>/.test(dk2), 'DraftKings\' price on his side, its line too where it isn\'t PrizePicks\'');

console.log('\n-- a quarterback, a blocks More --');
const qb = legOf('Daniel Jones'), dj = legOf('Derrick Jones');
const qbH = T.legTileHtml(qb, cOf(qb)), djH = T.legTileHtml(dj, cOf(dj, { pSrc: 'model' }));
ok(/<span class="gt-stat">Passing TDs<\/span><span class="gt-line" title="Under 1\.5"><i>U<\/i>1\.5<\/span>/.test(qbH) && /teamlogos\/nfl\/500\/ind\.png/.test(qbH), 'Daniel Jones: PASSING TDS U 1.5, the Colts\' mark');
ok(/<span class="gt-stat">Blocks<\/span>/.test(djH) && /headshots\/nba\/players\/full\/\d+\.png/.test(djH) && /teamlogos\/nba\/500\/lac\.png/.test(djH), 'Derrick Jones: BLOCKS, his photo, the Clippers\' mark');
ok(!/gt-note/.test(qbH), 'no caution, no note line');

console.log('\n-- a moneyline\'s tile --');
const jag = legOf('Jaguars'), fr = legOf('France');
const jagH = T.legTileHtml(jag, cOf(jag, { tags: ['<span class="lc-bestml">Tomorrow’s best moneyline</span>'] }));
console.log('  ' + text(jagH));
ok(/<div class="gt-face"><span class="hs hs-team"[^>]*><span class="hs-mono">[A-Z]+<\/span><img class="hs-img" src="[^"]*\/teamlogos\/nfl\/500\/jax\.png&/.test(jagH) && !/gt-badge/.test(jagH),
  'the club\'s mark as its face, no badge');
ok(new RegExp(`<span class="gt-stat">To win</span><span class="gt-line">${jag.odds}</span><span class="gt-px">best price</span>`).test(jagH), `TO WIN, then its best price big (${jag.odds})`);
ok(/<span class="lc-bestml">Tomorrow’s best moneyline<\/span><div class="gt-box">/.test(jagH), 'the best moneyline\'s tag kept, over the box');
ok(/<span class="gt-pk">win chance<\/span>/.test(jagH) && /gt-when">NFL · /.test(jagH), 'win chance at the foot; the sport and start under the game');
ok(fr && /teamlogos\/countries\/500\/fra\.png/.test(T.legTileHtml(fr, cOf(fr))), 'France: the country\'s flag');

console.log('\n-- where the tiles are --');
const fnBody = (name) => { const a = src.indexOf(`function ${name}(`); return src.slice(a, src.indexOf('\n  function ', a + 10)); };
const rp = fnBody('renderPicks'), lc = fnBody('legCardHtml');
ok(/const itemHtml = \(x\) => \(simple \? legCardHtml\(x, true, '', false, \{ same: PICK_SAME, topMl: PICK_TOP\.ml, sport: null, tile: true \}\) : legRow\(x, simple\)\);/.test(rp),
  'Today\'s legs: Simple asks for tiles, Detailed for the cards as before');
ok(/<ol class="tc-legs pk-pool\$\{simple \? ' pk-tiles' : ''\}">\$\{xs\.map\(itemHtml\)/.test(rp) && /\+ \(best \? legRow\(best, false, '', true\)/.test(rp), 'the Props and Moneylines lists get .pk-tiles; the best leg\'s large card stays');
ok(/if \(cx\.tile && compact && tap && !best\) return legTileHtml\(/.test(lc) && lc.indexOf('return legTileHtml(') < lc.indexOf('if (best) {'),
  'a tile only while closed (tap: not a player ruled out); opened, the full card');
ok((src.match(/tile: true/g) || []).length === 1, 'only Picks asks for tiles: the sport tabs\' lists are as they were');

console.log('\n-- the style --');
ok(/\.pk-today ol\.tc-legs\.pk-pool\.pk-tiles \{[^}]*grid-template-columns:repeat\(auto-fill, minmax\(150px, 1fr\)\)[^}]*grid-auto-flow:row dense/.test(css), 'two across on a phone (150px each at least), more as they fit; dense fills beside an opened card');
ok(/\.pk-tiles > li\.lc \{ grid-column:1 \/ -1; \}/.test(css), 'a card opened from a tile runs the row\'s width');
ok(/\.gt-face > \.hs \{ --hs-size:72px; \}/.test(css) && /\.gt-badge \{[^}]*position:absolute[^}]*left:-6px[^}]*bottom:-2px/.test(css), 'the face at 72px, the mark on its lower left');
ok(/\.gt-line \{[^}]*font-size:26px/.test(css) && /\.gt-in > \.lc-star \{[^}]*position:absolute[^}]*width:36px/.test(css), 'the line at 26px; the star in the top corner');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
