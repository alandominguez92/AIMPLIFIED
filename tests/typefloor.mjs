// No text on the site is set below 11px (2026-10-12).
//
// At 1100px, 196 of 546 visible text elements (36%) were under 11px: 9 to
// 10.5px, mostly uppercase letter-spaced mono -- column heads, SHOW/SORT,
// source tags, team codes, "4 rows pulled". Sizes now come from tokens
// declared once in :root (--fsXs is the floor), and a literal below it
// anywhere -- the stylesheet, the CSS app.js injects, an inline style, an
// HTML page -- fails here.
//
// Also: the "sharp" / "model" / "needs price" tag under an edge was the only
// contrast failure measured, 2.5:1 in --textGhost. It reads in --textDim.
//
// Since 2026-11-30 the floor on a phone is 12px, and the sentences set in
// mono are Archivo (the design review's step 2): see below.
import fs from 'node:fs';
import path from 'node:path';
const BOARD = path.join(import.meta.dirname, '..');
const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '');
const files = ['style.css', 'app.js', 'index.html', 'track-record.html', 'methodology.html', 'legal.html'];

let fail = 0;
const ok = (c, m) => { console.log((c ? '  PASS  ' : '  FAIL  ') + m); if (!c) fail++; };

const css = strip(fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n'));
const base = css.slice(0, css.indexOf('[data-theme="light"]'));
ok(/--fsXs:\s*11px;/.test(base) && /--fsSm:\s*12px;/.test(base), 'the size tokens are declared in the base block: --fsXs 11px, --fsSm 12px');

console.log('\n-- no literal below the floor --');
for (const f of files) {
  const src = strip(fs.readFileSync(BOARD + '/' + f, 'utf8').replace(/\r\n/g, '\n'));
  const small = [...src.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].filter((m) => Number(m[1]) < 11);
  const svg = [...src.matchAll(/font-size="(\d+(?:\.\d+)?)"/g)].filter((m) => Number(m[1]) < 11);
  const all = small.concat(svg);
  ok(!all.length, all.length ? `${f}: ${all.length} below 11px (first: ${all[0][0]})` : `${f}: none`);
}

// Labels are sentence-case Archivo; mono is for numbers. 79% of the page's
// text was mono, most of it uppercase letter-spaced labels. A rule that sets
// mono and uppercases its text is one of those labels coming back.
console.log('\n-- labels are Archivo, not uppercase mono --');
const rules = (s) => [...strip(s).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim().split('\n').pop().trim(), body: m[2] }));
for (const f of ['style.css', 'app.js']) {
  const bad = rules(fs.readFileSync(BOARD + '/' + f, 'utf8').replace(/\r\n/g, '\n'))
    .filter((r) => /font-family:\s*var\(--mono\)/.test(r.body) && /text-transform:\s*uppercase/.test(r.body));
  ok(!bad.length, bad.length ? `${f}: ${bad.length} uppercase mono rules (first: ${bad[0].sel})` : `${f}: no uppercase mono label`);
}
// The sport tabs' sub-labels ("Most Likely", "Model + Picks") are labels too.
// At the 11px floor in letter-spaced mono the six tabs ran 52px past a 1280px
// screen.
const mini = rules(fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n')).filter((x) => x.sel === '.stab .mini' && /font-family/.test(x.body));
ok(mini.length && mini.every((x) => /font-family:\s*var\(--sans\)/.test(x.body)), 'the sport tabs\' sub-labels are Archivo');
// These four set no face of their own and inherit mono from their row.
for (const sel of ['.slate-summary .k', '.fsrc', '.pin-k', '.price-read .pr-k']) {
  const r = rules(fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n')).filter((x) => x.sel === sel);
  ok(r.length && r.every((x) => !/text-transform:\s*uppercase/.test(x.body)) && r.some((x) => /font-family:\s*var\(--sans\)/.test(x.body)),
    `${sel} is set in Archivo, sentence case`);
}

// On a phone the floor is 12px (2026-11-30, the design review's step 2). At 390, 36 of 174 text
// pieces on Picks and 173 of 490 on the NBA tab were 11-11.5px: the leg cards' game line and whose
// chance it is, the tiles' notes, the hit line over the boxes, the cards' counts. --fsXs is 12px
// from 640px down, and no literal sits under 12px but the sport tabs at 360 and below, where nine
// tabs fit a 320 screen only at 11-11.5px.
console.log('\n-- the phone floor is 12px --');
const phone = [...base.matchAll(/@media\s*\(max-width:\s*640px\)\s*\{\s*:root\s*\{([^}]*)\}/g)].map((m) => m[1]).join(' ');
ok(/--fsXs:\s*12px;/.test(phone), '--fsXs is 12px from 640px down, declared in the base block');
const pxUnder12 = (body) => [...body.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].some((m) => Number(m[1]) < 12);
for (const f of ['style.css', 'app.js']) {
  const under = rules(fs.readFileSync(BOARD + '/' + f, 'utf8').replace(/\r\n/g, '\n')).filter((r) => pxUnder12(r.body) && r.sel !== '.stab');
  ok(!under.length, under.length ? `${f}: ${under.length} rules set under 12px (first: ${under[0].sel})` : `${f}: nothing under 12px but the sport tabs at 360 and below`);
}
for (const f of ['index.html', 'track-record.html', 'methodology.html', 'legal.html', 'track-record.js']) {
  ok(!pxUnder12(strip(fs.readFileSync(BOARD + '/' + f, 'utf8'))), `${f}: nothing under 12px`);
}

// Sentences are Archivo with digits that line up; mono keeps the numbers that sit in columns (odds,
// tile values, the ten boxes, tables, the log). 13 sentences were mono when the review measured.
console.log('\n-- sentences and labels are Archivo --');
const css2 = rules(fs.readFileSync(BOARD + '/style.css', 'utf8').replace(/\r\n/g, '\n'));
const face = (sel) => { const r = css2.filter((x) => x.sel === sel); return r.length && r.some((x) => /font-family:\s*var\(--sans\)/.test(x.body)) && !r.some((x) => /font-family:\s*var\(--mono\)/.test(x.body)); };
const tab = (sel) => css2.some((x) => x.sel === sel && /font-variant-numeric:\s*tabular-nums/.test(x.body));
// The tiles' notes (.lc-ts) became For and Against's lines on 2026-12-01 (tests/legcase.mjs).
for (const sel of ['.lc-game', '.lc-meta', '.lc-case ul', '.tb-head', '.pp-projbar .bw-cush', '.pr-clear', '.pod-meta', '.pod-edge', '.pk-check-out', '.roi-clv-note', '.roi-chart-cap']) {
  ok(face(sel) && tab(sel), `${sel} is Archivo with tabular digits`);
}
for (const sel of ['.lc-pk', '.lc-chev', '.lc-case-h', '.pod-tg', '.calibration-xlabel', '.calibration-ylabel', '.model-health > summary span']) {
  ok(face(sel), `${sel}, a label, is Archivo`);
}
const px = (sel) => { const v = css2.filter((x) => x.sel === sel).map((x) => (x.body.match(/font-size:\s*([\d.]+)px/) || [])[1]).filter(Boolean); return v.length ? Number(v[v.length - 1]) : null; };
ok(px('.lc-game') === 13 && px('.lc-meta') === 13, 'the game line under a leg\'s name is 13px');
ok(px('.pod-edge') === 14 && px('.pk-check-out') === 14, 'the Picks of the day sentence and the price checker\'s answer are 14px');

console.log('\n-- contrast --');
const tag = (css.match(/\.cell-src\s*\{([^}]*)\}/) || [])[1] || '';
ok(tag && !/--textGhost/.test(tag) && /--textDim/.test(tag), 'the sharp/model tag is in --textDim, not --textGhost');

console.log(fail ? `\n${fail} FAILED` : '\nALL PASSED');
process.exit(fail ? 1 : 0);
