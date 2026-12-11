// "Last night", the entry ticket, and the chance ring (2026-10-28).
//
// The owner asked for a flashier page, saw mockups of three ideas, and asked
// for all three: a recap of yesterday at the top of Picks, the PrizePicks
// entry as a ticket to screenshot, and the top leg's chance as a ring that
// fills in. What has to hold:
//   - "Last night" is yesterday's legs graded -- the PrizePicks entry's from
//     the day its pool was first logged, the list's before -- its count, the
//     entry's units, the edge bets' day, and what left before the start; open
//     the first time a day shows on this device, folded after
//   - the ticket is the pool's top n legs (3 to start: the 3-pick Flex), More
//     or Less at each line, the chance all land, PrizePicks' payouts, the
//     worker's edge and stake for that size; 2 to 6 by a tap; no edge or stake
//     once a leg of it has started; Save image draws it for the phone
//   - the ring is the chance, gold at 75%+, green where a sportsbook price
//     beats its line; it fills from empty once a page load, after the tab's
//     first draws settle
//
// Real data: production's /api/picks at 1:47 PM Pacific on Oct 28
// (tests/fixtures/picks-entry-20261028.json: its pool, entries and day
// record) and its list at 1:50 AM (tests/fixtures/picks-ml-20261028.json).
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const F = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'picks-entry-20261028.json'), 'utf8'));
const ML = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'picks-ml-20261028.json'), 'utf8'));
const RealDate = Date;
const NOW = RealDate.parse('2026-10-28T20:47:36Z');

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n');
function lift(name) {
  let at = app.search(new RegExp(`\\n  (async )?function ${name}\\(`));
  if (at >= 0) { at++; let d = 0; for (let i = app.indexOf(') {', at) + 2; i < app.length; i++) { if (app[i] === '{') d++; else if (app[i] === '}' && --d === 0) return app.slice(at, i + 1); } }
  at = app.search(new RegExp(`\\n  (const|let) ${name}\\b`));
  if (at < 0) throw new Error(`app.js has no ${name}`);
  at++; let d = 0;
  for (let i = at; i < app.length; i++) { const c = app[i]; if ('{(['.includes(c)) d++; else if ('})]'.includes(c)) d--; else if (c === ';' && d === 0) return app.slice(at, i + 1); }
  throw new Error(`could not lift ${name}`);
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const store = {};
const env = {
  esc, Date: class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } },
  localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
  state: { bank: { amount: null, cap: 5 }, ticketN: null },
  // The recap's edge bets name their price and book (2026-10-30).
  AM: (n) => (n == null ? '—' : (n > 0 ? '+' + n : String(n))), bkLabel: (k) => ({ draftkings: 'DK', fanduel: 'FD', betmgm: 'MGM' }[k] || String(k).toUpperCase()),
  ptDayOf: (ms) => (ms ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(new RealDate(ms)) : null),
  shortDay: (ymd) => new RealDate(ymd + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }),
  pct0: (v) => (typeof v === 'number' ? `${Math.round(v)}%` : '—'),
  pickFace: (x) => `<i class="face" data-who="${esc((x.spec || {}).player || x.title)}"></i>`,
};
const names = ['pickIsTeam', 'pickTeamCode', 'pickTeamTag', 'moneyTxt', 'stakeTxt', 'recapSeenAtLoad', 'shortLeg', 'recapHtml', 'RECAP_ENTRY_MAX', 'recapDay', 'PP_PAY', 'ticketData', 'ticketHtml', 'RING_C', 'chanceRingSvg'];
let P;
// The seen-day read sits on the line after its declaration.
const seenRead = (app.match(/\n  (let recapSeenAtLoad = null;\n  try \{ recapSeenAtLoad = localStorage\.getItem\('aimplified_recap_seen'\); \} catch \(e\) \{[^}]*\})/) || [])[1];
if (!seenRead) { console.log('  FAIL  the seen-day read is not in app.js'); process.exit(1); }
const build = () => new Function(...Object.keys(env), names.map((n) => (n === 'recapSeenAtLoad' ? seenRead : lift(n))).join('\n')
  + `\nreturn { ${names.filter((n) => !/^[A-Z]/.test(n) && n !== 'recapSeenAtLoad').join(', ')} };`)(...Object.values(env));
try { P = build(); } catch (e) { console.log(`  FAIL  the pieces lift out of app.js (${e.message})`); process.exit(1); }

// ---- Last night ----------------------------------------------------------------------------------
console.log('-- Last night, Oct 28 for Oct 27 --');
const h = F.history;
const r1 = P.recapHtml(h, null);
console.log('  ' + text(r1));
// Since 2026-11-16 (the page brief's step 6) last night is the "Picks of the day" card, always
// open, rather than a fold that opened the first time a day showed (tests/podcard.mjs).
ok(/^<section class="pk-pod"/.test(r1) && !/<details class="pk-recap"/.test(r1), 'last night is the "Last night" card ("Picks of the day" till 2026-12-05), open, not a fold');
ok(text(r1).startsWith('Last night Oct 27 · logged as shown Minimize The list 2 of 3') && /✓ Celtics ✓ AS Roma ✗ Ducks/.test(text(r1)),
  "Tuesday's list: the Celtics and Roma landed, the Ducks lost");
ok(/Top 2 Power \+2\.00u/.test(text(r1)) && /Top 3 Flex \+0\.25u/.test(text(r1)) && /Off before the start: Harper U1\.5 3PM, would have landed/.test(text(r1)),
  "its units, and Dylan Harper's pulled under, which would have landed");
P = build();                                                  // a later page load on the same device
ok(P.recapHtml(h, null) === r1, 'the same on the next load');
const eb = { byDay: { '2026-10-27': { n: 4, hit: 3, units: 7.5, clvN: 4, beat: 4 } } };
// Since 2026-12-11 (rollout step 7, the "Picks refresh" board) the night's edge bets are Last night's
// third card: the count, each bet with its price and book (the close in its title), flat units, the close.
ok(/Edge bets 3 of 4[\s\S]*Flat \+7\.50u[\s\S]*Beat the close 4 of 4/.test(text(P.recapHtml(h, eb))), "and the edge bets' day, where it has one (the worker's byDay: tests/edgebets.mjs)");
// Which bets (2026-10-30): the worker's byDay carries each one now.
const eb2 = { byDay: { '2026-10-27': { ...eb.byDay['2026-10-27'], n: 2, hit: 1, bets: [{ label: 'Blazers ML', price: 400, book: 'draftkings', result: 'hit', beat: true }, { label: 'Over 2.5 goals', price: -105, book: 'fanduel', result: 'miss', beat: false }] } } };
ok(/title="Beat the close">✓ Blazers \+400 DK<\/span><span class="rc-chip rc-miss" title="Missed the close">✗ Over 2\.5 goals -105 FD</.test(P.recapHtml(h, eb2)), 'each bet by name, price and book, and whether it beat the close');
// An entry a void or tie cut down says what it paid as (2026-11-01).
const hc = { ...h, days: h.days.map((d) => (d.date !== '2026-10-27' ? d : { ...d, entries: { ...d.entries, f3: { wins: 2, pay: 3, net: 2, legs: 2 } } })) };
ok(/Top 3 Flex as a 2-pick \+2\.00u/.test(text(P.recapHtml(hc, null))), 'a Flex cut to two by a push: "Top 3 Flex as a 2-pick +2.00u"');
ok(P.shortLeg('Wendell Carter Jr Under 2.5 AST') === 'Carter Jr U2.5 AST' && P.shortLeg('Kyshawn George Over 0.5 BLK') === 'George O0.5 BLK' && P.shortLeg('Celtics ML') === 'Celtics',
  'legs by short names: "Carter Jr U2.5 AST", "George O0.5 BLK", "Celtics"');
ok(/Last night’s legs show here once they are graded/.test(P.recapHtml({ days: h.days.filter((d) => d.date !== '2026-10-27') }, null)), 'when yesterday has no day, the card says when it will');

// Today's legs as their games finish (2026-11-04), folded above last night's.
console.log('\n-- Today so far, Oct 28 --');
const todayPool = (results) => ['Celtics ML', 'AS Roma ML', 'Ducks ML'].map((label, i) => ({ label, result: results[i] }));
const withToday = (legs) => ({ ...h, days: [{ date: '2026-10-28', hit: 1, decided: 2, pending: 1, legs, pool: legs, entries: { p2: { wins: 1, pay: 0, net: -1 } } }, ...h.days] });
delete store.aimplified_recap_seen;
P = build();
const seenBefore = store.aimplified_recap_seen;
const t1 = P.recapDay(withToday(todayPool(['hit', 'miss', null])), null, '2026-10-28', true);
console.log('  ' + text(t1));
ok(text(t1).startsWith('Today so far Oct 28 PrizePicks entry 1 of 2 1 to go ✓✗'), 'named for today, how many landed, and how many to go');
ok(/<details class="pk-recap">/.test(t1) && !/ open>/.test(t1), 'folded: the count is on its face');
ok(store.aimplified_recap_seen === seenBefore, "and it doesn't use up last night's first showing");
ok(!/Top 2 Power/.test(t1), 'no entry yet: a later game can still put a leg above these');
const t2 = P.recapDay(withToday(todayPool(['hit', 'miss', 'hit'])), null, '2026-10-28', true);
ok(/Top 2 Power −1\.00u/.test(text(t2)) && !/to go/.test(text(t2)), 'with every leg decided, the entry shows');
const bothDays = P.recapHtml(withToday(todayPool(['hit', 'miss', null])), null);
ok(text(bothDays).startsWith('Last night Oct 27 ·') && /<\/p><details class="pk-recap"><summary><span class="rc-h">Today so far<\/span>/.test(bothDays),
  'folded under last night’s card (since 2026-11-16; it sat above the fold before)');
const none = P.recapHtml(withToday(todayPool([null, null, null])), null);
ok(!/Today so far/.test(none) && /^Last night Oct 27 ·/.test(text(none)), 'nothing decided today: last night alone');
P = build();

// The first night of the entry, at 12:15 AM on Oct 29: its NHL legs not yet
// graded, and the edge bets' first day (tests/fixtures/picks-record-20261029.json).
console.log('\n-- Last night, 12:15 AM Oct 29 for Oct 28 --');
const G = JSON.parse(fs.readFileSync(path.join(BOARD, 'tests', 'fixtures', 'picks-record-20261029.json'), 'utf8'));
env.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [RealDate.parse(G.asOf)])); } static now() { return RealDate.parse(G.asOf); } };
P = build();
const r2 = P.recapHtml(G.history, G.edgeRecord);
console.log('  ' + text(r2));
const d28 = G.history.days.find((d) => d.date === '2026-10-28');
// The entry is the top six (2026-11-13): Roslovic, seventh, was in no entry, and shows under it apart.
const pend = d28.pool.slice(0, 6).filter((x) => x.result == null).length;
ok(d28.pool.length === 7 && text(r2).startsWith(`Last night Oct 28 · logged as shown Minimize PrizePicks entry 2 of 3 · ${pend} still to grade`) && /✓ George O0\.5 BLK · Lehkonen O0\.5 PTS ✗ VanVleet U2\.5 3PM/.test(text(r2))
  && /Past the top 6, in no entry: · Roslovic O0\.5 PTS/.test(text(r2)),
  `the entry's legs, and the ${pend} NHL legs of its six still to grade said so; the seventh apart`);
ok(/<div class="rc-ent rc-eb"><div class="rc-cw"><b>Edge bets<\/b><span class="rc-n">1 of 5<\/span>/.test(r2) && /<li><span>Flat<\/span><b class="o">−2\.25u<\/b><\/li><li><span>Beat the close<\/span><b>4 of 5<\/b><\/li>/.test(r2) && /The list 9 of 9/.test(text(r2)),
  "the edge bets' first day: 1 of 5 and down, red on the units only -- 4 of 5 beat the close; the list 9 of 9");
env.Date = class extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW; } };
P = build();
ok(/\.rc-lines li > span \{ white-space:nowrap; \}/.test(css), '"Edge bets" on one line on a phone');

// ---- the entry ticket -----------------------------------------------------------------------------
console.log('\n-- the ticket --');
const pool = F.ppPool;
let t = P.ticketData({ entries: F.entries }, pool, true);
console.log('  ' + text(P.ticketHtml(t)));
const e3 = F.entries.find((e) => e.legs === 3);
ok(t.n === 3 && t.name === '3-pick Flex' && t.legs.map((l) => l.short).join() === 'Carter Jr,Flagg,George' && t.legs.map((l) => l.pick).join() === 'Less 2.5 AST,Less 6.5 AST,More 0.5 BLK',
  'it opens on the 3-pick Flex: Carter Less 2.5 AST, Flagg Less 6.5 AST, George More 0.5 BLK');
// PrizePicks' 3-pick Flex has paid 3x and 1x since Sept 18, 2026 (the owner's app, Nov 27).
ok(Math.round(t.all * 10) / 10 === e3.allLand && t.pays === '3 of 3 3x · 2 of 3 1x' && t.ev === e3.ev && t.stake === 2 && t.capped,
  `all three land ${Math.round(t.all)}% (the worker's ${e3.allLand}), pays 3x and 1x, +${t.ev}% at the 2% cap`);
// On a phone "2 of 3" split from its payout (2026-11-05): each payout wraps whole, its dot hanging off the right.
ok(/<b class="dots dots-r"><span class="dots-in"><span>3 of 3 3x <span class="dot">·<\/span><\/span> <span>2 of 3 1x<\/span><\/span><\/b>/.test(P.ticketHtml(t))
  && /Pays 3 of 3 3x · 2 of 3 1x/.test(text(P.ticketHtml(t))), 'each payout one bit that wraps whole, and it still reads the same');
env.state.ticketN = 2; t = P.ticketData({ entries: F.entries }, pool, true);
ok(t.name === '2-pick Power' && t.pays === 'both land 3x' && t.ev === F.entries.find((e) => e.legs === 2).ev && t.legs.length === 2, `a tap on 2: the Power, +${t.ev}%`);
env.state.ticketN = 6; t = P.ticketData({ entries: F.entries }, pool, true);
ok(t.legs.length === 6 && t.pays === '6 of 6 25x · 5 of 6 2x · 4 of 6 0.4x' && t.sizes.join() === '2,3,4,5,6' && /data-n="6" aria-pressed="true"/.test(P.ticketHtml(t)), 'on 6: every leg, and each size a tap away');
env.state.ticketN = null;
t = P.ticketData({ entries: F.entries }, pool, false);
ok(t.ev == null && !/¼ Kelly/.test(text(P.ticketHtml(t))) && !/edge/.test(text(P.ticketHtml(t))), 'once a leg has started, no edge or stake: the worker priced the whole pool');
env.state.bank = { amount: 500, cap: 5 };
ok(/¼ Kelly \$10 \(2%\) cap/.test(text(P.ticketHtml(P.ticketData({ entries: F.entries }, pool, true)))), 'the stake in dollars against a bankroll');
env.state.bank = { amount: null, cap: 5 };
ok(P.ticketData({ entries: F.entries }, pool.slice(0, 1), true) === null, 'no ticket for one leg');
ok(/case 'ticket-n': state\.ticketN = Number\(target\.dataset\.n\) \|\| 3; renderPicks\(\); break;/.test(app) && /case 'ticket-save': saveTicketImage\(\); break;/.test(app)
  // The canvas moved into entryImage on 2026-11-16, so the slip saves one the same way.
  && /entryImage\(\{/.test(lift('saveTicketImage'))
  && /cv\.toBlob\(/.test(lift('entryImage')) && /navigator\.canShare && navigator\.canShare\(\{ files: \[file\] \}\)/.test(lift('entryImage')),
  'Save image draws it on a canvas, to the share sheet where the phone has one, else a download');
ok(/\+ ticketHtml\(ticketData\(d, ppLegs, whole\)\)/.test(lift('renderPicks')), "on the entry's card, under its legs");

// ---- the chance ring ------------------------------------------------------------------------------
console.log('\n-- the ring --');
const C = 2 * Math.PI * 34;
const off = (p) => Math.round(C * (1 - p / 100) * 10) / 10;
const carter = pool[0], hou = ML.legs.find((x) => /^Rockets ML/.test(x.title)), nyk = ML.legs.find((x) => /^Knicks ML/.test(x.title));
const rc = P.chanceRingSvg(carter), rh = P.chanceRingSvg(hou), rn = P.chanceRingSvg(nyk);
ok(/class="hl-ring gold"/.test(rc) && rc.includes(`stroke-dashoffset:${off(carter.p)}`), `Carter at ${carter.p}%: gold, filled to ${carter.p}%`);
ok(/class="hl-ring edge"/.test(rh) && hou.ev > 0, `the Rockets at -305 (+${hou.ev}% EV): green, the price beats the line`);
ok(/class="hl-ring"/.test(rn) && nyk.ev < 0 && nyk.p < 75, `the Knicks at ${nyk.p}%, short of their price: the plain ring`);
ok(/<div class="hl-p ring\$\{good \? ' good' : ''\}"><span class="hl-pct">\$\{pct0\(x\.p\)\}<\/span><span class="hl-pk">chance<\/span>\$\{chanceRingSvg\(x\)\}<\/div>/.test(lift('heroLegHtml')),
  'round the top leg\'s number');
ok(/picksAnimate\(grid\);\n  \}/.test(app) && /grid\.classList\.add\('pk-pre'\);[\s\S]*?setTimeout\(\(\) => \{\s*picksAnimDone = true;\s*grid\.classList\.remove\('pk-pre'\);\s*grid\.classList\.add\('bars-in'\);/.test(lift('picksAnimate'))
  && /\.pk-pre \.hl-ring \.rg-f \{ stroke-dashoffset:var\(--rc\) !important; \}/.test(css) && /\.bars-in \.hl-ring \.rg-f \{ animation:ringIn/.test(css),
  'it fills once a page load, held empty until the first draws settle');
ok(/@media \(max-width:560px\)[^}]*\{[^]*?\.pk-entries-ev li/.test(css) && /\.tk-legs \{ display:grid; grid-template-columns:repeat\(auto-fill, minmax\(80px, 1fr\)\)/.test(css), 'three legs across on a phone');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
