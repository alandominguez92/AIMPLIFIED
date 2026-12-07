/* Track Record — the audit page: the PrizePicks entry and each kind of leg Picks of the day carries
 * (from /api/pick-rules), and the MLB batter unders, folded until spring (/api/track-record).
 *
 * One rule governs this file: nothing here is written as a literal. Every figure
 * and every sentence that makes a claim about the record is derived from
 * the API, so the page cannot drift away from the database the way a
 * hand-maintained "55.1%" in the markup eventually does.
 *
 * The second rule is about which way it is allowed to be wrong. Where a number
 * is ambiguous, the page states the reading that is worse for us — an interval
 * containing break-even reads "we cannot yet tell", never "we're profitable".
 */
(function () {
  'use strict';

  var base = (window.AIMPLIFIED_API_BASE || '').trim();
  var API = (base === 'same-origin' || base === '/' || base === '') ? '' : base.replace(/\/$/, '');

  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var num = function (n, d) { return n == null ? '—' : Number(n).toFixed(d == null ? 1 : d); };
  var signed = function (n, d) { return n == null ? '—' : (n > 0 ? '+' : '') + Number(n).toFixed(d == null ? 1 : d); };
  var money = function (p) { return p == null ? '—' : (p > 0 ? '+' + p : String(p)); };
  var plural = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };

  // Theme toggle, kept in step with the board so a reader who set light there
  // does not land on a dark page here.
  try {
    // The board's key is aimplified_theme (underscore). This page used
    // aimplified-theme (hyphen), so light chosen on the board never reached
    // here. The board's key first; the old one as a fallback.
    var saved = localStorage.getItem('aimplified_theme') || localStorage.getItem('aimplified-theme');
    if (saved === 'light' || saved === 'dark') document.documentElement.setAttribute('data-theme', saved);
  } catch (e) { /* private mode — the default theme is fine */ }
  // The phone's status bar follows the page, as on the board (--field in each theme).
  function paintStatusBar() {
    var bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = document.documentElement.getAttribute('data-theme') === 'light' ? '#F2F4F8' : '#0a0d12';
  }
  paintStatusBar();
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-action="toggle-theme"]');
    if (!t) return;
    var next = document.documentElement.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    paintStatusBar();
    try { localStorage.setItem('aimplified_theme', next); localStorage.setItem('aimplified-theme', next); } catch (err) { /* not essential */ }
  });

  // The sport tabs as the main page shows them (2026-12-04, design step 6): out of season the MLB
  // tab leaves the row until March 1 (app.js placeMlbTab; since 2026-12-05, the owner's "yes until
  // MLB season starts"; the record below keeps MLB's fold), and a sport with no games today greys,
  // one under way wears a dot (app.js applyTabs, from /api/tabs).
  function mlbInSeason(now) { var m = (now || new Date()).getMonth(); return m >= 2 && m <= 9; }
  function placeMlbTab(now) {
    var tab = document.querySelector('.stab[data-sport="mlb"]');
    if (tab) tab.hidden = !mlbInSeason(now);
  }
  var TAB_SPORT_NAME = { mlb: 'MLB', nfl: 'NFL', nba: 'NBA', nhl: 'NHL', soccer: 'soccer', ufc: 'UFC', lol: 'League of Legends' };
  function applyTabs(t, tabs) {
    var s = (t && t.sports) || {};
    Array.prototype.forEach.call(tabs, function (tab) {
      var k = tab.dataset.sport, x = s[k];
      if (!x || !TAB_SPORT_NAME[k]) return;
      var live = Number(x.live) || 0, idle = !(Number(x.today) > 0) && !live;
      var what = k === 'ufc' ? ['fight', 'fights'] : k === 'soccer' || k === 'lol' ? ['match', 'matches'] : ['game', 'games'];
      tab.classList.toggle('idle', idle);
      tab.classList.toggle('live', live > 0);
      var title = live ? live + ' ' + TAB_SPORT_NAME[k] + ' ' + (live === 1 ? what[0] : what[1]) + ' live' : idle ? 'No ' + TAB_SPORT_NAME[k] + ' ' + what[1] + ' today' : '';
      if (title) tab.setAttribute('title', title); else tab.removeAttribute('title');
    });
  }
  placeMlbTab();
  fetch(API + '/api/tabs', { headers: { accept: 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (t) { applyTabs(t, document.querySelectorAll('.stab[data-sport]')); })
    .catch(function () { /* the tabs stay as they are */ });

  // The MLB batter unders, folded until spring (2026-12-04): their record fills the fold and its
  // summary line. A failure says so inside the fold; the page above stands without it.
  fetch(API + '/api/track-record', { headers: { accept: 'application/json' } })
    .then(function (r) { return r.json(); })
    .then(render)
    .catch(function (err) {
      $('trMlbMeta').textContent = 'the record could not be loaded';
      $('trStrip').innerHTML = '<div class="tr-err">The graded record did not load ('
        + esc(err && err.message ? err.message : String(err))
        + '). Nothing is shown rather than a partial or cached figure — a record you '
        + 'cannot trust to be current is worse than none.</div>';
    });

  // ---- The PrizePicks entry, and each kind of leg (2026-11-27; 2026-12-04) ----
  // From /api/pick-rules: the entry's units day by day, every kind of leg Picks of the day has
  // carried, its record at its bar, its place on the list and each change to it, dated. As
  // everywhere on this page, every figure and every reason is the API's; this only lays them out.
  fetch(API + '/api/pick-rules', { headers: { accept: 'application/json' } })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then(function (j) {
      $('trEyebrow').textContent = eyebrowText(j);
      renderPp(j);
      renderRules(j);
    })
    .catch(function (err) {
      $('trEyebrow').textContent = 'the record could not be loaded';
      $('trRules').innerHTML = '<div class="tr-err">What is on Picks did not load ('
        + esc(err && err.message ? err.message : String(err)) + ').</div>';
      $('trRulesSec').hidden = false;
    });

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // "2026-11-24" -> "Nov 24". Pacific days, read as written: through a Date they could shift a day.
  function day(ymd) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(ymd || ''));
    return m ? MONTHS[Number(m[2]) - 1] + ' ' + Number(m[3]) : String(ymd || '');
  }
  // Units as Picks writes them, a true minus, trailing zeros dropped: +18.8u, −1u, +0.65u.
  function units(v) {
    var a = Math.round(Math.abs(Number(v) || 0) * 100) / 100;
    return (v > 0 ? '+' : v < 0 ? '−' : '') + a + 'u';
  }
  function pctSigned(v) { return v == null ? '—' : (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '%'; }

  function eyebrowText(j) {
    var e = j && j.entries, kinds = (j && j.kinds) || [];
    var parts = ['graded nightly'];
    if (e && e.since) parts.push('the PrizePicks entry since ' + day(e.since));
    if (kinds.length) parts.push(plural(kinds.length, 'kind') + ' of leg');
    return parts.join(' · ');
  }

  // ---- The PrizePicks entry (2026-12-04, design step 6) ----------------------
  // Every entry size's units since the pool's first day, a line each, the size picked on Picks
  // (aimplified_entry_size: 2 is the Power, 3 to 6 the Flex) drawn in gold and the rest in grey.
  // The chips pick the gold line here only; Picks keeps its own size.
  var SIZE_KEY = { 2: 'p2', 3: 'f3', 4: 'f4', 5: 'f5', 6: 'f6' };
  var BOOK_NAME = { draftkings: 'DraftKings', fanduel: 'FanDuel' };
  var PP = null;

  function savedSizeKey() {
    try { return SIZE_KEY[Number(localStorage.getItem('aimplified_entry_size'))] || 'p2'; } catch (e) { return 'p2'; }
  }
  // "Top 2 Power, 75%+" -> "2 Power, 75%+", for a chip.
  function chipLabel(s) { return String(s.label || s.key).replace(/^Top /, ''); }

  // Each size's running total after every closed day, from 0 the day before the first:
  // { dates: [first-1, d1, d2, ...], x: [0, days since, ...], lines: { key: [0, cum, ...] } }.
  // Days are placed by the calendar, so a day with no entry shows as a gap in time, not a step.
  function ymdNum(ymd) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : NaN; }
  function ppSeries(daily, sizes) {
    var keys = sizes.map(function (s) { return s.key; });
    var cum = {}, lines = {};
    keys.forEach(function (k) { cum[k] = 0; lines[k] = [0]; });
    var first = daily.length ? ymdNum(daily[0].date) : 0;
    var out = { dates: [null], x: [0], lines: lines };
    daily.forEach(function (d) {
      out.dates.push(d.date);
      out.x.push(ymdNum(d.date) - first + 1);
      keys.forEach(function (k) {
        var v = d.e && d.e[k];
        if (typeof v === 'number') cum[k] = Math.round((cum[k] + v) * 100) / 100;
        lines[k].push(cum[k]);
      });
    });
    return out;
  }
  // The plot's margins: the units' ticks on the left, the chosen line's total on the right.
  var TRC = { L: 40, R: 58, T: 14, B: 26 };
  // Round tick steps, at most about five ticks over the range.
  function niceTicks(lo, hi) {
    var span = Math.max(hi - lo, 1), steps = [1, 2, 5, 10, 20, 25, 50, 100], step = steps[steps.length - 1];
    for (var i = 0; i < steps.length; i++) if (span / steps[i] <= 5) { step = steps[i]; break; }
    var t = [], a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step;
    for (var v = a; v <= b + 1e-9; v += step) t.push(Math.round(v * 100) / 100);
    return t;
  }
  // The chart, drawn at the width it is shown at so its text stays its own size on a phone.
  // Grey lines first, the chosen one on top with its end dot (a ring in the panel's colour) and
  // its total at the end. Text wears the text tokens, never the line's colour.
  function ppChartSvg(series, sizes, chosen, W, H) {
    var L = TRC.L, R = TRC.R, T = TRC.T, B = TRC.B;
    var all = [];
    sizes.forEach(function (s) { all = all.concat(series.lines[s.key]); });
    var ticks = niceTicks(Math.min.apply(null, all.concat([0])), Math.max.apply(null, all.concat([0])));
    var lo = ticks[0], hi = ticks[ticks.length - 1], xMax = series.x[series.x.length - 1] || 1;
    var X = function (v) { return L + (W - L - R) * v / xMax; };
    var Y = function (v) { return T + (H - T - B) * (hi - v) / (hi - lo || 1); };
    var f = function (n) { return Math.round(n * 10) / 10; };
    var path = function (k) {
      return series.lines[k].map(function (v, i) { return (i ? 'L' : 'M') + f(X(series.x[i])) + ' ' + f(Y(v)); }).join('');
    };
    var grid = ticks.map(function (t) {
      return '<line class="' + (t === 0 ? 'trc-zero' : 'trc-grid') + '" x1="' + L + '" x2="' + (W - R) + '" y1="' + f(Y(t)) + '" y2="' + f(Y(t)) + '"/>'
        + '<text class="trc-axis" x="' + (L - 8) + '" y="' + f(Y(t) + 4) + '" text-anchor="end">' + esc(units(t).replace(/u$/, '')) + '</text>';
    }).join('');
    var xl = [[1, 'start'], [series.dates.length - 1, 'end']];
    if (W >= 480 && series.dates.length > 6) xl.splice(1, 0, [Math.round((series.dates.length - 1) / 2), 'middle']);
    var xLabels = xl.map(function (p) {
      return '<text class="trc-axis" x="' + f(X(series.x[p[0]])) + '" y="' + (H - 6) + '" text-anchor="' + p[1] + '">' + esc(day(series.dates[p[0]])) + '</text>';
    }).join('');
    var ctx = sizes.filter(function (s) { return s.key !== chosen; })
      .map(function (s) { return '<path class="trc-ctx" d="' + path(s.key) + '"/>'; }).join('');
    var sel = series.lines[chosen] || [0];
    var ex = X(series.x[sel.length - 1]), ey = Y(sel[sel.length - 1]);
    var me = sizes.filter(function (s) { return s.key === chosen; })[0] || {};
    return '<svg class="trc" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" tabindex="0"'
      + ' aria-label="' + esc(chipLabel(me) + ': ' + units(sel[sel.length - 1]) + ' since ' + day(series.dates[1]) + '. Arrow keys step through the days.') + '">'
      + grid + xLabels + ctx
      + '<path class="trc-sel" d="' + path(chosen) + '"/>'
      + '<circle class="trc-dot" cx="' + f(ex) + '" cy="' + f(ey) + '" r="4"/>'
      + '<text class="trc-end" x="' + f(ex + 8) + '" y="' + f(ey + 4) + '">' + esc(units(sel[sel.length - 1])) + '</text>'
      + '<line class="trc-x" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" visibility="hidden"/>'
      + '</svg>';
  }
  function ppTableHtml(sizes, chosen) {
    return tableHtml(['Entry', 'Days', 'Won', 'Units', 'ROI'], sizes.map(function (s) {
      return ['<div class="tr-era"><b>' + esc(chipLabel(s)) + '</b>' + (s.refunds ? '<span class="tr-era-note">' + plural(s.refunds, 'refund') + '</span>' : '') + '</div>',
        String(s.days), String(s.won), cellTone(units(s.units), s.units), cellTone(pctSigned(s.roi), s.roi)];
    }), sizes.map(function (s) { return s.key === chosen ? 'tr-sel' : ''; }));
  }
  function ppHeadHtml(s, since) {
    if (!s) return '';
    return '<div class="tr-pp-k">' + esc(s.label) + ' · since ' + esc(day(since)) + '</div>'
      + '<div class="tr-pp-v tone-' + (s.units > 0 ? 'good' : s.units < 0 ? 'bad' : 'dim') + '">' + esc(units(s.units)) + '</div>'
      + '<div class="tr-pp-n">won ' + s.won + ' of ' + plural(s.days, 'day') + (s.roi != null ? ' · ROI ' + esc(pctSigned(s.roi)) : '') + '</div>';
  }
  function chipsHtml(sizes, chosen) {
    return sizes.map(function (s) {
      var on = s.key === chosen;
      return '<button type="button" class="tr-size' + (on ? ' on' : '') + '" data-size="' + esc(s.key) + '" aria-pressed="' + on + '">'
        + '<i aria-hidden="true"></i>' + esc(chipLabel(s)) + '</button>';
    }).join('');
  }

  function renderPp(j) {
    var e = j && j.entries;
    var sizes = e && (e.sizes || []).filter(function (s) { return s.days; });
    if (!e || !sizes || !sizes.length || !Array.isArray(e.daily) || !e.daily.length) return;
    var chosen = savedSizeKey();
    if (!sizes.some(function (s) { return s.key === chosen; })) chosen = sizes[0].key;
    PP = { e: e, sizes: sizes, chosen: chosen, series: ppSeries(e.daily, sizes), at: null };
    $('trPpSub').textContent = 'one unit an entry at PrizePicks’ standard payouts';
    $('trSizes').onclick = function (ev) {
      var b = ev.target.closest('.tr-size');
      if (!b || b.dataset.size === PP.chosen) return;
      PP.chosen = b.dataset.size;
      drawPp();
    };
    var foot = ['An entry is each day’s best legs by chance in the PrizePicks pool: the top two as a 2-pick Power '
      + '(the 75%+ Power only on a day with two legs at 75% or better) and the top three to six as a Flex. '
      + 'It waits until every leg has graded, and a void or tie comes out as PrizePicks pays it.'];
    var ed = j.edge;
    if (ed && ed.n) {
      foot.push('<b>' + esc(BOOK_NAME[ed.book] || ed.book || 'Book') + ' edge bets</b> since ' + esc(day(ed.since)) + ': '
        + ed.hit + ' of ' + ed.n + ', ' + esc(units(ed.units)) + ' flat'
        + (ed.clv && ed.clv.n ? ', beat the close ' + ed.clv.beat + ' of ' + ed.clv.n : '') + '.');
    }
    $('trPpFoot').innerHTML = foot.map(function (s) { return '<p>' + s + '</p>'; }).join('');
    $('trPpSec').hidden = false;
    drawPp();
    var t;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(drawChart, 150); });
  }
  function drawPp() {
    var me = PP.sizes.filter(function (s) { return s.key === PP.chosen; })[0];
    $('trPpHead').innerHTML = ppHeadHtml(me, PP.e.since);
    $('trSizes').innerHTML = chipsHtml(PP.sizes, PP.chosen);
    $('trPpTable').innerHTML = ppTableHtml(PP.sizes, PP.chosen);
    drawChart();
  }
  function drawChart() {
    var host = $('trChart');
    var W = Math.max(260, Math.floor(host.clientWidth || 600)), H = W < 520 ? 200 : 240;
    host.innerHTML = ppChartSvg(PP.series, PP.sizes, PP.chosen, W, H) + '<div class="trc-tip" hidden></div>';
    wireChart(host, W);
  }
  // The crosshair finds the day: pointer or arrow keys. One readout lists every size at that day,
  // the chosen one first, each with a short line in its colour; names go in as text.
  function wireChart(host, W) {
    var svg = host.querySelector('svg'), tip = host.querySelector('.trc-tip'), line = svg.querySelector('.trc-x');
    var s = PP.series, L = TRC.L, R = TRC.R, xMax = s.x[s.x.length - 1] || 1;
    var px = function (i) { return L + (W - L - R) * s.x[i] / xMax; };
    function show(i) {
      if (i == null || i < 1) { line.setAttribute('visibility', 'hidden'); tip.hidden = true; PP.at = null; return; }
      PP.at = i;
      var x = px(i);
      line.setAttribute('x1', x); line.setAttribute('x2', x); line.setAttribute('visibility', 'visible');
      tip.textContent = '';
      var h = document.createElement('div'); h.className = 'trc-tip-d'; h.textContent = day(s.dates[i]); tip.appendChild(h);
      var order = PP.sizes.slice().sort(function (a, b) { return (b.key === PP.chosen) - (a.key === PP.chosen); });
      order.forEach(function (z) {
        var row = document.createElement('div'); row.className = 'trc-tip-r' + (z.key === PP.chosen ? ' on' : '');
        var k = document.createElement('i'); row.appendChild(k);
        var v = document.createElement('b'); v.textContent = units(s.lines[z.key][i]); row.appendChild(v);
        var n = document.createElement('span'); n.textContent = chipLabel(z); row.appendChild(n);
        tip.appendChild(row);
      });
      tip.hidden = false;
      var tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(W - tw, x + (x > W / 2 ? -tw - 12 : 12))) + 'px';
    }
    function nearest(clientX) {
      var r = svg.getBoundingClientRect(), x = clientX - r.left, best = 1;
      for (var i = 1; i < s.x.length; i++) if (Math.abs(px(i) - x) < Math.abs(px(best) - x)) best = i;
      return best;
    }
    svg.addEventListener('pointermove', function (ev) { show(nearest(ev.clientX)); });
    svg.addEventListener('pointerleave', function () { show(null); });
    svg.addEventListener('blur', function () { show(null); });
    svg.addEventListener('keydown', function (ev) {
      if (ev.key !== 'ArrowLeft' && ev.key !== 'ArrowRight' && ev.key !== 'Home' && ev.key !== 'End') return;
      ev.preventDefault();
      var n = s.x.length - 1, i = PP.at || n;
      i = ev.key === 'Home' ? 1 : ev.key === 'End' ? n : Math.max(1, Math.min(n, i + (ev.key === 'ArrowLeft' ? -1 : 1)));
      show(i);
    });
    if (PP.at) show(PP.at);
  }

  // ---- Each kind of leg (2026-11-27; a table since 2026-12-04) -----------------
  // One row a kind: its name and its bar, how it has landed, a bar of that rate against the
  // break-even of PrizePicks' 6-pick Flex (the tick), and its place. The rate's colour is the
  // site's verdict: teal at or above the break-even, coral under it, grey on a record not yet
  // proven or a kind off the list. Its dated changes fold under it.
  var PLACE = { on: ['On Picks', 'good'], held: ['Held off', 'bad'], off: ['Off Picks', 'dim'] };
  function kindTone(k, flexPct) {
    var r = k.record;
    if (!r || !r.n || !r.proven || k.status !== 'on' || flexPct == null) return 'mu';
    return r.hitRate >= flexPct ? 'ok' : 'lo';
  }
  function kindRowsHtml(j) {
    var kinds = (j && j.kinds) || [], flex = (j && j.flex) || {};
    return kinds.map(function (k) {
      var place = PLACE[k.status] || [k.status, 'dim'];
      var r = k.record, sub, rate = '<span class="tr-dash">—</span>', bar = '';
      if (!r) sub = 'record not read just now';
      else if (!r.n) sub = 'no graded legs yet';
      else {
        sub = r.hit + ' of ' + r.n + ' landed';
        if (!r.proven) sub += ' · fewer than ' + esc(j.provenN) + ' graded';
        if (r.since && r.since.n) sub += ' · ' + r.since.hit + ' of ' + r.since.n + ' (' + num(r.since.hitRate) + '%) since ' + esc(day(r.since.from));
        var tone = kindTone(k, flex.pct);
        rate = '<b class="tr-kind-pct tr-kind-' + tone + '">' + num(r.hitRate) + '%</b>';
        bar = '<span class="tr-kind-bar" aria-hidden="true"><i class="tr-kind-' + tone + '" style="width:' + Math.max(0, Math.min(100, r.hitRate)) + '%"></i>'
          + (flex.pct != null ? '<em style="left:' + flex.pct + '%"></em>' : '') + '</span>';
      }
      var parts = (k.parts || []).map(function (p) { return esc(p.label) + ' ' + p.hit + ' of ' + p.n + ' (' + num(p.hitRate) + '%)'; }).join(' · ');
      var log = (k.changes || []).map(function (c) {
        return '<li><span class="tr-date">' + esc(day(c.date)) + '</span><span>' + esc(c.what) + '</span></li>';
      }).join('');
      var n = (k.changes || []).length;
      return '<div class="tr-kind tr-kind-' + esc(k.status) + '">'
        + '<div class="tr-kind-name"><b>' + esc(k.label) + '</b>'
        + '<span class="tr-kind-sub">listed at ' + esc(k.min) + '%+ · ' + sub + '</span>'
        + (parts ? '<span class="tr-kind-sub">' + parts + '</span>' : '') + '</div>'
        + '<div class="tr-kind-rate">' + rate + bar + '</div>'
        + '<div class="tr-kind-place"><span class="tr-tag tr-tag-' + place[1] + '">' + esc(place[0]) + '</span>'
        + (k.since ? '<span class="tr-kind-since">since ' + esc(day(k.since)) + '</span>' : '') + '</div>'
        + (log ? '<details class="tr-kind-log"><summary>' + plural(n, 'change') + ', dated</summary><ol class="tr-rule-log">' + log + '</ol></details>' : '')
        + '</div>';
    }).join('');
  }

  function renderRules(j) {
    var kinds = (j && j.kinds) || [];
    if (!kinds.length) return;
    var flex = j.flex || {};
    $('trRules').innerHTML = kindRowsHtml(j);
    var foot = [];
    if (flex.pct != null) {
      foot.push('<span class="tr-pill tr-pill-caution">The tick is ' + num(flex.pct) + '%</span> what each leg of a '
        + esc(flex.label) + ' has to land for the entry to break even at PrizePicks’ payouts.');
    }
    if (j.note) foot.push(esc(j.note));
    if (j.loggedOnly && j.loggedOnly.length) foot.push('Logged and graded, never on Picks: ' + esc(j.loggedOnly.join('; ')) + '.');
    if (j.next) foot.push('<b>' + esc(day(j.next.date)) + '</b>: ' + esc(j.next.what) + '.');
    $('trRulesFoot').innerHTML = foot.map(function (s) { return '<p>' + s + '</p>'; }).join('');
    $('trRulesSec').hidden = false;
  }

  function render(j) {
    var bu = j && j.batterUnders;
    if (!bu || !bu.n) {
      $('trMlbMeta').textContent = 'nothing graded yet';
      $('trStrip').innerHTML = '<div class="tr-err">Nothing has graded yet. The record starts '
        + 'with the first posted under and only ever grows — rows are never removed.</div>';
      return;
    }

    // The fold's line: the season's size and result, and when the board comes back.
    $('trMlbMeta').textContent = bu.n.toLocaleString() + ' graded · hit ' + num(bu.winRate) + '% · '
      + units(bu.units) + ' · back in spring';

    // ---- Headline strip -------------------------------------------------
    // Median, not mean: these prices straddle zero, and an averaged American
    // price is not a number that means anything.
    var cells = [
      // "The one market we post" until Picks of the day (2026-11-27): the panel above lists the rest.
      { k: 'Graded picks', v: bu.n.toLocaleString(), note: 'Batter unders only. Nothing is removed after the fact.' },
      { k: 'Hit rate', v: num(bu.winRate) + '%', note: 'Break-even across these prices is ' + num(bu.breakEven) + '%.' },
      { k: 'Units', v: signed(bu.units), tone: bu.units > 0 ? 'good' : bu.units < 0 ? 'bad' : null,
        note: '1u flat, sportsbook pricing. ROI ' + signed(bu.roi) + '%.' },
      { k: 'Typical price', v: money(bu.medianPrice), note: 'Median posted price. Unders on the 1.5 are juiced, which is why the hit rate has to be high.' },
    ];
    $('trStrip').innerHTML = cells.map(function (c) {
      return '<div class="tr-cell"><div class="tr-k">' + esc(c.k) + '</div>'
        + '<div class="tr-v' + (c.tone ? ' tone-' + c.tone : '') + '">' + esc(c.v) + '</div>'
        + '<div class="tr-n">' + esc(c.note) + '</div></div>';
    }).join('');

    renderEdge(bu);
    renderTiers(j.buTierBreakdown || []);
    renderEras(j.eraBreakdown || []);
    renderClv(j, bu);
    renderLog(j.log || [], j.logAll || [], bu, j.logScope || { postedN: (j.log||[]).length, allN: (j.logAll||[]).length, allNote: '' });
  }

  // ---- Is the edge real? ------------------------------------------------
  // The whole section turns on beatsBreakEven, which is null when the interval
  // contains break-even. Null is the interesting case and gets the honest
  // sentence: the sample cannot distinguish a small real edge from none.
  function renderEdge(bu) {
    if (bu.ci == null || bu.breakEven == null) return;
    var verdict = bu.beatsBreakEven === true
      ? 'the interval sits entirely above break-even, so this sample does show an edge'
      : bu.beatsBreakEven === false
        ? 'the interval sits entirely below break-even, so this sample shows a real loss'
        : 'the interval contains break-even, so the honest answer is <b>we cannot yet tell</b>';

    $('trEdgeProse').innerHTML =
      'At these prices a bet has to win <b>' + num(bu.breakEven) + '%</b> of the time just to stay level. '
      + 'We are hitting <b>' + num(bu.winRate) + '%</b> over ' + bu.n.toLocaleString() + ' graded picks. '
      + 'The 95% interval on that hit rate runs ' + num(bu.ci.lo) + '% to ' + num(bu.ci.hi) + '%, and '
      + verdict + '.';

    // Domain is chosen to contain the interval and break-even with a margin,
    // then rounded outward — a fixed 50-60 window silently clips a sample that
    // wanders outside it, and a clipped interval reads as a narrower one.
    var lo = Math.floor(Math.min(bu.ci.lo, bu.breakEven, bu.winRate) - 2);
    var hi = Math.ceil(Math.max(bu.ci.hi, bu.breakEven, bu.winRate) + 2);
    var pct = function (v) { return ((v - lo) / (hi - lo)) * 100; };

    $('trCI').innerHTML =
      '<div class="ci-axis">'
      + '<div class="ci-band" style="left:' + pct(bu.ci.lo) + '%;width:' + (pct(bu.ci.hi) - pct(bu.ci.lo)) + '%"></div>'
      + '<div class="ci-mark" style="left:' + pct(bu.winRate) + '%"></div>'
      + '<div class="ci-be" style="left:' + pct(bu.breakEven) + '%"></div>'
      + '</div>'
      + '<div class="ci-lab ci-lab-be" style="left:' + pct(bu.breakEven) + '%">break-even ' + num(bu.breakEven) + '%</div>'
      + '<div class="ci-lab ci-lab-us" style="left:' + pct(bu.winRate) + '%">us ' + num(bu.winRate) + '%</div>'
      + '<div class="ci-ticks"><span>' + lo + '%</span><span>' + hi + '%</span></div>';

    $('trCINote').innerHTML = '<span class="tr-pill tr-pill-model">95% CI</span> On ' + bu.n.toLocaleString()
      + ' picks the interval runs ' + num(bu.ci.lo) + '% to ' + num(bu.ci.hi) + '%. '
      + (bu.beatsBreakEven === null
        ? 'Break-even sits inside it, so this sample cannot separate a small real edge from none at all. '
          + 'That is not evidence the edge is absent either — it is evidence the question is still open. '
        : '')
      + 'ROI over the same rows is ' + signed(bu.roi) + '%'
      + (bu.roiP != null ? ' (p ' + num(bu.roiP, 3) + ')' : '')
      + ' — the figure that already accounts for every price correctly.';
    $('trEdgeCard').hidden = false;
  }

  // ---- By tier ----------------------------------------------------------
  function renderTiers(rows) {
    if (!rows.length) return;
    var TIER_LABEL = { play: 'Play', '1': 'T1', '2': 'T2', '3': 'T3' };
    // Hit rate rather than the W–L string: these slices differ by an order of
    // magnitude in size, and a rate is the only column you can read down.
    $('trTierTable').innerHTML = tableHtml(
      ['Tier', 'Graded', 'Hit', 'Units', 'ROI', 'p'],
      rows.map(function (t) {
        var name = '<div class="tr-era"><b>' + esc(TIER_LABEL[t.tier] || t.tier) + '</b>'
          + (t.sub ? '<span class="tr-era-note">' + esc(t.sub) + '</span>' : '') + '</div>';
        return [name, t.n.toLocaleString(), num(t.hit) + '%',
          cellTone(signed(t.units), t.units), cellTone(signed(t.roi) + '%', t.roi),
          t.p == null ? '<span class="tr-dash">—</span>' : num(t.p, 2)];
      }));

    // The claim is computed, not asserted: if a tier ever does clear the bar the
    // sentence has to change, and a hardcoded one would not.
    var sig = rows.filter(function (t) { return t.p != null && t.p < 0.05 && t.roi > 0; });
    $('trTierFoot').innerHTML = '<span class="tr-pill tr-pill-caution">Read this</span> '
      + (sig.length
        ? esc(sig.map(function (t) { return TIER_LABEL[t.tier] || t.tier; }).join(', '))
          + ' clears p&lt;0.05 with a positive return. Every other tier does not.'
        : 'No tier clears p&lt;0.05. The ordering has produced no separation we can stand behind, '
          + 'which is why the board stopped ranking picks and now only says play or pass. '
          + 'Treat a tier label as a label, not a strength.');
    $('trTierSec').hidden = false;
  }

  // ---- By pricing era ---------------------------------------------------
  function renderEras(rows) {
    if (!rows.length) return;
    var TAG_CLASS = { contaminated: 'bad', unknown: 'bad', legacy: 'dim', current: 'good' };
    $('trEraTable').innerHTML = tableHtml(
      ['Era', 'Graded', 'Hit', 'Units', 'ROI', 'p'],
      rows.map(function (e) {
        var tag = e.tag ? '<span class="tr-tag tr-tag-' + (TAG_CLASS[e.tag] || 'dim') + '">' + esc(e.tag) + '</span>' : '';
        var thin = e.thin ? '<span class="tr-tag tr-tag-dim">n too small</span>' : '';
        // A thin era's ROI renders neutral rather than green or red. Colouring
        // +14.7% on seven picks green states a result the sample cannot support.
        var roiCell = e.thin
          ? '<span class="tone-dim">' + esc(signed(e.roi) + '%') + '</span>'
          : cellTone(signed(e.roi) + '%', e.roi);
        return ['<div class="tr-era"><b>' + esc(e.era) + '</b>' + tag + thin
            + (e.note ? '<span class="tr-era-note">' + esc(e.note) + '</span>' : '') + '</div>',
          e.n.toLocaleString(), num(e.hit) + '%',
          e.thin ? '<span class="tone-dim">' + esc(signed(e.units)) + '</span>' : cellTone(signed(e.units), e.units),
          roiCell,
          e.p == null ? '<span class="tr-dash">—</span>' : num(e.p, 2)];
      }), rows.map(function (e) { return e.warn ? 'row-contaminated' : ''; }));

    // The caveat is aimed at whichever era actually looks best, because that is
    // the row a reader will anchor on. If the top performer is one we cannot
    // stand behind, the footer has to say so by name rather than in general.
    var warned = rows.filter(function (e) { return e.warn; });
    // Whichever era leads on return is the row a reader anchors on, so the
    // footer addresses that row by name. There are two separate ways it can be
    // misleading and they need different sentences: the number cannot be
    // attributed, or there is not enough of it to be a number at all.
    var best = rows.reduce(function (m, e) {
      return (e.roi != null && (!m || e.roi > m.roi)) ? e : m;
    }, null);
    var lead = '';
    if (best && best.thin) {
      lead = 'The strongest return here is <b>' + esc(best.era) + '</b> at ' + signed(best.roi) + '%, '
        + 'on ' + plural(best.n, 'pick') + '. That is too few to be a result — small samples produce '
        + 'extreme numbers, which is exactly why it sits at the top. ';
    } else if (best && best.warn) {
      lead = 'The strongest return here is <b>' + esc(best.era) + '</b> at ' + signed(best.roi) + '%, '
        + 'and it is one of the rows we cannot stand behind. ';
    }

    $('trEraFoot').innerHTML = (warned.length || (best && best.thin))
      ? '<span class="tr-pill tr-pill-danger">Do not read the top row as our best era</span> ' + lead
        + (warned.length
          ? esc(warned.map(function (e) { return e.era; }).join(' and '))
            + (warned.length > 1 ? ' are flagged' : ' is flagged')
            + ' because the return cannot be attributed to a read on the market — either the fair line '
            + 'came from the same book we bet, or the pricing was never recorded. They stay on this '
            + 'page: deleting an era we do not like would flatter the record.'
          : '')
      : 'Eras are listed oldest first. Ordering them by return would hide when each one ran.';
    $('trEraSec').hidden = false;
  }

  // ---- CLV --------------------------------------------------------------
  function renderClv(j, bu) {
    if (j.clv == null || !j.clvN) return;
    var excluded = j.clvLineMoved || 0;
    $('trClvBody').innerHTML =
      '<div class="tr-big tone-model">' + signed(j.clv, 2) + '%</div>'
      + '<p>Average move in the vig-free market toward our side between posting and first pitch, '
      + 'across ' + j.clvN.toLocaleString() + ' comparable picks. '
      + (j.clvBeatRate != null ? 'The line moved our way on ' + num(j.clvBeatRate) + '% of them. ' : '')
      + '</p>'
      + (excluded
        ? '<p class="tr-note">' + excluded.toLocaleString() + ' more picks are excluded because the '
          + 'line itself moved, which makes entry and close different bets. They are left out rather '
          + 'than counted as zero — counting them would quietly pull the average toward nothing.</p>'
        : '');
    $('trClvCard').hidden = false;
  }

  // ---- The log ----------------------------------------------------------
  // Scope is stored so re-rendering after a toggle does not re-fetch. The two
  // populations are genuinely different records, not a filter on one — which is
  // exactly why switching has to change the note as well as the rows.
  var LOG_SCOPE = 'posted';
  var LOG_DATA = null;

  function renderLogScope() {
    var host = $('trLogScope');
    if (!host || !LOG_DATA) return;
    var opts = [
      { key: 'posted', label: 'Posted unders', n: LOG_DATA.scope.postedN },
      { key: 'all', label: 'Full model log', n: LOG_DATA.scope.allN },
    ];
    host.innerHTML = opts.map(function (o) {
      return '<button type="button" class="tr-scope' + (o.key === LOG_SCOPE ? ' active' : '') + '"'
        + ' data-scope="' + o.key + '">' + esc(o.label)
        + '<span class="tr-scope-n">' + o.n.toLocaleString() + '</span></button>';
    }).join('');
    host.onclick = function (e) {
      var b = e.target.closest('.tr-scope');
      if (!b || b.dataset.scope === LOG_SCOPE) return;
      LOG_SCOPE = b.dataset.scope;
      renderLogScope();
      renderLog(LOG_DATA.posted, LOG_DATA.all, LOG_DATA.bu, LOG_DATA.scope);
    };
  }

  function renderLog(posted, all, bu, scope) {
    LOG_DATA = { posted: posted, all: all, bu: bu, scope: scope };
    var rows = LOG_SCOPE === 'all' ? all : posted;
    if (!rows.length) return;
    var RESULT_TONE = { win: 'good', loss: 'bad', push: 'dim' };
    // The note carries the warning, because these rows sit under headline stats
    // they are not part of. Saying "full log" without saying that would let a
    // reader count a K prop toward a record that never included one.
    $('trLogSub').textContent = LOG_SCOPE === 'all'
      ? scope.allNote
      : 'the posted market — these are the picks every number above describes';
    renderLogScope();
    $('trLog').innerHTML = tableHtml(
      ['Date', 'Pick', 'Market', 'Price', 'Call', 'Result', 'CLV'],
      rows.map(function (r) {
        // Strikeout rows are keyed by game, not by player, so they carry a team
        // and no pitcher name. "— BAL" reads as missing data; "BAL starter" says
        // what the row actually is. A dash is for a value we expected and lack.
        var who = r.player
          ? '<b>' + esc(r.player) + '</b>'
            + (r.team ? ' <span class="tr-team">' + esc(r.team) + '</span>' : '')
          : (r.team ? '<b>' + esc(r.team) + ' starter</b>' : '<span class="tr-dash">—</span>');
        var pick = '<span class="tr-pick">' + rowFace(r) + '<span>' + who + '<span class="tr-line">' + esc(r.side) + ' ' + esc(r.line) + '</span></span></span>';
        return [
          '<span class="tr-date">' + esc(r.date) + '</span>',
          pick,
          esc(r.market || '—'),
          money(r.price),
          // A row that was never posted says so, rather than borrowing a tier
          // chip that would imply it was once a candidate.
          r.posted === false ? '<span class="tr-dash">not posted</span>'
            : esc(r.tier === 'play' ? 'Play' : 'T' + r.tier),
          '<span class="tone-' + (RESULT_TONE[r.result] || 'dim') + '">' + esc(r.result) + '</span>',
          // Zero CLV is grey, never red: it is "the line did not move", not a loss.
          r.clv == null ? '<span class="tr-dash">—</span>' : cellTone(signed(r.clv) + '%', r.clv),
        ];
      }));
    var total = LOG_SCOPE === 'all' ? scope.allN : bu.n;
    $('trLogFoot').textContent = 'Graded from the official box score the morning after. '
      + 'Showing the most recent ' + rows.length + ' of ' + total.toLocaleString()
      + (LOG_SCOPE === 'all'
        ? ' graded model rows. Only the posted unders are in the record above.'
        : ' graded picks — the tables above describe the whole sample.');
    $('trLogSec').hidden = false;
  }

  // A row's club (2026-12-06, the owner's "show team logos and pictures on all stats"): MLB's
  // mark by the team's id, over its code, in app.js's avatar markup and style.css's .hs (the ids
  // are app.js's MLB_TEAM_ID; tests/clubmarks.mjs holds the two equal). Not the player's photo:
  // MLB's photo server gave every player the same home-plate graphic on Dec 6, Judge's too, at
  // any size or referrer. A mark that fails is taken away, leaving the code.
  var MLB_TEAM_ID = {
    ARI: 109, AZ: 109, ATL: 144, BAL: 110, BOS: 111, CHC: 112, CWS: 145, CHW: 145, CIN: 113, CLE: 114,
    COL: 115, DET: 116, HOU: 117, KC: 118, KCR: 118, LAA: 108, LAD: 119, MIA: 146, MIL: 158, MIN: 142,
    NYM: 121, NYY: 147, ATH: 133, OAK: 133, PHI: 143, PIT: 134, SD: 135, SDP: 135, SF: 137, SFG: 137,
    SEA: 136, STL: 138, TB: 139, TBR: 139, TEX: 140, TOR: 141, WSH: 120, WSN: 120,
  };
  function rowFace(r) {
    var code = String(r.team || '').toUpperCase();
    if (!/^[A-Z]{2,3}$/.test(code)) return '';
    var id = Object.prototype.hasOwnProperty.call(MLB_TEAM_ID, code) ? MLB_TEAM_ID[code] : null;
    return '<span class="hs hs-team' + (id ? '' : ' hs-none') + '" aria-hidden="true"><span class="hs-mono">' + code + '</span>'
      + (id ? '<img class="hs-img" src="https://www.mlbstatic.com/team-logos/' + id + '.svg" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">' : '')
      + '</span>';
  }
  document.addEventListener('error', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.classList && t.classList.contains('hs-img')) {
      var box = t.parentElement;
      t.remove();
      if (box) box.classList.add('hs-none');
    }
  }, true);
  document.addEventListener('load', function (e) {
    var t = e.target;
    if (t && t.tagName === 'IMG' && t.classList && t.classList.contains('hs-img') && t.parentElement) t.parentElement.classList.add('hs-loaded');
  }, true);

  // ---- shared -----------------------------------------------------------
  // Zero renders neutral, never red. Zero units is not a loss and a bare zero
  // never takes a minus sign.
  function cellTone(text, v) {
    var cls = v == null || v === 0 ? 'dim' : v > 0 ? 'good' : 'bad';
    return '<span class="tone-' + cls + '">' + esc(text) + '</span>';
  }

  function tableHtml(heads, rows, rowClasses) {
    return '<div class="tr-thead">' + heads.map(function (h, i) {
      return '<span' + (i === 0 ? '' : ' class="tr-r"') + '>' + esc(h) + '</span>';
    }).join('') + '</div>'
      + rows.map(function (cells, ri) {
        return '<div class="tr-tr ' + ((rowClasses && rowClasses[ri]) || '') + '">'
          + cells.map(function (c, i) { return '<span' + (i === 0 ? '' : ' class="tr-r"') + '>' + c + '</span>'; }).join('')
          + '</div>';
      }).join('');
  }
})();
