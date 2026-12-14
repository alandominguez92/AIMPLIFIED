// The projection on a row (2026-12-14). The owner: "how can we make the projection on the picks more
// visible? It can feel a bit hard to read", then, of the four mocked options (design/proj/), "go with C
// and the outlined ⚠, all four tabs". What has to hold:
//   - "PROJ 25.9 vs line 17.5": the projection in large mono type, the line beside it
//   - the cushion as a sky tag ("8.4 cushion"); the wrong side of the line as an outlined warning,
//     as the site's other warnings: "⚠ 1.8 over" on an Under, "⚠ 1.8 short" on an Over, the full
//     words in its title. No red on a leg (the approved redesign), so no new colour.
//   - one helper for Picks' rows, the NBA/NHL/NFL Search props rows and Soccer's
// The numbers are the Dec 14 NFL board's, read off the local look (Jaylen Warren O 17.5 receiving
// yards, projection 25.9; Jakobi Meyers U 53.5 receiving yards, projection 55.3).
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const app = fs.readFileSync(BOARD + '/app.js', 'utf8').replace(/\r\n/g, '\n');
const css = fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n');
let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };
function lift(name) {
  let at = app.indexOf(`\n  function ${name}(`);
  if (at >= 0) { at++; let d = 0; for (let i = app.indexOf(') {', at) + 2; i < app.length; i++) { if (app[i] === '{') d++; else if (app[i] === '}' && --d === 0) return app.slice(at, i + 1); } }
  at = app.indexOf(`\n  const ${name} =`);
  return at >= 0 ? app.slice(at + 1, app.indexOf(';\n', at) + 1) : null;
}
const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const src = lift('rfProjHtml');
if (!src) { console.log('  FAIL  app.js has no rfProjHtml'); console.log('\n1 FAILED'); process.exit(1); }
const rfProjHtml = new Function('esc', `${lift('rfNum')}\n${src}\nreturn rfProjHtml;`)(esc);

console.log('\n-- the tag --');
const warren = rfProjHtml(25.9, 17.5, 8.4, true);
ok(text(warren) === 'Proj 25.9 vs line 17.5 8.4 cushion', `a cushion: "${text(warren)}"`);
ok(/<b>25\.9<\/b>/.test(warren) && /class="rf-pjt on">8\.4 cushion</.test(warren), 'the projection its own large number, the cushion a sky tag');
const meyers = rfProjHtml(55.3, 53.5, -1.8, false);
ok(text(meyers) === 'Proj 55.3 vs line 53.5 ⚠ 1.8 over', `an Under the projection is over: "${text(meyers)}"`);
ok(/class="rf-pjt off" title="1\.8 over the line">/.test(meyers), 'an outlined warning, the full words in its title');
const short = rfProjHtml(2.1, 2.5, -0.4, true);
ok(text(short) === 'Proj 2.1 vs line 2.5 ⚠ 0.4 short' && /title="0\.4 short of the line"/.test(short), `an Over the projection falls short of: "${text(short)}"`);
ok(text(rfProjHtml(2.5, 2.5, 0, true)) === 'Proj 2.5 vs line 2.5 on the line' && /class="rf-pjt">on the line</.test(rfProjHtml(2.5, 2.5, 0, true)), 'right on it: a plain tag');
ok(text(rfProjHtml(12.34, null, null, false)) === 'Proj 12.3', 'no line read: the projection alone, to a tenth');

console.log('\n-- the three rows draw it --');
const body = (name) => lift(name) || '';
ok(/k \? rfProjHtml\(k\.proj, k\.line, k\.c, k\.over\)/.test(body('rfRowHtml')), "Picks' rows");
ok(/rfProjHtml\(v\.proj, v\.line, c, v\.side !== 'Under'\)/.test(body('nbPropRowHtml')) && /rfProjHtml\(v\.proj, null, null, false\)/.test(body('nbPropRowHtml')), 'the NBA, NHL and NFL Search props rows');
ok(/rfProjHtml\(r\.proj, l\.line, c, l\.side !== 'Under'\)/.test(body('socSearchRowHtml')), "Soccer's");
ok(!['rfRowHtml', 'nbPropRowHtml', 'socSearchRowHtml'].some((n) => /<b>Proj \$\{/.test(body(n))), 'none keeps the old small "Proj 25.9 8.4 cushion"');

console.log('\n-- the look --');
const rule = (sel) => { const m = new RegExp(`\\n${sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} \\{([^}]*)\\}`).exec(css); return m ? m[1] : ''; };
ok(/font-family:var\(--mono\)/.test(rule('.rf-r2 .rf-pj > b')) && /font-size:18px/.test(rule('.rf-r2 .rf-pj > b')), 'the number in 18px mono, up from 13px');
ok(/color:var\(--hit\)/.test(rule('.rf-pjt.on')) && /color-mix\(in srgb, var\(--hit\) 16%, transparent\)/.test(rule('.rf-pjt.on')), 'the cushion tag sky blue on a sky tint');
ok(/border-color:var\(--flag\)/.test(rule('.rf-pjt.off')) && /background:none/.test(rule('.rf-pjt.off')) && /border-color:var\(--flag\)/.test(rule('.rf-chip.rf-w')),
  "the warning outlined in --flag, as the other warnings' chips");
ok(!/danger|#[0-9a-f]{3,6}\b/i.test(['.rf-pj', '.rf-pjk', '.rf-r2 .rf-pj > b', '.rf-pjv', '.rf-pjt', '.rf-pjt.on', '.rf-pjt.off'].map(rule).join(' ')), 'tokens only, and no red');
ok(/flex-wrap:wrap/.test(rule('.rf-pj')) && /white-space:nowrap/.test(rule('.rf-pjt')), 'on a narrow phone the tag wraps whole, never inside itself');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
