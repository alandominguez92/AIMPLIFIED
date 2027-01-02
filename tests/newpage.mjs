// The redesigned Picks page: the rules it has to keep (2026-12-24).
//
// The new page replaces index.html; the old page moves to classic.html, and the
// checks that read the old page's layout read classic.html from then on. These are
// the rules from those checks that are about the whole site, not the old layout,
// read against the new page:
//   - no text under 11px, none under 12px on a phone (tests/typefloor.mjs, Oct 12 and Nov 30).
//     The smallest text is one token, --fsXs: 11px, 12px from 640px down. Only the letters
//     standing in for a missing team logo are drawn at a share of the logo's size
//     (calc(var(--lz)*...)): they are the logo, not text to read.
//   - the name in the header is a link to / that opens Picks without a reload; on Picks it
//     goes back to the top; a ctrl, cmd, shift or middle click is left to the browser; an old
//     address like #slate is dropped so a reload stays on Picks (tests/homelink.mjs, Nov 11)
//   - a line for a feed that has stopped, in the same words, hidden until there is something
//     to say: Picks for every sport, a sport's tab for its own (tests/feedhealth.mjs, Nov 4)
//   - the footer keeps every sentence of the live one, word for word (tests/picksrefresh.mjs, Dec 12)
//   - the home-screen and link-preview tags (tests/homescreen.mjs, tests/sitepolish.mjs)
//   - the Entries log uses the same device key as before (aimplified_entry_key), so a phone's
//     log carries over, and sends it only to /api/entries as x-entry-key
//   - nothing in the file turns on the test copy (the switches the preview set from outside)
//   - old addresses still open: #slate and #liveNow on Picks, #nflBoard on NFL
//   - a copy opened straight from a file reads the live board from the site (its board feeds answer any
//     page), its links go to the site, and its Entries log stays on the site; a copy on another host says
//     why it can't load instead of blaming the connection
//
// Run with `node tests/newpage.mjs`. It reads new.html while that file exists (staged at /new.html,
// before the swap) and index.html once it is gone; PAGE=<file> picks another.
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const PAGE = process.env.PAGE || (fs.existsSync(path.join(BOARD, 'new.html')) ? 'new.html' : 'index.html');
const html = fs.readFileSync(path.join(BOARD, PAGE), 'utf8').replace(/\r\n/g, '\n');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(name) {
  const at = html.indexOf(`function ${name}(`);
  if (at < 0) throw new Error(`${PAGE} has no ${name}`);
  let depth = 0, seen = false;
  for (let i = at; i < html.length; i++) {
    const c = html[i];
    if (c === '{') { depth++; seen = true; } else if (c === '}') depth--;
    if (seen && depth === 0) return html.slice(at, i + 1);
  }
  throw new Error(`could not close ${name}`);
}
console.log(`reading ${PAGE}`);

console.log('\n-- the type floor --');
const css = strip(html);
const sizes = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1]));
const under = sizes.filter((n) => n < 12);
ok(sizes.length > 50 && !under.length, `no literal font-size under 12px (${under.length} found${under.length ? ', first ' + under[0] + 'px' : ''})`);
const short = [...css.matchAll(/font:\s*(?:\d{3}\s+|italic\s+|normal\s+)*(\d+(?:\.\d+)?)px/g)].map((m) => Number(m[1])).filter((n) => n < 12);
ok(!short.length, `nor inside a font: shorthand (${short.length} found)`);
ok(/:root\{--fsXs:11px\}@media\(max-width:640px\)\{:root\{--fsXs:12px\}\}/.test(html), 'the smallest text is one token: 11px, 12px from 640px down');
ok((css.match(/var\(--fsXs\)/g) || []).length >= 20, 'and the small labels use it');
ok(/small,sub,sup\{font-size:max\(var\(--fsXs\),\.8333em\)\}/.test(html), 'a <small>, <sub> or <sup> with no size of its own cannot drop under it');
const svgSmall = [...css.matchAll(/font-size="(\d+(?:\.\d+)?)"/g)].filter((m) => Number(m[1]) < 11);
ok(!svgSmall.length, `no SVG text under 11px (${svgSmall.length} found)`);

console.log('\n-- the name in the header --');
const hdr = html.slice(html.indexOf('<header'), html.indexOf('</header>'));
ok(/^<header><div class="wrap hd">\s*<a class="logo" href="\/"[^>]*><b>AIMPLIFIED<\/b><\/a>/.test(hdr), 'the first thing in the header bar, a link to /');
const hAt = html.indexOf('document.addEventListener("click",e=>{\n const a=e.target&&e.target.closest?e.target.closest("a.logo")');
ok(hAt >= 0, 'the page runs its own switch for it');
if (hAt >= 0) {
  const code = html.slice(hAt, html.indexOf('\n});', hAt) + 4);
  let handler = null;
  const page = { url: '/#slate', calls: [] };
  const S = { view: 'sport', sport: 'nba', sheet: null, hsheet: null };
  const location = {
    get hash() { const h = page.url.includes('#') ? page.url.slice(page.url.indexOf('#')) : ''; return h === '#' ? '' : h; },
    pathname: '/', search: '',
  };
  const history = { replaceState: (a, b, u) => { page.calls.push('replace:' + u); page.url = u; } };
  const render = () => page.calls.push('render');
  const scrollTo = (o) => page.calls.push('scroll:' + (typeof o === 'object' ? o.top : o));
  new Function('document', 'S', 'location', 'history', 'render', 'scrollTo', code)(
    { addEventListener: (t, f) => { if (t === 'click') handler = f; } }, S, location, history, render, scrollTo);
  const logo = { closest: (q) => (q === 'a.logo' ? {} : null) };
  const click = (mods = {}) => { const e = { target: logo, button: 0, defaultPrevented: false, ...mods, preventDefault() { this.defaultPrevented = true; } }; handler(e); return e; };
  let e = click();
  ok(e.defaultPrevented && S.view === 'picks' && page.calls.includes('render'), 'from a sport tab: Picks opens, and the page does not reload');
  ok(page.calls.includes('replace:/') && page.url === '/', 'the #slate the page was opened with is gone, so a reload stays on Picks');
  page.calls.length = 0;
  e = click();
  ok(e.defaultPrevented && page.calls.join() === 'scroll:0', 'on Picks already: back to the top, nothing redrawn');
  page.calls.length = 0; S.view = 'record';
  for (const m of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
    e = click(m);
    ok(!e.defaultPrevented && !page.calls.length && S.view === 'record', `${Object.keys(m)[0]} is left to the browser (a new tab on /)`);
  }
}

console.log('\n-- a feed that has stopped --');
ok(/<div class="feed-warn" id="feedWarn" role="status" hidden><\/div>/.test(html), 'a line on the page, hidden until there is something to say');
ok(html.includes('fetch("/api/feed-health")'), 'it reads /api/feed-health, the one stored row');
ok(/render=function\(\)\{const r=o\.apply\(this,arguments\);sxRenderFeedWarn\(\);return r\}/.test(html), 'and says it again whenever the page is drawn, for the tab on screen');
const shortDay = (d) => ({ '2026-10-12': 'Oct 12', '2026-11-01': 'Nov 1', '2026-10-20': 'Oct 20' }[d] || d);
const league = (html.match(/const SX_FEED_LEAGUE=\{[^}]*\};/) || [''])[0];
let text = () => ['(the page has no sxFeedWarnText)'];
try { text = new Function('sxShortDay', `${league}\n${lift('sxFeedWarnText')}\nreturn sxFeedWarnText;`)(shortDay); } catch (e) { ok(false, `the warning's words come from the page: ${e.message}`); }
const H = { sports: {
  soccer: { warn: 'behind', league: 'seriea', saved: '2026-10-12', finished: '2026-11-01' },
  nhl: { warn: 'quiet', saved: '2026-10-20', finished: '2026-10-20' },
  nba: { saved: '2026-10-31', finished: '2026-10-31' },
} };
const s = text(H, 'soccer');
ok(s.length === 1 && s[0] === 'Soccer stats are behind in Serie A: saved through Oct 12, matches finished through Nov 1. Its records and Hot players may be out of date.', 'on its own tab, in the same words as before');
const n = text(H, 'nhl');
ok(n.length === 1 && /^No finished NHL games found since Oct 20\./.test(n[0]), 'games no longer being found');
ok(text(H, 'nba').length === 0 && text(H, 'nfl').length === 0, 'a current sport, and one with no row: nothing');
ok(text(H, 'picks').length === 2, 'Picks draws on all of them');
ok(text(null, 'nba').length === 0, 'and no answer yet: nothing');
ok(text({ sports: { nfl: { warn: 'behind', saved: null, finished: '2026-11-01' } } }, 'nfl')[0].includes('none saved lately'), 'no stats saved at all, said plainly');

console.log('\n-- the footer, word for word --');
const foot = (html.match(/<footer>([\s\S]*?)<\/footer>/) || [])[1] || '';
ok(foot.includes('Aimplified is a sports analytics and entertainment product. Nothing here is gambling advice. Projections are model outputs with stated uncertainty — respect the intervals. 21+ where applicable. If you or someone you know has a gambling problem, call 1-800-GAMBLER.'), 'what Aimplified is, and the 1-800-GAMBLER line');
ok(/is not affiliated with, endorsed by, or licensed by the NBA, the NHL, the NFL, MLB, any soccer league or federation, any team, PrizePicks or any sportsbook\./.test(foot), 'not affiliated');
ok(/© 2026 Aimplified · Data: The Odds API \(sportsbook and PrizePicks lines\) · ESPN · the NHL's stats API · MLB StatsAPI · Board refreshes every 5 minutes/.test(foot), 'the data line');
ok(['href="/track-record"', 'href="/methodology.html">Methodology', 'href="/legal.html">Terms &amp; Disclaimer', 'href="/legal.html#privacy">Privacy', 'href="/legal.html#responsible">Responsible Play'].every((w) => foot.includes(w)), 'Track Record, Methodology, Terms & Disclaimer, Privacy, Responsible Play');

console.log('\n-- home screen and link preview --');
const head = html.slice(0, html.indexOf('</head>'));
ok(/<title>Aimplified — Picks of the day<\/title>/.test(head), 'the title');
ok(/name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/.test(head), 'viewport-fit=cover, for the iPhone bottom bar');
ok(/<link rel="manifest" href="\/manifest\.webmanifest">/.test(head) && /<link rel="apple-touch-icon" href="\/icons\/apple-touch-icon\.png">/.test(head), 'the manifest and the home-screen icon');
ok(/name="apple-mobile-web-app-capable" content="yes"/.test(head) && /name="apple-mobile-web-app-title" content="Aimplified"/.test(head), 'opens like an app from the home screen');
ok(/name="theme-color" content="#[0-9a-fA-F]{6}"/.test(head), 'a theme colour (the page keeps it in step with the look)');
ok(/property="og:image" content="https:\/\/aimplified\.delexe\.workers\.dev\/og\.png"/.test(head) && /og:image:width" content="1200"/.test(head) && /og:image:height" content="630"/.test(head), 'the link preview picture, 1200 x 630');
ok(/name="twitter:card" content="summary_large_image"/.test(head), 'the large preview card');
ok(fs.existsSync(path.join(BOARD, 'og.png')) && fs.existsSync(path.join(BOARD, 'icons', 'apple-touch-icon.png')) && fs.existsSync(path.join(BOARD, 'manifest.webmanifest')), 'and the files they name exist');

console.log('\n-- the Entries log --');
ok(html.includes('"aimplified_entry_key"') || html.includes("'aimplified_entry_key'"), 'the same device key name as before, so a phone\'s log carries over');
ok(html.includes('fetch("/api/entries"') && html.includes('"x-entry-key"'), 'sent to /api/entries as x-entry-key');
ok(!/__AIM_TEST_NOKEY\s*=[^=]/.test(html) && !/__AIM_TEST_HOOKS\s*=[^=]/.test(html) && !/__AIM_SAMPLE_ENTRIES\s*=[^=]/.test(html) && !/__AIM_LOADBOARD\s*=[^=]/.test(html), 'nothing in the file turns on the test copy');

console.log('\n-- old addresses --');
const alias = html.match(/function sxHashAlias\(h\)\{\n const AL=(\{[^}]*\})/);
const AL = alias ? new Function(`return ${alias[1]}`)() : {};
ok(AL.slate === 'picks' && AL.liveNow === 'picks' && AL.nflBoard === 'nfl', '#slate and #liveNow open Picks, #nflBoard opens NFL');

console.log('\n-- a copy opened straight from a file --');
const fileJs = (html.match(/<\/title>\n<script>([\s\S]*?)<\/script>/) || [])[1] || '';
ok(fileJs.includes('location.protocol==="file:"'), 'a small script in <head>, before anything fetches');
function runFile(protocol) {
  const asked = [], links = [{ h: '/track-record' }, { h: '/legal.html#privacy' }];
  let ready = null;
  const win = { fetch: (u) => { asked.push(u); return 'ok'; } };
  win.fetch.bind = () => win.fetch;
  const doc = {
    addEventListener: (t, f) => { if (t === 'DOMContentLoaded') ready = f; },
    querySelectorAll: () => links.map((l) => ({ getAttribute: () => l.h, set href(v) { l.h = v; } })),
  };
  new Function('window', 'document', 'location', fileJs)(win, doc, { protocol });
  if (ready) ready();
  return { fetch: (u) => { win.fetch(u); return asked[asked.length - 1]; }, links: links.map((l) => l.h) };
}
const f = runFile('file:');
ok(f.fetch('/api/picks') === 'https://aimplified.delexe.workers.dev/api/picks' && f.fetch('/api/team-form?sport=nba') === 'https://aimplified.delexe.workers.dev/api/team-form?sport=nba', 'from a file, /api/... is read from the site');
ok(f.fetch('/api/entries') === '/api/entries', 'but never the Entries log');
ok(f.fetch('https://a.espncdn.com/x.png') === 'https://a.espncdn.com/x.png', 'and other addresses are left alone');
ok(f.links.every((h) => h.startsWith('https://aimplified.delexe.workers.dev/')), 'its links go to the site');
const w = runFile('https:');
ok(w.fetch('/api/picks') === '/api/picks' && w.links[0] === '/track-record', 'on the site itself, nothing changes');
ok(/const SX_TEST=!!window\.__AIM_TEST_NOKEY\|\|SX_FILE;/.test(html), 'a file copy never reads, makes or sends an entries key');
ok(html.includes("This copy isn\\u2019t on aimplified.delexe.workers.dev, so it can\\u2019t reach the live board."), 'a copy on another host says why the board can\'t load');

console.log('\n-- the owner\'s calls, kept on the new page (2026-12-25) --');
// Hot cards lead with the count against the line ("4 of 10 / Over 7.5"), in the plain view too; the
// lean is the tag at the foot (ca1a3a8, 29ec973: the Under tag came off the headline after the re-test).
const hc = lift('hcCardHTML');
ok(!/"Lean":"No lean"/.test(hc) && (hc.match(/\$\{c\.ln\.cleared\} of \$\{c\.seen\}/g) || []).length === 2, 'hot cards lead with "n of 10", plain view included, not "Lean Under 7.5"');
ok((hc.match(/Over \$\{c\.ln\.l\}/g) || []).length === 2, 'with "Over x" under it');
// No red, green or brown: hot is the live page's pink, warnings amber, "good" a light sky, over every look.
const nr = (html.match(/<style id="nored">([\s\S]*?)<\/style>/) || [])[1] || '';
const lastStyle = html.lastIndexOf('<style');
ok(nr && lastStyle === html.indexOf('<style id="nored">'), 'the colour rule is the last style on the page, so it wins over every look');
ok(/html\[data-mode=dark\],html\[data-mode=dark\]\[data-look\]\{--hot:#F06BC5;--hotT:#F06BC5;--coral:#FFB21E;--teal:#7DD3FC\}/.test(nr), 'dark: hot pink, warnings amber, good sky');
ok(/html\[data-mode=light\],html\[data-mode=light\]\[data-look\]\{--hot:#B0247F;--hotT:#B0247F;--coral:#9A6200;--teal:#0369A1\}/.test(nr), 'light: the same, darker');
ok(/html\[data-look\] \.hero,html\[data-look\] \.ci\{--coral:#9A6200\}/.test(nr), 'and inside the cards that set their own');
ok(!/\.hctag\.tl\{[^}]*--teal/.test(nr) && /\.hctag\.tl\{background:transparent;border:1px solid var\(--hot,var\(--pink\)\)/.test(nr), 'the hot-card lean tag is a pink outline, as on the live page');
// Today's legs as a list, not swipe cards (the owner, 2026-12-25: "let's use the list for now").
ok(/view:"picks",mode:"list",/.test(html), 'today\'s legs open as a list');
// It opens on the Classic look ("broadcast" in the code, "Classic" in the menu), dark (the owner, 2026-12-25).
ok(/theme:"dark",rec:"pp",look:"broadcast"\}/.test(html) && /LOOKN=\{broadcast:"Classic"\}/.test(html) && /<html lang="en" data-mode="dark">/.test(html), 'it opens on Classic, dark');

console.log('\n-- Search props on Picks, every sport in one search (the owner, 2026-12-25: option 1) --');
ok(/const SP_ALL=\["nba","nhl","nfl","soccer"\];/.test(html) && /function propRows\(k\)\{\n if\(k==="all"\)return SP_ALL\.flatMap\(propRows\);/.test(html), 'the rows for "all" are the NBA, NHL, NFL and (since Jan 2) soccer rows together, each keeping its sport');
ok(/function spAllHTML\(\)\{if\(!LIVE\)return "";SP_ALL\.forEach\(s=>\{if\(hasBoard\(s\)\)loadExtras\(s\)\}\);return spHTML\("all"\)\}/.test(html), 'Picks loads each sport with a board today and draws one search box');
ok((html.match(/<p class="propsnote">\$\{esc\(DATA\.propsNote\)\}<\/p>(?:<\/section>)?\$\{spAllHTML\(\)\}|<p class="propsnote">\$\{esc\(DATA\.propsNote\)\}<\/p>\$\{spAllHTML\(\)\}<\/section>/g) || []).length === 2, 'on the phone and the desktop Picks, under the legs');
ok(/if\(id==="sp"\)\{if\(v==="picks"\)return SP_ALL\.some\(hasBoard\)\?\{hash:"picks",sel:"#sp-all"/.test(html), 'the jump bar\'s Search props stays on Picks, at the box');
ok(/tip\.sp="Search NBA, NHL, NFL and soccer props, here on Picks"/.test(html) && /off=id==="sp"&&!p&&!spAll/.test(html), 'and says so, with no sport tag');
ok(/mkl\(r\.m\)\+" "\+r\.k\);/.test(html), 'typing nba, nhl or nfl narrows the search to that sport');
ok(/\(S\.view==="picks"&&SP_ALL\.includes\(k\)&&!\(document\.activeElement&&document\.activeElement\.id==="spq"\)\)\)render\(\)/.test(html), 'Picks fills in as each sport\'s props arrive, but not under a search being typed');

console.log('\n-- the other team\'s last five (the owner, 2026-12-26: "the opposing team\'s win-loss history", as the live page shows) --');
{
  const ofx = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'picks-ml-teamform-20261226.json'), 'utf8'));
  const oa = html.indexOf(' const oppKey=l=>{'), ob = html.indexOf(' const form5=(sp,key,before)=>{');
  ok(oa > 0 && ob > oa, 'the page finds the team each moneyline plays');
  const oppKey = oa > 0 ? new Function('TF', html.slice(oa, ob) + '\nreturn oppKey;')(ofx.tf) : () => null;
  const want = { 'Bengals ML': 'IND', 'Hurricanes ML': 'PIT', 'Vikings ML': 'WSH', 'Grizzlies ML': 'LAC', 'Blazers ML': 'WSH', 'Wild ML': 'WPG' };
  const got = ofx.legs.map((l) => [l.title, oppKey(l)]).map(([t, k]) => [t, k && (ofx.tf[ofx.legs.find((x) => x.title === t).sport].teams[k].ab || k)]);
  ok(got.every(([t, ab]) => want[t] === ab), `all six Dec 26 moneylines get their opponent: ${got.map(([t, ab]) => t.replace(' ML', '') + ' v ' + ab).join(', ')}`);
  ok(/o\.f5o=f5o;\(o\.form=o\.form\|\|\[\]\)\.push\(/.test(html), 'the opponent\'s last five is kept beside the pick\'s');
  ok(/\+\(both\?f5Row\(o,sp,"v "/.test(html), 'the squares show the opponent\'s row under the pick\'s');
  ok(/class="lq5 lq5o"/.test(html) && /Their opponent \\u00b7 /.test(html), 'list rows and the Why sheet name the opponent\'s record');
}

console.log('\n-- player photos on Picks (the owner, 2026-12-26: "add the player\'s image ... keep the team") --');
{
  const fa = html.indexOf('const faceUrl=(sp,id,team)=>{'), fb = html.indexOf('const legLogo=');
  ok(fa > 0 && fb > fa, 'the page has a photo for each player');
  const F = fa > 0 ? new Function('LG_REMOTE', 'lgo', 'esc', html.slice(fa, fb) + '\nreturn {faceUrl,face};')(true, (sp, t, sz) => `[logo ${t} ${sz}]`, (x) => x) : null;
  // ids as the Dec 26 props feeds send them: Dyson Daniels (NBA, ESPN), Mike Gesicki (NFL, ESPN), Erik Cernak (NHL, the NHL's own)
  ok(F && F.faceUrl('nba', '4869342', 'ATL') === 'https://a.espncdn.com/combiner/i?img=/i/headshots/nba/players/full/4869342.png&w=96&h=70', 'NBA: ESPN\'s headshot by the feed\'s id');
  ok(F && F.faceUrl('nfl', '3116164', 'CIN') === 'https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/3116164.png&w=96&h=70', 'NFL: ESPN\'s headshot (the props feed sends ESPN ids)');
  ok(F && F.faceUrl('nhl', '8478416', 'TBL') === 'https://assets.nhle.com/mugs/nhl/20262027/TBL/8478416.png', 'NHL: the NHL\'s own photo, by season and club');
  ok(F && F.face('nba', '4869342', 'ATL', 'md').includes('<span class="pfb">[logo ATL xs]</span>'), 'the team\'s logo sits in the photo\'s corner');
  ok(F && F.face('soccer', '123', 'ARS', 'md') === '[logo ARS md]' && F.face('nba', '', 'ATL', 'md') === '[logo ATL md]', 'no photo: the team logo, as before');
  ok(/aria-expanded="\$\{open\}">\$\{r\.k==="soccer"\?lgo\("soccer",r\.tid,"md",r\.team\):face\(r\.k,r\.pid,r\.team,"md"\)\}/.test(html), 'Search props rows show the photo (a soccer row its club crest: no soccer photos)');
  ok(/const legLogo=\(l,sz\)=>l\.prop&&l\.x&&l\.x\.pid\?face\(/.test(html) && /x:\{id:x\.legId,pid:P\?P\.id:null,/.test(html), 'Picks prop legs show the photo; moneylines keep the team logo');
  ok(/t\.classList\.contains\("pfi"\)\)\{const p=t\.parentNode;t\.remove\(\);if\(p\)p\.classList\.add\("pfx"\)/.test(html), 'a photo that fails to load falls back to the team logo');
}

console.log('\n-- projection on the wrong side of the line (the owner, 2026-12-26, after Dyson Daniels) --');
{
  const wa = html.indexOf('function pjWarn('), wb = html.indexOf('const ppChip=');
  ok(wa > 0 && wb > wa, 'the page can flag a projection on the wrong side');
  const pj = wa > 0 ? new Function('f1', html.slice(wa, wb) + '\nreturn pjWarn;')((n) => (Math.round(n * 10) / 10).toFixed(1)) : () => '';
  // Dec 26: Dyson Daniels Pts+Ast, Over 15.5 at 62% sharp, projection 15.0 (/api/nba-props)
  ok(/>\u26A0 0\.5 short<\/span>$/.test(pj(15, 15.5, 'Over')), 'Daniels Over 15.5, proj 15.0: "\u26A0 0.5 short"');
  ok(/>\u26A0 1\.8 over<\/span>$/.test(pj(4.3, 2.5, 'Under')), 'an Under with the projection above: "\u26A0 1.8 over"');
  ok(pj(16.2, 15.5, 'Over') === '' && pj(15.5, 15.5, 'Over') === '' && pj(null, 15.5, 'Over') === '', 'no tag with a cushion, on the line, or no projection');
  ok(/\$\{pjWarn\(r\.proj,ln,side\)\}/.test(html) && /ppChip\(l\)\+pjWarn\(l\.x&&l\.x\.proj,l\.line,l\.side\)/.test(html), 'on Search props rows and Picks prop rows');
  ok(/\.pjw\{[^}]*border:1px solid var\(--amb\)/.test(html), 'outlined, not red');
}

console.log('\n-- leaving a pick on a phone (the owner, 2026-12-28: "it won\'t let me leave that pick") --');
{
  const a = html.indexOf('let pkTrig='), c = html.indexOf('const pkClose='), b = html.indexOf('\n', c);
  ok(a > 0 && c > a, 'the pick panel opens and closes');
  const pop = (html.match(/addEventListener\("popstate",[^\n]*/) || [''])[0];
  ok(pop !== '', 'Back is listened for');
  const mk = new Function('S', 'history', 'render', 'hideToast', 'document', 'CSS', 'addEventListener', 'location',
    html.slice(a, b) + '\n' + pop + '\nreturn {pkOpen,pkClose};');
  const H = { stack: [null], state: null, pushState(st) { this.stack.push(st); this.state = st; }, back() { this.stack.pop(); this.state = this.stack[this.stack.length - 1]; setTimeout(() => L.popstate && L.popstate(), 0); } };
  const L = {}, S = { pk: null };
  const P = mk(S, H, () => {}, () => {}, { querySelector: () => null }, { escape: (x) => x }, (t, f) => { L[t] = f; }, { href: 'http://x/' });
  P.pkOpen('nba_ml:Knicks', 'pool~x');
  ok(S.pk === 'nba_ml:Knicks' && H.stack.length === 2, 'opening a pick adds one Back step');
  P.pkOpen('nba_ml:Heat', 'pool~y');
  ok(H.stack.length === 2, 'switching picks adds no second step');
  H.back(); await new Promise((r) => setTimeout(r, 5));
  ok(S.pk === null && H.stack.length === 1, "the phone's Back closes the pick and stays on the page");
  P.pkOpen('nba_ml:Knicks'); P.pkClose(); await new Promise((r) => setTimeout(r, 5));
  ok(S.pk === null && H.stack.length === 1, 'the X takes its Back step away, so Back later leaves nothing stuck');
  ok(/addEventListener\("hashchange",\(\)=>\{[^\n]*S\.pk=null/.test(html), 'a tab in the dock (or any new address) closes it');
  ok(/if\(S\.sheet\|\|S\.hsheet\|\|S\.pk\)\{S\.sheet=null;S\.hsheet=null;S\.pk=null;re=true\}/.test(html), 'a jump closes it');
  ok(/\.mlpbg,\.lmbg,\.scrim\{cursor:pointer/.test(html), 'a tap on the dark area counts on an iPhone (it needs cursor:pointer)');
  ok(/body\.mlpopen\{overflow:hidden/.test(html), 'the page behind stays put');
  ok(/\.mlp\{max-height:min\(88vh,calc\(var\(--vvh,88vh\) - 40px\)\)\}/.test(html) && /visualViewport\.addEventListener\("resize",vvSet\)/.test(html), 'the panel fits the screen you can see, so its X stays in view (Dec 28 phone shot: the X was off the top)');
  ok(/d>60&&S\.pk\)pkClose\(\)/.test(html), 'a swipe down on the top bar closes it');
  ok(/typing\|\|S\.sheet\|\|S\.hsheet\|\|S\.pk\)\)\{sxSchedule/.test(html), 'no redraw under an open pick');
}

console.log('\n-- a player prop on Picks is never a team to win (the owner, 2026-12-28: "NYG to win at 62%") --');
{
  const fxp = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'picks-ptd-20261228.json'), 'utf8'));
  const m = html.match(/ const isPropLeg=[^\n]*\n const ppSrc=[^\n]*\n const legs=\(j\.legs\|\|\[\]\)\.filter\(l=>!isPropLeg\(l\)\)/);
  ok(!!m, 'team legs and prop legs are split before the moneyline list is built');
  const split = m ? new Function('j', m[0].replace(/\.filter\(l=>!isPropLeg\(l\)\)$/, '.filter(l=>!isPropLeg(l))') + ';\nreturn {legs,ppSrc};')(fxp) : { legs: [], ppSrc: [] };
  ok(split.legs.length === 5 && split.legs.every((l) => /_ml$/.test(l.kind)), `Dec 28: the five moneylines stay teams (${split.legs.map((l) => l.title).join(', ')})`);
  ok(!split.legs.some((l) => /McCarthy/.test(l.title)), 'McCarthy Under 1.5 pass TDs is not drawn as "NYG to win"');
  ok(split.ppSrc.filter((l) => /McCarthy/.test(l.title)).length === 1, 'he stays once, as a prop');
  ok(/for\(const x of ppSrc\)\{/.test(html), 'the prop rows read from that list');
}

console.log('\n-- Check a price (the DraftKings price checker, ported from the live page) --');
const fx = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'picks-priced-20261225.json'), 'utf8'));
const a = html.indexOf('/* Check a price (ported'), b = html.indexOf('const pcxDraw');
ok(a > 0 && b > a, 'the checker is on the page');
const NOW = Date.parse('2026-12-25T09:15:00Z');
class FakeDate extends Date { static now() { return NOW; } }
const helpers = `const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const DT=s=>"T";const amFair=p=>p>=.5?-Math.round(p/(1-p)*100):Math.round((1-p)/p*100);const amTxt=a=>(a>0?"+":"\\u2212")+Math.abs(a);`;
const api = new Function('Date', 'DATA', helpers + html.slice(a, b) + '\nreturn {PCX,pcxFind,pcxOut,pcxHits,pcxHTML};');
const LG = { nhl: 'NHL', nba: 'NBA', nfl: 'NFL', mlb: 'MLB', ufc: 'UFC', lol: 'LoL', soccer: 'Soccer' };
const D = { kelly: fx.kelly, priced: fx.priced.map((x) => ({ ...x, lg: LG[x.sport] || String(x.sport).toUpperCase() })) };
const P = api(FakeDate, D);
ok(/<input type="search" class="pcx-q"[^>]*placeholder="Player, team or market"/.test(P.pcxHTML()) && P.pcxHTML().includes(`any of the ${fx.priced.length} sides priced here`), `a search box over all ${fx.priced.length} sides priced on Dec 25`);
const bears = P.pcxFind('bears');
ok(bears.length === 3 && bears.some((x) => x.label === 'Bears ML'), `"bears" finds the moneyline and both quarterbacks (${bears.length})`);
ok(P.pcxFind('nfl bears ml').length === 1, 'every word has to match');
ok(P.pcxOut() === 'Find a side above, then type its price.', 'nothing picked: it says what to do');
P.PCX.key = bears.find((x) => x.label === 'Bears ML').key;
ok(P.pcxOut().includes('Bears ML: fair 63.8%, which breaks even at <b>\u2212176</b>'), 'a side picked: its fair and break-even');
P.PCX.price = '-150';
ok(P.pcxOut() === 'At <b>\u2212150</b>: EV <b class="ok">+6.3%</b> on a 63.8% fair \u00b7 \u00BC Kelly <b>2.4%</b>', 'at \u2212150: EV +6.3% and a quarter Kelly of 2.4%, as the live page works it');
P.PCX.price = '-200';
ok(/EV <b>\u22124\.3%<\/b> \u00b7 no bet\. Bears ML needs \u2212176 or better\./.test(P.pcxOut()), 'at \u2212200: no bet, and the price it needs');
const dog = D.priced.find((x) => x.fair < 30);
P.PCX.key = dog.key; P.PCX.price = '+300';
ok(!dog || /\u215B Kelly/.test(P.pcxOut()) || /no bet/.test(P.pcxOut()), '+200 or longer is staked at an eighth');

console.log('\n-- the jump bar and Hot and cold (2026-12-25) --');
{
  const at = (view, simple) => new Function('JV', 'SIMPLE', `${lift('jumpOrder')}\nreturn jumpOrder();`)(() => view, () => simple).join();
  ok(at('picks', true) === 'lv,tl,ml,sp,hc', 'on Picks the shortcuts run in the page\'s order: Live, Top legs, Moneylines, Search props, Hot players');
  ok(at('sport', true) === 'lv,hc,ml,tl,sp', 'and on a sport tab in that page\'s');
  for (const fn of ['picksSimpleDesk', 'picksSimplePhone']) {
    const f = lift(fn), n = ['liveHTML()', 'kfHTML()', 'spAllHTML()', 'hcHTML()'].map((x) => f.indexOf(x));
    ok(n.every((v, i) => v > (i ? n[i - 1] : -1)), `${fn} draws the sections in that order`);
  }
  ok(/\["sp","#sp-all"\]/.test(lift('jspy')), 'Search props lights up while it is on screen');
  const mins = new Function(`const n1=v=>String(Math.round(v*10)/10);\n${lift('hcMins')}\nreturn hcMins;`)();
  ok(mins({ minBefore: 29.5, min5: 33.4 }) === 'Minutes 29.5 \u2192 33.4 (up 3.9)', 'minutes: more, and by how much');
  ok(mins({ minBefore: 31, min5: 27.8 }) === 'Minutes 31 \u2192 27.8 (down 3.2)', 'minutes: less, and by how much');
  ok(mins({ min5: 30 }) === '' && mins({}) === '', 'no minutes line where the feed has none');
  ok((lift('hcCardHTML').match(/c\.foot\?/g) || []).length === 2, 'both card layouts show minutes and what the opponent allows');
  ok(!/hcord"[^>]*hidden/.test(lift('hcHTML')), 'Leans first / Most over is never tucked away');
}

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
