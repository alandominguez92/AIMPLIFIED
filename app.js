(function () {
  'use strict';

  // ---------------------------------------------------------------------
  // DATA LAYER — mock data shaped like the real feeds it stands in for. Used
  // only offline (file:// / localhost); the deployed site pulls live data from:
  //   - MLB StatsAPI (schedule, scores, season stats, transactions)
  //   - The Odds API (DraftKings + FanDuel lines: strikeouts, batter props, h2h)
  // The model (projections, edges, tiers, percentiles) is computed in worker.js.
  // Keep the shape of each object identical and the rest of this file
  // (filtering, sorting, compare mode, theming) needs no changes.
  // ---------------------------------------------------------------------

  const RAW_GAMES = [
    { id: 'g1', matchup: 'DET @ LAD', subline: 'Skubal v. Yamamoto · 7:10 PT', time: 1, pick: 'Skubal O 6.5 Ks', odds: -115, edge: 5.8, interval: '5.6 – 9.1', tier: 1, weather: 'Out wind 6mph · Park +3% Ks', weatherTone: 'positive',
      stats: [ { label: 'CSW%', value: 94, tone: 'hot' }, { label: 'Whiff%', value: 91, tone: 'hot' }, { label: 'Opp Chase', value: 78, tone: 'warm' } ],
      ml: { pick: 'LAD ML', teamAbbr: 'LAD', winProb: 71, price: -225, edge: 4.2, tier: 1, homeAbbr: 'LAD', awayAbbr: 'DET', homeWinProb: 71, awayWinProb: 29 },
      rl: { pick: 'LAD -1.5', teamAbbr: 'LAD', side: 'fav', point: -1.5, price: -115, edge: 4.5, tier: 1, modelAgrees: true, fairSource: 'pinnacle', homeAbbr: 'LAD', awayAbbr: 'DET', homePoint: -1.5, awayPoint: 1.5, homePrice: -115, awayPrice: -105, homeCoverPct: 58, awayCoverPct: 42, homeEdge: 4.5, awayEdge: -2.0, modelFavAbbr: 'LAD', modelFavPct: 71 } },
    { id: 'g2', matchup: 'NYY @ HOU', subline: 'Cole v. Valdez · 5:10 PT', time: 3, pick: 'Valdez U 5.5 Ks', odds: 102, edge: 3.4, interval: '3.1 – 6.2', tier: 2, weather: 'Roof closed · Neutral park', weatherTone: 'textDim',
      stats: [ { label: 'CSW%', value: 82, tone: 'warm' }, { label: 'Whiff%', value: 77, tone: 'warm' }, { label: 'Opp Chase', value: 61, tone: 'warm' } ],
      ml: { pick: 'HOU ML', teamAbbr: 'HOU', winProb: 64, price: -166, edge: 3.1, tier: 2, homeAbbr: 'HOU', awayAbbr: 'NYY', homeWinProb: 64, awayWinProb: 36 },
      rl: { pick: 'NYY +1.5', teamAbbr: 'NYY', side: 'dog', point: 1.5, price: -140, edge: 2.2, tier: 'pass', modelAgrees: false, fairSource: 'pinnacle', homeAbbr: 'HOU', awayAbbr: 'NYY', homePoint: -1.5, awayPoint: 1.5, homePrice: 120, awayPrice: -140, homeCoverPct: 55, awayCoverPct: 45, homeEdge: -1.0, awayEdge: 2.2, modelFavAbbr: 'HOU', modelFavPct: 64 } },
    { id: 'g3', matchup: 'BOS @ TOR', subline: 'Bello v. Gausman · 4:07 PT', time: 2, pick: 'Bello U 4.5 Ks', odds: -120, edge: 4.6, interval: '2.8 – 5.5', tier: 1, weather: 'Roof closed · Neutral park', weatherTone: 'textDim',
      stats: [ { label: 'CSW%', value: 88, tone: 'hot' }, { label: 'Whiff%', value: 85, tone: 'hot' }, { label: 'Opp Chase', value: 70, tone: 'warm' } ],
      ml: { pick: 'TOR ML', teamAbbr: 'TOR', winProb: 55, price: -122, edge: 1.8, tier: 3, homeAbbr: 'TOR', awayAbbr: 'BOS', homeWinProb: 55, awayWinProb: 45 },
      rl: { pick: 'TOR -1.5', teamAbbr: 'TOR', side: 'fav', point: -1.5, price: 130, edge: 1.5, tier: 3, modelAgrees: true, fairSource: 'pinnacle', homeAbbr: 'TOR', awayAbbr: 'BOS', homePoint: -1.5, awayPoint: 1.5, homePrice: 130, awayPrice: -160, homeCoverPct: 44, awayCoverPct: 56, homeEdge: 1.5, awayEdge: -3.0, modelFavAbbr: 'TOR', modelFavPct: 55 } },
    { id: 'g4', matchup: 'ATL @ PHI', subline: 'Wheeler v. Sale · 4:05 PT', time: 2, pick: 'Wheeler O 7.5 Ks', odds: -108, edge: 2.1, interval: '5.9 – 9.4', tier: 2, weather: 'In wind 9mph · Park −2% Ks', weatherTone: 'warm',
      stats: [ { label: 'CSW%', value: 79, tone: 'warm' }, { label: 'Whiff%', value: 73, tone: 'warm' }, { label: 'Opp Chase', value: 55, tone: 'cool' } ],
      ml: { pick: 'PHI ML', teamAbbr: 'PHI', winProb: 59, price: -135, edge: 2.4, tier: 3, homeAbbr: 'PHI', awayAbbr: 'ATL', homeWinProb: 59, awayWinProb: 41 },
      rl: { pick: null, teamAbbr: null, side: null, point: null, price: null, edge: null, tier: 'pass', modelAgrees: false, fairSource: 'pinnacle', homeAbbr: 'PHI', awayAbbr: 'ATL', homePoint: -1.5, awayPoint: 1.5, homePrice: -150, awayPrice: 130, homeCoverPct: 57, awayCoverPct: 43, homeEdge: -0.5, awayEdge: -1.2, modelFavAbbr: 'PHI', modelFavPct: 59 } },
    { id: 'g5', matchup: 'MIL @ CHC', subline: 'Peralta v. Imanaga · 5:20 PT', time: 4, pick: 'Peralta O 6.5 Ks', odds: -102, edge: 1.2, interval: '4.6 – 8.2', tier: 3, weather: 'Wrigley crosswind · High variance', weatherTone: 'warm',
      stats: [ { label: 'CSW%', value: 68, tone: 'warm' }, { label: 'Whiff%', value: 64, tone: 'warm' }, { label: 'Opp Chase', value: 50, tone: 'cool' } ],
      ml: { pick: 'CHC ML', teamAbbr: 'CHC', winProb: 53, price: -110, edge: 0.9, tier: 'pass', homeAbbr: 'CHC', awayAbbr: 'MIL', homeWinProb: 53, awayWinProb: 47 },
      rl: { pick: null, teamAbbr: null, side: null, point: null, price: null, edge: null, tier: 'pass', modelAgrees: false, fairSource: 'none', homeAbbr: 'CHC', awayAbbr: 'MIL', homePoint: -1.5, awayPoint: 1.5, homePrice: -105, awayPrice: -115, homeCoverPct: null, awayCoverPct: null, homeEdge: null, awayEdge: null, modelFavAbbr: 'CHC', modelFavPct: 53 } },
    { id: 'g6', matchup: 'SD @ SF', subline: 'Cease v. Webb · 6:45 PT', time: 5, pick: 'No edge — pass', odds: null, edge: -0.6, interval: '4.4 – 8.0', tier: 'pass', weather: 'Marine layer · Park −4% Ks', weatherTone: 'positive',
      stats: [ { label: 'CSW%', value: 61, tone: 'cool' }, { label: 'Whiff%', value: 58, tone: 'cool' }, { label: 'Opp Chase', value: 44, tone: 'cool' } ],
      ml: { pick: 'SF ML', teamAbbr: 'SF', winProb: 54, price: null, edge: -0.4, tier: 'pass', homeAbbr: 'SF', awayAbbr: 'SD', homeWinProb: 54, awayWinProb: 46 } },
  ];

  const TONE_COLOR = { hot: 'var(--danger)', warm: 'var(--warm)', cool: 'var(--positive)' };
  const clampPct = (v) => Math.max(0, Math.min(100, v)); // bar width, 0–100
  // Tier shown as a compact letter+number heat chip (T1 brightest = strongest
  // lean) instead of stars — far easier to read at a glance across the board.
  // A posted play, whichever regime produced it: the batter board now emits
  // 'play', while K props and the run line still emit 1/2/3. Defined once so the
  // two never drift apart.
  const isPlayTier = (t) => t === 'play' || ['1', '2', '3'].includes(String(t));

  function tierChip(tierVal) {
    const v = String(tierVal);
    // The batter board no longer ranks — nothing in the graded record orders the
    // plays, so it says play or pass and stops there. K props and the run line
    // still rank, and keep the numeric chips.
    // "is-play", not "play": a bare .play rule elsewhere styles the video
    // player's button (56px, border-radius 50%), and this chip was inheriting it
    // — every Play call on the board rendered as a circle, and set the row's
    // height while doing it. Scoped so a generic class name cannot reach it.
    if (v === 'play') return `<span class="tier-chip is-play">Play</span>`;
    // The run line stops ranking too, but it posts nothing, so its positive case
    // is a lean rather than a play -- calling it Play would contradict that
    // board own banner, which says it is not posted and not graded.
    if (v === 'lean') return `<span class="tier-chip lean">Lean</span>`;
    if (v === '1' || v === '2' || v === '3') return `<span class="tier-chip t${v}">T${v}</span>`;
    if (v === 'pass') return `<span class="tier-chip pass">Pass</span>`;
    // Availability, not a verdict — and it reads OUT whether the odds feed is up
    // or down, because whether he is playing was never a pricing question.
    if (v === 'out') return `<span class="tier-chip out">Out</span>`;
    // Projection-only. A dash here made the Call column look like a value we
    // failed to compute; "no price" names the thing that is actually missing, and
    // reads the same whether the feed is out or the book simply has not posted.
    if (v === 'model') return `<span class="tier-chip noprice">No price</span>`;
    return `<span class="tier-dash">—</span>`;
  }

  // Honest reason a row has no price/edge, from the game's real status + time.
  // A blank cell should say WHY it's blank, never look broken.
  function projReason(g) {
    // Availability is checked BEFORE the feed, and before the game state. A
    // batter who is not in tonight's lineup has no price for a reason that has
    // nothing to do with the books or the clock, so he must never read
    // "awaiting line" — that promises a price that is not coming.
    if (g.pulled) return 'not playing';
    if (g.status === 'Live') return 'in play · line closed';
    if (g.status === 'Final') return 'final · line closed';
    // A projection-only row during a feed outage has no line because we cannot
    // read one, not because no book has posted. "awaiting line" would blame the
    // sportsbooks for our outage and imply a price is on its way.
    //
    // The PRICE cell stays a bare dash here: there is no price, and "needs price"
    // written into the price column says the price needs a price. The label
    // belongs on Edge, which is the cell that cannot be computed without one —
    // see the edge cell below. Repeating the full outage sentence on forty rows
    // printed one fact forty times, so it is not that either.
    if (g.tier === 'model' && state.feedError) return batterModelOnly() ? '—' : 'no price · feed down';
    if (g.timeMs && g.timeMs - Date.now() > 12 * 3600 * 1000) return 'posts game-day AM';
    return 'awaiting line';
  }

  const INJURY_ALERTS = [
    { text: 'Yamamoto (LAD) removed from bullpen availability tonight — no impact on start.', time: '6:42 PM' },
    { text: 'Padres OF Fernando Tatis Jr. is a late scratch (back tightness) — lineup shifted.', time: '6:15 PM' },
  ];

  const CALIBRATION_BUCKETS = [
    { predicted: 10, actual: 12, n: 84 },
    { predicted: 20, actual: 18, n: 112 },
    { predicted: 30, actual: 33, n: 96 },
    { predicted: 40, actual: 38, n: 121 },
    { predicted: 50, actual: 52, n: 140 },
    { predicted: 60, actual: 57, n: 133 },
    { predicted: 70, actual: 74, n: 108 },
    { predicted: 80, actual: 79, n: 91 },
    { predicted: 90, actual: 86, n: 67 },
  ];

  // ---------------------------------------------------------------------
  // STATE
  // ---------------------------------------------------------------------

  // One definition, read by both the poll timer and the banner's countdown. Two
  // numbers here drift apart and the banner promises a retry that isn't coming.
  const BATTER_POLL_MS = 300000;
  const RETRY_COOLDOWN_MS = 30000;

  const state = {
    sport: 'mlb',
    nfl: null,
    nflOpen: null,
    feedError: null,
    // When the current outage started, when the next automatic retry lands, and
    // when a manual retry is allowed again. The banner reports all three, so a
    // reader can tell a blip from a sustained outage and knows something is
    // already happening without clicking anything.
    feedOutageSince: null,
    feedNextRetry: null,
    feedRetryAllowedAt: 0,
    batterShowPass: false,
    showPulled: false,
    alertsAll: false,
    theme: 'dark',
    filter: 'all',
    // First pitch, not edge. The board's default view is a slate you read game
    // by game — grouping only applies in time order, so defaulting to edge meant
    // it never arrived grouped. Edge is one chip away for anyone hunting the
    // biggest number.
    sortBy: 'time',
    sortDir: null, // null = the key's natural default (see SORT_DEFAULT_DIR)
    expandedId: null,
    tracked: {},
    compareMode: false,
    compareIds: [],
    searchQuery: '',
    winProb: 64,
    tickerScores: { g1: '0-0', g2: '2-1', g3: '0-2', g4: '3-3', g5: '1-0', g6: '0-0' },
    // Live feeds (null until the proxy returns data; each falls back to mock).
    liveTicker: null,
    liveBoard: null,
    batterSlate: null,   // { rows, started, allFinal } — see slateStarted()
    liveBatters: null,
    liveNow: null,
    trackRecord: null,
    liveInjuries: null,
    injBarOpen: false,       // mobile injury bar collapsed by default
    injBarFilter: 'rel',     // 'rel' (in your picks) | 'all'
    alertsOpen: false,       // lineup-alerts bar collapsed by default
    injShowNoImpact: false,  // reveal the "no board impact" alerts
    injShowAllImpact: false, // reveal impact alerts beyond the first few
    injuriesFetchedAt: null, // ms timestamp of the last injuries fetch (for "updated Xm ago")
    ycOpen: false,           // "Yesterday's Card" collapsed by default — keeps the board up top
    boardView: 'batter', // 'batter' (Under Plays — the default) | 'kprops' | 'moneyline' | 'runline'
    topLegs: null,         // /api/top-legs?sport=mlb — the record printed on Today's card
    entries: null,         // /api/entries — your logged entries and their summary
    entriesError: null,
    logBook: 'pp',         // the slip's "log this entry": PrizePicks or DraftKings
    logKind: { pp: null, dk: null },
    logSides: {},          // legId -> 'Under' | 'Over', when flipped from the board's side
    logPrices: {},         // legId -> odds typed in for a DraftKings leg
    logLines: {},          // legId -> the line actually taken, when it differs from the board's
    logStake: null,
    manualLegs: 1,         // rows in the "add by hand" form
    hot: {},               // /api/hot-players, a league at a time
    hotAll: {},            // the Hot players tap, a league at a time
    soccer: null,          // /api/soccer-board payload, loaded on first visit
    soccerLeague: 'all',   // 'all' or a league key from the payload ('epl', 'ucl', 'uel', ...)
    socProps: null,        // /api/soccer-props
    socLines: {},          // soccer prop line set by the user, per match:player:stat
    socSaved: {},          // the line the worker holds for that key (/api/soc-lines)
    socSaving: {},         // keys with a save on its way
    socOpen: {},           // soccer prop rows with the line setter open, per match:player:stat
    socStat: 'best',       // the soccer props card's chip: 'best' or a stat
    soccerOpen: null,      // expanded fixture id
    slip: {},   // legId -> { id, board, matchup, pick, odds, tier }
    stake: 1,   // units per bet
    quotaRemaining: null,
  };

  // Real data when the feed has loaded. The built-in samples are ONLY for the
  // offline demo (file:// / localhost) — on the live site an empty/failed feed
  // shows an honest empty state, never fabricated data dressed up as real.
  const boardIsLive = () => !!(state.liveBoard && state.liveBoard.length);
  const isML = () => state.boardView === 'moneyline';
  const isBatter = () => state.boardView === 'batter';
  const isRL = () => state.boardView === 'runline';
  const isK = () => state.boardView === 'kprops';
  // Has this game actually begun? StatsAPI flags a game Live from WARMUP, 20 to
  // 30 minutes before first pitch, and the books keep taking it until the
  // pitch itself. Reading Live as "started" refused Cleveland's moneyline at
  // 1:44 for a 2:00 first pitch (2026-10-05) and dropped the game's legs from
  // Today's card just as its lineups had posted. Started is a final, or a live
  // game whose scheduled first pitch has passed.
  function gameStarted(g) {
    if (!g) return false;
    if (g.status === 'Final') return true;
    if (g.status !== 'Live') return false;
    const t = g.timeMs || g.time;
    return !t || Date.now() >= t;
  }
  const battersLive = () => !!(state.liveBatters && state.liveBatters.length);
  // Whether the active view's feed hasn't returned yet (vs. returned empty).
  const isFeedLoading = () => (isBatter() ? state.liveBatters : state.liveBoard) === null;
  // The rows for the active view: batter props come from their own feed.
  const getGames = () => {
    if (isBatter()) return state.liveBatters || [];
    return boardIsLive() ? state.liveBoard : (LIVE_MODE ? [] : RAW_GAMES);
  };
  // A row's tier/edge for the active view. Batter + K-props both read g.tier/edge;
  // moneyline reads the nested ml object.
  const activeTier = (g) => isML() ? (g.ml ? g.ml.tier : 'model') : isRL() ? (g.rl ? g.rl.tier : 'pass') : g.tier;
  const activeEdge = (g) => isML() ? (g.ml ? g.ml.edge : null) : isRL() ? (g.rl ? g.rl.edge : null) : g.edge;
  // "Modeled" = the active board carries real market tiers, so tier filters +
  // edge sort are meaningful.
  const boardHasLive = () => isBatter() ? battersLive() : boardIsLive();
  const boardModeled = () => isRL()
    ? boardIsLive() && getGames().some((g) => g.rl && g.rl.edge != null) // real Pinnacle run line -> show tier/Pass controls
    : boardHasLive() && getGames().some((g) => isPlayTier(activeTier(g)));

  // How to reach the Odds API proxy. Empty => mock-only mode.
  //   "same-origin" (or "/") => Cloudflare Pages Functions at /api/* on this
  //                             origin (recommended — no CORS).
  //   full URL                => a separately-hosted proxy Worker.
  // Auto-detect: when the page is served over http(s) from a real host (i.e.
  // the deployed Worker), default to same-origin /api/* so live data works with
  // no config edit. Only file:// or localhost stays in built-in mock mode,
  // unless AIMPLIFIED_API_BASE is set explicitly.
  const rawBaseRaw = (window.AIMPLIFIED_API_BASE || '').trim();
  const isServed = /^https?:$/.test(location.protocol)
    && !/^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])$/.test(location.hostname);
  const rawBase = rawBaseRaw.length > 0 ? rawBaseRaw : (isServed ? 'same-origin' : '');
  const LIVE_MODE = rawBase.length > 0;
  const API_BASE = (rawBase === 'same-origin' || rawBase === '/')
    ? ''
    : rawBase.replace(/\/$/, '');

  // The Odds API returns full team names; the ticker shows abbreviations. Same
  // spellings the boards use (MLB's own), so a club cannot read one way in the
  // ticker and another in the row beneath it.
  const TEAM_ABBR = {
    'Arizona Diamondbacks': 'AZ', 'Atlanta Braves': 'ATL', 'Baltimore Orioles': 'BAL',
    'Boston Red Sox': 'BOS', 'Chicago Cubs': 'CHC', 'Chicago White Sox': 'CWS',
    'Cincinnati Reds': 'CIN', 'Cleveland Guardians': 'CLE', 'Colorado Rockies': 'COL',
    'Detroit Tigers': 'DET', 'Houston Astros': 'HOU', 'Kansas City Royals': 'KC',
    'Los Angeles Angels': 'LAA', 'Los Angeles Dodgers': 'LAD', 'Miami Marlins': 'MIA',
    'Milwaukee Brewers': 'MIL', 'Minnesota Twins': 'MIN', 'New York Mets': 'NYM',
    'New York Yankees': 'NYY', 'Oakland Athletics': 'ATH', 'Athletics': 'ATH',
    'Philadelphia Phillies': 'PHI', 'Pittsburgh Pirates': 'PIT', 'San Diego Padres': 'SD',
    'San Francisco Giants': 'SF', 'Seattle Mariners': 'SEA', 'St. Louis Cardinals': 'STL',
    'Tampa Bay Rays': 'TB', 'Texas Rangers': 'TEX', 'Toronto Blue Jays': 'TOR',
    'Washington Nationals': 'WSH',
  };
  const abbr = (name) => TEAM_ABBR[name] || (name || '').split(' ').pop().slice(0, 3).toUpperCase();
  const americanOdds = (n) => (typeof n === 'number' ? (n > 0 ? '+' + n : String(n)) : '—');
  const timeLabel = (iso) => {
    try {
      return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' }).format(new Date(iso)) + ' PT';
    } catch (e) { return ''; }
  };

  try {
    const savedSlip = JSON.parse(localStorage.getItem('aimplified_slip') || '{}');
    if (savedSlip && typeof savedSlip === 'object') state.slip = savedSlip;
  } catch (e) {}
  // Up here because the load below runs as the page starts: further down, the
  // name did not exist yet, the read threw inside its own try, and every line
  // set on a leg came back empty after a reload.
  const PP_LINE_STORE = 'aimplified_pp_lines';
  state.ppLines = ppLinesLoad();
  try {
    const s = parseFloat(localStorage.getItem('aimplified_stake'));
    if (s > 0) state.stake = s;
  } catch (e) {}
  try {
    const savedTheme = localStorage.getItem('aimplified_theme');
    if (savedTheme === 'dark' || savedTheme === 'light') state.theme = savedTheme;
  } catch (e) {}
  // The entry size each Picks leg's break-even tile reads (2026-11-16, the page brief's step 3):
  // 2 to 6, kept between visits. Unset reads as the 2-pick Power.
  try {
    const n = Number(localStorage.getItem('aimplified_entry_size'));
    if (n >= 2 && n <= 6) state.entrySize = n;
  } catch (e) {}
  // Simple or Detailed legs on Picks (2026-11-16, the page brief's step 4): the reader's choice,
  // kept. Until they make one, Detailed on a wide screen and Simple on a phone (pickLegView).
  try {
    const v = localStorage.getItem('aimplified_leg_view');
    if (v === 'simple' || v === 'detailed') state.legView = v;
  } catch (e) {}
  // Picks' Hot and cold order (2026-12-18): "Leans first" or by the count, the reader's choice, kept.
  try { if (localStorage.getItem('aimplified_hot_sort') === 'count') state.rfHotSort = 'count'; } catch (e) {}
  // A leg's last games as bars with their hit rates (2026-11-30, the design review's step 3), or
  // the squares from before: the reader's choice, kept. Unset reads as bars.
  try {
    const v = localStorage.getItem('aimplified_trend_look');
    if (v === 'bars' || v === 'squares') state.trendLook = v;
  } catch (e) {}
  // "Every game's price" as odds, as the chance each price needs, or both (2026-12-05, the design
  // review's step 7): the reader's choice, kept. Unset reads as odds.
  try {
    const v = localStorage.getItem('aimplified_price_fmt');
    if (v === 'odds' || v === 'pct' || v === 'both') state.priceFmt = v;
  } catch (e) {}
  // "Picks of the day" minimized or not (2026-11-16, the owner's ask), kept between visits.
  try { state.podMin = localStorage.getItem('aimplified_pod_min') === '1'; } catch (e) {}
  // The bankroll the Picks tab's stakes are read against (2026-10-28), and
  // the most of it the day's sportsbook bets may take together.
  state.bank = { amount: null, cap: 5 };
  try {
    const b = JSON.parse(localStorage.getItem('aimplified_bankroll') || 'null');
    if (b && b.amount > 0) state.bank.amount = Number(b.amount);
    if (b && b.cap > 0) state.bank.cap = Number(b.cap);
    // The state a book's link names (2026-10-29): BetMGM, Caesars, BetRivers.
    if (b && /^[a-z]{2}$/.test(String(b.state || ''))) state.bank.state = b.state;
  } catch (e) {}

  function esc(str) {
    return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // A board row's pick. On a phone a folded moneyline row keeps it to one line
  // and cuts a long name with "…" (style.css), so the whole name rides along
  // as the title; `full` is the longer form where the row shows a nickname.
  function ctxPick(text, full) {
    return `<span class="ctx-pick" title="${esc(full || text)}">${esc(text)}</span>`;
  }

  // The model-vs-market bar, in one place instead of four.
  //
  // The grammar is identical on every board and every sport: the FILL is OUR
  // number, the TICK is the MARKET's, and the distance between them is the
  // disagreement. That is the entire reason the bar exists — which is why a
  // board must never fill to the market's own number. Doing that draws the
  // market against itself and renders a zero gap on every row, however healthy
  // the underlying data is.
  //
  // `axisPct` maps a value onto the axis, and the choice of axis is a real
  // decision rather than a detail. Boards where every row is the SAME market
  // (strikeouts, NFL receiving yards) pass a SHARED axis, so one row's bar can
  // honestly be compared against another's. Boards where each row carries its
  // own line (batter props, where 0.5 HR and 1.5 total bases sit side by side)
  // pass a per-row axis, because comparing those lengths would be meaningless.
  //
  // The tick is OMITTED, never faked, when no market number exists. A tick
  // resting exactly on the fill would claim a market read that was never posted.
  //
  // Clamping lives here so it cannot drift between callers: a fill at 0 or 100%
  // would otherwise vanish into the rail and read as missing data rather than as
  // an extreme.
  function miniBar(fill, tick, axisPct) {
    const c = (v) => Math.max(3, Math.min(97, axisPct(v)));
    return `<span class="bmini"><span class="uz" style="width:${c(fill)}%"></span>`
      + (tick != null ? `<span class="tick" style="left:${c(tick)}%"></span>` : '')
      + '</span>';
  }
  // The MLB board's bar under a player, for every sport's player legs
  // (2026-10-28): the fill runs to his projection, the tick marks the line, on
  // the batter board's own axis, and the line under it names the two and the
  // cushion between -- for an Under, the line above the projection; for an
  // Over (a More), the projection above the line.
  function projLineHtml(proj, line, side) {
    if (typeof proj !== 'number' || typeof line !== 'number') return '';
    const axisMax = line <= 1 ? 2 : Math.max(4, Math.ceil(line + 1.5));
    const over = side === 'Over' || side === 'More';
    const cushion = Math.round((over ? proj - line : line - proj) * 100) / 100;
    const gap = cushion > 0 ? `<b class="u">${cushion} cushion</b>`
      : cushion < 0 ? `<b class="o">${Math.abs(cushion)} ${over ? 'short of' : 'over'} the line</b>` : 'right on the line';
    // Each bit wraps whole (2026-11-05): on a phone "cushion" fell to a line of its own.
    return `<span class="pp-projbar">${miniBar(proj, line, (v) => v / axisMax * 100)}<span class="bw-cush dots"><span class="dots-in">`
      + `<span>proj <b>${esc(String(proj))}</b></span> <span><span class="dot">·</span> line ${esc(String(line))}</span> <span><span class="dot">·</span> ${gap}</span></span></span></span>`;
  }
  // The same bar under a moneyline on Picks of the day (2026-10-28, the
  // owner's call): the boards' fair-against-price bar, the fill the chance
  // shown (the sharp books' fair, Pinnacle's first), the tick the chance its
  // best price needs to break even, and the gap between them named as the
  // player bar names its cushion -- the edge in points.
  // Until 2026-11-27 the fill and the gap were the chance the stake is built
  // on (kellyP: brought toward how legs like it have landed), a few points
  // under the one shown above 80%: Scotland, 81.3% at -575, read "7.4 points
  // short" where the price needs 85.2%, 3.9 more (the PrizePicks payouts doc's
  // Juventus, 82% and "6.3 short"). The owner's call: Pinnacle's is the
  // measure. The stake is still sized on kellyP, and the title says so.
  function mlChanceLineHtml(x) {
    if (typeof x.odds !== 'number') return '';
    const need = (x.odds < 0 ? -x.odds / (-x.odds + 100) : 100 / (x.odds + 100)) * 100;
    const p = typeof x.p === 'number' ? x.p : x.kellyP;
    if (typeof p !== 'number') return '';
    const gap = Math.round((p - need) * 10) / 10, pts = Math.abs(gap) === 1 ? 'point' : 'points';
    const g = gap > 0 ? `<b class="u">${gap} ${pts} of edge</b>` : gap < 0 ? `<b class="o">${Math.abs(gap)} ${pts} short</b>` : 'right on the price';
    const odds = x.odds > 0 ? `+${x.odds}` : String(x.odds);
    return `<span class="pp-projbar"${mlStakeTitle(x)}>${miniBar(p, need, (v) => v)}`
      + `<span class="bw-cush">chance <b>${Math.round(p * 10) / 10}%</b> · ${esc(odds)} needs <b>${Math.round(need * 10) / 10}%</b> · ${g}</span></span>`;
  }
  // Where the stake's chance sits under the one shown, a title says what it is sized on.
  const mlStakeTitle = (x) => (typeof x.kellyP === 'number' && typeof x.p === 'number' && x.kellyP < x.p - 0.5
    ? ` title="${esc(`The stake is sized on ${Math.round(x.kellyP * 10) / 10}%: the ${Math.round(x.p * 10) / 10}% shown, brought toward how legs like it have landed`)}"` : '');

  // ---------------------------------------------------------------------
  // DOM refs
  // ---------------------------------------------------------------------

  const el = {
    ticker: document.getElementById('ticker'),
    winProbFill: document.getElementById('winProbFill'),
    winProbPct: document.getElementById('winProbPct'),
    heroEyebrow: document.getElementById('heroEyebrow'),
    heroTitle: document.getElementById('heroTitle'),
    heroSub: document.getElementById('heroSub'),
    heroLegend: document.getElementById('heroLegend'),
    heroDuel: document.getElementById('heroDuel'),
    injuryAlerts: document.getElementById('injuryAlerts'),
    injuryBar: document.getElementById('injuryBar'),
    yesterdayCard: document.getElementById('yesterdayCard'),
    slateSummary: document.getElementById('slateSummary'),
    lineupAlerts: document.getElementById('lineupAlerts'),
    nflBoard: document.getElementById('nflBoard'),
    soccerBoard: document.getElementById('soccerBoard'),
    soccerGrid: document.getElementById('soccerGrid'),
    soccerCount: document.getElementById('soccerCount'),
    nflBoardTitle: document.getElementById('nflBoardTitle'),
    nflCount: document.getElementById('nflCount'),
    passMore: document.getElementById('passMore'),
    pulledMore: document.getElementById('pulledMore'),
    liveNowSection: document.getElementById('liveNow'),
    liveNowGrid: document.getElementById('liveNowGrid'),
    liveNowNote: document.getElementById('liveNowNote'),
    liveNowDots: document.getElementById('liveNowDots'),
    navLive: document.getElementById('navLive'),
    gameCount: document.getElementById('gameCount'),
    trackedPill: document.getElementById('trackedPill'),
    searchInput: document.getElementById('searchInput'),
    compareModeBtn: document.getElementById('compareModeBtn'),
    compareHint: document.getElementById('compareHint'),
    boardRows: document.getElementById('boardRows'),
    boardHead: document.getElementById('boardHead'),
    noResults: document.getElementById('noResults'),
    comparePanel: document.getElementById('comparePanel'),
    calibrationPoints: document.getElementById('calibrationPoints'),
    calibrationVerdict: document.getElementById('calibrationVerdict'),
    calibrationTiers: document.getElementById('calibrationTiers'),
    proofStrip: document.getElementById('proofStrip'),
    kCtxBanner: document.getElementById('kCtxBanner'),
    eraNote: document.getElementById('eraNote'),
    tabnote: document.querySelector('.tabnote'),
    trkNote: document.getElementById('trkNote'),
    trkLabel1: document.getElementById('trkLabel1'),
    trkLabel2: document.getElementById('trkLabel2'),
    trkLabel3: document.getElementById('trkLabel3'),
    trkLabel4: document.getElementById('trkLabel4'),
    trkVal1: document.getElementById('trkVal1'),
    trkVal2: document.getElementById('trkVal2'),
    trkVal3: document.getElementById('trkVal3'),
    trkVal4: document.getElementById('trkVal4'),
    trkAggregate: document.getElementById('trkAggregate'),
    pinNote: document.getElementById('pinNote'),
    slip: document.getElementById('slip'),
    slipCount: document.getElementById('slipCount'),
    slipClearBtn: document.getElementById('slipClearBtn'),
    roiCard: document.getElementById('roiCard'),
    roiStats: document.getElementById('roiStats'),
    roiClvNote: document.getElementById('roiClvNote'),
    roiChart: document.getElementById('roiChart'),
    roiChartCap: document.getElementById('roiChartCap'),
    roiTables: document.getElementById('roiTables'),
  };

  // ---------------------------------------------------------------------
  // RENDER
  // ---------------------------------------------------------------------

  function renderTheme() {
    document.documentElement.dataset.theme = state.theme;
    // The phone's status bar follows the page (--field in each theme). The
    // button's icon is drawn in style.css.
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.content = state.theme === 'dark' ? '#0a0d12' : '#F6F7F9';
  }

  function renderTicker() {
    if (!el.ticker) return; // score ticker removed from the layout — no-op
    // Live feed from the Odds API proxy. The mock ticker is offline-demo only —
    // in live mode an empty feed leaves the ticker empty, never fabricated games.
    const items = state.liveTicker && state.liveTicker.length
      ? state.liveTicker
      : (LIVE_MODE ? [] : RAW_GAMES.map((g) => ({
          matchup: g.matchup,
          score: state.tickerScores[g.id] || '0-0',
          oddsLabel: g.tier === 'pass' ? 'PASS' : americanOdds(g.odds),
        })));
    el.ticker.innerHTML = items.map((it) =>
      `<span class="tick-item"><span class="live-dot"></span><b>${esc(it.matchup)}</b><span class="score">${esc(it.score)}</span><span class="odds">${esc(it.oddsLabel)}</span></span>`
    ).join('');
  }

  // ---------------------------------------------------------------------
  // LIVE DATA — The Odds API, via the proxy Worker (worker/worker.js).
  // Merges live scores + moneyline odds into the ticker. Everything else
  // stays on the documented mock layer until premium markets are enabled.
  // ---------------------------------------------------------------------

  // Loading the page with ?nofetch=1 makes every API call it fires dry too.
  //
  // Without this the guard covered only hand-made calls to /api/*, and missed the
  // path that actually burns credits: an uncached page load fans out to four
  // endpoints, and the batters call alone is markets x regions x games. A guard
  // that does not cover the main consumer is not a guard.
  const DRY_RUN = new URLSearchParams(location.search).get('nofetch') === '1';
  async function fetchJson(path) {
    const p = DRY_RUN ? path + (path.includes('?') ? '&' : '?') + 'nofetch=1' : path;
    const resp = await fetch(API_BASE + p, { headers: { accept: 'application/json' } });
    const remaining = resp.headers.get('x-requests-remaining');
    if (remaining !== null && remaining !== '') state.quotaRemaining = remaining;
    if (!resp.ok) throw new Error(`${path} -> ${resp.status}`);
    return resp.json();
  }

  function homeMoneyline(event) {
    const book = (event.bookmakers || [])[0];
    if (!book) return null;
    const h2h = (book.markets || []).find((m) => m.key === 'h2h');
    if (!h2h) return null;
    const outcome = (h2h.outcomes || []).find((o) => o.name === event.home_team);
    return outcome ? outcome.price : null;
  }

  function scoreFor(event, teamName) {
    const s = (event.scores || []).find((x) => x.name === teamName);
    return s ? s.score : '0';
  }

  async function refreshLiveData() {
    if (!LIVE_MODE) return;
    // The score ticker was removed from the layout. renderTicker already returns
    // immediately without #ticker, and state.liveTicker is read nowhere else —
    // so this whole poll was filling a variable nothing displays. On 2026-09-04
    // it spent 2,204 Odds API credits, 29% of that day's entire quota, once a
    // minute, on a UI element that does not exist.
    //
    // Guarded rather than deleted: putting #ticker back in the layout should
    // bring its feed back with it, not require someone to rediscover this.
    if (!el.ticker) return;
    try {
      const [scores, odds] = await Promise.all([
        fetchJson('/api/scores').catch(() => []),
        fetchJson('/api/odds').catch(() => []),
      ]);
      // Keyed on home_team, not id. /api/scores is now served from StatsAPI,
      // whose game ids have nothing to do with Odds API event ids, so an id
      // lookup silently missed every row and every ticker entry lost its price.
      // Both feeds spell the team the same way.
      const oddsByHome = {};
      (Array.isArray(odds) ? odds : []).forEach((e) => { oddsByHome[e.home_team] = e; });

      const source = Array.isArray(scores) && scores.length ? scores
        : (Array.isArray(odds) ? odds : []);

      const ticker = source.map((e) => {
        const away = e.away_team, home = e.home_team;
        const oddsEvent = oddsByHome[e.home_team] || e;
        const ml = homeMoneyline(oddsEvent);
        const hasScore = Array.isArray(e.scores) && e.scores.length;
        return {
          matchup: `${abbr(away)} @ ${abbr(home)}`,
          score: hasScore ? `${scoreFor(e, away)}-${scoreFor(e, home)}` : '0-0',
          oddsLabel: ml !== null ? americanOdds(ml) : '—',
        };
      });

      if (ticker.length) {
        state.liveTicker = ticker;
        renderTicker();
      }
    } catch (e) {
      // Network/quota error — keep whatever's on screen (mock or last live).
      console.warn('Live data refresh failed:', e.message);
    }
  }

  // Tonight's board — real matchups + the projected-K model priced against
  // real strikeout lines (/api/board). Falls back to the Odds-API slate.
  // Polled slower than the ticker because props cost API credits.
  async function refreshBoard() {
    if (!LIVE_MODE) return;
    try {
      // /api/board first, alone. scores and odds are ONLY read by the fallback
      // below, so fetching them alongside bought two paid Odds API calls every
      // five minutes and threw both away whenever the board came back healthy —
      // which is almost always. They are now fetched only when actually needed.
      const apiBoard = await fetchJson('/api/board').catch(() => []);
      const haveBoard = Array.isArray(apiBoard) && apiBoard.length;
      const [scores, odds] = haveBoard ? [[], []] : await Promise.all([
        fetchJson('/api/scores').catch(() => []),
        fetchJson('/api/odds').catch(() => []),
      ]);

      let board = [];
      if (haveBoard) {
        board = apiBoard.map((b) => {
          const names = b.pitcherNames && b.pitcherNames.length ? b.pitcherNames.join(' v. ') : 'Pitchers TBD';
          const scorePart = b.score ? `${b.status === 'Final' ? 'Final' : 'Live'} ${b.score}` : '';
          const subline = [names, b.timeLabel, scorePart].filter(Boolean).join(' · ');
          return {
            id: b.id,
            matchup: b.matchup,
            subline,
            time: b.timeMs || 0,
            status: b.status,
            timeLabel: b.timeLabel,
            pick: b.pick,
            odds: b.odds,
            oddsBooks: b.oddsBooks || null,
            edge: b.edge,
            interval: b.interval,
            tier: b.tier,
            weather: '', weatherTone: 'textDim',
            stats: [],
            scorePart,
            projRows: b.pitchers || [],
            ml: b.ml || null,
            // The run line was computed by the Worker and dropped here, so
            // getFilteredSortedGames' `isRL() && g.rl == null` test discarded
            // every row and the view rendered empty. That is why it had no tab.
            rl: b.rl || null,
          };
        }).sort((a, b) => a.time - b.time);
      } else {
        const oddsByHome = {};
        (Array.isArray(odds) ? odds : []).forEach((e) => { oddsByHome[e.home_team] = e; });
        board = (Array.isArray(scores) ? scores : [])
          .filter((e) => e.completed === false)
          .map((e) => {
            const oe = oddsByHome[e.home_team];
            const ml = oe ? homeMoneyline(oe) : null;
            const hasScore = Array.isArray(e.scores) && e.scores.length;
            const t = timeLabel(e.commence_time);
            const subline = hasScore
              ? `Live ${scoreFor(e, e.away_team)}-${scoreFor(e, e.home_team)}${t ? ' · ' + t : ''}`
              : (t ? `First pitch ${t}` : 'Scheduled');
            return {
              id: e.id,
              matchup: `${abbr(e.away_team)} @ ${abbr(e.home_team)}`,
              subline,
              time: Date.parse(e.commence_time) || 0,
              pick: '—', odds: ml, edge: null, interval: '—', tier: 'model',
              weather: '', weatherTone: 'textDim', stats: [],
            };
          })
          .sort((a, b) => a.time - b.time);
      }

      if (board.length) {
        const firstLoad = !state.liveBoard;
        state.liveBoard = board;
        renderTodayCard();
        if (firstLoad && !boardModeled()) state.filter = 'all';
        const ids = new Set(board.map((g) => g.id));
        state.compareIds = state.compareIds.filter((id) => ids.has(id));
        if (state.expandedId && !ids.has(state.expandedId)) state.expandedId = null;
        renderControls();
        renderBoard();
        renderComparePanel();
        renderHero();
        renderInjuryAlerts(); // board now known -> injury relevance can resolve
      }
    } catch (e) {
      console.warn('Board refresh failed:', e.message);
    }
  }

  // Real batter props (HR / total bases / H+R+RBI) from /api/batters. Rows are
  // reshaped to the board layout: the player is the "matchup" headline, the game
  // + time is the subline.
  async function refreshBatters() {
    if (!LIVE_MODE) return;
    try {
      // Accepts both shapes. The endpoint now returns { rows, feedError }, but a
      // worker and a client never deploy in the same instant — treating an array
      // as invalid would blank the board for the seconds in between.
      const payload = await fetchJson('/api/batters');
      const rows = Array.isArray(payload) ? payload : (payload && payload.rows);
      state.feedError = (payload && !Array.isArray(payload) && payload.feedError) || null;
      // Whether tonight's games have started, counted server-side across the
      // WHOLE slate. Finished games no longer reach the board, so this cannot be
      // inferred from the rows any more. Null on the older array-shaped payload,
      // which slateStarted() falls back from.
      state.batterSlate = (payload && !Array.isArray(payload) && payload.slate) || null;
      // Stamp the start of an outage once, not on every poll — otherwise "out for
      // N min" resets every five minutes and a six-hour outage never reads as one.
      // A dry run is not an outage: it is us declining to call, so it never starts
      // the clock.
      if (state.feedError && state.feedError.kind !== 'dry-run') {
        if (!state.feedOutageSince) state.feedOutageSince = Date.now();
      } else {
        state.feedOutageSince = null;
      }
      state.feedNextRetry = Date.now() + BATTER_POLL_MS;
      if (!Array.isArray(rows)) return;
      // Once a game starts the first-pitch time stops being the useful fact, so
      // the score replaces it — the same swap /api/board already does for the K
      // board. Scores are null on a Preview game, which is how "not started" is
      // told apart from a genuine 0-0.
      const scoreBit = (b) => {
        if (b.awayScore == null || b.homeScore == null) return null;
        const [away, home] = String(b.matchup || '').split('@').map((s) => s.trim());
        const state = b.status === 'Final' ? 'Final' : 'Live';
        return `${state} ${away} ${b.awayScore}–${home} ${b.homeScore}`;
      };
      const mapped = rows.map((b) => {
        const sc = scoreBit(b);
        return {
          ...b,
          matchup: b.name,
          // `matchup` becomes the player, so the game it belongs to would be lost
          // to the subline string. The group header needs it as a value.
          gameMatchup: b.matchup,
          subline: [b.matchup, sc || b.timeLabel].filter(Boolean).join(' · '),
          scorePart: sc,
          time: b.timeMs || 0,
        };
      });
      state.liveBatters = mapped;
      renderHero(); // the hero is now the top batter under
      renderTodayCard();
      if (isBatter()) {
        const ids = new Set(mapped.map((g) => g.id));
        if (state.expandedId && !ids.has(state.expandedId)) state.expandedId = null;
        // Chrome depends on the rows now: whether the board is priced or
        // projection-only decides which disclosure sits above it, and that is
        // only knowable once the payload lands.
        renderViewChrome();
        renderLineupAlerts();
        renderControls();
        renderBoard();
      }
      // The slip renders once at load, from storage, before any board data
      // exists — so its dead-leg check had nothing to check against and a
      // scratched leg stayed silent. It re-runs whenever the rows change, since
      // that is exactly when a starred leg can stop being playable.
      renderSlip();
    } catch (e) {
      console.warn('Batters refresh failed:', e.message);
    }
  }

  function renderWinProb() {
    // The old hero win-prob meter was replaced by the fade card; bail cleanly
    // if the elements aren't on the page.
    if (!el.winProbFill || !el.winProbPct) return;
    el.winProbFill.style.width = state.winProb + '%';
    el.winProbPct.textContent = state.winProb.toFixed(1) + '%';
  }

  // Teams that appear in a game we have a pick on tonight (non-pass tier on the
  // K-props board). Used to flag which injuries land in a game on your card.
  // null = board not loaded yet, so relevance is unknown (don't split).
  function actionTeamSet() {
    const games = boardIsLive() ? state.liveBoard : (LIVE_MODE ? null : RAW_GAMES);
    if (!Array.isArray(games) || !games.length) return null;
    const set = new Set();
    games.forEach((g) => {
      if (g.tier && g.tier !== 'pass') {
        const ml = g.ml || {};
        if (ml.awayAbbr) set.add(ml.awayAbbr);
        if (ml.homeAbbr) set.add(ml.homeAbbr);
      }
    });
    return set;
  }

  // Which of tonight's picks does this team touch? Returns the game + view + pick
  // label so an alert can link straight to it. Honest: only reports a real pick
  // (tier ≠ pass), never invents a numeric impact. Priority K-props → ML → RL.
  function boardPickForTeam(teamAbbr) {
    if (!teamAbbr) return null;
    const games = boardIsLive() ? state.liveBoard : (LIVE_MODE ? [] : RAW_GAMES);
    if (!Array.isArray(games)) return null;
    for (const g of games) {
      const parts = (g.matchup || '').split(' @ ');
      if (!parts.includes(teamAbbr)) continue;
      if (g.tier && g.tier !== 'pass' && g.pick && g.pick !== '—') return { id: g.id, view: 'kprops', pick: g.pick };
      if (g.ml && typeof g.ml.tier === 'number') return { id: g.id, view: 'moneyline', pick: g.ml.pick };
      return { id: g.id, view: 'kprops', pick: null }; // on the board, but no pick -> no impact
    }
    return null;
  }

  function ensureAlertStyle() {
    if (document.getElementById('ab2-style')) return;
    const s = document.createElement('style');
    s.id = 'ab2-style';
    s.textContent = `
      #injuryAlerts{display:block;} /* the old container was a 2-col grid — go full width */
      .ab2{border:1px solid var(--border);border-left:3px solid var(--danger);border-radius:12px;background:var(--board3,#0C1A26);overflow:hidden;}
      .ab2-rows{display:block;}
      .ab2-head{display:flex;align-items:center;gap:11px;padding:13px 16px;background:var(--board,#10202F);flex-wrap:wrap;}
      .ab2-dot{width:8px;height:8px;border-radius:99px;background:var(--danger);flex:none;}
      @keyframes ab2pulse{0%{box-shadow:0 0 0 0 color-mix(in srgb,var(--danger) 70%,transparent);}70%{box-shadow:0 0 0 7px transparent;}100%{box-shadow:0 0 0 0 transparent;}}
      .ab2-kicker{font-family:var(--sans);font-size:var(--fsSm);letter-spacing:0;text-transform:none;color:var(--danger);font-weight:700;}
      .ab2-badge{font-family:var(--sans);font-size:var(--fsSm);letter-spacing:0;text-transform:none;font-weight:600;color:var(--danger);background:color-mix(in srgb,var(--danger) 10%,transparent);border:1px solid color-mix(in srgb,var(--danger) 40%,var(--border));border-radius:99px;padding:2px 9px;}
      .ab2-meta{font-family:var(--mono);font-size:var(--fsSm);color:var(--textDim);}
      .ab2-collapse{margin-left:auto;font-family:var(--mono);font-size:var(--fsXs);color:var(--textDim);background:none;border:1px solid var(--border);border-radius:6px;padding:6px 11px;cursor:pointer;}
      .ab2-collapse:hover{color:var(--text);border-color:var(--accent);}
      .ab2-row{display:flex;align-items:flex-start;gap:11px;padding:11px 16px;border-top:1px solid var(--border);min-width:0;}
      .ab2-row.impact{background:color-mix(in srgb,var(--danger) 5%,transparent);}
      .ab2-tag{font-family:var(--sans);font-size:var(--fsSm);letter-spacing:0;text-transform:none;font-weight:700;border-radius:4px;padding:3px 7px;white-space:nowrap;flex:none;margin-top:1px;}
      .ab2-tag.hit{color:var(--danger);border:1px solid color-mix(in srgb,var(--danger) 50%,var(--border));background:color-mix(in srgb,var(--danger) 10%,transparent);}
      .ab2-tag.soft{color:var(--warm);border:1px solid color-mix(in srgb,var(--warm) 50%,var(--border));background:color-mix(in srgb,var(--warm) 10%,transparent);}
      .ab2-txt{flex:1;min-width:0;font-size:12.5px;line-height:1.5;color:var(--text);overflow-wrap:anywhere;}
      .ab2-hit{flex:none;display:flex;align-items:center;gap:9px;font-family:var(--mono);font-size:var(--fsSm);color:var(--warm);white-space:nowrap;margin-top:1px;}
      .ab2-hit b{color:var(--text);font-weight:600;}
      .ab2-jump{flex:none;color:var(--accent);cursor:pointer;text-decoration:none;white-space:nowrap;background:none;border:none;font:inherit;font-size:var(--fsSm);padding:0;}
      .ab2-jump:hover{text-decoration:underline;}
      .ab2-more{display:block;width:100%;text-align:left;padding:11px 16px;font-family:var(--mono);font-size:var(--fsSm);color:var(--accent);background:none;border:none;border-top:1px solid var(--border);cursor:pointer;}
      .ab2-more:hover{color:var(--text);}
      @media(max-width:620px){.ab2-row{flex-wrap:wrap;gap:6px 9px;}.ab2-hit{flex-basis:100%;order:3;}.ab2-head{gap:8px 10px;}.ab2-collapse{margin-left:0;}}`;
    document.head.appendChild(s);
  }

  function renderInjuryAlerts() {
    // Real feed once loaded (even if empty); the sample banner only in the demo.
    const alerts = state.liveInjuries !== null ? state.liveInjuries : (LIVE_MODE ? [] : INJURY_ALERTS);
    if (el.injuryBar) el.injuryBar.innerHTML = ''; // the ab2 bar is responsive now — retire the separate mobile bar
    if (!el.injuryAlerts) return;
    if (!alerts.length) { el.injuryAlerts.innerHTML = ''; return; }
    ensureAlertStyle();

    // Split by real board exposure — impact rows lead, no-impact rows fold away.
    const enriched = alerts.map((a) => ({ a, hit: boardPickForTeam(a.teamAbbr) }));
    const impact = enriched.filter((e) => e.hit && e.hit.pick);
    const noimp = enriched.filter((e) => !(e.hit && e.hit.pick));

    const rowHtml = (e) => {
      const { a, hit } = e;
      const isHit = !!(hit && hit.pick);
      const tag = `<span class="ab2-tag ${isHit ? 'hit' : 'soft'}">${esc(a.time || 'IL')}</span>`;
      const txt = `<span class="ab2-txt">${esc(a.text || '')}</span>`;
      const impactHtml = isHit
        ? `<span class="ab2-hit"><b>${esc(hit.pick)}</b><button class="ab2-jump" data-action="jump-pick" data-view="${esc(hit.view)}" data-id="${esc(hit.id)}">View →</button></span>`
        : '';
      return `<div class="ab2-row${isHit ? ' impact' : ''}">${tag}${txt}${impactHtml}</div>`;
    };

    const ago = state.injuriesFetchedAt != null
      ? Math.max(0, Math.round((Date.now() - state.injuriesFetchedAt) / 60000)) : null;
    const agoStr = ago == null ? '' : ` · updated ${ago === 0 ? 'just now' : ago + 'm ago'}`;
    const open = state.alertsOpen;
    const badge = impact.length ? `<span class="ab2-badge">${impact.length} impact tonight</span>` : '';
    const head = `<div class="ab2-head"><span class="ab2-dot"></span><span class="ab2-kicker">Injury report</span>${badge}<span class="ab2-meta">${alerts.length} total${agoStr}</span><button class="ab2-collapse" data-action="alerts-toggle">${open ? 'Collapse ▴' : 'Expand ▾'}</button></div>`;

    let body = '';
    if (open) {
      let rows = '';
      if (impact.length) rows += impact.map(rowHtml).join('');
      else rows += `<div class="ab2-row"><span class="ab2-tag soft">Clear</span><span class="ab2-txt">No injuries touch tonight's picks.</span></div>`;
      if (noimp.length) {
        rows += state.injShowNoImpact
          ? noimp.map(rowHtml).join('')
          : `<button class="ab2-more" data-action="inj-shownoimpact">Show ${noimp.length} more with no board impact →</button>`;
      }
      body = `<div class="ab2-rows">${rows}</div>`;
    }
    el.injuryAlerts.innerHTML = `<div class="ab2">${head}${body}</div>`;
  }

  // "Yesterday's Card" — the most recent graded slate, pick by pick, with the
  // real result from the box score. Wins and losses both stay up. Data comes
  // from /api/track-record's `recent` field; renders nothing until picks grade.
  function ensureYcStyle() {
    if (document.getElementById('yc-style')) return;
    const s = document.createElement('style');
    s.id = 'yc-style';
    s.textContent = `
      #yesterdayCard{display:block;margin:0 0 6px;}
      #yesterdayCard:empty{display:none;}
      .yc{border:1px solid var(--border);border-radius:10px;background:var(--board3,#0C1A26);overflow:hidden;}
      .yc-ribbon{display:flex;align-items:center;gap:11px;padding:12px 16px;flex-wrap:wrap;}
      .yc-lead{font-family:var(--sans);font-size:var(--fsSm);letter-spacing:0;text-transform:none;color:var(--textDim);font-weight:700;}
      .yc-rec{font-family:var(--mono);font-size:12px;font-weight:700;color:var(--text);}
      .yc-units{font-family:var(--mono);font-size:12px;font-weight:600;color:var(--textDim);}
      .yc-units.up{color:var(--positive);}
      .yc-units.down{color:var(--danger);}
      .yc-sep{color:var(--border);}
      .yc-clv{font-family:var(--mono);font-size:12px;color:var(--textDim);}
      .yc-clv b{color:var(--clv);font-weight:600;}
      .yc-season{font-family:var(--mono);font-size:var(--fsXs);color:var(--textDim);}
      .yc-season b{color:var(--text);font-weight:600;}
      .yc-view{margin-left:auto;font-family:var(--mono);font-size:var(--fsXs);color:var(--accent);background:none;border:none;cursor:pointer;padding:0;white-space:nowrap;}
      .yc-view:hover{text-decoration:underline;}
      .yc-scope{display:flex;align-items:center;gap:8px;padding:8px 16px;border-top:1px solid var(--border);font-family:var(--sans);font-size:var(--fsSm);letter-spacing:0;text-transform:none;color:var(--textDim);background:color-mix(in srgb,var(--accent) 4%,transparent);}
      .yc-scope b{color:var(--text);font-weight:700;}
      .yc-rows{display:grid;grid-template-columns:1fr 1fr;}
      .yc-row{display:flex;align-items:center;gap:10px;padding:10px 15px;border-top:1px solid var(--border);min-width:0;}
      .yc-rows .yc-row:nth-child(even){border-left:1px solid var(--border);}
      .yc-res{flex:none;width:20px;height:20px;border-radius:99px;display:flex;align-items:center;justify-content:center;font-size:var(--fsXs);font-weight:800;border:1px solid var(--border);color:var(--textDim);}
      .yc-res.w{background:color-mix(in srgb,var(--positive) 16%,transparent);color:var(--positive);border-color:color-mix(in srgb,var(--positive) 55%,var(--border));}
      .yc-res.l{background:color-mix(in srgb,var(--danger) 14%,transparent);color:var(--danger);border-color:color-mix(in srgb,var(--danger) 50%,var(--border));}
      .yc-pick{flex:none;display:flex;align-items:baseline;gap:7px;min-width:0;}
      .yc-nm{font-weight:700;font-size:13px;white-space:nowrap;}
      .yc-bet{font-family:var(--mono);font-size:var(--fsSm);color:var(--textDim);white-space:nowrap;}
      .yc-bet b{color:var(--text);font-weight:600;}
      .yc-actual{flex:1;min-width:0;text-align:right;font-family:var(--mono);font-size:var(--fsSm);color:var(--textDim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
      .yc-actual b{font-weight:700;font-size:13px;}
      .yc-actual .aw{color:var(--positive);}
      .yc-actual .al{color:var(--danger);}
      .yc-tier{flex:none;font-family:var(--sans);font-size:var(--fsSm);letter-spacing:0;text-transform:none;font-weight:700;border-radius:4px;padding:2px 6px;white-space:nowrap;color:var(--textDim);border:1px solid var(--border);}
      .yc-tier.t1{color:var(--accent);border-color:color-mix(in srgb,var(--accent) 45%,var(--border));background:color-mix(in srgb,var(--accent) 8%,transparent);}
      .yc-foot{grid-column:1/-1;display:flex;align-items:center;gap:14px;padding:10px 16px;border-top:1px solid var(--border);font-family:var(--mono);font-size:var(--fsXs);color:var(--textDim);flex-wrap:wrap;}
      .yc-foot b{color:var(--text);}
      .yc-foot .up{color:var(--positive);}
      .yc-foot a{color:var(--accent);text-decoration:none;margin-left:auto;}
      .yc-foot a:hover{text-decoration:underline;}
      @media(max-width:720px){.yc-rows{grid-template-columns:1fr;}.yc-rows .yc-row:nth-child(even){border-left:none;}}
      @media(max-width:620px){.yc-row{flex-wrap:wrap;gap:5px 9px;}.yc-actual{flex-basis:100%;order:4;text-align:left;padding-left:30px;white-space:normal;}.yc-ribbon{gap:8px 10px;}.yc-season{flex-basis:100%;}.yc-view{margin-left:0;}}`;
    document.head.appendChild(s);
  }

  function ycDateLabel(d) {
    try {
      const [y, m, day] = String(d).split('-').map(Number);
      return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' })
        .format(new Date(Date.UTC(y, m - 1, day, 12))).replace(',', '');
    } catch (e) { return String(d || ''); }
  }

  function renderYesterdayCard() {
    if (!el.yesterdayCard) return;
    const tr = state.trackRecord;
    const rec = tr && tr.recent;
    if (!rec || !rec.picks || !rec.picks.length) { el.yesterdayCard.innerHTML = ''; return; }
    ensureYcStyle();

    const open = state.ycOpen;
    const upDown = rec.units > 0 ? ' up' : rec.units < 0 ? ' down' : '';
    const uStr = (rec.units > 0 ? '+' : '') + rec.units + 'u';
    const clvStr = tr.clv != null ? (tr.clv > 0 ? '+' : '') + tr.clv + '%' : null;

    // A lean one-line receipt. CLV and the season sample carry it — the daily
    // W/L is one noisy data point, so it's shown honestly but not shouted.
    const ribbon = `<div class="yc-ribbon">`
      + `<span class="yc-lead">Yesterday · ${esc(ycDateLabel(rec.date))}</span>`
      + `<span class="yc-rec">${esc(rec.record)}</span>`
      + `<span class="yc-units${upDown}">${uStr}</span>`
      + (clvStr ? `<span class="yc-sep">|</span><span class="yc-clv">CLV <b>${clvStr}</b></span>` : '')
      + (tr.record ? `<span class="yc-sep">|</span><span class="yc-season">Season <b>${esc(tr.record)}</b> · every pick graded &amp; kept up</span>` : '')
      + `<button class="yc-view" data-action="yc-toggle">${open ? 'Hide ▴' : 'View card →'}</button>`
      + `</div>`;

    if (!open) { el.yesterdayCard.innerHTML = `<div class="yc">${ribbon}</div>`; return; }

    const U = { K: 'Ks', HR: 'HR', TB: 'TB', HRR: 'H+R+RBI' };
    const odds = (n) => (n == null ? '' : (n > 0 ? '+' + n : String(n)));
    const betText = (p) => {
      if (p.market === 'ML') return `<b>ML</b>${p.price != null ? ' ' + odds(p.price) : ''}`;
      const s = p.side === 'Over' ? 'O' : p.side === 'Under' ? 'U' : '';
      return `<b>${s} ${p.line}</b> ${U[p.market] || esc(p.market)}${p.price != null ? ' ' + odds(p.price) : ''}`;
    };
    const actualText = (p) => {
      const cls = p.result === 'win' ? 'aw' : p.result === 'loss' ? 'al' : '';
      if (p.market === 'ML') {
        const verb = p.result === 'win' ? 'won' : p.result === 'loss' ? 'lost' : 'push';
        return `${verb} <b class="${cls}">${p.actual != null ? esc(String(p.actual)) : ''}</b>${p.opp ? ' · vs ' + esc(p.opp) : ''}`;
      }
      if (p.actual == null) return p.result === 'push' ? 'push' : '';
      return `<b class="${cls}">${esc(String(p.actual))}</b> ${U[p.market] || esc(p.market)} · line ${p.line}`;
    };
    const glyph = (r) => (r === 'win' ? '✓' : r === 'loss' ? '✗' : '–');
    const rcls = (r) => (r === 'win' ? 'w' : r === 'loss' ? 'l' : 'p');

    const rows = rec.picks.map((p) => {
      const t1 = String(p.tier) === '1' ? ' t1' : '';
      return `<div class="yc-row">`
        + `<span class="yc-res ${rcls(p.result)}">${glyph(p.result)}</span>`
        + `<span class="yc-pick"><span class="yc-nm">${esc(p.name)}</span><span class="yc-bet">${betText(p)}</span></span>`
        + `<span class="yc-tier${t1}">Tier ${esc(p.tier)}</span>`
        + `<span class="yc-actual">${actualText(p)}</span>`
        + `</div>`;
    }).join('');

    const seasonUnits = tr.units != null ? (tr.units > 0 ? '+' : '') + tr.units + 'u' : '—';
    const more = (rec.total != null && rec.total > rec.picks.length)
      ? `<a href="#record">See all ${rec.total} graded plays →</a>`
      : `<a href="#record">Full track record →</a>`;
    // Season record + CLV already live in the ribbon — the foot adds only what
    // the ribbon doesn't: the Tier 1 subset and season units.
    const foot = `<div class="yc-foot">`
      + (tr.tier1 ? `<span>Tier 1: <b>${esc(tr.tier1)}</b></span>` : '')
      + `<span>Season units: <b>${seasonUnits} flat</b></span>`
      + more
      + `</div>`;

    const scope = `<div class="yc-scope">Showing <b>Tier 1 + Tier 2 plays</b> · every pick stays up · graded from the box score</div>`;

    el.yesterdayCard.innerHTML = `<div class="yc">${ribbon}${scope}<div class="yc-rows">${rows}${foot}</div></div>`;
  }

  // Mobile: a collapsed-by-default alert bar with a relevance filter. Rows whose
  // team is in a game you have a pick on lead ("in tonight's picks"); the rest
  // fold under "also out". Conservative — it states the game, never a causal claim.
  function renderInjuryBar(alerts) {
    const bar = el.injuryBar;
    if (!bar) return;
    if (!alerts.length) { bar.innerHTML = ''; return; }

    const action = actionTeamSet();
    const rel = alerts.filter((a) => action && a.teamAbbr && action.has(a.teamAbbr));
    const rest = alerts.filter((a) => !(action && a.teamAbbr && action.has(a.teamAbbr)));
    const canSplit = rel.length > 0 && rest.length > 0;

    const row = (a, isRel) => `
      <div class="ialert ${isRel ? 'rel' : ''}">
        <div class="ialert-who">
          <div class="ialert-nm">${esc(a.text)}</div>
          ${isRel && a.game ? `<div class="ialert-game">${esc(a.game)} · on tonight's board</div>` : ''}
        </div>
        <span class="ialert-il">${esc(a.time)}</span>
      </div>`;

    const summary = canSplit
      ? `<b>${rel.length}</b> in tonight's picks <span class="ib-sep">·</span> <span class="ib-rest">${rest.length} more</span>`
      : `<b>${alerts.length}</b> ${alerts.length === 1 ? 'bat' : 'bats'} out tonight`;

    const filter = canSplit ? `
      <div class="ib-filter" role="tablist">
        <button data-action="injbar-filter" data-mode="rel" role="tab">In your picks <span class="cnt">· ${rel.length}</span></button>
        <button data-action="injbar-filter" data-mode="all" role="tab">All out <span class="cnt">· ${alerts.length}</span></button>
      </div>` : '';

    const listRel = rel.map((a) => row(a, true)).join('');
    const listRest = rest.map((a) => row(a, false)).join('');
    const body = canSplit
      ? `<div class="ib-group">In a game on your board</div>${listRel}<div class="ib-group ib-rest-group">Also out tonight</div><div class="ib-rest-rows">${listRest}</div>`
      : alerts.map((a) => row(a, false)).join('');

    bar.innerHTML = `
      <div class="alertbar${state.injBarOpen ? ' open' : ''}" data-filter="${state.injBarFilter}">
        <button class="ab-summary" data-action="injbar-toggle" aria-expanded="${state.injBarOpen ? 'true' : 'false'}">
          <span class="ab-dot"></span>
          <span class="ab-kicker">ALERTS</span>
          <span class="ab-lead">${summary}</span>
          <span class="ab-chev">⌄</span>
        </button>
        <div class="ab-panel"><div class="ab-panel-inner"><div class="ab-body">
          ${filter}
          <div class="ib-list">${body}</div>
        </div></div></div>
      </div>`;
  }

  // LIVE NOW — tonight's picks whose games are in progress, scored live.
  function liveVs(c) {
    const s = c.statLabel;
    if (s === 'K') return `${c.side} ${c.line} Ks`;
    if (s === 'TB') return `${c.side} ${c.line} Total Bases`;
    if (s === 'HR') return (c.side === 'Over' && c.line === 0.5) ? 'To Hit a HR' : `${c.side} ${c.line} HR`;
    return `${c.side} ${c.line} ${s}`; // H+R+RBI
  }
  // Every sport's legs in progress (2026-10-23): a tab shows its own, and
  // Picks shows them all: the list's own legs first, then those already under
  // way, by state, each sport's best taking turns -- on Oct 24 the World
  // Series' nine cards, none yet at bat, filled the Picks strip ahead of the
  // NBA and NHL legs in play.
  const LIVE_SPORT_LABEL = { mlb: 'MLB', nba: 'NBA', nhl: 'NHL', nfl: 'NFL' };
  function liveCardsFor(sport) {
    const all = Array.isArray(state.liveNow) ? state.liveNow : [];
    if (sport !== 'picks') return all.filter((c) => (c.sport || 'mlb') === sport);
    const order = { cashing: 0, live: 1, cooling: 2 };
    const turn = new Map(), seen = {};
    for (const c of all) { const k = c.sport || 'mlb'; seen[k] = (seen[k] || 0) + 1; turn.set(c, seen[k]); }
    const on = (c, f) => (c[f] ? 1 : 0);
    return all.slice().sort((a, b) => (on(b, 'onPicks') - on(a, 'onPicks')) || ((b.started !== false ? 1 : 0) - (a.started !== false ? 1 : 0))
      || (order[a.state] - order[b.state]) || (turn.get(a) - turn.get(b))).slice(0, 12);
  }
  // Where the strip sits: above the MLB hero, or at the top of the tab's board.
  const LIVE_ANCHOR = { mlb: 'main .hero', picks: '#picksBoard', nba: '#nbaBoard', nhl: '#nhlBoard', nfl: '#nflBoard' };
  function renderLiveNow() {
    const cards = liveCardsFor(state.sport);
    const has = cards.length > 0;
    if (el.liveNowSection) el.liveNowSection.hidden = !has;
    if (el.navLive) el.navLive.hidden = !has;
    // While games are live, urgency leads: Live Now moves above the hero, or
    // above the tab's own board. (Pre-game the section is hidden, so no move.)
    if (has && el.liveNowSection) {
      const anchor = document.querySelector(LIVE_ANCHOR[state.sport] || 'main .hero');
      if (anchor && anchor.parentNode && anchor.previousElementSibling !== el.liveNowSection) {
        anchor.parentNode.insertBefore(el.liveNowSection, anchor);
      }
    }
    if (!has) { if (el.liveNowGrid) el.liveNowGrid.innerHTML = ''; renderLiveNowDots(0); return; }
    if (el.liveNowNote) el.liveNowNote.textContent = `${cards.length} in-progress · updating ${state.sport === 'mlb' ? 'every pitch' : 'live'}`;
    el.liveNowGrid.innerHTML = cards.map((c) => {
      const unit = c.kind === 'ml' || c.statLabel === 'H+R+RBI' ? '' : c.statLabel;
      // "on Picks" on the Picks tab too (2026-11-12): the entry's legs share the strip with each
      // game's best three from the model, and nothing else told them apart.
      const meta = [state.sport === 'picks' ? LIVE_SPORT_LABEL[c.sport || 'mlb'] : '', c.team, c.pos === 'P' ? 'P' : '', c.onPicks ? 'on Picks' : '']
        .filter(Boolean).join(' · ');
      return `
        <div class="livecard ${esc(c.state)}">
          <div class="livecard-top">
            <div>
              <div class="livecard-name">${esc(c.name)}</div>
              <div class="livecard-meta">${esc(meta)}</div>
            </div>
            <span class="livecard-pill ${esc(c.state)}">${esc(c.state.toUpperCase())}</span>
          </div>
          <div class="livecard-stat">
            <span class="livecard-num ${esc(c.state)}">${esc(String(c.stat))}</span>
            ${unit ? `<span class="livecard-unit">${esc(unit)}</span>` : ''}
            <span class="livecard-vs">${esc(c.vs || liveVs(c))}</span>
          </div>
          <div class="livecard-bar">
            <div class="livecard-fill ${esc(c.state)}" style="width:${c.fill}%"></div>
            ${c.tick != null ? `<div class="livecard-tick" style="left:${c.tick}%"></div>` : ''}
          </div>
          <div class="livecard-foot">
            <span class="livecard-dot ${esc(c.state)}"></span>
            <span class="livecard-game">${esc(c.matchup)}${c.inning ? ' · ' + esc(c.inning) : ''}</span>
          </div>
          ${c.note ? `<div class="livecard-note">${esc(c.note)}</div>` : ''}
        </div>`;
    }).join('');
    renderLiveNowDots(cards.length);
  }

  // Dot indicators for the mobile swipe carousel: one per card, the one nearest
  // the scroll position highlighted. CSS hides the row on desktop (grid layout).
  function renderLiveNowDots(n) {
    const dots = el.liveNowDots, grid = el.liveNowGrid;
    if (!dots || !grid) return;
    if (n <= 1) { dots.hidden = true; dots.innerHTML = ''; grid.onscroll = null; return; }
    dots.hidden = false;
    dots.innerHTML = Array.from({ length: n }, (_, i) =>
      `<span class="d${i === 0 ? ' active' : ''}" data-i="${i}"></span>`).join('');
    const activate = (i) => {
      [...dots.children].forEach((d, j) => d.classList.toggle('active', j === i));
    };
    grid.onscroll = () => {
      const cards = grid.children;
      if (cards.length < 2) return;
      const stride = cards[1].offsetLeft - cards[0].offsetLeft;
      if (stride <= 0) return;
      activate(Math.max(0, Math.min(n - 1, Math.round(grid.scrollLeft / stride))));
    };
    dots.onclick = (e) => {
      const d = e.target.closest('.d'); if (!d) return;
      const i = +d.dataset.i, cards = grid.children;
      if (cards[i] && cards[0]) grid.scrollTo({ left: cards[i].offsetLeft - cards[0].offsetLeft, behavior: 'smooth' });
    };
  }
  async function refreshLiveNow() {
    if (!LIVE_MODE) return;
    try {
      const rows = await fetchJson('/api/live-now');
      if (Array.isArray(rows)) { state.liveNow = rows; renderLiveNow(); }
    } catch (e) { console.warn('Live Now refresh failed:', e.message); }
  }

  // The sport tabs (2026-11-27, the PrizePicks doc's option D, the owner's go-ahead): a tab greys
  // on a day its sport has no games, and wears a red dot while one is under way, so the row says
  // where to look before a tap. /api/tabs, read on load and each minute the page is in view. A
  // sport it leaves out (its feed didn't answer) keeps its tab as it was; Picks and Entries have
  // none. The open tab never greys.
  const TAB_SPORT_NAME = { mlb: 'MLB', nfl: 'NFL', nba: 'NBA', cbb: 'college basketball', nhl: 'NHL', soccer: 'soccer', ufc: 'UFC', lol: 'League of Legends' };
  // A count beside a tab's name (the NBA board's header, 2026-12-12): a sport's games today, Picks'
  // legs on the list. None at zero.
  function tabCount(tab, n) {
    if (!tab) return;
    let b = tab.querySelector('.stab-n');
    if (!(n > 0)) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('span'); b.className = 'stab-n'; tab.appendChild(b); }
    b.textContent = String(n);
  }
  function applyTabs(t, tabs) {
    const s = (t && t.sports) || {};
    for (const tab of tabs) {
      const k = tab.dataset.sport, x = s[k];
      if (!x || !TAB_SPORT_NAME[k]) continue;
      tabCount(tab, Number(x.today) || 0);
      const live = Number(x.live) || 0, idle = !(Number(x.today) > 0) && !live;
      const what = k === 'ufc' ? ['fight', 'fights'] : k === 'soccer' || k === 'lol' ? ['match', 'matches'] : ['game', 'games'];
      tab.classList.toggle('idle', idle);
      tab.classList.toggle('live', live > 0);
      const title = live ? `${live} ${TAB_SPORT_NAME[k]} ${live === 1 ? what[0] : what[1]} live` : idle ? `No ${TAB_SPORT_NAME[k]} ${what[1]} today` : '';
      if (title) tab.setAttribute('title', title); else tab.removeAttribute('title');
    }
  }
  async function refreshTabs() {
    if (!LIVE_MODE || document.hidden) return;
    try { applyTabs(await fetchJson('/api/tabs'), document.querySelectorAll('.stab[data-sport]')); } catch (e) { /* the tabs stay as they are */ }
  }

  // Real injured-list moves from MLB StatsAPI transactions (via /api/injuries).
  async function refreshInjuries() {
    if (!LIVE_MODE) return;
    try {
      const rows = await fetchJson('/api/injuries');
      if (Array.isArray(rows)) {
        state.liveInjuries = rows; // may be empty -> no alerts, which is honest
        state.injuriesFetchedAt = Date.now();
        state.injShowNoImpact = false; // fresh data -> re-collapse the no-impact list
        state.injShowAllImpact = false;
        renderInjuryAlerts();
      }
    } catch (e) {
      console.warn('Injuries refresh failed:', e.message);
    }
  }

  function getFilteredSortedGames() {
    let games = getGames().filter((g) => {
      // Run Line only has content once a run line is posted — omit games without
      // one (they'd render as blank cards). "All" then shows every posted run
      // line, each card self-labeled pick / value / no-play; the tier and Pass
      // tabs narrow from there. Other views are unaffected.
      if (isRL() && g.rl == null) return false;
      if (state.filter === 'all') return true;
      // Starred is a filter over the slip, not over a tier, so it is checked
      // before the tier comparison — activeTier() would never return 'starred'.
      if (state.filter === 'starred') return !!state.slip[legIdFor(g)];
      return String(activeTier(g)) === state.filter;
    });
    const q = state.searchQuery.trim().toLowerCase();
    if (q) {
      games = games.filter((g) => g.matchup.toLowerCase().includes(q) || (g.subline || '').toLowerCase().includes(q));
    }
    const byTime = (a, b) => a.time - b.time;
    // Descending on the metric, unpriced rows sinking to the bottom, ties (and
    // all-unpriced boards) falling back to first pitch.
    //
    // The null handling is load-bearing, not defensive: `-Infinity - -Infinity`
    // is NaN, and a comparator that returns NaN makes Array.prototype.sort's
    // order implementation-defined. Early in the day nothing is priced and
    // EVERY row is null, so the plain subtraction scrambled the board into an
    // arbitrary order instead of leaving it alone.
    // Nulls always sink, all-null falls back to first pitch, and an explicit
    // direction lets a chip flip high↔low. (A desc-only helper used to sit here
    // too; it was superseded when direction support landed and had no remaining
    // call sites.)
    const cmpBy = (metric, dir) => (a, b) => {
      const pa = metric(a), pb = metric(b);
      if (pa == null && pb == null) return byTime(a, b);
      if (pa == null) return 1;
      if (pb == null) return -1;
      return (dir === 'asc' ? pa - pb : pb - pa) || byTime(a, b);
    };
    // Sort by whatever key is selected. The old code forced time order whenever
    // the board carried no numeric tier, which on an all-'pass' moneyline slate
    // overrode a perfectly sortable Edge or Win Prob column and pinned the board
    // to Time. It was also redundant: cmpBy already falls back to byTime when a
    // metric is null on BOTH rows, so a genuinely empty column still degrades to
    // first-pitch order without a special case.
    games = [...games].sort(cmpBy(sortMetric(effectiveSortKey()), sortDir()));
    return games;
  }

  // The four sort keys and the field each reads. Odds sorts on the price you'd
  // actually bet (best DK/FD on the batter board, the moneyline on ML); higher
  // = longer payout, so it defaults high-first like edge and model.
  const activeOdds = (g) => isML() ? (g.ml ? g.ml.price : null)
    : isRL() ? (g.rl ? g.rl.price : null)
    : (typeof g.odds === 'number' ? g.odds : null);
  // Projected strikeouts for the starter the row headlines. Deliberately not
  // the higher of the two arms or an average: the row shows one pitcher's
  // number, and a sort must order by the figure a reader can see. Falls back to
  // the larger projection only when the headline cannot be matched to an arm.
  const kProjOf = (g) => {
    // projRows, not pitchers: refreshBoard renames the API's `pitchers` on the
    // way in, and reading the API's name here made the chip silently unavailable
    // because every row measured null.
    const ps = Array.isArray(g.projRows) ? g.projRows : [];
    if (!ps.length) return null;
    const lead = ps.find((p) => p && p.name && String(g.pick || '').startsWith(p.name))
      || ps.reduce((m, p) => (!m || (p.proj || 0) > (m.proj || 0) ? p : m), null);
    return lead && typeof lead.proj === 'number' ? lead.proj : null;
  };
  const sortMetric = (key) => key === 'ks' ? kProjOf
    : key === 'time' ? (g) => g.time
    : key === 'model' ? modelProbOf
    : key === 'odds' ? activeOdds
    : activeEdge;
  // The key the board is ACTUALLY ordered by. state.sortBy is what the reader
  // last chose, which is not the same thing: when a column empties out — every
  // edge null during a feed outage — that key stops being offered and the board
  // falls back to first pitch, while state.sortBy still says 'edge'.
  //
  // Three places needed this and each had derived it separately, so the sort chip
  // could highlight First pitch while the grouping logic read 'edge' and stayed
  // off. One definition, so the chip, the footer and the grouping cannot disagree
  // about what order the board is in.
  const effectiveSortKey = () => availableSortKeys().includes(state.sortBy) ? state.sortBy : 'time';
  const SORT_DEFAULT_DIR = { edge: 'desc', model: 'desc', odds: 'desc', ks: 'desc', time: 'asc' };
  // On a phone the board opens sorted by the model's probability, best first.
  // Entries get built before the games, from the top of the list down, and a
  // board in first-pitch order put the strongest legs wherever their game
  // happened to start. The desktop keeps first-pitch order, where the grouped
  // game-by-game read still earns its place.
  const isPhone = () => !!(window.matchMedia && window.matchMedia('(max-width: 640px)').matches);
  const defaultSortKey = () => (isPhone() ? 'model' : 'time');
  if (isPhone()) state.sortBy = 'model';
  // Resolved against the key actually in effect, not the one last chosen. With
  // the feed down state.sortBy stays 'edge' (default desc) while the board is
  // really ordered by first pitch ascending, so the chip drew a down arrow over
  // an ascending list — the arrow contradicted the rows beneath it.
  const sortDir = () => state.sortDir || SORT_DEFAULT_DIR[effectiveSortKey()] || 'desc';

  // The model's probability for the side each view leans, 0-100, or null when
  // nothing is priced. Deliberately mirrors what the row's own detail column
  // shows — sorting by a number you can see beats sorting by a hidden one.
  //   batter    P(under), the board's Model P(under) cell
  //   moneyline the fair win prob in the Win Prob cell
  //   K props   the lead pitcher's P of his leaned side (in the expand panel)
  //   run line  the model's favourite's win %
  function modelProbOf(g) {
    if (isML()) return g.ml && typeof g.ml.winProb === 'number' ? g.ml.winProb : null;
    if (isRL()) return g.rl && typeof g.rl.modelFavPct === 'number' ? g.rl.modelFavPct : null;
    if (isBatter()) {
      if (typeof g.modelOver !== 'number') return null;
      return g.side === 'Over' ? g.modelOver : 100 - g.modelOver;
    }
    // K props: the row's play is the priced starter with the biggest edge —
    // same rule the board itself uses to pick the row's headline lean.
    const priced = (Array.isArray(g.projRows) ? g.projRows : [])
      .filter((p) => p && p.market && p.market.price != null && typeof p.market.modelOver === 'number');
    if (!priced.length) return null;
    const lead = priced.reduce((m, p) => (!m || p.market.edge > m.market.edge ? p : m), null);
    return lead.market.side === 'Under' ? 100 - lead.market.modelOver : lead.market.modelOver;
  }

  // What the third sort option is called on the active view. Moneyline shows a
  // win probability, not a model P — naming it "Model P" there would describe a
  // column that doesn't exist.
  // Each view names the chip after its OWN column, so the two never disagree.
  // The run line was still saying "Model P" over a column headed Cover %.
  // K props keeps the generic name on purpose: it sorts on the lead starter's
  // model probability, not on projected Ks, and calling it "Proj Ks" would name
  // a different number than the one doing the ordering.
  const modelSortLabel = () => isML() ? 'Win Prob'
    : isRL() ? 'Cover %'
    : isBatter() ? 'P(under)'
    : 'Model P';

  // The sort chip row. One chip per key; the active one shows its direction
  // arrow and, on click, flips it. "Model P" renames to "Win Prob" on the
  // moneyline view, matching that view's own column, so the chip never labels a
  // number the board doesn't show.
  // "First pitch" rather than "Time": the board carries several times (first
  // pitch, last refresh, the outage countdown) and the chip orders exactly one.
  const SORT_LABELS = { edge: 'Edge', model: null, odds: 'Odds', ks: 'Proj Ks', time: 'First pitch' };

  // Which sort keys are actually meaningful for the board as it stands right now.
  // Edge and Win-Prob/Model-P only exist when the board carries model output, so
  // on a context view (ML/K) or a fallback slate with no tiers they'd sort by
  // all-null and are dropped. Odds shows only when some row has a price to sort.
  // Time is always meaningful (every game has a first pitch), so the group is
  // never empty — which is what stops the toolbar collapsing to a lone Compare
  // when /api/board falls back to the odds-only slate.
  function availableSortKeys() {
    const games = getGames();
    const has = (key) => games.some((g) => sortMetric(key)(g) != null);
    const keys = [];
    // Availability is "does this metric have values", NOT "did any row clear a
    // tier cutoff". These were tied to boardModeled(), which needs a NUMERIC
    // tier somewhere on the board — so on a moneyline slate where every game
    // priced under the T3 cutoff (all tier:'pass'), Edge and Win Prob vanished
    // from the sort even though every row displayed both. Whether a pick is
    // worth betting and whether a column can be ordered are different questions.
    // First pitch leads. It is the default order and the only key every board
    // always has, so it is the one chip whose position never moves — the others
    // appear and disappear with the data behind them.
    keys.push('time');
    // K props only: every other board's rows carry no pitcher projection, so
    // the chip would order by all-null there.
    if (isK() && has('ks')) keys.push('ks');
    if (has('edge')) keys.push('edge');
    if (has('model')) keys.push('model');
    if (has('odds')) keys.push('odds');
    return keys;
  }

  // A key this board would normally offer, that today has no values to order by.
  // Two different situations were being treated as one:
  //
  //   permanently inapplicable  the run line has no rows at all, so Compare can
  //                             never do anything — the control disappears
  //   temporarily unavailable   the odds feed is down, so Edge has nothing to
  //                             sort — the control stays, and says why
  //
  // Removing the second reads as the board losing a feature. Someone who used
  // Edge yesterday sees it gone with no explanation, and the missing control is
  // itself the thing needing an explanation.
  function unavailableSortKeys() {
    if (!state.feedError || !isBatter()) return [];
    const have = availableSortKeys();
    // Only price-derived keys go missing in an outage. Model P survives on the
    // moneyline board because win probability does not need a price.
    return ['edge', 'odds'].filter((k) => !have.includes(k));
  }
  const SORT_UNAVAILABLE_WHY = {
    edge: 'Edge needs prices — the odds feed is out',
    odds: 'No prices to sort by — the odds feed is out',
  };

  function renderSortChips() {
    const host = document.getElementById('sortChips');
    if (!host) return;
    const keys = availableSortKeys();
    // getFilteredSortedGames force-sorts by time whenever the board isn't
    // modeled, so if the stored key isn't offered here, Time is the real order —
    // highlight it, rather than leaving a hidden key "active" with no chip.
    const active = effectiveSortKey();
    const arrow = sortDir() === 'asc' ? '↑' : '↓';
    const dead = unavailableSortKeys();
    host.innerHTML = keys.map((key) => {
      const label = key === 'model' ? modelSortLabel() : SORT_LABELS[key];
      const on = key === active;
      return `<button class="sort-btn${on ? ' active' : ''}" data-action="set-sort" data-sort="${key}"`
        + `${on ? ' aria-pressed="true"' : ''}>${esc(label)}${on ? ` <span class="sort-arrow">${arrow}</span>` : ''}</button>`;
    }).concat(dead.map((key) => {
      // Present, inert, and carrying its own reason. Not focusable, because a
      // keyboard user should not land on a control that cannot act.
      const why = SORT_UNAVAILABLE_WHY[key] || 'unavailable right now';
      return `<button class="sort-btn sort-dead" disabled tabindex="-1" title="${esc(why)}"`
        + ` aria-label="${esc(SORT_LABELS[key] + ' — ' + why)}">${esc(SORT_LABELS[key])}</button>`;
    })).join('');
  }

  function renderControls() {
    const live = boardHasLive();
    const modeled = boardModeled();
    const noun = isBatter() ? 'batters' : 'games';
    // The qualifier is wrapped so CSS can drop it on a phone. At 390px the count
    // and the tracked pill came to 328px against 326px available — they missed
    // sharing a line by two pixels, which cost the section head a whole third
    // row. Only literals and a number are interpolated here, so innerHTML
    // carries nothing that could come from a feed.
    const n = getGames().length;
    const qualifier = modeled ? 'model vs. live lines' : 'tonight’s slate · live';
    el.gameCount.innerHTML = !live
      ? (LIVE_MODE
        ? (isFeedLoading()
          ? 'loading tonight’s slate…'
          // "no games posted yet" was false whenever games existed but carried no
          // battable lines — fifteen on the board and the header said none.
          : slateGames().length
            ? `${slateGames().length} game${slateGames().length === 1 ? '' : 's'}`
              // A feed error outranks both slate readings here for the same reason
              // it does in the empty state: "no lines up yet" points at the books.
              + `<span class="gc-more"> · ${state.feedError ? 'odds feed unavailable'
                : slateStarted() ? 'underway — no lines up' : 'no lines up yet'}</span>`
            : 'no games posted yet')
        : `${RAW_GAMES.length} games<span class="gc-more"> · odds refresh :30</span>`)
      : `${n} ${noun}<span class="gc-more"> · ${qualifier}</span>`;
    const trackedCount = Object.keys(state.slip).length;
    el.trackedPill.textContent = `${trackedCount} tracked`;
    el.trackedPill.hidden = trackedCount === 0;
    renderSortChips();

    document.querySelectorAll('.viewtab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === state.boardView);
    });

    // Hide tier/edge controls only on a live slate with no market tiers.
    const hideModelControls = live && !modeled;
    // Tier filters grade PLAYS, and only the batter board posts plays — so hide
    // them on the context views (a "Tier 1 moneyline" is not a recommendation).
    const hideTiers = hideModelControls || !isBatter();
    // Same distinction as the sort chips. On a context board the play/pass
    // filters are permanently inapplicable and disappear. On the batter board
    // during an outage they are temporarily empty — a play/pass call needs a
    // price — so they stay, at zero, saying so. Vanishing there reads as the
    // board having lost the feature rather than the feed having gone.
    const tiersOnlyStalled = isBatter() && hideModelControls && !!state.feedError;

    // Live counts per tier chip — how many of tonight's plays fall in each
    // bucket, given the current search. Counted off the real board and kept
    // independent of the active tier filter, so you can see the other buckets'
    // sizes while filtered to one. Search-applied so the numbers track what you
    // typed. Only the batter board posts tiers, so only it gets counts.
    // Every filter key needs an entry. The fallback below reads the button own
    // rendered text, which already contains BOTH labels plus the count -- so a
    // missing key does not degrade, it compounds: Plays became PlaysPlays became
    // PlaysPlaysPlaysPlays on successive renders.
    const FILTER_LABEL = { all: 'All', play: 'Plays', pass: 'Pass' };
    // Both labels are rendered and CSS picks one, rather than measuring the
    // viewport here — a JS-chosen label would need a resize listener and would
    // be wrong for the first paint after an orientation change.
    //
    // "Tier 3" beside a count of 11 reads as "Tier 311" at a glance on a phone;
    // "T3" next to the count pill does not. Shortening also lets all five chips
    // sit on ONE row at 390px instead of wrapping 3+2 with a half-empty second
    // row, which is what made the filter block look unfinished.
    const FILTER_SHORT = { all: 'All', play: 'Plays', pass: 'Pass' };
    let tierCounts = null;
    // Counted while stalled too, so the chips can show a real zero rather than
    // an empty control. Zero plays is information; a blank chip is not.
    if (isBatter() && (!hideTiers || tiersOnlyStalled)) {
      const q = state.searchQuery.trim().toLowerCase();
      const pool = getGames().filter((g) => !q || g.matchup.toLowerCase().includes(q) || (g.subline || '').toLowerCase().includes(q));
      // The All chip counts rows you can act on. A pulled row still renders,
      // but including it here would put a number on the chip that the board
      // cannot deliver.
      const actionable = pool.filter((g) => !g.pulled);
      tierCounts = { all: actionable.length, play: 0, pass: 0, starred: 0 };
      actionable.forEach((g) => {
        const t = String(activeTier(g));
        if (t in tierCounts) tierCounts[t] += 1;
        if (state.slip[legIdFor(g)]) tierCounts.starred += 1;
      });
    }
    // The star chip appears only once something is starred, and disappears again
    // when the slip empties — including when the filter is still set to it, which
    // would otherwise strand the board on an empty view with no way back.
    const starredN = Object.keys(state.slip).length;
    if (!starredN && state.filter === 'starred') state.filter = 'all';

    document.querySelectorAll('.filter-btn').forEach((btn) => {
      const f = btn.dataset.filter;
      const isTierBtn = f !== 'all';
      if (f === 'starred') {
        // Deliberately NOT gated on hideTiers. Tiers hide when the board has no
        // play/pass call to make — during a feed outage, every row is projection
        // only — but what you have starred is still yours and still worth
        // filtering to. Tying the two hid the chip exactly when the board was
        // least useful to scroll.
        btn.hidden = !starredN;
        btn.style.display = btn.hidden ? 'none' : '';
        // A star needs no abbreviation, so it skips the long/short pair the other
        // chips carry — rendering both spans printed the glyph twice.
        btn.classList.toggle('active', state.filter === 'starred');
        btn.innerHTML = `<span class="fl-star">★</span><span class="chip-count">${starredN}</span>`;
        btn.setAttribute('aria-label', `Starred, ${starredN}`);
        return;
      }
      // Temporarily empty vs permanently inapplicable, same rule as the sorts:
      // on a context board the play/pass chips disappear, but during an outage
      // on the batter board they stay at zero and carry the reason.
      const stalled = isTierBtn && tiersOnlyStalled;
      btn.style.display = (hideTiers && isTierBtn && !stalled) ? 'none' : '';
      btn.disabled = stalled;
      if (stalled) {
        btn.tabIndex = -1;
        btn.title = 'A play or pass call needs a price — the odds feed is out';
      } else {
        btn.removeAttribute('tabindex');
        btn.removeAttribute('title');
      }
      btn.classList.toggle('chip-stalled', stalled);
      const active = f === state.filter;
      btn.classList.toggle('active', active);
      // Read the long-label span when falling back, never the whole button: once
      // rendered it holds long + short + count, so reading it back compounds.
      const priorLong = btn.querySelector(".fl-long");
      const label = FILTER_LABEL[f] || (priorLong ? priorLong.textContent : btn.textContent);
      const short = FILTER_SHORT[f] || label;
      const labelHtml = `<span class="fl-long">${esc(label)}</span><span class="fl-short">${esc(short)}</span>`;
      if (tierCounts) {
        const n = tierCounts[f] ?? 0;
        btn.innerHTML = `${labelHtml}<span class="chip-count">${n}</span>`;
        // Dim a bucket that's empty tonight — unless it's the one you're on,
        // which must stay legible even at zero.
        btn.classList.toggle('chip-empty', n === 0 && !active);
      } else {
        btn.innerHTML = labelHtml;
        btn.classList.remove('chip-empty');
      }
      // Screen readers and the a11y tree get the full label, never "T3".
      btn.setAttribute('aria-label', tierCounts ? `${label}, ${tierCounts[f] ?? 0}` : label);
    });
    // Sort shows whenever there are rows to order — Time alone is reason enough,
    // and it's always available. Tying this to hideModelControls made the group
    // vanish on the fallback ML/K slate, so the same tab's toolbar rearranged
    // between data refreshes and read as a glitch. renderSortChips trims the
    // chips to the meaningful keys, so an unmodeled board shows just Time.
    const anyGames = getGames().length > 0;
    const sortGroup = document.getElementById('sortGroup');
    if (sortGroup) sortGroup.style.display = anyGames ? '' : 'none';
    // The divider only earns its keep between the tier filters and sort. Tier
    // filters exist only when !hideTiers (the modeled batter board), so key the
    // divider off that — never off sort, which now shows on context views too.
    const toolbarDiv = document.getElementById('toolbarDiv');
    if (toolbarDiv) toolbarDiv.style.display = (!hideTiers && anyGames) ? '' : 'none';

    // The run line has no rows to select until books hang the 1.5, so the button
    // would be a control that does nothing — and this board's own rule is that a
    // dead affordance disappears rather than sitting greyed out. Two rows are
    // also the minimum for a comparison, so a one-row board hides it too.
    const canCompare = !isRL() && getFilteredSortedGames().length >= 2;
    el.compareModeBtn.hidden = !canCompare;
    if (!canCompare && state.compareMode) {
      // Leaving compare mode armed on a board that cannot show it would strand
      // the checkboxes on the next board that can.
      state.compareMode = false;
      state.compareIds = [];
    }
    el.compareModeBtn.textContent = state.compareMode ? 'Exit Compare' : 'Compare';
    el.compareModeBtn.classList.toggle('active', state.compareMode);
    el.compareHint.classList.toggle('visible', state.compareMode);
    const cmpNoun = VIEW_NOUN[state.boardView] || 'two rows';
    el.compareHint.textContent = state.compareIds.length >= 2
      // Say what a third tap does before it happens, rather than letting a
      // selection vanish and leaving the reader to work out which one went.
      ? `Compare mode — ${cmpNoun} selected. Tapping a third replaces the one you picked first.`
      : `Compare mode — pick ${cmpNoun} to compare side by side (${state.compareIds.length}/2 selected)`;

    el.compareModeBtn.setAttribute('aria-pressed', state.compareMode);
    // Here as well as on resize: an emulated resize fires neither the resize
    // nor the media-query event, as placeRail found. It moves nothing that is
    // already in place.
    placePhoneControlsSafe();
    updateCtlSum();
  }

  // ---------------------------------------------------------------------
  // Phone controls (2026-10-12)
  // ---------------------------------------------------------------------
  // Six rows of controls and notes sat above the first batter on a phone: the
  // market switch, "Prices pinned to...", "191 graded this era...", search +
  // Compare, Show, Sort. The market switch, search and Compare stay; Show and
  // Sort move into a sheet behind one "Filter · Sort" button, which says what
  // is set; the two notes move into "How these are priced". Moved, not copied,
  // as the rail does, so each control and its handlers exist once.
  const PHONE_MQ = window.matchMedia ? window.matchMedia('(max-width: 640px)') : null;
  function placePhoneControls() {
    const phone = !!(PHONE_MQ && PHONE_MQ.matches);
    const sheet = document.getElementById('ctlSheetBody');
    // The MLB toolbar's, found from its Compare button: the NFL board has a
    // .board-controls of its own, earlier in the page.
    const div = document.getElementById('toolbarDiv'), cmp = document.getElementById('compareModeBtn');
    const controls = cmp && cmp.parentNode;
    const fg = document.getElementById('filterGroup'), sg = document.getElementById('sortGroup');
    const how = document.querySelector('.how-priced'), tabrow = document.querySelector('#slate .tabrow');
    const notes = [el.pinNote, el.eraNote].filter(Boolean);
    if (!sheet || !controls || !fg || !sg) return;
    if (phone) {
      if (fg.parentNode !== sheet) sheet.append(fg);
      if (sg.parentNode !== sheet) sheet.append(sg);
      if (how) for (const n of notes) if (n.parentNode !== how) how.append(n);
    } else {
      if (fg.parentNode !== controls) controls.insertBefore(fg, div && div.parentNode === controls ? div : cmp);
      if (sg.parentNode !== controls) controls.insertBefore(sg, cmp);
      if (tabrow) for (const n of notes) if (n.parentNode !== tabrow) tabrow.append(n);
      closeCtlSheet();
    }
  }
  // The button says what is set, so the board's state reads without opening it.
  function updateCtlSum() {
    const out = document.getElementById('ctlSheetSum');
    if (!out) return;
    const f = document.querySelector('#filterGroup .filter-btn.active:not([hidden])');
    const s = document.querySelector('#sortGroup .sort-btn.active');
    const fLabel = f ? ((f.querySelector('.fl-short') || f).textContent || '').replace(/\d+$/, '').trim() : '';
    out.textContent = [fLabel, s ? s.textContent.trim() : ''].filter(Boolean).join(' · ');
  }
  let ctlSheetFrom = null;
  function openCtlSheet(from) {
    const sheet = document.getElementById('ctlSheet');
    if (!sheet) return;
    ctlSheetFrom = from || null;
    sheet.hidden = false;
    const btn = document.getElementById('ctlSheetBtn');
    if (btn) btn.setAttribute('aria-expanded', 'true');
    const done = sheet.querySelector('.ctl-sheet-done');
    if (done) done.focus();
  }
  function closeCtlSheet() {
    const sheet = document.getElementById('ctlSheet');
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    const btn = document.getElementById('ctlSheetBtn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    if (ctlSheetFrom && ctlSheetFrom.focus) ctlSheetFrom.focus();
    ctlSheetFrom = null;
  }
  // Layout only: a DOM surprise here must never stop the rest of the page
  // starting up (an uncaught throw at load halts everything after it).
  function placePhoneControlsSafe() {
    try { placePhoneControls(); } catch (e) { /* the controls stay where they are */ }
  }
  if (PHONE_MQ) {
    if (PHONE_MQ.addEventListener) PHONE_MQ.addEventListener('change', placePhoneControlsSafe);
    else if (PHONE_MQ.addListener) PHONE_MQ.addListener(placePhoneControlsSafe);
  }
  window.addEventListener('resize', placePhoneControlsSafe);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeCtlSheet(); if (state.slipOpen) slipSheet(false); } });

  // Park + weather chips for a pitcher's projection detail. Only shows a factor
  // when it actually moves the number (park ≠ 1.00) or a real temp is posted.
  function parkWxHtml(p) {
    const out = [];
    if (typeof p.parkK === 'number' && p.parkK !== 1) {
      const pct = Math.round((p.parkK - 1) * 100);
      const col = pct > 0 ? 'var(--danger)' : 'var(--positive)';
      out.push(`<span style="font-family:'IBM Plex Mono';font-size:12px;color:${col}" title="${esc(p.park || '')} park strikeout factor">${p.park || 'park'} ${pct > 0 ? '+' : ''}${pct}% K</span>`);
    }
    if (typeof p.temp === 'number' && p.temp > 0) {
      const wxAdj = typeof p.wxK === 'number' && p.wxK !== 1 ? ` (${p.wxK > 1 ? '+' : ''}${Math.round((p.wxK - 1) * 100)}% K)` : '';
      out.push(`<span style="font-family:'IBM Plex Mono';font-size:12px;color:var(--textDim)" title="game-time weather">${p.temp}°F${p.wxCond ? ' ' + esc(p.wxCond) : ''}${wxAdj}</span>`);
    }
    return out.join('');
  }

  // Two-book odds cell (DraftKings / FanDuel), best payout highlighted in teal.
  // Falls back to a single price when per-book data isn't available (mock mode).
  // The win rate a price alone demands — no model in it. Shared by the hero and
  // every row's price read so the arithmetic is defined in exactly one place.
  function oddsBreakeven(odds) {
    if (odds == null) return null;
    const p = odds > 0 ? 100 / (odds + 100) : -odds / (-odds + 100);
    return Math.round(p * 1000) / 10;
  }

  // Per-row price read: the same price-play argument as the hero, in one line,
  // for whatever the row's leaned side is. Break-even is straight from the price;
  // the model P is the leaned side's probability. "clear/short of break-even" is
  // model-minus-break-even — a DIFFERENT number from the board's edge (which is
  // model vs. the sharp fair line), so both are stated as what they are and the
  // panel never conflates them. Styled neutral (analysis blue), with only the
  // signed gap coloured, so it never fights the row's own green edge.
  function rowPriceRead(g) {
    if (!isBatter() || g.odds == null || typeof g.modelOver !== 'number' || !g.side) return '';
    const be = oddsBreakeven(g.odds);
    if (be == null) return '';
    const pSide = g.side === 'Under' ? Math.round((100 - g.modelOver) * 10) / 10 : Math.round(g.modelOver * 10) / 10;
    const clear = Math.round((pSide - be) * 10) / 10;
    const price = g.odds > 0 ? '+' + g.odds : String(g.odds);
    const verdict = clear > 0 ? `<b class="pr-clear pos">${clear} pts</b> clear of break-even`
      : clear < 0 ? `<b class="pr-clear neg">${Math.abs(clear)} pts</b> short of break-even`
      : 'right at break-even';
    const edgeBit = typeof g.edge === 'number'
      ? ` The board's <b>+${g.edge}%</b> is that price against the sharp fair line.` : '';
    return `<div class="price-read"><span class="pr-k">Price read</span><span>At <b>${esc(price)}</b> the ${esc(g.side)} needs <b>${be}%</b> to profit; the model gives it <b>${pSide}%</b> — ${verdict}.${edgeBit}</span></div>`;
  }

  // PrizePicks' number for the market this row leads with. Shown, never priced
  // against: pick'em pays by entry type (2-pick power, 6-pick flex, ...), not by
  // the line, so an "edge" against it would be meaningless. What matters is the
  // NUMBER — PrizePicks often hangs a different one than DK/FD, and under 2.5 is
  // a different bet from under 1.5 — so a mismatch is called out rather than
  // blended into the priced line beside it.
  function ppTag(pp, pricedLine) {
    if (!pp || pp.point == null) return '';
    const diff = pricedLine != null && pp.point !== pricedLine;
    const under = pp.modelUnder != null ? ` · model ${pp.modelUnder}% u` : '';
    const title = diff
      ? `PrizePicks hangs ${pp.point} where the book we priced hangs ${pricedLine} — a different bet, not a better price.`
      : 'PrizePicks line, shown for reference. Pick\u2019em pays by entry type, so no edge is computed against it.';
    return `<i class="pp-tag${diff ? ' diff' : ''}" title="${esc(title)}">PP ${esc(String(pp.point))}${diff ? ' \u2260' : ''}${esc(under)}</i>`;
  }

  // The PrizePicks quote for the market this row is leading with, and the line it
  // should be compared against — which lives in a different place on each board.
  function ppForRow(g) {
    if (isBatter()) {
      const m = (g.batterMarkets || []).find((x) => x.metric === g.metric)
        || (g.batterMarkets || []).find((x) => x.pp);
      return { pp: m ? m.pp : null, line: g.line != null ? g.line : (m ? m.line : null) };
    }
    if (isK()) {
      // projRows, not pitchers: refreshBoard renames the API's field on the way
      // in (see kProjOf) — reading the API's name here rendered no tag at all.
      const ps = Array.isArray(g.projRows) ? g.projRows : [];
      const lead = ps.find((p) => p && p.pp && p.name && String(g.pick || '').startsWith(p.name))
        || ps.find((p) => p && p.pp);
      return { pp: lead ? lead.pp : null, line: lead && lead.market ? lead.market.line : null };
    }
    return { pp: null, line: null };
  }

  function oddsBooksCell(g, money) {
    const books = g.oddsBooks;
    if (!Array.isArray(books) || !books.length) {
      return `<span class="odds-cell mono">${esc(money(g.odds))}</span>`;
    }
    // One line, not one per book. Every book is already listed per market in the
    // expanded panel, so stacking them here repeated information that was one
    // click away and cost 47px on every row — the largest single contributor to
    // a row nearly twice the design's height.
    //
    // The book tag stays. A bare price is the one thing a reader cannot act on:
    // it says what to take but not where, and the two books rarely agree.
    const best = books.reduce((m, b) => (!m || b.best ? b : m), null) || books[0];
    const others = books.filter((b) => b !== best).length;
    const lineTag = best.off && best.line != null ? `<span class="bk-line">${esc(String(best.line))}</span>` : '';
    const rows = `<span class="bk best one">
        <span class="bk-price">${esc(money(best.price))}</span>
        <span class="bk-name">${esc(best.book)}</span>${lineTag}
        ${others ? `<span class="bk-more" title="Every book is listed in the expanded row">+${others}</span>` : ''}
      </span>`;
    // Line movement since the pick posted (batter board only; the field only
    // exists there). Arrow + text carry the sign, so it reads without colour.
    const move = (isBatter() && typeof g.moveSincePost === 'number') ? moveCaption(g.moveSincePost) : '';
    return `<span class="odds-books">${rows}${move}</span>`;
  }

  // "since post" caption: how far the vig-free fair has moved toward our side
  // since the pick first logged, in probability points. It's the CLV thesis —
  // "we're early" — made visible at the moment of decision instead of only in
  // the season aggregate.
  function moveCaption(mv) {
    const cls = mv >= 0.1 ? 'up' : mv <= -0.1 ? 'down' : 'flat';
    const txt = mv >= 0.1 ? `▲ ${mv.toFixed(1)} since post`
      : mv <= -0.1 ? `▼ ${Math.abs(mv).toFixed(1)} since post`
      : 'flat since post';
    const title = 'Vig-free line movement since this pick posted, in probability points. Up = the market moved toward our side — we were early.';
    return `<span class="bk-move ${cls}" title="${esc(title)}">${txt}</span>`;
  }

  // Model bars fill from zero the first time they're shown. Gated by key,
  // because the board re-renders on a five-minute poll and on every sort,
  // filter and search: a whole page of bars re-filling on a silent data refresh
  // reads as a glitch, not as feedback. A key is claimed once and never
  // replayed — except a panel's, which is retired on collapse, since
  // re-opening a row IS a fresh request to see that model.
  const shownBars = new Set();
  function barsIn(key) {
    if (shownBars.has(key)) return '';
    shownBars.add(key);
    return ' bars-in';
  }
  function retirePanelBars() {
    shownBars.forEach((k) => { if (k.startsWith('panel:')) shownBars.delete(k); });
  }

  function renderBoardHead() {
    const cols = isBatter()
      // "Edge · vs sharp fair" matters: the prices are DK/FD, but the edge is
      // measured against the sharp books, not against the book you bet at.
      // Without the qualifier the number reads as edge-over-DraftKings.
      ? ['Batter', 'The fade · model vs line', 'Price · DK/FD', 'Edge · vs sharp fair', 'Model P(under)', 'Call', '']
      : isML()
        ? ['Matchup', 'Team to win', 'Moneyline', 'Line value', 'Win Prob', '', '']
        : isRL()
          ? ['Matchup', 'Value side', 'Run line', 'Edge', 'Cover %', '', '']
        : ['Matchup', 'Model lean', 'Price · DK/FD', 'Edge', '80% Interval', '', ''];
    el.boardHead.innerHTML = cols.map((c) => c ? `<span class="col-label">${c}</span>` : '<span></span>').join('');
  }

  // Honest empty-state copy for the board — distinguishes "still loading",
  // "no two-way lines posted yet", "genuinely no games tonight", and
  // "filter/search hid everything".
  // Has tonight's slate already started? Games exist and none is still a Preview.
  // Separates "lines are not up YET" from "lines are gone" — identical from an
  // empty board, completely different to a reader. The run line already drew this
  // distinction; the batter board did not, so at 3pm on a Sunday it was telling
  // people to check back closer to first pitch while seven games were final.
  function slateGames() {
    return boardIsLive() ? (state.liveBoard || []) : [];
  }
  function slateStarted() {
    // Prefer the server's count on the batter board: its finished games are
    // filtered out of the response, so an empty board there means the slate is
    // OVER, and reading the (now empty) rows would conclude it had not begun.
    if (isBatter() && state.batterSlate) return !!state.batterSlate.started;
    const rows = slateGames();
    return rows.length > 0 && rows.every((g) => gameStarted(g));
  }

  function emptyBoardMessage() {
    if (isFeedLoading()) return `Loading tonight’s ${isBatter() ? 'batter props' : 'slate'}…`;
    // Batters get their own line because "no props" reads as broken when a book
    // visibly HAS batter markets up. What is missing is the two-way Over/Under
    // line; books post the milestone board ("2+ Total Bases") first and those
    // quote only the over, which cannot be de-vigged and cannot be bet on the
    // side we play. We never request the milestone keys, so this describes what
    // books usually do rather than claiming to have checked what is up now.
    if (LIVE_MODE && !boardHasLive()) {
      // A feed failure is ours, not the books'. Saying "no lines posted yet" over
      // a 401 points the reader at the wrong party and invites them to wait for
      // something that is not coming.
      if (state.feedError) {
        return state.feedError.kind === 'quota'
          ? 'Odds feed unavailable — our data plan is out of credits, so nothing can be priced right now. This is on us, not the sportsbooks. The graded record below is unaffected.'
          : 'Odds feed unavailable — we can’t reach the pricing data right now, so there is nothing to price. This is on us, not the sportsbooks. The graded record below is unaffected.';
      }
      if (isBatter()) {
        return slateStarted()
          ? 'Batter market closed — tonight’s games are underway or final, so books have pulled the props. Lines return before first pitch tomorrow.'
          : 'No two-way batter lines posted yet — books put the milestone markets (“2+ Total Bases”) up first, and those quote only the over. Pricing a fair number needs both sides. Check back closer to first pitch.';
      }
      return slateStarted()
        ? 'Tonight’s games are underway — the board returns with tomorrow’s slate.'
        : 'No games on tonight’s board yet.';
    }
    if (state.searchQuery.trim()) return 'No games match your search.';
    // Run Line depends on sportsbooks posting spreads — often later than K props.
    if (isRL() && state.filter === 'all') {
      return slateStarted()
        ? 'Run line market closed — tonight’s games are underway. Spreads return before first pitch tomorrow.'
        : 'No run lines posted yet — spreads usually go up closer to first pitch. Check back soon.';
    }
    return 'No games match this filter.';
  }

  // Sticky "tonight at a glance" bar under the header: plays (Tier 1–2),
  // best edge, watching (model likes it, no line yet), slate size. Computed
  // from the K-props base rows — the flagship market — and only in live mode.
  // Slate summary for the Under Plays board: a play is a tiered under with a
  // live price; tiered rows still waiting on a line are "watching".
  // The slate summary describes the MLB board -- under plays, best edge, batter
  // counts. setSport() hides it when the reader switches to NFL, but the MLB
  // feeds keep polling in the background, and both renderers used to set
  // hidden=false unconditionally when they finished. The next batter refresh
  // therefore un-hid it, and "Under plays 6 - Batters 40" reappeared above an
  // NFL board a few minutes after switching. Nothing errored; the numbers were
  // simply about a sport the reader was no longer looking at.
  const slateSummaryVisible = () => state.sport !== 'nfl';
  function noPlaysLine(bits) {
    return `<div class="ss-in ss-none"><span class="ss-line">No plays yet tonight · ${bits.filter(Boolean).join(' · ')}</span>`
      + `<span class="upd">odds refresh every 5 min</span></div>`;
  }
  function renderBatterSlateSummary() {
    const rows = state.liveBatters;
    if (!rows || !rows.length) { el.slateSummary.hidden = true; return; }
    const tiered = (g) => isPlayTier(g.tier);
    // A pulled batter is not a play and not waiting on a line — he is not
    // playing. He is counted separately so neither number quietly absorbs him.
    const live = rows.filter((g) => !g.pulled);
    const pulledN = rows.length - live.length;
    const plays = live.filter((g) => tiered(g) && g.odds != null);
    // "Watching" = we have a projection but no line to price it against. That
    // covers both a tiered row whose book quote dropped out and a projection-only
    // row from a feed outage — same state, same reason, so it counts the same.
    const watching = live.filter((g) => g.odds == null && (tiered(g) || g.tier === 'model'));
    const best = plays.reduce((m, g) => (g.edge != null && g.edge > m ? g.edge : m), -Infinity);
    const bestStr = best > -Infinity ? '+' + best.toFixed(1) + '%' : '—';
    // A night with no plays says so in one line (2026-10-12), rather than
    // four stats reading "Under plays 0 · Best edge —".
    if (!plays.length) {
      const priced = live.filter((g) => g.odds != null).length;
      el.slateSummary.innerHTML = noPlaysLine([`<b>${priced}</b> batter${priced === 1 ? '' : 's'} priced`,
        `<b>${watching.length}</b> watching`, pulledN ? `${pulledN} pulled` : '']);
      el.slateSummary.hidden = !slateSummaryVisible();
      return;
    }
    el.slateSummary.innerHTML = `<div class="ss-in">`
      + `<span><span class="k">Under plays</span><b style="color:var(${plays.length ? '--accent' : '--text'})">${plays.length}</b></span>`
      + `<span><span class="k">Best edge</span><b style="color:${best > -Infinity ? 'var(--positive)' : 'var(--textDim)'}">${bestStr}</b></span>`
      + `<span><span class="k">Watching</span><b style="color:var(--model)">${watching.length}</b></span>`
      + `<span><span class="k">Batters</span><b>${live.length}</b>${pulledN ? `<i class="ss-pulled">${pulledN} pulled</i>` : ''}</span>`
      + `<span class="upd">odds refresh every 5 min</span>`
      + `</div>`;
    el.slateSummary.hidden = !slateSummaryVisible();
  }

  function renderSlateSummary() {
    if (!el.slateSummary) return;
    // The strip is the MLB board's. setSport hid it on the way out, but any
    // later redraw -- a batter poll, the theme toggle -- brought it back over
    // whichever board was open.
    if (state.sport !== 'mlb') { el.slateSummary.hidden = true; return; }
    // On the Under Plays board the plays come from the batter feed; the K/ML/RL
    // views keep the game-board basis.
    if (isBatter()) return renderBatterSlateSummary();
    const rows = boardIsLive() ? state.liveBoard : (LIVE_MODE ? null : RAW_GAMES);
    if (!rows || !rows.length) { el.slateSummary.hidden = true; return; }
    const t = (g) => String(g.tier);
    // A play needs a real tier and a live price; tiered rows with no line yet
    // are "watching", and a closed (persisted) line is no longer a live play.
    const plays = rows.filter((g) => (t(g) === '1' || t(g) === '2') && g.odds != null && !g.closed);
    const watching = rows.filter((g) => g.odds == null && t(g) !== 'pass');
    const best = plays.reduce((m, g) => (g.edge != null && g.edge > m ? g.edge : m), -Infinity);
    const bestStr = best > -Infinity ? '+' + best.toFixed(1) + '%' : '—';
    if (!plays.length) {
      el.slateSummary.innerHTML = noPlaysLine([`<b>${rows.length}</b> game${rows.length === 1 ? '' : 's'}`, `<b>${watching.length}</b> watching`]);
      el.slateSummary.hidden = !slateSummaryVisible();
      return;
    }
    // Gold like the batter board's count: a count of plays is not a result.
    el.slateSummary.innerHTML = `<div class="ss-in">`
      + `<span><span class="k">Plays</span><b style="color:var(--accent)">${plays.length}</b></span>`
      + `<span><span class="k">Best edge</span><b style="color:${best > -Infinity ? 'var(--positive)' : 'var(--textDim)'}">${bestStr}</b></span>`
      + `<span><span class="k">Watching</span><b style="color:var(--model)">${watching.length}</b></span>`
      + `<span><span class="k">Slate</span><b>${rows.length} game${rows.length === 1 ? '' : 's'}</b></span>`
      + `<span class="upd">odds refresh every 5 min</span>`
      + `</div>`;
    el.slateSummary.hidden = !slateSummaryVisible();
  }

  // The "Why Under" cue under each pick: the model's cushion (its real reason to
  // fade) plus the factual matchup — who he faces and the park. Everything after
  // the cushion is optional and simply omitted when absent, so a pick with no
  // posted pitcher/park shows just the cushion — never a broken half-cue. We show
  // the park/hand DIRECTION (↓/↑), never the adjustment's unproven magnitude,
  // until platoon+park finishes validating.
  const LABEL_METRIC = { HR: 'hr', TB: 'tb', 'H+R+RBI': 'hrr' };

  // MLB club colors for the team badge — [background, readable text]. Keyed by
  // the abbreviations the feed emits, plus StatsAPI variants (AZ, CHW, OAK, …).
  // Any team not listed falls back to the neutral gold badge, so it never breaks.
  // Dark-primary clubs use a bright secondary as the text so they stay legible.
  const TEAM_COLORS = {
    ARI: ['#A71930', '#E3D4AD'], AZ: ['#A71930', '#E3D4AD'],
    ATL: ['#CE1141', '#ffffff'], BAL: ['#DF4601', '#111111'],
    BOS: ['#BD3039', '#ffffff'], CHC: ['#0E3386', '#ffffff'],
    CWS: ['#27251F', '#ffffff'], CHW: ['#27251F', '#ffffff'],
    CIN: ['#C6011F', '#ffffff'], CLE: ['#E31937', '#ffffff'],
    COL: ['#333366', '#C4CED4'], DET: ['#0C2340', '#FA4616'],
    HOU: ['#002D62', '#EB6E1F'], KC: ['#004687', '#ffffff'], KCR: ['#004687', '#ffffff'],
    LAA: ['#BA0021', '#ffffff'], LAD: ['#005A9C', '#ffffff'],
    MIA: ['#00A3E0', '#111111'], MIL: ['#12284B', '#FFC52F'],
    MIN: ['#002B5C', '#ffffff'], NYM: ['#002D72', '#FF5910'],
    NYY: ['#0C2340', '#ffffff'], ATH: ['#003831', '#EFB21E'], OAK: ['#003831', '#EFB21E'],
    PHI: ['#E81828', '#ffffff'], PIT: ['#27251F', '#FDB827'],
    SD: ['#2F241D', '#FFC425'], SDP: ['#2F241D', '#FFC425'],
    SF: ['#FD5A1E', '#111111'], SFG: ['#FD5A1E', '#111111'],
    SEA: ['#0C2C56', '#C4CED4'], STL: ['#C41E3A', '#FEDB00'],
    TB: ['#092C5C', '#8FBCE6'], TBR: ['#092C5C', '#8FBCE6'],
    TEX: ['#003278', '#ffffff'], TOR: ['#134A8E', '#ffffff'],
    WSH: ['#AB0003', '#ffffff'], WSN: ['#AB0003', '#ffffff'],
  };

  // One badge, three boards. The batter row grew this inline, then the K-props
  // duel and the moneyline matchup both needed the same chip; a third copy of
  // the colour lookup is how one of them ends up drifting. An unknown code
  // renders unstyled rather than wrong — same posture as nflBadge.
  // ---- Faces and team marks (2026-10-14) -----------------------------------
  // A player leg shows the player; a team leg shows the club. MLB serves
  // headshots by MLB id (with its own silhouette for an unknown id) and team
  // marks by team id; ESPN serves NBA and soccer headshots by ESPN athlete id
  // and answers 404 when it has none, and every other club's mark (NBA, NFL,
  // soccer; see teamMarkUrl). Initials in the team's colours sit under
  // every image, so a missing photo reads as initials, never a broken icon.
  const MLB_TEAM_ID = {
    ARI: 109, AZ: 109, ATL: 144, BAL: 110, BOS: 111, CHC: 112, CWS: 145, CHW: 145, CIN: 113, CLE: 114,
    COL: 115, DET: 116, HOU: 117, KC: 118, KCR: 118, LAA: 108, LAD: 119, MIA: 146, MIL: 158, MIN: 142,
    NYM: 121, NYY: 147, ATH: 133, OAK: 133, PHI: 143, PIT: 134, SD: 135, SDP: 135, SF: 137, SFG: 137,
    SEA: 136, STL: 138, TB: 139, TBR: 139, TEX: 140, TOR: 141, WSH: 120, WSN: 120,
  };
  const NHL_PHOTO_SEASON = '20262027';
  function headshotUrl(sport, id, team) {
    const n = String(id == null ? '' : id).replace(/\D/g, '');
    if (!n) return null;
    if (sport === 'mlb') return `https://img.mlbstatic.com/mlb-photos/image/upload/d_people:generic:headshot:67:current.png/w_120,q_auto:best/v1/people/${n}/headshot/67/current`;
    if (sport === 'nba' || sport === 'soccer') return `https://a.espncdn.com/combiner/i?img=/i/headshots/${sport}/players/full/${n}.png&w=96&h=70`;
    // A UFC fighter by ESPN's id, filed under mma (2026-11-19).
    if (sport === 'ufc') return `https://a.espncdn.com/combiner/i?img=/i/headshots/mma/players/full/${n}.png&w=96&h=70`;
    // The Hot players list has the NFL player's ESPN id; everywhere else has the other one.
    if (sport === 'nfl-espn') return `https://a.espncdn.com/combiner/i?img=/i/headshots/nfl/players/full/${n}.png&w=96&h=70`;
    // The NHL's own photos (2026-10-22), filed by season and club: the NHL id
    // and the club the stats API gives the leg.
    const club = String(team || '').toUpperCase();
    if (sport === 'nhl' && /^[A-Z]{2,3}$/.test(club)) return `https://assets.nhle.com/mugs/nhl/${NHL_PHOTO_SEASON}/${club}/${n}.png`;
    return null;
  }
  // Other clubs' marks are ESPN's: the worker sends the path under
  // /i/teamlogos/ (spec.logo, e.g. "nba/500/gs.png", "countries/500/ger.png"),
  // and only that shape reaches the URL. 128px: a 64px face on a 3x phone.
  function teamMarkUrl(sport, abbr, logo) {
    const id = sport === 'mlb' ? MLB_TEAM_ID[String(abbr || '').toUpperCase()] : null;
    if (id) return `https://www.mlbstatic.com/team-logos/${id}.svg`;
    const p = String(logo || '');
    return /^(nba|nfl|nhl|soccer|countries|ncaa)\/500\/[a-z0-9]+\.png$/.test(p) ? `https://a.espncdn.com/combiner/i?img=/i/teamlogos/${p}&w=128&h=128` : null;
  }
  // A club's mark by its code (2026-12-06, the owner's "show team logos and pictures on all stats"):
  // ESPN files it under its own code lower-cased, and where a code is another's -- the NHL's own
  // (LAK, ESPN's LA), the site's NFL ones (WAS, LA) -- the short list below says which. Every file
  // here is one tests/clubmarks.mjs holds to the worker's tables, which tests/faces.mjs holds to
  // ESPN's recorded team lists. Null for a code it doesn't know: the code stays as text.
  const CLUB_FILES = {
    nba: 'atl bkn bos cha chi cle dal den det gs hou ind lac lal mem mia mil min no ny okc orl phi phx por sa sac tor utah wsh',
    nhl: 'ana bos buf cgy car chi col cbj dal det edm fla la min mtl nsh nj nyi nyr ott phi pit sj sea stl tb tor utah van vgk wsh wpg',
    nfl: 'ari atl bal buf car chi cin cle dal den det gb hou ind jax kc lv lac lar mia min ne no nyg nyj phi pit sf sea tb ten wsh',
  };
  const CLUB_FILE_ALIAS = {
    nba: { GSW: 'gs', NOP: 'no', NYK: 'ny', SAS: 'sa', UTA: 'utah', PHO: 'phx', BRK: 'bkn' },
    nhl: { LAK: 'la', NJD: 'nj', SJS: 'sj', TBL: 'tb', UTA: 'utah' },
    nfl: { WAS: 'wsh', LA: 'lar' },
  };
  function clubLogoPath(sport, code) {
    // A soccer club's crest by ESPN's id (team form, 2026-12-10), filed as its scoreboards file it.
    if (sport === 'soccer' && /^\d+$/.test(String(code || '').trim())) return `soccer/500/${String(code).trim()}.png`;
    const files = CLUB_FILES[sport], c = String(code || '').trim().toUpperCase();
    if (!files || !c) return null;
    const f = (CLUB_FILE_ALIAS[sport] || {})[c] || c.toLowerCase();
    return files.split(' ').includes(f) ? `${sport}/500/${f}.png` : null;
  }
  // A club's small mark by its code, over the code itself, which shows with no mark or a failed one.
  // label: the words under a mark keyed by an id (a soccer club's code, 2026-12-10).
  const clubMarkHtml = (sport, code, size, label) => avatarHtml({ sport, isTeam: true, team: label || code, logo: clubLogoPath(sport, code), name: label || code, size });
  // A face the worker sent with a row ({ sport, pid, team, logo }: history's legs, the edge bets):
  // the player's photo by pid, else the club's mark; name gives the initials under it.
  function faceHtml(f, name, size) {
    if (!f || !f.sport) return '';
    const team = !f.pid;
    // A mark's own code ("nba/500/orl.png": ORL) for its initials, where the row sends no club.
    const code = (/\/([a-z]{2,4})\.png$/.exec(String(f.logo || '')) || [])[1];
    return avatarHtml({ sport: f.sport, playerId: f.pid, team: f.team, logo: f.logo,
      name: team ? (f.team || (code ? code.toUpperCase() : name)) : name, isTeam: team, size });
  }
  // A player: "Aaron Judge" -> "AJ", "B. Williamson" -> "BW". A club: a code
  // stays a code ("LAD"); one word gives its first three letters ("Liverpool"
  // -> "LIV", "Nashville SC" -> "NAS"); several give initials ("Sporting Kansas
  // City" -> "SKC", "Los Angeles FC" -> "LA").
  function initialsOf(name, team) {
    const clean = (s) => String(s || '').replace(/\s+ML$/, '').replace(/[^\p{L}\s.'-]/gu, '');
    if (team) {
      // A short name with a digit in it stays whole (2026-11-28): LoL's "T1" read "T".
      const whole = String(name || '').replace(/\s+ML$/, '').trim();
      if (/^[A-Z][A-Z0-9]{1,3}$/.test(whole) && /\d/.test(whole)) return whole;
      const raw = clean(name).trim();
      if (/^[A-Z]{2,4}$/.test(raw)) return raw;
      const words = raw.split(/\s+/).filter((w) => w && !/^(FC|SC|CF|AFC|AC|SV|CD|FK)$/i.test(w));
      if (words.length <= 1) return (words[0] || raw || '?').slice(0, 3).toUpperCase();
      return words.map((w) => w[0]).join('').slice(0, 3).toUpperCase();
    }
    const words = clean(name).split(/[\s.]+/).filter(Boolean);
    return (words.length >= 2 ? words[0][0] + words[words.length - 1][0] : (words[0] || '?').slice(0, 2)).toUpperCase();
  }
  // opts: { sport, playerId, team, logo, name, isTeam, size }
  function avatarHtml(o) {
    const src = o.isTeam ? teamMarkUrl(o.sport, o.team, o.logo) : headshotUrl(o.sport, o.playerId, o.team);
    const c = o.sport === 'mlb' ? TEAM_COLORS[String(o.team || '').toUpperCase()] : null;
    const style = [c ? `--hs-bg:${c[0]};--hs-fg:${c[1]}` : '', o.size ? `--hs-size:${o.size}px` : ''].filter(Boolean).join(';');
    return `<span class="hs${o.isTeam ? ' hs-team' : ''}${src ? '' : ' hs-none'}"${style ? ` style="${style}"` : ''} aria-hidden="true">`
      + `<span class="hs-mono">${esc(initialsOf(o.name, o.isTeam ? o.team || o.name : null))}</span>`
      + (src ? `<img class="hs-img" src="${esc(src)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : '')
      + `</span>`;
  }
  // A photo that fails to load is removed, leaving the initials under it.
  // Capture phase: image errors do not bubble.
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.classList && t.classList.contains('hs-img')) {
      const box = t.parentElement;
      t.remove();
      if (box) box.classList.add('hs-none');
    }
  }, true);
  // And the initials stay until a photo has arrived (2026-10-15): hiding them
  // from the start left a slow photo as a plain team-coloured dot.
  document.addEventListener('load', (e) => {
    const t = e.target;
    if (t && t.tagName === 'IMG' && t.classList && t.classList.contains('hs-img') && t.parentElement) {
      t.parentElement.classList.add('hs-loaded');
    }
  }, true);

  const mlbBadge = (abbr) => {
    if (!abbr) return '';
    const t = TEAM_COLORS[abbr];
    return t
      ? `<span class="team-badge tc" style="background:${t[0]};color:${t[1]}">${esc(abbr)}</span>`
      : `<span class="team-badge">${esc(abbr)}</span>`;
  };

  // Fixed, not per-row. Every K-props row is the SAME market, and grouped by
  // game the reader is comparing one starter's bar against another's — a
  // per-row axis (which is right on the batter board, where each row is a
  // different market) would make 4 Ks and 8 Ks draw the same length. 12 covers
  // the realistic range of a starter's projection and posted line with headroom.
  const K_AXIS_MAX = 12;

  // Which tier of book produced the fair line this edge was measured against.
  // Shown on BOTH outcomes on purpose: "sharp" means an independent sharp
  // consensus priced it, "mkt" means no sharp book quoted this exact number and
  // it fell back to the book we bet at — the weaker, self-referential case. A
  // badge that only appeared on the good case would be marketing, not data.
  // What the moneyline Edge number is, stated under it. Two different claims
  // shared this column: price shopping against Pinnacle, and our model against
  // DK/FD when Pinnacle has no line. And a large Pinnacle gap has been the worst
  // bucket in the record (see ML_EDGE_CHECK in worker.js), so it says so rather
  // than reading as the strongest number on the board. Not in the phone collapse
  // list: on a phone this tag is the only place the warning appears.
  function mlEdgeTag(ml, hasEdge) {
    if (!hasEdge || !ml) return '';
    if (ml.edgeCheck) {
      return `<i class="ml-edge-tag check" title="A gap this large to Pinnacle has usually meant a stale line or news the price hasn't caught up with (scratched starter, bullpen game, lineup). In our graded record these went 22-38; underdogs 8-26. Check before betting.">check news</i>`;
    }
    if (ml.edgeKind === 'sharp') return `<i class="ml-edge-tag" title="DK/FD price vs Pinnacle's fair line">vs Pinnacle</i>`;
    if (ml.edgeKind === 'model') return `<i class="ml-edge-tag model" title="No Pinnacle line: this is our win model vs the DK/FD market, which has not beaten the market in backtesting">model</i>`;
    return '';
  }

  function fairSrcTag(g) {
    if (!isBatter() || !g.fairSrc) return '';
    const sharp = g.fairSrc === 'sharp';
    const title = sharp
      ? 'Fair line from the sharp books (Shin de-vigged median) — independent of DK/FD'
      : 'No sharp book quoted this line; fair fell back to the book being bet';
    return `<span class="fsrc${sharp ? ' sharp' : ''}" title="${esc(title)}">${sharp ? 'Sharp' : 'Mkt'}</span>`;
  }

  // "U 1.5 TB" -> "Under 1.5 TB". The board's own shorthand is fine in a column
  // header but not as the row's headline, where it is the first thing read.
  const MARKET_FULL = { TB: 'TB', HR: 'HR', 'H+R+RBI': 'H+R+RBI' };
  function spellPick(p) {
    if (!p) return '';
    return String(p).replace(/^U /, 'Under ').replace(/^O /, 'Over ');
  }

  function whyUnderCue(g) {
    const cushion = Math.round((g.line - g.projVal) * 100) / 100;
    // Three labelled numbers rather than a sentence: what we project, what the
    // book hung, and the gap. A reader comparing rows is comparing the gap, and
    // in prose it was the hardest of the three to find. "over line" when the
    // projection sits above it — the fade has no cushion at all there.
    const cushTxt = cushion > 0
      ? `proj <b>${g.projVal}</b> · line ${g.line} · <b class="u">${cushion} cushion</b>`
      : cushion < 0
        ? `proj <b>${g.projVal}</b> · line ${g.line} · <b class="o">${Math.abs(cushion)} over line</b>`
        : `proj <b>${g.projVal}</b> · line ${g.line} · right on the line`;
    // The note is prose (what the model thinks); the two factors below it are
    // chips (what moved it). Splitting them stops the row reading as one long
    // mono sentence and lets the eye find the arrows.
    const chips = [];
    const hand = g.facingHand === 'L' ? 'LHP' : g.facingHand === 'R' ? 'RHP' : null;
    // Name the arm, not just the hand. The opposing starter now moves the
    // projection more than platoon or park, so showing who he is (and an arrow
    // when his own factor moved this metric) makes the adjustment legible.
    if (hand || g.oppPitcher) {
      const metric = LABEL_METRIC[g.marketLabel];
      const pa = g.oppPitcherAdj && metric ? g.oppPitcherAdj[metric] : null;
      let arrow = '';
      if (pa != null && pa < 0.98) arrow = ` <span class="bw-dn">↓</span>`;
      else if (pa != null && pa > 1.02) arrow = ` <span class="bw-up">↑</span>`;
      const last = g.oppPitcher ? String(g.oppPitcher).split(' ').slice(-1)[0] : null;
      const who = [hand, last].filter(Boolean).join(' ');
      chips.push(`<span class="bw-chip">vs ${esc(who)}${arrow}</span>`);
    }
    if (g.park) {
      const metric = LABEL_METRIC[g.marketLabel];
      const a = g.adj && metric ? g.adj[metric] : null;
      let arrow = '';
      if (a != null && a < 0.98) arrow = ` <span class="bw-dn">↓</span>`;
      else if (a != null && a > 1.02) arrow = ` <span class="bw-up">↑</span>`;
      const short = String(g.park).replace(/ (Park|Stadium|Field|Ballpark)$/i, '');
      chips.push(`<span class="bw-chip">${esc(short)}${arrow}</span>`);
    }
    return `<span class="bw-cush">${cushTxt}</span>`;
  }

  // The same two adjustments, for the expanded panel. They moved out of the row
  // because they answer a different question: the row's numbers are for
  // comparing forty batters, these explain one. Reasoning belongs where you have
  // already chosen a name — and 21px per row was 840px of park factors on a scan.
  function adjustChips(g) {
    const chips = [];
    const hand = g.facingHand === 'L' ? 'LHP' : g.facingHand === 'R' ? 'RHP' : null;
    const metric = LABEL_METRIC[g.marketLabel];
    const arrowFor = (v) => v == null ? ''
      : v < 0.98 ? ' <span class="bw-dn">↓</span>'
      : v > 1.02 ? ' <span class="bw-up">↑</span>' : '';
    if (hand || g.oppPitcher) {
      const pa = g.oppPitcherAdj && metric ? g.oppPitcherAdj[metric] : null;
      const last = g.oppPitcher ? String(g.oppPitcher).split(' ').slice(-1)[0] : null;
      const who = [hand, last].filter(Boolean).join(' ');
      chips.push(`<span class="bw-chip">vs ${esc(who)}${arrowFor(pa)}</span>`);
    }
    if (g.park) {
      const a = g.adj && metric ? g.adj[metric] : null;
      const short = String(g.park).replace(/ (Park|Stadium|Field|Ballpark)$/i, '');
      chips.push(`<span class="bw-chip">${esc(short)}${arrowFor(a)}</span>`);
    }
    return chips.length
      ? `<div class="bwhy bwhy-panel"><span class="bwhy-k">Adjusted for</span>${chips.join('')}</div>`
      : '';
  }

  // One header per game, carrying the facts every row under it shares: the
  // matchup, first pitch (or the score once it starts), and both starters. Those
  // were repeating on all forty rows, which is forty copies of four facts and the
  // reason a phone row needed two lines for its subline.
  //
  // Working out which starter is which side: a row stores the arm ITS batter
  // faces, so that pitcher throws for the opponent. Read against "AWAY @ HOME",
  // a row whose team is the away side is facing the home starter, and vice
  // versa. Rows from one side only leave the other starter as a dash rather
  // than guessing.
  // Spelled out, not the column shorthand: the pick cell already says "TB", and
  // repeating the abbreviation under the name explains nothing to a reader who
  // didn't already know it.
  const MARKET_NAME = { tb: 'total bases', hrr: 'hits + runs + RBI', hr: 'home runs' };

  // Pulled rows fold away at every width. On a live slate they were 18 of 25
  // rows: 1,370px of greyed-out "not playing" on a phone, pushing the seven real
  // plays into a sliver at the top. The lineup-alerts bar above the board still
  // names them and why, and one button below the board brings them all back, so
  // nothing disappears silently. A search always shows them, because "Filter to
  // this player" from that bar is a search and must land on his row.
  function pulledFolds() {
    return isBatter() && !String(state.searchQuery || '').trim();
  }

  function gameGroupHeader(lead, games) {
    const rows = games.filter((g) => g.gamePk === lead.gamePk);
    const matchup = lead.gameMatchup || '';
    const [away, home] = matchup.split('@').map((s) => s.trim());
    let awayP = null, homeP = null;
    for (const r of rows) {
      if (!r.oppPitcher) continue;
      const hand = r.facingHand ? ` ${r.facingHand}` : '';
      // r.team faces r.oppPitcher, so that arm belongs to the other club.
      if (r.team === away) homeP = homeP || r.oppPitcher + hand;
      else if (r.team === home) awayP = awayP || r.oppPitcher + hand;
    }
    const arms = (awayP || homeP)
      ? `${awayP || '—'} vs ${homeP || '—'}`
      : '';
    // Once a game is underway the score is the useful fact, not the start time —
    // the same swap the row subline already makes.
    const when = lead.scorePart || lead.timeLabel || '';
    const n = rows.length;
    // A group whose rows are all folded away must fold with them, or the phone
    // shows a header standing over nothing.
    const allPass = rows.every((r) => String(activeTier(r)) === 'pass');
    const foldable = allPass && state.filter !== 'pass';
    const allPulled = pulledFolds() && rows.every((r) => r.pulled);
    return `<div class="game-group${foldable ? ' bp-pass' : ''}${allPulled ? ' bp-pulled' : ''}" role="presentation">
        <span class="gg-match">${esc(matchup)}</span>
        ${when ? `<span class="gg-when">${esc(when)}</span>` : ''}
        ${arms ? `<span class="gg-arms">${esc(arms)}</span>` : ''}
        <span class="gg-n">${n} batter${n === 1 ? '' : 's'}</span>
      </div>`;
  }

  function renderBoard() {
    const games = getFilteredSortedGames();
    // Same-game correlation: count how many board picks share each game so we can
    // warn when multiple unders ride the same matchup (they hit/miss together).
    // Batter board only — keyed by gamePk, which every batter row carries.
    // Only priced rows count: the warning is about bets riding the same game, so
    // on a projection-only board there is nothing to be correlated about, and the
    // tag would read as a same-game parlay hint over rows that aren't playable.
    const gameCounts = {};
    if (isBatter()) games.forEach((g) => {
      if (g.gamePk != null && g.tier !== 'model' && !g.pulled) gameCounts[g.gamePk] = (gameCounts[g.gamePk] || 0) + 1;
    });
    renderSlateSummary();
    mlbOffSync();
    el.noResults.hidden = games.length !== 0;
    if (!games.length) el.noResults.textContent = emptyBoardMessage();

    // "showing 12 of 40 batters" — tells you a filter is hiding rows, which a
    // bare list can't. Total is the unfiltered pool for the active view.
    // Fold gate, computed before the label so both agree. It is also read by the
    // row map and the toggle button further down.
    // Grouping is a property of the ORDER, not a display toggle: a header only
    // means anything when the rows it covers are adjacent. Sorted by first pitch
    // they are; sorted by edge the same game's batters are scattered down the
    // board and heading each one would emit a header per row. So it follows the
    // sort rather than fighting it.
    //
    // Batter only. K props, moneyline and the run line are already one row per
    // game, so a header would restate the row directly beneath it. (The design
    // groups K props too, but that assumes a row per STARTER; ours is per game.)
    // Declared here rather than beside the row map because the footer label
    // below reports it, and that runs first.
    const grouped = isBatter() && effectiveSortKey() === 'time';

    const PLAY_FLOOR = 5;
    const playCount = isBatter()
      ? games.filter((g) => isPlayTier(activeTier(g))).length : 0;
    const foldPasses = playCount >= PLAY_FLOOR;
    const passCount = isBatter() && state.filter !== 'pass' && foldPasses
      ? games.filter((g) => String(activeTier(g)) === 'pass').length : 0;
    const foldActive = passCount > 0 && !state.batterShowPass;

    const shownEl = document.getElementById('shownLabel');
    if (shownEl) {
      const total = getGames().length;
      const noun = isBatter() ? 'batter' : 'game';
      const plural = (n) => `${noun}${n === 1 ? '' : 's'}`;
      // Two labels ship and CSS picks one, the same pattern as the tier chips and
      // the count qualifier. The fold is a CSS decision keyed on width, so JS
      // cannot know whether rows are actually hidden — but it does know whether a
      // fold WOULD apply, which is enough to render both readings and let the
      // media query choose. Without this the footer read "showing 29 of 29" over
      // a board displaying 14.
      // Name the ordering, and say when rows are grouped. Both are visible in the
      // toolbar, but the footer is where someone looks to explain a board that
      // isn't in the order they expected — and grouping is otherwise only
      // inferable from the headers themselves.
      const sortKey = effectiveSortKey();
      const sortName = (sortKey === 'model' ? modelSortLabel() : SORT_LABELS[sortKey] || '').toLowerCase();
      const order = sortName ? ` · sorted by ${sortName}` : '';
      const groupNote = grouped ? ' · grouped by game' : '';
      // Counted in the same list the numerator comes from, per the rule that a
      // single "X of Y · Z" string must never mix populations. These rows ARE on
      // the board, so they are inside the numerator — the suffix says how many of
      // them can no longer be acted on.
      const pulledHere = games.filter((g) => g.pulled).length;
      const pulledNote = pulledHere ? ` · ${pulledHere} pulled` : '';
      // How much of tonight the board is actually showing. "11 of 11 batters" on
      // its own reads as the whole slate; "4 of 9 games" says it is not.
      const gamesShown = new Set(games.map((g) => g.gamePk).filter((x) => x != null)).size;
      const gamesTotal = slateGames().length;
      const gameNote = (isBatter() && gamesShown && gamesTotal)
        ? ` · ${gamesShown} of ${gamesTotal} games on the slate` : '';
      shownEl.className = foldActive ? 'sl-has-fold' : '';
      shownEl.innerHTML = total
        ? `<span class="sl-full">showing ${games.length} of ${total} ${plural(total)}${pulledNote}${gameNote}${order}${groupNote}</span>`
          + (foldActive
            ? `<span class="sl-folded">showing ${games.length - passCount} of ${total} ${plural(total)}`
              + ` · ${passCount} pass ${passCount === 1 ? 'row' : 'rows'} folded${pulledNote}${groupNote}</span>`
            : '')
        : '';
    }

    // Run Line renders as game cards, not table rows — hide the table head and
    // the panel border so the cards stand free, then bail before the row map.
    // The active view drives --bcols (see style.css): each board gets its own
    // column template, and the head row and data rows read it from the same
    // place so they can never fall out of step.
    const boardWrap = document.getElementById('boardWrap');
    if (boardWrap) boardWrap.className = 'board view-' + state.boardView;
    if (el.boardHead) el.boardHead.style.display = '';
    if (boardWrap) { boardWrap.style.border = ''; boardWrap.style.background = ''; }
    renderBoardHead();
    // The run line has no DK/FD price of its own to pin, so the note stays off
    // there even though it is now a table like the rest.
    if (el.pinNote) el.pinNote.hidden = isRL()
      || !getGames().some((g) => Array.isArray(g.oddsBooks) && g.oddsBooks.length);

    if (isRL()) {
      el.boardRows.innerHTML = renderRunlineRows(games);
      el.boardRows.className = '';
      if (el.passMore) el.passMore.hidden = true;
      if (el.pulledMore) el.pulledMore.hidden = true;
      return;
    }

    const foldPulled = pulledFolds();
    const pulledN = foldPulled ? games.filter((g) => g.pulled).length : 0;

    el.boardRows.innerHTML = games.map((g, i) => {
      // Emitted ahead of the row it belongs to, so it inherits the row's place
      // in the sorted list instead of needing a second pass.
      const groupHtml = grouped && (i === 0 || games[i - 1].gamePk !== g.gamePk)
        ? gameGroupHeader(g, games)
        : '';
      const ml = g.ml || {};
      const isTracked = !!state.slip[legIdFor(g)];
      const isSelected = state.compareIds.includes(g.id);
      const isExpanded = state.expandedId === g.id;

      const edgeVal = activeEdge(g);
      const hasEdge = edgeVal != null;
      // Green/red edge is a PLAY signal — reserve it for the batter board. On the
      // context views (ML/K/RL) the edge is information, not a recommendation, so
      // it renders neutral: a losing moneyline can't masquerade as green "value".
      const tierVal = activeTier(g);
      // Green only on a play (2026-10-13): a pass can sit above the sharp fair
      // line and still not clear the price, and "+4.1%" in green beside "Pass"
      // read as a play. A negative edge stays red: that is what it is.
      const edgeColor = (isML() && ml.edgeCheck) ? 'var(--warm)'
        : (!hasEdge || !isBatter()) ? 'var(--textDim)'
        : edgeVal > 0 ? (isPlayTier(tierVal) ? 'var(--positive)' : 'var(--textDim)') : 'var(--danger)';
      const edgeLabel = !hasEdge ? '—' : (edgeVal > 0 ? '+' : '') + edgeVal.toFixed(1) + '%';
      // How many board picks share this pick's game (batter view) — drives the
      // same-game correlation flag + a faint row tint that groups the cluster.
      const corrN = isBatter() && g.gamePk != null ? (gameCounts[g.gamePk] || 0) : 0;

      // Post-pivot: only batter unders are plays. Context views (K/ML) show an
      // "analysis" chip instead of a tier. The K board has its slip star back
      // (2026-10-03): strikeout legs are played on PrizePicks and in parlays
      // beside batter unders, and a slip that could not hold them could not
      // build those entries. Still no tier on it — the star takes a leg, it
      // does not rank one.
      const isPlayView = isBatter();
      // And the moneyline, the user's main market: DraftKings parlays put a
      // side beside the props. Only a row with a side to take gets one.
      const canStar = isPlayView || isK() || (isML() && !!(g.ml && g.ml.teamAbbr));
      // Built here rather than beside the row template because the batter cell
      // renders the star inline with the name — it tracks that pick, so it sits
      // with it instead of floating in a column of its own.
      const leadingHtml = state.compareMode
        // Compare exists to choose between two candidate bets, and a batter who
        // is not playing is not a candidate \u2014 the same reasoning that removed his
        // star. Selectable, he produced a column of dashes beside a real one.
        // Visibly excluded rather than silently inert: it takes no action and
        // says why, instead of looking clickable and doing nothing.
        ? (g.pulled
          ? `<span class="leading checkbox cb-out" aria-disabled="true" title="Not in tonight's lineup \u2014 nothing to compare"></span>`
          : `<span class="leading checkbox${isSelected ? ' selected' : ''}" data-action="leading-click" data-id="${g.id}" role="checkbox" tabindex="0" aria-checked="${isSelected}" aria-label="Select ${esc(g.matchup)} to compare" title="Select to compare">${isSelected ? '\u2713' : ''}</span>`)
        // A pulled row loses its star outright rather than rendering it inert \u2014
        // the board's rule is that a dead affordance disappears. A dim em-dash
        // holds the slot so the name column does not shift under it.
        : (canStar
          ? (g.pulled
            ? '<span class="leading leading-out" aria-hidden="true">\u2014</span>'
            : `<span class="leading${isTracked ? ' tracked' : ''}" data-action="leading-click" data-id="${g.id}" role="button" tabindex="0" aria-pressed="${isTracked}" aria-label="Track ${esc(g.matchup)}" title="Track this pick">${isTracked ? '\u2605' : '\u2606'}</span>`)
          : '');

      // The four view-specific cells (pick, odds, [edge — shared], detail).
      const money = (v) => v == null ? '—' : (v > 0 ? '+' + v : String(v));
      let pickCell, oddsCell, detailCell;
      if (isML()) {
        // Same grammar as the batter bar: the fill is where OUR number lands,
        // the tick is the market's. Note winProb is the fair (sharp de-vigged)
        // price, not the model — modelProb is ours — so reading winProb as the
        // fill would have drawn the market against itself and shown no gap ever.
        const mlModel = ml.teamAbbr && ml.homeAbbr
          ? (ml.teamAbbr === ml.homeAbbr ? ml.homeModelProb : ml.awayModelProb)
          : null;
        // With no book priced, fair falls back to the model and the two numbers
        // are the same figure. A tick sitting exactly on the fill would claim a
        // market read that does not exist, so it is omitted rather than faked.
        const mlFair = (ml.fairSource && ml.fairSource !== 'model' && ml.winProb != null) ? ml.winProb : null;
        pickCell = ctxPick(ml.pick || '—');
        if (typeof mlModel === 'number') {
          // Win probabilities are already percentages, so the axis is identity.
          pickCell += miniBar(mlModel, mlFair, (v) => v)
            + `<span class="bw-cush">model <b>${mlModel}%</b> to win`
            + (mlFair != null ? ` · tick: market <b>${mlFair}%</b> de-vigged` : ' · no market priced')
            + `</span>`;
        }
        oddsCell = ml.price != null
          ? `<span class="odds-cell mono">${esc(money(ml.price))}</span>`
          : `<span class="odds-blank">${esc(projReason(g))}</span>`;
        detailCell = `<span class="interval-cell" style="color:var(--model)">${ml.winProb != null ? ml.winProb + '%' : '—'}</span>`;
      } else if (isBatter()) {
        // The fade cell: pick + mini model-vs-line scale + cushion, all real fields.
        pickCell = esc(spellPick(g.pick));
        if (g.pulled) {
          // This cell is the row's headline, so a pulled row states what happened
          // rather than going blank: the projection is not missing, it was
          // withdrawn, and those read very differently to someone scanning.
          pickCell = `<span class="fade-pick">${esc(spellPick(g.wasPick) || '—')}</span>`
            + `<span class="bw-cush bw-out">out of the lineup · projection withdrawn</span>`;
        } else if (g.line != null && g.projVal != null) {
          const axisMax = g.line <= 1 ? 2 : Math.max(4, Math.ceil(g.line + 1.5));
          const axisPct = (v) => v / axisMax * 100;
          // Fill runs to where the model lands; the tick marks the posted line.
          // The gap between them IS the cushion — the thing being bet.
          // Spelled out. "U 1.5 TB" is shorthand that only a returning reader
          // decodes, and this is the row's headline.
          pickCell = `<span class="fade-pick">${esc(spellPick(g.pick))}</span>`
            + miniBar(g.projVal, g.line, axisPct)
            + whyUnderCue(g);
        }
        const priced = hasEdge || g.odds != null || (Array.isArray(g.oddsBooks) && g.oddsBooks.length);
        oddsCell = g.closed
          ? `<span class="odds-cell mono closed">${esc(money(g.odds))}<span class="closed-tag">closed</span></span>`
          : (priced ? oddsBooksCell(g, money) : `<span class="odds-blank">${esc(projReason(g))}</span>`);
        oddsCell += (() => { const q = ppForRow(g); return ppTag(q.pp, q.line); })();
        const pUnder = typeof g.modelOver === 'number' ? Math.round((100 - g.modelOver) * 10) / 10 : null;
        // The percentage carries a source label. It is the one number on the row
        // that is ours rather than the market's, and unlabelled beside a price and
        // an edge it reads as just another quoted figure.
        detailCell = `<span class="interval-cell" style="color:var(--model)">`
          + `${pUnder != null ? pUnder + '%' : esc(g.interval)}`
          + `${pUnder != null ? '<i class="cell-src">Model</i>' : ''}</span>`;
      } else {
        pickCell = esc(g.pick);
        // K props only. The run line shares this branch and has no arm to
        // project, so a bar here would be drawn from fields it never carries.
        if (isK()) {
          const ps = Array.isArray(g.projRows) ? g.projRows : [];
          // Same lead-arm rule as kProjOf: the row's headline names one pitcher,
          // and the bar has to be the number the headline just said.
          const lead = ps.find((p) => p && p.name && String(g.pick || '').startsWith(p.name))
            || ps.reduce((m, p) => (!m || (p.proj || 0) > (m.proj || 0) ? p : m), null);
          if (lead && typeof lead.proj === 'number') {
            const line = lead.market && lead.market.line != null ? lead.market.line : null;
            const gap = line != null ? Math.round((lead.proj - line) * 10) / 10 : null;
            pickCell = ctxPick(g.pick)
              + miniBar(lead.proj, line, (v) => v / K_AXIS_MAX * 100)
              + (gap != null
                // Deliberately uncoloured. On the batter board green/red on this
                // line means value for/against the bet; here the board posts no
                // bet, so tinting a direction would read as a call we are not
                // making. Which way the model leans is the whole message.
                ? `<span class="bw-cush">line ${line} · model <b>${Math.abs(gap)} ${gap >= 0 ? 'over' : 'under'}</b> the line</span>`
                : '');
          }
        }
        // Reason only when truly projection-only: no edge AND no price. An
        // evaluated Pass (has an edge) still shows its price, never "awaiting line".
        const priced = hasEdge || g.odds != null || (Array.isArray(g.oddsBooks) && g.oddsBooks.length);
        oddsCell = g.closed
          // Persisted closing line — show the final price, marked closed (not bettable).
          ? `<span class="odds-cell mono closed">${esc(money(g.odds))}<span class="closed-tag">closed</span></span>`
          : (priced ? oddsBooksCell(g, money) : `<span class="odds-blank">${esc(projReason(g))}</span>`);
        oddsCell += (() => { const q = ppForRow(g); return ppTag(q.pp, q.line); })();
        detailCell = `<span class="interval-cell">${esc(g.interval)}</span>`;
      }

      const rowClasses = ['board-row'];
      if (g.pulled) rowClasses.push('bp-out');
      if (g.pulled && foldPulled) rowClasses.push('bp-pulled');
      // Keyed on the row, so a batter's bar fills when he first reaches the
      // board and stays put through every later refresh.
      const rowAnim = barsIn('row:' + g.id);
      if (rowAnim) rowClasses.push(rowAnim.trim());
      if (isSelected) rowClasses.push('selected');
      else if (isExpanded) rowClasses.push('expanded');
      if (corrN >= 2) rowClasses.push('corr');
      // Gold says "this is a bet": a play row's pick carries it, a pass's does not.
      if (isBatter() && !g.pulled && isPlayTier(tierVal)) rowClasses.push('is-play');
      // Passes fold on a phone. Only on the batter board, only when the reader
      // has not explicitly filtered TO passes, and never on desktop. Plays are
      // never folded — the board recommends them, so they stay on screen; these
      // are the rows the model already declined to back.
      if (isPlayView && String(tierVal) === 'pass' && state.filter !== 'pass' && foldPasses) rowClasses.push('bp-pass');

      const rowA11y = state.compareMode
        ? `role="button" tabindex="0" aria-pressed="${isSelected}" aria-label="Compare ${esc(g.matchup)}"`
        : `role="button" tabindex="0" aria-expanded="${isExpanded}" aria-label="${esc(g.matchup)} — toggle breakdown"`;

      // Matchup cell. K-props lead with the pitcher duel (the arm is the play);
      // moneyline/batter views keep the team-led headline.
      const weatherHtml = g.weather ? `<span class="weather-label" style="color:var(--${g.weatherTone || 'textDim'})">${esc(g.weather)}</span>` : '';
      const starters = (!isML() && !isBatter() && Array.isArray(g.projRows)) ? g.projRows.filter((p) => p && p.name) : [];
      let matchupCell;
      if (starters.length >= 2) {
        const lastName = (n) => String(n).replace(/^[A-Z]\.\s+/, '');
        const handTag = (h) => h === 'L' ? 'LHP' : h === 'R' ? 'RHP' : '';
        const duel = starters.slice(0, 2).map((p) => {
          const isPick = g.pick && g.pick.indexOf(p.name) === 0;
          const ht = handTag(p.hand);
          // The spacing between these is done with margins, which the text layer
          // cannot see: a screen reader read the cell as "HughesRHPvsIrvinRHP",
          // and so did copy-paste. A real space costs nothing visually and is the
          // only thing that separates the words for anything that is not looking.
          // The club badge, same chip the batter board uses. Two surnames and two
          // hand tags do not say who is the home arm; on a slate grouped by game
          // the side is the thing you are actually reading for.
          return `<span class="mp-name${isPick ? ' pick' : ''}">${esc(lastName(p.name))}${ht ? ` <span class="mp-hand">${ht}</span>` : ''}${p.team ? ' ' + mlbBadge(p.team) : ''}${espnTag(p)}</span>`;
        }).join(' <span class="mp-vs">vs</span> ');
        const sub = [g.matchup, g.timeLabel, g.scorePart].filter(Boolean).join(' · ');
        matchupCell = `<div class="matchup-cell">
            <div class="mc-head">${leadingHtml}<span class="mp-duel">${duel}</span></div>
            <span class="matchup-sub">${esc(sub)}</span>
            ${weatherHtml}
          </div>`;
      } else {
        // On the batter board g.matchup is the player's name; g.team is the club
        // he plays for. Badge it so you can tell at a glance which side he's on
        // without knowing the player. (Other views reuse this branch without a
        // per-player team, so the badge only shows when g.team is present.)
        const teamBadge = (isBatter() && g.team) ? ' ' + mlbBadge(g.team) : '';
        // Folded into the subline rather than given a line of its own. It fires
        // on roughly seven rows in ten — most games have more than one qualifying
        // batter — so as a block it was 23px of warning on nearly every row,
        // which is wallpaper rather than a warning. Inline it still says the
        // thing, and the row keeps the design's height.
        const corrTag = corrN >= 2
          ? `<span class="corr-inline" title="Correlated: these unders share one game and tend to hit or miss together"> · ${corrN} in this game</span>`
          : '';
        // The market, then when the game is. The time used to be left to the
        // group header ("COL @ WSH · 7:04 AM PT") on the theory that repeating it
        // per row spent the line on something already on screen — but the header
        // only exists when the board is grouped by first pitch. Sorted by edge
        // there is no header, and on Moneyline there never was one, so the board
        // said "sorted by first pitch" while showing no time at all. Each row now
        // carries its own: first pitch before the game, Live / Final after.
        const when = !gameStarted(g) ? (g.timeLabel || '') : g.status === 'Final' ? 'Final' : 'Live';
        const sub = [MARKET_NAME[g.metric] || MARKET_NAME[g.wasMetric] || g.marketLabel || '', (isBatter() || isML()) ? when : '']
          .filter(Boolean).join(' · ');
        // Moneyline leads with the two clubs, badged, the way the NFL board
        // already does — the row IS the matchup, so the teams are the headline
        // rather than a string to parse. Falls back to the plain matchup when
        // the ml object has no abbreviations to badge.
        const mlHead = (isML() && ml && ml.awayAbbr && ml.homeAbbr)
          ? `${mlbBadge(ml.awayAbbr)}<span class="at-sep">@</span>${mlbBadge(ml.homeAbbr)}`
          : `<b>${esc(g.matchup)}</b>`;
        matchupCell = `<div class="matchup-cell">
            <span class="mc-head">${leadingHtml}${mlHead}${teamBadge}${(isBatter() || isML()) && when ? `<span class="row-when">${esc(when.replace(/ PT$/, ''))}</span>` : ''}</span>
            ${sub || corrTag ? `<span class="matchup-sub">${esc(sub)}${corrTag}</span>` : ''}
            ${weatherHtml}
          </div>`;
      }

      const rowHtml = `
        <div class="${rowClasses.join(' ')}" data-action="row-click" data-id="${g.id}" ${rowA11y}>
          ${matchupCell}
          <span>${pickCell}</span>
          ${oddsCell}
          <span class="edge-cell" style="color:${edgeColor}">${esc(edgeLabel)}${
            // Edge is the cell a missing price actually breaks: it is model
            // probability minus the de-vigged fair, and there is no fair without
            // a quote. Saying so here, once per row and in two words, is what
            // stops the dash reading as a value we failed to compute.
            !hasEdge && isBatter() && g.tier === 'model'
              ? '<i class="cell-src">Needs price</i>' : isML() ? mlEdgeTag(ml, hasEdge) : fairSrcTag(g)}</span>
          ${detailCell}
          <span class="tier-cell">${isPlayView ? tierChip(tierVal) : '<span class="ctx-chip">analysis</span>'}</span>
          <span class="chevron">${isExpanded ? '▲' : '▼'}</span>
        </div>
      `;

      let detailHtml = '';
      if (isExpanded && isBatter()) {
        // Markets with no posted line can't be bet, so they don't earn a row each.
        // Price the ones that are live, then roll the rest into a single summary
        // line — on a phone those unpriced rows were half the table's height.
        const allMarkets = g.batterMarkets || [];
        const priced = allMarkets.filter((m) => !m.none);
        const unpriced = allMarkets.filter((m) => m.none);
        const bm = priced.map((m) => {
          const booksStr = Array.isArray(m.books) && m.books.length
            ? m.books.map((b) => `${b.book} ${b.off && b.line != null ? b.line + ' ' : ''}${b.price > 0 ? '+' + b.price : b.price}${b.best ? ' ✓' : ''}`).join(' · ')
            : '';
          const ppStr = m.pp
            ? `PP ${m.pp.point}${m.pp.modelUnder != null ? ` · model ${m.pp.modelUnder}% under` : ''}`
              + (m.pp.point !== m.line ? ' — different number than the priced line' : '')
            : '';
          return `<div class="bm-row">
            <span class="bm-label">${esc(m.label)}</span>
            <span class="bm-proj">proj ${esc(String(m.proj))} · model ${m.modelOver}% over</span>
            <span class="bm-pick" style="color:${m.edge >= 1.5 ? 'var(--positive)' : 'var(--textDim)'}">${m.side} ${m.line} · +${m.edge}%</span>
            <span class="bm-books">${esc(booksStr)}${ppStr ? ` · ${esc(ppStr)}` : ''}</span>
          </div>`;
        }).join('');
        // "No line posted: HR proj 0 · TB proj 0.33" measured 40 characters, which
        // wraps to two lines inside the 264px this row gets on a phone and made a
        // one-line summary 60px tall. Saying "proj" once in the lead instead of
        // per market drops it to ~30 and back onto a single line, without losing
        // what the numbers are.
        const noLine = unpriced.length
          ? `<div class="bm-row noline"><span class="bm-none">No line (proj): ${
              unpriced.map((m) => `<b>${esc(m.label)}</b> ${esc(String(m.proj))}`).join(' · ')
            }</span></div>`
          : '';
        const statsHtml = (g.stats || []).map((s) => `
          <div class="stat-row">
            <span class="stat-label">${esc(s.label)}</span>
            <div class="track"><div class="fill" style="width:${s.value}%;background:${TONE_COLOR[s.tone]}"></div></div>
            <span class="badge" style="color:${TONE_COLOR[s.tone]}">${s.value}</span>
          </div>`).join('');
        detailHtml = `<div class="expanded-detail${barsIn('panel:' + g.id)}">
          ${rowPriceRead(g)}
          <div class="expanded-title">Batter props — model vs. market</div>
          <div class="bm-table">${bm}${noLine}</div>
          <details class="pctl"${window.innerWidth > 640 ? ' open' : ''}><summary>Season percentiles (vs. priced pool)</summary>${statsHtml}</details>
          <details class="method"${window.innerWidth > 640 ? ' open' : ''}><summary>How this projection is built</summary>
          ${adjustChips(g)}
          <p class="expanded-note">Projection: season rate × expected PAs, adjusted for the <b>opposing starter</b>, the <b>hand</b> he throws and the <b>ballpark</b>, then spread with a <b>negative binomial</b> — real batter outcomes are more dispersed than a Poisson allows. Edge = model P(under) vs. the <b>fair line</b> — the Shin de-vigged median across the sharp books (Pinnacle, novig, ProphetX), never the book you bet at. The model is regressed toward that fair line while it builds a track record, so edges stay conservative until results justify more.</p>
          </details>
        </div>`;
      } else if (isExpanded && isML()) {
        if (g.ml) {
          const priceStr = g.ml.price == null ? '—' : money(g.ml.price);
          const edgeStr = g.ml.edge == null ? '—' : `+${g.ml.edge}% edge`;

          // Head-to-head starting-pitcher duel, built from the two real starters
          // on this game (projRows). Pick's side is ordered first so it's on top
          // when the two columns stack on a phone. Bars are a 0–100 "goodness"
          // score (same thresholds as the batter percentile bars); the badge
          // shows the real stat. ERA is inverted — lower is better.
          const toneOf = (v) => v >= 66 ? 'cool' : v >= 33 ? 'warm' : 'hot';
          const wpFor = (t) => t === g.ml.homeAbbr ? g.ml.homeWinProb : t === g.ml.awayAbbr ? g.ml.awayWinProb : null;
          const modelFor = (t) => t === g.ml.homeAbbr ? g.ml.homeModelProb : t === g.ml.awayAbbr ? g.ml.awayModelProb : null;
          const starters = (Array.isArray(g.projRows) ? g.projRows : []).filter((p) => p && p.name);
          const ordered = starters.slice().sort((a, b) =>
            (b.team === g.ml.teamAbbr ? 1 : 0) - (a.team === g.ml.teamAbbr ? 1 : 0));

          let duelHtml = '';
          if (ordered.length) {
            const bar = (score, tone) => `<div class="track"><div class="fill" style="width:${clampPct(score)}%;background:${TONE_COLOR[tone]}"></div></div>`;
            const statRow = (label, score, tone, badge) =>
              `<div class="stat-row"><span class="stat-label">${label}</span>${bar(score, tone)}<span class="badge" style="color:${TONE_COLOR[tone]}">${badge}</span></div>`;
            duelHtml = `<div class="ml-duel">` + ordered.map((p) => {
              const isPick = p.team === g.ml.teamAbbr;
              const wp = wpFor(p.team);
              const mp = modelFor(p.team);
              // Show our log5 model next to the sharp fair line, with the gap.
              // Positive delta = model is more bullish on this team than Pinnacle.
              const showModel = mp != null && g.ml.fairSource !== 'model';
              const delta = (showModel && wp != null) ? mp - wp : null;
              const deltaCls = delta == null ? '' : Math.abs(delta) >= 5 ? ' big' : '';
              const modelLine = showModel
                ? `<span class="ml-pmodel">model ${mp}%${delta != null ? `<span class="ml-delta${deltaCls}">${delta > 0 ? '+' : ''}${delta}</span>` : ''}</span>`
                : '';
              const eraNum = p.era != null ? parseFloat(p.era) : null;
              const projScore = p.proj != null ? p.proj / 10 * 100 : 0;
              const k9Score = p.k9 != null ? p.k9 / 14 * 100 : 0;
              const eraScore = eraNum != null ? (6 - eraNum) / 6 * 100 : 0;
              return `<div class="ml-pcol${isPick ? ' pick-side' : ''}">
                <div class="ml-phead">
                  <span class="ml-pname">${esc(p.name)}${isPick ? '<span class="ml-picktag">◄ pick</span>' : ''}</span>
                  <span class="ml-pwp-wrap">
                    <span class="ml-pwp ${isPick ? 'on' : 'off'}">${esc(p.team)} · ${wp != null ? wp + '%' : '—'}</span>
                    ${modelLine}
                  </span>
                </div>
                ${statRow('Proj Ks', projScore, toneOf(projScore), p.proj != null ? p.proj : '—')}
                ${statRow('K/9', k9Score, toneOf(k9Score), p.k9 != null ? p.k9 : '—')}
                ${statRow('ERA', eraScore, toneOf(eraScore), p.era != null ? p.era : '—')}
              </div>`;
            }).join('') + `</div>`;
          } else {
            duelHtml = `<div style="display:flex;gap:24px;margin-top:6px;font-family:'IBM Plex Mono';font-size:14px">
              <span>${esc(g.ml.awayAbbr || '')} <b style="color:var(--accent)">${g.ml.awayWinProb != null ? g.ml.awayWinProb + '%' : '—'}</b></span>
              <span>${esc(g.ml.homeAbbr || '')} <b style="color:var(--accent)">${g.ml.homeWinProb != null ? g.ml.homeWinProb + '%' : '—'}</b></span>
            </div>`;
          }

          const fairNote = g.ml.fairSource === 'pinnacle'
            ? `Win% is Pinnacle's sharp de-vigged line (the fair number). Edge = how much the DK/FD price you'd bet beats that fair line.`
              + (g.ml.edgeCheck ? ` <b>Check the news:</b> a gap of 2.5+ points to Pinnacle has usually meant a stale line or late news rather than value — 22-38 in our graded record, underdogs 8-26.` : ` Small gaps (under 2.5) have been the reliable range.`)
            : g.ml.fairSource === 'dkfd'
              ? `No Pinnacle line yet — win% is the DK/FD vig-free line and edge is our model vs. that. Treat it as a model read, not a price edge: the model has not beaten the market in backtesting.`
              : `No market line yet — win% is our log5 model (team rating + home field + starter ERA).`;
          detailHtml = `<div class="expanded-detail${barsIn('panel:' + g.id)}">
            <div class="expanded-title">Starting pitchers — model matchup</div>
            ${duelHtml}
            <div class="ml-pickline">pick ${esc(g.ml.pick || '—')} <span style="color:var(--text)">(${esc(priceStr)})</span> · ${esc(edgeStr)}</div>
            <div style="color:var(--textDim);font-size:12px;margin-top:12px">${fairNote} Bars score each starter's projected Ks, season K/9, and ERA (lower is better).</div></div>`;
        } else {
          detailHtml = `<div class="expanded-detail${barsIn('panel:' + g.id)}"><div class="expanded-title">Moneyline pending</div><div style="color:var(--textDim);font-size:13px">No moneyline posted for this game yet.</div></div>`;
        }
      } else if (isExpanded) {
        if (g.stats && g.stats.length) {
          const statsHtml = g.stats.map((s) => `
            <div class="stat-row">
              <span class="stat-label">${esc(s.label)}</span>
              <div class="track"><div class="fill" style="width:${s.value}%;background:${TONE_COLOR[s.tone]}"></div></div>
              <span class="badge" style="color:${TONE_COLOR[s.tone]}">${s.value}</span>
            </div>
          `).join('');
          detailHtml = `<div class="expanded-detail${barsIn('panel:' + g.id)}"><div class="expanded-title">Percentile breakdown</div>${statsHtml}</div>`;
        } else if (g.projRows && g.projRows.length) {
          const rowsHtml = g.projRows.map((p) => {
            const m = p.market;
            const booksStr = m && Array.isArray(m.books) && m.books.length
              ? m.books.map((b) => `${b.book} ${b.off && b.line != null ? b.line + ' ' : ''}${b.price > 0 ? '+' + b.price : b.price}${b.best ? ' ✓' : ''}`).join(' · ')
              : '';
            // Consensus fair: median de-vigged P(over) across the pooled books.
            // Only shown when >1 book actually agreed on the line (else it's just
            // one book and there's nothing to "consensus"). MGM is reference-only.
            const fairPct = m ? Math.round(m.fairOver * 1000) / 10 : null;
            const consensusStr = m && Array.isArray(m.fairBooks) && m.fairBooks.length >= 2
              ? `fair ${fairPct}% · ${m.fairBooks.map((b) => `${b.book} ${(b.over * 100).toFixed(1)}`).join(' · ')}`
              : '';
            const marketHtml = m
              ? `<span style="font-family:'IBM Plex Mono';font-size:12.5px;color:var(--text)">line ${m.line} · model ${m.modelOver}% over</span>
                 <span style="font-family:'IBM Plex Mono';font-size:12.5px;color:${m.edge >= 1.5 ? 'var(--positive)' : 'var(--textDim)'}">${m.side} ${m.line} · +${m.edge}% edge</span>
                 ${consensusStr ? `<span style="font-family:'IBM Plex Mono';font-size:12px;color:var(--textDim)" title="median de-vigged P(over) across the books that posted this line">${esc(consensusStr)}</span>` : ''}
                 ${booksStr ? `<span style="font-family:'IBM Plex Mono';font-size:12.5px;color:var(--textDim)">${esc(booksStr)}</span>` : ''}`
              : `<span style="font-family:'IBM Plex Mono';font-size:12px;color:var(--textDim)">no prop line</span>`;
            // Either arm can go in the slip from here — the row star only ever
            // took the one it headlines, so a game's second starter had no way in.
            const kId = (m || p.pp) && !g.closed ? kLegIdFor(g, p) : null;
            const kOn = !!(kId && state.slip[kId]);
            const addHtml = kId
              ? `<button type="button" class="k-add${kOn ? ' on' : ''}" data-action="k-add" data-id="${esc(String(g.id))}" data-p="${esc(String(p.id != null ? p.id : p.name))}" aria-pressed="${kOn}">${kOn ? '★ In slip' : '☆ Add to slip'}</button>`
              : '';
            return `
            <div style="display:flex;align-items:baseline;gap:10px;margin-top:10px;flex-wrap:wrap">
              <span style="font-family:'Archivo',sans-serif;font-weight:700;font-size:16px;text-transform:uppercase;min-width:120px">${esc(p.name)}${espnTag(p)}</span>${addHtml}
              <span style="font-family:'IBM Plex Mono';font-size:14px;color:var(--accent);font-weight:600">${p.proj} K</span>
              <span style="font-family:'IBM Plex Mono';font-size:12.5px;color:var(--textDim)">80% ${p.lo} – ${p.hi}</span>
              <span style="font-family:'IBM Plex Mono';font-size:12px;color:var(--textDim)">opp K ${p.oppKpct}%</span>
              ${parkWxHtml(p)}
              ${marketHtml}
            </div>`;
          }).join('');
          detailHtml = `<div class="expanded-detail${barsIn('panel:' + g.id)}"><div class="expanded-title">Projected strikeouts — model vs. market</div>${rowsHtml}<div style="color:var(--textDim);font-size:12px;margin-top:12px">Projection: K/9 × expected innings × opponent K-rate × park × weather. Edge = model P(over) vs. the <b>fair line</b> — the median de-vigged P(over) across DK, FD &amp; MGM. MGM is a sharpness reference only; you still bet the best of DK/FD.</div></div>`;
        } else {
          detailHtml = `<div class="expanded-detail${barsIn('panel:' + g.id)}"><div class="expanded-title">Model projection pending</div><div style="color:var(--textDim);font-size:13px">Live game from tonight's slate — probable pitcher not posted yet.</div></div>`;
        }
      }

      return groupHtml + rowHtml + detailHtml;
    }).join('');

    // Pass-fold plumbing, set after the rows exist. The container class drives
    // the CSS; the button names how many rows are folded so the count is never a
    // mystery. Desktop ignores both -- see the 640px rule.
    el.boardRows.className = [state.batterShowPass ? 'show-pass' : '',
      state.showPulled ? 'show-pulled' : ''].filter(Boolean).join(' ');
    if (el.pulledMore) {
      el.pulledMore.hidden = pulledN === 0;
      el.pulledMore.textContent = state.showPulled
        ? `Hide ${pulledN} pulled row${pulledN === 1 ? '' : 's'}`
        : `Show ${pulledN} pulled row${pulledN === 1 ? '' : 's'}`;
    }
    if (el.passMore) {
      const passN = passCount;
      el.passMore.hidden = passN === 0;
      el.passMore.textContent = state.batterShowPass
        ? 'Hide ' + passN + ' Pass row' + (passN === 1 ? '' : 's')
        : 'Show ' + passN + ' Pass row' + (passN === 1 ? '' : 's') + ' the model declined';
    }
  }

  // Run Line view — game cards. The value side (DK/FD price beats Pinnacle's
  // de-vigged run line) is the Pick, and it only lights up when the win% model
  // agrees the game breaks that way; otherwise the card sits under the Pass tab.
  // Styles are injected once so style.css stays untouched.




  // ---- Compare -----------------------------------------------------------
  // A stat label appears ONCE with both values beside it, rather than two cards
  // each repeating the labels. The question the panel answers is "which of these
  // two", and that is a reading across a row — two independent cards make the
  // reader hold one number in their head while they find its counterpart.
  //
  // Each row is [label, render] where render returns { text, tone }. tone drives
  // colour and follows the board's own convention: only the batter board gets
  // strength colour, because it is the only one that posts. `plain` means grey
  // whatever the sign.
  const cmpDash = { text: '—', tone: 'none' };
  const cmpPct = (v, tone) => v == null ? cmpDash : { text: (v > 0 ? '+' : '') + v.toFixed(1) + '%', tone };
  const cmpMoney = (v) => v == null ? cmpDash : { text: v > 0 ? '+' + v : String(v), tone: 'plain' };

  function compareRows() {
    if (isML()) {
      // Nothing here is a play, so nothing is coloured for strength — a losing
      // moneyline must not be able to render as green "value".
      return [
        ['Lean', (g) => ({ text: (g.ml && g.ml.pick) || '—', tone: 'plain' })],
        ['Win prob', (g) => (g.ml && g.ml.winProb != null) ? { text: g.ml.winProb + '%', tone: 'model' } : cmpDash],
        ['Moneyline', (g) => cmpMoney(g.ml && g.ml.price)],
        ['Line value', (g) => cmpPct(g.ml && g.ml.edge, 'plain')],
        ['Starters', (g) => ({ text: g.subline ? String(g.subline).split('·')[0].trim() : '—', tone: 'plain' })],
        ['First pitch', (g) => ({ text: g.timeLabel || timeFromSubline(g), tone: 'plain' })],
      ];
    }
    if (isBatter()) {
      return [
        ['Pick', (g) => ({ text: g.pick || '—', tone: 'plain' })],
        ['Edge', (g) => cmpPct(activeEdge(g), 'strength')],
        ['Model P(under)', (g) => typeof g.modelOver === 'number'
          ? { text: (Math.round((100 - g.modelOver) * 10) / 10) + '%', tone: 'model' } : cmpDash],
        ['Price', (g) => cmpMoney(g.odds)],
        ['Projection', (g) => g.projVal != null
          ? { text: g.projVal + (g.marketLabel ? ' ' + g.marketLabel : ''), tone: 'model' } : cmpDash],
        // The gap between the line and the projection, which is the thing the
        // fade actually rests on. Positive = the line sits above our number.
        ['Cushion', (g) => (g.line != null && g.projVal != null)
          ? { text: (Math.round((g.line - g.projVal) * 100) / 100).toFixed(2), tone: 'strength',
              signed: g.line - g.projVal } : cmpDash],
        ['Call', (g) => ({ text: null, html: tierChip(activeTier(g)), tone: 'plain' })],
        ['Game', (g) => ({ text: g.gameMatchup || '—', tone: 'plain' })],
      ];
    }
    // K props — informational, so the model number is blue and no cell is green.
    return [
      ['Projection', (g) => ({ text: g.pick || '—', tone: 'model' })],
      ['80% range', (g) => ({ text: g.interval || '—', tone: 'plain' })],
      ['Price', (g) => cmpMoney(g.odds)],
      ['Edge', (g) => cmpPct(activeEdge(g), 'plain')],
      ['Matchup', (g) => ({ text: g.matchup || '—', tone: 'plain' })],
      ['First pitch', (g) => ({ text: g.timeLabel || timeFromSubline(g), tone: 'plain' })],
    ];
  }

  // The board rows carry their time inside the subline for the context views.
  const timeFromSubline = (g) => {
    const parts = String(g.subline || '').split('·').map((s) => s.trim());
    return parts.length > 1 ? parts[parts.length - 1] : '—';
  };

  function cmpCell(cell) {
    if (!cell) return '<span class="cmp-v">—</span>';
    if (cell.html) return `<span class="cmp-v">${cell.html}</span>`;
    const t = cell.text;
    if (t == null || t === '—') return '<span class="cmp-v cmp-none">—</span>';
    let cls = 'cmp-v';
    if (cell.tone === 'model') cls += ' cmp-model';
    else if (cell.tone === 'strength') {
      // Zero is grey, never red. A zero edge is not a negative edge.
      const n = cell.signed != null ? cell.signed : parseFloat(String(t));
      cls += Number.isFinite(n) && n !== 0 ? (n > 0 ? ' cmp-good' : ' cmp-bad') : ' cmp-none';
    }
    return `<span class="${cls}">${esc(t)}</span>`;
  }

  function renderComparePanel() {
    const showPanel = state.compareMode && state.compareIds.length === 2;
    if (!showPanel) { el.comparePanel.innerHTML = ''; return; }
    // Preserve the order the reader picked them in, rather than board order —
    // the left column should be the one they chose first.
    const byId = {};
    getGames().forEach((g) => { byId[g.id] = g; });
    const picked = state.compareIds.map((id) => byId[id]).filter(Boolean);
    if (picked.length !== 2) { el.comparePanel.innerHTML = ''; return; }

    const rows = compareRows();
    const nameOf = (g) => isBatter() ? g.matchup : g.matchup;
    const subOf = (g) => isBatter() ? (g.gameMatchup || g.subline) : g.subline;

    el.comparePanel.innerHTML = `
      <div class="cmp">
        <div class="cmp-head">
          <span class="cmp-title">Compare</span>
          <span class="cmp-sub">${esc(VIEW_NOUN[state.boardView] || 'rows')}</span>
          <button class="cmp-clear" data-action="clear-compare">Clear</button>
        </div>
        <div class="cmp-names">
          <span class="cmp-k"></span>
          ${picked.map((g) => `<span class="cmp-name"><b>${esc(nameOf(g))}</b><i>${esc(subOf(g))}</i></span>`).join('')}
        </div>
        ${rows.map(([label, fn]) => [label, picked.map(fn)])
          // A row where BOTH sides are absent compares nothing. During a feed
          // outage that is five of eight rows — the panel becomes a column of
          // dashes and the two numbers that do differ get lost in it. Dropped
          // rather than dimmed: the board's banner already says why there is no
          // price, so repeating it once per row adds height and no information.
          .filter(([, cells]) => cells.some((c) => c && (c.html || (c.text != null && c.text !== '—'))))
          .map(([label, cells]) => `
          <div class="cmp-row">
            <span class="cmp-k">${esc(label)}</span>
            ${cells.map(cmpCell).join('')}
          </div>`).join('')}
        <div class="cmp-foot">${esc(COMPARE_FOOT[state.boardView] || COMPARE_FOOT.batter)}</div>
      </div>
    `;
  }

  const VIEW_NOUN = { batter: 'two batters', kprops: 'two starters', moneyline: 'two games' };
  // Scoped per board so the note never promises something that board does not do.
  const COMPARE_FOOT = {
    batter: 'Both rows are priced the same way, so the numbers are directly comparable. '
      + 'Cushion is the line minus our projection — a bigger cushion is more room for the batter to beat us and still miss.',
    kprops: 'Context only. Neither of these is posted or graded, whatever the edge column says.',
    moneyline: 'Model win probability against the de-vigged market, game by game.',
  };

  function renderCalibration() {
    const tr = state.trackRecord;
    // Sample dots only in the offline demo; live shows real buckets or nothing.
    const buckets = (tr && tr.calibration && tr.calibration.length) ? tr.calibration : (LIVE_MODE ? [] : CALIBRATION_BUCKETS);

    // Plain-language verdict from the overall predicted-vs-actual gap.
    const sum = tr && tr.calibrationSummary;
    if (el.calibrationVerdict) {
      if (sum) {
        const gap = Math.round((sum.actual - sum.predicted) * 10) / 10;
        const read = Math.abs(gap) <= 3
          ? 'the model is <b>well-calibrated</b>, tracking reality closely.'
          : gap > 0
            ? `picks hit <b>${Math.abs(gap)} pts more often</b> than predicted, so the model is running conservative.`
            : `the model is <b>${Math.abs(gap)} pts optimistic</b>, so edges are overstated by about that much.`;
        el.calibrationVerdict.innerHTML = `Across <b>${sum.n}</b> graded strikeout picks, the model predicted <b>${sum.predicted}%</b> to go over on average and <b>${sum.actual}%</b> actually did — ${read}`;
        el.calibrationVerdict.hidden = false;
      } else {
        el.calibrationVerdict.hidden = true;
      }
    }

    // Per-tier: predicted win prob vs actual win rate, sharpest claim first (T1).
    if (el.calibrationTiers) {
      const byTier = (tr && tr.calibrationByTier) || [];
      el.calibrationTiers.innerHTML = byTier.map((t) => {
        const d = Math.round((t.actual - t.predicted) * 10) / 10;
        const tone = Math.abs(d) <= 4 ? 'ok' : (d < 0 ? 'over' : 'under');
        return `<div class="cal-tier">
          ${tierChip(t.tier)}
          <span class="cal-tier-nums">predicted <b>${t.predicted}%</b> → hit <b class="${tone}">${t.actual}%</b></span>
          <span class="cal-tier-n">n=${t.n}</span>
        </div>`;
      }).join('');
    }

    // The batter model's own calibration this pricing era: the market that is
    // posted. Said vs landed per band of the model's chance of the under.
    const cb = document.getElementById('calibrationBatter');
    if (cb) {
      const c = tr && tr.calibrationBatter;
      cb.innerHTML = c && c.n
        ? `<p class="calibration-verdict">Batter unders, this pricing era: across <b>${c.n}</b> graded lines the model put the under at <b>${c.predicted}%</b> on average and it landed <b>${c.actual}%</b>.</p>`
          + `<div class="calibration-tiers">${(c.bins || []).map((b) => {
            const d = Math.round((b.actual - b.predicted) * 10) / 10;
            const tone = Math.abs(d) <= 4 ? 'ok' : (d < 0 ? 'over' : 'under');
            return `<div class="cal-tier"><span class="cal-tier-nums">said <b>${b.predicted}%</b> → landed <b class="${tone}">${b.actual}%</b></span><span class="cal-tier-n">n=${b.n}</span></div>`;
          }).join('')}</div>`
        : '';
    }

    if (!buckets.length) {
      el.calibrationPoints.innerHTML = LIVE_MODE ? '<div class="calibration-empty">Calibration plots here as tonight’s picks grade.</div>' : '';
      return;
    }
    // Dot area scales with sample size, so trustworthy buckets read heavier.
    el.calibrationPoints.innerHTML = buckets.map((b) => {
      const size = Math.max(10, Math.min(22, 9 + b.n * 0.5));
      const off = size / 2;
      return `<div class="calibration-dot" style="width:${size}px;height:${size}px;left:calc(${b.predicted}% - ${off}px);bottom:calc(${b.actual}% - ${off}px)" title="Predicted ${b.predicted}% · Actual ${b.actual}% (n=${b.n})"></div>`;
    }).join('');
  }

  // Credibility receipt near the hero — anchored to the batter-UNDER record (the
  // posted product). Win rate is the platform-agnostic headline; units/ROI read
  // as flat-stake sportsbook basis, not a promise of parlay returns.
  function renderProofStrip() {
    const strip = el.proofStrip;
    if (!strip) return;
    const tr = state.trackRecord;
    const bu = tr && tr.batterUnders;
    if (!LIVE_MODE || !bu || !bu.n || bu.n < 20) { strip.hidden = true; return; }
    const pieces = [`<span class="ps-chk"><span class="ps-dot"></span>Batter unders</span>`];
    pieces.push(`<span class="ps-it"><b>${bu.record}</b></span>`);
    if (bu.winRate != null) pieces.push(`<span class="ps-it"><b>${bu.winRate}%</b> hit</span>`);
    if (typeof bu.units === 'number') pieces.push(`<span class="ps-it"><b>${bu.units > 0 ? '+' : ''}${bu.units}u</b> flat</span>`);
    strip.innerHTML = pieces.join('<span class="ps-sep">·</span>')
      + '<a class="ps-lnk" href="#record">See the receipts ↓</a>';
    strip.hidden = false;
  }

  // Everything the model grades, not just the posted batter unders, in one line
  // under the tiles. Personal tool: it states the numbers and stops.
  function aggregateDisclosure(tr) {
    if (!tr || tr.empty || !tr.tracked) return '';
    const bits = [`${tr.tracked} graded`];
    if (tr.winRate != null) bits.push(`${tr.winRate}% win`);
    if (typeof tr.units === 'number') bits.push(`${tr.units > 0 ? '+' : ''}${tr.units}u flat`);
    if (tr.clv != null) bits.push(`${tr.clv > 0 ? '+' : ''}${tr.clv}% CLV`);
    return `<b>Full model log</b> (strikeouts, moneyline and run line included): ${bits.join(' · ')}.`;
  }

  function renderRecord() {
    const tr = state.trackRecord;
    if (!tr) return;
    const bands = document.getElementById('mlPriceBands');
    if (bands) bands.innerHTML = mlPriceTable(tr.ml && tr.ml.byPriceBand, tr.ml);
    const bu = tr.batterUnders;
    // Headline the tiles on batter unders — the posted product — whenever we have
    // a graded under sample. The full aggregate drops to a labeled note below.
    if (bu && bu.n > 0) {
      el.trkLabel1.textContent = 'Under hit rate';
      el.trkVal1.textContent = (bu.winRate != null ? bu.winRate : 0) + '%';
      el.trkLabel2.textContent = 'Under plays';
      el.trkVal2.textContent = String(bu.n);
      el.trkLabel3.textContent = 'Record';
      el.trkVal3.textContent = bu.record;
      el.trkLabel4.textContent = 'Units (flat)';
      el.trkVal4.textContent = (bu.units > 0 ? '+' : '') + bu.units + 'u';
      el.trkNote.textContent = `${bu.n} graded batter unders`;
      if (el.trkAggregate) {
        el.trkAggregate.innerHTML = aggregateDisclosure(tr);
        el.trkAggregate.hidden = !el.trkAggregate.innerHTML;
      }
    } else if (!tr.empty) {
      // No graded unders yet, but the model has a graded log — show it honestly,
      // still framed as the full model rather than a posted-play record.
      el.trkLabel1.textContent = 'Win Rate';
      el.trkVal1.textContent = (tr.winRate != null ? tr.winRate : 0) + '%';
      el.trkLabel2.textContent = 'Tracked (all model)';
      el.trkVal2.textContent = String(tr.tracked);
      el.trkLabel3.textContent = 'Tier 1 Record';
      el.trkVal3.textContent = tr.tier1;
      el.trkLabel4.textContent = 'Units (flat)';
      el.trkVal4.textContent = (tr.units > 0 ? '+' : '') + tr.units + 'u';
      el.trkNote.textContent = `${tr.tracked} graded model outputs · batter-under plays grade in as they finalize`;
      if (el.trkAggregate) { el.trkAggregate.hidden = true; el.trkAggregate.innerHTML = ''; }
    } else {
      // No graded results yet — never show placeholder numbers as if they were real.
      el.trkLabel1.textContent = 'Under hit rate';
      el.trkVal1.textContent = '—';
      el.trkLabel2.textContent = 'Under plays';
      el.trkVal2.textContent = tr.logged > 0 ? String(tr.logged) : '—';
      el.trkLabel3.textContent = 'Record';
      el.trkVal3.textContent = '—';
      el.trkLabel4.textContent = 'Units (flat)';
      el.trkVal4.textContent = '—';
      el.trkNote.textContent = tr.logged > 0
        ? `${tr.logged} picks logged · grading as tonight's games finalize`
        : 'Tracking begins with tonight’s slate';
      if (el.trkAggregate) { el.trkAggregate.hidden = true; el.trkAggregate.innerHTML = ''; }
    }
  }

  // ---------------------------------------------------------------------
  // MY SLIP — cross-board bet slip, persisted, with true parlay math.
  // ---------------------------------------------------------------------
  const toDecimal = (a) => (typeof a !== 'number' ? null : (a > 0 ? 1 + a / 100 : 1 + 100 / -a));
  const decToAmerican = (d) => (d >= 2 ? Math.round((d - 1) * 100) : -Math.round(100 / (d - 1)));
  const fmtAm = (a) => (a == null ? '—' : (a > 0 ? '+' + a : String(a)));
  const u1 = (n) => (Math.round(n * 100) / 100);

  function renderSlip() {
    if (!el.slip) return;
    const legs = Object.values(state.slip);
    const n = legs.length;
    // In the wide-screen rail, a slip with legs in it goes above Today's card:
    // below it, "Log this entry" started 879px down a 722px rail.
    const railEl = document.getElementById('rail');
    if (railEl) railEl.classList.toggle('slip-active', n > 0);
    // An empty slip is one line beside its title, not a card (2026-10-12).
    const slipSec = document.getElementById('slipSection');
    if (slipSec) slipSec.classList.toggle('slip-is-empty', n === 0);
    if (el.slipCount) el.slipCount.textContent = n ? `${n} leg${n === 1 ? '' : 's'}` : 'Empty · tap ☆ on any pick to add it';
    if (el.slipClearBtn) el.slipClearBtn.hidden = n === 0;

    if (!n) {
      el.slip.innerHTML = '';
      return;
    }

    // A leg starred at 3pm can be out of the lineup by 5pm. The slip is the one
    // place a dead leg costs money, so it says so before the totals rather than
    // leaving the reader to notice the row greyed out on the board.
    const pulledIds = new Set(pulledRows().map((r) => legIdFor(r)));
    // By player too: a Today's-card leg is keyed by market, not by board row,
    // and a scratched batter is just as dead in it.
    const pulledPlayers = new Set(pulledRows().map((r) => r.playerId).filter((x) => x != null));
    const deadLegs = legs.filter((leg) => pulledIds.has(leg.id)
      || (leg.spec && leg.spec.market !== 'K' && leg.spec.playerId != null && pulledPlayers.has(leg.spec.playerId)));
    const deadHtml = deadLegs.length
      ? `<div class="slip-dead"><b>${deadLegs.length === 1
          ? 'One leg is off the board' : deadLegs.length + ' legs are off the board'}</b> — `
        + `${deadLegs.map((l) => esc(l.title || l.pick || 'that batter')).join(', ')} `
        + `${deadLegs.length === 1 ? 'is' : 'are'} out of tonight’s lineup. `
        + `Remove ${deadLegs.length === 1 ? 'it' : 'them'} before you bet the rest.</div>`
      : '';
    const socOut = legs.filter((leg) => socLegOut(leg));
    const socOutHtml = socOut.length
      ? `<div class="slip-dead"><b>${socOut.length === 1 ? 'One leg isn’t starting' : socOut.length + ' legs aren’t starting'}</b> — `
        + `${socOut.map((l) => esc(l.title || 'that player')).join(', ')}: the lineup is up without ${socOut.length === 1 ? 'him' : 'them'}. `
        + `Remove ${socOut.length === 1 ? 'it' : 'them'} before you bet the rest.</div>`
      : '';

    const boardTag = { 'K Prop': 'kprop', 'ML': 'ml', 'Batter': 'batter', 'PrizePicks': 'pp', 'NFL': 'nfl', 'NFL ML': 'nfl', 'Soccer': 'soc', 'NBA ML': 'nba', 'NHL ML': 'nhl' };
    const legHtml = legs.map((leg) => `
      <div class="slip-leg">
        <span class="slip-tag ${boardTag[leg.board] || ''}">${esc(leg.board)}</span>
        <span class="slip-leg-main">
          <span class="slip-leg-title">${esc(leg.title)}</span>
          <span class="slip-leg-sub">${esc(leg.sub || '')}</span>
        </span>
        ${typeof leg.edge === 'number' ? `<span class="slip-leg-edge ${leg.edge >= 0 ? 'pos' : 'neg'}">${leg.edge > 0 ? '+' : ''}${leg.edge}%</span>` : ''}
        <span class="slip-leg-odds mono">${esc(fmtAm(leg.odds))}</span>
        <button class="slip-remove" data-action="remove-leg" data-leg="${esc(leg.id)}" title="Remove" aria-label="Remove leg">✕</button>
      </div>`).join('');

    // Parlay math over legs that carry a real price.
    const priced = legs.filter((l) => typeof l.odds === 'number');
    const stake = state.stake > 0 ? state.stake : 0;
    let summaryHtml;
    if (!priced.length) {
      summaryHtml = `<div class="slip-note">None of these legs has a posted price yet — add priced picks to see parlay and straight-bet returns.</div>`;
    } else {
      const parlayDec = priced.reduce((d, l) => d * toDecimal(l.odds), 1);
      const parlayAm = decToAmerican(parlayDec);
      const parlayProfit = u1(stake * (parlayDec - 1));
      const parlayReturn = u1(stake * parlayDec);
      const straightProfit = u1(priced.reduce((s, l) => s + stake * (toDecimal(l.odds) - 1), 0));
      const missing = legs.length - priced.length;

      summaryHtml = `
        <div class="slip-stake">
          <label for="stakeInput">Unit stake</label>
          <input type="number" id="stakeInput" min="0" step="0.5" value="${stake}" inputmode="decimal">
          <span class="slip-stake-note">1u = 1% of bankroll</span>
        </div>
        <div class="slip-summary">
          <div class="slip-metric">
            <div class="slip-metric-k">${priced.length}-leg parlay</div>
            <div class="slip-metric-v accent">${fmtAm(parlayAm)}</div>
            <div class="slip-metric-sub">${parlayDec.toFixed(2)}× decimal</div>
          </div>
          <div class="slip-metric">
            <div class="slip-metric-k">Parlay returns ${stake}u</div>
            <div class="slip-metric-v g">+${parlayProfit}u</div>
            <div class="slip-metric-sub">${parlayReturn}u back incl. stake</div>
          </div>
          <div class="slip-metric">
            <div class="slip-metric-k">If bet straight (${stake}u each)</div>
            <div class="slip-metric-v">${straightProfit >= 0 ? '+' : ''}${straightProfit}u</div>
            <div class="slip-metric-sub">total if all ${priced.length} win</div>
          </div>
        </div>
        ${missing ? `<div class="slip-note">${missing} leg${missing === 1 ? '' : 's'} without a posted price ${missing === 1 ? 'is' : 'are'} excluded from the parlay.</div>` : ''}`;
    }

    // Average edge across legs that carry one. Labeled "leg" edge — never
    // "parlay" edge — with a caveat, so it can't read as the parlay's true edge.
    const withEdge = legs.filter((l) => typeof l.edge === 'number');
    const avgEdge = withEdge.length ? Math.round(withEdge.reduce((s, l) => s + l.edge, 0) / withEdge.length * 10) / 10 : null;
    const avgHtml = avgEdge != null
      ? `<div class="slip-avg">
          <span class="slip-avg-k">Avg leg edge</span>
          <span class="slip-avg-v ${avgEdge >= 0 ? 'pos' : 'neg'}">${avgEdge > 0 ? '+' : ''}${avgEdge}%</span>
          <span class="slip-avg-note">Each leg is priced on its own — a parlay's true edge is lower after combined vig${withEdge.length > 1 ? ' and any correlation' : ''}.</span>
        </div>` : '';
    el.slip.innerHTML = `${deadHtml}${socOutHtml}<div class="slip-legs">${legHtml}</div>${slipReadHtml(legs)}${avgHtml}${summaryHtml}`;

    const stakeInput = document.getElementById('stakeInput');
    if (stakeInput) stakeInput.addEventListener('change', (e) => setStake(e.target.value));
    // Logging lives with the legs it logs — directly under them, ahead of the
    // parlay calculator. At the bottom of the slip it sat 1,200px down the rail,
    // under numbers that describe a DraftKings parlay, not the entry being logged.
    // The read, when there is one, stays between the legs and the form: it is
    // about the legs, and is meant to be seen before the entry is saved.
    const legsBox = el.slip.querySelector('.slip-read') || el.slip.querySelector('.slip-legs');
    if (legsBox) legsBox.insertAdjacentHTML('afterend', logFormHtml(legs));
    else el.slip.insertAdjacentHTML('beforeend', logFormHtml(legs));
  }

  // The slip read as ONE entry, which is how it is played. Three things a list
  // of legs does not say on its own:
  //   - legs from the same game win or lose together, and a strikeout leg can
  //     point with or against the hitters facing that pitcher;
  //   - PrizePicks will not take an entry whose players all come from one team;
  //   - what each leg has to land for the entry type to break even.
  // At PrizePicks' table from Sept 18, 2026 (the worker's PP_POWER and PP_FLEX).
  const PP_BREAK_EVEN = { 2: ['2-pick power', 57.7], 3: ['3-pick flex', 57.7], 4: ['4-pick flex', 55.0], 5: ['5-pick flex', 54.3], 6: ['6-pick flex', 54.2] };
  // Two or more legs from one game (2026-11-27): PrizePicks paid a same-game 6-pick Power 35.5x
  // where the table says 37.5x, and its cut is its own, pair by pair, so the page names it and
  // leaves the number to the app.
  const PP_SAME_GAME_PAY = 'PrizePicks may pay less with two legs from one game: check the payout the app shows';
  function slipReadHtml(legs) {
    const notes = [];
    const sideOf = (l) => state.logSides[l.id] || (l.spec && l.spec.side);
    // Past a suffix (2026-11-27): Wendell Carter Jr read "Jr".
    const surname = (s) => { const w = String(s || '').trim().split(/\s+/); while (w.length > 1 && /^(jr|sr|ii|iii|iv)\.?$/i.test(w[w.length - 1])) w.pop(); return w.pop(); };
    const byGame = new Map();
    for (const l of legs) {
      const s = l.spec;
      if (!s || s.gamePk == null) continue;
      // Keyed by sport too: an MLB gamePk and another sport's event id share
      // no namespace, and two legs are one game only within one sport.
      const gk = `${s.sport || 'mlb'}|${s.gamePk}`;
      if (!byGame.has(gk)) byGame.set(gk, []);
      byGame.get(gk).push(l);
    }
    for (const gl of byGame.values()) {
      if (gl.length < 2) continue;
      const parts = [];
      const sport = gl[0].spec.sport || 'mlb';
      const unders = gl.filter((l) => l.spec.market !== 'K' && l.spec.market !== 'ml' && sideOf(l) === 'Under');
      for (const k of gl.filter((l) => l.spec.market === 'K')) {
        // Only the hitters he is facing: his own lineup's at-bats have nothing
        // to do with his strikeouts.
        if (!unders.some((b) => b.spec.team && k.spec.team && b.spec.team !== k.spec.team)) continue;
        parts.push(sideOf(k) === 'Over'
          ? `${esc(surname(k.spec.player))} over and the hitters facing him under point the same way: a dominant start helps both`
          : `${esc(surname(k.spec.player))} under points against the hitters facing him going under: a short, hittable start sinks them together`);
      }
      // A side to win, against everything else in its game. A team that wins
      // has usually hit and usually pitched well, so its own hitters' unders and
      // its starter's strikeout under pull against it; the other club's point
      // the same way. Both sides of one game cannot both win.
      const mls = gl.filter((l) => l.spec.market === 'ml');
      // By team, or by side where there is no team (the draw).
      const conflict = new Set(mls.map((l) => l.spec.team || l.spec.side)).size > 1;
      if (conflict) {
        parts.push(sport === 'soccer' ? 'only one result happens: the other side or the draw loses'
          : 'both teams are here to win: one of those legs loses');
      }
      // The direction reads are baseball's: they rest on what a starter and a
      // lineup do to each other. A football or soccer leg beside its side's
      // moneyline gets the same-game warning and nothing it cannot support.
      for (const m of (sport === 'mlb' ? mls : [])) {
        const t = m.spec.team;
        const withIt = [], against = [];
        for (const l of gl) {
          if (l === m || !l.spec.team || l.spec.market === 'ml') continue;
          const mine = l.spec.team === t;
          const helps = l.spec.market === 'K' ? (sideOf(l) === 'Over') === mine : (sideOf(l) === 'Under') !== mine;
          (helps ? withIt : against).push(esc(surname(l.spec.player)));
        }
        if (withIt.length) parts.push(`${esc(t)} to win points the same way as ${withIt.join(', ')}`);
        if (against.length) parts.push(`${esc(t)} to win pulls against ${against.join(', ')}`);
      }
      // Opposite results of one game do not win or lose together; one of them
      // loses outright, and the note says that instead.
      notes.push(`<b>${gl.length} legs from one game</b> (${gl.map((l) => esc(surname(l.spec.player))).join(', ')})${conflict ? '.' : ' win or lose together.'}`
        + (parts.length ? ' ' + parts.map((x) => x.charAt(0).toUpperCase() + x.slice(1)).join('. ') + '.' : '')
        + (state.logBook === 'pp' ? ` ${PP_SAME_GAME_PAY}.` : ''));
    }
    if (state.logBook === 'pp' && legs.length >= 2) {
      // Per sport: Miami's baseball club and Miami's football club are two
      // teams, and an entry across sports already spans more than one.
      const teams = new Set(legs.map((l) => l.spec && l.spec.team && `${l.spec.sport || 'mlb'}:${l.spec.team}`).filter(Boolean));
      if (teams.size === 1) notes.push(`<b>PrizePicks needs two teams.</b> Every leg here is ${esc([...teams][0].replace(/^[a-z]+:/, ''))} — swap one for another club's player.`);
      const be = PP_BREAK_EVEN[legs.length];
      // A moneyline leg counts like any other here: PrizePicks offers them
      // now (the user, 2026-10-04), and its chance is the sharp fair win %.
      const probs = legs.map((l) => entryLegFrom(l, 'pp').modelProb).filter((v) => typeof v === 'number');
      if (be && probs.length === legs.length) {
        const avg = Math.round(probs.reduce((a, b) => a + b, 0) / probs.length * 10) / 10;
        // A moneyline's chance is the sharp books' fair line, not the model's,
        // and the warning about the model running high belongs to the model.
        const anyModel = legs.some((l) => l.spec && l.spec.market !== 'ml');
        const anyMl = legs.some((l) => l.spec && l.spec.market === 'ml');
        notes.push(`${anyModel ? 'Model’s average leg' : 'Average fair chance per leg'} <b>${avg}%</b> · a ${be[0]} needs <b>${be[1]}%</b> a leg to break even. `
          + (anyModel
            ? `These are the model’s chances${anyMl ? ' (moneylines at the sharp books’ fair line)' : ''}, which have run high; Track Record shows how its legs actually landed.`
            : 'These are the sharp books’ fair chances, the closest thing to a true price.'));
      }
    }
    return notes.length ? `<div class="slip-read">${notes.map((n) => `<div class="slip-read-n">${n}</div>`).join('')}</div>` : '';
  }

  // ROI, cumulative-units chart, per-tier / per-side / per-market breakdowns.
  // Hidden until real graded picks exist; degrades field-by-field if any are absent.
  function renderRoi() {
    const tr = state.trackRecord;
    if (!el.roiCard) return;
    if (!tr || tr.empty || !tr.tracked) { el.roiCard.hidden = true; return; }
    el.roiCard.hidden = false;

    const sign = (n, suf) => (n > 0 ? '+' : '') + n + (suf || '');
    const roiTxt = tr.roi == null ? '—' : sign(tr.roi, '%');
    const uTxt = tr.units == null ? '—' : sign(tr.units, 'u');
    const clvTxt = tr.clv == null ? '—' : sign(tr.clv, '%');
    // Four tiles keep the grid symmetric (2×2 mobile, 4-up desktop). Strikeout
    // MAE lives with the K breakdown below — it's context, not the product.
    const stats = [
      { k: 'CLV vs close', v: clvTxt, tone: tr.clv == null ? '' : (tr.clv >= 0 ? 'g' : 'r') },
      { k: 'ROI', v: roiTxt, tone: tr.roi == null ? '' : (tr.roi >= 0 ? 'g' : 'r') },
      { k: 'Units (flat)', v: uTxt, tone: tr.units == null ? '' : (tr.units >= 0 ? 'g' : 'r') },
      { k: 'Graded plays', v: String(tr.tracked), tone: '' },
    ];
    el.roiStats.innerHTML = stats.map((s) => `
      <div class="roi-stat"><div class="roi-stat-k">${s.k}</div><div class="roi-stat-v ${s.tone}">${esc(s.v)}</div></div>`).join('');

    if (el.roiClvNote) {
      if (tr.clvN > 0) {
        const moved = tr.clvLineMoved ? ` · ${tr.clvLineMoved} excluded (line moved)` : '';
        el.roiClvNote.hidden = false;
        el.roiClvNote.textContent = `Beat the close on ${tr.clvBeatRate}% of ${tr.clvN} comparable picks${moved}.`;
      } else {
        el.roiClvNote.hidden = false;
        el.roiClvNote.textContent = 'CLV builds as picks reach game time — closing lines are captured pre-game.';
      }
    }

    renderRoiChart(tr.cumulative || []);

    const tierRows = (tr.tierBreakdown || []).map((t) => ({ label: 'Tier ' + t.tier, r: t.record, u: t.units, roi: t.roi }));
    const sideRows = (tr.sideBreakdown || []).map((s) => ({ label: s.side, r: s.record, u: s.units, roi: s.roi }));
    const marketRows = (tr.marketBreakdown || []).map((m) => ({ label: m.market, r: m.record, u: m.units, roi: m.roi }));
    const tbl = (title, rows) => rows.length ? `
      <div class="roi-table">
        <div class="roi-table-head"><span>${title}</span><span>W–L</span><span>Units</span><span>ROI</span></div>
        ${rows.map((x) => `<div class="roi-table-row">
          <span>${esc(x.label)}</span>
          <span>${esc(x.r)}</span>
          <span class="${x.u >= 0 ? 'g' : 'r'}">${(x.u > 0 ? '+' : '') + x.u}u</span>
          <span class="${x.roi == null ? '' : (x.roi >= 0 ? 'g' : 'r')}">${x.roi == null ? '—' : (x.roi > 0 ? '+' : '') + x.roi + '%'}</span>
        </div>`).join('')}
      </div>` : '';
    el.roiTables.innerHTML = tbl('By market', marketRows) + tbl('By tier', tierRows) + tbl('By side', sideRows);
  }

  // Moneyline by price range: how often each range won against how often its
  // prices said it needed to. Every graded pick, pass included (see
  // buildMlPriceBands). Green only where a range won more than it needed.
  const ML_BAND_SHORT = {
    'fav -200 and shorter': '−200 or less', 'fav -140 to -199': '−140 to −199', 'fav -100 to -139': '−100 to −139',
    'dog +100 to +139': '+100 to +139', 'dog +140 to +199': '+140 to +199', 'dog +200 and longer': '+200 or more',
  };
  // The table counts every graded moneyline, pass included -- it sums to 880
  // where the posted record says 219 -- so it says so under itself, beside how
  // those prices did against Pinnacle's closing line (2026-10-12).
  function mlPriceTable(bands, ml) {
    const rows = Object.entries(bands || {}).filter(([, b]) => b && b.n);
    if (!rows.length) return '';
    const total = rows.reduce((s, [, b]) => s + b.n, 0);
    return `<div class="roi-table">
        <div class="roi-table-head"><span>ML by price</span><span>Won</span><span>Needed</span><span>Units</span></div>
        ${rows.map(([k, b]) => `<div class="roi-table-row">
          <span>${esc(ML_BAND_SHORT[k] || k)}<i class="ml-band-n">${b.n}</i></span>
          <span class="${b.winRate > b.implied ? 'g' : ''}">${b.winRate}%</span>
          <span>${b.implied}%</span>
          <span class="${b.units >= 0 ? 'g' : 'r'}">${(b.units > 0 ? '+' : '') + b.units}u</span>
        </div>`).join('')}
      </div>
      <p class="ml-close">Every graded moneyline, pass included (${total}).</p>${mlCloseLine(ml)}`;
  }
  // EV against Pinnacle's close: every graded row, then the posted plays. The
  // posted plays since entry_at existed are the headline; older posted rows
  // were counted by their close-time tier, so they stay a separate clause.
  function mlCloseLine(ml) {
    const v = ml && ml.vsSharpClose;
    if (!v || !v.all || !v.all.n) return '';
    const sgn = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x).toFixed(1) + '%';
    const read = (g) => `median ${sgn(g.median)} · beat it on ${Math.round(g.above)}% of ${g.n}`;
    const since = shortDay(ml.forwardSince);
    const posted = v.posted && v.posted.n ? read(v.posted) : 'none graded yet';
    const before = v.legacyPosted && v.legacyPosted.n ? ` · before, by close-time tier: ${read(v.legacyPosted)}` : '';
    return `<p class="ml-close"><b>vs Pinnacle's closing line:</b> ${read(v.all)}</p>`
      + `<p class="ml-close">Posted plays${since ? ' since ' + esc(since) : ''}: ${posted}${before}</p>`;
  }

  function renderRoiChart(series) {
    const W = 320, H = 96, padX = 8, padY = 10;
    if (!series.length) { el.roiChart.innerHTML = ''; el.roiChartCap.textContent = ''; return; }
    const vals = series.map((p) => p.units).concat(0);
    let min = Math.min(...vals), max = Math.max(...vals);
    if (min === max) { min -= 1; max += 1; }
    const n = series.length;
    const xFor = (i) => padX + (n === 1 ? (W - 2 * padX) / 2 : i / (n - 1) * (W - 2 * padX));
    const yFor = (u) => H - padY - (u - min) / (max - min) * (H - 2 * padY);
    const last = series[n - 1].units;
    const stroke = last >= 0 ? 'var(--positive)' : 'var(--danger)';
    const zeroY = yFor(0);
    const pts = series.map((p, i) => `${xFor(i).toFixed(1)},${yFor(p.units).toFixed(1)}`).join(' ');
    const area = `${padX},${zeroY.toFixed(1)} ${pts} ${xFor(n - 1).toFixed(1)},${zeroY.toFixed(1)}`;
    el.roiChart.innerHTML = `
      <line x1="${padX}" y1="${zeroY.toFixed(1)}" x2="${W - padX}" y2="${zeroY.toFixed(1)}" stroke="var(--border)" stroke-width="1" stroke-dasharray="3 3"/>
      <polygon points="${area}" fill="${stroke}" opacity="0.12"/>
      ${n === 1
        ? `<circle cx="${xFor(0).toFixed(1)}" cy="${yFor(last).toFixed(1)}" r="3.5" fill="${stroke}"/>`
        : `<polyline points="${pts}" fill="none" stroke="${stroke}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
           <circle cx="${xFor(n - 1).toFixed(1)}" cy="${yFor(last).toFixed(1)}" r="3" fill="${stroke}"/>`}`;
    el.roiChartCap.textContent = `${n} day${n > 1 ? 's' : ''} · ${last > 0 ? '+' : ''}${last}u to date`;
  }

  // Real, self-building track record from graded picks (via /api/track-record).
  // ---------------------------------------------------------------------
  // Today's card
  // ---------------------------------------------------------------------
  // The day's best PrizePicks legs, batter props and strikeouts pooled, ranked
  // by the model's probability that the under lands AT THE PRIZEPICKS NUMBER.
  // That is the same number and the same pooling /api/top-legs measures, so the
  // record printed on the card describes exactly what the card is showing — the
  // book-line P(under) would rank a different list and borrow a record it never
  // earned.
  const PP_MARKET_SHORT = { tb: 'TB', hrr: 'H+R+RBI', hr: 'HR' };
  function todayLegs() {
    const legs = [];
    const upcoming = (g) => !gameStarted(g);
    for (const g of state.liveBatters || []) {
      if (!g || g.pulled || !upcoming(g)) continue;
      for (const m of g.batterMarkets || []) {
        if (!m || m.none || !m.pp || m.pp.modelUnder == null || m.pp.point == null) continue;
        legs.push({ id: g.id, view: 'batter', player: g.matchup, team: g.team,
          market: PP_MARKET_SHORT[m.metric] || m.metric, point: m.pp.point, prob: m.pp.modelUnder,
          bookLine: m.line, bookPrice: m.price, when: g.timeLabel,
          confirmed: g.lineupSlot != null, game: g.gamePk,
          // What the slip and the entry log need to take this exact leg: the
          // under, at PrizePicks' number, in this market.
          legId: `pp:${g.id}:${m.metric}`,
          spec: { sport: 'mlb', date: ptDayOf(g.time || g.timeMs), gamePk: g.gamePk != null ? g.gamePk : null,
            playerId: g.playerId != null ? g.playerId : null, player: g.name || g.matchup, team: g.team || null,
            market: m.metric, side: 'Under',
            book: { line: m.line != null ? m.line : null, price: m.side === 'Under' && typeof m.price === 'number' ? m.price : null,
              under: typeof m.modelOver === 'number' ? pct1(100 - m.modelOver) : null },
            pp: { line: m.pp.point, under: pct1(m.pp.modelUnder) } } });
      }
    }
    for (const g of Array.isArray(state.liveBoard) ? state.liveBoard : []) {
      if (!g || !upcoming(g)) continue;
      for (const p of g.projRows || []) {
        if (!p || !p.pp || p.pp.modelUnder == null || p.pp.point == null) continue;
        const mk = p.market || {};
        legs.push({ id: g.id, view: 'kprops', player: p.name, team: p.team,
          market: 'Ks', point: p.pp.point, prob: p.pp.modelUnder,
          bookLine: p.market ? p.market.line : null, bookPrice: null, when: g.timeLabel,
          confirmed: true, game: g.id,
          legId: `pp:${g.id}:K:${p.id != null ? p.id : p.name}`,
          spec: { sport: 'mlb', date: ptDayOf(g.timeMs || g.time), gamePk: pkOf(g.id),
            playerId: p.id != null ? p.id : null, player: p.fullName || p.name, team: p.team || null,
            market: 'K', side: 'Under',
            book: { line: mk.line != null ? mk.line : null, price: mk.side === 'Under' && typeof mk.price === 'number' ? mk.price : null,
              under: typeof mk.modelOver === 'number' ? pct1(100 - mk.modelOver) : null },
            pp: { line: p.pp.point, under: pct1(p.pp.modelUnder) } } });
      }
    }
    return legs.sort((x, y) => y.prob - x.prob);
  }

  // The posted record over the last five slates that have one, from the log the
  // track record already carries.
  function recentPostedRecord(days) {
    const log = (state.trackRecord && Array.isArray(state.trackRecord.log)) ? state.trackRecord.log : [];
    const dates = [...new Set(log.map((r) => r.date))].sort().slice(-days);
    let w = 0, l = 0, u = 0;
    for (const r of log) {
      if (!dates.includes(r.date) || (r.result !== 'win' && r.result !== 'loss')) continue;
      if (r.result === 'win') { w++; u += r.price > 0 ? r.price / 100 : 100 / Math.abs(r.price); }
      else { l++; u -= 1; }
    }
    return (w + l) ? { w, l, u: Math.round(u * 10) / 10, days: dates.length } : null;
  }

  // The level a Today's-card leg falls in, from /api/top-legs: strikeout legs
  // and batter legs keep separate records.
  // "2026-10-10" -> "Oct 10". Noon UTC so no US time zone moves the day.
  function shortDay(ymd) {
    return /^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))
      ? new Date(ymd + 'T12:00:00Z').toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
  }
  // Green from PrizePicks' 2-pick break-even (57.7%), amber under 54%, from
  // five legs at the level; otherwise no colour.
  function todayBandClass(lb) {
    if (!lb || !(lb.n >= 5) || typeof lb.hitRate !== 'number') return '';
    return lb.hitRate >= 57.7 ? ' tc-band-good' : lb.hitRate < 54 ? ' tc-band-weak' : '';
  }
  function todayLegBand(x) {
    const lb = state.topLegs && state.topLegs.legBands;
    const list = lb && lb[x.view === 'kprops' ? 'K' : 'batter'];
    if (!Array.isArray(list)) return null;
    return list.find((b) => x.prob >= b.lo && (b.hi == null || x.prob < b.hi)) || null;
  }
  function renderTodayCard() {
    const box = document.getElementById('todayCard');
    if (!box) return;
    const legs = todayLegs();
    if (!legs.length) { box.hidden = true; box.innerHTML = ''; return; }
    // Confirmed players only, once there are any. On Sep 25, 28 of 200 logged
    // legs never played, two of them in the card's top five: the highest
    // under-probabilities belong to part-time players, and a PrizePicks leg that
    // does not play shrinks the entry. So the card ranks players in a posted
    // lineup, and before any lineup is out it shows the ranking tagged as
    // unconfirmed rather than showing nothing.
    const ready = legs.filter((x) => x.confirmed);
    const waiting = legs.filter((x) => !x.confirmed);
    const top = (ready.length ? ready : waiting).slice(0, 3);
    const waitGames = new Set(waiting.map((x) => x.game).filter((x) => x != null)).size;
    const band = state.topLegs && state.topLegs.bands && state.topLegs.bands['top 3'];
    const since = state.topLegs && state.topLegs.byDay && state.topLegs.byDay[0] ? state.topLegs.byDay[0].date : null;
    const sinceLabel = shortDay(since);
    // The record is small and the card says so: 15 legs is a hypothesis, and a
    // number printed without its sample reads as a promise.
    const rec = band && band.n
      ? `<span class="tc-rec">Top 3 a day: <b>${band.hit} of ${band.n}</b>${sinceLabel ? ` since ${esc(sinceLabel)}` : ''}</span>`
      : '';
    const posted = recentPostedRecord(5);
    const postedLine = posted
      ? `Posted plays, last ${posted.days} days: ${posted.w}–${posted.l}, ${posted.u >= 0 ? '+' : ''}${posted.u}u`
      : '';
    box.hidden = false;
    const waitLine = !ready.length
      ? '<div class="tc-wait-note">Lineups aren\u2019t out yet, so any of these can still be scratched. Build after they post.</div>'
      : (waitGames ? `<div class="tc-wait-note">${waitGames} game${waitGames === 1 ? '' : 's'} still waiting on lineups; their players join once the cards post.</div>` : '');
    box.innerHTML = `<div class="tc-head"><span class="tc-title">Today's card</span>${rec}</div>`
      + `<div class="tc-sub">Ranked by the model's chance the under lands at the PrizePicks line${postedLine ? ` · ${esc(postedLine)}` : ''}</div>`
      + waitLine
      + `<ol class="tc-legs">${top.map((x) => {
        const book = x.bookLine != null
          ? `<span class="tc-book">book u${esc(String(x.bookLine))}${x.bookPrice != null ? ' ' + esc(AM(x.bookPrice)) : ''}</span>` : '';
        // The star sits beside the leg, not inside it: the leg itself is a button
        // that jumps to the board, and a button cannot hold another.
        const on = !!state.slip[x.legId];
        const star = `<button type="button" class="tc-add${on ? ' on' : ''}" data-action="today-add" data-leg="${esc(x.legId)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(x.player || '')} under ${esc(String(x.point))} ${esc(x.market)} ${on ? 'from' : 'to'} your slip" title="${on ? 'In your slip' : 'Add to slip'}">${on ? '★' : '☆'}</button>`;
        // The leg's own number takes its level's colour: a 55% leg whose level
        // lands 48% is not green (2026-10-12). It was green on every leg.
        const bandCls = todayBandClass(todayLegBand(x));
        const face = avatarHtml({ sport: 'mlb', playerId: x.spec && x.spec.playerId, team: x.team, name: (x.spec && x.spec.player) || x.player });
        return `<li>${star}<button type="button" class="tc-leg has-hs" data-action="today-jump" data-view="${x.view}" data-id="${esc(String(x.id))}">${face}`
          + `<span class="tc-l1"><b>${esc(x.player || '')}</b>${x.team ? ' ' + mlbBadge(x.team) : ''}<span class="tc-p${bandCls || ' tc-band-none'}">${Math.round(x.prob)}%</span></span>`
          + `<span class="tc-l2"><span>Under ${esc(String(x.point))} ${esc(x.market)} · PrizePicks${x.when ? ' · ' + esc(String(x.when).replace(/ PT$/, '')) : ''}`
          + `${x.confirmed ? '' : ' <span class="tc-wait">lineup not out</span>'}</span>${book}</span>`
          + `</button></li>`;
      }).join('')}</ol>`
      + todayLevelLines(top);
  }
  // The calibration, live: how legs the model put at a level have actually
  // landed at PrizePicks' numbers. Below 65% that has been about a coin flip for
  // batter legs, so a leg's own number is not the read. From five legs: the
  // count shows how thin a level is ("7 of 8").
  function todayBandLine(lb, kLeg) {
    if (!lb || !(lb.n >= 5)) return '';
    return `<span class="pk-rec${todayBandClass(lb)}">${kLeg ? 'Strikeout legs' : 'Legs'} at ${lb.lo}${lb.hi ? '–' + lb.hi : '+'}% have landed ${lb.hit} of ${lb.n} (${Math.round(lb.hitRate)}%)</span>`;
  }
  // Each level once, under the list, in the order the legs reach it
  // (2026-10-12). It printed under every leg, so three legs at one level read
  // "Legs at 50-55% have landed 175 of 365 (48%)" three times.
  function todayLevelLines(legs) {
    const seen = new Set(), lines = [];
    for (const x of legs) {
      const lb = todayLegBand(x), kLeg = x.view === 'kprops';
      const line = todayBandLine(lb, kLeg);
      const key = (kLeg ? 'K' : 'B') + lb?.lo + '-' + lb?.hi;
      if (!line || seen.has(key)) continue;
      seen.add(key); lines.push(line);
    }
    return lines.length ? `<div class="tc-levels">${lines.join('')}</div>` : '';
  }

  // ---------------------------------------------------------------------
  // The rail (wide screens)
  // ---------------------------------------------------------------------
  // Measured at 1280x900 before this: the slip sat 6,439px down the page, 7.2
  // screens below the stars that fill it, and the first pick 1,737px down behind
  // a 950px hero. From 1100px wide, Today's card, its explainer and the slip move
  // into a rail beside the board that stays in view while the board scrolls.
  // Below that they go back where they were: the card at the top of the board,
  // the slip after it. Moved rather than duplicated, so there is one card, one
  // slip and one set of inputs, and the body-level click handlers never notice.
  const RAIL_MQ = window.matchMedia ? window.matchMedia('(min-width: 1100px)') : null;
  function placeRail() {
    const rail = document.getElementById('rail');
    const slate = document.getElementById('slate');
    const card = document.getElementById('todayCard');
    const how = document.querySelector('.how-priced');
    const slip = document.getElementById('slipSection');
    if (!rail || !slate || !card || !slip) return;
    const wide = !!(RAIL_MQ && RAIL_MQ.matches);
    document.body.classList.toggle('has-rail', wide);
    if (wide) {
      if (card.parentNode !== rail) rail.append(card);
      if (how && how.parentNode !== rail) rail.append(how);
    } else {
      if (card.parentNode !== slate) slate.prepend(card);
      if (how && how.parentNode !== slate) card.after(how);
      // The top card stays above Today's card -- on the MLB tab. On the other
      // sport tabs it sits on their own board (placeTopCard).
      const top = document.getElementById('topCard');
      if (top && state.sport === 'mlb' && slate.firstElementChild !== top) slate.prepend(top);
    }
    // The rail is MLB furniture and hides off the MLB tab; the slip is not, so
    // off that tab it takes its own place after the board, where it sits on a
    // phone anyway.
    const slipInRail = wide && state.sport === 'mlb';
    if (slipInRail) { if (slip.parentNode !== rail) rail.append(slip); }
    else if (slip.parentNode === rail) rail.after(slip);
    rail.hidden = !wide || state.sport !== 'mlb';
  }
  if (RAIL_MQ) {
    if (RAIL_MQ.addEventListener) RAIL_MQ.addEventListener('change', placeRail);
    else if (RAIL_MQ.addListener) RAIL_MQ.addListener(placeRail);
  }
  // Resize as well: the media-query change event did not fire on an emulated
  // phone-to-desktop resize, which left a 1280px window with no rail. placeRail
  // only moves nodes that are in the wrong place, so running it on every
  // resize costs a few DOM reads.
  window.addEventListener('resize', placeRail);
  placeRail();
  placePhoneControlsSafe();

  async function refreshTopLegs() {
    if (!LIVE_MODE) return;
    try {
      const d = await fetchJson('/api/top-legs?sport=mlb');
      if (d && d.bands) { state.topLegs = d; renderTodayCard(); }
    } catch (e) { /* the card still shows its legs without the record */ }
  }

  // Tapping a leg on the card opens its row on the board below.
  function jumpToLeg(view, id) {
    if (view && view !== state.boardView) setView(view);
    state.expandedId = id;
    renderBoard();
    const row = document.querySelector(`#boardWrap .board-row[data-id="${CSS.escape(String(id))}"]`);
    if (row) row.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  // ---------------------------------------------------------------------
  // Your entries
  // ---------------------------------------------------------------------
  // What was actually played, logged from the slip or by hand, graded by the
  // worker (see entriesApi) and summarised by entry type, market and model
  // probability — so "which options win" is answered from real entries.
  const ENTRY_KEY_STORE = 'aimplified_entry_key';
  const MARKET_SHORT = { tb: 'TB', hrr: 'H+R+RBI', hr: 'HR', K: 'Ks', ml: 'ML', rec_yds: 'Rec Yds', rush_yds: 'Rush Yds',
    threes: '3PM', ast: 'Ast', reb: 'Reb', blk: 'Blk', stl: 'Stl', goals: 'Goals', sog: 'SOG', blocks: 'Blocked', hits: 'Hits',
    pass_yds: 'Pass Yds', pass_td: 'Pass TD', rec: 'Catches', rush_rec: 'Rush+Rec',
    pts: 'Pts', pra: 'PRA', pts_reb: 'Pts+Reb', pts_ast: 'Pts+Ast', reb_ast: 'Reb+Ast', blk_stl: 'Blk+Stl', tov: 'TO',
    shots: 'Shots', sot: 'SOT', passes: 'Passes', tackles: 'Tackles', clear: 'Clearances', fouls: 'Fouls', saves: 'Saves',
    crosses: 'Crosses', shot_ast: 'Shots Ast', conceded: 'Goals Allowed', fouls_drawn: 'Fouls Drawn', goal_ast: 'G+A' };
  function entryKey() {
    try {
      let k = localStorage.getItem(ENTRY_KEY_STORE);
      if (!k) {
        k = (crypto.randomUUID() + crypto.randomUUID()).replace(/-/g, '').slice(0, 40);
        localStorage.setItem(ENTRY_KEY_STORE, k);
      }
      return k;
    } catch (e) { return null; }
  }
  // The soccer card's PrizePicks lines (/api/soc-lines) ride the same key.
  async function entriesFetch(method, body, route = '/api/entries') {
    const key = entryKey();
    if (!key) throw new Error('This browser is blocking storage, so it cannot hold an entries key.');
    const r = await fetch(route, {
      method, cache: 'no-store',
      headers: { 'content-type': 'application/json', 'x-entry-key': key },
      body: body ? JSON.stringify(body) : undefined,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || `The log answered ${r.status}.`);
    return j;
  }
  async function refreshEntries() {
    try { state.entries = await entriesFetch('GET'); state.entriesError = null; }
    catch (e) { state.entriesError = e.message; }
    renderEntries();
  }

  // One slip leg as the entry log records it, at the number the chosen book
  // actually offers.
  function entryLegFrom(leg, book) {
    const s = leg.spec;
    const side = state.logSides[leg.id] || (s ? s.side : 'Under');
    const typed = state.logPrices[leg.id];
    const typedPrice = typed != null && typed !== '' && isFinite(Number(typed)) ? Math.round(Number(typed)) : null;
    if (!s) {
      return { sport: 'mlb', player: leg.title, market: 'other', side,
        price: book === 'dk' ? (typedPrice != null ? typedPrice : leg.odds) : null };
    }
    if (s.market === 'ml') {
      return { sport: s.sport, date: s.date, gamePk: s.gamePk, player: s.player, team: s.team, market: 'ml',
        side: s.side, price: typedPrice != null ? typedPrice : s.book.price, modelProb: s.book.win };
    }
    const usePP = book === 'pp' && s.pp;
    const boardLine = usePP ? s.pp.line : s.book.line;
    // The line actually taken. The odds feed can lag the app, and a goblin or
    // demon is a different number altogether; grading at the board's line when
    // the entry was played at another would score the wrong bet. A typed line
    // keeps the model's probability only if it is one the model priced.
    const typedLine = state.logLines[leg.id];
    const line = typedLine != null && typedLine !== '' && isFinite(Number(typedLine)) ? Number(typedLine) : boardLine;
    const under = line === boardLine ? (usePP ? s.pp.under : s.book.under)
      : (s.pp && line === s.pp.line ? s.pp.under : (line === s.book.line ? s.book.under : null));
    return { sport: s.sport, date: s.date, gamePk: s.gamePk, playerId: s.playerId, player: s.player, team: s.team,
      market: s.market, line, side,
      price: book === 'dk' ? (typedPrice != null ? typedPrice : (side === s.side ? s.book.price : null)) : null,
      modelProb: under == null ? null : (side === 'Over' ? pct1(100 - under) : under) };
  }

  function defaultKind(book, n) {
    if (book === 'pp') return n >= 3 ? 'flex' : 'power';
    return n === 1 ? 'straight' : 'parlay';
  }
  // The entry types a slip of n legs can actually be (2026-10-20). A PrizePicks
  // entry is 2 to 6 picks and Flex starts at 3, so a one-leg slip offered
  // "1-pick Power" and "1-pick Flex", neither of which exists. Empty = none.
  function entryKinds(book, n) {
    if (book === 'pp') return n < 2 || n > 6 ? [] : [['power', 'Power'], ...(n >= 3 ? [['flex', 'Flex']] : [])];
    return [['straight', 'Straight'], ['parlay', 'Parlay']];
  }
  // The kind chosen, if it still fits the slip; otherwise the default for it.
  function entryKind(book, n) {
    const kinds = entryKinds(book, n);
    const chosen = state.logKind[book];
    return kinds.some(([k]) => k === chosen) ? chosen : (kinds.length ? defaultKind(book, n) : null);
  }

  function logFormHtml(legs) {
    const book = state.logBook;
    const n = legs.length;
    const kind = entryKind(book, n);
    const kinds = entryKinds(book, n);
    const stake = state.logStake != null ? state.logStake : (() => { try { return localStorage.getItem('aimplified_log_stake') || ''; } catch (e) { return ''; } })();
    const rows = legs.map((leg) => {
      const e = entryLegFrom(leg, book);
      const edited = state.logLines[leg.id] != null && state.logLines[leg.id] !== '';
      const what = e.market === 'ml' ? `${esc(e.player)} to win`
        : e.market === 'other' ? esc(leg.title)
        : `<input class="le-line" data-action="log-line" data-leg="${esc(leg.id)}" inputmode="decimal" value="${e.line != null ? esc(String(e.line)) : ''}" aria-label="Line taken for ${esc(e.player || '')}"> ${esc(MARKET_SHORT[e.market] || e.market)}`
          + (edited ? ' <i class="le-src">your line</i>' : (book === 'pp' && leg.spec && leg.spec.pp ? ' <i class="le-src">PP line</i>' : ''));
      const sides = (e.market === 'ml' || e.market === 'other') ? ''
        : `<span class="le-side">${['Under', 'Over'].map((v) => `<button type="button" data-action="log-side" data-leg="${esc(leg.id)}" data-side="${v}" class="${e.side === v ? 'on' : ''}">${v}</button>`).join('')}</span>`;
      const price = book === 'dk'
        ? `<input class="le-price" data-action="log-price" data-leg="${esc(leg.id)}" inputmode="numeric" placeholder="odds" value="${e.price != null ? esc(String(e.price)) : ''}" aria-label="Odds for ${esc(e.player || '')}">`
        : '';
      const prob = e.modelProb != null ? `<span class="le-prob">${Math.round(e.modelProb)}%</span>` : '';
      return `<div class="le-leg"><span class="le-leg-name">${esc(e.player || leg.title)}</span><span class="le-leg-what">${what}</span>${sides}${price}${prob}</div>`;
    }).join('');
    return `<div class="log-entry">
      <div class="le-head">Log this entry</div>
      <div class="le-seg" role="group" aria-label="Book">${[['pp', 'PrizePicks'], ['dk', 'DraftKings']].map(([k, v]) =>
        `<button type="button" data-action="log-book" data-book="${k}" class="${book === k ? 'on' : ''}">${v}</button>`).join('')}</div>
      ${kinds.length ? `<div class="le-seg" role="group" aria-label="Entry type">${kinds.map(([k, v]) =>
        `<button type="button" data-action="log-kind" data-kind="${k}" class="${kind === k ? 'on' : ''}">${n}-pick ${v}</button>`).join('')}</div>`
        : `<div class="le-note le-need">${n < 2 ? 'PrizePicks needs at least 2 picks — star another leg.' : 'PrizePicks entries are 6 picks at most — remove a leg.'}</div>`}
      <div class="le-legs">${rows}</div>
      <div class="le-foot">
        <label class="le-stake">Stake $<input id="logStake" data-action="log-stake" inputmode="decimal" value="${esc(String(stake))}" placeholder="10"></label>
        <button type="button" class="le-save" data-action="log-save">Save entry</button>
      </div>
      <div class="le-note">Check each line matches the app before saving — change it if you took a goblin, a demon or a moved number. Graded automatically after the games. The percentages are the model's chance for that side at that line, and disappear for a line the model didn't price.</div>
    </div>`;
  }

  async function saveLoggedEntry() {
    const legs = Object.values(state.slip);
    const book = state.logBook;
    const kind = entryKind(book, legs.length);
    if (!kind) { toast(legs.length < 2 ? 'PrizePicks needs at least 2 picks' : 'PrizePicks entries are 6 picks at most'); return; }
    const stakeEl = document.getElementById('logStake');
    const stake = Number(stakeEl ? stakeEl.value : state.logStake);
    if (!(stake > 0)) { toast('Enter a stake first'); return; }
    const entry = { book, kind, stake, legs: legs.map((l) => entryLegFrom(l, book)) };
    try {
      const r = await entriesFetch('POST', { action: 'create', entry });
      try { localStorage.setItem('aimplified_log_stake', String(stake)); } catch (e) {}
      state.slip = {}; state.logSides = {}; state.logPrices = {}; state.logLines = {}; state.logKind = { pp: null, dk: null };
      persistSlip(); renderControls(); renderBoard(); renderSlip();
      toast(r.claimed ? 'Entry logged — this device now holds your entries key' : 'Entry logged');
      if (state.entries) refreshEntries();
    } catch (e) { toast(e.message); }
  }

  function fmtMoney(v) { return v == null ? '—' : '$' + (Math.round(Number(v) * 100) / 100).toFixed(2); }
  function signedMoney(v) { if (v == null) return '—'; const n = Math.round(Number(v) * 100) / 100; return (n >= 0 ? '+$' : '−$') + Math.abs(n).toFixed(2); }

  function renderEntries() {
    const box = document.getElementById('entriesBody');
    const count = document.getElementById('entriesCount');
    if (!box) return;
    if (state.entriesError && !state.entries) {
      // A home-screen app on iPhone keeps its own storage, separate from
      // Safari's, so it arrives with a new key while the log belongs to the old
      // one. Say what to do, and open the box to do it in.
      const wrongKey = /does not open this log/.test(state.entriesError);
      box.innerHTML = `<div class="nfl-empty">${esc(state.entriesError)}${wrongKey
        ? ' This device has its own key — the Aimplified app on your home screen keeps its storage apart from Safari. Paste the key from the device you logged on below.'
        : ''}</div>` + entryKeyHtml(wrongKey);
      return;
    }
    if (!state.entries) { box.innerHTML = '<div class="nfl-empty">Loading your entries…</div>'; return; }
    const { entries, summary } = state.entries;
    const s = summary || {};
    const o = s.overall || {};
    if (count) count.textContent = `${entries.length} logged${s.open ? ` · ${s.open} open` : ''}`;
    const tile = (k, v, sub, tone) => `<div class="en-tile"><div class="en-k">${k}</div><div class="en-v${tone ? ' ' + tone : ''}">${v}</div>${sub ? `<div class="en-sub">${sub}</div>` : ''}</div>`;
    const tiles = `<div class="en-tiles">
      ${tile('Profit', signedMoney(o.profit), o.roi != null ? `ROI ${o.roi > 0 ? '+' : ''}${o.roi}%` : 'nothing settled yet', o.profit > 0 ? 'pos' : o.profit < 0 ? 'neg' : '')}
      ${tile('Entries', String(o.entries || 0), `${o.won || 0} paid more than the stake`)}
      ${tile('Legs hit', s.legs && s.legs.n ? `${s.legs.hitRate}%` : '—', s.legs && s.legs.n ? `${s.legs.hit} of ${s.legs.n}` : 'no legs decided yet')}
    </div>`;
    const typeRows = (s.byType || []).map((t) => `<tr><td>${esc(t.key)}</td><td>${t.entries}</td><td>${fmtMoney(t.staked)}</td><td class="${t.profit > 0 ? 'pos' : t.profit < 0 ? 'neg' : ''}">${signedMoney(t.profit)}</td><td>${t.roi != null ? t.roi + '%' : '—'}</td></tr>`).join('');
    const legTable = (title, rows) => rows && rows.length ? `<div class="en-block"><div class="en-h">${title}</div><table class="en-table"><tbody>${rows.map((g) =>
      `<tr><td>${esc(g.key)}</td><td>${g.hit} of ${g.n}</td><td>${g.hitRate}%</td></tr>`).join('')}</tbody></table></div>` : '';
    const analysis = (o.entries || (s.legs && s.legs.n)) ? `
      ${typeRows ? `<div class="en-block"><div class="en-h">By entry type</div><table class="en-table"><thead><tr><th>Type</th><th>Entries</th><th>Staked</th><th>Profit</th><th>ROI</th></tr></thead><tbody>${typeRows}</tbody></table></div>` : ''}
      <div class="en-two">${legTable('Legs by market', s.legsByMarket)}${legTable('Legs by model probability', s.legsByModelProb)}</div>
      <div class="en-note">${esc(s.payoutNote || '')}</div>` : '';

    const list = entries.map((e) => {
      const legs = (e.legs || []).map((l) => {
        const res = l.result;
        const mark = res === 'win' ? '<span class="en-r win">Hit</span>' : res === 'loss' ? '<span class="en-r loss">Miss</span>'
          : res === 'push' ? '<span class="en-r push">Push</span>' : res === 'void' ? '<span class="en-r push">Void</span>' : '<span class="en-r open">Open</span>';
        const what = l.market === 'ml' ? `${esc(l.player)} to win${l.side && l.side !== 'home' && l.side !== 'away' ? '' : ''}`
          : `${esc(l.side || '')} ${l.line != null ? esc(String(l.line)) : ''} ${esc(MARKET_SHORT[l.market] || l.market || '')}`;
        const auto = l.sport === 'mlb' && l.game_id && ['tb', 'hrr', 'hr', 'K', 'ml'].includes(l.market);
        const tap = res == null && !auto
          ? `<span class="en-tap">${[['win', 'Hit'], ['loss', 'Miss'], ['push', 'Push']].map(([r, t]) =>
            `<button type="button" data-action="entry-leg" data-id="${esc(e.id)}" data-idx="${l.idx}" data-result="${r}">${t}</button>`).join('')}</span>`
          : '';
        return `<div class="en-leg">${mark}<span class="en-leg-p">${esc(l.market === 'ml' ? '' : (l.player || ''))}</span><span class="en-leg-w">${what}</span>`
          + `${l.model_prob != null ? `<span class="en-leg-m">${Math.round(l.model_prob)}%</span>` : ''}`
          + `${l.actual != null ? `<span class="en-leg-a">got ${esc(String(l.actual))}</span>` : ''}${tap}</div>`;
      }).join('');
      const settled = e.status === 'settled';
      const pl = settled ? Number(e.payout) - Number(e.stake) : null;
      const day = e.date ? new Date(e.date + 'T12:00:00Z').toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
      return `<div class="en-card">
        <div class="en-card-h"><b>${esc(e.type)}</b><span>${esc(day)} · ${fmtMoney(e.stake)}${settled ? ` → ${fmtMoney(e.payout)} <span class="${pl > 0 ? 'pos' : pl < 0 ? 'neg' : ''}">${signedMoney(pl)}</span>` : ' · open'}</span></div>
        ${legs}
        <div class="en-card-f">
          <label>Paid something else? $<input data-action="entry-payout" data-id="${esc(e.id)}" inputmode="decimal" value="${e.payout_src === 'manual' ? esc(String(e.payout)) : ''}" placeholder="${settled ? esc(String(e.payout)) : ''}"></label>
          <button type="button" class="en-del" data-action="entry-delete" data-id="${esc(e.id)}">Delete</button>
        </div>
      </div>`;
    }).join('');

    box.innerHTML = tiles + analysis
      + `<div class="en-block"><div class="en-h">Entries</div>${list || '<div class="nfl-empty">Nothing logged yet. Star legs on any board, then log the entry from your slip — or add one below.</div>'}</div>`
      + manualFormHtml() + entryKeyHtml();
  }

  // For what the boards cannot star: an NFL or soccer moneyline, a DraftKings
  // market we do not carry. These legs take a one-tap result.
  function manualFormHtml() {
    const n = Math.max(1, Math.min(6, state.manualLegs));
    const legRow = (i) => `<div class="mf-leg">
      <select data-mf="sport" data-i="${i}" aria-label="Sport"><option value="nfl">NFL</option><option value="soccer">Soccer</option><option value="nba">NBA</option><option value="mlb">MLB</option><option value="other">Other</option></select>
      <input data-mf="player" data-i="${i}" placeholder="Player or team" aria-label="Player or team">
      <input data-mf="market" data-i="${i}" placeholder="Market" aria-label="Market">
      <input data-mf="line" data-i="${i}" inputmode="decimal" placeholder="Line" aria-label="Line">
      <select data-mf="side" data-i="${i}" aria-label="Side"><option>Under</option><option>Over</option><option>Win</option></select>
      <input data-mf="price" data-i="${i}" inputmode="numeric" placeholder="Odds" aria-label="Odds">
    </div>`;
    return `<details class="en-block mf"><summary>Add an entry by hand</summary>
      <div class="mf-row"><select id="mfBook" aria-label="Book"><option value="dk">DraftKings</option><option value="pp">PrizePicks</option></select>
        <select id="mfKind" aria-label="Entry type"><option value="straight">Straight</option><option value="parlay">Parlay</option><option value="power">Power</option><option value="flex">Flex</option></select>
        <label>Stake $<input id="mfStake" inputmode="decimal" placeholder="10"></label></div>
      ${Array.from({ length: n }, (_, i) => legRow(i)).join('')}
      <div class="mf-row"><button type="button" data-action="mf-add-leg">Add a leg</button><button type="button" class="le-save" data-action="mf-save">Save entry</button></div>
    </details>`;
  }

  async function saveManualEntry() {
    const val = (k, i) => { const el = document.querySelector(`[data-mf="${k}"][data-i="${i}"]`); return el ? el.value.trim() : ''; };
    const n = Math.max(1, Math.min(6, state.manualLegs));
    const legs = [];
    for (let i = 0; i < n; i++) {
      const player = val('player', i);
      if (!player) continue;
      const line = val('line', i), price = val('price', i);
      legs.push({ sport: val('sport', i), date: ptDayOf(Date.now()), player, market: val('market', i) || 'other',
        line: line === '' ? null : Number(line), side: val('side', i), price: price === '' ? null : Number(price) });
    }
    const book = (document.getElementById('mfBook') || {}).value;
    const kind = (document.getElementById('mfKind') || {}).value;
    const stake = Number((document.getElementById('mfStake') || {}).value);
    if (!legs.length) { toast('Add at least one leg'); return; }
    try {
      await entriesFetch('POST', { action: 'create', entry: { book, kind, stake, legs } });
      state.manualLegs = 1;
      toast('Entry logged');
      refreshEntries();
    } catch (e) { toast(e.message); }
  }

  // The key that opens the log. Shown so it can be carried to a second device.
  function entryKeyHtml(open) {
    let k = null; try { k = localStorage.getItem(ENTRY_KEY_STORE); } catch (e) {}
    return `<details class="en-block en-key"${open ? ' open' : ''}><summary>This device's entries key</summary>
      <p>Your entries are private to this key. To see them on another device, copy it there.</p>
      <div class="mf-row"><code>${k ? esc(k) : 'none yet — it is created when you save your first entry'}</code>${k ? '<button type="button" data-action="entry-key-copy">Copy</button>' : ''}</div>
      <div class="mf-row"><input id="entryKeyIn" placeholder="Paste a key from another device" aria-label="Entries key"><button type="button" data-action="entry-key-use">Use this key</button></div>
    </details>`;
  }

  async function refreshTrackRecord() {
    if (!LIVE_MODE) return;
    try {
      const tr = await fetchJson('/api/track-record');
      if (tr && typeof tr === 'object') {
        state.trackRecord = tr;
        renderTodayCard();
        renderEraNote();
        renderProofStrip();
        renderRecord();
        renderCalibration();
        renderRoi();
        renderYesterdayCard();
      }
    } catch (e) {
      console.warn('Track record refresh failed:', e.message);
    }
  }

  // ---------------------------------------------------------------------
  // HERO — "Tonight's Ace Duel". Auto-selects the marquee upcoming matchup
  // (highest combined projected Ks) from the live board and renders it from
  // real data. Leaves the static mock hero in place when the board isn't live.
  // ---------------------------------------------------------------------
  function heroDateLabel(ms) {
    try {
      return new Intl.DateTimeFormat('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' })
        .format(new Date(ms)).replace(',', '');
    } catch (e) { return ''; }
  }
  function lastName(name) {
    const parts = String(name || '').trim().split(/\s+/);
    return parts.length ? parts[parts.length - 1] : String(name || '');
  }
  // The league had not posted this starter, so the worker filled him in from
  // ESPN (fillMissingProbables). The projection behind him is the ordinary one
  // — same model, same StatsAPI season line, because the name is resolved back
  // to a real person id before anything is computed. What is NOT confirmed is
  // who is throwing, and a reader about to take a number off this row should be
  // told that rather than left to assume MLB said so. Marked, never hidden, and
  // never silently swapped: a side MLB has named is not sourced this way.
  function espnTag(p) {
    return (p && p.probableSource === 'espn')
      ? ' <span class="mp-src" title="Probable from ESPN — MLB has not posted this starter yet">ESPN</span>'
      : '';
  }

  function heroBar(label, badge, fillPct, tone) {
    const w = Math.max(2, Math.min(98, fillPct));
    return `<div class="row"><span class="stat">${esc(label)}</span><div class="track"><div class="fill ${tone}" style="width:${w}%"></div></div><span class="badge ${tone}">${esc(String(badge))}</span></div>`;
  }
  function heroSide(p, isLead) {
    const handLabel = p.hand === 'L' ? 'LHP' : p.hand === 'R' ? 'RHP' : '';
    const meta = [p.team, handLabel, p.era ? p.era + ' ERA' : ''].filter(Boolean).join(' · ');
    const bars = [];
    if (typeof p.k9 === 'number' && p.k9 > 0) {
      const t = p.k9 >= 10 ? 'elite' : p.k9 >= 8 ? 'good' : 'low';   // good-for-play heat
      bars.push(heroBar('K/9', p.k9.toFixed(1), (p.k9 - 5) / 8 * 100, t));
    }
    if (typeof p.oppKpct === 'number' && p.oppKpct > 0) {
      const t = p.oppKpct >= 23 ? 'elite' : p.oppKpct >= 20 ? 'good' : 'low'; // whiffy / avg / contact
      bars.push(heroBar('Opp K%', p.oppKpct, (p.oppKpct - 16) / 12 * 100, t));
    }
    if (p.market && p.market.modelOver != null) {
      // Clear-line % = the model's chance the pitcher goes over (clears) his
      // line. It's a model output, so it takes the model (cyan) color.
      const mo = p.market.modelOver;
      bars.push(heroBar('Clear-line %', mo, mo, 'model'));
    }
    const lineTxt = p.market ? ` · Line: O/U ${p.market.line}` : '';
    const badge = isLead ? '<span class="badge-edge">◆ Model edge</span>' : '';
    return `
      <div class="side">
        ${badge}
        <div class="name">${esc(p.fullName || p.name)}</div>
        <div class="team">${esc(meta)}${espnTag(p)}</div>
        <div class="proj">
          <div class="label"><span class="label-long">Projected strikeouts</span><span class="label-short">Proj Ks</span></div>
          <div class="num">${p.proj}</div>
          <div class="ci">80% interval: ${p.lo} – ${p.hi}${lineTxt}</div>
        </div>
        <div class="pct">${bars.join('')}</div>
      </div>`;
  }
  function kellyUnits(prob, price) {
    const dec = price > 0 ? price / 100 + 1 : 100 / (-price) + 1;
    const b = dec - 1;
    const f = (prob * dec - 1) / b;
    if (f <= 0) return 0;
    // Half-Kelly, 1u = 1% of bankroll, capped at 2.5u (edges are still being calibrated).
    return Math.min(2.5, Math.round(f * 0.5 * 100 * 10) / 10);
  }
  // Honest hero placeholder for the fade hero. Three states, not two: 'nolines'
  // means nothing was priced because the two-way lines are not up, which is very
  // different from 'none' — evaluated the slate and nothing cleared the bar.
  // Saying "no under clears our threshold" when we never had a line to measure
  // claims work we did not do, and "the projections are on the board below"
  // points at an empty board.
  // The hero's "Why" — a price-play argument built only from numbers we have,
  // each stated as exactly what it is. Two DISTINCT spreads live here and must
  // not be conflated:
  //   priceEdge  = model P(under) − break-even implied by the price you'd bet.
  //   f.edge     = model P(under) − the SHARP FAIR line (what the board's % is).
  // They are different quantities; an earlier draft called the first one "the
  // +6.2% edge", which was the second. The price-play frame only holds when the
  // model actually beats the price (priceEdge > 0) — because the board edge is
  // measured against fair, not against the book, the two can disagree in sign,
  // so we fall back to a plain projection line when it does.
  function heroWhy(f, pUnder, breakevenPct, cushion, priceStr, propLabel) {
    const proj = `it projects <b>${f.projVal}</b>, ${cushion > 0 ? `a <b>${cushion}</b> cushion under the ${esc(String(f.line))} line` : `right at the ${esc(String(f.line))} line`}`;
    if (pUnder != null && breakevenPct != null && pUnder > breakevenPct) {
      const priceEdge = Math.round((pUnder - breakevenPct) * 10) / 10;
      return `This is a price play, not a projection play. At <b>${priceStr}</b> the Under only needs <b>${breakevenPct}%</b> to turn a profit, and the model gives it <b>${pUnder}%</b> — <b>${priceEdge} pts</b> clear of break-even, ${proj}. The board's <b>+${f.edge}%</b> measures that same price against the sharp fair line, where casual over-money shades the Under cheapest.`;
    }
    return `Casual money pounds the over on a name like ${esc(f.name)}, so the book sets this line high. The model projects <b>${f.projVal} ${esc(propLabel.toLowerCase())}</b>${cushion > 0 ? `, a <b>${cushion}</b> cushion under the ${esc(String(f.line))} line` : `, right at the ${esc(String(f.line))} line`}. That gap is the <b>+${f.edge}%</b> edge vs. the sharp fair line.`;
  }

  // Four states, not three. 'closed' was previously folded into 'nolines', so a
  // finished slate said "Waiting on Tonight's Lines" — waiting on something that
  // had already been and gone.
  const HERO_PLACEHOLDER = {
    loading: ['Loading tonight’s fades…', 'Tonight’s Slate',
      'Pulling tonight’s batter props, model projections, and DK/FD lines…'],
    nolines: ['Lines Pending', 'Waiting on Tonight’s Lines',
      'Books haven’t posted two-way batter lines yet. The milestone markets (“2+ Total Bases”) usually go up first, but those quote only the over — we need both sides to strip the vig and find a fair number. Nothing to price until then.'],
    closed: ['Market Closed', 'Tonight’s Games Are Underway',
      'Books pull batter props once a game starts, so there is nothing left to price tonight. The board returns with tomorrow’s slate — the graded record below does not move in the meantime.'],
    feed: ['Feed Unavailable', 'Odds Feed Is Down',
      'We can’t reach the pricing data right now, so nothing on tonight’s slate can be priced. This is on us, not the sportsbooks — the graded record below is unaffected and does not move while the feed is out.'],
    none: ['Tonight’s Fades', 'No Fade Meets the Bar Tonight',
      'No batter under clears the bar tonight — so we post nothing. The projections are on the board below; we only lead with a fade when the price is better than the model thinks the outcome is worth.'],
  };
  function renderHeroPlaceholder(kind) {
    const [eyebrow, title, body] = HERO_PLACEHOLDER[kind] || HERO_PLACEHOLDER.none;
    el.heroEyebrow.textContent = eyebrow;
    el.heroTitle.innerHTML = title;
    el.heroDuel.innerHTML = `<div class="hero-empty"><p>${body}</p></div>`;
  }

  // The MLB hero's standing line, under its title. index.html served it until
  // 2026-11-16; it ships the hero empty now, so the served page doesn't read as
  // an MLB site, and this fills it on load.
  const HERO_SUB = 'The public bets overs. We fade them. Batter props are the one market where casual money is reliably wrong — books shade the over up, and the <b>under is the value</b>. Every play below is priced against that.';
  // Its legend, the same way: what Edge / Play-Pass / CLV mean, for newcomers.
  const HERO_LEGEND = [
    ['hl-edge', 'Edge', 'Our fair price vs. the market. Positive means there\'s value on the board.'],
    ['hl-tier', 'Play / Pass', 'Whether the price beats what our model thinks the outcome is worth. We post the plays and skip the rest — and we don\'t rank them, because our graded record doesn\'t show one play is stronger than another.'],
    ['hl-clv', 'CLV', 'Did the line move our way after we posted? Season-long proof we\'re early.'],
  ].map(([cls, k, d]) => `<div class="hl-card"><div class="hl-k ${cls}">${k}</div><div class="hl-d">${d}</div></div>`).join('');
  // HERO — tonight's sharpest batter-under fade. Auto-selects the highest-edge
  // priced UNDER from the live batter feed and renders the market-vs-line scale.
  function renderHero() {
    if (el.heroSub) el.heroSub.innerHTML = HERO_SUB;
    if (el.heroLegend && !el.heroLegend.firstChild) el.heroLegend.innerHTML = HERO_LEGEND;
    // Offline demo: the loading hero, as index.html used to ship it.
    if (!LIVE_MODE) { renderHeroPlaceholder('loading'); return; }
    const batters = state.liveBatters;
    if (batters === null) { renderHeroPlaceholder('loading'); return; }
    // Empty array = nothing was priced at all (no two-way lines), which is a
    // different story from a full slate where no under cleared the bar.
    // No batter rows means one of two very different things: the books have not
    // posted yet, or they have already pulled. The slate itself says which.
    if (!batters.length) {
      renderHeroPlaceholder(state.feedError ? 'feed' : slateStarted() ? 'closed' : 'nolines');
      return;
    }
    const qualifies = (g) => g.side === 'Under' && g.odds != null && g.line != null
      && typeof g.projVal === 'number' && isPlayTier(g.tier);
    const unders = batters.filter(qualifies);
    const preview = unders.filter((g) => g.status === 'Preview');
    const pool = preview.length ? preview : unders;
    if (!pool.length) {
      // "No fade meets the bar" claims we looked at prices and none cleared. That
      // is only true if there were prices to look at. With a projection-only board
      // nothing could be evaluated, so it gets the same story the empty board got.
      const anyPriced = batters.some((g) => g.odds != null);
      renderHeroPlaceholder(anyPriced ? 'none'
        : state.feedError ? 'feed' : slateStarted() ? 'closed' : 'nolines');
      return;
    }
    const f = pool.reduce((m, g) => (!m || (g.edge || 0) > (m.edge || 0) ? g : m), null);

    const propLabel = f.marketLabel || 'prop';
    const priceStr = f.odds > 0 ? '+' + f.odds : String(f.odds);
    const pUnder = typeof f.modelOver === 'number' ? Math.round((100 - f.modelOver) * 10) / 10 : null;
    // Break-even: the win rate the posted price alone demands, straight from the
    // odds — no model in it. Pairing it with the model's P(under) turns the pitch
    // from "trust our projection" into arithmetic anyone can check: the edge is
    // exactly model P minus break-even.
    const breakevenPct = oddsBreakeven(f.odds); // shared helper — one definition
    const kelly = pUnder != null ? kellyUnits(pUnder / 100, f.odds) : 0;
    const cushion = Math.round((f.line - f.projVal) * 100) / 100;
    const axisMax = f.line <= 1 ? 2 : Math.max(4, Math.ceil(f.line + 1.5));
    const pct = (v) => Math.max(4, Math.min(96, v / axisMax * 100));
    const lp = pct(f.line), mp = pct(f.projVal);
    let ticks = ''; for (let i = 0; i <= axisMax; i++) ticks += `<span>${i}</span>`;

    el.heroEyebrow.textContent = `Tonight's Sharpest Fade · ${heroDateLabel(f.timeMs || f.time)} · ${f.timeLabel || ''}`.replace(/ · $/, '');
    el.heroTitle.innerHTML = `${esc(f.name)} <span class="vs">·</span> ${esc(propLabel)}`;

    // Keyed on the pick, so the hero's scale draws itself when tonight's fade
    // first resolves (or changes) and holds still through the refresh cycle.
    el.heroDuel.innerHTML = `
      <div class="fade-card${barsIn('hero:' + f.id)}">
        <div class="fc-top">
          <div>
            <div class="fc-pick">UNDER ${esc(String(f.line))} ${esc(propLabel)} <span class="fc-odds">(${priceStr})</span></div>
            <div class="fc-meta">${esc([f.team, f.matchup, f.timeLabel, "tonight's largest model-vs-line gap"].filter(Boolean).join(' · '))}</div>
          </div>
        </div>
        <div class="fc-scale-wrap">
          <div class="fc-scale-label"><span>Where the model lands vs. the market line</span><span>${esc(propLabel)}</span></div>
          <div class="fc-tagrow">
            <span class="fc-model">Model ${f.projVal}</span>
            <span class="fc-linetag">Line ${esc(String(f.line))}</span>
          </div>
          <div class="fc-track">
            <div class="fc-under-zone" style="width:${lp}%"></div>
            <span class="fc-under-tag">◄ Value: Under</span>
            <span class="fc-over-tag" style="left:${Math.min(86, lp + 8)}%">Over — public side</span>
            ${mp < lp ? `<span class="fc-gap" style="left:${mp}%;width:${lp - mp}%"></span>` : ''}
            <span class="fc-dot" style="left:${mp}%"></span>
          </div>
          <div class="fc-axis">${ticks}</div>
        </div>
        <div class="pick-strip has-play">
          ${tierChip(f.tier)}
          <span class="pick">${esc(f.name)} <b>UNDER ${esc(String(f.line))} ${esc(propLabel)}</b> <span class="pick-odds">(${priceStr})</span></span>
          <span class="tier">${kelly > 0 ? kelly + 'u Kelly' : ''}</span>
          <span class="edge">+${f.edge}% edge</span>
          <button class="hero-add" data-action="hero-add" data-id="${esc(f.id)}">★ Add to slip</button>
        </div>
        <div class="hero-why"><span class="wk">Why</span><span>${heroWhy(f, pUnder, breakevenPct, cushion, priceStr, propLabel)}</span></div>
        <div class="hero-note">Fair-value read priced on DK/FD lines. Availability and exact lines vary by book/app — confirm the Under is offered before placing.</div>
      </div>`;
  }

  function renderAll() {
    renderTheme();
    renderTicker();
    renderWinProb();
    renderHero();
    renderLiveNow();
    renderInjuryAlerts();
    renderControls();
    renderBoard();
    renderComparePanel();
    renderSlip();
    renderCalibration();
  }

  // ---------------------------------------------------------------------
  // ACTIONS
  // ---------------------------------------------------------------------

  function toggleTheme() {
    state.theme = state.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('aimplified_theme', state.theme); } catch (e) {}
    renderAll();
  }

  function setFilter(f) {
    state.filter = f;
    renderControls();
    renderBoard();
  }

  function setView(v) {
    // The Run Line tab was removed 2026-09-17 (31-54, -18.2u on 85 graded
    // games, and no longer logged or bought). Its rendering code is left dormant
    // rather than unpicked from shared helpers; this keeps any stray reference
    // to the view from opening an empty board.
    if (v === 'runline') v = 'batter';
    if (state.boardView === v) return;
    state.boardView = v;
    state.filter = 'all';       // tiers differ between views
    state.expandedId = null;
    state.compareIds = [];
    // Sort and search are scoped to the board too. A stored sort key can be
    // meaningless on the next view, and a search for a batter's name matches
    // nothing on a board of games — leaving either in place makes the new tab
    // open filtered or reordered for reasons the reader cannot see.
    state.sortBy = defaultSortKey();
    state.sortDir = null;
    state.searchQuery = '';
    if (el.searchInput) el.searchInput.value = '';
    if (v === 'batter' && !battersLive()) refreshBatters(); // lazy first load
    renderViewChrome();
    renderLineupAlerts();
    renderControls();
    renderBoard();
    renderComparePanel();
  }

  // Honest "context, not plays" banner on the de-listed markets (K props and
  // moneyline). The batter board is the only one that posts plays; these show the
  // model's read so nothing's hidden, but the graded record has no edge to bet.
  // No moneyline entry: moneyline is the owner's main market, and a banner
  // arguing against it on every visit was noise, not disclosure (2026-09-25).
  const CTX_BANNERS = {
    kprops: ['Projections · not plays', 'Our graded record found <b>no betting edge in strikeout props</b> — the market prices them efficiently. The projections stay because they’re honest analysis, but we don’t post K bets we wouldn’t make ourselves.'],
    runline: ['Context · not plays', 'The run line is <b>not graded and not posted</b> — no track record stands behind it. It is shown so the model’s read on the 1.5 is visible next to the moneyline, and the two can be compared. Treat it as analysis only.'],
  };
  // True when the batter board is populated but nothing on it carries a price --
  // the projection survived a feed outage, the pricing did not.
  function batterModelOnly() {
    const rows = state.liveBatters;
    return isBatter() && LIVE_MODE && !!(rows && rows.length) && rows.every((r) => r.tier === 'model');
  }
  // "out for 6 min" tells a reader whether this is a blip or a sustained outage —
  // the same 401 reads very differently at 30 seconds and at three hours.
  function outageAgeLabel() {
    if (!state.feedOutageSince) return 'just now';
    const mins = Math.floor((Date.now() - state.feedOutageSince) / 60000);
    if (mins < 1) return 'out for <1 min';
    if (mins < 60) return `out for ${mins} min`;
    const h = Math.floor(mins / 60);
    return `out for ${h}h ${mins % 60}m`;
  }
  // Saying when the next attempt lands is what makes the Retry button optional
  // rather than the only way to find out whether anything is happening.
  function retryCountdownLabel() {
    const ms = (state.feedNextRetry || 0) - Date.now();
    if (ms <= 0) return 'retrying…';
    const s = Math.ceil(ms / 1000);
    return `auto-retry in ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }
  // ---- Lineup alerts -----------------------------------------------------
  // A pulled row is one the model can no longer stand behind: his team posted a
  // card and he is not on it. The bar exists because that row used to vanish, and
  // a row that disappears silently is worse than one that says why — especially
  // one already starred.
  //
  // Availability is not a pricing question. These render identically whether the
  // odds feed is up or down, and the copy never mentions prices: a batter who is
  // not playing is not waiting on a line.
  function pulledRows() {
    const rows = state.liveBatters || [];
    return rows.filter((r) => r.pulled);
  }

  // Why he is out, from the injuries feed where it knows. Absent from that list
  // means a late scratch or a rest day — we say "out of the lineup", which is
  // what the lineup card actually told us, rather than guessing at a reason.
  function pullReason(row) {
    const inj = state.liveInjuries || [];
    const last = String(row.name || '').split(' ').pop().toLowerCase();
    const hit = inj.find((i) => {
      const t = String(i.text || '').toLowerCase();
      return last.length > 2 && t.includes(last) && (!row.team || t.includes(String(row.team).toLowerCase()));
    });
    return hit && hit.time ? hit.time : 'Out of lineup';
  }

  function renderLineupAlerts() {
    const host = el.lineupAlerts;
    if (!host) return;
    const pulled = pulledRows();
    // Batter board only. OUT holds batters, and the other three boards render
    // pitchers and games, so no pulled state can reach them. If pitcher
    // scratches are ever added, every rule here applies there too.
    if (!isBatter() || !pulled.length) { host.hidden = true; host.innerHTML = ''; return; }

    const n = pulled.length;
    // A slate can strand a dozen rows, and at ~120px each that was 1.7 screens of
    // alerts standing between the reader and the board. The bar's job is to warn,
    // not to be the page — so it shows a few and folds the rest behind a count.
    const LA_VISIBLE = 4;
    const folded = !state.alertsAll && n > LA_VISIBLE;
    const shown = folded ? pulled.slice(0, LA_VISIBLE) : pulled;

    host.innerHTML = `<div class="la-head">`
      + `<span class="la-dot"></span>`
      + `<span class="la-title">Lineup alerts</span>`
      + `<span class="la-count">${n} row${n === 1 ? '' : 's'} pulled</span>`
      + `<span class="la-note">not on tonight’s card — these cannot be posted</span>`
      + `</div>`
      + shown.map((r) => {
        // What the board loses by his absence. wasTier is the only place a
        // pulled row's former standing is allowed to appear.
        const was = r.wasEdge != null
          ? `was a play at +${r.wasEdge.toFixed(1)}%`
          : r.wasTier === 'pass' ? 'was a pass'
          : r.wasTier === 'model' ? 'was a projection'
          : 'pulled from the board';
        // The row itself carries the action, so the phone can drop the button and
        // still be tappable — the design's "tapping a line filters the board".
        // The button stays on desktop, where there is room for an explicit target.
        return `<div class="la-row" data-action="alert-view" data-name="${esc(r.name)}"`
          + ` role="button" tabindex="0" aria-label="Filter the board to ${esc(r.name)}">`
          + `<span class="la-tag">${esc(pullReason(r))}</span>`
          + `<span class="la-name">${esc(r.name)}</span>`
          + `<span class="la-team">${esc(r.team || '')}</span>`
          + `<span class="la-impact">pulled from the board — ${esc(was)}</span>`
          // The phone gets the verdict alone, on the same line. The full sentence
          // needs a second row at 375px, which is what made the bar enormous.
          // The bar's heading already says "pulled", so the phone line is only
          // what he was worth; the name gets the width back.
          + `<span class="la-short">${esc(r.wasEdge != null ? `was +${r.wasEdge.toFixed(1)}%` : was)}</span>`
          + `<button type="button" class="la-view" data-action="alert-view" data-name="${esc(r.name)}">View →</button>`
          + `</div>`;
      }).join('')
      + (n > LA_VISIBLE
        ? `<button type="button" class="la-more" data-action="alerts-more">${folded
            ? `Show ${n - LA_VISIBLE} more pulled row${n - LA_VISIBLE === 1 ? '' : 's'} →`
            : 'Show fewer'}</button>`
        : '');
    host.hidden = false;
  }

  function renderViewChrome() {
    renderEraNote();
    // The tabnote opens "Plays = batter unders only", which describes this tab
    // and only this tab. On the three analysis tabs it was 177px explaining a
    // board the reader is not looking at, directly above a context banner
    // explaining the one they are. The banner is the accurate disclosure there,
    // so the note steps aside rather than both being shown.
    // It also steps aside when nothing is priced: promising "plays" above a board
    // that has none, and can have none, describes a board that isn't there.
    if (el.tabnote) el.tabnote.hidden = state.boardView !== 'batter' || batterModelOnly();
    if (!el.kCtxBanner) return;
    // A priced-out batter board gets the same disclosure the analysis tabs get,
    // because that is exactly what it has become for as long as the feed is down.
    if (batterModelOnly()) {
      // Why there is no price decides who the reader should be waiting on, so the
      // two causes never share a sentence. A feed outage is ours; an unposted
      // market is the books', and normal this far from first pitch.
      const fe = state.feedError;
      const why = !fe
        ? 'books haven’t posted two-way batter lines yet'
        : fe.kind === 'quota' ? 'our data plan is out of credits'
          : 'we can’t reach the pricing feed';
      const blame = fe
        ? 'This is on us, not the sportsbooks.'
        : 'Nothing is wrong — the market simply isn’t up yet.';
      // Split the board into what survived and what didn't, rather than leading
      // with the failure. The reader's real question is "is anything here still
      // worth reading", and the answer is yes — so answer it first.
      //
      // NOTE: "every projection below" is only true while nothing can be withdrawn
      // from the board. When lineup alerts land, a scratched batter's projection is
      // pulled and this must become "every projection we still have", pointing at
      // the alert bar. Feed state and lineup state are independent; this sentence
      // covers one of them and must be revisited when the other exists.
      const still = 'every projection on the board, its matchup, first pitch and opposing starter';
      const waiting = 'the edge, the play/pass call, and posting';
      el.kCtxBanner.className = 'ctx-banner ctx-banner-outage';
      el.kCtxBanner.innerHTML = `<div class="cb-head">`
        + `<span class="cb-dot"></span>`
        + `<b>${fe ? 'Book prices are out — you’re seeing projections only'
          : 'No lines posted yet — you’re seeing projections only'}</b>`
        + (fe ? `<span class="cb-age">${outageAgeLabel()}</span>` : '')
        + `</div>`
        + `<p class="cb-body">${why.charAt(0).toUpperCase() + why.slice(1)}, so nothing tonight can be `
        + `measured against a line. <b>Still good below:</b> ${still}. `
        + `<b>Waiting on prices:</b> ${waiting}. `
        + `The graded record is unaffected and does not move while this lasts. ${blame}</p>`
        + (fe ? `<div class="cb-act">`
          + `<button type="button" class="cb-retry" data-action="feed-retry"${
            Date.now() < state.feedRetryAllowedAt ? ' disabled' : ''}>Retry now</button>`
          + `<span class="cb-next">${retryCountdownLabel()}</span>`
          + `</div>` : '');
      el.kCtxBanner.hidden = false;
      return;
    }
    const b = CTX_BANNERS[state.boardView];
    el.kCtxBanner.className = 'ctx-banner'; // drop the outage variant if it was on
    if (b) {
      el.kCtxBanner.innerHTML = `<span class="ctx-banner-tag">${b[0]}</span><span>${b[1]}</span>`;
      el.kCtxBanner.hidden = false;
    } else {
      el.kCtxBanner.hidden = true;
    }
  }

  // Data-gated era note. Three ways it stays silent rather than misleading:
  // no track record yet, no eraEdge in the payload (older Worker, or nothing
  // graded in this era), or a tab that posts no plays. It never renders a
  // hardcoded claim — every word comes from what actually graded.
  function renderEraNote() {
    if (!el.eraNote) return;
    const ee = state.trackRecord && state.trackRecord.eraEdge;
    if (!ee || !ee.n || state.boardView !== 'batter') { el.eraNote.hidden = true; return; }
    // The backend already decides `established`; the UI must not re-derive it
    // from roi alone, or a positive-but-untested number would read as proven.
    el.eraNote.classList.toggle('is-sig', !!ee.established);
    el.eraNote.innerHTML = ee.established
      ? `<b>${ee.n}</b> graded this era · edge significant <b>p ${ee.roiP}</b>`
      : `<b>${ee.n}</b> graded this era · edge not yet significant`;
    el.eraNote.title = `${ee.era} · ${ee.record} · ROI ${ee.roi > 0 ? '+' : ''}${ee.roi}%`
      + (ee.roiP != null ? ` · two-tailed p ${ee.roiP}` : ' · too few graded picks to test')
      + '. Current pricing era only — the headline record spans every era.';
    el.eraNote.hidden = false;
  }

  // Click a different key → switch to it at its natural direction. Click the key
  // you're already on → flip the direction. Mirrors how every sortable table
  // behaves, so no explaining needed.
  function setSort(key) {
    if (state.sortBy === key) {
      state.sortDir = sortDir() === 'desc' ? 'asc' : 'desc';
    } else {
      state.sortBy = key;
      state.sortDir = SORT_DEFAULT_DIR[key] || 'desc';
    }
    renderControls();
    renderBoard();
  }

  function toggleExpand(id) {
    // Closing or switching rows retires the open panel's key so its bars play
    // again next time it's opened.
    retirePanelBars();
    state.expandedId = state.expandedId === id ? null : id;
    renderBoard();
  }

  // The slip is keyed per view, so the same game can carry a K-props leg, a
  // moneyline leg, and batter legs independently.
  function legIdFor(g) {
    if (isBatter()) return 'batter:' + g.id;
    return (isML() ? 'ml:' : 'kprops:') + g.id;
  }

  // The facts a leg is graded on, captured when it is starred. The slip's title
  // and subline are for reading; the entry log needs the player, the game and
  // BOTH lines — PrizePicks often hangs a different number from the book, and an
  // entry has to be graded at the number it was actually played at.
  const ptDayOf = (ms) => (ms ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles',
    year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms)) : null);
  const pkOf = (id) => { const m = /(\d{5,})/.exec(String(id || '')); return m ? Number(m[1]) : null; };
  const pct1 = (v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : null);
  function batterSpec(g) {
    const m = (g.batterMarkets || []).find((x) => x.metric === g.metric) || {};
    return { sport: 'mlb', date: ptDayOf(g.time || g.timeMs), gamePk: g.gamePk != null ? g.gamePk : null,
      playerId: g.playerId != null ? g.playerId : null, player: g.name || g.matchup, team: g.team || null,
      market: g.metric, side: g.side === 'Over' ? 'Over' : 'Under',
      book: { line: g.line != null ? g.line : null, price: typeof g.odds === 'number' ? g.odds : null,
        under: typeof g.modelOver === 'number' ? pct1(100 - g.modelOver) : null },
      pp: m.pp && m.pp.point != null ? { line: m.pp.point, under: pct1(m.pp.modelUnder) } : null };
  }
  // The starter a K row headlines: the one its pick names.
  function kLeadOf(g) {
    const ps = Array.isArray(g.projRows) ? g.projRows : [];
    return ps.find((x) => x && x.name && String(g.pick || '').startsWith(x.name)) || ps.find((x) => x && x.pp) || ps[0] || null;
  }
  // `pIn` names a starter outright (the breakdown's per-arm add); without it the
  // spec follows the row's headline, as the row star and the hero always have.
  function kSpec(g, pIn) {
    const p = pIn || kLeadOf(g);
    if (!p) return null;
    const mk = p.market || {};
    // From the arm's own market, which the row's pick is built from. The pick
    // TEXT abbreviates ("H. Smith O 4.5 Ks"), and reading it for "Over" scored
    // every starred K over as an under — in the parlay read and in the entry
    // log's default side alike. The text is the fallback for a row with no market.
    const side = mk.side === 'Over' || mk.side === 'Under' ? mk.side
      : (/\b(Over|O)\s+\d/.test(String(g.pick || '')) ? 'Over' : 'Under');
    return { sport: 'mlb', date: ptDayOf(g.timeMs || g.time), gamePk: pkOf(g.id),
      playerId: p.id != null ? p.id : null, player: p.fullName || p.name, team: p.team || null,
      market: 'K', side,
      book: { line: mk.line != null ? mk.line : null,
        price: pIn ? (typeof mk.price === 'number' ? mk.price : null) : (typeof g.odds === 'number' ? g.odds : null),
        under: typeof mk.modelOver === 'number' ? pct1(100 - mk.modelOver) : null },
      pp: p.pp && p.pp.point != null ? { line: p.pp.point, under: pct1(p.pp.modelUnder) } : null };
  }
  function mlSpec(g) {
    const ml = g.ml || {};
    if (!ml.teamAbbr) return null;
    return { sport: 'mlb', date: ptDayOf(g.timeMs || g.time), gamePk: pkOf(g.id), player: ml.teamAbbr, team: ml.teamAbbr,
      market: 'ml', side: ml.teamAbbr === ml.homeAbbr ? 'home' : 'away',
      book: { line: null, price: typeof ml.price === 'number' ? ml.price : null, win: pct1(ml.winProb) }, pp: null };
  }
  function buildLeg(g) {
    if (isML()) {
      const ml = g.ml || {};
      return { id: legIdFor(g), board: 'ML', title: ml.pick || '—', sub: g.matchup, odds: typeof ml.price === 'number' ? ml.price : null, tier: ml.tier, edge: typeof ml.edge === 'number' ? ml.edge : null, spec: mlSpec(g) };
    }
    if (isBatter()) {
      // g.matchup is the batter name; g.subline is "EVENT · TIME".
      return { id: legIdFor(g), board: 'Batter', title: `${g.matchup} ${g.pick}`, sub: (g.subline || '').split(' · ')[0], odds: typeof g.odds === 'number' ? g.odds : null, tier: g.tier, edge: typeof g.edge === 'number' ? g.edge : null, spec: batterSpec(g) };
    }
    return buildKPropLeg(g);
  }
  // K-prop leg from a raw game, independent of the active board view — so the
  // hero's "Add to slip" adds exactly what the board's star would for that game.
  function buildKPropLeg(g) {
    return { id: 'kprops:' + g.id, board: 'K Prop', title: g.pick, sub: g.matchup, odds: typeof g.odds === 'number' ? g.odds : null, tier: g.tier, edge: typeof g.edge === 'number' ? g.edge : null, spec: kSpec(g) };
  }
  // Either starter, from the breakdown. The arm the row headlines keeps the row
  // star's id, so starring him in either place is the same leg, never two.
  function kLegIdFor(g, p) {
    return p === kLeadOf(g) ? 'kprops:' + g.id : `kprops:${g.id}:${p.id != null ? p.id : p.name}`;
  }
  function buildKPitcherLeg(g, p) {
    if (p === kLeadOf(g)) return buildKPropLeg(g);
    const m = p.market || {};
    return { id: kLegIdFor(g, p), board: 'K Prop',
      // The row's own format, so the two arms of one game read alike in the slip.
      title: m.line != null ? `${p.name} ${m.side === 'Over' ? 'O' : 'U'} ${m.line} Ks` : `${p.name} Ks`, sub: g.matchup,
      odds: typeof m.price === 'number' ? m.price : null, tier: m.tier,
      edge: typeof m.edge === 'number' ? m.edge : null, spec: kSpec(g, p) };
  }
  // A Today's-card leg, at PrizePicks' number. It is a different bet from the
  // board row's — the card ranks the under at PP's line in whichever market
  // ranks best, the row leads with the book line — so it is its own leg.
  function buildPpLeg(x) {
    return { id: x.legId, board: 'PrizePicks', title: `${x.player} Under ${x.point} ${x.market}`,
      sub: x.when ? String(x.when).replace(/ PT$/, '') : '', odds: null, tier: null, edge: null, spec: x.spec };
  }
  // ---- legs from the other sports' boards (2026-10-04) ----------------------
  // Those boards render their own rows, so a star there cannot look its row up
  // the way the MLB board's does. Each leg is built when its row is drawn and
  // held here under its id; a tap on the star looks it up. A leg already in the
  // slip is found in the slip even after its row has gone.
  const LEG_OFFERS = new Map();
  function offerLeg(leg) { LEG_OFFERS.set(leg.id, leg); return leg.id; }
  function offerStar(leg, label) {
    const on = !!state.slip[offerLeg(leg)];
    return `<span class="leading${on ? ' tracked' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" role="button" tabindex="0" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(label || leg.title)} ${on ? 'from' : 'to'} your slip" title="${on ? 'In your slip' : 'Add to slip'}">${on ? '★' : '☆'}</span>`;
  }
  function offerButton(leg, label) {
    const on = !!state.slip[offerLeg(leg)];
    return `<button type="button" class="k-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="${on}">${on ? '★' : '☆'} ${esc(label)}</button>`;
  }
  const impliedPct = (p) => (typeof p !== 'number' ? null : (p < 0 ? -p / (-p + 100) : 100 / (p + 100)) * 100);
  const r1 = (v) => (typeof v === 'number' ? Math.round(v * 10) / 10 : null);
  // An NFL game is keyed by its matchup and day: the moneyline row and the
  // yardage rows carry no shared event id, but both write "PIT @ CLE".
  const nflGameKey = (game, commence) => `${game}|${ptDayOf(Date.parse(commence)) || ''}`;
  function nflMlLeg(g, team) {
    const home = team === g.home;
    const price = team === g.pickTeam ? g.pickPrice : (home ? g.home_price : g.away_price);
    const fair = team === g.pickTeam ? g.pickFair : (home ? g.home_fair : g.away_fair);
    const imp = impliedPct(price);
    return { id: `nfl:ml:${g.id}:${team}`, board: 'NFL ML', title: `${nflNick(g, team)} ML`, sub: `${nflNick(g, g.away)} @ ${nflNick(g, g.home)}`,
      odds: typeof price === 'number' ? price : null, tier: null,
      edge: fair != null && imp != null ? r1(fair - imp) : null,
      spec: { sport: 'nfl', date: ptDayOf(Date.parse(g.commence)), gamePk: nflGameKey(`${g.away} @ ${g.home}`, g.commence),
        player: team, team, market: 'ml', side: home ? 'home' : 'away',
        book: { line: null, price: typeof price === 'number' ? price : null, win: fair != null ? r1(fair) : null }, pp: null } };
  }
  // NBA names are city plus nickname, and every nickname is unique; the
  // nickname is what fits a phone row (the "Trail Blazers" are "Blazers").
  const nbaNick = (name) => String(name || '').trim().split(/\s+/).pop();
  // Who an NBA row's player faces (2026-11-05). A leg carries ESPN's team code
  // and the odds feed's full names, and nothing ties the two together: "NY" is
  // the Knicks, "UTAH" the Jazz. A code it doesn't know shows the game, not a guess.
  const NBA_CODE_NICK = { ATL: 'Hawks', BKN: 'Nets', BOS: 'Celtics', CHA: 'Hornets', CHI: 'Bulls', CLE: 'Cavaliers', DAL: 'Mavericks', DEN: 'Nuggets', DET: 'Pistons', GS: 'Warriors',
    HOU: 'Rockets', IND: 'Pacers', LAC: 'Clippers', LAL: 'Lakers', MEM: 'Grizzlies', MIA: 'Heat', MIL: 'Bucks', MIN: 'Timberwolves', NO: 'Pelicans', NY: 'Knicks',
    OKC: 'Thunder', ORL: 'Magic', PHI: '76ers', PHX: 'Suns', POR: 'Blazers', SA: 'Spurs', SAC: 'Kings', TOR: 'Raptors', UTAH: 'Jazz', WSH: 'Wizards' };
  const NHL_CODE_NICK = { ANA: 'Ducks', BOS: 'Bruins', BUF: 'Sabres', CGY: 'Flames', CAR: 'Hurricanes', CHI: 'Blackhawks', COL: 'Avalanche', CBJ: 'Jackets', DAL: 'Stars', DET: 'Wings', EDM: 'Oilers',
    FLA: 'Panthers', LAK: 'Kings', MIN: 'Wild', MTL: 'Canadiens', NSH: 'Predators', NJD: 'Devils', NYI: 'Islanders', NYR: 'Rangers', OTT: 'Senators', PHI: 'Flyers', PIT: 'Penguins',
    SJS: 'Sharks', SEA: 'Kraken', STL: 'Blues', TBL: 'Lightning', TOR: 'Leafs', UTA: 'Mammoth', VAN: 'Canucks', VGK: 'Knights', WSH: 'Capitals', WPG: 'Jets' };
  const NFL_CODE_NICK = { ARI: 'Cardinals', ATL: 'Falcons', BAL: 'Ravens', BUF: 'Bills', CAR: 'Panthers', CHI: 'Bears', CIN: 'Bengals', CLE: 'Browns', DAL: 'Cowboys', DEN: 'Broncos', DET: 'Lions',
    GB: 'Packers', HOU: 'Texans', IND: 'Colts', JAX: 'Jaguars', KC: 'Chiefs', LV: 'Raiders', LAC: 'Chargers', LAR: 'Rams', MIA: 'Dolphins', MIN: 'Vikings', NE: 'Patriots', NO: 'Saints',
    NYG: 'Giants', NYJ: 'Jets', PHI: 'Eagles', PIT: 'Steelers', SF: '49ers', SEA: 'Seahawks', TB: 'Buccaneers', TEN: 'Titans', WSH: 'Commanders' };
  function legOppText(x, codes = NBA_CODE_NICK) {
    const [away, home] = String((x && x.game) || '').split(' @ ').map(nbaNick);
    if (!away || !home) return '';
    const mine = codes[x.team];
    return mine === home ? `v ${away}` : mine === away ? `@ ${home}` : `${away} @ ${home}`;
  }
  // Each NFL club by its nickname, as the NBA and NHL rows show them. The game
  // carries abbreviations and full names; the keys stay on the abbreviations.
  const nflNick = (g, t) => nbaNick(t === g.home ? g.homeFull : t === g.away ? g.awayFull : t) || t;
  function nbaMlLeg(g, side) {
    const team = side === 'home' ? g.home : g.away;
    const price = side === 'home' ? g.homePrice : g.awayPrice;
    const fair = side === 'home' ? g.homeFair : g.awayFair;
    const value = side === 'home' ? g.homeValue : g.awayValue;
    return { id: `nba:ml:${g.id}:${side}`, board: 'NBA ML', title: `${nbaNick(team)} ML`, sub: `${nbaNick(g.away)} @ ${nbaNick(g.home)}`,
      odds: typeof price === 'number' ? price : null, tier: null, edge: typeof value === 'number' ? value : null,
      // gamePk is the odds feed's event id, the same id the NBA log keeps, so
      // the entry log grades this leg straight from it.
      spec: { sport: 'nba', date: ptDayOf(Date.parse(g.commence)), gamePk: g.id,
        player: team, team: nbaNick(team), market: 'ml', side,
        book: { line: null, price: typeof price === 'number' ? price : null, win: fair != null ? fair : null }, pp: null } };
  }
  // NHL names are city plus nickname too, and four nicknames are two words
  // ("Blue Jackets", "Golden Knights", "Maple Leafs", "Red Wings").
  const nhlNick = (name) => {
    const w = String(name || '').trim().split(/\s+/);
    return w.length >= 3 && /^(blue|golden|maple|red)$/i.test(w[w.length - 2]) ? w.slice(-2).join(' ') : w[w.length - 1];
  };
  // The NBA moneyline leg, for hockey (2026-10-20): the odds feed's event id is
  // the id the NHL log keeps, so the entry log grades the leg from it.
  function nhlMlLeg(g, side) {
    const team = side === 'home' ? g.home : g.away;
    const price = side === 'home' ? g.homePrice : g.awayPrice;
    const fair = side === 'home' ? g.homeFair : g.awayFair;
    const value = side === 'home' ? g.homeValue : g.awayValue;
    return { id: `nhl:ml:${g.id}:${side}`, board: 'NHL ML', title: `${nhlNick(team)} ML`, sub: `${nhlNick(g.away)} @ ${nhlNick(g.home)}`,
      odds: typeof price === 'number' ? price : null, tier: null, edge: typeof value === 'number' ? value : null,
      spec: { sport: 'nhl', date: ptDayOf(Date.parse(g.commence)), gamePk: g.id,
        player: team, team: nhlNick(team), market: 'ml', side,
        book: { line: null, price: typeof price === 'number' ? price : null, win: fair != null ? fair : null }, pp: null } };
  }
  function soccerMlLeg(g, p) {
    const side = p.selection === 'Draw' ? 'draw' : (p.selection === g.home ? 'home' : 'away');
    return { id: `soc:${g.id}:${side}`, board: 'Soccer',
      title: side === 'draw' ? 'Draw' : `${p.selection} ML`, sub: `${g.away} @ ${g.home}`,
      odds: typeof p.price === 'number' ? p.price : null, tier: null, edge: typeof p.value === 'number' ? p.value : null,
      spec: { sport: 'soccer', date: ptDayOf(Date.parse(g.commence)), gamePk: g.id,
        player: side === 'draw' ? 'Draw' : p.selection, team: side === 'draw' ? null : p.selection, market: 'ml', side,
        book: { line: null, price: typeof p.price === 'number' ? p.price : null, win: p.fair != null ? p.fair : null }, pp: null } };
  }

  function toggleLeg(leg) {
    const next = { ...state.slip };
    const adding = !next[leg.id];
    if (adding) next[leg.id] = leg; else delete next[leg.id];
    state.slip = next;
    if (!Object.keys(next).length) state.slipOpen = false;
    persistSlip();
    renderControls(); renderBoard(); renderSlip(); renderTodayCard();
    // The other sports' boards draw their own stars.
    if (state.sport === 'nfl') renderNfl();
    if (state.sport === 'soccer') renderSoccer();
    if (state.sport === 'nba') renderNba();
    if (state.sport === 'nhl') renderNhl();
    if (state.sport === 'picks') renderPicks();
    renderTopCard();
    const n = Object.keys(state.slip).length;
    toast(adding ? `★ Added ${leg.title} · ${n} leg${n === 1 ? '' : 's'}` : `Removed ${leg.title}`);
  }
  // Batter under leg, view-independent — the hero's featured fade.
  function buildBatterLeg(g) {
    return { id: 'batter:' + g.id, board: 'Under', title: `${g.name || g.matchup} ${g.pick}`, sub: (g.subline || g.matchup || '').split(' · ')[0], odds: typeof g.odds === 'number' ? g.odds : null, tier: g.tier, edge: typeof g.edge === 'number' ? g.edge : null, spec: batterSpec(g) };
  }
  function addHeroToSlip(id) {
    const g = (state.liveBatters || []).find((x) => x.id === id);
    if (!g) return;
    const leg = buildBatterLeg(g);
    if (state.slip[leg.id]) { toast('Already in your slip'); return; }
    state.slip = { ...state.slip, [leg.id]: leg };
    persistSlip();
    renderControls(); renderBoard(); renderSlip();
    toast(`★ Added ${leg.title} · ${Object.keys(state.slip).length} leg${Object.keys(state.slip).length === 1 ? '' : 's'}`);
  }
  // Minimal toast — one line, auto-dismisses; respects reduced-motion via CSS.
  let toastTimer = null;
  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
  }
  function persistSlip() {
    try { localStorage.setItem('aimplified_slip', JSON.stringify(state.slip)); } catch (e) {}
  }
  function toggleSlip(id) {
    const g = getGames().find((x) => x.id === id);
    if (!g) return;
    const leg = buildLeg(g);
    const adding = !state.slip[leg.id];
    // A closed K-prop line is shown for reference only — block adding it (but
    // still allow removing one added earlier while the line was live).
    if (adding && g.closed && !isML() && !isBatter() && !isRL()) {
      toast('Line closed — no longer bettable'); return;
    }
    // A moneyline on a game already under way is not the price on the row.
    if (adding && isML() && gameStarted(g)) {
      toast('Game already started — that moneyline is gone'); return;
    }
    const next = { ...state.slip };
    if (next[leg.id]) delete next[leg.id];
    else next[leg.id] = leg;
    state.slip = next;
    persistSlip();
    renderControls();
    renderBoard();
    renderSlip();
  }
  function removeLeg(legId) {
    if (!state.slip[legId]) return;
    const next = { ...state.slip };
    delete next[legId];
    state.slip = next;
    persistSlip();
    renderControls();
    renderBoard();
    renderSlip();
    if (!Object.keys(next).length) state.slipOpen = false;
    if (state.sport === 'picks') renderPicks();
  }
  function clearSlip() {
    state.slip = {};
    state.slipOpen = false;
    persistSlip();
    renderControls();
    renderBoard();
    renderSlip();
    if (state.sport === 'picks') renderPicks();
  }
  function setStake(v) {
    const n = parseFloat(v);
    state.stake = n > 0 ? n : 0;
    try { localStorage.setItem('aimplified_stake', String(state.stake)); } catch (e) {}
    renderSlip();
  }

  function toggleCompareMode() {
    state.compareMode = !state.compareMode;
    state.compareIds = [];
    // An expanded row and compare mode fight for the same screen: the panel
    // renders below the board, and a 400px detail panel between the rows you are
    // choosing between defeats the comparison. Entering compare closes it.
    state.expandedId = null;
    renderControls();
    renderBoard();
    renderComparePanel();
  }

  function toggleCompareSelect(id) {
    // Belt and braces: the checkbox is already inert on a pulled row, but the
    // action can also be reached by keyboard or a stale click, and a pulled row
    // in the panel is a column of dashes beside a real one.
    const row = getGames().find((g) => g.id === id);
    if (row && row.pulled) return;
    if (state.compareIds.includes(id)) {
      state.compareIds = state.compareIds.filter((x) => x !== id);
    } else if (state.compareIds.length >= 2) {
      state.compareIds = [state.compareIds[1], id];
    } else {
      state.compareIds = [...state.compareIds, id];
    }
    renderControls();
    renderBoard();
    renderComparePanel();
  }

  function clearCompare() {
    state.compareIds = [];
    renderControls();
    renderBoard();
    renderComparePanel();
  }

  function onRowClick(id) {
    if (state.compareMode) toggleCompareSelect(id);
    else toggleExpand(id);
  }

  function onLeadingClick(id) {
    if (state.compareMode) toggleCompareSelect(id);
    else toggleSlip(id);
  }

  // ---------------------------------------------------------------------
  // EVENTS
  // ---------------------------------------------------------------------

  // The wordmark goes home, to Picks of the day (2026-11-11, the owner's "when ever we click the name
  // lets link it to the picks page"). On Picks already, back to the top. A tap stays on the page; a
  // ctrl/cmd/shift click is left to the browser, which opens / in a new tab -- the site opens on Picks.
  // A hash the page was opened with (#slate, #nflBoard) goes, so a reload stays on Picks too, and so does
  // the bare "#" a sport tab (href="#") leaves on the address.
  function goHome(e) {
    if (e && (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.button)) return;
    if (e) e.preventDefault();
    if (location.hash || location.href.endsWith('#')) history.replaceState(null, '', location.pathname + location.search);
    if (state.sport !== 'picks') setSport('picks');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function dispatchAction(target, e) {
    const action = target.dataset.action;
    switch (action) {
      case 'toggle-theme': toggleTheme(); break;
      case 'set-filter': setFilter(target.dataset.filter); break;
      case 'set-view': setView(target.dataset.view); break;
      case 'set-sport': setSport(target.dataset.sport); break;
      case 'ufc-step': ufcStep(target.dataset.bout, Number(target.dataset.d)); break;
      case 'ufc-save': ufcLineSend(target.dataset.bout); break;
      // Strikes and takedowns (2026-11-20).
      case 'ufc-stat': state.ufcStat = target.dataset.stat; renderUfc(); break;
      case 'ufc-pstep': {
        const k = target.dataset.key, [bid, fid, stat] = k.split(':');
        const b = ufcBout(bid), f = b && b.fighters.find((x) => x.id === fid);
        if (f) ufcPropLineSet(k, ufcPropLineOf(b, f, stat) + Number(target.dataset.d));
        break;
      }
      case 'ufc-psave': clearTimeout(ufcPropTimers[target.dataset.key]); ufcPropSend(target.dataset.key); break;
      case 'go-home': goHome(e); break;
      case 'soccer-league': setSoccerLeague(target.dataset.league); break;
      // A soccer prop's line, stepped to PrizePicks' number; whole numbers are
      // lines too (a 3-save line can push).
      case 'socp-line': {
        const k = target.dataset.key;
        const inp = el.soccerGrid && el.soccerGrid.querySelector(`input[data-socp="${CSS.escape(k)}"]`);
        const cur = inp && isFinite(Number(inp.value)) ? Number(inp.value) : 0;
        socLineSave(k, Math.max(0, Math.round((cur + Number(target.dataset.d)) * 2) / 2));
        renderSoccer();
        break;
      }
      // The line shown already is PrizePicks': saved as it stands.
      case 'socp-save': socLineSave(target.dataset.key, Number(target.dataset.line), 0); socSaveMark(target.dataset.key); break;
      case 'socp-match': {
        const id = target.dataset.id;
        spKeepMatch('soccer', id, () => {
          state.socMatchOpen = { ...(state.socMatchOpen || {}), [id]: !(state.socMatchOpen && state.socMatchOpen[id]) };
          renderSoccer();
        });
        break;
      }
      // A row tapped opens its line setter; a stat chip lists that stat.
      case 'socp-row': {
        const k = target.dataset.key;
        state.socOpen = { ...(state.socOpen || {}), [k]: !(state.socOpen && state.socOpen[k]) };
        renderSoccer();
        break;
      }
      case 'socp-stat': spSwitch('soccer', () => { state.socStat = target.dataset.stat; renderSoccer(); }); break;
      // The NBA, NHL and NFL props cards.
      case 'pr-how': {
        const sp = target.dataset.sport;
        state.prHow = { ...(state.prHow || {}), [sp]: !(state.prHow && state.prHow[sp]) };
        // The NBA unders card's note (2026-11-24) folds the same way, on the NBA tab.
        if (sp === 'soccer') renderSoccer(); else propRedraw(sp.startsWith('nba-') ? 'nba' : sp.startsWith('nhl-') ? 'nhl' : sp.startsWith('soccer-') ? 'soccer' : sp.startsWith('nfl-') ? 'nfl' : sp);
        break;
      }
      case 'pr-stat': spSwitch(target.dataset.sport, () => { state.prStat = { ...(state.prStat || {}), [target.dataset.sport]: target.dataset.stat }; propRedraw(target.dataset.sport); }); break;
      case 'pr-top-all': state.prTopAll = { ...(state.prTopAll || {}), [target.dataset.sport]: true }; propRedraw(target.dataset.sport); break;
      case 'pr-match': {
        const id = target.dataset.id, sp = target.dataset.sport;
        spKeepMatch(sp, id, () => {
          state.prMatch = { ...(state.prMatch || {}), [id]: !(state.prMatch && state.prMatch[id]) };
          propRedraw(sp);
        });
        break;
      }
      case 'pr-row': {
        const k = target.dataset.key;
        state.prOpen = { ...(state.prOpen || {}), [k]: !(state.prOpen && state.prOpen[k]) };
        propRedraw(k.split(':')[0]);
        break;
      }
      case 'pr-line': {
        const k = target.dataset.key;
        const inp = document.querySelector(`input[data-prl="${CSS.escape(k)}"]`);
        const cur = inp && isFinite(Number(inp.value)) ? Number(inp.value) : 0;
        propLineSave(k, Math.max(0, Math.round((cur + Number(target.dataset.d)) * 2) / 2));
        propRedraw(k.split(':')[0]);
        break;
      }
      case 'pr-save': propLineSave(target.dataset.key, Number(target.dataset.line), 0); propSaveMark(target.dataset.key); break;
      case 'pr-side': {
        const k = target.dataset.key;
        state.prSide = { ...(state.prSide || {}), [k]: target.dataset.side };
        propSlipSync(k);
        propRedraw(k.split(':')[0]);
        break;
      }
      case 'soc-all-rows': state.socAllRows = !state.socAllRows; renderSoccer(); break;
      case 'socp-all': state.socAll = { ...(state.socAll || {}), [target.dataset.id]: true }; renderSoccer(); break;
      // From the Picks tab's strip: the Soccer tab, on that stat, with the
      // row's line setter open and in view.
      case 'socp-go': {
        if (e) e.preventDefault();
        const k = target.dataset.key;
        const [mid, , stat] = k.split(':');
        state.soccerLeague = 'all';
        state.socQuery = '';
        state.socStat = stat;
        state.socMatchOpen = { ...(state.socMatchOpen || {}), [mid]: true };
        state.socOpen = { ...(state.socOpen || {}), [k]: true };
        setSport('soccer');
        renderSoccer();
        // The board may still be loading: look for the row for a few seconds.
        const find = (n) => {
          const row = el.soccerGrid && el.soccerGrid.querySelector(`[data-sprow="${CSS.escape(k)}"]`);
          if (row) row.scrollIntoView({ block: 'center' });
          else if (n > 0) setTimeout(() => find(n - 1), 250);
        };
        setTimeout(() => find(12), 60);
        break;
      }
      // Its own toggle, not the NFL one: sharing 'nfl-toggle' re-rendered the NFL
      // grid, so a soccer row opened its panel into a board nobody was looking at.
      // The NBA board (2026-12-12): a game on the strip filters every section; Search props' sort
      // buttons; every player's best line, under 54% too.
      // The NBA and NHL boards' (2026-12-12): the game picked, the search's sort and "every line", one each a tab.
      case 'nba-game': { const sp = target.dataset.sport || 'nba'; state.nbGame = { ...(state.nbGame || {}), [sp]: target.dataset.game || 'all' }; propRedraw(sp); break; }
      case 'nb-sort': { const sp = target.dataset.sport || 'nba'; state.nbSort = { ...(state.nbSort || {}), [sp]: target.dataset.sort || 'chance' }; propRedraw(sp); break; }
      case 'nb-all-lines': { const sp = target.dataset.sport || 'nba'; state.nbAllLines = { ...(state.nbAllLines || {}), [sp]: !(state.nbAllLines || {})[sp] }; propRedraw(sp); break; }
      case 'nba-hot-all': {
        state.nbaHotAll = !state.nbaHotAll;
        renderNba();
        break;
      }
      // Hot or cold players (2026-12-16): Picks' section and the NBA tab's, one each.
      case 'hot-side': {
        const side = target.dataset.side === 'cold' ? 'cold' : 'hot';
        if (target.dataset.where === 'picks') { state.rfHotSide = side; renderPicks(); } else { state.nbHotSide = side; renderNba(); }
        break;
      }
      case 'nba-cold-all': state.nbaColdAll = !state.nbaColdAll; renderNba(); break;
      case 'hot-sort': {
        state.rfHotSort = target.dataset.by === 'count' ? 'count' : 'lean';
        try { localStorage.setItem('aimplified_hot_sort', state.rfHotSort); } catch (err) { /* private mode */ }
        if (state.sport === 'picks') renderPicks(); else if (state.sport === 'nba') renderNba(); else if (state.sport === 'nhl') renderNhl(); else if (state.sport === 'nfl') renderNfl();
        break;
      }
      // Picks' Hot and cold, past its first three (2026-12-17, the owner: on desktop "it won't allow to
      // view more than the 3 shown"): each side folds on its own.
      case 'rf-hot-all': {
        const k = target.dataset.side === 'cold' ? 'rfColdAll' : 'rfHotAll';
        state[k] = !state[k]; renderPicks();
        break;
      }
      case 'hot-all': {
        const s = target.dataset.sport;
        state.hotAll = { ...state.hotAll, [s]: !state.hotAll[s] };
        if (s === 'nhl') renderNhl();
        if (s === 'nfl') renderNfl();
        if (s === 'soccer') renderSoccer();
        break;
      }
      case 'nba-toggle': {
        const nid = target.dataset.id;
        state.nbaOpen = state.nbaOpen === nid ? null : nid;
        renderNba();
        break;
      }
      case 'nhl-toggle': {
        const hid = target.dataset.id;
        state.nhlOpen = state.nhlOpen === hid ? null : hid;
        renderNhl();
        break;
      }
      case 'soccer-toggle': {
        const sid = target.dataset.id;
        state.soccerOpen = state.soccerOpen === sid ? null : sid;
        renderSoccer();
        break;
      }
      case 'soccer-fav-jump': {
        const sid = target.dataset.id;
        state.soccerOpen = sid;
        renderSoccer();
        const row = [...document.querySelectorAll('#soccerGrid [data-action="soccer-toggle"]')]
          .find((r) => r.dataset.id === sid);
        if (row) row.scrollIntoView({ block: 'center', behavior: 'smooth' });
        break;
      }
      case 'toggle-pass': state.batterShowPass = !state.batterShowPass; renderBoard(); break;
      case 'toggle-pulled': state.showPulled = !state.showPulled; renderBoard(); break;
      // Filter, don't scroll. Scroll-to-row breaks when the row is filtered out
      // of the current view, which is precisely the case an alert creates.
      case 'alerts-more':
        state.alertsAll = !state.alertsAll;
        renderLineupAlerts();
        break;
      case 'alert-view': {
        state.filter = 'all';
        state.searchQuery = target.dataset.name || '';
        if (el.searchInput) el.searchInput.value = state.searchQuery;
        renderControls();
        renderBoard();
        break;
      }
      // Rate-limited on purpose. Every retry is a real upstream call, and the
      // batter fetch is the expensive one (one request per game, three markets
      // each). An un-throttled button next to an outage message is an invitation
      // to hammer the quota that caused the outage.
      case 'feed-retry': {
        if (Date.now() < state.feedRetryAllowedAt) break;
        state.feedRetryAllowedAt = Date.now() + RETRY_COOLDOWN_MS;
        state.feedNextRetry = Date.now() + BATTER_POLL_MS;
        renderViewChrome();          // reflect the disabled button immediately
        refreshBatters();
        break;
      }
      case 'nfl-toggle': {
        const id = target.dataset.id;
        state.nflOpen = state.nflOpen === id ? null : id;
        renderNfl();
        break;
      }
      case 'set-sort': setSort(target.dataset.sort); break;
      case 'open-ctl-sheet': openCtlSheet(target); break;
      case 'close-ctl-sheet': closeCtlSheet(); break;
      case 'toggle-compare-mode': toggleCompareMode(); break;
      case 'clear-compare': clearCompare(); break;
      case 'leading-click':
        // Star/checkbox sits inside a clickable row — don't also toggle the row.
        if (e) e.stopPropagation();
        onLeadingClick(target.dataset.id);
        break;
      case 'row-click': onRowClick(target.dataset.id); break;
      // The entry ticket (2026-10-28): how many legs, and a picture of it.
      case 'ticket-n': state.ticketN = Number(target.dataset.n) || 3; renderPicks(); break;
      // Every leg's break-even tile follows it; no leg leaves the list (the page brief's step 3).
      case 'entry-size': {
        const n = Number(target.dataset.n);
        if (PP_BREAK_EVEN[n]) { state.entrySize = n; try { localStorage.setItem('aimplified_entry_size', String(n)); } catch (err) { /* private mode */ } renderPicks(); if (state.sport === 'nhl') renderNhl(); if (state.sport === 'nba') renderNba(); if (state.sport === 'nfl') renderNfl(); if (state.sport === 'soccer') renderSoccer(); }
        break;
      }
      case 'ticket-save': saveTicketImage(); break;
      case 'slip-save': saveSlipImage(); break;
      case 'slip-sheet': slipSheet(target.dataset.open === '1'); break;
      case 'slip-log': {
        state.slipLog = true;
        slipSheet(false);
        syncSlipSection();
        const ss = document.getElementById('slipSection');
        if (ss) ss.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'pp-line': ppLineSet(target.dataset.key, Math.max(0.5, Number(target.dataset.line) + Number(target.dataset.d)), Number(target.dataset.read), target.dataset.commence); break;
      case 'pp-line-reset': ppLineSet(target.dataset.key, null); break;
      case 'ticket-ml-n': state.ticketMlN = Number(target.dataset.n) || 3; renderPicks(); break;
      // Most likely to land: a short row opens to its full leg and closes again; How the list
      // did: the older days (2026-11-10). Kept in state, so a redraw leaves them as they were.
      case 'leg-view': {
        state.legView = target.dataset.view === 'simple' ? 'simple' : 'detailed';
        try { localStorage.setItem('aimplified_leg_view', state.legView); } catch (err) { /* private mode */ }
        renderPicks();
        if (state.sport === 'nhl') renderNhl();
        if (state.sport === 'nba') renderNba();
        if (state.sport === 'nfl') renderNfl();
        if (state.sport === 'soccer') renderSoccer();
        break;
      }
      // Odds, % or both in "Every game's price" (step 7): one choice for every tab's table.
      case 'price-fmt': {
        state.priceFmt = target.dataset.fmt === 'pct' || target.dataset.fmt === 'both' ? target.dataset.fmt : 'odds';
        try { localStorage.setItem('aimplified_price_fmt', state.priceFmt); } catch (err) { /* private mode */ }
        if (state.sport === 'nhl') renderNhl();
        if (state.sport === 'nba') renderNba();
        if (state.sport === 'nfl') renderNfl();
        if (state.sport === 'soccer') renderSoccer();
        break;
      }
      // Bars or squares for a leg's last games (step 3), redrawn as Simple / Detailed is.
      case 'trend-look': {
        state.trendLook = target.dataset.look === 'squares' ? 'squares' : 'bars';
        try { localStorage.setItem('aimplified_trend_look', state.trendLook); } catch (err) { /* private mode */ }
        renderPicks();
        if (state.sport === 'nhl') renderNhl();
        if (state.sport === 'nba') renderNba();
        if (state.sport === 'nfl') renderNfl();
        if (state.sport === 'soccer') renderSoccer();
        break;
      }
      // Today's legs shown for one sport (a button each since 2026-11-30, step 5; a list before).
      // The slip keeps its legs.
      case 'leg-sport': state.legSport = target.dataset.sport || 'all'; renderPicks(); break;
      // One game's legs, from the games strip (2026-12-11, rollout step 4); "All games" shows them all.
      case 'leg-game': state.legGame = target.dataset.game || 'all'; renderPicks(); break;
      // The three sort buttons over Today's legs (the Picks refresh, 2026-12-12; a list before).
      case 'leg-sort': if (target.tagName === 'BUTTON') { state.legSort = target.dataset.sort || 'chance'; renderPicks(); } break;
      // The jump menu over Picks (2026-12-11, rollout step 4): to a section, opening it if it folds.
      case 'pk-jump': {
        const to = pickJumpTarget(target.closest('#picksGrid, #nbaGrid, #nhlGrid, #soccerGrid, #nflMlGrid, #ufcGrid, #lolGrid') || document.getElementById('picksGrid'), target.dataset.to);
        if (to) {
          if (to.tagName === 'DETAILS') to.open = true;
          const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          to.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
        }
        break;
      }
      // The "?" beside Today's legs: on a phone the lines that explain the list show, or fold again.
      // A class rather than a redraw, so the button keeps its focus; the next redraw reads the state.
      case 'leg-help': {
        state.legHelp = !state.legHelp;
        document.querySelectorAll('.pk-today').forEach((s) => s.classList.toggle('help-open', state.legHelp));
        document.querySelectorAll('.pk-help').forEach((b) => { b.classList.toggle('on', state.legHelp); b.setAttribute('aria-expanded', String(state.legHelp)); });
        break;
      }
      // In Simple, a tap on a leg opens that one card in full; a second tap folds it again.
      case 'leg-open': {
        const id = target.dataset.leg;
        const closing = PICK_OPEN.has(id);
        if (closing) PICK_OPEN.delete(id); else PICK_OPEN.add(id);
        const why = target.classList.contains('lc-why');
        const fromName = why || target.classList.contains('lc-nb');
        renderPicks();
        if (state.sport === 'nhl') renderNhl();
        if (state.sport === 'nba') renderNba();
        if (state.sport === 'nfl') renderNfl();
        if (state.sport === 'soccer') renderSoccer();
        // The name on the tab in view: the same leg can be on Picks too, out of sight.
        const sel = `.${why ? 'lc-why' : 'lc-nb'}[data-leg="${window.CSS && CSS.escape ? CSS.escape(id) : id}"]`;
        const host = document.getElementById({ nhl: 'nhlGrid', nba: 'nbaGrid', nfl: 'nflMlGrid', soccer: 'soccerGrid' }[state.sport] || 'picksGrid');
        const again = fromName && host && host.querySelector(sel);
        if (again) again.focus({ preventScroll: true });
        // Folded from low on a long card (a tap anywhere on it, 2026-12-10): its top was off the screen
        // above, so bring it back rather than leave the page at whatever came after it.
        // A refresh row's ▾ or Why stays when its card folds; the card's own "Less" doesn't.
        const card = closing && host && (host.querySelector(sel) || host.querySelector(`[data-action="leg-open"][data-leg="${window.CSS && CSS.escape ? CSS.escape(id) : id}"]`));
        const box = card && card.closest('.rf-row, .rf-best, .rf-bml, .lc');
        if (box && box.getBoundingClientRect().top < (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0)) box.scrollIntoView({ block: 'start' });
        break;
      }
      // "Picks of the day" minimized to a line an entry, or in full; done in place, and kept.
      case 'pod-min': {
        state.podMin = !state.podMin;
        try { localStorage.setItem('aimplified_pod_min', state.podMin ? '1' : '0'); } catch (err) { /* private mode */ }
        // On a phone, for that night's visits after (podSync).
        if (state.podNight) { try { localStorage.setItem('aimplified_pod_pick', `${state.podNight}:${state.podMin ? 'min' : 'open'}`); } catch (err) { /* private mode */ } }
        const pod = target.closest('.pk-pod');
        if (pod) pod.classList.toggle('min', state.podMin);
        target.setAttribute('aria-expanded', String(!state.podMin));
        target.textContent = state.podMin ? 'Enlarge' : 'Minimize';
        break;
      }
      // A side found in Check a price (2026-11-27): taken, marked, and the price field next.
      case 'chk-pick': {
        state.chk = { ...(state.chk || {}), key: target.dataset.key };
        const l = document.querySelector('.pk-check-hits');
        if (l) l.innerHTML = priceCheckHitsHtml(state.picks, state.chk);
        const o = document.querySelector('.pk-check-out');
        if (o) o.innerHTML = priceCheckText(state.picks, state.chk);
        const p = document.querySelector('[data-action="chk-price"]');
        if (p) p.focus();
        break;
      }
      case 'days-all': state.daysAll = !state.daysAll; renderPicks(); break;
      // The next day's moneylines, early (mlLaterHtml); kept for the day it was opened on.
      case 'ml-later': {
        const s = target.dataset.sport, open = target.getAttribute('aria-expanded') === 'true';
        state.mlLater = { ...(state.mlLater || {}), [s]: open ? null : target.dataset.day };
        if (s === 'nba') renderNba(); else if (s === 'nhl') renderNhl(); else if (s === 'soccer') renderSoccer(); else if (s === 'nfl') renderNfl(); else if (s === 'lol') renderLol(); else if (s === 'cbb') renderCbb();
        break;
      }
      case 'lol-league': state.lolLeague = target.dataset.league; renderLol(); break;
      case 'cbb-view': state.cbbView = target.dataset.view; renderCbb(); break;
      case 'cbb-fav-all': state.cbbFavAll = !state.cbbFavAll; renderCbb(); break;
      // The series or a player stat, and PrizePicks' line on a player (2026-11-28).
      case 'lol-stat': state.lolStat = target.dataset.stat; renderLol(); break;
      case 'lol-pstep': {
        const x = lolPropPlayer(target.dataset.key);
        if (x) lolPropLineSet(target.dataset.key, lolPropLineOf(x.m, x.p, x.stat) + Number(target.dataset.d));
        break;
      }
      case 'lol-psave': clearTimeout(lolPropTimers[target.dataset.key]); lolPropSend(target.dataset.key); break;
      case 'ticket-ml-save': saveTicketImage(true); break;
      // A book's link that needs the state: open the bankroll fold at it.
      case 'bank-open': {
        const f = document.querySelector('.pk-bank');
        if (f) { f.open = true; f.scrollIntoView({ block: 'center', behavior: 'smooth' }); const i = f.querySelector('[data-action="bank-state"]'); if (i) i.focus({ preventScroll: true }); }
        break;
      }
      case 'today-jump': jumpToLeg(target.dataset.view, target.dataset.id); break;
      case 'today-add': {
        if (e) e.stopPropagation();
        const x = todayLegs().find((l) => l.legId === target.dataset.leg);
        if (x) toggleLeg(buildPpLeg(x));
        else if (state.slip[target.dataset.leg]) removeLeg(target.dataset.leg);
        break;
      }
      case 'leg-add': {
        if (e) { e.stopPropagation(); e.preventDefault(); }
        const leg = LEG_OFFERS.get(target.dataset.leg) || state.slip[target.dataset.leg];
        if (leg) toggleLeg(leg);
        // A soccer prop starred is played at that line: PrizePicks' number, saved.
        if (leg && /^socp:/.test(leg.id) && state.slip[leg.id] && leg.spec && leg.spec.pp) {
          const k = leg.id.slice(5);
          if (!(state.socSaved && state.socSaved[k] === leg.spec.pp.line)) { socLineSave(k, leg.spec.pp.line, 0); socSaveMark(k); }
        }
        break;
      }
      case 'k-add': {
        if (e) e.stopPropagation();
        const g = (Array.isArray(state.liveBoard) ? state.liveBoard : []).find((r) => String(r.id) === target.dataset.id)
          || getGames().find((r) => String(r.id) === target.dataset.id);
        const p = g && (g.projRows || []).find((r) => r && String(r.id != null ? r.id : r.name) === target.dataset.p);
        if (g && p) toggleLeg(buildKPitcherLeg(g, p));
        break;
      }
      case 'log-book': state.logBook = target.dataset.book === 'dk' ? 'dk' : 'pp'; renderSlip(); break;
      case 'log-kind': state.logKind = { ...state.logKind, [state.logBook]: target.dataset.kind }; renderSlip(); break;
      case 'log-side': state.logSides = { ...state.logSides, [target.dataset.leg]: target.dataset.side }; renderSlip(); break;
      case 'log-save': saveLoggedEntry(); break;
      case 'entry-leg': entriesFetch('POST', { action: 'leg', id: target.dataset.id, idx: Number(target.dataset.idx), result: target.dataset.result }).then(refreshEntries).catch((err) => toast(err.message)); break;
      case 'entry-delete': if (confirm('Delete this entry? This cannot be undone.')) entriesFetch('POST', { action: 'delete', id: target.dataset.id }).then(refreshEntries).catch((err) => toast(err.message)); break;
      case 'mf-add-leg': state.manualLegs = Math.min(6, state.manualLegs + 1); renderEntries(); { const d = document.querySelector('details.mf'); if (d) d.open = true; } break;
      case 'mf-save': saveManualEntry(); break;
      case 'entry-key-copy': try { navigator.clipboard.writeText(localStorage.getItem(ENTRY_KEY_STORE) || ''); toast('Key copied'); } catch (err) { toast('Copy it by hand'); } break;
      case 'entry-key-use': { const v = ((document.getElementById('entryKeyIn') || {}).value || '').trim(); if (v.length < 16) { toast('That key is too short'); break; } try { localStorage.setItem(ENTRY_KEY_STORE, v); } catch (err) {} state.entries = null; refreshEntries(); toast('Using that key'); } break;
      case 'hero-add': if (e) e.stopPropagation(); addHeroToSlip(target.dataset.id); break;
      case 'remove-leg': if (e) e.stopPropagation(); removeLeg(target.dataset.leg); break;
      case 'clear-slip': clearSlip(); break;
      case 'injbar-toggle': state.injBarOpen = !state.injBarOpen; renderInjuryAlerts(); break;
      case 'alerts-toggle': state.alertsOpen = !state.alertsOpen; renderInjuryAlerts(); break;
      case 'yc-toggle': state.ycOpen = !state.ycOpen; renderYesterdayCard(); break;
      case 'inj-shownoimpact': state.injShowNoImpact = true; renderInjuryAlerts(); break;
      case 'inj-showallimpact': state.injShowAllImpact = true; renderInjuryAlerts(); break;
      case 'jump-pick': {
        if (e) e.stopPropagation();
        const v = target.dataset.view, id = target.dataset.id;
        if (v && v !== state.boardView) setView(v);
        state.filter = 'all';
        state.expandedId = id;
        renderControls();
        renderBoard();
        const bw = document.getElementById('boardWrap');
        if (bw) bw.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      }
      case 'injbar-filter':
        if (e) e.stopPropagation();
        state.injBarFilter = target.dataset.mode; renderInjuryAlerts(); break;
    }
  }

  document.body.addEventListener('click', (e) => {
    const target = e.target.closest('[data-action]');
    if (!target) { const t = legCardTap(e.target); if (t) dispatchAction(t, e); return; }
    dispatchAction(target, e);
  });
  // A tap anywhere on a leg's card opens it or folds it again (2026-12-10, the owner: "Instead of
  // going all the way back down to minimize the pick, let's make it so that we can click around
  // that pick to minimize or extend"): the card's own Why / Less, as if it were pressed. Its
  // buttons, links and the line box keep their own jobs, and text being selected is left alone.
  // The Search props rows on the NBA, NHL, NFL and Soccer tabs the same way (2026-12-14, the owner:
  // "click anywhere to expand and minimize", all four tabs): their ▾ (pr-row, socp-row), as if pressed;
  // the line box an opened row carries keeps its own buttons and field.
  function legCardTap(el) {
    const card = el && el.closest && el.closest('.lc, .nb-prow');
    if (!card || el.closest('a, button, input, select, textarea, label, summary, [tabindex]')) return null;
    const sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && card.contains(sel.anchorNode)) return null;
    if (card !== el.closest('.lc')) return el.closest('.sp-set') ? null : card.querySelector('.rf-chev[data-action]');
    return card.querySelector('.lc-why[data-action="leg-open"]') || card.querySelector('[data-action="leg-open"]');
  }

  // A toggle re-renders #boardRows from scratch, so the focused element is
  // destroyed. Re-focus the same row by id afterwards to keep the keyboard on
  // the row it just acted on — otherwise focus falls back to <body> and arrow
  // nav dead-ends after every expand.
  function refocusRow(id) {
    const again = document.querySelector(`.board-row[data-id="${(window.CSS && CSS.escape) ? CSS.escape(id) : id}"]`);
    if (again) again.focus();
  }

  // Keyboard on the board rows: arrows walk the list, Escape collapses the open
  // row, Enter/Space toggles (handled by the generic activator below). Rows are
  // real role=button/tabindex controls, so this is the expected behaviour.
  document.body.addEventListener('keydown', (e) => {
    const row = e.target.closest && e.target.closest('.board-row[data-action="row-click"]');
    if (row) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const rows = Array.from(row.parentElement.querySelectorAll('.board-row[data-action="row-click"]'));
        const next = rows[rows.indexOf(row) + (e.key === 'ArrowDown' ? 1 : -1)];
        if (next) next.focus();
        return;
      }
      if (e.key === 'Escape' && state.expandedId === row.dataset.id) {
        e.preventDefault();
        const id = row.dataset.id;
        toggleExpand(id);   // collapses + re-renders
        refocusRow(id);
        return;
      }
    }

    // Generic: activate any focusable [data-action] control with Enter/Space.
    if (e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Spacebar') return;
    const target = e.target.closest('[data-action]');
    if (!target || !target.hasAttribute('tabindex')) return;
    e.preventDefault(); // stop Space from scrolling the page
    dispatchAction(target, e);
    // Keep focus on a toggled row so the next arrow/Enter lands where expected.
    if (target.matches('.board-row[data-action="row-click"]')) refocusRow(target.dataset.id);
  });

  // The price checker's price, read as it is typed: only its line redraws,
  // so the field keeps its focus. Its search (2026-11-27) likewise: the matches and the line redraw,
  // a lone match is taken, and a side the words no longer find is let go.
  document.body.addEventListener('input', (e) => {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.action === 'chk-q') {
      const hits = priceCheckFind(state.picks, t.value), was = (state.chk || {}).key;
      const key = hits.length === 1 ? hits[0].key : hits.some((x) => x.key === was) ? was : null;
      state.chk = { ...(state.chk || {}), q: t.value, key };
      const l = document.querySelector('.pk-check-hits');
      if (l) l.innerHTML = priceCheckHitsHtml(state.picks, state.chk);
    } else if (t.dataset.action === 'chk-price') {
      state.chk = { ...(state.chk || {}), price: t.value };
    } else return;
    const o = document.querySelector('.pk-check-out');
    if (o) o.innerHTML = priceCheckText(state.picks, state.chk);
  });
  document.body.addEventListener('change', (e) => {
    const t = e.target;
    if (!t || !t.dataset) return;
    if (t.dataset.action === 'log-stake') state.logStake = t.value;
    // The bankroll and its daily cap (2026-10-28): kept on this device.
    if (t.dataset.action === 'bank-amount' || t.dataset.action === 'bank-cap' || t.dataset.action === 'bank-state') {
      const v = Number(String(t.value).replace(/[$,\s]/g, ''));
      const st = String(t.value).trim().toLowerCase();
      if (t.dataset.action === 'bank-amount') state.bank.amount = v > 0 ? v : null;
      else if (t.dataset.action === 'bank-state') state.bank.state = /^[a-z]{2}$/.test(st) ? st : null;
      else state.bank.cap = v > 0 && v <= 100 ? v : 5;
      try { localStorage.setItem('aimplified_bankroll', JSON.stringify(state.bank)); } catch (err) {}
      renderPicks();
    }
    // Today's legs sorted (the page brief's step 4). The slip keeps its legs.
    if (t.dataset.action === 'leg-sort') { state.legSort = t.value || 'chance'; renderPicks(); }
    if (t.dataset.action === 'log-price') { state.logPrices = { ...state.logPrices, [t.dataset.leg]: t.value }; }
    if (t.dataset.action === 'log-line') { state.logLines = { ...state.logLines, [t.dataset.leg]: t.value.trim() }; renderSlip(); }
    // A soccer prop's line typed to PrizePicks' number (48.5 passes is a lot of taps).
    if (t.dataset.socp) {
      const v = Number(t.value);
      if (isFinite(v) && v >= 0) { socLineSave(t.dataset.socp, Math.round(v * 2) / 2); renderSoccer(); }
    }
    if (t.dataset.prl) {
      const v = Number(t.value);
      if (isFinite(v) && v >= 0) { propLineSave(t.dataset.prl, Math.round(v * 2) / 2); propRedraw(t.dataset.prl.split(':')[0]); }
    }
    // A UFC fighter's strikes or takedowns line typed to PrizePicks' number (2026-11-20).
    if (t.dataset.ufcp) {
      const v = Number(t.value);
      if (isFinite(v) && v > 0) ufcPropLineSet(t.dataset.ufcp, v);
    }
    // A League of Legends player's line typed to PrizePicks' number (2026-11-28).
    if (t.dataset.lolp) {
      const v = Number(t.value);
      if (isFinite(v) && v > 0) lolPropLineSet(t.dataset.lolp, v);
    }
    // A stat picked from the bar that stays under the tabs (2026-11-06).
    if (t.dataset.spsel) {
      const sp = t.dataset.spsel, v = t.value;
      spSwitch(sp, () => {
        if (sp === 'soccer') { state.socStat = v; renderSoccer(); } else { state.prStat = { ...(state.prStat || {}), [sp]: v }; propRedraw(sp); }
      });
    }
    if (t.dataset.action === 'entry-payout') {
      const v = t.value.trim();
      entriesFetch('POST', { action: 'payout', id: t.dataset.id, payout: v === '' ? null : Number(v) })
        .then(() => { toast(v === '' ? 'Back to the standard payout' : 'Payout saved'); refreshEntries(); })
        .catch((err) => toast(err.message));
    }
  });

  // The soccer props search redraws the card as it is typed in; the redraw
  // replaces the input, so focus and the caret are put back.
  document.body.addEventListener('input', (e) => {
    const t = e.target;
    if (!t || !t.dataset || !t.dataset.socq) return;
    state.socQuery = t.value;
    const at = t.selectionStart;
    renderSoccer();
    const n = el.soccerGrid && el.soccerGrid.querySelector('input[data-socq]');
    if (n) { n.focus(); try { n.setSelectionRange(at, at); } catch (err) { /* type=search may refuse */ } }
  });

  // And the props cards' search, the same way.
  document.body.addEventListener('input', (e) => {
    const t = e.target;
    if (!t || !t.dataset || !t.dataset.prq) return;
    const sport = t.dataset.prq;
    state.prQuery = { ...(state.prQuery || {}), [sport]: t.value };
    const at = t.selectionStart;
    propRedraw(sport);
    const n = document.querySelector(`input[data-prq="${CSS.escape(sport)}"]`);
    if (n) { n.focus(); try { n.setSelectionRange(at, at); } catch (err) { /* type=search may refuse */ } }
  });

  el.searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderBoard();
  });

  // ---------------------------------------------------------------------
  // TIMERS
  // ---------------------------------------------------------------------

  if (LIVE_MODE) {
    // Live mode: the hero shows the real model win probability (static),
    // so no simulated ticking. Poll the real feeds.
    refreshLiveData();
    setInterval(refreshLiveData, 60000);
    // Season leaderboards change slowly — load once, refresh every 10 min.
    // Board carries the model + real prop lines (credits) — poll every 5 min.
    // MLB's feeds load on the MLB tab and only there: loadMlb, from setSport.
    setInterval(() => { if (state.sport === 'mlb') refreshBoard(); }, 300000);
    setInterval(() => { if (state.sport === 'mlb' && isBatter()) refreshBatters(); }, BATTER_POLL_MS);
    // Tick the outage banner's age and countdown. Only touches the two text nodes
    // — re-rendering the banner every second would fight the Retry button's focus
    // and disabled state, and it only runs while the banner is actually up.
    setInterval(() => {
      if (!el.kCtxBanner || el.kCtxBanner.hidden || !state.feedError) return;
      const age = el.kCtxBanner.querySelector('.cb-age');
      const next = el.kCtxBanner.querySelector('.cb-next');
      if (age) age.textContent = outageAgeLabel();
      if (next) next.textContent = retryCountdownLabel();
      const btn = el.kCtxBanner.querySelector('.cb-retry');
      if (btn) btn.disabled = Date.now() < state.feedRetryAllowedAt;
    }, 1000);
    // Track record grades finished games on read — refresh every 10 min.
    refreshTrackRecord();
    setInterval(refreshTrackRecord, 600000);
    setInterval(() => { if (state.sport === 'mlb') refreshTopLegs(); }, 600000);
    // Picks of the day loads with the starting tab (START_SPORT, at INIT below),
    // which is where the first read happens. /api/picks is cached two minutes
    // at the edge.
    setInterval(() => { if (state.sport === 'picks' || TOP_HOST[state.sport]) refreshPicks(); }, 600000);
    refreshFeedHealth();
    setInterval(refreshFeedHealth, 3600e3);
    // Injury wire (recent IL moves) — refresh every 10 min.
    setInterval(() => { if (state.sport === 'mlb') refreshInjuries(); }, 600000);
    // Live Now — in-progress picks scored live; poll every 45s.
    refreshLiveNow();
    setInterval(refreshLiveNow, 45000);
    // The tabs' grey and live dot: each minute, and at once when the page is back on screen.
    refreshTabs();
    setInterval(refreshTabs, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refreshTabs(); });
    // The NBA, NHL, soccer and NFL tabs: their boards once five minutes old (boardTick), and
    // at once when the page comes back on screen.
    setInterval(boardTick, 60000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) boardTick(); });
  } else {
    // Mock mode: keep the demo lively — simulated win-prob and score nudges.
    setInterval(() => {
      const delta = Math.random() * 4 - 2;
      const next = Math.min(80, Math.max(50, state.winProb + delta));
      state.winProb = Math.round(next * 10) / 10;
      renderWinProb();
    }, 4000);
    setInterval(() => {
      const scores = { ...state.tickerScores };
      Object.keys(scores).forEach((id) => {
        if (Math.random() < 0.35) {
          const [a, b] = scores[id].split('-').map(Number);
          scores[id] = Math.random() < 0.5 ? (a + 1) + '-' + b : a + '-' + (b + 1);
        }
      });
      state.tickerScores = scores;
      renderTicker();
    }, 5000);
  }

  // ---------------------------------------------------------------------
  // INIT
  // ---------------------------------------------------------------------

  el.searchInput.value = state.searchQuery;
  renderAll();

  // The site opens on Picks of the day (2026-10-20): the favourites in every
  // sport on one list, where MLB's board says "no games posted yet" on most
  // days once its season is down to the World Series. A link to a board opens
  // that board instead -- /#slate from the track-record page, /#nflBoard from
  // the NFL priors page.
  //
  // A microtask, not a call here: setSport and the Picks renderer read consts
  // declared further down this script (MLB_ONLY, DOC_TITLE, PICKS_SKELETON),
  // and touching them before the script has run throws. A microtask still runs
  // before the first frame is drawn, so the page never shows the MLB layout
  // first. The boot code above renders as MLB, so the sport is cleared to make
  // setSport apply every flag rather than return early on "mlb".
  // Built-in mock mode (file://, no API) has MLB demo data only, so it opens there.
  // Track Record's sport tabs link here as /#nba and the like (2026-12-04, design step 6).
  const HASH_SPORTS = ['picks', 'mlb', 'nfl', 'nba', 'cbb', 'nhl', 'soccer', 'ufc', 'lol', 'entries'];
  const START_SPORT = !LIVE_MODE ? 'mlb'
    : ({ '#slate': 'mlb', '#nflBoard': 'nfl' }[location.hash]
      || (HASH_SPORTS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'picks'));
  // setSport reads the Picks list for the Picks tab and every sport tab (each
  // heads with its own best leg), so the start needs no read of its own.
  queueMicrotask(() => {
    state.sport = null;
    setSport(START_SPORT);
  });

  // -------------------------------------------------------------------------
  // NFL — game-line context board
  // -------------------------------------------------------------------------
  // Sections that belong to the MLB product. Switching sport hides them rather
  // than trying to make them sport-agnostic: the hero argues the batter-unders
  // thesis and the track record is an MLB record, so showing either under an NFL
  // tab would be a claim we have not earned.
  // Everything on the page that is MLB and only MLB. #yesterdayCard was once
  // missing and stayed on screen under the NFL and soccer boards, reading as
  // those sports' content purely because of where it sat. (The leaderboards
  // section that had the same problem was removed on 2026-09-27.)
  // The slip is not on it: since 2026-10-04 every sport's board can add to it,
  // and a PrizePicks entry or a DraftKings parlay can mix sports.
  // (#liveNow left it on 2026-10-23: every sport's legs are scored live now,
  // and renderLiveNow shows or hides it for the tab.)
  const MLB_ONLY = ['.hero', '#slate', '#record',
    '#yesterdayCard', '#rail'];

  // MLB's feeds load here and nowhere else (2026-11-04). /api/board and
  // /api/batters buy odds on a read, about 45 credits for an uncached
  // fifteen-game slate, and every page open paid for them whichever tab it
  // landed on. Five minutes is how often the tab's own timers read them, so
  // coming back sooner reuses what's here.
  function loadMlb() {
    if (!LIVE_MODE || Date.now() - (state.mlbAt || 0) < BATTER_POLL_MS) return;
    state.mlbAt = Date.now();
    refreshBoard();
    refreshBatters();
    refreshTopLegs();
    refreshInjuries();
  }

  function setSport(s) {
    if (state.sport === s) return;
    state.sport = s;
    if (s === 'mlb') loadMlb();
    document.querySelectorAll('.stab[data-sport]').forEach((t) =>
      t.classList.toggle('active', t.dataset.sport === s));
    const nfl = s === 'nfl';
    // Every non-MLB board hides the MLB furniture, not just the NFL one — the
    // hero, live-now strip, slip and record are all batter-board features.
    for (const sel of MLB_ONLY) {
      const n = document.querySelector(sel);
      if (n) n.hidden = s !== 'mlb';
    }
    applySportChrome(s);
    renderLiveNow();
    renderFeedWarn();
    if (el.nflBoard) el.nflBoard.hidden = !nfl;
    if (el.soccerBoard) el.soccerBoard.hidden = s !== 'soccer';
    // Each board read on the first visit and again once it is five minutes old (boardStale).
    if (s === 'soccer' && boardStale('soccer')) refreshSoccer();
    else if (s === 'soccer' && Date.now() - (state.socPropsAt || 0) > 120e3) refreshSocProps();
    const nbaBoard = document.getElementById('nbaBoard');
    if (nbaBoard) nbaBoard.hidden = s !== 'nba';
    if (s === 'nba' && boardStale('nba')) refreshNba();
    else if (s === 'nba' && Date.now() - ((state.propsAt && state.propsAt.nba) || 0) > 120e3) refreshProps('nba');
    const cbbBoard = document.getElementById('cbbBoard');
    if (cbbBoard) cbbBoard.hidden = s !== 'cbb';
    if (s === 'cbb') { if (boardStale('cbb')) refreshCbb(); else renderCbb(); }
    const nhlBoard = document.getElementById('nhlBoard');
    if (nhlBoard) nhlBoard.hidden = s !== 'nhl';
    if (s === 'nhl' && boardStale('nhl')) refreshNhl();
    else if (s === 'nhl' && Date.now() - ((state.propsAt && state.propsAt.nhl) || 0) > 120e3) refreshProps('nhl');
    const ufcBoard = document.getElementById('ufcBoard');
    if (ufcBoard) ufcBoard.hidden = s !== 'ufc';
    if (s === 'ufc') { if (boardStale('ufc')) refreshUfc(); else renderUfc(); }
    const lolBoard = document.getElementById('lolBoard');
    if (lolBoard) lolBoard.hidden = s !== 'lol';
    if (s === 'lol') { if (boardStale('lol')) refreshLol(); else renderLol(); }
    const pb = document.getElementById('picksBoard');
    if (pb) pb.hidden = s !== 'picks';
    // Read on every visit after two minutes: lineups post and legs move.
    if (s === 'picks') { if (!state.picks || Date.now() - (state.picksAt || 0) > 120e3) refreshPicks(); else renderPicks(); }
    // Every sport tab heads with its own best leg from the same list, so each
    // one reads it too (refreshPicks redraws the card when it lands).
    if (TOP_HOST[s] && (!state.picks || Date.now() - (state.picksAt || 0) > 120e3)) refreshPicks();
    const eb = document.getElementById('entriesBoard');
    if (eb) eb.hidden = s !== 'entries';
    placeRail();
    syncSlipSection();
    renderTopCard();
    if (s === 'entries') { if (!state.entries) refreshEntries(); else renderEntries(); }
    // Hiding on the way out was only half of it. Coming BACK to MLB left the
    // strip hidden until the next batter poll happened to re-render it, which
    // can be minutes -- so the board you switched to was missing its own summary
    // for no reason a reader could see. renderSlateSummary is the existing
    // dispatcher and correctly leaves it hidden when there is nothing to show.
    if (el.slateSummary) {
      if (s !== 'mlb') el.slateSummary.hidden = true;
      else renderSlateSummary();
    }
    if (nfl && boardStale('nfl')) refreshNfl();
    else if (nfl && Date.now() - ((state.propsAt && state.propsAt.nfl) || 0) > 120e3) refreshProps('nfl');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  // A sport tab's own feeds -- its game lines, and with them the cards on the tab -- read again
  // once five minutes old (2026-11-10). They were read once a page load: a page left open from
  // one day to the next (the desktop, where a phone opens it fresh) kept the first day's games,
  // which dropped off as they started, and the next day's never came -- "No NBA games in the
  // next day and a half" over a board of six. Every one of these reads is free: the last
  // capture's snapshot from the database, cached two minutes at the edge.
  const BOARD_STALE_MS = 300e3;
  const BOARD_READ = { nba: () => refreshNba(), nhl: () => refreshNhl(), soccer: () => refreshSoccer(), nfl: () => refreshNfl(), ufc: () => refreshUfc(), lol: () => refreshLol(), cbb: () => refreshCbb() };
  const BOARD_BOX = { nba: 'nbaBoard', nhl: 'nhlBoard', soccer: 'soccerBoard', nfl: 'nflBoard', ufc: 'ufcBoard', lol: 'lolBoard', cbb: 'cbbBoard' };
  function boardStale(s, now = Date.now()) {
    return !state[s] || now - ((state.boardAt && state.boardAt[s]) || 0) > BOARD_STALE_MS;
  }
  const boardReadStart = (s) => { state.boardAt = { ...(state.boardAt || {}), [s]: Date.now() }; };
  // The tab on show, while the page is on screen and nothing in the tab is being typed into:
  // a redraw would take the cursor out of "Find a player". Out of sight it waits, and reads
  // the moment the page is back (the visibilitychange listener under TIMERS).
  function boardTick(now = Date.now()) {
    const s = state.sport;
    if (!BOARD_READ[s] || document.hidden || !boardStale(s, now)) return false;
    const box = document.getElementById(BOARD_BOX[s]), a = document.activeElement;
    if (box && a && a !== document.body && box.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)) return false;
    BOARD_READ[s]();
    return true;
  }

  async function refreshNfl() {
    if (!LIVE_MODE) return;
    boardReadStart('nfl');
    teamFormFetch('nfl').then((n) => { if (n && state.nfl) renderNfl(); });
    const hot = fetchJson('/api/hot-players?sport=nfl').catch(() => null);
    const props = fetchJson('/api/nfl-props').catch(() => null);
    try {
      const d = await fetchJson('/api/nfl-board');
      state.nfl = (d && Array.isArray(d.games)) ? d : { games: [], empty: true };
    } catch (e) {
      state.nfl = { games: [], empty: true, error: 'unreachable' };
    }
    const h = await hot;
    state.hot = { ...state.hot, nfl: (h && h.hot) || null };
    const pr = await props;
    state.propsAt = { ...(state.propsAt || {}), nfl: Date.now() };
    if (pr && Array.isArray(pr.players)) state.props = { ...(state.props || {}), nfl: pr };
    renderNfl();
    propSavedLoad('nfl');
  }

  const AM = (n) => (n == null ? '—' : (n > 0 ? '+' + n : String(n)));
  const BOOK_LABEL = {
    draftkings: 'DK', fanduel: 'FD', betmgm: 'MGM', betrivers: 'BR',
    williamhill_us: 'CZR', pinnacle: 'PIN', lowvig: 'LV', betonlineag: 'BOL',
    novig: 'NOVIG', prophetx: 'PX',
  };
  const bkLabel = (k) => BOOK_LABEL[k] || (k || '').toUpperCase();
  const num = (v) => (v == null ? '—' : String(v));
  const signed = (v) => (v == null ? '—' : (v > 0 ? '+' + v : String(v)));

  // ---- The NFL tab's legs (2026-11-17, the page brief's step 7) ----------------------------------
  // Picks' NFL props still to come (its list and its PrizePicks pool: the passing TDs Under 1.5 the
  // sharp books put at 60%+), best first, a player ESPN lists out last; null before Picks has loaded.
  function nflPicksProps(now = Date.now()) {
    const pk = state.picks;
    if (!pk || pk.error) return null;
    const seen = new Set();
    return [...(pk.legs || []), ...(pk.ppPool || [])]
      .filter((x) => x.kind === 'nfl_ptd' && Date.parse(x.commence) > now && !seen.has(x.legId) && seen.add(x.legId))
      .map(pickAtLine).sort((a, b) => injOut(a) - injOut(b) || (b.p || 0) - (a.p || 0));
  }
  // The tab's legs, in the NHL and NBA tabs' order: today's legs, the best NFL prop Picks lists large
  // and its others under it; then (after the props card) the moneylines, every game's prices under
  // them. The NFL keeps no PrizePicks log of its own to fill the list from: Picks is all of it, and
  // Picks lists games starting within the next day, so between game days the tab says so.
  function nflTodayParts() {
    const picks = nflPicksProps();
    const best = (picks || []).find((x) => !injOut(x)) || null;
    const rest = (picks || []).filter((x) => !best || x.legId !== best.legId);
    const mls = tabMlCardLegs('nfl_ml');
    const ctx = { sport: 'nfl', same: sameGameMap([...(best ? [best] : []), ...rest, ...mls]), topMl: mls.length ? pickLeg(mls[0]).id : null, hasBest: !!best, best };
    const simple = pickLegView() === 'simple';
    const body = (best ? legCardHtml(best, false, '', true, ctx) : '')
      + (rest.length ? '<div class="pk-grp nfl-ptd"><h3 class="pk-gh">PrizePicks: passing TDs Under 1.5</h3>'
        + '<div class="tc-sub">The sharp books’ chance he throws fewer than two touchdowns, de-vigged: Picks lists those at 60%+. Check PrizePicks has 1.5.</div>'
        + `<ol class="tc-legs pk-pool">${rest.map((x) => legCardHtml(x, simple, '', false, ctx)).join('')}</ol></div>` : '')
      + (best ? '' : `<div class="tc-wait-note">${picks ? 'No NFL prop on Picks yet: it lists the games starting within a day.' : 'The NFL legs show once Picks has loaded.'}</div>`);
    return {
      top: tabTodayHtml('nfl', 'The NFL props and moneylines Picks lists, for your PrizePicks entry. The call is yours.', body),
      ml: tabMlHtml('nfl', mls, ctx, 'No NFL favourite at 75%+ in the games starting within a day.'),
    };
  }

  // The board in the NBA and NHL tabs' shape (2026-10-25): the moneyline table
  // and its record. The yardage projections that folded underneath came off on
  // 2026-11-08; the props card above carries the NFL player lines.
  // ---- The NFL board (2026-12-12, the owner's approved "NFL board": design/nfl/) ---------------------
  // The NBA, NHL and Soccer boards' parts with the NFL's data. Its own: the week's games on the strip
  // (every game still to kick off, the spread and total under each), the record line by band, the amber
  // card when the first game day has nothing at 54%+, the price table with the spread and total, the
  // waiting cards that name the closest leg and the favourites still to come.
  const NFL_JUMPS = [['.nb-legs', 'Top legs', 'legs'], ['.nb-search', 'Search props', 'props'], ['.nb-price', 'Prices', 'price'], ['.nb-hot', 'Hot players', 'hot'], ['.nb-mls', 'Moneylines', 'ml']];
  const nfNick = (full, code) => (full ? String(full).trim().split(/\s+/).pop() : code || '');
  const nfMinus = (v) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : 'PK');
  // The favourite's spread ("MIN −4.5"); a pick'em says so.
  function nfSpread(g) {
    if (typeof g.away_spread !== 'number') return null;
    if (g.away_spread < 0) return `${g.awayAb} ${nfMinus(g.away_spread)}`;
    if (g.away_spread > 0) return `${g.homeAb} ${nfMinus(-g.away_spread)}`;
    return 'Pick’em';
  }
  // The week's games still to kick off, earliest first: the board's slate and the next one (`later`), in
  // the props read's codes where it has the game (its codes are the ones Hot players and Search use).
  function nflWeek(now = Date.now()) {
    const d = state.nfl, pr = propData('nfl');
    const pg = new Map(((pr && pr.games) || []).map((g) => [String(g.id), g]));
    const seen = new Set();
    const list = [...((d && d.games) || []), ...((d && d.later) || [])]
      .filter((g) => Date.parse(g.commence) > now && !seen.has(String(g.id)) && seen.add(String(g.id)))
      .sort((a, b) => Date.parse(a.commence) - Date.parse(b.commence))
      .map((g) => { const p = pg.get(String(g.id)); return { ...g, id: String(g.id), b: g, awayAb: (p && p.awayAb) || g.away, homeAb: (p && p.homeAb) || g.home,
        awayNick: nfNick(g.awayFull, g.away), homeNick: nfNick(g.homeFull, g.home), away: g.awayFull || g.away, home: g.homeFull || g.home }; });
    const days = [...new Set(list.map((g) => ptDayOf(Date.parse(g.commence))))];
    return { list, days, count: (day) => list.filter((g) => ptDayOf(Date.parse(g.commence)) === day).length, week: (list.find((g) => g.week != null) || {}).week };
  }
  const nfDayWord = (day, now) => (day === ptDayOf(now) ? 'tonight' : scDay(day, now));
  const nfDayShort = (day) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short' }).format(new Date(day + 'T12:00:00Z'));
  // The favourite of a game, from the price read: its nickname, fair chance, best price and book.
  function nfFav(g) {
    const b = g.b || g;
    if (!b.pickTeam || typeof b.pickFair !== 'number') return null;
    const home = b.pickTeam === b.home;
    return { nick: home ? g.homeNick : g.awayNick, code: b.pickTeam, fair: b.pickFair, price: b.pickPrice, book: b.pickBook, value: b.pickValue, g };
  }
  // The props read's numbers in a set of games: every player's best sharp chance (not an out player's).
  function nfPropBest(games) {
    const d = propData('nfl');
    if (!d) return [];
    const gi = new Map((d.games || []).map((g, i) => [String(g.id), i]));
    const out = [];
    for (const g0 of games) {
      const i = gi.get(g0.id);
      if (i == null) continue;
      const g = d.games[i];
      for (const p of (d.players || []).filter((x) => x.g === i && !injOut(x))) {
        for (const s of Object.keys(PROP_STATS.nfl)) {
          const v = propView('nfl', d, g, p, s);
          if (v.p != null && v.src !== 'none') out.push({ g, p, s, v, ch: Math.max(v.fair, 100 - v.fair) });
        }
      }
    }
    return out.sort((a, b) => b.ch - a.ch);
  }
  // Picks' NFL legs still to come in a set of games: its props (passing TDs) and its favourites.
  const nfInGames = (x, games) => games.some((g) => String(x.legId || '').includes(g.id) || ((x.spec && x.spec.gamePk) || '') === `${g.b.away} @ ${g.b.home}|${ptDayOf(Date.parse(g.commence))}`);
  function nflRecordHtml(r) {
    if (!r || !r.record) return '<p class="nb-rec">Favorites logged from Week 1, graded each morning.</p>';
    const w = (x) => parseInt(String(x.record).split(/[–-]/)[0], 10);
    const b75 = r.byBand && r.byBand['75+'], b65 = r.byBand && r.byBand['65-75'];
    return `<p class="nb-rec">Record so far <b>${esc(String(r.record).replace('-', '–'))}</b>`
      + (b75 && b75.n ? ` · favorites at 75%+ <b>${w(b75)} of ${b75.n}</b> (${esc(String(b75.expected))}% expected)` : '')
      + (b65 && b65.n ? ` · at 65–75% <b>${w(b65)} of ${b65.n}</b> (${esc(String(b65.expected))}% expected, off Picks)` : '') + '</p>';
  }
  // When a favourite joins Picks: a day before its kickoff (Picks lists the games within a day).
  function nfJoins(t, now) {
    const at = t - 864e5, d = ptDayOf(at);
    const h = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' }).format(new Date(at)));
    return at <= now ? 'now' : `${d === ptDayOf(now) ? 'today' : scDay(d, now)} ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}`;
  }
  // The amber card when the first game day has nothing at 54%+: its game(s), the strongest prop, the
  // next day's big favourites and when they join Picks, both days' counts.
  function nflTonightHtml(wk, now) {
    const [d0, d1] = wk.days;
    if (!d0) return '';
    const g0 = wk.list.filter((g) => ptDayOf(Date.parse(g.commence)) === d0);
    const best = nfPropBest(g0)[0];
    const word = nfDayWord(d0, now);
    const head = g0.length === 1 ? `${g0[0].awayNick} @ ${g0[0].homeNick} · ${propKick(g0[0].commence)}` : `${g0.length} games · first ${propKick(g0[0].commence)}`;
    const big = d1 ? wk.list.filter((g) => ptDayOf(Date.parse(g.commence)) === d1).map(nfFav).filter((f) => f && f.fair >= 75) : [];
    const sub = (best ? `The strongest prop is ${Math.round(best.ch)}%. Search props below lists every player with a line.` : 'Each game’s sharp numbers come about four hours before it.')
      + (big.length ? ` ${scTitle(scDay(d1, now))}’s ${scNum(big.length)} big favorite${big.length === 1 ? '' : 's'} join${big.length === 1 ? 's' : ''} Picks ${nfJoins(Math.min(...big.map((f) => Date.parse(f.g.commence))), now)}.` : '');
    const tile = (day) => `<div class="sc-nt"><span>${esc(nfDayWord(day, now).toUpperCase())}</span><p>${esc(scPlural(wk.count(day), 'game'))}</p></div>`;
    return `<div class="sc-next" role="status"><div class="sc-nx"><span class="sc-nk">${esc(word)}</span><b>${esc(`${head} · nothing at ${PROP_STRONG}%+ yet`)}</b><span>${esc(sub)}</span></div>`
      + `<div class="sc-nts">${tile(d0)}${d1 ? tile(d1) : ''}</div></div>`;
  }
  // The strip: All with each day's count, then every game of the week, the spread and total under it.
  function nflStripHtml(wk, game) {
    const all = `<button type="button" class="rf-game pk-game nb-all${game === 'all' ? ' on' : ''}" data-action="nba-game" data-sport="nfl" data-game="all" aria-pressed="${game === 'all'}"><b>All</b><span>${esc(wk.days.map((d) => `${wk.count(d)} ${nfDayShort(d)}`).join(' · '))}</span></button>`;
    const one = (g) => {
      const club = (c) => `<span class="nb-gc">${clubMarkHtml('nfl', c, 16)}${esc(c)}</span>`;
      const line = [nfSpread(g), typeof g.total === 'number' ? `O/U ${g.total}` : null].filter(Boolean).join(' · ');
      return `<button type="button" class="rf-game pk-game nb-g sc-g${game === g.id ? ' on' : ''}" data-action="nba-game" data-sport="nfl" data-game="${esc(g.id)}" aria-pressed="${game === g.id}" aria-label="${esc(`${g.away} at ${g.home}, ${soccerKick(g.commence)}`)}">`
        + `<span class="nb-gt">${esc(soccerKick(g.commence))}</span><span class="nb-gm">${club(g.awayAb)}<i>@</i>${club(g.homeAb)}</span>`
        + (line ? `<span class="nb-gp">${esc(line)}</span>` : '') + '</button>';
    };
    return `<div class="nb-strip"><div class="nb-sh"><span class="nb-ck">Games${wk.week != null ? ` · week ${esc(String(wk.week))}` : ''}</span><span>earliest first</span></div>`
      + `<div class="rf-games nb-games" role="group" aria-label="Show one game">${all}${wk.list.map(one).join('')}</div></div>`;
  }
  // Top legs: Picks' NFL props within a day as the board's cards; else the closest prop, and why it isn't one.
  function nflLegsHtml(wk, game, legs, ctx, now) {
    const head = rfHead('nflLegsH', 'Top legs', 'legs', 'Props and favorites within a day');
    let body;
    if (legs.length) body = `<div class="nb-cards">${legs.map((x, i) => nbCardHtml(x, ctx, i === 0)).join('')}</div>`;
    else if (!state.picks || state.picks.error) body = '<p class="rf-note">The NFL legs show once Picks has loaded.</p>';
    else {
      const shown = wk.list.filter((g) => game === 'all' || g.id === game);
      const d0 = shown.length ? ptDayOf(Date.parse(shown[0].commence)) : null;
      const day = shown.filter((g) => ptDayOf(Date.parse(g.commence)) === d0);
      const c = nfPropBest(day)[0];
      let p = 'Each game’s sharp numbers come about four hours before it. Search props below shows every player with a line.';
      if (c) {
        const name = PROP_STATS.nfl[c.s][1];
        const proj = typeof c.v.proj === 'number' ? c.v.proj : null;
        const against = proj != null && (c.v.side === 'Under' ? proj > c.v.line : proj < c.v.line);
        const l = c.v.vals.slice(-10), n = l.length;
        const went = l.filter((y) => (c.v.side === 'Under' ? y > c.v.line : y < c.v.line)).length;
        const but = [against ? `his projection is ${rfNum(proj)}` : '', n >= 5 && went > n / 2 ? `he has gone ${c.v.side === 'Under' ? 'over' : 'under'} in ${went} of his last ${n}` : ''].filter(Boolean);
        p = `The ${c.ch >= PROP_STRONG ? 'strongest prop' : 'closest'} is ${c.p.name} ${c.v.side} ${c.v.line} ${name} at ${Math.round(c.ch)}%${but.length ? `, but ${but.join(' and ')}` : ''}. ${c.ch >= PROP_STRONG ? ' Picks lists passing-TDs Unders at 60%+ and favorites at 75%+.' : ''} Search props below shows every player with a line.`;
      }
      // A prop at 54%+ in Search isn't a Picks leg (Picks lists the NFL's passing-TDs Unders at 60%+).
      body = scWaitHtml(`No NFL leg ${c && c.ch >= PROP_STRONG ? 'on Picks' : `at ${PROP_STRONG}%+`} ${d0 ? (nfDayWord(d0, now) === 'tonight' ? 'tonight' : `on ${scDay(d0, now)}`) : 'this week'}`, p);
    }
    return `<section class="rf-sec nb-legs" aria-labelledby="nflLegsH">${head}${body}</section>`;
  }
  // Every game's price: the spread and total beside the likelier winner, its fair chance, the best price
  // and its book, the value; an indigo 75%+ tag on a favourite at 75%+. The row opens its breakdown.
  function nflPriceHtml(wk, game, now) {
    const d = state.nfl;
    const head = rfHead('nflPriceH', 'Every game’s price', 'price', `Fair from ${(() => { const n = Math.max(0, ...wk.list.map((g) => g.b.sharpN || 0)); return n > 1 ? `${n} sharp books` : 'Pinnacle'; })()} · best book price`);
    if (!d) return `<section class="rf-sec nb-price" aria-labelledby="nflPriceH">${head}<p class="rf-note">Loading…</p></section>`;
    if (d.error) return `<section class="rf-sec nb-price" aria-labelledby="nflPriceH">${head}<p class="rf-note">Lines unavailable (${esc(d.error)}).</p></section>`;
    const gs = wk.list.filter((g) => game === 'all' || g.id === game);
    const favs = gs.map(nfFav);
    const ups = favs.filter((f) => f && typeof f.value === 'number' && f.value > 0);
    const big = favs.filter((f) => f && f.fair >= 75);
    const bigDays = [...new Set(big.map((f) => ptDayOf(Date.parse(f.g.commence))))];
    const legend = `<span class="nb-vl">${ups.length ? `<b>+ value</b> ${ups.length} · ${esc(ups.map((f) => f.nick).join(', '))}` : 'No + value this week'}`
      + `${big.length ? ` · ${scPlural(big.length, 'favorite')} at 75%+${bigDays.length === 1 ? ` ${esc(nfDayWord(bigDays[0], now) === 'tonight' ? 'tonight' : scDay(bigDays[0], now))}` : ''}` : ''}</span>`;
    const th = ['Game', 'Spread', 'O/U', 'Likelier winner', 'Fair', 'Best price', 'Value'].map((h, i) => `<span role="columnheader" class="nf-c${i}">${h}</span>`).join('');
    const row = (g, f) => {
      const open = state.nflOpen === g.id;
      const club = (c) => `<span class="nb-gc">${clubMarkHtml('nfl', c, 18)}${esc(c)}</span>`;
      const v = f && f.value;
      return `<div class="nf-pr${typeof v === 'number' && v > 0 ? ' val' : ''}${open ? ' open' : ''}" role="row" data-action="nfl-toggle" data-id="${esc(g.id)}" tabindex="0" aria-expanded="${open}" aria-label="${esc(`${g.away} at ${g.home}`)} — toggle breakdown">`
        + `<span role="cell" class="nf-c0"><span class="nb-gm">${club(g.awayAb)}<i>@</i>${club(g.homeAb)}</span><span class="nb-pt">${esc(soccerKick(g.commence))}</span></span>`
        + `<span role="cell" class="nf-c1">${esc(nfSpread(g) || '—')}</span>`
        + `<span role="cell" class="nf-c2">${typeof g.total === 'number' ? esc(String(g.total)) : '—'}</span>`
        + `<span role="cell" class="nf-c3">${f ? `<b>${esc(f.nick)}</b>${f.fair >= 75 ? ' <span class="nf-75">75%+</span>' : ''}` : '<span class="nb-dim">no sharp book yet</span>'}</span>`
        + `<span role="cell" class="nf-c4">${f ? `${f.fair}%` : '—'}</span>`
        + `<span role="cell" class="nf-c5">${f && typeof f.price === 'number' ? priceCellHtml(f.price, f.book) : '—'}</span>`
        + `<span role="cell" class="nf-c6"><b class="nb-v${typeof v === 'number' && v > 0 ? ' up' : ''}">${v == null ? '—' : `${v > 0 ? '+' : ''}${v}%`}</b> <span class="sc-chev" aria-hidden="true">${open ? '▴' : '▾'}</span></span></div>`
        + (open ? `<div class="nb-pd">${nflDetail(g.b)}</div>` : '');
    };
    const body = !gs.length ? `<div class="nfl-empty">No NFL games left on this slate${d.asOf ? ` — lines last read ${esc(soccerKick(d.asOf))}` : ''}.</div>`
      : `<div class="nf-tbl" role="table" aria-label="Every game's price"><div class="nf-pr nf-ph" role="row">${th}</div>${gs.map((g, i) => row(g, favs[i])).join('')}</div>`;
    return `<section class="rf-sec nb-price" aria-labelledby="nflPriceH">${head}<div class="nb-pbar">${priceFmtHtml()}${gs.length ? legend : ''}</div>${body}</section>`;
  }
  // Moneylines: Picks' favourites at 75%+ within a day; with none, the likeliest within a day and the
  // big favourites still to come, with the day they join Picks.
  // The moneyline favorites (2026-12-12, the owner: "show the moneyline favorites on the NFL tab too",
  // as the UFC tab's): each game's sharp-book favorite at Picks' bar (nfl_ml in worker.js, 75%+) this
  // week, likeliest first, with its best price and kickoff, on Picks now or when it joins (a day before
  // kickoff); the games under the bar counted below, the closest named.
  const NF_ML_MIN = 75;
  function nfFavsHtml(wk, game, mls, now) {
    const all = wk.list.filter((g) => game === 'all' || g.id === game).map(nfFav).filter(Boolean);
    if (!all.length) return '';
    const on = all.filter((f) => f.fair >= NF_ML_MIN).sort((a, b) => b.fair - a.fair);
    const under = all.filter((f) => f.fair < NF_ML_MIN).sort((a, b) => b.fair - a.fair);
    const onPicks = (f) => mls.some((x) => nfInGames(x, [f.g]));
    const opp = (f) => (f.code === (f.g.b || f.g).home ? f.g.awayNick : f.g.homeNick);
    const tile = (f) => {
      const t = Date.parse(f.g.commence), j = nfJoins(t, now);
      const when = onPicks(f) ? 'on Picks' : j === 'now' ? 'not on Picks yet' : `joins Picks ${j}`;
      return `<div class="uf-st uf-fav"><div><b>${esc(f.nick)}</b><span>${esc([`v ${opp(f)}`, f.price != null ? `${rfAm(f.price)} ${bkLabel(f.book)}` : '', soccerKick(f.g.commence), when].filter(Boolean).join(' · '))}</span></div><em>${esc(String(f.fair))}%</em></div>`;
    };
    const foot = under.length ? `<p class="uf-fnote">${on.length ? `${scTitle(scNum(under.length))} more ${under.length === 1 ? 'game has its' : 'games have their'} favorite under ${NF_ML_MIN}%` : `No favorite at ${NF_ML_MIN}%+ this week`}: the closest is ${under[0].nick} at ${under[0].fair}% (${rfAm(under[0].price)} ${bkLabel(under[0].book)}).</p>` : '';
    return `<div class="uf-strong uf-favs"><span class="nb-ck">Moneyline favorites · ${NF_ML_MIN}%+ go on Picks</span>${on.length ? `<div class="uf-sts">${on.map(tile).join('')}</div>` : ''}${foot}</div>`;
  }
  function nflMlHtml(wk, game, mls, now) {
    if (mls.length) return nbMlHtml(mls, 'all', 'Favorites at 75%+ within a day');
    const head = rfHead('nflMlH', 'Moneylines', 'ml', 'Favorites at 75%+ within a day');
    if (!state.picks || state.picks.error) return `<section class="rf-sec nb-mls" aria-labelledby="nflMlH">${head}<p class="rf-note">The moneylines show once Picks has loaded.</p></section>`;
    const gs = wk.list.filter((g) => game === 'all' || g.id === game);
    const soon = gs.filter((g) => Date.parse(g.commence) - now <= 864e5).map(nfFav).filter(Boolean).sort((a, b) => b.fair - a.fair);
    const later = gs.filter((g) => Date.parse(g.commence) - now > 864e5).map(nfFav).filter((f) => f && f.fair >= 75).sort((a, b) => b.fair - a.fair);
    const d0 = gs.length ? ptDayOf(Date.parse(gs[0].commence)) : null;
    const b = soon.length && soon[0].fair >= 75 ? `Not on Picks yet: ${soon[0].nick} ${soon[0].fair}%`
      : soon.length ? `None ${d0 && nfDayWord(d0, now) === 'tonight' ? 'tonight' : 'within a day'}: ${soon[0].nick} ${/s$/.test(soon[0].nick) ? 'are' : 'is'} ${soon[0].fair}%` : 'No favorite at 75%+ within a day';
    const ld = later.length ? ptDayOf(Date.parse(later[0].g.commence)) : null;
    const p = later.length ? `Coming ${scDay(ld, now)}, on Picks from ${nfJoins(Math.min(...later.map((f) => Date.parse(f.g.commence))), now)}: ${later.map((f) => `${f.nick} ${f.fair}% (${rfAm(f.price)} ${bkLabel(f.book)})`).join(', ')}.`
      : 'No favorite at 75%+ in the rest of this week’s games.';
    return `<section class="rf-sec nb-mls" aria-labelledby="nflMlH">${head}${scWaitHtml(b, p)}</section>`;
  }
  function renderNfl() {
    const d = state.nfl;
    if (!d) return;
    const grid = document.getElementById('nflMlGrid');
    if (!grid) return;
    nbSp = 'nfl';
    const now = Date.now(), pre = d.seasonType === 'PRE';
    const wk = nflWeek(now);
    if (el.nflBoardTitle) el.nflBoardTitle.textContent = pre ? 'Preseason Board' : 'NFL Board';
    if (el.nflCount) el.nflCount.textContent = [wk.week != null ? `Week ${wk.week}` : '', ...wk.days.map((day, i) => (i === 0 ? `${scPlural(wk.count(day), 'game')} ${nfDayWord(day, now)}` : `${wk.count(day)} ${scDay(day, now)}`))].filter(Boolean).join(' · ');
    const note = document.getElementById('nflNote');
    if (note) note.textContent = 'Sharp-book fair line · best DK/FD price' + (d.asOf ? ` · prices as of ${soccerKick(d.asOf)}` : '') + (pre ? ' · preseason: starters sit' : '');
    // The NFL board (2026-12-12, the owner's approved "NFL board"): the record by band, the controls,
    // the amber card when the first game day has nothing at 54%+, the week's games, the jump menu; then
    // Top legs, Search props, Every game's price, Hot players, Moneylines, each filtered to the game picked.
    const game = nbGamePicked(wk.list);
    const inG = wk.list.filter((g) => game === 'all' || g.id === game);
    const props = nflPicksProps(now) || [];
    const legs = props.filter((x) => nfInGames(x, inG));
    const mls = tabMlCardLegs('nfl_ml', now).filter((x) => nfInGames(x, inG));
    const ctx = { sport: 'nfl', same: sameGameMap([...legs, ...mls]), topMl: null, hasBest: false };
    const g0 = wk.days[0] ? wk.list.filter((g) => ptDayOf(Date.parse(g.commence)) === wk.days[0]) : [];
    const top0 = nfPropBest(g0)[0];
    const quiet = g0.length && !d.error && !props.concat(tabMlCardLegs('nfl_ml', now)).some((x) => nfInGames(x, g0)) && !(top0 && top0.ch >= PROP_STRONG);
    grid.innerHTML = `<div class="rf-top nb-top">${d.error ? '' : nflRecordHtml(d.record)}${nbControlsHtml()}${quiet ? nflTonightHtml(wk, now) : ''}${d.error ? '' : nfFavsHtml(wk, game, mls, now)}${nflStripHtml(wk, game)}${nbJumpHtml(NFL_JUMPS)}</div>`
      + nflLegsHtml(wk, game, legs.concat(mls), ctx, now) + nbSearchHtml(game, wk.list) + nflPriceHtml(wk, game, now) + nbHotHtml(game, wk.list) + nflMlHtml(wk, game, mls, now);
    for (const b of grid.querySelectorAll('.pk-jl')) b.hidden = !grid.querySelector(b.dataset.to);
  }


  // The games still to kick off, one row each, as the NBA and NHL tabs draw
  // them. A game under way is left out: the feed's prices for it are in-game
  // ones (Panthers +3000 with "56.7% value" on Oct 25), not a pregame read.
  // One Pacific day at a time, as the NBA, NHL and soccer tables (2026-11-11, the owner: "do the same
  // for the NFL table"): the worker sends its slate and, as `later`, the next one. The next slate comes
  // up as the slate's last game kicks off -- the table sat empty for the six hours the worker keeps a
  // kicked-off slate -- or early from the line under the table.
  function renderNflMoneyline(d, pre) {
    const grid = document.getElementById('nflMlGrid');
    if (!grid) return;
    const sp = mlDaySplit((d.games || []).concat(d.later || []));
    const games = mlTableGames('nfl', sp);
    const wk = sp.shown.find((g) => g.week != null);
    if (el.nflBoardTitle) el.nflBoardTitle.textContent = pre ? 'Preseason Board' : 'NFL Board';
    if (el.nflCount) { const c = mlCountText(sp); el.nflCount.textContent = c ? `${c}${wk ? ' · week ' + wk.week : ''}` : ''; }
    const note = document.getElementById('nflNote');
    if (note) note.textContent = 'Sharp-book fair line · best DK/FD price' + (d.asOf ? ` · prices as of ${soccerKick(d.asOf)}` : '')
      + (pre ? ' · preseason: starters sit' : '');
    if (d.error) { grid.innerHTML = `<div class="nfl-empty">Lines unavailable (${esc(d.error)}).</div>`; return; }
    const rec = gmRecordHtml(d.record, 'Record: logged from Week 1, graded from ESPN’s finals each morning.');
    // The page brief's step 7 (2026-11-17), in the NHL and NBA tabs' order: today's legs as leg cards,
    // the best one Picks lists large; the props card with its stat buttons; the moneylines as cards
    // with every game's prices under them; Hot players. Hot players had sat above the table.
    const parts = nflTodayParts();
    const table = games.length ? nflTable(games) + mlLaterHtml('nfl', sp)
      : `<div class="nfl-empty">No NFL games left on this slate${d.asOf ? ` — lines last read ${esc(soccerKick(d.asOf))}` : ''}.</div>`;
    grid.innerHTML = rec + parts.top + propsCardHtml('nfl') + parts.ml(table) + hotCardHtml('nfl');
  }

  function kickoff(iso) {
    if (!iso) return '';
    const t = new Date(iso);
    if (isNaN(t)) return '';
    return t.toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  }



  // NFL moneyline table. Deliberately emits the same .board / .board-row markup
  // the MLB moneyline view uses rather than a parallel component: it inherits the
  // column widths, the row chrome, the expand styling and — the part that would
  // otherwise have to be rebuilt — the mobile collapse, which keys on
  // .board-row:not(.expanded).
  //
  // Columns match the NBA and NHL tabs' heads (2026-10-25).
  const NFL_ML_COLS = ['Game', 'Likelier winner', 'Best price', 'Value', 'Fair', 'Books', ''];

  function nflTable(games) {
    const head = NFL_ML_COLS.map((h) => `<span>${h}</span>`).join('');
    // view-moneyline carries --bcols. Without it .board-row has no column template
    // and every cell collapses to content width -- rows went 201px instead of 97px.
    return `<div class="board view-moneyline" id="nflBoardWrap"><div class="board-inner">`
      + `<div class="board-head-row">${head}</div>`
      + `<div>${games.map(nflRow).join('')}</div>`
      + `</div></div>`;
  }

  // Where our fair number sits against what the price implies, in the same
  // grammar every other board uses: the fill is ours, the tick is the market's.
  // The gap between them IS the value cell, so the bar is that number made
  // readable — and it survives the phone collapse, where the caption does not.
  function nflMlBar(g) {
    if (g.fairSrc === 'MKT' || g.pickFair == null) return '';
    return miniBar(g.pickFair, g.pickImplied, (v) => v)
      + `<span class="bw-cush">fair <b>${g.pickFair}%</b>`
      + (g.pickImplied != null ? ` · tick: price <b>${g.pickImplied}%</b>` : ' · no price')
      + `</span>`;
  }

  function nflRow(g) {
    const open = state.nflOpen === g.id;
    const isMkt = g.fairSrc === 'MKT';

    // Sub-line carries what the card used to: kickoff, the market's own numbers,
    // and the roof when it is not simply outdoors.
    const sub = [
      g.awayFull && g.homeFull ? `${g.awayFull} at ${g.homeFull}` : null,
      // Kickoff for the desktop, where the head line's .row-when is hidden (see mlTabRow).
      g.commence ? esc(kickWhole(g.commence)) : null,
      g.away_spread != null ? `${g.away} ${signed(g.away_spread)}` : null,
      g.total != null ? `O/U ${g.total}` : null,
      g.roof && g.roof !== 'outdoors' ? g.roof : null,
    ].filter(Boolean).join(' · ');

    // An MKT row has no fair line, so it carries no team-to-win, no value and no
    // win probability. Those cells stay empty rather than borrowing the market's
    // number and presenting it as ours.
    // Each club by its nickname and mark, as the NBA and NHL rows show them.
    const nick = (t) => nflNick(g, t);
    const club = (t, logo) => `<span class="mc-club">${avatarHtml({ sport: 'nfl', isTeam: true, team: t, logo, name: nick(t), size: 22 })}<b>${esc(nick(t))}</b></span>`;
    const pick = isMkt ? '<span class="odds-blank">fewer than two sharp books</span>'
      : (g.pickTeam ? ctxPick(nick(g.pickTeam), (g.pickTeam === g.home ? g.homeFull : g.pickTeam === g.away ? g.awayFull : null) || g.pickTeam) : '—');
    const odds = isMkt
      ? (g.away_price != null
        ? `<span class="odds-cell mono">${priceText(g.away_price)} / ${priceText(g.home_price)}</span>`
        : '<span class="odds-blank">no price</span>')
      : priceCellHtml(g.pickPrice, g.pickBook);
    const val = (!isMkt && g.pickValue != null) ? g.pickValue : null;
    // Green only when the fair line actually sits above the price. Value is the
    // one number here that says "this price is better than fair", so it is the
    // one that earns the positive colour.
    const valColor = val == null ? 'var(--textFaint)' : (val > 0 ? 'var(--positive)' : 'var(--textDim)');
    const valLabel = val == null ? '—' : (val > 0 ? '+' : '') + val + '%';
    const winProb = (!isMkt && g.pickFair != null)
      ? `<span class="interval-cell" style="color:var(--model)">${g.pickFair}%</span>`
      : '<span class="interval-cell">—</span>';
    const chip = isMkt
      ? '<span class="ctx-chip nfl-mktchip">MKT</span>'
      : `<span class="ctx-chip">sharp ${g.sharpN}</span>`;

    // The star takes the side the row leads with; the breakdown offers both.
    // Not once the game has kicked off — the row's price is gone by then.
    const upcoming = g.commence && Date.parse(g.commence) > Date.now();
    const star = upcoming && g.pickTeam && typeof g.pickPrice === 'number' ? offerStar(nflMlLeg(g, g.pickTeam)) : '';
    const row = `<div class="board-row${open ? ' expanded' : ''}" data-action="nfl-toggle" data-id="${g.id}"
        role="button" tabindex="0" aria-expanded="${open ? 'true' : 'false'}"
        aria-label="${g.away} at ${g.home} — toggle breakdown">
        <div class="matchup-cell">
          <span class="mc-head">${star}${club(g.away, g.awayLogo)}<span class="at-sep">@</span>${club(g.home, g.homeLogo)}${
            // The sub-line below carries the clubs, the spread and the total,
            // and the phone collapse hides it. Kickoff rides the head line so it
            // survives, the same rule the MLB rows follow.
            g.commence ? `<span class="row-when">${esc(soccerKick(g.commence))}</span>` : ''}</span>
          <span class="matchup-sub">${sub}</span>
        </div>
        <span>${pick}${nflMlBar(g)}</span>
        ${odds}
        <span class="edge-cell" style="color:${valColor}">${valLabel}</span>
        ${winProb}
        <span class="tier-cell">${chip}</span>
        <span class="chevron">${open ? '▲' : '▼'}</span>
      </div>`;
    return row + (open ? nflDetail(g) : '');
  }

  function nflDetail(g) {
    const isMkt = g.fairSrc === 'MKT';
    const cell = (k, v) => `<div class="nfd-c"><span>${k}</span><b>${v}</b></div>`;
    const read = isMkt
      ? `Only ${g.sharpN} sharp book${g.sharpN === 1 ? '' : 's'} quoted this game, so there is no fair line to price against. `
        + `The prices shown are the market's, not a value read.`
      : `Fair from ${(g.fairBooks || []).map(bkLabel).join(' · ')}, Shin de-vigged and medianed. `
        + `<b>${g.pickTeam}</b> is fair at <b>${g.pickFair}%</b>; the best price of ${AM(g.pickPrice)} at `
        + `${bkLabel(g.pickBook)} implies ${g.pickImplied}%. `
        + (g.pickValue > 0
          ? `That is <b>${g.pickValue} points of value</b>.`
          : `That is ${Math.abs(g.pickValue)} points the wrong way — no value at this price.`);
    const upcoming = g.commence && Date.parse(g.commence) > Date.now();
    const adds = upcoming
      ? [g.away, g.home].filter((t) => typeof (t === g.home ? g.home_price : g.away_price) === 'number'
          || (t === g.pickTeam && typeof g.pickPrice === 'number'))
        .map((t) => { const leg = nflMlLeg(g, t); return offerButton(leg, `${t} ML ${AM(leg.odds)}`); }).join('')
      : '';
    return `<div class="expanded-detail nfl-detail">
      <div class="nfd-k">Price read</div>
      <div class="nfd-read">${read}</div>
      ${adds ? `<div class="leg-adds">${adds}</div>` : ''}
      <div class="nfd-grid">
        ${cell('Spread', g.away + ' ' + signed(g.away_spread))}
        ${cell('Total', num(g.total))}
        ${cell('Implied ' + g.away, num(g.away_implied))}
        ${cell('Implied ' + g.home, num(g.home_implied))}
        ${cell('Books', g.books)}
        ${cell('Roof', g.roof || '—')}
      </div>
      ${bookLinesHtml([{ name: nflNick(g, g.away), prices: bookPriceMap(g.away_books) }, { name: nflNick(g, g.home), prices: bookPriceMap(g.home_books) }])}
      ${teamFormHtml('nfl', g.awayFull || g.away, g.homeFull || g.home, Date.parse(g.commence || ''), () => mlGameInj('nfl', nflGameKey(`${g.away} @ ${g.home}`, g.commence)))}
      <div class="nfd-foot">Not posted. The moneyline is logged and graded on the site's own record; add either side to your slip above.</div>
    </div>`;
  }


  // Run Line as table rows. Was the last view still built from cards, which made
  // it 220px a row against 81px everywhere else. The data was always table-
  // shaped — two sides, a price, a fair cover percentage and a verdict — so the
  // card format was buying height without buying information.
  //
  // Uses the shared .board-row markup and its own --bcols, so it inherits the
  // column grid, the expand chrome and the mobile collapse like every other view.
  function renderRunlineRows(games) {
    const money = (v) => v == null ? '—' : (v > 0 ? '+' + v : String(v));
    return games.map((g) => {
      const rl = g.rl || {};
      const isExpanded = state.expandedId === g.id;
      const isPick = typeof rl.tier === 'number' && rl.modelAgrees;

      const sideObj = (abbr, point, price, cover) => ({ abbr, point, price, cover });
      const sides = [
        sideObj(rl.homeAbbr, rl.homePoint, rl.homePrice, rl.homeCoverPct),
        sideObj(rl.awayAbbr, rl.awayPoint, rl.awayPrice, rl.awayCoverPct),
      ].sort((a, b) => (a.point ?? 0) - (b.point ?? 0));
      const pt = (v) => v == null ? '' : (v > 0 ? '+' : '') + v;

      // The side the value sits on, which is what the card led with.
      const val = sides.find((s) => s.abbr === rl.teamAbbr) || sides[0];
      const other = sides.find((s) => s !== val);

      const status = (g.status === 'Live' || g.status === 'Final') && g.score && g.score.includes('-')
        ? `${g.status === 'Live' ? '● Live' : 'Final'} ${esc(g.score)}`
        : esc(g.timeLabel || 'TBD');
      // The matchup already leads the head cell; repeating it here printed
      // "NYY @ TOR NYY @ TOR · 10:37 AM PT". The sub-line carries time and score.
      const sub = status;

      const edgeVal = rl.edge;
      const edgeColor = edgeVal == null ? 'var(--textFaint)'
        : (isPick ? 'var(--positive)' : edgeVal > 0 ? 'var(--textDim)' : 'var(--textFaint)');
      const edgeLabel = edgeVal == null ? '—' : (edgeVal > 0 ? '+' : '') + edgeVal + '%';

      // T1/T2/T3 came off the same edge ranking the batter board just dropped --
      // and with no graded run-line record at all, an ordering here rests on less
      // evidence than the one that was removed, not more.
      const chip = isPick ? tierChip('lean') : tierChip('pass');

      const row = `<div class="board-row${isExpanded ? ' expanded' : ''}${rl.closed ? ' rl-closed-row' : ''}"
          data-action="row-click" data-id="${esc(g.id)}"
          role="button" tabindex="0" aria-expanded="${isExpanded}"
          aria-label="${esc(g.matchup || '')} — toggle breakdown">
          <div class="matchup-cell">
            <span class="mc-head"><b>${esc(g.matchup || '—')}</b>${rl.closed ? '<span class="rl-closed">closed</span>' : ''}</span>
            <span class="matchup-sub">${sub}</span>
          </div>
          <span>${esc(val.abbr || '—')} ${esc(pt(val.point))}</span>
          <span class="odds-cell mono">${esc(money(val.price))}</span>
          <span class="edge-cell" style="color:${edgeColor}">${edgeLabel}</span>
          <span class="interval-cell" style="color:var(--model)">${val.cover == null ? '—' : val.cover + '%'}</span>
          <span class="tier-cell">${chip}</span>
          <span class="chevron">${isExpanded ? '▲' : '▼'}</span>
        </div>`;

      if (!isExpanded) return row;

      // The panel carries what the card's second half used to: both sides side by
      // side, and the model's verdict in words.
      const lean = isPick
        ? `<span class="rl-ok">✓</span> model backs <b>${esc(rl.teamAbbr)}</b> ${esc(pt(val.point))}`
        : (rl.edge != null && rl.edge > 0
          ? `<span class="rl-no">✕</span> value shows on <b>${esc(val.abbr)} ${esc(pt(val.point))}</b>, but the model does not back it — <b>no play</b>`
          : 'no value against the sharp fair line');
      const box = (s) => `<div class="nfd-c"><span>${esc(s.abbr || '—')} ${esc(pt(s.point))}</span>`
        + `<b>${esc(money(s.price))}</b><span class="rl-cov">${s.cover == null ? '' : 'fair ' + s.cover + '%'}</span></div>`;
      return row + `<div class="expanded-detail nfl-detail">
        <div class="nfd-k">Run line read</div>
        <div class="nfd-read">${lean}</div>
        <div class="nfd-grid">
          ${box(val)}${box(other || {})}
          <div class="nfd-c"><span>Edge</span><b>${edgeLabel}</b></div>
          <div class="nfd-c"><span>Fair source</span><b>${esc(rl.fairSource || '—')}</b></div>
        </div>
        <div class="nfd-foot">Context only — the run line is not graded and not posted.</div>
      </div>`;
    }).join('');
  }


  // Team colours, same treatment the batter board already gives MLB clubs: a
  // badge you can pick out without reading it. Each pair is [background, text],
  // and the text colour is chosen per club for contrast rather than defaulting
  // to white — several of these grounds (Rams gold, Steelers yellow, Chargers
  // powder) are unreadable with white on top.
  const NFL_TEAM_COLORS = {
    ARI: ['#97233F', '#ffffff'], ATL: ['#A71930', '#ffffff'], BAL: ['#241773', '#ffffff'],
    BUF: ['#00338D', '#ffffff'], CAR: ['#0085CA', '#111111'], CHI: ['#0B162A', '#C83803'],
    CIN: ['#FB4F14', '#111111'], CLE: ['#311D00', '#FF3C00'], DAL: ['#041E42', '#869397'],
    DEN: ['#FB4F14', '#002244'], DET: ['#0076B6', '#ffffff'], GB:  ['#203731', '#FFB612'],
    HOU: ['#03202F', '#A71930'], IND: ['#002C5F', '#ffffff'], JAX: ['#101820', '#D7A22A'],
    KC:  ['#E31837', '#ffffff'], LV:  ['#000000', '#A5ACAF'], LAC: ['#0080C6', '#FFC20E'],
    LA:  ['#003594', '#FFA300'], MIA: ['#008E97', '#FC4C02'], MIN: ['#4F2683', '#FFC62F'],
    NE:  ['#002244', '#C60C30'], NO:  ['#101820', '#D3BC8D'], NYG: ['#0B2265', '#A71930'],
    NYJ: ['#125740', '#ffffff'], PHI: ['#004C54', '#A5ACAF'], PIT: ['#101820', '#FFB612'],
    SF:  ['#AA0000', '#B3995D'], SEA: ['#002244', '#69BE28'], TB:  ['#D50A0A', '#FF7900'],
    TEN: ['#0C2340', '#4B92DB'], WAS: ['#5A1414', '#FFB612'],
  };
  // Falls back to the plain badge rather than an invented colour, so a
  // relocation or a code we do not know reads as unstyled instead of wrong.
  function nflBadge(abbr) {
    const t = NFL_TEAM_COLORS[abbr];
    return t
      ? `<span class="team-badge tc" style="background:${t[0]};color:${t[1]}">${esc(abbr)}</span>`
      : `<span class="team-badge">${esc(abbr || '')}</span>`;
  }

  // Chrome that belongs to the MLB product. Hiding the sections was not enough:
  // the header carried an MLB track record over an NFL board, the tab title said
  // MLB, and two nav links pointed at sections that are now hidden, so they
  // scrolled nowhere.
  //
  // The CLV chip is the sharpest case. "BATTER UNDERS -28.1u · 55% · 1938 graded"
  // is a performance claim from a different sport; sitting it above a board that
  // grades nothing invites the reader to attach it to what they are looking at.
  // There is no NFL equivalent to swap in, because nothing NFL has been graded,
  // so it goes away rather than being replaced with a hollow version.
  // The record link is a real page now, not an in-page anchor, so it is matched
  // by pathname rather than hash. Both are MLB-only: the NFL board posts nothing
  // and has no graded record to link to.
  // Track Record left this list for the header's own link, shown on every tab (2026-12-04).
  const MLB_ONLY_NAV = ['#slate'];
  // The MLB title is captured from the document rather than duplicated here.
  // Written out by hand it drifted by one character -- a curly apostrophe against
  // the straight one in the markup -- so the tab quietly changed on the first
  // sport switch and never changed back.
  const DOC_TITLE = { mlb: 'Aimplified — MLB Board', picks: 'Aimplified — Picks of the day', nfl: 'Aimplified — NFL Board', nba: 'Aimplified — NBA Board', cbb: 'Aimplified — College Basketball Board', nhl: 'Aimplified — NHL Board', soccer: 'Aimplified — Soccer Board', ufc: 'Aimplified — UFC Board', lol: 'Aimplified — LoL Board', entries: 'Aimplified — Your entries' };

  // -------------------------------------------------------------------------
  // Picks of the day (2026-10-09)
  // -------------------------------------------------------------------------
  // The legs most likely to land, across sports, one per game -- for
  // PrizePicks, which pays the same on every leg, so the chance is the whole
  // question. /api/picks builds the list from the logs, admits only kinds of leg
  // whose stated chance has held up, and logs what it shows so the list earns a
  // record of its own. Each star takes the leg under the id its own board uses.
  const PICK_BOARD = { mlb_ml: 'ML', mlb_pp: 'PrizePicks', nba_ml: 'NBA ML', nba_pp: 'PrizePicks', nba_blk_more: 'PrizePicks', nba_reb_gap: 'PrizePicks', nhl_ml: 'NHL ML', nhl_more: 'PrizePicks', nfl_ml: 'NFL ML', soccer_fav: 'Soccer', soccer_pp: 'PrizePicks', ufc_ml: 'UFC ML', lol_ml: 'LoL ML' };
  const PICK_SPORT = { mlb: 'MLB', nba: 'NBA', nhl: 'NHL', nfl: 'NFL', soccer: 'Soccer', ufc: 'UFC', lol: 'LoL' };
  // Placeholder legs while the list loads (2026-10-12): the section was a
  // blank area for the seconds /api/picks takes on first open.
  // The page opens on today's legs (2026-12-05, the owner's "move what landed the previous day
  // below"), so their heading waits here, in the card the legs will fill.
  const PICKS_HEAD = '<div class="pk-th"><h2 class="pk-h2">Today’s legs</h2></div>';
  const PICKS_SKELETON = `<div class="nba-pp pk-card pk-skel" aria-busy="true" aria-label="Loading picks of the day">` + PICKS_HEAD
    + '<div class="pk-skel-row"><span></span><span></span></div>'.repeat(3) + '</div>';
  async function refreshPicks() {
    if (!LIVE_MODE) return;
    if (!state.picks) renderPicks();
    // The Picks tab's soccer strip reads the props card's feed (ESPN lineups
    // and the D1 projections, no odds credits), at most every two minutes.
    const soc = state.sport === 'picks' && (!state.socProps || Date.now() - (state.socPropsAt || 0) > 120e3)
      ? fetchJson('/api/soccer-props').catch(() => null) : null;
    // Hot players reads the NBA props read (2026-12-12, the Picks refresh): free, no odds credits, at
    // most every five minutes, and the NBA tab's own copy where that's fresher.
    const nbaAt = state.propsAt && state.propsAt.nba;
    const nbaProps = state.sport === 'picks' && (!nbaAt || Date.now() - nbaAt > 300e3) ? fetchJson('/api/nba-props').catch(() => null) : null;
    // Cold players (2026-12-16) for the Hot/Cold switch: free, no credits, the same five minutes.
    const nbaCold = state.sport === 'picks' && (!state.nbaColdAt || Date.now() - state.nbaColdAt > 300e3) ? fetchJson('/api/nba-cold').catch(() => null) : null;
    // Hot runs (2026-12-17): the NBA tab's, from /api/nba-pp (free, no credits), the same five minutes.
    const nbaHot = state.sport === 'picks' && (!state.nbaHotPkAt || Date.now() - state.nbaHotPkAt > 300e3) ? fetchJson('/api/nba-pp').catch(() => null) : null;
    // A refresh that fails keeps the list already on the page (2026-10-22):
    // one refused database read replaced it with "Picks unavailable".
    const prev = state.picks && !state.picks.error && (state.picks.legs || []).length ? state.picks : null;
    try {
      const d = await fetchJson('/api/picks');
      state.picks = d && Array.isArray(d.legs) && !d.error ? d : (prev || { legs: [], error: (d && d.error) || 'unreadable' });
    } catch (e) {
      state.picks = prev || { legs: [], error: 'unreachable' };
    }
    state.picksAt = Date.now();
    renderPicks();
    renderTopCard();
    // The NHL, NBA, NFL and soccer tabs' best leg, moneyline cards and goalies are Picks' (step 7).
    if (state.sport === 'nhl') renderNhl();
    if (state.sport === 'nba') renderNba();
    if (state.sport === 'nfl') renderNfl();
    if (state.sport === 'soccer') renderSoccer();
    if (state.sport === 'ufc') renderUfc();   // its favorites say which Picks has (2026-12-12)
    // Team form for the moneylines and the players' home or away games (2026-12-05), read apart so
    // the list never waits on it; each league's redraws Picks, and its own tab where that's open.
    for (const s of TEAM_FORM_SPORTS) {
      teamFormFetch(s).then((n) => { if (!n) return; renderPicks(); if (state.sport === s && state[s]) ({ nba: renderNba, nhl: renderNhl, nfl: renderNfl, soccer: renderSoccer })[s](); });
    }
    const np = nbaProps && await nbaProps;
    if (np && Array.isArray(np.players)) {
      state.props = { ...(state.props || {}), nba: np };
      state.propsAt = { ...(state.propsAt || {}), nba: Date.now() };
      renderPicks();
    }
    // The NHL and NFL props reads for Picks' own legs' minutes and opponent line (2026-12-28): free, no
    // credits, only for a sport Picks has a prop from, at most every five minutes.
    if (state.sport === 'picks' && state.picks && !state.picks.error) {
      const has = new Set([...(state.picks.legs || []), ...(state.picks.ppPool || [])].filter((x) => x && x.spec && x.spec.player && !pickIsTeam(x)).map((x) => x.sport || x.spec.sport));
      for (const s of ['nhl', 'nfl']) {
        const at = state.propsAt && state.propsAt[s];
        if (!has.has(s) || (at && Date.now() - at <= 300e3)) continue;
        fetchJson(`/api/${s}-props`).then((d) => {
          if (!d || !Array.isArray(d.players)) return;
          state.props = { ...(state.props || {}), [s]: d };
          state.propsAt = { ...(state.propsAt || {}), [s]: Date.now() };
          if (state.sport === 'picks') renderPicks();
        }).catch(() => {});
      }
    }
    const nc = nbaCold && await nbaCold;
    if (nc && Array.isArray(nc.players)) { state.nbaCold = nc; state.nbaColdAt = Date.now(); renderPicks(); }
    const nh = nbaHot && await nbaHot;
    if (nh && nh.hot) { state.nbaHotPk = nh.hot; state.nbaHotPkAt = Date.now(); renderPicks(); }
    const pp = soc && await soc;
    if (pp && Array.isArray(pp.matches)) {
      state.socProps = socKeepExpected(pp, state.socProps);
      state.socPropsAt = Date.now();
      renderPicks();
      renderSlip();
      // A line saved as PrizePicks' shows there too.
      await socSavedLoad();
      renderPicks();
    }
  }
  // A Picks leg as the slip keeps it. Since the slip panel (2026-11-16, the page brief's step 5) it
  // also keeps the leg's chance, its record and its start, for a leg that has left the list since.
  function pickLeg(x) {
    const r = x.record;
    return { id: x.legId, board: PICK_BOARD[x.kind] || 'Pick', title: x.title, sub: pickTeamCode(x) ? `${pickTeamCode(x)} · ${x.sub}` : x.sub,
      odds: typeof x.odds === 'number' ? x.odds : null, tier: null, edge: null, spec: x.spec,
      p: typeof x.p === 'number' ? x.p : null, rec: r && r.n && typeof r.hitRate === 'number' ? { n: r.n, hit: r.hit, hitRate: r.hitRate } : null,
      commence: x.commence || null };
  }
  const pct0 = (v) => (typeof v === 'number' ? `${Math.round(v)}%` : '—');
  // Blocks More since its rule was set (2026-11-04): the whole record counts the
  // run the rule came from.
  const recSinceText = (r) => (r && r.since && r.since.n
    ? ` · since the rule (${shortDay(r.since.from)}): ${r.since.hit} of ${r.since.n} (${pct0(r.since.hitRate)})` : '');
  // A stake as a share of the bankroll, and in dollars once one is set
  // (2026-10-28).
  const moneyTxt = (v) => (v >= 10 ? `$${Math.round(v)}` : `$${v.toFixed(2)}`);
  const stakeTxt = (pct) => (state.bank && state.bank.amount > 0 && typeof pct === 'number'
    ? `${moneyTxt(state.bank.amount * pct / 100)} (${pct}%)` : `${pct}%`);
  function bankHtml() {
    const b = state.bank || {};
    const set = b.amount > 0;
    return `<details class="pk-bank"><summary>${set
      ? `Bankroll <b>${esc(moneyTxt(b.amount))}</b> · daily cap ${esc(String(b.cap))}% (${esc(moneyTxt(b.amount * b.cap / 100))})`
      : 'Set your bankroll to see each stake in dollars'}</summary>`
      + `<div class="pk-bank-f"><label>Bankroll $ <input type="text" inputmode="decimal" data-action="bank-amount" value="${set ? esc(String(b.amount)) : ''}" placeholder="500" aria-label="Bankroll in dollars"></label>`
      + `<label>Daily cap <input type="text" inputmode="decimal" data-action="bank-cap" value="${esc(String(b.cap))}" aria-label="Daily cap, percent of the bankroll"> %</label>`
      + `<label>Your state <input type="text" maxlength="2" autocapitalize="characters" data-action="bank-state" value="${b.state ? esc(b.state.toUpperCase()) : ''}" placeholder="NJ" aria-label="Your state, two letters"></label></div>`
      + `<p>Kept on this device. The cap is the most the day's sportsbook bets take together; past it, each is scaled down to fit. A PrizePicks entry is staked on its own. The state opens BetMGM, Caesars and BetRivers at their bet slips; DraftKings and FanDuel find it themselves.</p></details>`;
  }
  // A Picks leg's face: the player for a prop, the club for a moneyline.
  const pickIsTeam = (x) => ((x.spec || {}).market === 'ml') || /_(ml|fav)$/.test(x.kind || '');
  // A player's team on Picks (2026-11-04): the game line names both clubs and
  // not which is his. A moneyline's title already says.
  const pickTeamCode = (x) => (pickIsTeam(x) ? '' : String((x.spec || {}).team || ''));
  const pickTeamTag = (x) => (pickTeamCode(x) ? `<b class="tc-team">${esc(pickTeamCode(x))}</b> · ` : '');
  // Under a Picks leg: a player's projection against his line, a team's chance
  // against its price (2026-10-28).
  const pickBarHtml = (x, s) => (s && s.pp ? projLineHtml(x.proj, s.pp.line, s.side) : pickIsTeam(x) ? mlChanceLineHtml(x) : '');
  function pickFace(x, size) {
    const s = x.spec || {};
    // A UFC moneyline is a fighter's: the photo, not a mark.
    const team = pickIsTeam(x) && (x.sport || s.sport) !== 'ufc';
    // An NFL quarterback by ESPN's id (2026-12-06, the worker's ptdFaces): his photo, not initials.
    const qb = !team && (x.sport || s.sport) === 'nfl' && s.espnId;
    return avatarHtml({ sport: qb ? 'nfl-espn' : x.sport || s.sport, playerId: qb ? s.espnId : s.playerId, team: s.team, logo: s.logo,
      name: team ? (s.team || String(x.title || '').replace(/ ML$/, '')) : (s.player || x.title), isTeam: team, size });
  }

  // How far a leg's chance has moved since it joined the list (2026-10-22).
  // The prices are now read again before each start, so a line that moved on
  // news says so. Under a point is noise and says nothing.
  function pickMoved(x) {
    if (!x || typeof x.firstP !== 'number' || typeof x.p !== 'number') return null;
    const d = Math.round(x.p - x.firstP);
    if (Math.abs(d) < 1) return null;
    return { d, text: `${d > 0 ? '▲' : '▼'} ${Math.abs(d)} since ${soccerKick(x.firstAt)}`.replace(/ since $/, '') };
  }

  // The night's best leg, large (2026-10-14): the top of the Picks list, drawn
  // first on the Picks tab and above Today's card on the MLB board, so the
  // page opens on it. Gold is the bet (the pick and the add button); the
  // chance is green only when legs like it have cleared PrizePicks' 2-pick
  // break-even (57.7%) over five or more graded legs.
  // A leg's edge at its price, and its stake (2026-10-27): the worker's
  // legStake -- its fair price (the one its Kelly chance breaks even at), EV
  // at the best price on that chance, and a quarter of Kelly's stake as a
  // share of the bankroll. With no edge, the price that would be one: any
  // book, Circa and South Point included.
  function pickEdgeHtml(x) {
    if (typeof x.ev !== 'number' || typeof x.betAt !== 'number') return '';
    const fair = ` · fair ${esc(AM(x.betAt))} · EV ${x.ev > 0 ? '+' : ''}${esc(String(x.ev))}%`;
    if (x.ev > 0 && x.stake > 0) {
      return `<span class="pk-edge up" title="Expected value at this price, on a ${esc(pct0(x.kellyP))} chance; a quarter of the Kelly stake${x.capped ? ', held to the 1% a prop is allowed' : ''}">${fair} · ¼ Kelly ${esc(stakeTxt(x.stake))}${x.capped ? ' (cap)' : ''}</span>`;
    }
    return `<span class="pk-edge" title="At ${esc(AM(x.odds))} this leg is not +EV on a ${esc(pct0(x.kellyP))} chance">${fair} · bet at ${esc(AM(x.betAt))} or better</span>`;
  }
  // The chance as a ring round the top leg's number (2026-10-28): gold at 75%+,
  // green where a sportsbook price beats its line, the model's blue otherwise.
  // It fills from empty where the card carries .bars-in, once a page load.
  const RING_C = 2 * Math.PI * 34;
  function chanceRingSvg(x) {
    if (typeof x.p !== 'number') return '';
    const tone = typeof x.ev === 'number' && x.ev > 0 ? ' edge' : x.p >= 75 ? ' gold' : '';
    const off = Math.round(RING_C * (1 - Math.max(0, Math.min(100, x.p)) / 100) * 10) / 10;
    return `<svg class="hl-ring${tone}" viewBox="0 0 80 80" aria-hidden="true"><circle class="rg-t" cx="40" cy="40" r="34"/>`
      + `<circle class="rg-f" cx="40" cy="40" r="34" style="--rc:${Math.round(RING_C * 10) / 10};stroke-dasharray:${Math.round(RING_C * 10) / 10};stroke-dashoffset:${off}"/></svg>`;
  }
  // What a line set on a Picks leg did to it.
  const pickLineSetTag = (x) => (x.lineSet.off
    ? `<span class="tc-wait">off the entry: ${esc(String(x.spec.pp.line))} is not above the sharp ${esc(String(x.lineSet.main))}</span>`
    : `<span class="tc-gap">you set ${esc(String(x.spec.pp.line))}, read ${esc(String(x.lineSet.read))}</span>`);
  // One side's line of the injury report on the hero card: "Jazz out:" then who.
  const heroInjLine = (t) => { const k = String(t).indexOf(': '); return `<span>${k > 0 ? `<b>${esc(t.slice(0, k + 1))}</b>${esc(t.slice(k + 1))}` : esc(t)}</span>`; };
  function heroLegHtml(x0, opts) {
    const x = pickAtLine(x0);
    const lg = pickLeg(x);
    const on = !!state.slip[offerLeg(lg)];
    const s = x.spec || {};
    const team = pickIsTeam(x);
    const m = team ? null : String(x.title || '').match(/^(.*?) (Under|Over) (.+)$/);
    const name = m ? m[1] : String(x.title || '').replace(/ ML$/, '');
    const pick = m ? `${m[2]} ${m[3]}` : 'Moneyline';
    const r = x.record || {};
    const good = r.n >= 5 && r.hitRate >= 57.7;
    const c = (x.sport || s.sport) === 'mlb' ? TEAM_COLORS[String(s.team || '').toUpperCase()] : null;
    const notes = [];
    if (x.kind === 'mlb_pp') notes.push(x.lineup === 'in' ? 'lineup in' : 'lineup not posted');
    if (typeof x.vsBook === 'number' && x.vsBook !== 0) notes.push(`PP ${x.vsBook > 0 ? '+' : '−'}${Math.abs(x.vsBook)} vs book`);
    const it = injuryTag(x);
    // A moneyline's report takes a line a side (2026-11-10): with each player's place beside
    // his name, run into the game line it was five lines of a phone with no break.
    const injLines = it && Array.isArray(it.parts) && it.parts.length ? it.parts : null;
    if (it && !injLines) notes.push(it.text);
    const gn = goalieNote({ ...x, sport: x.sport || s.sport });
    if (gn) notes.push(gn.text);
    const mv = pickMoved(x);
    if (mv) notes.push(mv.text);
    const tt = trendTag(trendAtLeg(x));
    if (tt) notes.push(tt.text);
    const ra = x.lineSet ? null : readAgeTag(x);
    if (ra) notes.push(ra.text);
    if (x.lineSet) notes.push(pickLineSetTag(x).replace(/<[^>]+>/g, ''));
    // By the leg's own Pacific day (2026-10-21): the list looks a day ahead,
    // so its first leg is often tomorrow's -- Inter at noon read "Today's".
    const legDay = ptDayOf(Date.parse(x.commence));
    // On a sport tab the card names its sport: "Today's best NBA leg".
    const what = opts && opts.sport && PICK_SPORT[opts.sport] ? `best ${PICK_SPORT[opts.sport]} leg` : 'best leg';
    const kicker = legDay === ptDayOf(Date.now()) ? `Today's ${what}`
      : (legDay === ptDayOf(Date.now() + 864e5) ? `Tomorrow's ${what}` : what[0].toUpperCase() + what.slice(1));
    return `<article class="hero-leg"${c ? ` style="--hl-tc:${c[0]}"` : ''}>`
      + `<div class="hl-top"><span class="hl-kicker">${kicker}</span>`
      + `<span class="hl-meta">${esc(x.league || PICK_SPORT[x.sport] || x.sport || '')} · ${esc(soccerKick(x.commence))}</span></div>`
      + `<div class="hl-main">${pickFace(x, (opts && opts.size) || 64)}`
      + `<div class="hl-what"><b class="hl-name">${esc(name)}</b>`
      + `<span class="hl-pick">${esc(pick)}${typeof x.odds === 'number' ? ` <span class="hl-odds">${esc(AM(x.odds))}</span>` : ''}</span>`
      + `</div>`
      + `<div class="hl-p ring${good ? ' good' : ''}"><span class="hl-pct">${pct0(x.p)}</span><span class="hl-pk">chance</span>${chanceRingSvg(x)}</div>`
      // The game on its own line, so a long matchup never squeezes the name.
      + `<span class="hl-game">${pickTeamTag(x)}${esc(x.sub || '')}${notes.length ? ' · ' + esc(notes.join(' · ')) : ''}</span>`
      + (injLines ? `<span class="hl-inj" title="${esc(it.title)}">${injLines.map(heroInjLine).join('')}</span>` : '')
      // A player leg's projection against its line, as the MLB board draws it;
      // a team's chance against its price.
      + `${pickBarHtml(x, s)}${legTrendHtml(x)}${priceSparkHtml(x.hist)}</div>`
      + `<div class="hl-rec">${r.n ? `Legs like this: <b>${r.hit} of ${r.n}</b> landed (${pct0(r.hitRate)})${recSinceText(r)}${r.proven ? '' : ' · <span class="pk-new">new</span>'}` : 'Legs like this: none graded yet'}</div>`
      // No sportsbook line or button on a moneyline (the owner, 2026-11-01):
      // DraftKings and FanDuel won't take moneyline-only picks.
      // DraftKings' price (2026-11-29); where DraftKings does not quote the side, that in its place.
      + (!team && typeof x.odds === 'number' && typeof x.ev === 'number' ? `<div class="hl-edge">${esc(AM(x.odds))}${pickEdgeHtml(x)}</div>`
        : !team && x.noDk ? '<div class="hl-edge">Not offered at DraftKings</div>' : '')
      + (x.kind === 'nba_reb_gap' && s.pp ? ppLineStepHtml(x.legId, s.pp.line, x.lineSet ? x.lineSet.read : s.pp.line, x.lineSet, x.commence) : '')
      + `<div class="hl-actions"><button type="button" class="hl-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(lg.id)}" aria-pressed="${on}">${on ? '★ In your slip' : '☆ Add to slip'}</button>`
      + (team ? '' : betLinkHtml(legLink(x)))
      + (opts && opts.link ? `<a href="#" class="hl-all" data-action="set-sport" data-sport="picks">All picks →</a>` : '')
      + `</div></article>`;
  }
  // The MLB board's copy of it, above Today's card.
  // Each sport tab heads with ITS best leg (2026-10-21): the first leg of that
  // sport in the Picks list, which is ranked best first and admits only kinds
  // whose stated chance has held up. The MLB tab used to show the whole list's
  // best, so a soccer favourite headed the MLB board. Picks and Entries get no
  // card -- the Picks tab draws its own -- and nor does a sport with nothing on
  // the list (NHL until it has a record): the slot is not filled with a leg
  // that did not qualify.
  const TOP_HOST = { mlb: 'slate', nfl: 'nflBoard', nba: 'nbaBoard', nhl: 'nhlBoard', soccer: 'soccerBoard' };
  function topLegFor(picks, sport, now) {
    if (!TOP_HOST[sport] || !picks || picks.error) return null;
    return (picks.legs || []).find((x) => Date.parse(x.commence) > now && (x.sport || (x.spec && x.spec.sport)) === sport) || null;
  }
  // The card sits at the top of the MLB slate, and on the other boards under
  // their heading and note.
  function placeTopCard(sport) {
    const top = document.getElementById('topCard');
    const host = TOP_HOST[sport] && document.getElementById(TOP_HOST[sport]);
    if (!top || !host) return;
    if (sport === 'mlb') { if (host.firstElementChild !== top) host.prepend(top); return; }
    const head = host.querySelector(':scope > .sec-head');
    if (!head) return;
    const note = head.nextElementSibling && head.nextElementSibling.classList.contains('soc-note') ? head.nextElementSibling : head;
    if (note.nextElementSibling !== top) note.after(top);
  }
  // The tabs that draw their own legs as leg cards, the best one large (the page brief's step 7):
  // the old card stays off them.
  const LEG_CARD_TABS = new Set(['nhl', 'nba', 'nfl', 'soccer']);
  function renderTopCard() {
    const box = document.getElementById('topCard');
    if (!box) return;
    placeTopCard(state.sport);
    const leg = LEG_CARD_TABS.has(state.sport) ? null : topLegFor(state.picks, state.sport, Date.now());
    if (!leg) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = heroLegHtml(leg, { link: true, sport: state.sport });
    box.hidden = false;
  }

  // How the list did (2026-10-22): what its legs would have paid, one unit an
  // entry at PrizePicks' standard payouts, each entry type over every graded
  // day, then day by day with the legs. The worker works it out (pickHistory)
  // from the list as it stood when each game started. Not the user's own
  // entries: those are on the Entries tab.
  const HIST_DAY_KEYS = [['p2', 'Top 2 Power'], ['f3', 'Top 3 Flex'], ['f6', 'Top 6 Flex']];
  const HIST_DAYS_SHOWN = 5;
  function pickHistoryHtml(h, allDays) {
    if (!h || !Array.isArray(h.days) || !h.days.length) return '';
    const units = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}u`;
    const tone = (v) => (v > 0 ? ' pk-up' : v < 0 ? ' pk-down' : '');
    const sum = (h.entries || []).filter((e) => e.days).map((e) => `<li><span>${esc(e.label)}</span>`
      + `<span>won ${e.won} of ${e.days}</span><span class="pk-u${tone(e.units)}">${units(e.units)}</span>`
      + `<span class="pk-roi${tone(e.units)}">${e.roi > 0 ? '+' : e.roi < 0 ? '−' : ''}${Math.abs(e.roi)}%</span></li>`).join('');
    const mark = { hit: ['✓', 'pk-hit'], miss: ['✗', 'pk-miss'], void: ['void', 'pk-void'], push: ['tie', 'pk-void'] };
    const dayCards = h.days.map((d) => {
      // Each entry's units under its own name (2026-11-12, the owner's "do both"): Nov 12 read
      // "6 of 6 landed" beside two red −1.00u, the PrizePicks entry's, unnamed, while the
      // moneyline entry's +24u that day was nowhere on the card.
      const unitsOf = (es) => HIST_DAY_KEYS.map(([k, label]) => {
        const e = es && es[k];
        if (!e) return '';
        return `<span class="pk-de${tone(e.net)}">${esc(label)} ${e.refund ? 'refund' : units(e.net)}</span>`;
      }).filter(Boolean).join('');
      const ents = [[d.pool ? 'PrizePicks entry' : 'The list', unitsOf(d.entries)], ['Moneyline entry', unitsOf(d.mlEntries)]]
        .filter(([, u]) => u).map(([who, u]) => `<span class="pk-dg"><span class="pk-dw">${who}</span><span class="pk-du">${u}</span></span>`).join('');
      const count = d.decided ? `${d.hit} of ${d.decided} landed` : '';
      const playing = d.pending ? `${d.pending} still to play` : '';
      const legRow = (x) => {
        const m = mark[x.result] || ['·', 'pk-open'];
        const mv = typeof x.first === 'number' ? Math.round(x.p - x.first) : 0;
        const mvTxt = Math.abs(mv) >= 1 ? ` <span class="pk-lm${tone(mv)}" title="It joined the list at ${esc(pct0(x.first))}">${mv > 0 ? '▲' : '▼'}${Math.abs(mv)}</span>` : '';
        // The leg's face before it (2026-12-06), as on the Last night chips.
        return `<li><span class="pk-lr ${m[1]}">${m[0]}</span><span class="pk-ll">${x.face ? faceHtml(x.face, x.label, 18) : ''}${esc(x.label)}</span><span class="pk-lp">${pct0(x.p)}${mvTxt}</span></li>`;
      };
      const legs = d.legs.map(legRow).join('');
      // The PrizePicks entry's legs at each start (2026-10-28): the day's
      // Power and Flex units are theirs.
      const pool = (d.pool || []).length ? `<li class="pk-offh">The PrizePicks entry, best first</li>${d.pool.map(legRow).join('')}` : '';
      const mlDay = (d.ml || []).length ? `<li class="pk-offh">The moneyline entry, best first</li>${d.ml.map(legRow).join('')}` : '';
      // Legs the list showed and dropped before their start (2026-10-27), with
      // why and how each went. Not in the day's count: the list is judged on
      // what it showed at each start.
      const went = { hit: 'would have landed', miss: 'would have missed', push: 'would have tied', void: 'void' };
      const off = (d.dropped || []).map((x) => `<li class="pk-off"><span class="pk-lr pk-open">off</span>`
        + `<span class="pk-ll">${x.face ? faceHtml(x.face, x.label, 18) : ''}${esc(x.label)}<span class="pk-why">${esc(x.why)}${went[x.result] ? ` · ${went[x.result]}` : ''}</span></span>`
        + `<span class="pk-lp">${pct0(x.p)}</span></li>`).join('');
      // A day whose every leg left before its start (2026-12-10): it says so, its legs off the list under it.
      const none = !d.legs.length && !(d.pool || []).length && !(d.ml || []).length ? 'none on the list at the start' : '';
      const offN = (d.dropped || []).length ? `${d.dropped.length} off before the start` : '';
      return `<details class="pk-day"><summary><span class="pk-dd"><b>${esc(shortDay(d.date))}</b> ${[count, playing, none, offN].filter(Boolean).join(' · ')}</span>`
        + `${ents ? `<span class="pk-des">${ents}</span>` : ''}</summary><ul class="pk-legs${[...d.legs, ...(d.pool || []), ...(d.ml || []), ...(d.dropped || [])].some((x) => x.face) ? ' pk-faces' : ''}">${legs}${pool}${mlDay}${off ? `<li class="pk-offh">Off the list before the start</li>${off}` : ''}</ul></details>`;
    });
    // The newest five days, the rest behind one button (2026-11-10, the owner's yes): by Nov 10
    // the fourteen cards were two phone screens. The totals above still count every day.
    const days = (allDays ? dayCards : dayCards.slice(0, HIST_DAYS_SHOWN)).join('')
      + (dayCards.length > HIST_DAYS_SHOWN ? `<button type="button" class="pk-days-more" data-action="days-all" aria-expanded="${!!allDays}">${allDays ? `Show the last ${HIST_DAYS_SHOWN} days` : `Show all ${dayCards.length} days`}</button>` : '');
    // From the pool's first day the units are the PrizePicks entry's; the list's
    // own, from the days before, stay as a line.
    const fromPool = h.entriesFrom === 'pool';
    const old = fromPool ? (h.listEntries || []).filter((e) => e.days && /^(p2|f3)$/.test(e.key))
      .map((e) => `${esc(e.label)} won ${e.won} of ${e.days}, ${units(e.units)}`).join(' · ') : '';
    const what = fromPool
      ? `What the PrizePicks entry would have paid, since ${esc(shortDay(h.poolSince))}: its legs, the best PrizePicks takes in each game, 1 unit an entry at its standard payouts, ranked by the chance each showed when its game started.`
      : "What the list's legs would have paid: 1 unit an entry at PrizePicks' standard payouts, ranked by the chance each showed when its game started.";
    // Folded on a phone, as Bets with an edge is (2026-11-24): folded, the 6-Flex's line says how it has gone.
    const wide = typeof window === 'undefined' || window.innerWidth > 640;
    const f6 = (h.entries || []).find((e) => e.key === 'f6' && e.days);
    return `<details class="nba-pp pk-card pk-hist pk-fold" data-keep="hist"${wide ? ' open' : ''}>`
      + `<summary class="tc-head"><span class="tc-title">How the list did</span>${h.since ? `<span class="tc-rec">since ${esc(shortDay(h.since))}</span>` : ''}`
      + `<span class="pk-fold-k">${f6 ? `${esc(f6.label)} won ${f6.won} of ${f6.days} days, ${units(f6.units)}` : `${h.days.length} day${h.days.length === 1 ? '' : 's'}`} · each day’s legs</span></summary>`
      + `<div class="tc-sub">${what} Goblins, demons and boosts pay differently. Your own entries are on the Entries tab.</div>`
      + (sum ? `<ul class="pk-entries pk-hist-sum"><li class="pk-eh"><span>Entry</span><span>days</span><span>units</span><span>return</span></li>${sum}</ul>` : '')
      + (old ? `<div class="tc-sub pk-hist-old">Before ${esc(shortDay(h.poolSince))}, from the list's own top legs, moneylines included: ${old}.</div>` : '')
      + ppEntryRecordHtml(h, true)
      + movedLineHtml(h.moved)
      + `<div class="pk-days">${days}</div></details>`;
  }
  // Which way the market moved while the legs sat on the list, and how the
  // ones that firmed and drifted landed. A leg whose chance rose before its
  // start beat the closing line.
  function movedLineHtml(mv) {
    if (!mv || !mv.n) return '';
    const part = (b, what) => (b && b.n ? `${what} landed ${b.hit} of ${b.n}` : '');
    const landed = [part(mv.rose, 'those that rose'), part(mv.fell, 'those that fell')].filter(Boolean).join(', ');
    return `<div class="tc-sub pk-moved">Before their start: ${mv.rose.n} of ${mv.n} legs' chances rose and ${mv.fell.n} fell`
      + ` (average ${mv.avg > 0 ? '+' : mv.avg < 0 ? '−' : ''}${Math.abs(mv.avg)} points)${landed ? `; ${landed}` : ''}.</div>`;
  }

  // Picks' MLB legs come from the logs MLB's feeds write, so with the tab not yet
  // opened they show only from 15 minutes before each game (captureCloses). In
  // season the list says so, rather than quietly going without MLB. March to
  // October: on a day with no games the line is still true.
  function mlbInSeason() { const m = new Date().getMonth(); return m >= 2 && m <= 9; }
  // Out of season (2026-11-10, the owner's yes) the MLB tab was still second in the row and
  // opened on an empty board that said to check back closer to first pitch; its board's controls
  // give way to one line, the record under it stays, and a game on the slate brings the board
  // back, whatever the month. The tab first moved behind the sports that are playing; since
  // 2026-12-05 (the owner: "yes until MLB season starts") it leaves the row, so the sports that
  // are playing have the room. It is back in its own place, second, from March 1 (mlbInSeason).
  // /#mlb still opens the board, and Track Record keeps last season's record.
  function placeMlbTab() {
    const tab = document.querySelector('.stab[data-sport="mlb"]');
    if (tab) tab.hidden = !mlbInSeason();
  }
  function mlbOffSync() {
    const slate = document.getElementById('slate'), note = document.getElementById('mlbOff');
    if (!slate || !note) return;
    const off = !mlbInSeason() && !slateGames().length;
    slate.classList.toggle('mlb-off', off);
    note.hidden = !off;
  }
  function mlbUnreadHtml(d) {
    if (state.liveBoard !== null || state.liveBatters !== null || !mlbInSeason()) return '';
    if ([...(d.legs || []), ...(d.ppPool || [])].some((x) => x.sport === 'mlb')) return '';
    return `<div class="pk-mlb-note">MLB legs are read when the MLB tab opens, or 15 minutes before each game. <button type="button" data-action="set-sport" data-sport="mlb">Open MLB</button></div>`;
  }
  // Picks' legs that share a game with a leg above them, by leg id: the name of that first leg
  // ("Same game as Hurricanes"). Filled by renderPicks before it draws.
  const PICK_SAME = new Map();
  const pickGameKey = (x) => `${x.sport}:${(x.spec && x.spec.gamePk) || `${x.sub}|${x.commence}`}`;
  const pickShortName = (x) => String(x.title || '').replace(/ (Under|Over) .*$/, '').replace(/ ML$/, '');
  // A game's name on the games strip (2026-12-11, rollout step 4): the part of the leg's sub line
  // with the matchup in it ("Pistons @ Celtics"), else the sub line.
  const pickGameLabel = (x) => {
    const parts = String(x.sub || '').split(' · ');
    return (parts.find((s) => / @ | v | vs\.? /.test(s)) || parts[0] || x.sport || '').trim();
  };
  // The jump menu over Picks (2026-12-11, the owner's canvas redesign, rollout step 4): one button a
  // section, in the page's order, each in its section's colour; a section not on the page today
  // hides its button (renderPicks). It stays under the sports bar as the page scrolls.
  // In the board's order since the Picks refresh (2026-12-12): Last night · Best leg · Legs · Hot
  // players · Moneylines · Edge bets · Record. It was Today's legs, Moneylines, Edge bets, Soccer props,
  // Last night, Record (rollout step 4).
  const PICK_JUMPS = [['.rf-ln', 'Last night', 'rec'], ['.rf-bsec', 'Best leg', 'legs'], ['.rf-legs', 'Legs', 'legs'], ['.rf-hot', 'Hot players', 'hot'],
    ['.rf-mls', 'Moneylines', 'ml'], ['.rf-edge', 'Edge bets', 'price'], ['.rf-rec', 'Record', 'rec']];
  const pickJumpHtml = () => '<nav class="pk-jump" aria-label="Jump to a section">'
    + PICK_JUMPS.map(([to, l, c]) => `<button type="button" class="pk-jl" data-action="pk-jump" data-to="${to}"><i class="pk-jd jd-${c}" aria-hidden="true"></i>${l}</button>`).join('') + '</nav>';
  const pickJumpTarget = (grid, to) => (!grid || !to ? null : grid.querySelector(to));
  // The moneyline with the best chance on show, by leg id (step 6's "Today's best moneyline").
  const PICK_TOP = { ml: null };
  // The legs opened in full in the Simple view, by leg id (2026-11-16, the owner's ask), kept
  // through the list's redraws.
  const PICK_OPEN = new Set();
  // "Today's" or "Tomorrow's" by the leg's own Pacific day, as the big card has said since
  // 2026-10-21; further out, nothing.
  const pickDayWord = (iso) => {
    const day = ptDayOf(Date.parse(iso));
    return day === ptDayOf(Date.now()) ? 'Today’s' : day === ptDayOf(Date.now() + 864e5) ? 'Tomorrow’s' : '';
  };
  // Simple or Detailed: the reader's choice once they make one, else Simple on a phone (the brief).
  // Since 2026-12-06 Simple on every screen until they choose (its rows are a table on a wide one).
  const pickLegView = () => state.legView || 'simple';
  // His minutes (2026-11-17, the owner's ask: "how many minutes a player plays to consider the
  // stats"): an NBA player's a game over his last five beside his usual (his last ten and last
  // season's, as the worker blends them), an NHL skater's time on ice over his last five. They are
  // the props card's own numbers (the worker's ppPropPlayers); Picks carries them for its own legs
  // (picks.minutes), the tabs have the card's. Context only: the NBA projection already uses the
  // last five's minutes, and nothing here moves a chance.
  function legMinutes(sport, pid) {
    if ((sport !== 'nba' && sport !== 'nhl') || pid == null) return null;
    const m = state.picks && state.picks.minutes && state.picks.minutes[`${sport}:${pid}`];
    if (Array.isArray(m) && typeof m[0] === 'number') return { min: m[0], mw: typeof m[1] === 'number' ? m[1] : null };
    const d = state.props && state.props[sport];
    const p = d && Array.isArray(d.players) ? d.players.find((q) => String(q.id) === String(pid)) : null;
    return p && !p.goalie && !(p.proj && p.proj.saves != null) && typeof p.min === 'number' ? { min: p.min, mw: typeof p.mw === 'number' ? p.mw : null } : null;
  }
  const toiText = (m) => { const s = Math.round(m * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  // Minutes 4 or more off his usual keep the props card's "playing more" tag (2026-11-07).
  function minutesTagHtml(sport, min, mw) {
    if (typeof min !== 'number') return '';
    if (sport === 'nhl') return `<span class="pk-asof" title="His average time on ice over his last five games">${esc(toiText(min))} on ice last 5</span>`;
    if (sport !== 'nba') return '';
    if (typeof mw === 'number' && Math.abs(min - mw) >= PROP_MIN_MOVE) {
      const more = min > mw;
      return `<span class="tc-wait" title="${more ? 'More' : 'Fewer'} minutes over his last five games (${esc(String(min))}) than usual (${esc(String(mw))}). The projection uses the last five.">playing ${more ? 'more' : 'less'}: ${esc(String(min))} min, usually ${esc(String(mw))}</span>`;
    }
    return `<span class="pk-asof" title="His minutes a game over his last five games${typeof mw === 'number' ? ', and his usual: his last ten and last season’s' : ''}">${esc(String(min))} min last 5${typeof mw === 'number' ? `, usually ${esc(String(mw))}` : ''}</span>`;
  }
  // NBA minutes PROP_MIN_MOVE or more off his usual: the props card's "playing more" or "less".
  function legMinutesMoved(sport, m) {
    return !!m && sport === 'nba' && typeof m.mw === 'number' && Math.abs(m.min - m.mw) >= PROP_MIN_MOVE;
  }
  // For and Against (2026-12-01, the design review's step 4): an open card's own facts in two short
  // lists, each by the way it leans at the entry size picked, on the margins the big % and the rate
  // boxes use. Nothing new is predicted. They are what the tiles and the leaning tags said: how
  // legs like it have landed, the price (the sharp books' and the model's, or a moneyline's edge),
  // his last ten and his season against the line, the projection against it, the chance since it
  // joined the list, a kind held off Picks, NBA minutes well off his usual, PrizePicks' line
  // against the books'. Injuries, goalies, an old line read and a second leg from one game stay
  // tags: risks to check and context, never a side (injRoleText's rule); amber stays a risk's. Each
  // item { key, html, attrs }, most telling first. even: a price within a point of the bar, no
  // side, a plain tag (the tab's unpriced model bit sits there too).
  function legCase(x) {
    const pro = [], con = [], even = [];
    // attrs: a title on the item, as the tile had (a moneyline's stake).
    // short: the item in a few plain words, a takeaway on the Simple rows and the best card (2026-12-06).
    const add = (good, key, html, attrs = '', short = '') => (good ? pro : con).push({ key, html, attrs, short });
    const team = pickIsTeam(x), s = x.spec || {}, pp = s.pp || null;
    const line = pp && typeof pp.line === 'number' ? pp.line : null;
    const over = s.side === 'Over' || s.side === 'More';
    const be = PP_BREAK_EVEN[state.entrySize] || PP_BREAK_EVEN[2];
    const entry = be[0].replace(/(power|flex)$/, (w) => w[0].toUpperCase() + w.slice(1));
    const pts = (v) => `${v} point${v === 1 ? '' : 's'}`;
    // A kind held off Picks (the NBA blocks Mores, the NHL Mores below their bar): its own words.
    const op = x.offPicks;
    // With the tag's title: the blocks' own words, the NHL Mores' bar.
    const opTitle = op ? (op.text ? op.title || '' : 'NHL points and assists Mores go on Picks only where legs like them have landed 57.7% or better, what a 2-pick Power needs') : '';
    if (op) add(false, 'offPicks', op.text ? esc(op.text[0].toUpperCase() + op.text.slice(1))
      : `Off Picks: ${op.band ? `at ${esc(op.band)}%` : 'at 55%+'} these landed ${op.n ? `<b>${op.hit} of ${op.n}</b>` : 'too few'}`, opTitle ? ` title="${esc(opTitle)}"` : '', 'Held off Picks');
    // How legs like it have landed, against what the entry needs a leg.
    const r = x.record || {};
    if (!r.n) add(false, 'record', 'No legs like this graded yet', '', 'No legs like it graded yet');
    else if (!r.proven) add(false, 'record', `Only ${r.n} leg${r.n === 1 ? '' : 's'} like this graded so far, ${r.hit} landed`, '', `Only ${r.n} like it graded, ${r.hit} landed`);
    else {
      const d = Math.round((r.hitRate - be[1]) * 10) / 10;
      const since = recSinceText(r).replace(/^ · since/, 'Since');
      add(d >= 0, 'record', `Legs like this landed <b>${esc(pct0(r.hitRate))}</b> (${r.hit} of ${r.n}), ${d > 0 ? `${d} over` : d < 0 ? `${Math.abs(d)} short of` : 'right at'} a ${esc(entry)}'s ${be[1]}%${since ? `. ${esc(since)}` : ''}`, '', `Legs like it ${r.hit} of ${r.n} (${pct0(r.hitRate)})`);
    }
    // A moneyline's chance against what its price needs, as its bar draws it.
    if (team && typeof x.odds === 'number') {
      const need = (x.odds < 0 ? -x.odds / (-x.odds + 100) : 100 / (x.odds + 100)) * 100;
      const sp = typeof x.p === 'number' ? x.p : x.kellyP;
      const g = typeof sp === 'number' ? Math.round((sp - need) * 10) / 10 : 0;
      const at = `the ${Math.round(need * 10) / 10}% its ${esc(AM(x.odds))} price needs`;
      if (g) add(g > 0, 'price', `<b>${pts(Math.abs(g))}</b> ${g > 0 ? 'over' : 'short of'} ${at}`, mlStakeTitle(x), `${pts(Math.abs(g))} ${g > 0 ? 'over' : 'short of'} what ${AM(x.odds)} needs`);
    }
    // A player's: the sharp books' chance and the model's where either isn't the chance shown, or no
    // sharp price.
    if (!team && line != null) {
      if (typeof x.sharp === 'number') {
        // Each read as the big % is, against what the entry needs a leg: more than a point over is
        // for it, more than a point short against it, and within a point a plain tag, no side (the
        // big %'s plain). The chance shown can be a blend of the two (or, on a rebounds Less above
        // the sharp line, last season's rate), so they can part. One that is the chance shown isn't
        // said again: on the NBA tab's unders (pIsSharp) that is the sharp books', and the model's is
        // the tab's own bit (nbaModelBit), what its range has landed with it and the count on hover.
        // Not each by its side of 50: that would put a sharp 52% under For beside a coral 52%.
        const lean = (v) => { const d = Math.round((v - be[1]) * 10) / 10; return d > 1 ? 1 : d < -1 ? -1 : 0; };
        const hasS = x.sharp !== x.p, hasM = typeof x.modelP === 'number' && x.modelP !== x.p;
        const sh = hasS ? lean(x.sharp) : 0, md = hasM ? lean(x.modelP) : 0;
        const sharpBit = `Sharp books <b>${esc(pct0(x.sharp))}</b>`;
        const modelBit = (word) => (x.pIsSharp && x.modelBit ? String(x.modelBit).replace(/>model (\d+%)/, `>${word} <b>$1</b>`)
          : `${word} <b>${esc(pct0(x.modelP))}</b>`);
        const bar = (v) => `${v > 0 ? 'over' : 'short of'} ${be[1]}%`;
        const plain = `Within a point of the ${be[1]}% a ${entry} needs a leg: neither for nor against`;
        const shortP = (w, v) => `${w} ${pct0(v)}`;
        if (sh && sh === md) add(sh > 0, 'price', `${sharpBit}, ${modelBit('model')}: both ${bar(sh)}`, '', `${shortP('Sharp books', x.sharp)}, ${shortP('model', x.modelP)}`);
        else {
          if (sh) add(sh > 0, 'price', `${sharpBit}: ${bar(sh)}`, '', shortP('Sharp books', x.sharp));
          else if (hasS) even.push({ key: 'price', html: `<span class="pk-asof" title="${esc(plain)}">sharp books ${esc(pct0(x.sharp))}</span>` });
          if (md) add(md > 0, 'price', `${modelBit('Model')}: ${bar(md)}`, '', shortP('Model', x.modelP));
          else if (hasM) even.push({ key: 'price', html: x.pIsSharp && x.modelBit ? String(x.modelBit) : `<span class="pk-asof" title="${esc(plain)}">model ${esc(pct0(x.modelP))}</span>` });
        }
      } else if (x.kind !== 'nfl_ptd' && x.kind !== 'nba_reb_gap' && typeof x.p === 'number') {
        add(false, 'price', `No sharp book prices ${esc(String(line))}, so the ${esc(pct0(x.p))} is the model's alone`, '', 'No sharp price: the model alone');
      }
    }
    // His last ten and his season at the line (step 3's boxes): one line where both lean one way.
    const t = team ? null : trendAtLeg(x);
    if (t && Array.isArray(t.vals) && t.vals.length && typeof t.line === 'number') {
      const logged = s.market === 'pass_tds';
      const ws = trendWindows(t, legOppCode(x), logged);
      const way = (w) => trendRateCls(w.rate, w.n);
      const leans = (w) => !!w && (way(w) === 'up' || way(w) === 'down');
      const side = `${t.side === 'over' ? 'Over' : 'Under'} ${esc(String(t.line))}`;
      const span = (w) => (w.k === 'Season' ? `${w.hit} of ${w.n} this season` : w.k === 'Logged' ? `${w.hit} of ${w.n} logged` : `${w.hit} of his last ${w.n}`);
      const sSide = `${t.side === 'over' ? 'Over' : 'Under'} ${t.line}`;
      const sSpan = (w) => span(w).replace('his last', 'last');
      const whole = ws.filter((w) => !/^v /.test(w.k)).pop();
      const l10 = ws.find((w) => w.k === 'L10');
      const recent = l10 && l10 !== whole ? l10 : null;
      if (recent && leans(recent) && leans(whole) && way(recent) === way(whole)) add(way(recent) === 'up', 'rates', `${side} in <b>${span(recent)}</b>, ${span(whole)}`, '', `${sSide} in ${sSpan(recent)}, ${sSpan(whole)}`);
      else for (const w of [recent, whole]) if (leans(w)) add(way(w) === 'up', 'rates', `${side} in <b>${span(w)}</b>`, '', `${sSide} in ${sSpan(w)}`);
      const vs = ws.find((w) => /^v /.test(w.k));
      if (leans(vs)) add(way(vs) === 'up', 'vs', `${side} in <b>${vs.hit} of ${vs.n}</b> against ${esc(vs.k.slice(2))} ${logged ? 'in the log' : 'this season'}`, '', `${sSide} in ${vs.hit} of ${vs.n} v ${vs.k.slice(2)}`);
    }
    // His projection against the line, as the bar under the card draws it.
    if (!team && line != null && typeof x.proj === 'number') {
      const cush = Math.round((over ? x.proj - line : line - x.proj) * 100) / 100;
      const stat = legStatWord(x).toLowerCase();
      const pj = `Projection <b>${esc(String(x.proj))}</b>${stat ? ` ${esc(stat)}` : ''}`;
      if (cush) add(cush > 0, 'proj', `${pj}, ${Math.abs(cush)} ${(cush > 0) === over ? 'above' : 'below'} the line`, '', `Projects ${x.proj} v the ${line}`);
    }
    const mv = pickMoved(x);
    if (mv) add(mv.d > 0, 'moved', `Its chance is ${mv.d > 0 ? 'up' : 'down'} <b>${pts(Math.abs(mv.d))}</b>${x.firstAt ? ` since ${esc(soccerKick(x.firstAt))}` : ''}`, '', `Chance ${mv.d > 0 ? 'up' : 'down'} ${pts(Math.abs(mv.d))} since it joined`);
    const sport = s.sport || x.sport;
    const mins = team || !x.spec ? null : legMinutes(sport, s.playerId);
    if (legMinutesMoved(sport, mins)) {
      const more = mins.min > mins.mw;
      add(more === over, 'minutes', `Playing ${more ? 'more' : 'less'}: <b>${esc(String(mins.min))}</b> min last 5, usually ${esc(String(mins.mw))}`, '', `Playing ${more ? 'more' : 'less'}: ${mins.min} min, usually ${mins.mw}`);
    }
    if (!team && typeof x.vsBook === 'number' && x.vsBook !== 0) {
      add(over ? x.vsBook < 0 : x.vsBook > 0, 'vsBook', `PrizePicks' line is <b>${esc(String(Math.abs(x.vsBook)))}</b> ${x.vsBook > 0 ? 'above' : 'below'} the books'`, '', `PrizePicks' line ${Math.abs(x.vsBook)} ${x.vsBook > 0 ? 'above' : 'below'} the books'`);
    }
    return { pro, con, even };
  }
  function legCaseHtml(x, c = legCase(x)) {
    const { pro, con } = c;
    const list = (cls, head, items, none) => `<div class="${cls}"><span class="lc-case-h">${head}</span>${items.length
      ? `<ul aria-label="${head}">${items.map((i) => `<li${i.attrs || ''}>${i.html}</li>`).join('')}</ul>` : `<p class="lc-case-none">${none}</p>`}</div>`;
    return `<div class="lc-case">${list('lc-for', 'For', pro, 'Nothing on the card for it')}${list('lc-against', 'Against', con, 'Nothing on the card against it')}</div>`;
  }
  // One leg's card (2026-11-16, the page brief's step 2) in today's legs: the star, the face, the
  // pick and its game with its tags, and the chance large on the right; then a player's bar and
  // last games, For and Against (legCase: since 2026-12-01 in place of the tiles), the price, the
  // books. compact is the Simple view (step 4): the top row alone. best is the large card above
  // the list (step 6): always open, its game across the top, and a full-width button for the slip
  // in place of the star.
  // On a sport tab (2026-11-17, the brief's step 7) ctx names the sport, its same-game tags and its
  // best moneyline; on Picks they are Picks' own.
  // The pick with its line set large (2026-12-05, the owner's pick from BettingPros, where the line
  // is the biggest thing on a prop's card): "Under 22.5 PTS", 22.5 bold and bigger, the number to
  // check against PrizePicks'. A moneyline's "to win" as it was.
  function legPickHtml(pick) {
    const m = /^(Under|Over) (\d+(?:\.\d+)?)( .+)?$/.exec(String(pick || ''));
    return m ? `${m[1]} <b class="lc-ln">${m[2]}</b>${esc(m[3] || '')}` : esc(pick);
  }
  // DraftKings' line on the card's face (2026-12-08, the owner: "the U3.5 -122 perhaps be more
  // visible", and their pick of both sides with the gap): "DK U6.5 −144 · O6.5 +112", the pick's side
  // first and bold, then where DraftKings' line sits against PrizePicks' when the two differ. The open
  // card's DraftKings line keeps the edge at its price.
  const halfPts = (d) => (d === 0.5 ? 'half a point' : d === 1 ? 'a point' : `${d} points`);
  // A leg priced at one book's line alone (2026-12-08, the owner, of "book u3.5 -122": "How can we make
  // that stand out more and be easier to read? enlarge it"): the same chip with that book's name, its
  // Under price only, as the log keeps it. The log takes DraftKings' line first, else FanDuel's.
  const BOOK_CHIP = { DK: 'DraftKings', FD: 'FanDuel', Book: 'The book' };
  function legDkChipHtml(x, dko, pp, label = 'DK') {
    const side = x.spec && x.spec.side;
    // The side's letter in the sans face ("O", not a mono zero), the dot with the side after it, so a
    // narrow card breaks the chip between the sides with no dot left hanging.
    const one = (k, v, i) => `<span class="lc-bk-s${side === k ? ' on' : ''}">${i ? '<span class="lc-bk-dot">· </span>' : ''}<i>${k[0]}</i>${esc(String(dko[0]))} ${esc(AM(v))}</span>`;
    const order = side === 'Over' ? [['Over', dko[1]], ['Under', dko[2]]] : [['Under', dko[2]], ['Over', dko[1]]];
    const sides = order.filter(([, v]) => typeof v === 'number').map(([k, v], i) => one(k, v, i));
    if (!sides.length) return '';
    const gap = pp != null ? Math.round((dko[0] - pp) * 10) / 10 : 0;
    const gapW = gap ? `<span class="lc-bk-gap">DK's line ${halfPts(Math.abs(gap))} ${gap > 0 ? 'above' : 'below'} PrizePicks' ${esc(String(pp))}</span>` : '';
    const who = BOOK_CHIP[label] || label;
    return `<span class="lc-bk" title="${esc(`${who}'s line and its price${sides.length > 1 ? ' on each side' : ', the Under'}`)}"><span class="lc-bk-k">${esc(label)}</span> ${sides.join(' ')}${gapW.replace("DK's line", `${esc(label === 'Book' ? "The book's" : `${label}'s`)} line`)}</span>`;
  }
  // A moneyline's price on the card's face, as a player leg's line is (2026-12-08, the owner: "for
  // the money line let's also show above the line and price ... similar to the display the picks
  // are"): "DK ML -354", named for the book whose price it is, DraftKings first.
  function mlBookChipHtml(x) {
    if (typeof x.odds !== 'number') return '';
    const bks = Array.isArray(x.books) ? x.books : [];
    const at = bks.find((b) => b.book === 'draftkings' && b.price === x.odds) || bks.find((b) => b.price === x.odds);
    const label = at ? bkLabel(at.book) : 'Book';
    const who = BOOK_CHIP[label] || label, club = x.spec && x.spec.team;
    return `<span class="lc-bk lc-bk-ml" title="${esc(`${who === 'The book' ? "The book's" : /s$/.test(who) ? `${who}'` : `${who}'s`} moneyline price${club ? ` on the ${club}` : ''}`)}"><span class="lc-bk-k">${esc(label)}</span> <span class="lc-bk-s on"><i>ML</i> ${esc(AM(x.odds))}</span></span>`;
  }
  function legCardHtml(x, compact, foot, best, ctx) {
    if (best) compact = false;
    const cx = ctx || { same: PICK_SAME, topMl: PICK_TOP.ml, sport: null };
    const lg = pickLeg(x);
    const team = pickIsTeam(x);
    // A player ESPN lists out (2026-11-21, the owner's "blank his numbers"): his card keeps its top
    // row and the injury tag, and drops the chance, For and Against, the bar and the star. A star stays
    // only on a leg already on the slip, so it can be taken off. Picks leaves him off already.
    const out = !team && !best && !!(x.inj && x.inj.out);
    // In Simple, the top row opens this card in full and folds it again (the owner, 2026-11-16:
    // a tap on the player "rather than having to go all the way back up" to Detailed).
    const tap = !!compact && !out;
    const opened = tap && PICK_OPEN.has(lg.id);
    if (opened) compact = false;
    if (out) compact = true;
    // Open, its leaning tags move into For and Against (legCase); closed, they stay tags.
    const caseOn = !compact;
    // Folded (2026-12-06, the owner, of Detailed and the NBA tab: "the page is not smaller. The for and
    // against information let's hide it, maybe show it once we click on that pick. Let's do something
    // similar for the moneyline"): every card in full, Picks' and the tabs', large or not, shows its
    // takeaways and a Why button; tapped (PICK_OPEN), For and Against, his games, team form, the price and
    // every book as before. A row opened in Simple is in full already.
    const fold = !compact && !PICK_OPEN.has(lg.id);
    const on = !!state.slip[offerLeg(lg)];
    const star = out && !on ? '<span class="lc-star lc-star-off" aria-hidden="true"></span>'
      : `<button type="button" class="lc-star${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(lg.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(x.title)} ${on ? 'from' : 'to'} your slip">${on ? '★' : '☆'}</button>`;
    // His last games (step 3, 2026-11-30): the rates and bars at the leg's line, or the squares.
    const trendBlock = compact ? '' : legTrendHtml(x);
    const trendShown = !!trendBlock;
    const tags = [];
    // The notes among them, for the takeaways (2026-12-06): a lineup, an old line read, injuries, goalies, a
    // second leg from one game. warn: one to check (amber), else a plain fact.
    const notes = [];
    if (x.kind === 'mlb_pp') { tags.push(x.lineup === 'in' ? '<span class="tc-gap">lineup in</span>' : '<span class="tc-wait">lineup not posted</span>'); notes.push({ warn: x.lineup !== 'in', text: x.lineup === 'in' ? 'lineup in' : 'lineup not posted' }); }
    if (typeof x.vsBook === 'number' && x.vsBook !== 0 && !(caseOn && !team)) tags.push(`<span class="tc-gap${x.vsBook < 0 ? ' lower' : ''}">PP ${x.vsBook > 0 ? '+' : '−'}${esc(String(Math.abs(x.vsBook)))} vs book</span>`);
    // Underdog's and Pick6's lines left the page on 2026-11-27 (the owner: "take off Underdog and
    // Pick6"; they play PrizePicks and DraftKings). The NBA read still logs both lines.
    // The sharp books' chance and the model's (2026-10-25, 2026-10-27) are in For and Against (a
    // tile 2026-11-16 to 12-01).
    // His run against the line is a tag only where his last games aren't drawn below.
    const tt = trendShown ? null : trendTag(trendAtLeg(x));
    if (tt) tags.push(`<span class="${tt.good ? 'tc-gap' : 'tc-wait'}" title="His last games against this line. A run is context: the chance shown is the price's">${esc(tt.text)}</span>`);
    // His minutes beside his run (2026-11-17): the NBA's and the NHL's, for players only.
    const mins = team || !x.spec ? null : legMinutes(x.spec.sport || x.sport, x.spec.playerId);
    if (mins && !(caseOn && legMinutesMoved(x.spec.sport || x.sport, mins))) tags.push(minutesTagHtml(x.spec.sport || x.sport, mins.min, mins.mw));
    const ra = x.lineSet ? null : readAgeTag(x);
    if (ra) tags.push(`<span class="${ra.stale ? 'tc-wait' : 'pk-asof'}" title="PrizePicks moves lines between reads">${esc(ra.text)}</span>`);
    if (ra && ra.stale) notes.push({ warn: true, text: ra.text });
    if (x.lineSet) tags.push(pickLineSetTag(x));
    const injFrom = tags.length;
    const it = injuryTag(x);
    if (it) for (const t of it.parts || [it.text]) { tags.push(`<span class="${it.warn ? 'tc-wait' : 'pk-asof'}" title="${esc(it.title)}">${esc(t)}</span>`); notes.push({ warn: !!it.warn, text: t }); }
    const injTags = tags.slice(injFrom);
    // A moneyline's injury report folded to one note, the report in its title and under Why.
    if (fold && team && injTags.length > 1) tags.splice(injFrom, injTags.length, `<span class="tc-wait" title="${esc(injTags.map((t) => t.replace(/<[^>]*>/g, '')).join(' · '))}">${injTags.length} injury notes · in Why</span>`);
    const gn = goalieNote(x);
    if (gn) { tags.push(`<span class="${gn.warn ? 'tc-wait' : 'pk-asof'}" title="${esc(gn.title)}">${esc(gn.text)}</span>`); notes.push({ warn: !!gn.warn, text: gn.text }); }
    const mv = pickMoved(x);
    if (mv && !caseOn) tags.push(`<span class="${mv.d > 0 ? 'tc-gap' : 'tc-wait'}" title="Its chance when it joined the list: ${esc(pct0(x.firstP))}">${esc(mv.text)}</span>`);
    // A second leg from a game already on the list (the page brief, 2026-11-16).
    const sg = cx.same && cx.same.get(lg.id);
    // The NBA tab can list one player twice (Jabari Smith Jr's rebounds Less and blocks More): that
    // says so rather than naming him on his own card.
    if (sg) { tags.push(`<span class="tc-wait" title="Legs from one game tend to land or miss together">${sg === pickShortName(x) ? 'Same player as another leg' : `Same game as ${esc(sg)}`}</span>`); notes.push({ warn: true, text: sg === pickShortName(x) ? 'Same player as another leg' : `Same game as ${sg}` }); }
    // An NHL points or assists More Picks holds off (2026-11-14 and 11-19, the owner's calls), with the record it went by.
    const op = caseOn ? null : x.offPicks;
    // The NBA blocks Mores held by hand (2026-11-24) carry their own words.
    if (op && op.text) tags.push(`<span class="tc-wait" title="${esc(op.title || '')}">${esc(op.text)}</span>`);
    else if (op) tags.push(`<span class="tc-wait" title="NHL points and assists Mores go on Picks only where legs like them have landed 57.7% or better, what a 2-pick Power needs">off Picks: ${op.band ? `at ${esc(op.band)}%` : 'at 55%+'} these landed ${op.n ? `${op.hit} of ${op.n}` : 'too few'}</span>`);
    // Open, a sharp or model price within a point of the bar (legCase's even): a plain tag, no side.
    const lcase = caseOn ? legCase(x) : null;
    if (lcase) for (const e of lcase.even) tags.push(e.html);
    // A sport tab's own (step 7): the NBA unders card's "no sharp line yet", "PP 5.5 → 6.5" and the like.
    if (Array.isArray(x.tabTags)) for (const t of x.tabTags) if (t) tags.push(t);
    // The moneyline with the best chance shown (step 6), as the mock tags it; on a sport tab, its own.
    const mlWord = `best ${cx.sport ? `${PICK_SPORT[cx.sport] || cx.sport} ` : ''}moneyline`;
    if (cx.topMl && cx.topMl === lg.id) tags.unshift(`<span class="lc-bestml">${esc(pickDayWord(x.commence) ? `${pickDayWord(x.commence)} ${mlWord}` : mlWord[0].toUpperCase() + mlWord.slice(1))}</span>`);
    // The pick split from the name, as the big card has it: "Jabari Smith Jr" and "Over 0.5 BLK",
    // "Nuggets" and "to win".
    const m = team ? null : String(x.title || '').match(/^(.*?) (Under|Over) (.+)$/);
    const name = m ? m[1] : String(x.title || '').replace(/ ML$/, '');
    const pick = m ? `${m[2]} ${m[3]}` : / ML$/.test(String(x.title || '')) ? 'to win' : '';
    // The tiles (2026-11-16 to 2026-12-01: the sharp books' chance, what a moneyline's price needs,
    // how legs like it have landed and that against the entry's bar, the big card's projection and
    // market) are For and Against now (legCase, the design review's step 4), each fact once. What
    // the chance shown is, the sharp tile's note, went to the big number's title (chanceNote).
    const caseBlock = lcase ? legCaseHtml(x, lcase) : '';
    // A prop's line at DraftKings and its price both ways (2026-12-05, the owner: "i mostly use
    // prizepicks and draftkings second. yes show next to it"): "DraftKings 7.5  O +104  U −137", the
    // pick's side in bold, PrizePicks' number beside DraftKings' where the two differ, the edge at its
    // price after it. From the read that set the leg's line; legs read before Dec 5 have none.
    const dko = !team && Array.isArray(x.dkOu) && typeof x.dkOu[0] === 'number' && (typeof x.dkOu[1] === 'number' || typeof x.dkOu[2] === 'number') ? x.dkOu : null;
    const dkPp = dko && x.spec && x.spec.pp && typeof x.spec.pp.line === 'number' && x.spec.pp.line !== dko[0] ? x.spec.pp.line : null;
    const dkSide = (k, v) => (typeof v !== 'number' ? '' : `<span class="lc-ou${x.spec && x.spec.side === k ? ' on' : ''}"><i>${k[0]}</i> ${esc(AM(v))}</span>`);
    const ou = !dko ? '' : `<span class="lc-ouk" title="DraftKings' own line and its price on each side${dkPp != null ? `. PrizePicks has ${esc(String(dkPp))}` : ''}">DraftKings ${esc(String(dko[0]))}`
      + `${dkPp != null ? ` <span class="lc-oupp">(PP ${esc(String(dkPp))})</span>` : ''}</span>${dkSide('Over', dko[1])}${dkSide('Under', dko[2])}`;
    const bc = !dko && !team && x.bookChip && typeof x.bookChip.line === 'number' && typeof x.bookChip.price === 'number' ? x.bookChip : null;
    const ppLine = x.spec && x.spec.pp && typeof x.spec.pp.line === 'number' ? x.spec.pp.line : null;
    const dkChip = out ? '' : dko ? legDkChipHtml(x, dko, dkPp)
      : bc ? legDkChipHtml(x, [bc.line, null, bc.price], ppLine != null && ppLine !== bc.line ? ppLine : null, bc.src)
      : team ? mlBookChipHtml(x) : '';
    // A moneyline's two clubs, their form side by side (2026-12-05). Its injuries are the tags above.
    // A soccer favourite's by ESPN's ids (spec.clubIds, 2026-12-10): its feed's names aren't ESPN's.
    const ids = x.spec && x.spec.clubIds;
    const [tfAway, tfHome] = team && !compact ? (ids ? [ids.away, ids.home] : String(x.sub || '').split(' @ ')) : [];
    // Folded, the wide screen's block has it cut to Record and Last 5 (the owner, 2026-12-08).
    // A UFC leg's two fighters' last fights in its place (2026-12-10), the picked one first.
    const ul = !compact && x.ufcLast && x.ufcLast.me && x.ufcLast.opp ? x.ufcLast : null;
    // A LoL leg's two teams' last series the same way (2026-12-10).
    const ll = !compact && x.lolLast && x.lolLast.me && x.lolLast.opp ? x.lolLast : null;
    const formBlock = ul ? ufcLastHtml(ul.me, ul.opp, ul.met, fold)
      : ll ? lolLastHtml(ll.me, ll.opp, ll.met, fold)
      : tfAway && tfHome ? teamFormHtml((x.spec && x.spec.sport) || x.sport, tfAway, tfHome, Date.parse(x.commence || ''), null, fold) : '';
    const whyBtn = (open) => `<button type="button" class="lc-why" data-action="leg-open" data-leg="${esc(lg.id)}" aria-expanded="${open}">${open ? 'Less ▴'
      : `Why: for and against, ${team ? 'team form, injuries' : 'his games'}, every book ▾`}</button>`;
    // Folded, a wide screen shows his games all the same (2026-12-08, the owner: "show more of the
    // graphs", their pick "bigger, and open on desktop"); a phone keeps them behind Why (CSS).
    // Then the owner's "let's show more of image one, rather than two" (2026-12-08): the open card's
    // top -- his projection against the line, then his games -- ahead of the takeaways.
    // A moneyline's the same on Picks (the owner, 2026-12-08: "let's do the same for Picks"): its
    // chance against what the price needs, then the two clubs' form, where the form is known; a
    // soccer favourite has none, so it keeps its takeaways.
    const deskBar = fold && (!team || formBlock) ? pickBarHtml(x, x.spec) : '';
    const deskForm = fold && team ? formBlock : '';
    const more = compact ? '' : fold ? (deskBar || trendBlock || deskForm ? `<div class="lc-trend-d">${deskBar}${trendBlock}${deskForm}</div>` : '')
      + legTakeHtml(legTakeaways(x, lcase, [], team), 4, 'lc-take') + whyBtn(false) : [
      // A player leg's projection against its line and his last games, as the boards draw them. A
      // moneyline's gap is its Against item here (tests/legcard.mjs); folded, For and Against are
      // behind Why, so the wide screen's block above draws the bar instead.
      team ? '' : pickBarHtml(x, x.spec),
      trendBlock,
      caseBlock,
      formBlock,
      ou ? `<div class="lc-line lc-dk">${ou}${typeof x.odds === 'number' ? pickEdgeHtml(x) : ''}</div>`
        : !team && typeof x.odds === 'number' ? `<div class="lc-line">${esc(AM(x.odds))}${pickEdgeHtml(x)}</div>`
        : !team && x.noDk ? '<div class="lc-line">Not offered at DraftKings</div>' : '',
      priceSparkHtml(x.hist),
      team ? '' : betLinkHtml(legLink(x)),
      booksHtml(x.books, team),
      // Open on Why: Less folds it again (a row opened in Simple folds from its top).
      compact || opened ? '' : whyBtn(true),
    ].join('');
    // The NBA tab's rebounds and assists unders take a line set on them too (lineStep).
    const stepper = !compact && (x.kind === 'nba_reb_gap' || x.lineStep) && x.spec && x.spec.pp ? ppLineStepHtml(x.legId, x.spec.pp.line, x.lineSet ? x.lineSet.read : x.spec.pp.line, x.lineSet, x.commence) : '';
    const sportName = esc(x.league || PICK_SPORT[x.sport] || x.sport);
    // The big number by what it says at the entry size picked (2026-11-30, the design review's
    // step 1): teal more than a point over that entry's break-even a leg, plain within a point,
    // coral more than a point short. It was blue (the model's colour) on Picks and green at the
    // 6-Flex break-even on the NBA tab. Under it, whose chance it is; the margin is on hover.
    // A leg held off Picks (its card says so: the NBA blocks Mores, the NHL Mores held) stays plain
    // whatever its number, the owner's pick of the preview's option B: its kind has landed under
    // the bar, so the number runs high there, and teal is kept for legs Picks would take.
    const beP = PP_BREAK_EVEN[state.entrySize] || PP_BREAK_EVEN[2];
    const vd = typeof x.p === 'number' ? Math.round((x.p - beP[1]) * 10) / 10 : null;
    const vTone = vd == null ? '' : x.offPicks ? ' v-held' : vd > 1 ? ' v-up' : vd < -1 ? ' v-down' : ' v-even';
    const vText = vd == null ? '' : vd >= 0 ? `${vd} over the ${beP[1]}% a ${beP[0]} needs a leg` : `${Math.abs(vd)} short of the ${beP[1]}% a ${beP[0]} needs a leg`;
    const pSrc = team ? 'win' : x.pIsSharp || x.kind === 'nfl_ptd' ? 'sharp'
      : x.kind === 'nba_reb_gap' ? 'past'
      : typeof x.sharp === 'number' && typeof x.modelP === 'number' && x.modelP !== x.p ? 'blended' : 'model';
    // The space keeps the two words apart wherever the line break isn't drawn (a copy, a reader).
    const pkWord = out ? 'ruled out' : `${pSrc} <br>${x.kind === 'nba_reb_gap' ? 'rate' : 'chance'}`;
    // What the chance shown is, where it isn't plainly the model's or the win chance: the sharp tile's
    // note until 2026-12-01. A sport tab's own title says it already (the NBA unders card's books).
    const chanceNote = pSrc === 'sharp' ? "The sharp books' chance at the line shown, de-vigged"
      : pSrc === 'past' ? "Last season's rate for rebounds Less above the sharp books' line"
      : pSrc === 'blended' ? "A quarter the model's chance and three quarters the sharp books'" : '';
    const pTitle = [x.pTitle || chanceNote, vText, vd != null && x.offPicks ? 'Held off Picks, so left plain' : ''].filter(Boolean).join('. ');
    const pctB = out ? '<b class="lc-pct lc-out" title="ESPN lists him out, so no chance is shown">—</b>'
      : `<b class="lc-pct${vTone}"${pTitle ? ` title="${esc(pTitle)}"` : ''}>${pct0(x.p)}</b>`;
    // Picks' Simple view as rows (legRowHtml, 2026-12-06, in place of the day's tiles); opened, the card in full.
    if (cx.row && compact && tap && !best) return legRowHtml(x, { lg, team, on, star, name, pick, pctB, vTone, vd, beP, pSrc, dko, sportName, tags, notes });
    if (best) {
      // On a sport tab, the mock's "Best NHL leg still open": the best whose game has not started.
      const kicker = cx.sport ? `Best ${PICK_SPORT[cx.sport] || cx.sport} leg still open`
        : `${pickDayWord(x.commence) ? `${pickDayWord(x.commence)} best` : 'Best'} leg`;
      const hid = cx.sport ? `lcBestH-${cx.sport}` : 'lcBestH';
      // Folded as every card is (fold): its takeaways and Why, the slip button under them.
      return `<article class="lc lc-best" aria-labelledby="${hid}">`
        + `<div class="lc-bh"><h3 class="lc-kick" id="${hid}">${esc(kicker)}</h3><span class="lc-meta">${pickTeamTag(x)}<span class="pk-sport">${sportName}</span> · ${esc(x.sub)} · <span class="pk-when">${esc(soccerKick(x.commence))}</span></span></div>`
        // The face at the size the big card has had (the owner, 2026-11-16: "keep photos at today's size"; 52 -> 60px on 2026-12-09, "a bit bigger").
        + `<div class="lc-top">${pickFace(x, 60)}`
        + `<div class="lc-what"><b class="lc-bn">${esc(name)}</b>${pick ? `<span class="lc-bp">${legPickHtml(pick)}</span>` : ''}${dkChip}`
        + (tags.length ? `<span class="lc-tags">${tags.join(' ')}</span>` : '')
        + `</div><div class="lc-p">${pctB}<span class="lc-pk">${pkWord}</span></div></div>`
        + (more ? `<div class="lc-more${fold ? ' lc-folded' : ''}">${more}</div>` : '')
        + stepper
        + `<button type="button" class="lc-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(lg.id)}" aria-pressed="${on}">${on ? 'On your slip · tap to remove' : 'Add to slip'}</button>`
        + '</article>';
    }
    // The sport rides on the game line, not beside the title: on a phone the
    // chip pushed "Inter Miami CF ML" onto two lines.
    const who = `<b>${esc(name)}</b>${pick ? ` <span class="lc-pick">${legPickHtml(pick)}</span>` : ''}`;
    return `<li class="lc${opened ? ' lc-opened' : ''}">`
      + `<div class="lc-top"${tap ? ` data-action="leg-open" data-leg="${esc(lg.id)}"` : ''}>${star}${pickFace(x)}`
      + `<div class="lc-what"><span class="lc-name">${tap
        ? `<button type="button" class="lc-nb" data-action="leg-open" data-leg="${esc(lg.id)}" aria-expanded="${opened}">${who}</button>` : who}</span>`
      // A soccer leg's league says the sport; the others name it.
      + `<span class="lc-game">${pickTeamTag(x)}<span class="pk-sport">${sportName}</span> · ${esc(x.sub)} · <span class="pk-when">${esc(soccerKick(x.commence))}</span></span>${dkChip}`
      // Out, only what ESPN lists: his run, the model's bit and the line tags are numbers too.
      + ((out ? injTags : tags).length ? `<span class="lc-tags">${(out ? injTags : tags).join(' ')}</span>` : '')
      + `</div><div class="lc-p">${pctB}<span class="lc-pk">${pkWord}</span>${tap ? `<span class="lc-chev" aria-hidden="true">${opened ? 'less ▴' : 'more ▾'}</span>` : ''}</div></div>`
      + (more ? `<div class="lc-more${fold ? ' lc-folded' : ''}">${more}</div>` : '')
      + stepper
      + `${foot || ''}</li>`;
  }
  // Takeaways (2026-12-06, the owner, of a PFF props table: "Perhaps we can get some take aways, on the
  // info, players info etc", then "All, with arrows"): For and Against in a few words each (legCase's
  // short), the case's plain items, and the card's notes. ▲ for the pick, ▼ against it, • a fact, ! one to
  // check. Nothing new is worked out: the same facts the open card lists, most telling first, the first
  // for and the first against leading so a mixed leg shows mixed. A moneyline adds Pinnacle's price and
  // its fair one, where the books have them.
  function legTakeaways(x, c, notes, team) {
    const cs = c || legCase(x);
    const plain = (h) => String(h || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
    const pro = cs.pro.map((i) => ({ s: 'up', t: i.short || plain(i.html) }));
    const con = cs.con.map((i) => ({ s: 'down', t: i.short || plain(i.html) }));
    const out = [];
    if (pro[0]) out.push(pro.shift());
    if (con[0]) out.push(con.shift());
    while (out.length < 2 && (pro.length || con.length)) out.push(pro.length ? pro.shift() : con.shift());
    for (const n of notes || []) if (n.warn) out.push({ s: 'check', t: n.text });
    out.push(...pro, ...con);
    if (team) {
      const pin = Array.isArray(x.books) ? x.books.find((b) => b && b.book === 'pinnacle' && typeof b.price === 'number') : null;
      if (pin || typeof x.betAt === 'number') out.push({ s: 'fact', t: [pin ? `Pinnacle ${AM(pin.price)}` : '', typeof x.betAt === 'number' ? `fair ${AM(x.betAt)}` : ''].filter(Boolean).join(', ') });
    }
    for (const e of cs.even) out.push({ s: 'fact', t: plain(e.html) });
    for (const n of notes || []) if (!n.warn) out.push({ s: 'fact', t: n.text });
    return out.filter((o) => o.t);
  }
  const TAKE_MARK = { up: ['▲', 'for it'], down: ['▼', 'against it'], check: ['!', 'to check'], fact: ['•', ''] };
  function legTakeHtml(list, max, cls) {
    const xs = list.slice(0, max);
    if (!xs.length) return '';
    return `<ul class="lt${cls ? ` ${cls}` : ''}" aria-label="Takeaways">${xs.map((o) => `<li class="lt-${o.s}"><i aria-hidden="true">${TAKE_MARK[o.s][0]}</i>`
      + `${TAKE_MARK[o.s][1] ? `<span class="sr">${TAKE_MARK[o.s][1]}: </span>` : ''}${esc(o.t)}</li>`).join('')}</ul>`;
  }
  // The chance as a half ring (the PFF table's gauge), in the big number's colour at the entry size picked.
  function chanceGaugeHtml(p, tone) {
    const f = Math.max(0, Math.min(1, (typeof p === 'number' ? p : 0) / 100));
    const len = Math.round(Math.PI * 18 * f * 10) / 10;
    return `<svg class="gr-g${tone}" viewBox="0 0 46 26" width="46" height="26" aria-hidden="true"><path class="gr-gt" d="M5 23 A18 18 0 0 1 41 23"/>`
      + `<path class="gr-gv" d="M5 23 A18 18 0 0 1 41 23" stroke-dasharray="${len} 200"/></svg>`;
  }
  // A leg as a row (2026-12-06, the owner, of the same PFF table: "lets make the page smaller ... For the
  // players picks, i like the looks for this page"; their pick of "All of it"), Picks' Today's legs in the
  // Simple view, in place of the day's tiles. On a phone: the face with the club's mark, the name, the
  // game and its start; a box with the stat, the line and DraftKings' price; the chance on its gauge;
  // the star; two takeaways under (four in the markup). From 1000px wide a table: the PrizePicks line, the projection, his
  // average and hits at the line over his last ten, and the edge over the entry's break-even (a
  // moneyline's EV at its best price) take columns of their own, the takeaways the last. A tap opens the
  // card in full (PICK_OPEN).
  const ROW_HEAD = ['Player', 'Line', 'Pick', 'Proj', 'Avg', 'Hit', 'Chance', 'Edge', 'Takeaways'];
  const legRowHeadHtml = (team) => `<li class="gr-hd" aria-hidden="true">${ROW_HEAD.map((h, i) => `<span class="gr-h${i}">${team && h === 'Line' ? 'Market' : h}</span>`).join('')}</li>`;
  function legRowHtml(x, c) {
    const id = esc(c.lg.id);
    const sp = (x.spec && x.spec.sport) || x.sport;
    const code = pickTeamCode(x);
    const logo = c.team || !code || sp === 'mlb' ? null : clubLogoPath(sp, code);
    const mlbMark = !c.team && sp === 'mlb' && Object.prototype.hasOwnProperty.call(MLB_TEAM_ID, code.toUpperCase());
    const badge = logo || mlbMark ? `<span class="gr-badge">${avatarHtml({ sport: sp, isTeam: true, team: code, logo, name: code, size: 20 })}</span>` : '';
    const pm = String(c.pick || '').match(/^(Under|Over) (\S+)/);
    const stat = c.team ? 'To win' : legStatWord(x) || String(c.pick || '').replace(/^(Under|Over) \S+ /, '');
    const side = x.spec && x.spec.side;
    const dkPx = c.dko && (side === 'Under' ? c.dko[2] : side === 'Over' ? c.dko[1] : null);
    const big = c.team ? (typeof x.odds === 'number' ? esc(AM(x.odds)) : '—') : pm ? `<i>${pm[1][0]}</i>${esc(pm[2])}` : '';
    const px = c.team ? (typeof x.betAt === 'number' ? `fair ${AM(x.betAt)}` : 'best price')
      : typeof dkPx === 'number' ? `DK ${c.dko[0] !== Number(pm && pm[2]) ? `${c.dko[0]} ` : ''}${AM(dkPx)}`
      : typeof x.odds === 'number' ? AM(x.odds) : x.noDk ? 'not at DK' : '';
    // The table's own columns: his last ten at the line (trendAtLeg), the projection, the edge.
    const t = c.team ? null : trendAtLeg(x);
    const ten = t && Array.isArray(t.vals) ? t.vals.slice(-10) : [];
    const hits = t ? ten.filter((v) => (t.side === 'under' ? v < t.line : v > t.line)).length : 0;
    const avg = ten.length ? Math.round(ten.reduce((a, b) => a + b, 0) / ten.length * 10) / 10 : null;
    const ln = pm ? Number(pm[2]) : null;
    const projUp = typeof x.proj === 'number' && ln != null ? (side === 'Under' ? x.proj < ln : x.proj > ln) : null;
    const hitCls = ten.length ? ` r-${trendRateCls(hits / ten.length * 100, ten.length)}` : '';
    const sideWord = side === 'Under' ? 'Under' : 'Over';
    const cell = (k, v, sub, cls = '') => `<span class="gr-c gr-${k}${cls}">${v}${sub ? `<small>${sub}</small>` : ''}</span>`;
    const edge = c.team ? (typeof x.ev === 'number' ? cell('ed', `${x.ev > 0 ? '+' : ''}${x.ev}%`, 'EV at best', x.ev >= 0 ? ' up' : ' down') : cell('ed', '—'))
      : c.vd != null ? cell('ed', `${c.vd > 0 ? '+' : ''}${c.vd}`, `v ${c.beP[1]}%`, c.vd > 1 ? ' up' : c.vd < -1 ? ' down' : '') : cell('ed', '—');
    const [game, ...subNotes] = String(x.sub || '').split(' · ');
    const takes = legTakeaways(x, null, [...subNotes.map((t) => ({ warn: true, text: t })), ...c.notes], c.team);
    return `<li class="gr${c.on ? ' on' : ''}${c.team ? ' gr-ml' : ''}"><div class="gr-in" data-action="leg-open" data-leg="${id}">`
      + `<div class="gr-pl"><span class="gr-face">${pickFace(x, 42)}${badge}</span><span class="gr-who">`
      + `<button type="button" class="gr-nm lc-nb" data-action="leg-open" data-leg="${id}" aria-expanded="false">${esc(c.name)}</button>`
      + `<span class="gr-game">${code && !c.team ? `<b class="tc-team">${esc(code)}</b> · ` : ''}${esc(game)}</span>`
      + `<span class="gr-when">${c.sportName} · ${esc(soccerKick(x.commence))}</span>`
      + (c.tags.find((g) => g.includes('class="lc-bestml"')) || '')
      + '</span></div>'
      + cell('ln', c.team ? 'to win' : pm ? esc(pm[2]) : '—', c.team ? '' : esc(stat))
      + `<span class="gr-pk"><small>${esc(stat)}</small><b>${big}</b>${px ? `<em>${esc(px)}</em>` : ''}</span>`
      + cell('pj', typeof x.proj === 'number' ? esc(String(x.proj)) : '—', projUp == null ? '' : projUp ? sideWord : side === 'Under' ? 'Over' : 'Under', projUp == null ? '' : projUp ? ' up' : ' down')
      + cell('av', avg == null ? '—' : esc(String(avg)), ten.length ? `last ${ten.length}` : '')
      + cell('ht', ten.length ? `${hits}/${ten.length}` : '—', ten.length ? sideWord : '', hitCls)
      + `<span class="gr-ch">${chanceGaugeHtml(x.p, c.vTone)}${c.pctB}<small>${esc(c.pSrc)}</small></span>`
      + edge
      + `<span class="gr-tk">${legTakeHtml(takes, 4)}</span>`
      + c.star
      + '</div></li>';
  }
  // ---------------------------------------------------------------------------------------------
  // The Picks refresh (2026-12-12, the owner's approved "Picks refresh" board: design/picks-desktop-
  // and picks-phone-, dark and light). Built on rollout step 6 in place of step 7, which drew the page
  // from the site's older pieces and drifted from the board. The page as the board has it, top to
  // bottom: the title and its line, the entry size, the games strip, the jump menu, Last night,
  // Today's best leg, Today's legs, Hot players, Moneylines, Bets with an edge, How the list did.
  // Every number is the worker's; the board's names and numbers are examples. Off Picks because the
  // board doesn't have them (they stay where else they live): Simple/Detailed, the sport chips, the
  // Sort list, Bars/Squares, the soccer props strip, the site's own entries, the bankroll and "What
  // gets on the list". Each section wears its colour (--sec*): a bar left of its title, a 2px rule
  // under it, the dot on its jump button.
  // ---------------------------------------------------------------------------------------------
  // American odds with a real minus, as the board prints them ("DK ML −395").
  const rfAm = (n) => (typeof n === 'number' ? AM(n).replace(/^-/, '−') : '—');
  const rfUnits = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}u`;
  const rfNum = (v) => esc(String(Math.round(v * 10) / 10));
  // A section's head: its colour bar, its title, the helper (right of it wide, under it on a phone).
  const rfHead = (id, title, sec, help) => `<div class="rf-sh rf-c-${sec}"><div class="rf-st"><span class="rf-bar" aria-hidden="true"></span><h2 id="${id}">${title}</h2></div>`
    + (help ? `<span class="rf-help">${help}</span>` : '') + '</div>';
  const rfChip = (kind, text) => `<span class="rf-chip rf-${kind}">${kind === 'w' ? '⚠ ' : ''}${esc(text)}</span>`;
  // A game as codes, the board's "MIN @ SAC": each side's code from the team-form read, its last
  // word where the read doesn't have it (soccer, UFC, LoL).
  function rfMatch(x) {
    const g = pickGameLabel(x);
    const sp = (x.spec && x.spec.sport) || x.sport;
    const sides = g.split(' @ ');
    if (sides.length !== 2 || !['nba', 'nhl', 'nfl'].includes(sp)) return g;
    return sides.map((n) => { const c = teamFormClub(sp, n.trim()); return c ? c.code : n.trim(); }).join(' @ ');
  }
  // The pick split from the name: "Jonathan Kuminga" and Under 1.5, "Hurricanes" to win.
  function rfPick(x) {
    const m = String(x.title || '').match(/^(.*?) (Under|Over) ([\d.]+)(?: (.+))?$/);
    if (!m) return { name: String(x.title || '').replace(/ ML$/, ''), side: null, line: null, rest: '' };
    return { name: m[1], side: m[2], line: Number(m[3]), rest: m[4] || '' };
  }
  // The projection against the line: the cushion on the pick's side, or how far it sits the wrong way.
  function rfCushion(x) {
    const s = x.spec || {};
    const line = s.pp && typeof s.pp.line === 'number' ? s.pp.line : null;
    if (typeof x.proj !== 'number' || line == null) return null;
    const over = s.side === 'Over' || s.side === 'More';
    const c = Math.round((over ? x.proj - line : line - x.proj) * 100) / 100;
    return { line, proj: x.proj, over, c, edge: line > 0 ? Math.round(c / line * 100) : null };
  }
  // The projection on a row (2026-12-14, the owner's pick of option C, design/proj/): "PROJ 25.9 vs
  // line 17.5" with the projection large, then a tag -- the cushion tinted sky blue, or an outlined
  // warning, as the site's other warnings, when it sits the wrong side of the line ("⚠ 1.8 over" on
  // an Under, "⚠ 1.8 short" on an Over). `c` is the cushion on the pick's side, null when unknown.
  function rfProjHtml(proj, line, c, over) {
    const tag = c == null ? '' : c > 0 ? `<span class="rf-pjt on">${rfNum(c)} cushion</span>`
      : c < 0 ? `<span class="rf-pjt off" title="${rfNum(-c)} ${over ? 'short of' : 'over'} the line">⚠ ${rfNum(-c)} ${over ? 'short' : 'over'}</span>`
      : '<span class="rf-pjt">on the line</span>';
    return `<span class="rf-pj"><span class="rf-pjk">Proj</span><b>${rfNum(proj)}</b>${line != null ? `<span class="rf-pjv">vs line ${esc(String(line))}</span>` : ''}${tag}</span>`;
  }
  const rfCushText = (k) => (k.c > 0 ? `${rfNum(k.c)} cushion` : k.c < 0 ? `${rfNum(-k.c)} ${k.over ? 'short of' : 'over'} the line` : 'right on the line');
  // His last ten at the leg's line, oldest first: { v, o, hit }.
  function rfLastTen(x) {
    const t = trendAtLeg(x);
    if (!t || typeof t.line !== 'number') return null;
    const under = t.side !== 'over';
    const gs = trendGamesOf(t).slice(-10).map((e) => ({ ...e, hit: under ? e.v < t.line : e.v > t.line }));
    return gs.length ? { gs, hits: gs.filter((e) => e.hit).length, under } : null;
  }
  // The clubs he played, under a row of his last games (2026-12-12, the owner: "i want every pick to
  // show the money line and the teams played against"): a small mark each, its code where it has none,
  // oldest first as the row is. Columns as the row's: cls picks the row's geometry (CSS .opp-row).
  function oppRowHtml(opps, sport, cls = '') {
    if (!Array.isArray(opps) || !opps.some((x) => x && (typeof x !== 'object' || x.o || x.c))) return '';
    // A soccer club comes as { o, c }: its code the word, its ESPN id the crest (2026-12-12, the soccer tab).
    const cell = (x) => {
      const o = x && typeof x === 'object' ? x.o : x, c = x && typeof x === 'object' ? x.c : null;
      return `<span class="opp-c">${c && sport && clubLogoPath(sport, c) ? clubMarkHtml(sport, c, 16, o || undefined)
        : o && sport && clubLogoPath(sport, o) ? clubMarkHtml(sport, o, 16) : esc(String(o || '').slice(0, 3))}</span>`;
    };
    return `<span class="opp-row${cls ? ` ${cls}` : ''}" style="--opp-n:${opps.length}" aria-hidden="true">${opps.map(cell).join('')}</span>`;
  }
  // A player leg's game moneyline (the same day): the side the sharp books favour, its price and its
  // chance to win. Picks' worker sends it (x.gameMl, from the game-line log); a tab's card that has
  // none reads its own board, the NBA's and NHL's by the game's event id, the NFL's by matchup.
  function legGameMl(x) {
    const s = (x && x.spec) || {}, sp = s.sport || (x && x.sport);
    if (!x || !sp || pickIsTeam(x)) return null;
    const m = x.gameMl;
    if (m && m.pick && typeof m.p === 'number') return { sp, team: m.pick, p: m.p, odds: typeof m.odds === 'number' ? m.odds : null };
    const b = state[sp];
    if (!b || !Array.isArray(b.games)) return null;
    if (sp === 'nba' || sp === 'nhl') {
      const g = b.games.find((y) => String(y.id) === String(s.gamePk));
      if (!g || !g.pickSide) return null;
      const h = g.pickSide === 'home', p = h ? g.homeFair : g.awayFair;
      return typeof p === 'number' ? { sp, team: h ? g.home : g.away, p, odds: (h ? g.homePrice : g.awayPrice) ?? null } : null;
    }
    if (sp === 'soccer') {
      // The board keys a fixture by the odds feed's id, a props leg by ESPN's match (socMatchOf joins them).
      const all = b.games.concat(Array.isArray(b.later) ? b.later : []);   // tomorrow's fixtures are in later, as socFixtures reads them
      const g = all.find((y) => String(y.id) === String(s.gamePk)) || all.find((y) => { const m = socMatchOf(y); return m && String(m.id) === String(s.gamePk); });
      const fav = g && Array.isArray(g.oneXtwo) ? g.oneXtwo.filter((o) => o.selection !== 'Draw' && typeof o.fair === 'number').sort((a, c) => c.fair - a.fair)[0] : null;
      // Named by the club code the row's own line uses (RSO, ATM), where the props read has the fixture.
      const m = fav ? socMatchOf(g) : null;
      const code = m ? (fav.selection === g.home ? m.home : fav.selection === g.away ? m.away : null) : null;
      return fav ? { sp, team: fav.selection, code: code || null, p: fav.fair, odds: typeof fav.price === 'number' ? fav.price : null } : null;
    }
    if (sp === 'nfl') {
      // A Picks leg keys its game "AWAY @ HOME|day"; a search row, the odds feed's id the board shares (2026-12-12:
      // the NFL tab's rows showed no chip). Later weeks' games are in later.
      const all = b.games.concat(Array.isArray(b.later) ? b.later : []);
      const g = all.find((y) => String(y.id) === String(s.gamePk)) || all.find((y) => `${y.away} @ ${y.home}` === String(s.gamePk || '').split('|')[0]);
      if (!g || typeof g.home_fair !== 'number' || typeof g.away_fair !== 'number') return null;
      const h = g.home_fair >= g.away_fair;
      return { sp, team: h ? g.home : g.away, p: h ? g.home_fair : g.away_fair, odds: (h ? g.home_price : g.away_price) ?? null };
    }
    return null;
  }
  // As a chip beside DraftKings' price: "ML Grizzlies −344 · 75%".
  function legMlHtml(x) {
    const m = legGameMl(x);
    if (!m) return '';
    const nick = m.sp === 'nhl' ? nhlNick(m.team) : m.sp === 'nba' ? nbaNick(m.team) : m.sp === 'soccer' ? m.code || shortClub(m.team) : String(m.team);
    const price = typeof m.odds === 'number' ? ` ${rfAm(m.odds)}` : '';
    return `<span class="rf-px rf-gml" title="${esc(`The game's moneyline: ${nick} favored by the sharp books, ${r1(m.p)}% to win${price ? ` at${price}` : ''}`)}">ML ${esc(nick)}${price} · ${Math.round(m.p)}%</span>`;
  }
  const rfSquares = (l) => `<span class="rf-sq" role="img" aria-label="${esc(`${l.under ? 'Under' : 'Over'} in ${l.hits} of his last ${l.gs.length}, oldest first: ${l.gs.map((e) => e.v).join(', ')}`)}">${l.gs.map((e) => `<i class="${e.hit ? 'h' : 'm'}"></i>`).join('')}</span>`;
  // Whose chance the big number is, as the leg cards say it.
  const rfSrc = (x) => (pickIsTeam(x) ? 'win' : x.pIsSharp || x.kind === 'nfl_ptd' ? 'sharp' : x.kind === 'nba_reb_gap' ? 'past'
    : typeof x.sharp === 'number' && typeof x.modelP === 'number' && x.modelP !== x.p ? 'blended' : 'model');
  // Chance where a sharp book prices the line, else Edge: the cushion as a share of the line (the
  // spec's "never both on one row"). A moneyline's is its win chance. Sky blue more than a point over
  // the entry size's break-even a leg, plain otherwise.
  function rfMeasure(x) {
    const be = PP_BREAK_EVEN[state.entrySize] || PP_BREAK_EVEN[2];
    const k = rfCushion(x);
    const priced = pickIsTeam(x) || x.pIsSharp || x.kind === 'nfl_ptd' || typeof x.sharp === 'number' || typeof x.p === 'number' && !k;
    if (!priced && k && k.edge != null) return { big: `${k.edge > 0 ? '+' : ''}${k.edge}%`, lbl: 'Edge', up: k.edge > 0 };
    const vd = typeof x.p === 'number' ? Math.round((x.p - be[1]) * 10) / 10 : null;
    return { big: pct0(x.p), lbl: 'Chance', up: vd != null && vd > 1 && !x.offPicks, vd, be };
  }
  // A leg's chips: an outlined ⚠ for one to check, a gray fill for a plain fact, an outline with no ⚠
  // for "History disagrees" (the spec's three kinds).
  function rfChips(x, ctx, best) {
    const out = [];
    const team = pickIsTeam(x);
    const lg = pickLeg(x);
    if (best) {
      const m = rfMeasure(x);
      if (m.vd != null) out.push(rfChip('n', `${rfNum(Math.abs(m.vd))} ${m.vd < 0 ? 'below' : 'over'} the ${m.be[0].replace(/ (power|flex)$/, '')} bar`));
    }
    if (x.kind === 'mlb_pp' && x.lineup !== 'in') out.push(rfChip('w', 'Lineup not posted'));
    const it = injuryTag(x);
    if (it) for (const t of it.parts || [it.text]) out.push(rfChip(it.warn ? 'w' : 'n', t));
    const k = !team ? rfCushion(x) : null;
    if (k && k.c < 0) out.push(rfChip('w', 'Projection disagrees'));
    const ra = x.lineSet ? null : readAgeTag(x);
    if (ra && ra.stale) out.push(rfChip('w', ra.text));
    if (x.lineSet) out.push(rfChip('n', 'Your line'));
    const gn = goalieNote(x);
    if (gn) out.push(gn.text === 'check the goalie' ? rfChip('w', 'Check the goalie') : rfChip('n', `Goalies: ${gn.text}`));
    const mins = team || !x.spec ? null : legMinutes(x.spec.sport || x.sport, x.spec.playerId);
    if (mins && legMinutesMoved(x.spec.sport || x.sport, mins)) out.push(rfChip('n', `Playing ${mins.min > mins.mw ? 'more' : 'less'}: ${mins.min} min`));
    const sg = ctx && ctx.same && ctx.same.get(lg.id);
    if (sg) out.push(rfChip('w', sg === pickShortName(x) ? 'Same player as another leg' : `Same game as ${sg}`));
    const l = team ? null : rfLastTen(x);
    if (l && l.gs.length === 10 && l.hits <= 4) out.push(rfChip('f', `History disagrees · hit ${l.hits} of 10`));
    return out.length ? `<div class="rf-chips">${out.join('')}</div>` : '';
  }
  const rfStarSvg = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/></svg>';
  // The leg's own card in full under it (For and Against, his games, every book), as Why opens it.
  const rfOpenCard = (x, ctx) => `<ul class="rf-open">${legCardHtml(x, false, '', false, ctx)}</ul>`;
  // What a moneyline's price needs, and the gap: "−395 needs 79.8% · 0.8 short".
  function rfNeeds(x) {
    if (typeof x.odds !== 'number' || typeof x.p !== 'number') return '';
    const need = (x.odds < 0 ? -x.odds / (-x.odds + 100) : 100 / (x.odds + 100)) * 100;
    const gap = Math.round((x.p - need) * 10) / 10;
    return `${rfAm(x.odds)} needs ${need.toFixed(1)}% · ${gap < 0 ? `${rfNum(-gap)} short` : gap > 0 ? `${rfNum(gap)} to spare` : 'right on it'}`;
  }

  // Today's legs: a card a leg (the board's rows). The face, the name over sport · game · start · stat;
  // the pick in mono; Chance or Edge; ▾ opens the leg's full card in place; ☆ adds it to the slip.
  // Under: the projection and its cushion, his last ten as squares over the clubs he played, the
  // game's moneyline; then the chips.
  function rfL10Opps(l, x) {
    const opps = oppRowHtml(l.gs.map((e) => (e.c ? { o: e.o, c: e.c } : e.o)), (x.spec && x.spec.sport) || x.sport, 'sq');
    return opps ? `<span class="rf-sqw">${rfSquares(l)}${opps}</span>` : rfSquares(l);
  }
  // A moneyline leg's last five on its row (2026-12-12, the owner: "show the moneyline and teams played on
  // the Picks tab too"): the picked side's W/L, oldest to latest, each over the club it played: the
  // team-form read for the NBA, NHL, NFL and soccer (soccer's clubs by ESPN id, socClub), the fighter's
  // last fights for UFC, the team's last series for LoL (both on the leg). The best moneyline's card
  // already shows both clubs' last five whole (rfFormCol).
  function rfMlFormHtml(x) {
    const sp = (x.spec && x.spec.sport) || x.sport, t = Date.parse(x.commence || '');
    // "L3" for a fighter with three fights in the history: the count shown is the count there.
    const wrap = (inner, rec, n) => (inner ? `<span class="rf-l10 rf-mfs">L${n}${rec ? ` <b>${esc(rec)}</b>` : ''}${inner}</span>` : '');
    const wl = (rs) => `${rs.filter((r) => r === 'W').length}-${rs.filter((r) => r !== 'W').length}`;
    if (sp === 'ufc') { const fs = x.ufcLast && x.ufcLast.me && x.ufcLast.me.fights; return Array.isArray(fs) && fs.length ? wrap(ufL5Html(fs.slice(0, 5)), wl(fs.slice(0, 5).map((f) => f[3])), Math.min(5, fs.length)) : ''; }
    if (sp === 'lol') { const ss = x.lolLast && x.lolLast.me && x.lolLast.me.series; return Array.isArray(ss) && ss.length ? wrap(lolL5Html(ss), wl(ss.slice(0, 5).map((v) => (v[2] ? 'W' : 'L'))), Math.min(5, ss.length)) : ''; }
    if (!TEAM_FORM_SPORTS.includes(sp) || !Number.isFinite(t)) return '';
    const club = (n) => { if (sp !== 'soccer') return teamFormClub(sp, n); const k = socClub(n); return k ? teamFormClub('soccer', String(k.id)) : null; };
    const c = club((x.spec && x.spec.player) || '');
    if (!c) return '';
    const other = pickGameLabel(x).split(' @ ').map(club).find((o) => o && o.code !== c.code);
    const f = teamFormLine(c, sp, t, other ? other.code : null);
    if (!f.last5.length) return '';
    const xs = f.last5.slice().reverse();
    const col = (g) => `<i class="rf-mf" title="${esc(`${g.r} ${g.s} ${g.h ? 'v' : '@'} ${g.oc}`)}"><i class="tf-r tf-${g.r === 'W' ? 'w' : g.r === 'D' || g.r === 'T' ? 't' : 'l'}">${esc(g.r)}</i>`
      + `${clubLogoPath(sp, g.o) ? clubMarkHtml(sp, g.o, 18, g.oc) : `<i class="rf-mfo">${esc(g.oc)}</i>`}</i>`;
    return wrap(`<i class="rf-mfw" role="img" aria-label="${esc(`Last ${xs.length}, oldest first: ${xs.map((g) => `${g.r} ${g.h ? 'v' : '@'} ${g.oc}`).join(', ')}`)}">${xs.map(col).join('')}</i>`, sp === 'soccer' ? ['W', 'D', 'L'].map((k) => xs.filter((g) => g.r === k).length).join('-') : wl(xs.map((g) => g.r)), xs.length);
  }
  function rfRowHtml(x, ctx) {
    const lg = pickLeg(x), id = esc(lg.id), team = pickIsTeam(x);
    const opened = PICK_OPEN.has(lg.id);
    const on = !!state.slip[offerLeg(lg)];
    const pk = rfPick(x);
    const sp = esc(x.league || PICK_SPORT[x.sport] || x.sport);
    const stat = team ? '' : legStatWord(x) || pk.rest;
    const sub = [sp, esc(rfMatch(x)), esc(soccerKick(x.commence)), stat ? esc(stat) : ''].filter(Boolean).join(' · ');
    const pickTxt = team ? (typeof x.odds === 'number' ? `ML ${rfAm(x.odds)}` : 'to win') : pk.side ? `${pk.side} ${pk.line}` : '';
    const m = rfMeasure(x);
    const k = team ? null : rfCushion(x);
    const l = team ? null : rfLastTen(x);
    const line2 = team ? (rfNeeds(x) ? `<span>${esc(rfNeeds(x))}</span>` : '') + rfMlFormHtml(x)
      : (k ? rfProjHtml(k.proj, k.line, k.c, k.over) : '')
        + (l ? `<span class="rf-l10">L10 <b>${l.hits}/${l.gs.length}</b>${rfL10Opps(l, x)}</span>` : '')
        + legMlHtml(x);
    return `<li class="lc rf-row${opened ? ' lc-opened' : ''}${on ? ' on' : ''}">`
      + `<div class="rf-r1">${pickFace(x, 34)}`
      + `<div class="rf-who"><b>${esc(pk.name)}${team ? ' to win' : ''}</b><span>${sub}</span></div>`
      + (pickTxt ? `<span class="rf-pick">${esc(pickTxt)}</span>` : '')
      + `<span class="rf-m${m.up ? ' up' : ''}"><b>${esc(m.big)}</b><span>${m.lbl}</span></span>`
      + `<button type="button" class="rf-ib rf-chev lc-nb" data-action="leg-open" data-leg="${id}" aria-expanded="${opened}" aria-label="${opened ? 'Hide' : 'Show'} ${esc(x.title)}'s full card">${opened ? '▴' : '▾'}</button>`
      + `<button type="button" class="rf-ib rf-star${on ? ' on' : ''}" data-action="leg-add" data-leg="${id}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(x.title)} ${on ? 'from' : 'to'} your slip">${rfStarSvg}</button>`
      + '</div>'
      + (line2 ? `<div class="rf-r2">${line2}</div>` : '')
      + rfFootHtml(x)
      + rfChips(x, ctx)
      + (opened ? rfOpenCard(x, ctx) : '')
      + '</li>';
  }

  // The projection bar: a track from 0 to a round number above the line, a tick at the line ("Line
  // 1.5"), a dot at the projection ("Proj 1.3"), the span between them sky blue where the projection
  // is on the pick's side.
  // Bare (the NBA board's cards, 2026-12-12): the bar alone, the card's own line above it saying it.
  function rfProjBarHtml(x, bare) {
    const k = rfCushion(x);
    if (!k) return '';
    const big = Math.max(k.line, k.proj) * 2;
    const step = big <= 6 ? 1 : big <= 20 ? 2 : big <= 60 ? 5 : 10;
    const top = Math.max(Math.ceil(big / step) * step, Math.ceil(k.line + step));
    const pos = (v) => Math.max(0, Math.min(100, v / top * 100));
    const lo = Math.min(pos(k.line), pos(k.proj)), w = Math.abs(pos(k.line) - pos(k.proj));
    const word = (legStatWord(x) || '').toLowerCase();
    return `<div class="rf-pb${bare ? ' bare' : ''}">${bare ? '' : `<div class="rf-pbh"><span>Projection against the line</span><span>0 to ${top}${word ? ` ${esc(word)}` : ''}</span></div>`}`
      + `<div class="rf-pbt" role="img" aria-label="${esc(`Projection ${k.proj} against the line ${k.line}`)}"><span class="rf-pbk"></span>`
      + `<span class="rf-pbs${k.c > 0 ? ' on' : ''}" style="left:${lo.toFixed(1)}%;width:${w.toFixed(1)}%"></span>`
      + `<span class="rf-pbl" style="left:${pos(k.line).toFixed(1)}%"></span><span class="rf-pbln" style="left:${pos(k.line).toFixed(1)}%">Line ${esc(String(k.line))}</span>`
      + `<span class="rf-pbd" style="left:${pos(k.proj).toFixed(1)}%"></span><span class="rf-pbpn" style="left:${pos(k.proj).toFixed(1)}%">Proj ${rfNum(k.proj)}</span></div>`
      + (bare ? '' : `<span class="rf-pbf">${rfCushText(k)}${k.c > 0 ? ` ${k.over ? 'over' : 'under'} the line` : ''}${k.c > 0 && k.edge != null ? ` · Edge ${k.edge}%` : ''}</span>`) + '</div>';
  }
  // His last ten as numbers over the club he played, oldest to latest, hits tinted.
  function rfTenHtml(x) {
    const l = rfLastTen(x);
    if (!l) return '';
    return `<div class="rf-ten"><div class="rf-pbh"><span>Last ${l.gs.length} · <b>${l.under ? 'Under' : 'Over'} in ${l.hits}</b></span><span>oldest → latest</span></div>`
      + `<div class="rf-cells">${l.gs.map((e) => `<span class="rf-cell${e.hit ? ' h' : ''}"><b>${esc(String(e.v))}</b>${e.o ? `<span>${esc(e.o)}</span>` : ''}</span>`).join('')}</div></div>`;
  }
  // DraftKings' line both ways, the pick's side first: "DK U1.5 −124 · O1.5 −106".
  function rfDkHtml(x) {
    const d = Array.isArray(x.dkOu) && typeof x.dkOu[0] === 'number' ? x.dkOu : null;
    if (!d) return x.noDk ? '<span class="rf-px">Not offered at DraftKings</span>' : '';
    const side = x.spec && x.spec.side;
    const one = (k, v) => (typeof v === 'number' ? `${k[0]}${esc(String(d[0]))} ${rfAm(v)}` : '');
    const xs = (side === 'Over' ? [one('Over', d[1]), one('Under', d[2])] : [one('Under', d[2]), one('Over', d[1])]).filter(Boolean);
    return xs.length ? `<span class="rf-px">DK ${xs.join(' · ')}</span>` : '';
  }
  // Picks' own legs get the Top legs cards' minutes and opponent line (2026-12-28, the owner: "that only
  // shows on the hot and cold but not on the top"): the best leg and every row of Today's legs, NBA,
  // NHL and NFL props; a moneyline or another sport's leg has none.
  function rfFootHtml(x) {
    const sp = x && (x.sport || (x.spec && x.spec.sport));
    if (sp !== 'nba' && sp !== 'nhl' && sp !== 'nfl') return '';
    const t = nbCardFootText(x, sp);
    return t ? `<p class="nb-cmo rf-cmo">${esc(t)}</p>` : '';
  }
  // Today's best leg: the hero card, amber.
  function rfBestHtml(x, ctx) {
    const lg = pickLeg(x), id = esc(lg.id);
    const on = !!state.slip[offerLeg(lg)];
    const opened = PICK_OPEN.has(lg.id);
    const pk = rfPick(x);
    const word = legStatWord(x);
    const pick = pk.side ? `${pk.side} ${pk.line} ${(word || pk.rest).toLowerCase()}`.trim() : '';
    const day = pickDayWord(x.commence);
    return `<article class="rf-best" aria-labelledby="rfBestN">`
      + `<div class="rf-bt">${pickFace(x, 52)}<div class="rf-bw"><span class="rf-kick">${esc(day ? `${day} best leg` : 'Best leg')}</span>`
      + `<h3 id="rfBestN">${esc(pk.name)}</h3>${pick ? `<p class="rf-bp">${esc(pick)}</p>` : ''}`
      + `<p class="rf-bs">${esc(x.league || PICK_SPORT[x.sport] || x.sport)} · ${esc(pickGameLabel(x))} · ${esc(soccerKick(x.commence))}</p></div>`
      + `<div class="rf-bn"><b>${pct0(x.p)}</b><span>${rfSrc(x)} chance</span></div></div>`
      + rfChips(x, ctx, true)
      + rfFootHtml(x)
      + `<div class="rf-bg">${rfProjBarHtml(x)}${rfTenHtml(x)}</div>`
      + `<div class="rf-bb">${rfDkHtml(x)}${legMlHtml(x)}<span class="rf-sp"></span>`
      + `<button type="button" class="rf-btn lc-nb" data-action="leg-open" data-leg="${id}" aria-expanded="${opened}">${opened ? 'Less ▴' : 'Why ▸'}</button>`
      + `<button type="button" class="rf-btn rf-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${id}" aria-pressed="${on}">${on ? '★ On your slip' : '☆ Add to slip'}</button></div>`
      + (opened ? rfOpenCard(x, ctx) : '')
      + '</article>';
  }

  // Last night: the PrizePicks entry, the moneyline entry and the night's edge bets, a card each:
  // its count, every leg ✓ / ✗ / void, its units. Minimized (state.podMin), the counts alone.
  function rfLastNightHtml(h, edge, min) {
    const night = ptDayOf(Date.now() - 864e5);
    const d = h && Array.isArray(h.days) ? h.days.find((x) => x.date === night) : null;
    const mark = (r) => `<span class="rf-mk rf-mk-${r === 'hit' ? 'h' : r === 'miss' ? 'm' : r === 'void' || r === 'push' ? 'v' : 'o'}">${{ hit: '✓', miss: '✗', void: 'void', push: 'tie' }[r] || '·'}</span>`;
    const uc = (k, v) => `<span class="rf-uc">${esc(k)} <b>${v}</b></span>`;
    const leg = (x, team) => `<div class="rf-ll">${mark(x.result)}<span>${team && x.face ? faceHtml(x.face, shortLeg(x.label), 18) : ''}${esc(shortLeg(x.label))}</span></div>`;
    const card = (who, big, rows, chips, note, two) => `<div class="rf-lc"><span class="rf-k">${who}</span><p class="rf-lb">${big}</p>`
      + `<div class="rf-lls${two ? ' two' : ''}">${rows}</div>${chips ? `<div class="rf-ucs">${chips}</div>` : ''}${note ? `<span class="rf-ln-note">${note}</span>` : ''}</div>`;
    const cards = [];
    if (d) {
      const ents = [[d.pool && d.pool.length ? 'PrizePicks entry' : 'The list', d.pool && d.pool.length ? d.pool : d.legs || [], d.entries, false],
        ['Moneyline entry', Array.isArray(d.ml) && d.ml.length >= 2 ? d.ml : [], d.mlEntries, true]];
      for (const [who, all, es, team] of ents) {
        const legs = all.slice(0, RECAP_ENTRY_MAX);
        if (!legs.length) continue;
        const dec = legs.filter((x) => x.result === 'hit' || x.result === 'miss');
        const go = legs.filter((x) => x.result == null).length;
        const chips = [['p2', 'Power'], ['f3', 'Flex'], ['f6', 'Flex']].map(([key, kind]) => {
          const e = es && es[key];
          if (!e) return '';
          const n = Number(key.slice(1));
          return uc(`${n} ${kind}${e.legs && e.legs !== n ? ` as ${e.legs}` : ''}`, e.refund ? 'refund' : rfUnits(e.net));
        }).join('');
        cards.push(card(who, `${dec.filter((x) => x.result === 'hit').length} of ${dec.length} landed${go ? ` · ${go} to grade` : ''}`, legs.map((x) => leg(x, team)).join(''), chips, '', team));
      }
    }
    const eb = edge && edge.byDay && edge.byDay[night];
    // The legs pulled before their start, and how they would have gone, on the edge card as the board
    // has it, else under the cards.
    const kept = new Set(d ? [...(d.pool || []), ...(d.legs || []), ...(d.ml || [])].map((x) => x.label) : []);
    const off = d ? (d.dropped || []).filter((x) => !kept.has(x.label)) : [];
    let offNote = '';
    if (off.length) {
      const by = { hit: 0, miss: 0, push: 0 };
      for (const x of off) if (by[x.result] != null) by[x.result]++;
      const n = off.length, words = ['', 'one', 'both', 'all three', 'all four', 'all five', 'all six'];
      const sum = by.hit === n ? `${n === 1 ? 'It' : words[n] ? words[n][0].toUpperCase() + words[n].slice(1) : `All ${n}`} would have landed.`
        : by.miss === n ? `${n === 1 ? 'It' : words[n] ? words[n][0].toUpperCase() + words[n].slice(1) : `All ${n}`} would have missed.`
          : [by.hit ? `${by.hit} would have landed` : '', by.miss ? `${by.miss} missed` : '', by.push ? `${by.push} tied` : ''].filter(Boolean).join(', ') + '.';
      offNote = `Pulled before the start: ${esc(off.map((x) => shortLeg(x.label)).join(', '))}. ${esc(sum)}`;
    }
    if (eb && eb.n) {
      const rows = (Array.isArray(eb.bets) ? eb.bets : []).map((b) => `<div class="rf-ll">${mark(b.result)}<span>${esc(shortLeg(b.label))} ${rfAm(b.price)}</span></div>`).join('');
      cards.push(card(`Edge bets${edge.book === 'draftkings' ? ' at DraftKings' : ''}`, `${eb.hit} of ${eb.n} won`, rows,
        uc('Flat', rfUnits(eb.units)) + (eb.clvN ? uc('Beat the close', `${eb.beat} of ${eb.clvN}`) : ''), offNote));
      offNote = '';
    }
    const today = h && Array.isArray(h.days) ? h.days.find((x) => x.date === ptDayOf(Date.now())) : null;
    const soFar = today && today.decided ? `<p class="rf-ln-today">Today so far: <b>${today.hit} of ${today.decided}</b> landed${today.pending ? `, ${today.pending} still to play` : ''}.</p>` : '';
    const has = cards.length > 0;
    return `<section class="rf-sec rf-ln pk-pod${has && min ? ' min' : ''}" aria-labelledby="rfLnH">`
      + `<div class="rf-sh rf-c-rec"><div class="rf-st"><span class="rf-bar" aria-hidden="true"></span><h2 id="rfLnH">Last night${has || offNote ? ` · ${esc(shortDay(night))}` : ''}</h2></div>`
      + `<span class="rf-help">Logged as shown${has ? ` · <button type="button" class="rf-link pod-tg" data-action="pod-min" aria-expanded="${!min}">${min ? 'Enlarge' : 'Minimize'}</button>` : ''}</span></div>`
      + (has ? `<div class="rf-lgrid">${cards.join('')}</div>` : `<p class="rf-note">${offNote ? 'No leg was on the list at its start.' : 'Last night’s legs show here once they are graded, after midnight PT.'}</p>`)
      + (offNote ? `<p class="rf-note">${offNote}</p>` : '')
      + soFar
      + '</section>';
  }

  // Hot players on Picks (2026-12-17, the owner: match the NBA tab). The NBA tab's runs, five+ games in
  // a row above his own average (/api/nba-pp's `hot`), soft teams first, each with the chance at
  // PrizePicks' number as the tab shows it. Until Dec 17 Picks listed whoever cleared tonight's line in
  // 6+ of his last ten, which read as an Over; over two seasons those landed about 48% on the Over. A
  // look, not a pick: no star, and it moves no chance.
  function rfHotRuns(h, now = Date.now()) {
    if (!h || !h.ready || !Array.isArray(h.players)) return [];
    const soft = (m) => m.third === 'soft', tested = (m) => m.tested !== false;
    const topOf = (p) => {
      const pool = p.markets.some(soft) ? p.markets.filter(soft) : p.markets, lead = pool.filter(tested);
      return lead.find((m) => m.line != null) || lead[0] || pool.find((m) => m.line != null) || pool[0];
    };
    const rank = (p) => (p.markets.some((m) => soft(m) && tested(m)) ? 0 : p.markets.some(soft) ? 1 : 2);
    return h.players.filter((p) => Date.parse(p.commence) > now && !injOut(p) && Array.isArray(p.markets) && p.markets.length)
      .map((p, i) => ({ p, m: topOf(p), i })).sort((a, b) => rank(a.p) - rank(b.p) || a.i - b.i);
  }
  // The chance at PrizePicks' number, as the NBA tab's card works it out (nbHotCardHtml).
  function nbaHotRead(m) {
    const untested = !m.read && (m.lastSeason == null || m.tested === false);
    const thin = !m.read && !untested && NBA_HOT_EARLY_THIN.has(m.market);
    return { untested, r: untested || thin ? null : m.read || NBA_HOT_EARLY_LAND };
  }
  function rfHotRunCardHtml(x, be) {
    const { p, m } = x;
    const { untested, r } = nbaHotRead(m), mk = NBA_HOT_MK[m.market] || m.market, home = !!p.isHome;
    const leans = r && !r.even && r.rate >= be;
    // As the cold cards (2026-12-17, the owner: "keep the amount it's hit out of 10 rather than the
    // percentage ... along with the over underneath"): his last ten against tonight's number, else
    // the last one PrizePicks posted, dated; the chance goes to the foot. No number ever: the run.
    const ln = m.line != null ? { l: m.line, d: null, cleared: m.cleared } : m.lastLine || null;
    const seen = (m.last10 || []).filter((v) => v != null).length, also = hcOld(ln) || hcAlso(m);
    const cells = (m.last10 || []).map((v, i) => `<b class="${(ln ? v != null && v > ln.l : Array.isArray(m.up) && m.up[i] === 1) ? 'h' : ''}">${esc(String(v))}</b>`).join('');
    const mins = p.minBefore != null && p.min5 != null ? `Minutes ${rfNum(p.minBefore)} → ${rfNum(p.min5)} · ` : '';
    const pct = (v) => `${Number(v).toFixed(1)}%`;
    return `<div class="rf-hc"><div class="rf-hh"><div><b>${esc(p.name)}</b><span>${esc(`${p.team || ''} · ${home ? 'v' : '@'} ${nbaNick(p.oppName)} · ${mk}`)}</span><span class="rf-hw">${esc(rfHotWhen(p.commence)).replace(/ (AM|PM)$/, '&nbsp;$1')}</span></div>`
      + `<div class="rf-hn"><b${ln && ln.d ? ' class="old"' : ''}>${ln ? `${ln.cleared} of ${seen}` : `${m.run} in a row`}</b><span>${ln ? esc(`Over ${ln.l}`) : 'above his average'}</span>${also ? `<span class="rf-hdk">${hcAlsoHtml(also)}</span>` : ''}</div></div>`
      + `<span class="rf-why">${esc(hcWhy('above', m, ln))}</span>`
      + `<div class="rf-hcells" role="img" aria-label="${esc(`His last 10, oldest first: ${(m.last10 || []).join(', ')}`)}">${cells}</div>${oppRowHtml(m.o10, 'nba')}`
      + `<span class="rf-hf">${esc(mins + coldAllows(p, m, nbaNick))}</span>`
      + (r ? (leans ? `<span class="hr-tag">${esc(`${r.side || 'Under'} lean · ${pct(r.rate)} over two seasons`)}</span>`
        : `<span class="rf-hf cd-none">${esc(r.side ? `About even: ${r.side} ${pct(r.rate)}, short of the ${be}% a flex needs` : `No side: the Under landed ${pct(r.rate)} over two seasons`)}</span>`)
        : `<span class="rf-hf cd-none">${esc(untested ? 'Not replayed on this stat: no side' : 'Too few runs to put a % on')}</span>`)
      + '</div>';
  }
  // Why a card's count can be low (2026-12-18, the owner: "why are we not showing the hottest
  // players?"): the run is against his own average going into each game, the count against
  // PrizePicks' number. "8 straight above his average (22 now) · PP's 27.5 sits 5.5 higher".
  // Under the number (2026-12-18, the owner: "the stats being projected on PrizePicks and DraftKings"):
  // DraftKings' main line, and when PrizePicks' was read -- "DK 23.5 · read 1:15 PM".
  function hcAlso(m) {
    const at = m.line != null && m.lineAt ? new Date(m.lineAt) : null;
    const t = at && !Number.isNaN(at.getTime()) ? `read ${at.toLocaleString([], { hour: 'numeric', minute: '2-digit' })}` : '';
    return [m.dk != null ? `DK ${m.dk}` : '', t].filter(Boolean).join(' · ');
  }
  // Each piece kept whole, the line breaking between them on a narrow tile (2026-12-20: an NFL
  // "DK 233.5 · read 12:00 AM" ran past its tile at 375 and 320).
  const hcAlsoHtml = (s) => s.split(' · ').map((x) => `<span>${esc(x)}</span>`).join(' · ');
  // A number from an earlier day (2026-12-20, the owner: Kenrich Williams showed Dec 13's 5.5 while
  // PrizePicks had 7.5): said plainly, the count greyed, until today's read.
  const hcOld = (ln) => (ln && ln.d ? `Posted ${coldDay(ln.d)} · not read today yet` : '');
  function hcWhy(dir, m, ln) {
    const ls = m.lastSeason != null, avg = Number(ls ? m.lastSeason : m.seasonAvg);
    const head = ls ? `${m.run} straight ${dir} his last-season average (${rfNum(avg)})` : `${m.run} straight ${dir} his average (${rfNum(avg)} now)`;
    if (!ln || !Number.isFinite(avg)) return head;
    const d = Math.round((ln.l - avg) * 10) / 10;
    return `${head} · PP's ${ln.d ? `last ${ln.l} (${coldDay(ln.d)})` : ln.l} sits ${Math.abs(d) < 0.05 ? 'right at it' : `${rfNum(Math.abs(d))} ${d > 0 ? 'higher' : 'lower'}`}`;
  }
  // The order (the same day): "Leans first" is the lists as the worker sorts them (soft teams, then the
  // longest run; Cold's minutes-down Over first); "Most over" / "Fewest over" by the card's count, a
  // card with no number last. The reader's choice, kept.
  function hcByCount(list, cardOf, dir) {
    const f = (x) => { const c = cardOf(x); return c ? c.cleared / Math.max(1, c.seen) : null; };
    return list.map((x, i) => ({ x, i, v: f(x) })).sort((a, b) => (a.v == null) - (b.v == null) || (a.v == null ? 0 : dir * (b.v - a.v)) || a.i - b.i).map((o) => o.x);
  }
  // One choice for every tab (2026-12-18, the owner: "add the lean first/Most over to NBA, NHL, NFL"):
  // the NHL and NFL have no tested lean, so theirs reads "Soft teams first", the order they have.
  function hcSortSw(side, first = 'Leans first') {
    const by = state.rfHotSort === 'count' ? 'count' : 'lean';
    const b = (k, label) => `<button type="button" class="pk-sz${by === k ? ' on' : ''}" data-action="hot-sort" data-by="${k}" aria-pressed="${by === k}">${label}</button>`;
    return `<div class="rf-seg cd-sw cd-sort" role="group" aria-label="Order">${b('lean', first)}${b('count', side === 'cold' ? 'Fewest over' : 'Most over')}</div>`;
  }
  // The runs Picks reads: its own fetch, else the NBA tab's copy.
  const rfHotData = () => state.nbaHotPk || (state.nbaPp && state.nbaPp.hot) || null;
  // The day he plays (2026-12-14, the owner: "for the hot players let's add the day they are playing"):
  // "Today 4:00 PM", "Tomorrow 4:30 PM", else the weekday, "Wed 4:30 PM". Days are PT's, as the slate's.
  function rfHotWhen(iso, now = Date.now()) {
    const ms = Date.parse(iso);
    if (!ms) return '';
    const day = ptDayOf(ms), time = new Date(ms).toLocaleString([], { hour: 'numeric', minute: '2-digit' });
    const name = day === ptDayOf(now) ? 'Today' : day === ptDayOf(now + 864e5) ? 'Tomorrow'
      : new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short' }).format(new Date(ms));
    return `${name} ${time}`;
  }
  function rfHotHtml() {
    const byCount = state.rfHotSort === 'count', h = rfHotData();
    const hotCard = (x) => { const m = x.m, ln = m.line != null ? { cleared: m.cleared } : m.lastLine; return ln ? { cleared: ln.cleared, seen: (m.last10 || []).filter((v) => v != null).length } : null; };
    const coldCard = (p) => { const m = p.markets[0], ln = coldLine(p, m); return ln ? { cleared: ln.cleared, seen: 10 } : null; };
    const hot = byCount ? hcByCount(rfHotRuns(h), hotCard, 1) : rfHotRuns(h), cold = byCount ? hcByCount(coldPlayers(), coldCard, -1) : coldPlayers(), be = (h && h.flexBreakEven) || PP_BREAK_EVEN[6][1];
    if (!hot.length && !cold.length) return '';
    const side = cold.length && (state.rfHotSide === 'cold' || !hot.length) ? 'cold' : 'hot';
    const sw = `<div class="cd-sws">${cold.length ? hotColdSw('picks', side, hot.length, cold.length) : ''}${hcSortSw(side)}</div>`;
    // The first three, the rest behind a button at every width.
    const RF_HOT_TOP = 3;
    const more = (k, list, open, what) => (list.length > RF_HOT_TOP
      ? `<button type="button" class="rf-btn rf-hmore" data-action="rf-hot-all" data-side="${k}" aria-expanded="${open}">${open ? `Show the top ${RF_HOT_TOP} ▴` : `Show every ${what} (${list.length}) ▾`}</button>` : '');
    if (side === 'cold') {
      const open = !!state.rfColdAll;
      return `<section class="rf-sec rf-hot" aria-labelledby="rfHotH">${rfHead('rfHotH', 'Hot and cold', 'cold', 'Cold: five+ games in a row below his own average')}${sw}`
        + `<div class="rf-hgrid">${(open ? cold : cold.slice(0, RF_HOT_TOP)).map(rfColdCardHtml).join('')}</div>${more('cold', cold, open, 'cold player')}</section>`;
    }
    const open = !!state.rfHotAll;
    const cards = (open ? hot : hot.slice(0, RF_HOT_TOP)).map((x) => rfHotRunCardHtml(x, be)).join('');
    const note = '<p class="rf-note">A lead, not a pick. By the time a run shows, PrizePicks\' number has usually caught up: the Under is the side that leaned, most of all against soft teams.</p>';
    return `<section class="rf-sec rf-hot" aria-labelledby="rfHotH">${rfHead('rfHotH', cold.length ? 'Hot and cold' : 'Hot players', 'hot', 'Hot: five+ games in a row above his own average')}${sw}${note}<div class="rf-hgrid">${cards}</div>${more('hot', hot, open, 'hot player')}</section>`;
  }
  // ---- Cold players (2026-12-16, the owner: "go with the hot/cold switch, build it") ----
  // The worker's list (nbaColdBoard): 5+ games in a row below his own average, and those cold against
  // tonight's number. One lead, tagged where it applies: minutes down 4+ (the Over), which held the same
  // way on 2024-25. The tough-defense Under failed there (2026-12-17) and is no longer shown. A look, not
  // a pick: nothing here goes on Picks' list or moves a chance.
  const COLD_TAG = { over: 'Over lean · minutes down' };
  function coldPlayers(now = Date.now()) {
    const c = state.nbaCold;
    if (!c || !c.ready || !Array.isArray(c.players)) return [];
    return c.players.filter((p) => Date.parse(p.commence) > now && !(p.inj && p.inj.out) && p.markets && p.markets.length);
  }
  function hotColdSw(where, side, hotN, coldN) {
    const b = (k, label, n) => `<button type="button" class="pk-sz${side === k ? ' on' : ''}" data-action="hot-side" data-where="${where}" data-side="${k}" aria-pressed="${side === k}">${label} · ${n}</button>`;
    return `<div class="rf-seg cd-sw" role="group" aria-label="Hot or cold players">${b('hot', 'Hot', hotN)}${b('cold', 'Cold', coldN)}</div>`;
  }
  // Tonight's number, else the last one PrizePicks posted (the worker's `lastLine`), dated.
  function coldLine(p, m) {
    if (typeof m.line === 'number') return { l: m.line, d: null, cleared: m.cleared };
    return m.lastLine && typeof m.lastLine.l === 'number' ? { l: m.lastLine.l, d: m.lastLine.d || null, cleared: m.cleared } : null;
  }
  const coldDay = (d) => (d ? new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '');
  function coldAllows(p, m, nick) {
    const most = m.pos <= m.of / 2, place = most ? m.pos : m.of - m.pos + 1;
    return `${nick(p.oppName)} allow the ${place > 1 ? `${nbaHotOrd(place)} ` : ''}${most ? 'most' : 'fewest'} ${NBA_HOT_ALLOW[m.market] || String(NBA_HOT_MK[m.market] || m.market).toLowerCase()}`
      + allowLately('nba', m.market, null, p.oppName);
  }
  function coldRate(m, rates) {
    const r = (rates || {})[m.lead || 'none'];
    return r ? { side: m.lead === 'over' ? 'Over' : 'Under', rate: Math.round(r[0]), sharp: r[1], n: r[2] } : null;
  }
  function rfColdCardHtml(p) {
    const m = p.markets[0], ln = coldLine(p, m), rates = (state.nbaCold || {}).rates, r = coldRate(m, rates);
    const home = !!p.isHome, mk = NBA_HOT_MK[m.market] || m.market, run = (state.nbaCold || {}).run || 5;
    const mins = p.minBefore != null ? `Minutes ${rfNum(p.minBefore)} → ${rfNum(p.min5)} · ` : '';
    return `<div class="rf-hc cd-rc"><div class="rf-hh"><div><b>${esc(p.name)}</b><span>${esc(`${p.team || ''} · ${home ? 'v' : '@'} ${nbaNick(p.oppName)} · ${mk}${m.run >= run ? '' : ' · cold v the line'}`)}</span><span class="rf-hw">${esc(rfHotWhen(p.commence)).replace(/ (AM|PM)$/, '&nbsp;$1')}</span></div>`
      + `<div class="rf-hn"><b${ln && ln.d ? ' class="old"' : ''}>${ln ? `${ln.cleared} of 10` : `${m.run} in a row`}</b><span>${ln ? esc(`Over ${ln.l}`) : 'below his average'}</span>${hcOld(ln) ? `<span class="rf-hdk">${hcAlsoHtml(hcOld(ln))}</span>` : ''}</div></div>`
      + `<span class="rf-why">${esc(hcWhy('below', m, ln))}</span>`
      + `<div class="rf-hcells" role="img" aria-label="${esc(`His last 10, oldest first: ${m.last10.join(', ')}`)}">${m.last10.map((v) => `<b class="${ln && v > ln.l ? 'h' : ''}">${esc(String(v))}</b>`).join('')}</div>${oppRowHtml(m.o10, 'nba')}`
      + `<span class="rf-hf">${esc(mins + coldAllows(p, m, nbaNick))}</span>`
      + (m.lead && r && COLD_TAG[m.lead] ? `<span class="cd-tag">${esc(`${COLD_TAG[m.lead]} · ${r.rate}% over two seasons`)}</span>` : '<span class="rf-hf cd-none">No lean: a cold run alone was about even</span>')
      + '</div>';
  }

  // Moneylines: today's best as a large indigo card (the logo, "Hurricanes to win", the win chance,
  // DraftKings' price, what it needs, the goalies, both clubs' record and last five with the opponent's
  // mark), then the rest as leg cards, then the list's record.
  function rfFormCol(sport, name, other, t) {
    const c = teamFormClub(sport, name);
    if (!c || !Number.isFinite(t)) return '';
    const o = teamFormClub(sport, other);
    const f = teamFormLine(c, sport, t, o ? o.code : null);
    if (!f.n) return '';
    const nm = (sport === 'nhl' ? nhlNick(c.name) : nbaNick(c.name)) || c.code;
    return `<div class="rf-fc"><div class="rf-fh">${clubLogoPath(sport, c.code) ? clubMarkHtml(sport, c.code, 18) : ''}<b>${esc(nm)}</b><span>${esc(f.rec)}${f.run ? ` · ${esc(f.run)}` : ''}</span></div>`
      + `<div class="rf-f5">${f.last5.map((g) => `<span class="rf-fg${g.r === 'W' ? ' h' : ''}"><b>${esc(g.r)}</b><span class="rf-fs">${esc(g.s)}</span>`
        + `<span class="rf-fo">${g.h ? 'v' : '@'}${clubLogoPath(sport, g.o) ? clubMarkHtml(sport, g.o, 18) : ''} ${esc(g.o)}</span></span>`).join('')}</div></div>`;
  }
  function rfBestMlHtml(x, ctx) {
    const lg = pickLeg(x), id = esc(lg.id);
    const on = !!state.slip[offerLeg(lg)];
    const opened = PICK_OPEN.has(lg.id);
    const sport = (x.spec && x.spec.sport) || x.sport;
    const name = pickShortName(x);
    const day = pickDayWord(x.commence);
    const [away, home] = pickGameLabel(x).split(' @ ');
    const t = Date.parse(x.commence || '');
    const form = away && home ? rfFormCol(sport, away, home, t) + rfFormCol(sport, home, away, t) : '';
    const bk = mlBookChipHtml(x).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().replace(/-(\d)/, '−$1');
    const chips = [rfNeeds(x) ? rfChip('n', rfNeeds(x)) : ''];
    const gn = goalieNote(x);
    if (gn) chips.push(gn.text === 'check the goalie' ? rfChip('w', 'Check the goalie') : rfChip('n', `Goalies: ${gn.text}`));
    const it = injuryTag(x);
    if (it) for (const p of it.parts || [it.text]) chips.push(rfChip(it.warn ? 'w' : 'n', p));
    return `<article class="rf-bml" aria-labelledby="rfBmlN"><div class="rf-bt"><div class="rf-bw"><span class="rf-kick">${esc(day ? `${day} best moneyline` : 'Best moneyline')}</span>`
      + `<h3 id="rfBmlN">${pickFace(x, 22)}${esc(name)} to win</h3><p class="rf-bs">${esc(x.league || PICK_SPORT[x.sport] || x.sport)} · ${esc(pickGameLabel(x))} · ${esc(soccerKick(x.commence))}</p></div>`
      + `<div class="rf-bn"><b>${pct0(x.p)}</b><span>win chance</span></div></div>`
      + `<div class="rf-chips">${bk ? `<span class="rf-px">${esc(bk)}</span>` : ''}${chips.join('')}</div>`
      + (form ? `<div class="rf-fgrid">${form}</div>` : '')
      + `<div class="rf-bb"><button type="button" class="rf-btn lc-nb" data-action="leg-open" data-leg="${id}" aria-expanded="${opened}">${opened ? 'Less ▴' : 'Why ▸'}</button>`
      + `<button type="button" class="rf-btn${on ? ' on' : ''}" data-action="leg-add" data-leg="${id}" aria-pressed="${on}">${on ? '★ On your slip' : '☆ Add to slip'}</button></div>`
      + (opened ? rfOpenCard(x, ctx) : '')
      + '</article>';
  }

  // Bets with an edge: the bets (or what clears the bar, when none does) with Check a price under
  // them, and DraftKings' record beside them.
  function rfEdgeHtml(d) {
    const bets = (d && d.evBets || []).filter((b) => Date.parse(b.commence) > Date.now());
    const off = d && d.kelly && d.kelly.offPrice;
    const betFace = (b) => faceHtml(b.face, b.label) || avatarHtml({ sport: b.sport, name: String(b.label || '').replace(/ (ML|goals)$/, ''), isTeam: b.market === 'ml' || b.market === 'totals' });
    const left = bets.length
      ? `<b class="rf-et">${bets.length} DraftKings price${bets.length === 1 ? '' : 's'} beat${bets.length === 1 ? 's' : ''} the sharp line</b><ol class="rf-bets">${bets.map((b) => `<li>${betFace(b)}<div class="rf-who"><b>${esc(b.label)}</b>`
        + `<span>${esc(PICK_SPORT[b.sport] || b.sport)} · ${esc(b.sub)} · ${esc(soccerKick(b.commence))}</span>`
        + `<span>${rfAm(b.price)} ${esc(bkLabel(b.book))} · fair ${esc(pct0(b.fair))} · ${b.longHalf ? '⅛' : '¼'} Kelly ${esc(stakeTxt(b.stake))}</span></div>`
        + `<b class="rf-ev">+${esc(String(b.ev))}%</b>${betLinkHtml(legLink(b), true)}</li>`).join('')}</ol>`
      : '<b class="rf-et">Nothing beats the sharp line by enough right now.</b>'
        + `<span class="rf-eb">Game lines need 1.5%+, props 3%+${off ? `, shorter than ${esc(rfAm(off))}` : ''}. Prices refresh every 5 minutes; this fills in as lines move.</span>`;
    const r = d && d.edgeRecord;
    const b = r && r.before;
    const right = !r ? '' : `<div class="rf-card rf-er"><span class="rf-k">${r.book === 'draftkings' ? `Since ${esc(shortDay(r.since || r.bookFrom))} at DraftKings` : `Since ${esc(shortDay(r.since))}`}</span>`
      + (r.n ? `<p class="rf-lb">${r.hit} of ${r.n} · ${rfUnits(r.units)}</p>` : '<p class="rf-lb">None graded yet</p>')
      + (r.clv && r.clv.n ? `<span class="rf-eb">Beat the closing line <b class="rf-teal">${r.clv.beat} of ${r.clv.n}</b> (avg ${r.clv.avg > 0 ? '+' : ''}${r.clv.avg}%)</span>` : '')
      + (b && b.n ? `<span class="rf-note">${esc(shortDay(b.since))} to ${esc(shortDay(b.until))} at the best book: ${b.hit} of ${b.n} · ${rfUnits(b.units)}</span>` : '')
      + '</div>';
    return `<section class="rf-sec rf-edge pk-ev-card" aria-labelledby="rfEdgeH">${rfHead('rfEdgeH', 'Bets with an edge', 'price', 'DraftKings prices that beat the sharp line')}`
      + `<div class="rf-egrid${right ? '' : ' one'}"><div class="rf-card">${left}${priceCheckHtml(d)}</div>${right}</div></section>`;
  }

  // How the list did: each entry's days won, units and return, then the moneyline entry's line.
  function rfRecordHtml(h) {
    if (!h || !Array.isArray(h.days) || !h.days.length) return '';
    const rows = (h.entries || []).filter((e) => e.days);
    const since = h.entriesFrom === 'pool' && h.poolSince ? `PrizePicks entry since ${esc(shortDay(h.poolSince))}` : h.since ? `The list since ${esc(shortDay(h.since))}` : '';
    const ml = (h.mlEntries || []).find((e) => e.key === 'p2' && e.days);
    const table = rows.length ? `<div class="rf-tbl" role="table" aria-label="How each entry did"><div class="rf-tr rf-th" role="row"><span role="columnheader">Entry</span><span role="columnheader">Days won</span><span role="columnheader">Units</span><span role="columnheader">Return</span></div>`
      + rows.map((e) => `<div class="rf-tr" role="row"><b role="cell">${esc(e.label)}</b><span role="cell">${e.won} of ${e.days}</span>`
        + `<b role="cell" class="rf-u${e.units > 0 ? ' up' : ''}">${rfUnits(e.units)}</b><span role="cell" class="rf-u">${e.roi > 0 ? '+' : e.roi < 0 ? '−' : ''}${Math.abs(e.roi)}%</span></div>`).join('') + '</div>' : '';
    return `<section class="rf-sec rf-rec pk-hist" aria-labelledby="rfRecH">${rfHead('rfRecH', 'How the list did', 'rec', since ? `${since} · 1 unit an entry` : '1 unit an entry')}`
      + table
      + `<p class="rf-note">${ml && h.mlSince ? `Moneyline entry since ${esc(shortDay(h.mlSince))}: ${esc(ml.label)} won ${ml.won} of ${ml.days}, ${rfUnits(ml.units)} · ` : ''}<a href="/track-record">Full track record ▸</a></p></section>`;
  }

  // The title, its line, the entry size, the games strip and the jump menu.
  function rfTopHtml(games, game, nAll) {
    const size = PP_BREAK_EVEN[state.entrySize] ? state.entrySize : 2;
    const be = PP_BREAK_EVEN[size];
    const kind = be[0].replace(/(power|flex)$/, (w) => w[0].toUpperCase() + w.slice(1));
    const ptClock = (ms) => new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }).format(new Date(ms));
    const gb = (k, top, label) => `<button type="button" class="rf-game pk-game${k === game ? ' on' : ''}" data-action="leg-game" data-game="${esc(k)}" aria-pressed="${k === game}"><span>${esc(top)}</span><b>${esc(label)}</b></button>`;
    const strip = games.length > 1 ? `<div class="rf-games pk-games" role="group" aria-label="Show one game, in start-time order">`
      + gb('all', 'Every game', `All · ${nAll} leg${nAll === 1 ? '' : 's'}`) + games.map((g) => gb(g.k, g.at ? ptClock(g.at) : '', g.label)).join('') + '</div>' : '';
    return '<section class="rf-top" aria-labelledby="rfTitle"><div class="rf-tt"><h1 id="rfTitle">Picks of the day</h1>'
      + '<p>Every prop and moneyline that clears the bar, for your PrizePicks entry. Tap ☆ to start your slip. The call is yours.</p></div>'
      + `<div class="rf-size"><span class="rf-sk" id="rfSizeLbl">Entry size</span><div class="rf-seg" role="group" aria-labelledby="rfSizeLbl">`
      + [2, 3, 4, 5, 6].map((n) => `<button type="button" class="pk-sz${n === size ? ' on' : ''}" data-action="entry-size" data-n="${n}" aria-pressed="${n === size}">${n}</button>`).join('')
      + `</div><span class="rf-sb">${esc(kind)} needs <b>${be[1]}%</b> a leg</span></div>`
      + strip + pickJumpHtml() + '</section>';
  }

  function renderPicks() {
    const grid = document.getElementById('picksGrid');
    if (!grid) return;
    const d = state.picks;
    const count = document.getElementById('picksCount');
    if (!d) { grid.innerHTML = PICKS_SKELETON; return; }
    tabCount(document.querySelector('.stab[data-sport="picks"]'), d.error ? 0 : (d.legs || []).length);
    // Picks of the day in full or minimized: on a phone, by the night (podSync).
    podSync(state, d.record && d.record.history);
    const kept = new Map([...grid.querySelectorAll('details[data-keep]')].map((x) => [x.dataset.keep, x.open]));
    const keepFolds = () => { for (const [k, o] of kept) { const dt = grid.querySelector(`details[data-keep="${k}"]`); if (dt) dt.open = o; } };
    const hist = d.record && d.record.history;
    const night = rfLastNightHtml(hist, d.edgeRecord, state.podMin);
    const jumps = () => { for (const b of grid.querySelectorAll('.pk-jl')) b.hidden = !pickJumpTarget(grid, b.dataset.to); };
    if (d.error) {
      grid.innerHTML = rfTopHtml([], 'all', 0) + mlbUnreadHtml(d) + night + `<section class="rf-sec rf-legs pk-today">${rfHead('rfLegsH', 'Today’s legs', 'legs', '')}<p class="rf-note">Picks unavailable (${esc(d.error)}).</p></section>` + rfRecordHtml(hist);
      jumps(); keepFolds(); return;
    }
    const legs = (d.legs || []).map(pickAtLine).filter((x) => Date.parse(x.commence) > Date.now());
    const rec = d.record || {};
    const recLine = rec.legs && rec.legs.n
      ? `This list: ${rec.legs.hit} of ${rec.legs.n} landed${rec.since ? ' since ' + esc(shortDay(rec.since) || rec.since) : ''}`
        + (rec.top2 && rec.top2.days ? ` · top two both landed ${rec.top2.bothHit} of ${rec.top2.days} days` : '')
        + (rec.voided ? ` · ${rec.voided} void` : '')
      : 'This list keeps its own record from today: each leg on it when its game starts is graded.';
    // The legs PrizePicks takes, at the lines it can be played at (the worker's pool, refilled where a
    // line moved), the moneyline pool, and any leg of the list in neither: props here, moneylines below.
    const { legs: ppLegs, off: ppOff } = ppEntryLegs(d);
    const allMl = d.mlPool || [];
    const mlLegs = allMl.filter((x) => Date.parse(x.commence) > Date.now());
    const seenLeg = new Set(), allProps = [], allMls = [];
    for (const x of [...ppLegs, ...mlLegs, ...legs]) {
      const id = x.legId || x.title;
      if (seenLeg.has(id)) continue;
      seenLeg.add(id);
      (pickIsTeam(x) ? allMls : allProps).push(x);
    }
    // The day's games in start-time order; a tap shows that game's legs alone.
    const gameOf = new Map();
    for (const x of [...allProps, ...allMls]) {
      const k = pickGameKey(x);
      const g = gameOf.get(k) || { k, at: Date.parse(x.commence) || 0, label: rfMatch(x), n: 0 };
      g.n++;
      gameOf.set(k, g);
    }
    const games = [...gameOf.values()].sort((a, b) => a.at - b.at || a.label.localeCompare(b.label));
    const game = games.some((g) => g.k === state.legGame) ? state.legGame : 'all';
    const shown = (x) => game === 'all' || pickGameKey(x) === game;
    const byChance = (a, b) => (b.p || 0) - (a.p || 0);
    const sortKey = ['record', 'time'].includes(state.legSort) ? state.legSort : 'chance';
    const hitOf = (x) => (x.record && typeof x.record.hitRate === 'number' && x.record.n ? x.record.hitRate : -1);
    const bySort = sortKey === 'record' ? (a, b) => hitOf(b) - hitOf(a) || byChance(a, b)
      : sortKey === 'time' ? (a, b) => Date.parse(a.commence) - Date.parse(b.commence) || byChance(a, b) : byChance;
    const props = allProps.filter(shown).sort(byChance);
    const best = props[0] || null;
    const rest = props.slice(1).sort(bySort);
    const mls = allMls.filter(shown).sort(bySort);
    const bestMl = mls.length ? [...mls].sort(byChance)[0] : null;
    PICK_TOP.ml = bestMl ? pickLeg(bestMl).id : null;
    const nAll = allProps.length + allMls.length;
    if (count) count.textContent = nAll ? `${nAll} leg${nAll === 1 ? '' : 's'} today` : '';
    // A second leg from one game is tagged with the first leg's name, in the order they show.
    PICK_SAME.clear();
    const firstOfGame = new Map();
    for (const x of [...props, ...mls]) {
      const k = pickGameKey(x);
      if (firstOfGame.has(k)) PICK_SAME.set(pickLeg(x).id, firstOfGame.get(k));
      else firstOfGame.set(k, pickShortName(x));
    }
    const ctx = { same: PICK_SAME, topMl: PICK_TOP.ml, sport: null };
    const bestSec = best ? `<section class="rf-sec rf-bsec" aria-labelledby="rfBestH">${rfHead('rfBestH', 'Today’s best leg', 'legs', 'Highest sharp chance on the board')}${rfBestHtml(best, ctx)}</section>` : '';
    const sortWord = { chance: 'chance', time: 'start time', record: 'legs like this' }[sortKey];
    const sortBtn = (k, l) => `<button type="button" class="rf-sort${k === sortKey ? ' on' : ''}" data-action="leg-sort" data-sort="${k}" aria-pressed="${k === sortKey}">${l}</button>`;
    const legsSec = `<section class="rf-sec rf-legs pk-today" aria-labelledby="rfLegsH">`
      + rfHead('rfLegsH', 'Today’s legs', 'legs', rest.length ? `${rest.length} more · sorted by ${sortWord}` : '')
      + (rest.length ? `<div class="rf-sorts" role="group" aria-label="Sort the legs">${sortBtn('chance', 'Sort: Chance')}${sortBtn('time', 'Start time')}${sortBtn('record', 'Legs like this')}</div>`
        + '<p class="rf-legend"><span><i class="h"></i>hit the pick</span><span><i class="m"></i>missed</span><span><b>Edge</b> = cushion as % of the line · <b>Chance</b> when a sharp book prices it</span><span>Tap ▾ for the full card</span></p>'
        + `<ol class="rf-list">${rest.map((x) => rfRowHtml(x, ctx)).join('')}</ol>`
        : `<p class="rf-note">${best ? 'The best leg above is the only prop that clears its bar so far.' : game === 'all' ? `Nothing clears the bar for games in the next day${d.qualifyingGames ? '' : ' yet'}. NBA and NHL lines come in once PrizePicks posts them, often the night before; this page checks again every 10 minutes.` : 'No prop from this game clears its bar.'}</p>`)
      + ppMovedHtml(d.ppMoved, ppOff)
      + entryNextHtml(d.ppNextAt, ppLegs)
      + '</section>';
    const slipPanel = slipPanelHtml(d);
    const legsCols = slipPanel ? `<div class="pk-cols">${legsSec}${slipPanel}</div>` : legsSec;
    const others = mls.filter((x) => x !== bestMl);
    const mlSec = mls.length ? `<section class="rf-sec rf-mls" aria-labelledby="rfMlH">${rfHead('rfMlH', 'Moneylines', 'ml', `Favorites at 65%+ · ${mls.length} today so far`)}`
      + rfBestMlHtml(bestMl, ctx)
      + (others.length ? `<ol class="rf-list">${others.map((x) => rfRowHtml(x, ctx)).join('')}</ol>` : '')
      + (mlLegs.length ? entryNextHtml(d.mlNextAt, mlLegs) : '')
      + `<p class="rf-note">${recLine}</p></section>` : '';
    grid.innerHTML = rfTopHtml(games, game, nAll) + mlbUnreadHtml(d) + night + bestSec + legsCols + rfHotHtml() + mlSec + rfEdgeHtml(d) + rfRecordHtml(hist);
    jumps();
    keepFolds();
    syncSlipSection();
    picksAnimate(grid);
  }
  // The bars and the ring fill in once a page load (2026-10-28), after the
  // first draws settle: the list, then the soccer strip and the saved lines,
  // redraw the tab within a second, and each redraw cut an animation off. Held
  // empty (.pk-pre) until then, filled through .bars-in on the grid itself,
  // which outlives every redraw.
  let picksAnimDone = false, picksAnimT = null;
  function picksAnimate(grid) {
    if (picksAnimDone) return;
    grid.classList.add('pk-pre');
    clearTimeout(picksAnimT);
    picksAnimT = setTimeout(() => {
      picksAnimDone = true;
      grid.classList.remove('pk-pre');
      grid.classList.add('bars-in');
      setTimeout(() => grid.classList.remove('bars-in'), 1600);
    }, 450);
  }
  // "Last night" (2026-10-28): yesterday's legs graded -- the PrizePicks
  // entry's from the day its pool was first logged, the list's before -- with
  // the entry's units, the edge bets' day, and what left before the start.
  // Open the first time a day shows on this device, folded after.
  let recapSeenAtLoad = null;
  try { recapSeenAtLoad = localStorage.getItem('aimplified_recap_seen'); } catch (e) { /* private mode */ }
  // "Wendell Carter Jr Under 2.5 AST" -> "Carter Jr U2.5 AST"; "Celtics ML" -> "Celtics".
  function shortLeg(label) {
    const s = String(label || '');
    const m = s.match(/^(.*?) (Under|Over) ([\d.]+) (.+)$/);
    if (!m) return s.replace(/ ML$/, '');
    const w = m[1].split(/\s+/);
    const sur = w.length > 2 && /^(Jr\.?|Sr\.?|II|III|IV)$/.test(w[w.length - 1]) ? w.slice(-2).join(' ') : w[w.length - 1];
    return `${sur} ${m[2] === 'Under' ? 'U' : 'O'}${m[3]} ${m[4]}`;
  }
  // "Last night" (2026-11-16, the page brief's step 6, as "Picks of the day"): last night's entries
  // side by side, each leg hit or missed, the units, the edge bets' night and their run against the
  // close since they were first logged, and the full track record a tap away. Today's legs as their
  // games finish (2026-11-04) fold under it. min (the owner, 2026-11-16): minimized, each entry on
  // one line -- its count, its dots, its largest entry's units. Below today's legs since 2026-12-05
  // (the owner's "move what landed the previous day below the page"; no other site opens on it), under
  // the day's bets and the site's own entries, over the list's history.
  // On a phone (2026-11-27, the PrizePicks doc's "collapse the recap after the first visit, so the
  // legs start on the first screen", on the owner's go-ahead) Picks of the day opens in full the
  // first time a night's recap shows on this device, and minimized on every visit after unless
  // Enlarge was tapped on that night. The next night's first look opens in full again. Set once a
  // visit, when the night has graded, so a redraw never folds it under the reader. A wider screen
  // keeps the reader's own Minimize (aimplified_pod_min), as before. Kept once the card moved below
  // the legs (2026-12-05): the page stays shorter on the visits after.
  function podSync(st, h, now = Date.now()) {
    const night = ptDayOf(now - 864e5);
    const phone = typeof window !== 'undefined' && window.innerWidth <= 640;
    if (!phone || st.podNight === night || !(h && Array.isArray(h.days) && h.days.some((x) => x.date === night))) return;
    let seen = null, pick = null;
    try { seen = localStorage.getItem('aimplified_pod_seen'); pick = localStorage.getItem('aimplified_pod_pick'); } catch (e) { /* private mode */ }
    st.podNight = night;
    st.podMin = seen === night && pick !== `${night}:open`;
    try { localStorage.setItem('aimplified_pod_seen', night); } catch (e) { /* private mode */ }
  }
  function recapHtml(h, edge, min) {
    const days = h && Array.isArray(h.days);
    const last = ptDayOf(Date.now() - 864e5);
    const night = days ? recapDay(h, edge, last, false, true) : '';
    // DraftKings' run once it has one (2026-11-27); till then the best-book bets', dated.
    const bf = edge && edge.before;
    const clv = edge && edge.clv && edge.clv.n && edge.since
      ? `${edge.book === 'draftkings' ? 'At DraftKings since' : 'Since'} ${shortDay(edge.since)} the edge bets have beaten the close ${edge.clv.beat} of ${edge.clv.n}`
      : bf && bf.clv && bf.clv.n ? `From ${shortDay(bf.since)} to ${shortDay(bf.until)}, at the best book's price, the edge bets beat the close ${bf.clv.beat} of ${bf.clv.n}` : '';
    return `<section class="pk-pod${night && min ? ' min' : ''}" aria-labelledby="pkPodH">`
      + `<div class="pod-h"><h2 id="pkPodH">Last night</h2><span class="pod-meta">${night ? `${esc(shortDay(last))} · ` : ''}logged as shown</span>`
      + (night ? `<button type="button" class="pod-tg" data-action="pod-min" aria-expanded="${!min}">${min ? 'Enlarge' : 'Minimize'}</button>` : '')
      + '</div>'
      + (night || '<p class="pod-none">Last night’s legs show here once they are graded, after midnight PT.</p>')
      + `<p class="pod-edge">${clv ? `${esc(clv)} · ` : ''}<a href="/track-record">Full track record</a></p>`
      + (days ? recapDay(h, edge, ptDayOf(Date.now()), true) : '')
      + '</section>';
  }
  // Each entry is one day's games (2026-11-14, the owner's "do all three"): under one short of six,
  // when the next day's takes over.
  function entryNextHtml(at, legs) {
    if (!at || !legs.length || legs.length >= RECAP_ENTRY_MAX) return '';
    const day = ptDayOf(Date.parse(legs[0].commence)), now = Date.now();
    const next = ptDayOf(Date.parse(day + 'T12:00:00Z') + 864e5);
    const t = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
    return `<div class="tc-sub pk-next">${esc(propDayTitle(day, now))}’s games only. ${esc(propDayTitle(next, now))}’s entry shows here once ${esc(propDayName(day, now))}’s last leg starts, at ${esc(t)}.</div>`;
  }
  const RECAP_ENTRY_MAX = 6;
  // card: last night as the body of "Picks of the day" (step 6), open, each entry with its count.
  function recapDay(h, edge, date, today, card) {
    const d = h.days.find((x) => x.date === date);
    if (!d) return '';
    const units = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}u`;
    const glyph = { hit: '✓', miss: '✗', void: 'void', push: 'tie' };
    // Each entry under its name, with its own count and units (2026-11-13, the owner's "do all
    // three"): Nov 12 read "2 of 9" and two red −1.00u, the PrizePicks entry's, with the moneyline
    // entry's 6 of 6 nowhere. The list's legs on a day before the PrizePicks entry; the moneyline
    // entry from Nov 1, where it had two legs or more.
    // An entry is its pool's top six at most, as the worker's units are (2026-11-13, the owner's "do
    // both fixes"): Nov 13's moneyline entry read "6 of 9" with all six of its legs won (+24u as a
    // 6-Flex); the three below them were in no entry, and show under it apart. The list keeps all
    // its legs. Today's units still wait for every leg: one still to start can move into the six.
    const pool = d.pool && d.pool.length;
    const ents = [[pool ? 'PrizePicks entry' : 'The list', pool ? d.pool : d.legs || [], d.entries, !!pool],
      ['Moneyline entry', Array.isArray(d.ml) && d.ml.length >= 2 ? d.ml : [], d.mlEntries, true]]
      .map(([who, all, es, entry]) => {
        const legs = entry ? all.slice(0, RECAP_ENTRY_MAX) : all, past = entry ? all.slice(RECAP_ENTRY_MAX) : [];
        const dec = legs.filter((x) => x.result === 'hit' || x.result === 'miss');
        return { who, entry, all, legs, past, es, dec, hit: dec.filter((x) => x.result === 'hit').length,
          toGo: legs.filter((x) => x.result == null).length, allGo: all.filter((x) => x.result == null).length };
      }).filter((g) => g.all.length);
    if (!ents.some((g) => g.dec.length)) {
      // A night whose every leg left the list before its start (2026-12-10, the owner's "show the
      // dropped legs on those days"): Dec 9's Devils and Kings, both under the bar by the puck drop.
      const offOnly = card && !ents.length ? (d.dropped || []).map((x) => `${esc(shortLeg(x.label))}${{ hit: ', would have landed', miss: ', would have missed', push: ', would have tied' }[x.result] || ''}`).join(' · ') : '';
      return offOnly ? `<p class="pod-none">No leg was on the list at its start.</p><div class="rc-off">Off before the start: ${offOnly}</div>` : '';
    }
    const face = ents.map((g) => `<span class="rc-g"><span class="rc-w">${g.who}</span><b class="rc-n">${g.dec.length ? `${g.hit} of ${g.dec.length}` : ''}</b>`
      + `<span class="rc-x">${g.toGo ? `<span class="rc-pend">${g.toGo} ${today ? 'to go' : 'still to grade'}</span>` : ''}<span class="rc-dots">${g.dec.map((x) => (x.result === 'hit' ? '✓' : '✗')).join('')}</span></span></span>`).join('');
    const block = (g) => {
      // Each leg's face (2026-12-06, the owner's "show team logos and pictures on all stats"): the
      // player or his club, a moneyline's club, as the worker's histFace has them; text where none.
      const chips = g.legs.map((x) => `<span class="rc-chip rc-${esc(x.result || 'open')}${x.face ? ' has-hs' : ''}">${esc(glyph[x.result] || '·')} ${x.face ? faceHtml(x.face, shortLeg(x.label), 18) : ''}${esc(shortLeg(x.label))}</span>`).join('');
      const rows = [];
      // A game still to come can put a leg above these, so today's entries wait for the last of them.
      // The 6-Flex too, the entry the owner plays most (2026-11-14): Nov 13's moneyline entry went
      // 6 of 6, +24u as a 6-Flex, and the box showed +2.00u and +1.25u. A day logged short of six
      // legs says so, rather than leaving it out.
      for (const [k, label] of today && g.allGo ? [] : [['p2', 'Top 2 Power'], ['f3', 'Top 3 Flex'], ['f6', 'Top 6 Flex']]) {
        const e = g.es && g.es[k];
        // An entry a void or tie cut down pays as the smaller one (2026-11-01).
        if (e) rows.push(`<li><span>${label}${e.legs ? ` <i>as a ${e.legs}-pick</i>` : ''}</span><b class="${e.net > 0 ? 'u' : e.net < 0 ? 'o' : ''}">${e.refund ? 'refund' : units(e.net)}</b></li>`);
        else if (k === 'f6' && g.entry && g.all.length < 6 && !g.allGo) rows.push(`<li class="rc-short"><span>${label}</span><i>${g.all.length} leg${g.all.length === 1 ? '' : 's'} logged</i></li>`);
      }
      const past = g.past.length ? `<div class="rc-past">Past the top ${RECAP_ENTRY_MAX}, in no entry: ${g.past.map((x) => `${esc(glyph[x.result] || '·')} ${esc(shortLeg(x.label))}`).join(' · ')}</div>` : '';
      const body = `<div class="rc-chips">${chips}</div>${rows.length ? `<ul class="rc-lines">${rows.join('')}</ul>` : ''}${past}`;
      if (!card) return `<div class="rc-ent"><div class="rc-cw">${g.who}</div>${body}</div>`;
      // On the card, minimized (the owner, 2026-11-16), the entry is one line under its name: its
      // dots and its largest entry's units, the 6-Flex where it settled (the one played most).
      const big = [['f6', 'Top 6 Flex'], ['f3', 'Top 3 Flex'], ['p2', 'Top 2 Power']].find(([k]) => g.es && g.es[k]);
      const be = big && g.es[big[0]];
      const sum = `<div class="pod-sum"><span class="rc-dots">${g.dec.map((x) => (x.result === 'hit' ? '✓' : '✗')).join('')}</span>`
        + (be ? `<span>${big[1]}${be.legs ? ` as a ${be.legs}-pick` : ''} <b class="${be.net > 0 ? 'u' : be.net < 0 ? 'o' : ''}">${be.refund ? 'refund' : units(be.net)}</b></span>` : '') + '</div>';
      return `<div class="rc-ent"><div class="rc-cw"><b>${g.who}</b><span class="rc-n">${g.dec.length ? `${g.hit} of ${g.dec.length}` : ''}${g.toGo ? `${g.dec.length ? ' · ' : ''}${g.toGo} still to grade` : ''}</span></div>`
        + `${sum}<div class="pod-body">${body}</div></div>`;
    };
    const lines = [];
    const eb = edge && edge.byDay && edge.byDay[date];
    // Only the units take the colour: beating the close is good news on a
    // losing night too.
    if (eb && eb.n) lines.push(`<li><span>Edge bets</span><b>${eb.hit} of ${eb.n} · <i class="${eb.units > 0 ? 'u' : eb.units < 0 ? 'o' : ''}">${units(eb.units)}</i>${eb.clvN ? ` · beat the close ${eb.beat} of ${eb.clvN}` : ''}</b></li>`);
    if (d.pool && d.pool.length && d.decided) lines.push(`<li><span>The list</span><b>${d.hit} of ${d.decided}</b></li>`);
    // Which edge bets they were (2026-10-30), each at the price it was logged at.
    const ebs = eb && Array.isArray(eb.bets) && eb.bets.length
      ? eb.bets.map((b) => `${glyph[b.result] || '·'} ${esc(shortLeg(b.label))} ${esc(AM(b.price))}${b.book ? ' ' + esc(bkLabel(b.book)) : ''}${b.beat === true ? ', beat the close' : b.beat === false ? ', missed the close' : ''}`).join(' · ')
      : '';
    const went = { hit: ', would have landed', miss: ', would have missed', push: ', would have tied' };
    // A leg off the list that stayed in an entry is graded above with it, not "off" (2026-11-13):
    // Daniels' passing TDs left the Nov 12 list for six moneylines and stayed the PrizePicks
    // entry's first leg, and showed twice, a ✗ in the entry and "off before the start".
    const kept = new Set(ents.flatMap((g) => g.all.map((x) => x.label)));
    const off = (d.dropped || []).filter((x) => !kept.has(x.label)).map((x) => `${esc(shortLeg(x.label))}${went[x.result] || ''}`).join(' · ');
    if (card) {
      return `<div class="pod-cols">${ents.map(block).join('')}</div>`
        + (lines.length ? `<ul class="rc-lines pod-lines pod-more">${lines.join('')}</ul>` : '')
        + (ebs ? `<div class="rc-off rc-ebets pod-more">Edge bets: ${ebs}</div>` : '')
        + (off ? `<div class="rc-off pod-more">Off before the start: ${off}</div>` : '');
    }
    const open = !today && recapSeenAtLoad !== date;
    if (!today) { try { localStorage.setItem('aimplified_recap_seen', date); } catch (e) { /* private mode */ } }
    return `<details class="pk-recap"${open ? ' open' : ''}><summary><span class="rc-h">${today ? 'Today so far' : 'Last night'}</span>`
      + `<span class="rc-day">${esc(shortDay(date))}</span><span class="rc-es">${face}</span></summary>`
      + ents.map(block).join('')
      + (lines.length ? `<ul class="rc-lines">${lines.join('')}</ul>` : '')
      + (ebs ? `<div class="rc-off rc-ebets">Edge bets: ${ebs}</div>` : '')
      + (off ? `<div class="rc-off">Off before the start: ${off}</div>` : '')
      + `</details>`;
  }

  // The PrizePicks entry as a ticket (2026-10-28): the pool's top n legs, More
  // or Less at each line, the chance all of them land, PrizePicks' payouts
  // (the worker's PP_POWER and PP_FLEX), the edge and the stake. The 3-pick
  // Flex first: it still pays on two of three, the steadier read while the
  // entry builds its record. Save image draws it for the phone's photos.
  const PP_PAY = { power: { 2: 3, 3: 6, 4: 10, 5: 20, 6: 37.5 },
    flex: { 3: { 3: 3, 2: 1 }, 4: { 4: 6, 3: 1.5 }, 5: { 5: 10, 4: 2, 3: 0.4 }, 6: { 6: 25, 5: 2, 4: 0.4 } } };
  function ticketData(d, legs, whole, ml) {
    if (!legs || legs.length < 2) return null;
    const n = Math.max(2, Math.min((ml ? state.ticketMlN : state.ticketN) || 3, legs.length, 6));
    const top = legs.slice(0, n);
    const e = (whole && ((ml ? d.mlEntries : d.entries) || []).find((x) => x.legs === n)) || {};
    const pays = n === 2 ? `both land ${PP_PAY.power[2]}x`
      : Object.entries(PP_PAY.flex[n]).sort((a, b) => b[0] - a[0]).map(([k, v]) => `${k} of ${n} ${v}x`).join(' · ');
    // Legs of one game in it (2026-11-27), as the slip keys a game: PrizePicks may pay less.
    const byGame = new Map();
    for (const x of top) {
      const s = x.spec || {};
      if (s.gamePk == null) continue;
      const gk = `${s.sport || 'mlb'}|${s.gamePk}`;
      byGame.set(gk, (byGame.get(gk) || []).concat([x]));
    }
    const sameGame = [...byGame.values()].filter((g) => g.length > 1);
    return {
      sameGame,
      n, sizes: Array.from({ length: Math.min(legs.length, 6) - 1 }, (_, i) => i + 2),
      name: n === 2 ? '2-pick Power' : `${n}-pick Flex`,
      legs: top.map((x) => {
        const s = x.spec || {};
        const mk = (String(x.title || '').match(/ ([A-Z0-9+]+)$/) || [])[1] || '';
        const who = pickIsTeam(x) ? String(x.title || '').replace(/ ML$/, '') : (s.player || x.title);
        return { x, who, short: pickIsTeam(x) ? who : shortLeg(x.title).replace(/ [UO][\d.]+ .*$/, ''),
          pick: pickIsTeam(x) ? 'to win' : `${s.side === 'Over' ? 'More' : 'Less'} ${s.pp ? s.pp.line : ''} ${mk}`.trim(), p: x.p };
      }),
      all: top.reduce((a, x) => a * x.p / 100, 1) * 100, pays,
      ev: typeof e.ev === 'number' ? e.ev : null, stake: typeof e.stake === 'number' ? e.stake : null, capped: !!e.capped,
    };
  }
  function ticketHtml(t, ml) {
    if (!t) return '';
    const sizes = t.sizes.map((k) => `<button type="button" class="tk-n${k === t.n ? ' on' : ''}" data-action="ticket${ml ? '-ml' : ''}-n" data-n="${k}" aria-pressed="${k === t.n}">${k}</button>`).join('');
    const edge = t.ev == null ? '' : t.ev > 0 ? `<span class="tk-edge up">+${esc(String(t.ev))}% edge</span>` : '<span class="tk-edge">no edge</span>';
    return `<div class="pk-ticket"><div class="tk-head"><b class="tk-name">${esc(t.name)}</b>${edge}</div>`
      + `<div class="tk-legs">${t.legs.map((l) => `<div class="tk-leg">${pickFace(l.x, 40)}<b>${esc(l.short)}</b>${pickTeamCode(l.x) ? `<span class="tk-team">${esc(pickTeamCode(l.x))}</span>` : ''}<span>${esc(l.pick)}</span><span class="tk-p">${esc(pct0(l.p))}</span></div>`).join('')}</div>`
      // Each payout wraps whole, its dot hanging off the right (2026-11-05): "2 of 3" split from its 1.25x on a phone.
      + `<div class="tk-foot"><div><span>All ${t.n} land</span><b>${esc(pct0(t.all))}</b></div><div><span>Pays</span><b class="dots dots-r"><span class="dots-in">${String(t.pays).split(' · ').map((x, i, a) => `<span>${esc(x)}${i < a.length - 1 ? ' <span class="dot">·</span>' : ''}</span>`).join(' ')}</span></b></div>`
      + (t.stake != null && t.stake > 0 ? `<div><span>¼ Kelly</span><b>${esc(stakeTxt(t.stake))}${t.capped ? ' cap' : ''}</b></div>` : '')
      + `</div>`
      + ((t.sameGame || []).length ? `<div class="tk-same">Same game: ${t.sameGame.map((g) => g.map((x) => esc((t.legs.find((l) => l.x === x) || {}).short || x.title)).join(' and ')).join('; ')}. ${esc(PP_SAME_GAME_PAY)}.</div>` : '')
      + `<div class="tk-ctl"><span class="tk-sizes" role="group" aria-label="Legs in the entry">${sizes}</span>`
      + `<button type="button" class="tk-save" data-action="ticket${ml ? '-ml' : ''}-save">Save image</button></div></div>`;
  }
  // The ticket drawn on a canvas, to share or keep: initials for faces (a
  // headshot from another site would taint the canvas), the page's own colours.
  function saveTicketImage(ml) {
    const d = state.picks || {};
    const all = d.mlPool || [];
    const e = ml ? { legs: all.filter((x) => Date.parse(x.commence) > Date.now()) } : ppEntryLegs(d);
    const t = ticketData(d, e.legs, ml ? e.legs.length === all.length : e.whole, ml);
    if (!t) return;
    entryImage({
      name: t.name,
      edge: t.ev == null ? null : { text: t.ev > 0 ? `+${t.ev}% edge` : 'no edge', up: t.ev > 0 },
      legs: t.legs.map((l) => ({ who: l.who, team: pickIsTeam(l.x), pick: l.pick, p: l.p })),
      foot: [`All ${t.n} land ${pct0(t.all)}   ·   pays ${t.pays}`].concat(t.stake != null && t.stake > 0 ? [`¼ Kelly ${stakeTxt(t.stake)}${t.capped ? ' (cap)' : ''}`] : []),
    });
  }
  // An entry as a picture (split out of the ticket's 2026-11-16, so the slip saves one too): a
  // name and an edge across the top, a row a leg -- initials, who, the pick, its chance --, the
  // lines under them, the day. Shared where the phone offers it, else downloaded.
  function entryImage(t) {
    const css = getComputedStyle(document.documentElement);
    const col = (v, f) => (css.getPropertyValue(v).trim() || f);
    const W = 1080, top = 250, row = 128, H = top + t.legs.length * row + 260;
    const cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const font = (w, px) => `${w} ${px}px system-ui, -apple-system, Segoe UI, sans-serif`;
    g.fillStyle = col('--card', '#12161d'); g.fillRect(0, 0, W, H);
    g.fillStyle = col('--accent', '#f2c34d'); g.font = font(800, 40); g.fillText('AIMPLIFIED.', 64, 96);
    g.fillStyle = col('--text', '#e8ecf2'); g.font = font(800, 64); g.fillText(t.name, 64, 190);
    if (t.edge) { g.textAlign = 'right'; g.fillStyle = t.edge.up ? col('--positive', '#3ecf8e') : col('--textDim', '#98a2b3'); g.font = font(700, 40); g.fillText(t.edge.text, W - 64, 190); g.textAlign = 'left'; }
    t.legs.forEach((l, i) => {
      const y = top + i * row + 64;
      g.fillStyle = col('--board2', '#1b212a'); g.beginPath(); g.arc(112, y - 14, 44, 0, Math.PI * 2); g.fill();
      g.fillStyle = col('--text', '#e8ecf2'); g.font = font(700, 30); g.textAlign = 'center'; g.fillText(initialsOf(l.who, l.team), 112, y - 4); g.textAlign = 'left';
      g.font = font(700, 40); g.fillText(l.who, 184, y - 22);
      g.fillStyle = col('--accent', '#f2c34d'); g.font = font(600, 32); g.fillText(l.pick, 184, y + 22);
      g.fillStyle = col('--text', '#e8ecf2'); g.font = font(700, 44); g.textAlign = 'right'; g.fillText(pct0(l.p), W - 64, y); g.textAlign = 'left';
    });
    const fy = top + t.legs.length * row + 70;
    g.fillStyle = col('--textDim', '#98a2b3'); g.font = font(500, 32);
    t.foot.forEach((s, i) => g.fillText(s, 64, fy + i * 52));
    g.fillText(`${ptDayOf(Date.now())} · aimplified`, 64, fy + Math.max(2, t.foot.length) * 52);
    cv.toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `aimplified-entry-${ptDayOf(Date.now())}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file], title: `AIMPLIFIED ${t.name}` }); return; } catch (err) { if (err && err.name === 'AbortError') return; }
      }
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = file.name;
      document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }, 'image/png');
  }

  // The slip beside today's legs (2026-11-16, the page brief's step 5). Each starred leg with its
  // chance: today's while the leg is on the list, else the one it had when starred; a leg starred
  // on another tab has none here, and says so with a dash rather than borrow one. Then the chance
  // all of them land, on those chances and on the record of legs like them, and a leg whose game
  // has started flagged to come off. A PC shows it beside the legs, pinned; a phone, a bar at the
  // bottom that opens it. The payout field is step 12's.
  function slipRows(d, now = Date.now()) {
    const byId = new Map();
    for (const x of [...(d.legs || []), ...(d.ppPool || []), ...(d.mlPool || []), ...(d.ppBench || [])]) if (x && x.legId && !byId.has(x.legId)) byId.set(x.legId, x);
    return Object.values(state.slip).map((lg) => {
      const x = byId.get(lg.id) || null;
      const title = String((x && x.title) || lg.title || '');
      const s = (x && x.spec) || lg.spec || {};
      const team = s.market === 'ml' || / ML$/.test(title);
      const m = title.match(/^(.*?) (Under|Over) ([\d.]+) (.+)$/);
      const line = s.pp && s.pp.line != null ? s.pp.line : m && m[3];
      let name = title, who = title, pick = lg.sub || '';
      if (team) { who = title.replace(/ ML$/, ''); name = `${who} to win`; pick = 'to win'; }
      else if (m) {
        const w = m[1].split(/\s+/);
        const sur = w.length > 2 && /^(Jr\.?|Sr\.?|II|III|IV)$/.test(w[w.length - 1]) ? w.slice(-2).join(' ') : w[w.length - 1];
        name = `${sur} ${m[2].toLowerCase()} ${line} ${m[4]}`;
        who = s.player || m[1];
        pick = `${m[2] === 'Over' ? 'More' : 'Less'} ${line} ${m[4]}`;
      }
      const p = x && typeof x.p === 'number' ? x.p : typeof lg.p === 'number' ? lg.p : null;
      const r = (x && x.record) || lg.rec || null;
      const at = Date.parse((x && x.commence) || lg.commence || '');
      return { id: lg.id, name, who, pick, team, p, rec: r && r.n && typeof r.hitRate === 'number' ? r.hitRate : null, started: isFinite(at) && at <= now };
    });
  }
  // The chance every one of them lands, taking each on its own.
  const slipAll = (xs, k) => (xs.length ? xs.reduce((a, r) => a * r[k] / 100, 1) * 100 : null);
  function slipPanelHtml(d, now = Date.now()) {
    const rows = slipRows(d, now);
    const n = rows.length;
    if (!n) return '';
    const withP = rows.filter((r) => r.p != null), withR = rows.filter((r) => r.rec != null);
    const allP = slipAll(withP, 'p'), allR = slipAll(withR, 'rec');
    const started = rows.filter((r) => r.started);
    const warn = !started.length ? ''
      : `<div class="pks-warn" role="status"><b>${started.length === 1 ? `${esc(started[0].name)} has started.` : `${started.length} legs have started.`}</b> `
        + `Remove ${started.length === 1 ? 'it' : 'them'} or swap for a leg still to play.</div>`;
    const legs = rows.map((r) => `<li class="pks-leg${r.started ? ' started' : ''}"><span class="pks-nm">${esc(r.name)}${r.started ? '<span class="pks-st"> · started</span>' : ''}</span>`
      + `<span class="pks-p">${r.p != null ? esc(pct0(r.p)) : '—'}</span>`
      + `<button type="button" class="pks-rm" data-action="remove-leg" data-leg="${esc(r.id)}" aria-label="Remove ${esc(r.name)} from your slip">✕</button></li>`).join('');
    const allLbl = withP.length === n ? `All ${n} land, on the chances shown` : `All ${withP.length} with a chance land`;
    const recLbl = withR.length === n ? 'On the record of legs like these' : withR.length ? `On the record, the ${withR.length} with one` : 'On the record of legs like these';
    const size = n < 2 ? '<p class="pks-note">A PrizePicks entry takes two legs or more: star another.</p>'
      : n > 6 ? '<p class="pks-note">A PrizePicks entry takes six legs at most: remove one.</p>' : '';
    const panel = `<aside class="pks${state.slipOpen ? ' open' : ''}" id="pksPanel" aria-labelledby="pksH">`
      + `<div class="pks-h"><h2 id="pksH">My slip</h2><span class="pks-n">${n} leg${n === 1 ? '' : 's'}</span>`
      + '<button type="button" class="pks-x" data-action="slip-sheet" data-open="0" aria-label="Close the slip">✕</button></div>'
      + warn
      + `<ul class="pks-legs">${legs}</ul>`
      + `<div class="pks-sum"><span>${esc(allLbl)}</span><b>${allP != null ? esc(pct0(allP)) : '—'}</b></div>`
      + `<div class="pks-rec"><span>${esc(recLbl)}</span><b>${allR != null ? esc(pct0(allR)) : '—'}</b></div>`
      + size
      + (n >= 2 && n <= 6 && withP.length === n ? '<button type="button" class="pks-save" data-action="slip-save">Save entry image</button>' : '')
      + '<div class="pks-more"><button type="button" data-action="slip-log">Log this entry</button><button type="button" data-action="clear-slip">Clear the slip</button></div>'
      + '</aside>';
    const bar = '<div class="pks-dim" data-action="slip-sheet" data-open="0"></div>'
      + `<div class="pks-bar"><div class="pks-bt"><b>My slip · ${n} leg${n === 1 ? '' : 's'}</b>`
      + `<span>${withP.length === n && n > 1 ? `All ${n} land ${esc(pct0(allP))}` : n === 1 && allP != null ? `${esc(pct0(allP))} to land` : 'tap to see it'}${started.length ? ' · a leg has started' : ''}</span></div>`
      + `<button type="button" class="pks-open" data-action="slip-sheet" data-open="1" aria-controls="pksPanel" aria-expanded="${!!state.slipOpen}">Open slip</button></div>`;
    return panel + bar;
  }
  function saveSlipImage() {
    const rows = slipRows(state.picks || {});
    const n = rows.length;
    if (n < 2 || n > 6 || rows.some((r) => r.p == null)) return;
    const withR = rows.filter((r) => r.rec != null);
    entryImage({
      name: `${n}-pick entry`, edge: null,
      legs: rows.map((r) => ({ who: r.who, team: r.team, pick: r.pick, p: r.p })),
      foot: [`All ${n} land ${pct0(slipAll(rows, 'p'))}, on the chances shown`]
        .concat(withR.length === n ? [`On the record of legs like these ${pct0(slipAll(withR, 'rec'))}`] : []),
    });
  }
  // The phone's sheet opens and closes in place: a redraw would lose the scroll.
  function slipSheet(open) {
    state.slipOpen = !!open;
    const pn = document.getElementById('pksPanel');
    if (pn) pn.classList.toggle('open', state.slipOpen);
    const btn = document.querySelector('.pks-open');
    if (btn) btn.setAttribute('aria-expanded', String(state.slipOpen));
    const to = state.slipOpen ? document.querySelector('.pks-x') : btn;
    if (to && to.offsetParent) to.focus();
  }
  // The slip's old card (the log form, the parlay sums) stays off Picks, where the panel is the
  // slip, until "Log this entry" asks for it. Every other tab keeps it as it was.
  function syncSlipSection() {
    const ss = document.getElementById('slipSection');
    if (!ss) return;
    if (!Object.keys(state.slip).length) state.slipLog = false;
    ss.hidden = state.sport === 'picks' && !!document.querySelector('#picksGrid .pk-today') && !state.slipLog;
  }

  // The entry's own units since its pool was first logged (2026-10-28), from
  // "How the list did": the Power and the 3-pick Flex.
  function ppEntryRecordHtml(h, ml) {
    const since = h && (ml ? h.mlSince : h.entriesFrom === 'pool' && h.poolSince);
    if (!since) return '';
    const u = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}u`;
    const done = ((ml ? h.mlEntries : h.entries) || []).filter((e) => e.days && /^(p2|f3|f6)$/.test(e.key));
    const who = ml ? 'The moneyline entry' : 'This entry';
    return `<div class="tc-sub pk-record">${done.length
      ? `${who} since ${esc(shortDay(since))}: ${done.map((e) => `${esc(e.label)} won <b>${e.won} of ${e.days}</b>, ${u(e.units)}`).join(' · ')}`
      : `${who} is graded from ${esc(shortDay(since))}: none settled yet.`}</div>`;
  }
  // The book's own bet slip, from the odds feed's links (2026-10-29), with the
  // side already on it. DraftKings' and FanDuel's work as sent; BetMGM's,
  // Caesars' and BetRivers' name the state in the address, so they wait for
  // the state set under the bankroll. BetRivers' slip also wants a bet type
  // and a stake: its event page instead. The placeholders' braces are written
  // \x7b and \x7d, so the function's own braces balance.
  const LINK_BOOK = [['draftkings', 'DraftKings'], ['fanduel', 'FanDuel'], ['betmgm', 'BetMGM'], ['caesars', 'Caesars'], ['betrivers', 'BetRivers']];
  const STATE_SLOT = '\x7bstate\x7d';
  // small: the books fold's own, "Bet ↗" beside its price.
  function betLinkHtml(u, small) {
    if (!u || !/^https:\/\//.test(String(u))) return '';
    let h = String(u);
    const bk = (LINK_BOOK.find(([k]) => h.includes(k)) || [null, 'the book'])[1];
    if (h.includes(STATE_SLOT)) {
      const st = state.bank && state.bank.state;
      if (!st) return `<button type="button" class="bet-at need${small ? ' sm' : ''}" data-action="bank-open">${small ? 'Set state' : `Set your state to open ${esc(bk)}`}</button>`;
      h = h.split(STATE_SLOT).join(st);
    }
    h = h.replace(/[?&][^?&#]*\x7b[^\x7d]*\x7d[^&#]*/g, '');
    if (/[\x7b\x7d]/.test(h)) return '';
    return `<a class="bet-at${small ? ' sm' : ''}" href="${esc(h)}" target="_blank" rel="noopener noreferrer"${small ? ` aria-label="Bet at ${esc(bk)}"` : ''}>${small ? 'Bet ↗' : `Bet at ${esc(bk)} ↗`}</a>`;
  }
  // The button on a leg: DraftKings' (2026-11-29, the owner's "switch them to DraftKings"). The
  // worker sends a leg's link as DraftKings' own, or none where DraftKings does not quote the side
  // (noDk); a link to another book, as a copy of the list built before carries, is no button. From
  // 2026-11-01 it was the best price's book, or with no state set the best of those needing none.
  function legLink(x) {
    const u = x && x.link ? String(x.link) : '';
    return /(\.|\/\/)draftkings\./.test(u) ? x.link : null;
  }
  // Every book's price of the side, best first, each with its hold -- how far
  // its prices on the market add up past 100% (2026-10-29). Folded, so a row
  // reads as before until it is opened. The sharp books make the fair; they
  // are listed to be read, and marked. toRead: prices only, no bet links.
  function booksHtml(books, toRead) {
    if (!Array.isArray(books) || books.length < 2) return '';
    const top = books.find((b) => !b.sharp);
    const low = books.filter((b) => !b.sharp && typeof b.hold === 'number').sort((a, b) => a.hold - b.hold)[0];
    // Rows of its own, not list items: the Picks list's own li rules
    // (.nba-pp .tc-legs li) outrank a fold's and set them to block. The books
    // you can bet first, then the sharp ones under their own heading -- a
    // "sharp" tag on each row wrapped under its name in a narrow card.
    const row = (b) => `<span class="bk-r${b.sharp ? ' sh' : b === top ? ' best' : ''}"><span class="bk">${esc(bkLabel(b.book))}</span>`
      + `<b>${esc(AM(b.price))}</b><span class="hd">${typeof b.hold === 'number' ? `${esc(b.hold.toFixed(1))}%` : ''}</span>${b.link && !toRead ? betLinkHtml(b.link, true) : '<span></span>'}</span>`;
    const bet = books.filter((b) => !b.sharp), sharp = books.filter((b) => b.sharp);
    return `<details class="pk-books"><summary>Every book (${books.length})${top ? ` · best ${esc(bkLabel(top.book))} ${esc(AM(top.price))}` : ''}`
      + `${low ? ` · lowest hold ${esc(bkLabel(low.book))} ${esc(low.hold.toFixed(1))}%` : ''}</summary>`
      + `<span class="bk-rows"><span class="bk-r bk-h"><span>Book</span><span>Price</span><span>Hold</span><span></span></span>${bet.map(row).join('')}`
      + `${sharp.length ? `<span class="bk-g">Sharp books · the fair line</span>${sharp.map(row).join('')}` : ''}</span></details>`;
  }
  // The price checker (2026-10-29): any side the worker priced, at a price
  // typed in -- a boost, an alternate line's, another book's -- on the same
  // fair and the same quarter Kelly as the bets above it.
  // "Check a price" as a search box (2026-11-27, the PrizePicks doc, on the owner's go-ahead): a
  // list of every side priced here (132 on the Friday it changed) gave way to a field. A player, a
  // team or a market finds the side, every word matching, accents aside; up to six show at a time,
  // and a lone match is taken at once. Its price then reads against the sharp fair as before.
  function chkNorm(s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function priceCheckSides(d) {
    return ((d && d.priced) || []).filter((x) => Date.parse(x.commence) > Date.now())
      .sort((a, b) => String(a.sport).localeCompare(String(b.sport)) || String(a.label).localeCompare(String(b.label)));
  }
  function priceCheckFind(d, q) {
    const words = chkNorm(q).split(/[\s,·@]+/).filter(Boolean);
    if (!words.length) return [];
    return priceCheckSides(d).filter((x) => {
      const hay = chkNorm(`${PICK_SPORT[x.sport] || x.sport} ${x.label} ${x.sub}`);
      return words.every((w) => hay.includes(w));
    });
  }
  function priceCheckHitsHtml(d, c) {
    const q = String((c && c.q) || '').trim();
    if (!q) return '';
    const hits = priceCheckFind(d, q), shown = hits.slice(0, 6), key = c && c.key;
    if (!hits.length) return `<div class="pk-check-none">Nothing priced here matches “${esc(q)}”.</div>`;
    return shown.map((x) => `<button type="button" class="pk-check-hit${x.key === key ? ' on' : ''}" data-action="chk-pick" data-key="${esc(x.key)}" aria-pressed="${x.key === key}">`
      + `<span class="pk-sport">${esc(PICK_SPORT[x.sport] || x.sport)}</span> <b>${esc(x.label)}</b> <span class="pk-check-sub">${esc(x.sub)} · ${esc(soccerKick(x.commence))}</span></button>`).join('')
      + (hits.length > shown.length ? `<div class="pk-check-none">and ${hits.length - shown.length} more: add a word</div>` : '');
  }
  function priceCheckHtml(d) {
    const sides = priceCheckSides(d);
    if (!sides.length || !d.kelly) return '';
    const c = state.chk || {};
    return `<div class="pk-check"><div class="tc-head pp-more-head"><span class="tc-title">Check a price</span></div>`
      + `<div class="tc-sub">A boost, or another book's number, on any of the ${sides.length} sides priced here: find it by player, team or market, then type the price for its EV on the sharp fair and the stake.</div>`
      + `<div class="pk-check-f"><input type="search" data-action="chk-q" value="${esc(c.q || '')}" placeholder="Player, team or market" aria-label="Find a side priced here" autocomplete="off" spellcheck="false">`
      + `<input type="text" inputmode="numeric" data-action="chk-price" value="${esc(c.price || '')}" placeholder="+150" aria-label="The price, in American odds"></div>`
      + `<div class="pk-check-hits">${priceCheckHitsHtml(d, c)}</div>`
      + `<output class="pk-check-out" aria-live="polite">${priceCheckText(d, c)}</output></div>`;
  }
  function priceCheckText(d, c) {
    const sides = ((d && d.priced) || []).filter((x) => Date.parse(x.commence) > Date.now());
    const x = sides.find((y) => y.key === (c && c.key));
    if (!x) return sides.length && d.kelly ? 'Find a side above, then type its price.' : '';
    if (!d.kelly || typeof x.fair !== 'number') return '';
    const p = x.fair / 100;
    const need = p >= 0.5 ? -Math.round(p / (1 - p) * 100) : Math.round((1 - p) / p * 100);
    const am = Number(String((c && c.price) || '').replace(/[^0-9+-]/g, ''));
    const fair = `${esc(x.label)}: fair ${esc(String(x.fair))}%, which breaks even at <b>${esc(AM(need))}</b>`;
    if (!(Math.abs(am) >= 100)) return `${fair}. Type a price to check it.`;
    const dec = am > 0 ? 1 + am / 100 : 1 + 100 / -am;
    const ev = Math.round((p * dec - 1) * 1000) / 10;
    if (!(ev > 0)) return `At <b>${esc(AM(am))}</b>: EV <b class="o">${esc(ev.toFixed(1))}%</b> · no bet. ${esc(x.label)} needs ${esc(AM(need))} or better.`;
    const k = d.kelly, bar = x.prop ? k.minProp : k.minLine;
    // Halved at +200 or longer, as the bets above are (2026-11-01).
    const long = typeof k.longPrice === 'number' && am >= k.longPrice;
    let stake = Math.round(ev / 100 / (dec - 1) * k.fraction * (long ? k.longFactor : 1) * 1000) / 10;
    const capped = !!x.prop && stake > k.propCap;
    if (capped) stake = k.propCap;
    // Past the day's cap, it says so: the list's bets are scaled to fit it.
    const cap = (state.bank && state.bank.cap) || 5;
    return `At <b>${esc(AM(am))}</b>: EV <b class="u">+${esc(ev.toFixed(1))}%</b> on a ${esc(String(x.fair))}% fair · ${long ? '⅛' : '¼'} Kelly <b>${esc(stakeTxt(stake))}</b>${capped ? ' (cap)' : ''}${long ? ' (half: +200 or longer)' : ''}`
      + `${stake > cap ? ` · more than your ${esc(String(cap))}% daily cap` : ''}`
      + `${ev < bar ? ` · under the ${esc(String(bar))}% the list asks of ${x.prop ? 'a prop' : 'a game line'}` : ''}`
      // At +300 or longer the list leaves it off (2026-11-14): those went 0 of 6.
      + `${typeof k.offPrice === 'number' && am >= k.offPrice ? ` · ${esc(AM(k.offPrice))} or longer: the list leaves these off (0 of 6)` : ''}. Breaks even at ${esc(AM(need))}.`;
  }
  // How a side's price and the sharp line moved before the start (2026-10-29):
  // the chance its price needs and the fair chance, read by read, as steps (a
  // price holds until the next read moves it), out to now. Where the fair line
  // runs above the price's, the gap is the edge.
  const impPct = (am) => (am < 0 ? -am / (-am + 100) : 100 / (am + 100)) * 100;
  function priceSparkHtml(hist) {
    const pts = (Array.isArray(hist) ? hist : []).filter((p) => Array.isArray(p) && typeof p[1] === 'number' && typeof p[2] === 'number' && Date.parse(p[0]));
    if (pts.length < 2) return '';
    const W = 120, H = 30;
    // Out to now, and a little past the latest read, so a move on the read
    // just taken shows as a step rather than the line's edge.
    const t0 = Date.parse(pts[0][0]), tl = Date.parse(pts[pts.length - 1][0]);
    const tn = Math.max(Date.now(), tl + Math.max(60e3, (tl - t0) * 0.15));
    const ys = pts.flatMap((p) => [p[1], impPct(p[2])]);
    let lo = Math.min(...ys), hi = Math.max(...ys);
    if (hi - lo < 3) { const m = (hi + lo) / 2; lo = m - 1.5; hi = m + 1.5; }
    const x = (t) => ((t - t0) / (tn - t0) * (W - 4) + 2).toFixed(1);
    const y = (v) => (H - 3 - (v - lo) / (hi - lo) * (H - 6)).toFixed(1);
    const step = (f) => pts.map((p, i) => (i ? `H${x(Date.parse(p[0]))}V${y(f(p))}` : `M${x(t0)} ${y(f(p))}`)).join('') + `H${x(tn)}`;
    const a = pts[0], b = pts[pts.length - 1];
    // A swatch of each line's colour names it (2026-11-27, the PrizePicks payouts doc): the key was
    // only in the title, which a phone never shows.
    const key = (k) => `<i class="sp-key sp-key-${k}" aria-hidden="true"></i>`;
    const px = `${key('px')}price ` + (a[2] === b[2] ? `<b>${esc(AM(b[2]))}</b> throughout` : `opened <b>${esc(AM(a[2]))}</b> → <b>${esc(AM(b[2]))}</b> now`);
    const fair = `${key('fair')}fair ` + (a[1] === b[1] ? `<b>${b[1]}%</b>` : `${a[1]}% → <b>${b[1]}%</b>`);
    return `<span class="pk-spark" title="${esc(`${pts.length} reads since ${soccerKick(a[0])}: the gold line is the chance the price needs, the teal the sharp books' fair chance`)}">`
      + `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><path class="sp-px" d="${step((p) => impPct(p[2]))}"/><path class="sp-fair" d="${step((p) => p[1])}"/></svg>`
      + `<span class="bw-cush">${px} · ${fair}</span></span>`;
  }
  // How old a PrizePicks line on the card is (2026-10-31). The log reads it
  // when PrizePicks posts it and again inside 90 minutes of the start, and
  // lines move between: Kris Dunn's 5.5 assists, read at 6:20 PM, was 4.5 on
  // PrizePicks the next day, and Giannis' 12.5 rebounds 11.5. From three hours
  // old it says to check the app before building on it.
  function readAgeTag(x) {
    const t = Date.parse((x && x.readAt) || '');
    if (!isFinite(t)) return null;
    const h = (Date.now() - t) / 3600e3;
    const ago = h < 1 ? `${Math.max(1, Math.round(h * 60))} min ago` : `${Math.round(h)}h ago`;
    return h >= 3 ? { stale: true, text: `PP line read ${ago}: check the app` } : { stale: false, text: `PP line read ${ago}` };
  }
  // PrizePicks' line as its app shows it now (2026-11-01, the owner: Day'Ron
  // Sharpe read Under 8.5 here and 8 on PrizePicks). Rebounds and assists move
  // between reads, 26% and 20% of them from the first read to the pre-tip one;
  // none of 436 threes, blocks or steals did. The number is set on the leg and
  // the chance worked out at it, at once and with no odds credits. It stays on
  // this device until the game starts, or until a later read knows better. The
  // key is the leg's, so the NBA card and Picks share it.
  const PP_LINE_MARKETS = new Set(['reb', 'ast']);
  function ppLinesLoad() {
    const out = {};
    try {
      const saved = JSON.parse(localStorage.getItem(PP_LINE_STORE) || '{}');
      for (const [k, v] of Object.entries(saved || {})) if (v && typeof v.line === 'number' && Date.parse(v.commence) > Date.now()) out[k] = v;
    } catch (e) {}
    return out;
  }
  function ppLineOf(key, readAt) {
    const v = state.ppLines && state.ppLines[key];
    if (!v || typeof v.line !== 'number') return null;
    const t = Date.parse(readAt || '');
    return isFinite(t) && t > v.at ? null : v.line;
  }
  function ppLineSet(key, line, read, commence) {
    const next = { ...(state.ppLines || {}) };
    if (line == null || line === read) delete next[key];
    else next[key] = { line, at: Date.now(), commence };
    state.ppLines = next;
    try { localStorage.setItem(PP_LINE_STORE, JSON.stringify(next)); } catch (e) {}
    if (state.sport === 'nba') renderNba();
    if (state.sport === 'picks') renderPicks();
    // A starred leg is played at this number too: the render above re-offered it.
    const offered = LEG_OFFERS.get(key);
    if (state.slip[key] && offered) { state.slip = { ...state.slip, [key]: offered }; persistSlip(); renderSlip(); }
  }
  // The number the worker's own read gives at this line (model_under), where an
  // exact tie counts as a miss, so a set line and the next read agree: leaving
  // ties out showed Sharpe at 72% at 8 and the read 64.7%. The tie is shown
  // beside it, since at a whole number it takes the leg out of the entry.
  function ppChanceAt(line, proj, phi) {
    const below = nbCdf(Math.ceil(line) - 1, proj, phi), above = 1 - nbCdf(Math.floor(line), proj, phi);
    return { under: below * 100, over: above * 100, tie: Math.max(0, 1 - below - above) * 100 };
  }
  function nbaLegAtLine(x) {
    const line = ppLineOf(`nbapp:${x.game_id}:${x.player}:${x.market}`, x.close_at || x.first_at);
    if (line == null || line === x.point || !(x.proj > 0) || !(x.disp > 0)) return x;
    const c = ppChanceAt(line, x.proj, x.disp);
    // His season against the line was at the old number. The sharp chance is worked out again
    // at the new one from the sharp books' own lines (sharpAtLine), where the read has them.
    const sh = sharpAtLine(x.bookUnders, line, x.disp);
    return { ...x, point: line, model_under: r1(c.under), vsBook: x.book_line != null ? r1(line - x.book_line) : null,
      sharp_under: sh ? sh.under : null, sharp_src: sh ? sh.src : null, sharpMoved: !!sh, l10_n: 0, l10_under: 0, lineSet: { read: x.point, under: c.under, over: c.over, tie: c.tie } };
  }
  // The sharp books' chance of the under at a line PrizePicks moved to (2026-11-16, with the card
  // led by it): each sharp book's main line and no-vig chance there (book_unders), carried to the
  // new number along his own distribution, and the median of them -- as the worker prices
  // PrizePicks' line (nbaSharpUnder), from the lines the read kept. The worker's books, Pinnacle's
  // and FanDuel's with the exchanges (NBA_PROP_SHARP).
  const NBA_SHARP_BOOKS = ['fanduel', 'pinnacle', 'lowvig', 'betonlineag', 'novig', 'prophetx'];
  function sharpAtLine(bookUnders, line, phi) {
    let bu = bookUnders;
    if (typeof bu === 'string') { try { bu = JSON.parse(bu); } catch (e) { return null; } }
    if (!bu || typeof bu !== 'object' || typeof line !== 'number' || !(phi > 0)) return null;
    const below = (mu, b) => nbCdf(Math.ceil(b) - 1, mu, phi);                       // P(X < b)
    const under = (mu, b) => (Number.isInteger(b) ? below(mu, b) / (below(mu, b) + 1 - nbCdf(b, mu, phi)) : below(mu, b));
    const at = [], src = [];
    for (const bk of NBA_SHARP_BOOKS) {
      const v = bu[bk];
      if (!Array.isArray(v) || typeof v[0] !== 'number' || !(v[1] > 0 && v[1] < 100)) continue;
      const p = v[0], fair = v[1] / 100;
      let lo = 0.001, hi = Math.max(5, p * 4 + 5);                                     // under falls as the mean rises
      for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (under(mid, p) > fair) lo = mid; else hi = mid; }
      at.push(below((lo + hi) / 2, line));
      src.push(bk);
    }
    if (!at.length) return null;
    at.sort((a, b) => a - b);
    const m = at.length % 2 ? at[(at.length - 1) / 2] : (at[at.length / 2 - 1] + at[at.length / 2]) / 2;
    return { under: r1(m * 100), src: src.join(',') };
  }
  // On Picks a rebounds Less stands on its line sitting above the sharp books'
  // (PICK_KINDS.nba_reb_gap), so its chance stays the backtest's while that
  // holds; when it does not, the leg is off the entry and its number is the
  // model's, the backtest's being for the rule it just lost. Done twice, the same.
  function pickAtLine(x) {
    if (x.kind !== 'nba_reb_gap' || !x.spec || !x.spec.pp) return x;
    const read = x.spec.pp.line, line = ppLineOf(x.legId, x.readAt);
    if (line == null || line === read) return x;
    const main = typeof x.vsBook === 'number' ? r1(read - x.vsBook) : null;
    const gap = main == null ? null : r1(line - main);
    const c = x.proj > 0 && x.disp > 0 ? ppChanceAt(line, x.proj, x.disp) : null;
    const off = !(gap > 0);
    // His last games stay, read at the line set (trendAtLeg, step 3).
    return { ...x, title: x.title.replace(/ Under [\d.]+ /, ` Under ${line} `), vsBook: gap, sharp: null, modelP: c ? r1(c.under) : null,
      ...(off && c ? { p: r1(c.under) } : {}),
      spec: { ...x.spec, pp: { ...x.spec.pp, line } },
      lineSet: { read, main, off, under: c ? c.under : null, over: c ? c.over : null, tie: c ? c.tie : 0 } };
  }
  const ppPoolAtLines = (pool) => pool.map(pickAtLine).filter((x) => !(x.lineSet && x.lineSet.off));
  // The PrizePicks entry as the page shows it (2026-11-14, the owner's "yes build both"): a leg a
  // line you set took off, or one under way, gives its place to the next of the legs behind the
  // entry (ppBench, each of another game), so a 6-Flex stays six. whole: the entry the worker
  // priced, leg for leg. off: the legs your lines took off, for the note under the entry.
  function ppEntryLegs(d) {
    const now = Date.now(), all = d.ppPool || [], up = (x) => Date.parse(x.commence) > now;
    const atLines = all.map(pickAtLine);
    const off = atLines.filter((x) => x.lineSet && x.lineSet.off && up(x));
    const legs = ppPoolAtLines(all).filter(up);
    for (const b of ppPoolAtLines(d.ppBench || []).filter(up)) if (legs.length < all.length) legs.push(b);
    const whole = legs.length === all.length && legs.every((x, i) => x.legId === all[i].legId);
    return { legs, whole, off };
  }
  // The legs out of the entry because the line moved (2026-11-14): PrizePicks' moves (ppMoved,
  // from the worker's reads) and the lines you set. A leg taken at the old number is kept: the old
  // number is the one that landed.
  const PP_MOVED_WHY = {
    under: 'When PrizePicks lowered a rebounds or assists line (Oct 20-31), the Less at the old number landed 62% (66 of 106), at the new one 48% (43 of 89). PrizePicks keeps the number you took.',
    over: 'When PrizePicks raised a rebounds or assists line (Oct 20-31), the More at the old number landed 59% (77 of 131), at the new one 49% (57 of 116). PrizePicks keeps the number you took.',
  };
  function ppMovedHtml(moved, off) {
    const now = Date.now();
    const rows = (moved || []).filter((m) => Date.parse(m.commence) > now).map((m) => ({ ...m, by: 'pp' }))
      .concat((off || []).map((x) => ({ label: x.title.replace(/ (Under|Over) [\d.]+ /, ` $1 ${x.lineSet.read} `), side: 'under', from: x.lineSet.read,
        to: x.spec.pp.line, p: x.lineSet.under, by: 'you' })));
    if (!rows.length) return '';
    const li = rows.map((m) => {
      const k = String(m.label || '').match(/^(.*?) (Under|Over) [\d.]+ (.+)$/);
      if (!k) return '';
      const who = shortLeg(m.label).split(' ').slice(0, -2).join(' ') || k[1];
      return `<li title="${esc(PP_MOVED_WHY[m.side] || PP_MOVED_WHY.under)}"><b>${esc(who)}</b> ${m.side === 'over' ? 'More' : 'Less'} ${esc(String(m.from))} → ${esc(String(m.to))} ${esc(k[3])}`
        + `<span class="pk-lmv-x">${m.by === 'you' ? 'your line · ' : ''}${m.p != null ? `${pct0(m.p)} at ${esc(String(m.to))} · ` : ''}took ${esc(String(m.from))}? keep it</span></li>`;
    }).filter(Boolean).join('');
    return li ? `<div class="pk-lmv"><div class="pk-lmv-h">Out of the entry: the line moved</div><ul>${li}</ul></div>` : '';
  }
  // A rebounds or assists line read before any book had posted: from the first
  // read to the pre-tip one, 193 of 382 of those moved, and 45 of 617 once a
  // book was up (Oct 20-31). And how old the read is. Neither once a line is set.
  function ppLineTags(x) {
    if (x.lineSet || !PP_LINE_MARKETS.has(x.market)) return '';
    const ra = readAgeTag({ readAt: x.close_at || x.first_at });
    return (x.book_line == null ? ' <span class="tc-wait" title="Read before any book had posted: 193 of 382 of these moved before tip, against 45 of 617 with a book up">no book yet: half of these move</span>' : '')
      + (ra ? ` <span class="${ra.stale ? 'tc-wait' : 'pk-asof'}" title="PrizePicks moves lines between reads">${esc(ra.text)}</span>` : '');
  }
  function ppLineStepHtml(key, line, read, set, commence) {
    const btn = (d, sym, lab) => `<button type="button" class="sp-step" data-action="pp-line" data-key="${esc(key)}" data-line="${esc(String(line))}" data-read="${esc(String(read))}" data-commence="${esc(commence)}" data-d="${d}" aria-label="${lab}">${sym}</button>`;
    return `<span class="sp-line pp-line"><span class="sp-lbl">${set ? 'You set' : 'PP shows'}</span>${btn(-0.5, '−', 'Half a point lower')}<b class="pp-line-v">${esc(String(line))}</b>${btn(0.5, '+', 'Half a point higher')}`
      + (set ? `<button type="button" class="pp-line-reset" data-action="pp-line-reset" data-key="${esc(key)}">Back to ${esc(String(read))}</button>` : '')
      + '</span>'
      + (set && set.over != null ? `<span class="pp-line-read">Model at ${esc(String(line))}: Less ${pct0(set.under)} · More ${pct0(set.over)}${set.tie >= 0.5 ? ` · an exact ${esc(String(line))} voids the leg (${pct0(set.tie)})` : ''}</span>` : '');
  }
  // The report on the NBA tab (2026-11-01): only for a player it lists, since
  // "no injury listed" on every row says nothing a clean row does not. The NHL's and the NFL's
  // cards too (2026-11-29), in their own words.
  function nbaCardInjTag(x, sport = 'nba') {
    if (!x.inj || !x.inj.status) return '';
    const t = injuryTag({ ...x, sport });
    return ` <span class="tc-wait" title="${esc(t.title)}">${esc(t.text)}</span>`;
  }
  // ESPN's injury report on an NBA leg (2026-11-01): what it lists for him,
  // or that it lists nothing once his game's report has been read; on a
  // moneyline, who each side is missing. Before that, the old reminder. A
  // player it lists out is not sent.
  // A feed that has stopped (2026-11-04): the worker's feed_health, read from the tables, for this
  // tab's sport. Picks draws on all of them.
  const FEED_LEAGUE = { epl: 'the Premier League', laliga: 'La Liga', seriea: 'Serie A', bundesliga: 'the Bundesliga', mls: 'MLS', ucl: 'the Champions League', uel: 'the Europa League' };
  function feedWarnText(h, sport) {
    const names = { nba: 'NBA', nhl: 'NHL', nfl: 'NFL', soccer: 'Soccer' };
    const sports = (h && h.sports) || {}, out = [];
    for (const s of sport === 'picks' ? Object.keys(names) : [sport]) {
      const x = sports[s];
      if (!x || !x.warn || !names[s]) continue;
      const played = s === 'soccer' ? 'matches' : 'games';
      if (x.warn === 'quiet') {
        out.push(`No finished ${names[s]} ${played} found${x.finished ? ` since ${shortDay(x.finished)}` : ''}. Its records may be out of date.`);
        continue;
      }
      const where = FEED_LEAGUE[x.league] ? ` in ${FEED_LEAGUE[x.league]}` : '';
      out.push(`${names[s]} stats are behind${where}: ${x.saved ? `saved through ${shortDay(x.saved)}` : 'none saved lately'}, ${played} finished through ${shortDay(x.finished)}. Its records and Hot players may be out of date.`);
    }
    return out;
  }
  function renderFeedWarn() {
    const n = document.getElementById('feedWarn');
    if (!n) return;
    const lines = feedWarnText(state.feedHealth, state.sport);
    n.hidden = !lines.length;
    n.innerHTML = lines.map((t) => `<div>${esc(t)}</div>`).join('');
  }
  async function refreshFeedHealth() {
    try { state.feedHealth = await fetchJson('/api/feed-health'); renderFeedWarn(); } catch (e) { /* says nothing: the next read */ }
  }
  // The starter moves an NHL line more than anything. ESPN's names by the game's
  // order, and whether they are only expected (2026-11-04).
  function goalieNote(x) {
    if ((x.sport || (x.spec || {}).sport) !== 'nhl') return null;
    const g = x.goalies;
    if (!g && x.goaliesUnread) return null;
    if (!g) return { warn: true, text: 'check the goalie', title: 'ESPN has no starter listed for this game yet' };
    const last = (n) => String(n).split(' ').pop();
    return { warn: !g.confirmed, text: `${last(g.away)} @ ${last(g.home)}, ${g.confirmed ? 'confirmed' : 'expected'}`,
      title: g.confirmed ? "ESPN's confirmed starters" : "ESPN's expected starters, which can change until warm-ups" };
  }
  // A listed player's place on his team (2026-11-10, the owner's yes): "1st in assists", "2nd in
  // rebounds and blocks", "starter, 29 min", or "played 2 of 8" when he has missed most of the
  // season, which the books have had for weeks. Context only, never a reason for a side.
  const INJ_ROLE_WORD = { pts: 'points', reb: 'rebounds', ast: 'assists', threes: 'threes', blk: 'blocks', stl: 'steals' };
  function injRoleText(r) {
    if (!r) return '';
    if (r.gp != null && r.of) return `played ${r.gp} of ${r.of}`;
    if (r.r && Array.isArray(r.st) && r.st.length) return `${r.r === 1 ? '1st' : '2nd'} in ${r.st.map((s) => INJ_ROLE_WORD[s] || s).join(' and ')}`;
    if (r.min) return `starter, ${r.min} min`;
    return '';
  }
  // Soccer has no injury list (2026-11-29, the owner's "go with option 1 for soccer"): each club's
  // regulars missing from its posted eleven instead, the worker's socMissing. teams is [{ team, known,
  // out: [{ n, started, gk }] }]; known is false where too few of a club's matches are read to say.
  // On a Picks leg and on the Soccer tab's props card.
  const socMissWho = (p) => `${p.n} (${p.gk ? 'GK, ' : ''}${p.started} of last 5)`;
  function socMissTag(teams, at) {
    const t = Date.parse(at || '');
    const ago = isFinite(t) ? Math.max(1, Math.round((Date.now() - t) / 60000)) : null;
    const read = ago == null ? '' : ago < 60 ? ` Lineups read ${ago} min ago.` : ` Lineups read ${Math.round(ago / 60)}h ago.`;
    const miss = teams.filter((s) => s.known && s.out && s.out.length);
    const unknown = teams.filter((s) => !s.known).map((s) => s.team);
    const known = teams.filter((s) => s.known).map((s) => s.team);
    const few = unknown.length ? ` Too few of ${unknown.join(' and ')}’s matches are read to name regulars.` : '';
    if (miss.length) {
      const parts = miss.map((s) => `${s.team} not starting: ${s.out.slice(0, 3).map(socMissWho).join(', ')}${s.out.length > 3 ? ` +${s.out.length - 3}` : ''}`);
      const lines = miss.map((s) => `${s.team} not starting: ${s.out.map(socMissWho).join(', ')}`);
      return { warn: true, text: parts.join(' · '), parts,
        title: `${lines.join('. ')}. Regulars, who started 4 or 5 of their club’s last 5, not in ESPN’s posted eleven: injured, suspended, rested or on the bench, which the feed doesn’t say.${few}${read}` };
    }
    if (!known.length) return { warn: false, noRegulars: true, text: 'lineup out, no regulars on record', title: `ESPN’s elevens are posted.${few}${read}` };
    return { warn: false, text: unknown.length ? `${known.join(' and ')}: every regular starts` : 'every regular starts',
      title: `Everyone who started 4 or 5 of ${known.join(' and ')}’s last 5 is in ESPN’s posted eleven.${few}${read}` };
  }
  function injuryTag(x) {
    // The NFL's and the NHL's too (2026-11-29). Who on a moneyline may sit, by league: the NBA's
    // game-time decisions, the NHL's day-to-days, the NFL's questionables, its doubtfuls first and
    // marked (the worker's order).
    const maybe = { nba: 'GTD', nhl: 'day-to-day', nfl: 'questionable' };
    const sport = x.sport || (x.spec || {}).sport;
    // Soccer's regulars missing from the posted elevens; before they're up, says so. A leg in a league
    // the box scores don't cover comes with none, and has no tag.
    if (sport === 'soccer') {
      const s = x.inj;
      if (!s || !s.lineup) return null;
      if (!s.posted) return { warn: false, text: 'lineup not out yet', title: 'ESPN posts each side’s eleven about an hour before kickoff. The regulars not in it are named here then: those who started 4 or 5 of their club’s last 5.' };
      return socMissTag(s.teams || [], s.at);
    }
    if (!maybe[sport]) return null;
    const i = x.inj;
    // A tab's leg whose game report hasn't come with it says nothing, rather than "check" on every row.
    if (!i && x.injUnread) return null;
    if (!i) return { warn: true, text: 'check injuries', title: (x.spec || {}).market !== 'ml' ? "ESPN's report for his game has not been read yet" : 'Who is out on either side' };
    const t = Date.parse(i.at || '');
    const ago = isFinite(t) ? Math.max(1, Math.round((Date.now() - t) / 60000)) : null;
    const read = ago == null ? '' : ago < 60 ? `, read ${ago} min ago` : `, read ${Math.round(ago / 60)}h ago`;
    // A moneyline (2026-11-01): each side's outs and day-to-days, the picked side first.
    if (Array.isArray(i.teams)) {
      // Each player's place on his team beside his name (2026-11-10): the worker lists the ones
      // who matter most first, so the three shown are those.
      // The NFL's and the NHL's (2026-11-29): his position, and IR or doubtful where ESPN says so.
      const place = (p) => (p.role ? injRoleText(p.role) : [p.pos, p.s === 'Injured Reserve' ? 'IR' : p.s === 'Doubtful' ? 'doubtful' : ''].filter(Boolean).join(', '));
      const named = (p) => { const r = place(p); return r ? `${p.n} (${r})` : p.n; };
      const few = (l) => l.slice(0, 3).map(named).join(', ') + (l.length > 3 ? ` +${l.length - 3}` : '');
      const full = (l) => l.map((p) => { const r = (p.role ? [p.what, injRoleText(p.role)] : [place(p), p.what]).filter(Boolean).join('; '); return r ? `${p.n} (${r})` : p.n; }).join(', ');
      const parts = [], lines = [];
      for (const t of i.teams) {
        if (t.out.length) { parts.push(`${t.team} out: ${few(t.out)}`); lines.push(`${t.team} out: ${full(t.out)}`); }
        if (t.gtd.length) { parts.push(`${t.team} ${maybe[sport]}: ${few(t.gtd)}`); lines.push(`${t.team} ${maybe[sport]}: ${full(t.gtd)}`); }
      }
      if (!parts.length) return { warn: false, text: 'no injuries listed', title: `Neither side on ESPN's injury report${read}` };
      return { warn: true, text: parts.join(' · '), parts, title: `${lines.join('. ')}. ESPN's injury report${read}` };
    }
    if (!i.status) return { warn: false, text: 'no injury listed', title: `Not on ESPN's injury report${read}` };
    // ESPN's word, as a tag says it: the NBA's Day-To-Day is a game-time decision, the NHL's stays
    // day-to-day; injured reserve is IR.
    const s = i.status;
    const word = s === 'Day-To-Day' ? (sport === 'nba' ? 'GTD' : 'Day-to-day') : s === 'Injured Reserve' ? 'IR' : s === 'Suspension' ? 'Suspended' : /^out$/i.test(s) ? 'Out' : s;
    return { warn: true, text: `${word}${i.what ? ': ' + i.what : ''}`, title: `ESPN's injury report${read}` };
  }
  // A leg's run against its line, named when it is one (2026-10-29): five or
  // more games, seven in ten its way -- or three in ten or fewer, against it.
  function trendTag(t) {
    if (!t || !Array.isArray(t.vals) || t.vals.length < 5) return null;
    const r = t.hit / t.vals.length;
    if (r >= 0.7) return { good: true, text: `${t.side} in ${t.hit} of last ${t.vals.length}` };
    if (r <= 0.3) return { good: false, text: `${t.side} in only ${t.hit} of last ${t.vals.length}` };
    return null;
  }
  // A player leg's last games against its line (2026-10-29; boxes since that
  // evening, the owner's pick of three): a box a game, oldest first, its
  // number inside, the games that went the pick's way filled. Bar heights read
  // badly on the 0.5 and 1.5 lines most legs are -- a 0 was a stub, a 1 and a
  // 4 hard to tell apart. This season's games only, so early on there are
  // fewer than ten.
  // The clubs he played under the boxes (2026-12-12), where the trend has them; sport names the marks.
  function trendBarsHtml(t, sport) {
    if (!t || !Array.isArray(t.vals) || !t.vals.length || typeof t.line !== 'number') return '';
    const under = t.side !== 'over';
    const avg = Math.round(t.vals.reduce((a, v) => a + v, 0) / t.vals.length * 10) / 10;
    const boxes = t.vals.map((v) => `<i class="${(under ? v < t.line : v > t.line) ? 'h' : 'm'}">${esc(String(v))}</i>`).join('');
    return `<span class="pk-trend"><span class="tb-head dots"><span class="dots-in"><span><b class="${t.hit * 2 >= t.vals.length ? 'u' : 'o'}">${under ? 'under' : 'over'} ${esc(String(t.line))} in ${t.hit} of last ${t.vals.length}</b></span> <span><span class="dot">·</span> avg ${esc(String(avg))}</span></span></span>`
      + `<span class="tb-boxes" role="img" aria-label="${esc(`Last ${t.vals.length} games, oldest first: ${t.vals.join(', ')}; line ${t.line}`)}">${boxes}</span>`
      + oppRowHtml(trendOppsOf(t), sport, 'tb')
      + `<span class="tb-cap">oldest → latest</span></span>`;
  }
  // The clubs of the games a trend's boxes show (its last vals.length), null where it has none.
  function trendOppsOf(t) {
    const gs = trendGamesOf(t);
    const n = Array.isArray(t.vals) ? t.vals.length : 0;
    return n && gs.length >= n ? gs.slice(-n).map((e) => (e.c ? { o: e.o, c: e.c } : e.o)) : null;
  }
  // A leg's last games drawn as bars, with a row of hit rates over them (2026-11-30, the design
  // review's step 3): the last 5, 10 and 20, the season and tonight's opponent, each against the
  // break-even a leg at the entry size picked. The worker sends the season's games (t.g, oldest
  // first, [value, opponent, 'MM-DD']); a trend without them (the props cards' last ten) has its
  // values only. The boxes above stay as a setting (state.trendLook, "Squares").
  // The props cards' last ten (2026-12-08, the owner's "the teams played against under graph
  // history") bring the clubs beside the values, t.vo and t.vd, value for value: their last ten
  // only, so the rates over them stay L5 and L10, never Season.
  function trendGamesOf(t) {
    if (!t) return [];
    if (Array.isArray(t.g) && t.g.length) return t.g.filter((e) => Array.isArray(e) && typeof e[0] === 'number').map((e) => ({ v: e[0], o: e[1] || null, d: e[2] || null }));
    // vc (soccer, 2026-12-10): each club's ESPN id, which its crest is filed by; its code stays the word.
    const vo = Array.isArray(t.vo) ? t.vo : [], vd = Array.isArray(t.vd) ? t.vd : [], vc = Array.isArray(t.vc) ? t.vc : [];
    return Array.isArray(t.vals) ? t.vals.map((v, i) => ({ v, o: vo[i] || null, d: vd[i] || null, c: vc[i] || null })).filter((e) => typeof e.v === 'number') : [];
  }
  // The season's games as a trend at a line (the tab feeds' x.g): its last ten and their hits, as
  // the worker's trendOf makes it.
  function trendFromGames(g, line, side) {
    const t = { g, line, side: side === 'over' ? 'over' : 'under' };
    const vals = trendGamesOf(t).slice(-10).map((e) => e.v);
    if (!vals.length || typeof line !== 'number') return null;
    return { vals, line, side: t.side, hit: vals.filter((v) => (t.side === 'under' ? v < line : v > line)).length, g };
  }
  // A leg's trend at the line and side it shows: a line set on it moves the hits with it, so the
  // chart and the rates read against the number the card says.
  function trendAtLeg(x) {
    const t = x && (x.trend || (x.kind === 'soccer_pp' ? socLegTrend(x) : null));
    if (!t || !Array.isArray(t.vals) || typeof t.line !== 'number') return t || null;
    const pp = x.spec && x.spec.pp;
    const line = pp && typeof pp.line === 'number' ? pp.line : t.line;
    const sd = x.spec && String(x.spec.side || '').toLowerCase();
    const side = sd === 'over' || sd === 'under' ? sd : t.side;
    if (line === t.line && side === t.side) return t;
    return { ...t, line, side, hit: t.vals.filter((v) => (side === 'under' ? v < line : v > line)).length };
  }
  // The windows the row shows: L5, L10 and L20 where he has more games than that, the season, and
  // tonight's opponent where he has met them. With his last values only: L5 and the lot. A
  // quarterback's games are the passing-TD log's, only the weeks his line was read (Daniel Jones:
  // 6 of Weeks 3-12), so his box says Logged, never Season.
  // Home or Away (2026-12-05, team form): his games where he plays tonight, from his club's schedule
  // (legVenue). It takes L20's place, so a row stays six boxes with the Books one: at 390 px seven
  // squeeze "Season" past its box, and the season is most of his last twenty until January.
  function trendWindows(t, opp, logged, venue) {
    const gs = trendGamesOf(t);
    if (!gs.length || typeof t.line !== 'number') return [];
    const under = t.side !== 'over';
    const won = (e) => (under ? e.v < t.line : e.v > t.line);
    const win = (k, xs, title) => { const hit = xs.filter(won).length; return { k, n: xs.length, hit, rate: Math.round(hit / xs.length * 1000) / 10, title }; };
    const n = gs.length, season = Array.isArray(t.g) && t.g.length > 0;
    const games = (k) => `${k} game${k === 1 ? '' : 's'}`;
    const here = venue && season && !logged ? gs.filter((e) => venue.of(e) === (venue.home ? 1 : 0)) : [];
    const out = [];
    for (const w of [5, 10, 20]) if (n > w && (season || w === 5) && !(w === 20 && here.length)) out.push(win(`L${w}`, gs.slice(-w), `Last ${w} games`));
    out.push(!season ? win(`L${n}`, gs, `Last ${games(n)}`)
      : logged ? win('Logged', gs, `His ${games(n)} in the log, the weeks his line was read`) : win('Season', gs, `This season, ${games(n)}`));
    if (here.length) out.push(win(venue.home ? 'Home' : 'Away', here, `${venue.home ? 'At home' : 'On the road'} this season, ${games(here.length)}`));
    const vs = opp && season ? gs.filter((e) => e.o === opp) : [];
    if (vs.length) out.push(win(`v ${opp}`, vs, `Against ${opp} ${logged ? 'in the log' : 'this season'}, ${games(vs.length)}`));
    return out;
  }
  // A rate against the entry's break-even a leg, as the big % is colored (step 1): more than a
  // point over, within a point, more than a point short, the margin to a tenth as there (58.7
  // at a 57.7 bar is a point, not 1.0000000000000071). Plain on fewer than five games: four of
  // five is a coin's worth.
  function trendRateCls(rate, n) {
    if (n < 5) return 'thin';
    const d = Math.round((rate - (PP_BREAK_EVEN[state.entrySize] || PP_BREAK_EVEN[2])[1]) * 10) / 10;
    return d > 1 ? 'up' : d < -1 ? 'down' : 'even';
  }
  // The bars: his last ten, oldest first, teal where the game went the pick's way and coral where
  // it didn't, the line dashed across them, each game's number under its bar and the team he played
  // under that. Tonight's game is the dashed slot at the end. The scale tops out at the higher of
  // his best game and half again the line, so a 0.5 line sits low and a 0 is a stub.
  // Each team as its mark (2026-12-06, the owner's "show team logos and pictures on all stats", as
  // BettingPros' bars have them), over its code, which shows where a code has no mark.
  function trendChartHtml(t, opp, sport) {
    const gs = trendGamesOf(t).slice(-10);
    if (!gs.length || typeof t.line !== 'number') return '';
    const under = t.side !== 'over';
    const top = Math.max(1, t.line * 1.6, ...gs.map((e) => e.v));
    const linePct = Math.round(t.line / top * 1000) / 10;
    const day = (d) => { const m = /^(\d\d)-(\d\d)$/.exec(d || ''); return m ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[1]) - 1]} ${Number(m[2])}` : ''; };
    const anyOpp = gs.some((e) => e.o);
    const won = gs.map((e) => (under ? e.v < t.line : e.v > t.line));
    // Three rows of one width a column -- the bars, their numbers, the teams -- so the line spans
    // the bars and no more. Tonight's slot ends each row, where the teams he played are known and
    // so is tonight's.
    const next = anyOpp && !!opp;
    const plot = gs.map((e, i) => {
      const tip = [day(e.d), e.o ? `v ${e.o}` : ''].filter(Boolean).join(' ');
      return `<span class="lgm-c"${tip ? ` title="${esc(`${tip}: ${e.v}`)}"` : ''}><span class="lgm-bar ${won[i] ? 'h' : 'm'}" style="height:${Math.round(e.v / top * 1000) / 10}%"></span></span>`;
    }).join('') + (next ? `<span class="lgm-c lgm-next" title="${esc(`Tonight v ${opp}`)}"><span class="lgm-slot"></span></span>` : '');
    const vals = gs.map((e, i) => `<span class="lgm-c ${won[i] ? 'h' : 'm'}">${esc(String(e.v))}</span>`).join('') + (next ? '<span class="lgm-c"></span>' : '');
    // A soccer club by its ESPN id where the trend has one (e.c, tonight's t.ocid), its code the word.
    const mark = (code, cid) => (sport && cid && clubLogoPath(sport, cid) ? clubMarkHtml(sport, cid, undefined, code || undefined)
      : sport && code && clubLogoPath(sport, code) ? clubMarkHtml(sport, code) : esc(String(code || '').slice(0, 3)));
    const opps = !anyOpp ? '' : gs.map((e) => `<span class="lgm-c">${mark(e.o, e.c)}</span>`).join('') + (next ? `<span class="lgm-c lgm-tn">${mark(opp, t.ocid)}</span>` : '');
    const said = gs.map((e) => `${e.v}${e.o ? ` v ${e.o}` : ''}`).join(', ');
    return `<span class="lgm-bars" role="img" style="--lgm-n:${gs.length + (next ? 1 : 0)}" aria-label="${esc(`Last ${gs.length} games, oldest first: ${said}; line ${t.line}${next ? `; tonight v ${opp}` : ''}`)}">`
      + `<span class="lgm-plot" style="--lgm-line:${linePct}%">${plot}</span><span class="lgm-vals" aria-hidden="true">${vals}</span>`
      + (opps ? `<span class="lgm-opps" aria-hidden="true">${opps}</span>` : '') + '</span>';
  }
  // The whole block: the rates, a caption with his average and the line's key, then the bars; or,
  // set to Squares, the boxes as they were.
  function trendHtml(t, o = {}) {
    if (!t || !Array.isArray(t.vals) || !t.vals.length || typeof t.line !== 'number') return '';
    if (state.trendLook === 'squares') return trendBarsHtml(t, o.sport);
    const ws = trendWindows(t, o.opp, o.logged, o.venue);
    const gs = trendGamesOf(t).slice(-10);
    const avg = Math.round(gs.reduce((a, e) => a + e.v, 0) / gs.length * 10) / 10;
    const under = t.side !== 'over';
    // The books' chance of the same side at the same line, last (2026-12-05, the owner's "yes show
    // next to it"): what the market makes of what his games say, colored against the bar as they are.
    const bk = o.books && typeof o.books.p === 'number' ? o.books : null;
    const bkBox = bk ? `<span class="lgm-w lgm-bk ${trendRateCls(bk.p, 99)}" role="listitem" title="${esc(bk.title)}"><span class="lgm-wk">Books</span><b class="lgm-wr">${Math.round(bk.p)}%</b><span class="lgm-wn">${esc(bk.src)}</span></span>` : '';
    const row = `<span class="lgm-win${bk ? ' has-bk' : ''}" role="list" aria-label="${esc(`How often he went ${under ? 'under' : 'over'} ${t.line}`)}">${ws.map((w) => `<span class="lgm-w ${trendRateCls(w.rate, w.n)}" role="listitem" title="${esc(`${w.title}: ${under ? 'under' : 'over'} ${t.line} in ${w.hit}`)}"><span class="lgm-wk">${esc(w.k)}</span><b class="lgm-wr">${Math.round(w.rate)}%</b><span class="lgm-wn">${w.hit}/${w.n}</span></span>`).join('')}${bkBox}</span>`;
    // The rates in a sentence over them (2026-12-05, the owner's pick from BettingPros' "The Under hit
    // 10/15 in the last 15 games at a line of 22.5"): the games the bars show, with the books' chance
    // beside it, so a run reads against its price -- a run alone beat the price in no replay (Nov 1-3,
    // Nov 8). In the text's own colors: the boxes under it carry the verdict.
    const hits = gs.filter((e) => (under ? e.v < t.line : e.v > t.line)).length;
    const sideW = under ? 'Under' : 'Over', lineW = esc(String(t.line)), kind = o.logged ? ' logged' : '';
    const said = gs.length === 1 ? `The ${sideW} ${hits ? 'hit' : 'missed'} in the last${kind} game at ${lineW}`
      : `The ${sideW} hit <b>${hits} of the last ${gs.length}</b>${kind} games at ${lineW}`;
    const say = `<span class="lgm-say">${said}${bk ? ` <span class="lgm-say-bk">· ${bk.src === 'DK' ? 'DraftKings' : 'sharp books'} ${Math.round(bk.p)}%</span>` : ''}</span>`;
    // Without the teams he played there's no slot for tonight to show which end is latest: it says so.
    const order = gs.some((e) => e.o) ? '' : ', oldest first';
    const cap = `<span class="lgm-cap"><span>${esc(o.stat || (under ? 'Under' : 'Over'))}, last ${gs.length}${o.logged ? ' logged' : ''}${order} <span class="dot">·</span> avg ${esc(String(avg))}</span>`
      + `<span class="lgm-key"><i aria-hidden="true"></i>${esc(o.lineWord || 'PrizePicks')} ${esc(String(t.line))}</span></span>`;
    return `<span class="lgm">${say}${row}${cap}${trendChartHtml(t, o.opp, o.sport)}</span>`;
  }
  // Tonight's opponent of a player leg, by the code its season's games carry: the NBA's and the
  // NHL's from his team against the game's nicknames, the NFL's from the game's own codes.
  function legOppCode(x) {
    const s = (x && x.spec) || {};
    const sport = s.sport || (x && x.sport);
    const team = s.team || (x && x.team);
    if (!team) return null;
    if (sport === 'soccer') return s.opp || null;     // a soccer prop's leg names its opponent (2026-12-10)
    if (sport === 'nfl') {
      const m = /^([A-Z]{2,4}) @ ([A-Z]{2,4})\|/.exec(String(s.gamePk || ''));
      return m ? (m[1] === team ? m[2] : m[2] === team ? m[1] : null) : null;
    }
    const codes = sport === 'nhl' ? NHL_CODE_NICK : sport === 'nba' ? NBA_CODE_NICK : null;
    if (!codes || !codes[team]) return null;
    const [away, home] = String((x && (x.game || x.sub)) || '').split(' · ')[0].split(' @ ').map((n) => String(n || '').trim().split(/\s+/).pop());
    const other = codes[team] === home ? away : codes[team] === away ? home : null;
    return other ? Object.keys(codes).find((k) => codes[k] === other) || null : null;
  }
  // The stat a leg is on, for the chart's caption: "Rebounds", "Assists", "Passing TDs".
  function legStatWord(x) {
    const s = (x && x.spec) || {};
    const st = PROP_STATS[s.sport || (x && x.sport)];
    return s.market === 'pass_tds' ? 'Passing TDs' : st && st[s.market] ? st[s.market][0] : '';
  }
  // A Picks or tab leg's block, at its line, against tonight's opponent. Its Books box (2026-12-05):
  // the books' chance of the leg's side at its line -- the sharp books' de-vigged where they priced it
  // (an NBA leg's sharp, a passing-TD under's chance), else DraftKings' own, its two prices
  // de-vigged, where its line is the one shown. None on a moneyline, or where neither is at the line.
  const legTrendHtml = (x) => {
    const s = (x && x.spec) || {}, line = s.pp && typeof s.pp.line === 'number' ? s.pp.line : null;
    const o = x && Array.isArray(x.dkOu) ? x.dkOu : null;
    const imp = (a) => (a > 0 ? 100 / (a + 100) : -a / (-a + 100));
    const books = !x || line == null ? null
      : typeof x.sharp === 'number' ? { p: x.sharp, src: 'sharp', title: "The sharp books' chance at this line, de-vigged" }
      : x.kind === 'nfl_ptd' && typeof x.p === 'number' ? { p: x.p, src: 'sharp', title: "The sharp books' chance at this line, de-vigged" }
      : o && o[0] === line && typeof o[1] === 'number' && typeof o[2] === 'number'
        ? { p: Math.round(imp(s.side === 'Over' ? o[1] : o[2]) / (imp(o[1]) + imp(o[2])) * 1000) / 10, src: 'DK', title: `DraftKings' chance at ${line}, its two prices de-vigged` }
        : null;
    return trendHtml(trendAtLeg(x), { stat: legStatWord(x), opp: legOppCode(x), sport: s.sport || (x && x.sport), lineWord: x && x.lineSet ? 'Your line' : 'PrizePicks',
      logged: !!(x && x.spec && x.spec.market === 'pass_tds'), books, venue: legVenue(x) });
  };
  // ---- Team form (2026-12-05, the owner: "yes build team form") ------------------------------------
  // Each club's season beside a moneyline, as Statz.ai lays a matchup out: the record and the run
  // it's on, its last five with the scores, its record at home or on the road, the rest before the
  // game and the season's meetings. From /api/team-form (ESPN's team schedules, free), a league's
  // every club, read with its tab or Picks. Context, not in the chance: the Nov 8 replay found team
  // scoring and defence added nothing to the books'. Counted from the games before the one shown,
  // so a card says the same before the game as after it.
  // Soccer from 2026-12-10 (the owner's "Soccer clubs"): the clubs playing in the next two days, by
  // ESPN's id, from each one's all-competitions schedule (socFormRoute).
  const TEAM_FORM_SPORTS = ['nba', 'nhl', 'nfl', 'soccer'];
  const TEAM_FORM_TTL = 15 * 60e3;
  // A league's clubs, read at most every quarter hour (the route's own cache is as long: its injuries
  // move faster than its records). True when
  // a new read came in, for the caller to redraw.
  async function teamFormFetch(sport) {
    if (!TEAM_FORM_SPORTS.includes(sport)) return false;
    const at = state.teamFormAt && state.teamFormAt[sport];
    if (at && Date.now() - at < TEAM_FORM_TTL) return false;
    state.teamFormAt = { ...(state.teamFormAt || {}), [sport]: Date.now() };
    const d = await fetchJson(`/api/team-form?sport=${sport}`).catch(() => null);
    // Only the sport asked for: on Dec 5 the edge cache answered every ?sport= with the NBA's
    // (the route wasn't keyed by its query), and NHL codes like BOS and DAL found NBA clubs.
    if (!d || d.sport !== sport || !d.teams || !Object.keys(d.teams).length) return false;
    state.teamForm = { ...(state.teamForm || {}), [sport]: d };
    return true;
  }
  // A club by any of its names: ESPN's code, the NHL's own (LAK, which ESPN calls LA), a nickname or
  // the full name (the odds feed's "Los Angeles Clippers", ESPN's "LA Clippers"): by the last word,
  // which no two clubs of a league share. Null for one the read doesn't have.
  const tfKey = (s) => String(s || '').trim().split(/\s+/).pop().toLowerCase();
  function teamFormClub(sport, name) {
    const d = state.teamForm && state.teamForm[sport];
    if (!d || !d.teams || !name) return null;
    if (d.teams[name]) return { code: name, ...d.teams[name] };
    if (sport === 'soccer') return null;          // by ESPN's id alone: names repeat across leagues
    const nick = (sport === 'nhl' ? NHL_CODE_NICK : sport === 'nba' ? NBA_CODE_NICK : NFL_CODE_NICK)[name] || name;
    const code = Object.keys(d.teams).find((k) => tfKey(d.teams[k].name) === tfKey(nick));
    return code ? { code, ...d.teams[code] } : null;
  }
  // A club's form before a game starting at t (pure): its record from the games it played before
  // it (the NHL's W-L-OT, an NFL tie as a third number), the run it's on (an overtime loss counts
  // as a loss), its last five newest first, its record where it plays this one, the days since its
  // last game and its meetings with opp this season. games: [start, other club, 1 at home, its
  // score, theirs, 1 past regulation].
  function teamFormLine(club, sport, t, opp) {
    const before = (club.games || []).filter((g) => Date.parse(g[0]) < t - 3600e3);
    const played = before.filter((g) => typeof g[3] === 'number' && typeof g[4] === 'number');
    // Soccer's draw is a D and its record W-D-L, as the tables print it (2026-12-10).
    const res = (g) => (g[3] > g[4] ? 'W' : g[3] === g[4] ? (sport === 'soccer' ? 'D' : 'T') : sport === 'nhl' && g[5] ? 'OT' : 'L');
    const rec = (gs) => { const n = { W: 0, L: 0, OT: 0, T: 0, D: 0 }; for (const g of gs) n[res(g)]++;
      return sport === 'soccer' ? `${n.W}-${n.D}-${n.L}` : sport === 'nhl' ? `${n.W}-${n.L}-${n.OT}` : `${n.W}-${n.L}${n.T ? `-${n.T}` : ''}`; };
    const way = (g) => (res(g) === 'OT' ? 'L' : res(g));
    let run = '';
    if (played.length) {
      const k = way(played[played.length - 1]);
      let n = 0;
      for (let i = played.length - 1; i >= 0 && way(played[i]) === k; i--) n++;
      run = `${k}${n}`;
    }
    const game = (club.games || []).find((g) => Math.abs(Date.parse(g[0]) - t) < 12 * 3600e3);
    const home = game ? game[2] === 1 : null;
    const prev = before.length ? before[before.length - 1] : null;
    const days = prev ? Math.round((Date.parse(ptDayOf(t)) - Date.parse(ptDayOf(Date.parse(prev[0])))) / 86400e3) : null;
    // oc: the other club's code for the words (a soccer club is keyed by its id).
    const show = (g) => ({ r: res(g), s: `${g[3]}-${g[4]}`, o: g[1], oc: (club.abs && club.abs[g[1]]) || g[1], h: g[2] === 1, d: g[0], ot: g[5] === 1 });
    // Points (the NHL's goals) for and against a game, the season's and the last five's
    // (2026-12-06, the owner's "yes, add both after the NFL build").
    const avg = (gs, i) => (gs.length ? gs.reduce((s, g) => s + g[i], 0) / gs.length : null), l5 = played.slice(-5);
    return { rec: rec(played), n: played.length, run, last5: l5.slice().reverse().map(show), home,
      at: home == null ? null : rec(played.filter((g) => g[2] === (home ? 1 : 0))), days, h2h: opp ? played.filter((g) => g[1] === opp).map(show) : [],
      pf: avg(played, 3), pa: avg(played, 4), pf5: avg(l5, 3), pa5: avg(l5, 4) };
  }
  // The last six meetings of A and H before a game (pure, 2026-12-06, the owner's "yes, add both
  // after the NFL build"): this season's (h2h, A's side, as teamFormLine gives them) and last
  // season's from the read's prev ([start, away, home, away's score, home's, past regulation, a
  // playoff game]), newest first, in h2h's shape with last: true and po on last season's. Null
  // when the read has no last season (the block then says this season's alone).
  function teamFormMeets(sport, A, H, h2h) {
    const p = state.teamForm && state.teamForm[sport] && state.teamForm[sport].prev;
    if (!p || !Array.isArray(p.games)) return null;
    const old = p.games.filter((g) => (g[1] === A.code && g[2] === H.code) || (g[1] === H.code && g[2] === A.code)).map((g) => {
      const h = g[2] === A.code, us = h ? g[4] : g[3], them = h ? g[3] : g[4];
      return { r: us > them ? 'W' : us === them ? (sport === 'soccer' ? 'D' : 'T') : sport === 'nhl' && g[5] ? 'OT' : 'L', s: `${us}-${them}`, o: H.code, h, d: g[0], ot: g[5] === 1, po: g[6] === 1, last: true };
    });
    return [...(h2h || []), ...old].sort((x, y) => Date.parse(y.d) - Date.parse(x.d)).slice(0, 6);
  }
  // Rest as each sport says it: the NBA's and the NHL's days off, a back-to-back flagged; the NFL's
  // week, short (a Thursday game) or off a bye.
  function teamRestText(sport, d) {
    if (d == null || d < 1) return null;
    if (sport === 'nfl') return d >= 13 ? 'Off a bye' : d <= 5 ? `Short week, ${d} days` : `${d} days`;
    return d === 1 ? 'Back-to-back' : `${d - 1} day${d === 2 ? '' : 's'} off`;
  }
  // The block: a column a club, the away side first as the game is written, a row a fact; then the
  // season's meetings, and each side's injuries where they're known (injOf: a function for
  // injuryTag's teams, asked once there's a block to put them in).
  // short: Record and Last 5 alone, no meetings (a folded card's wide-screen block, 2026-12-08).
  function teamFormHtml(sport, away, home, t, injOf, short) {
    if (!state.teamForm || !TEAM_FORM_SPORTS.includes(sport)) return '';
    const A = teamFormClub(sport, away), H = teamFormClub(sport, home);
    if (!A || !H || !Number.isFinite(t)) return '';
    const a = teamFormLine(A, sport, t, H.code), h = teamFormLine(H, sport, t, A.code);
    if (!a.n && !h.n) return '';
    // A price row's injuries: Picks' moneyline leg's where it has one, else each club's from the read.
    // An open moneyline card passes none: its tags above already say them.
    const inj = typeof injOf === 'function' ? (injOf() || teamFormInjOf(sport, A, H, t)) : null;
    const nm = (c) => (sport === 'soccer' ? c.short || c.name : sport === 'nhl' ? nhlNick(c.name) : nbaNick(c.name)) || c.code;
    const day = (iso) => { const d = new Date(Date.parse(iso)); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'America/Los_Angeles' }); };
    // Each club's mark (2026-12-06, the owner's "show team logos and pictures on all stats"): over
    // its column, and in place of each Last 5 opponent's code. On a phone a column is ~130px: the mark
    // and the code side by side ran into the next column, so the code (tf-oc) stays for screen
    // readers and the hover title, and shows only where there is no mark or it fails.
    const games = (f) => (f.last5.length ? f.last5.map((g) => `<span class="tf-g" title="${esc(day(g.d))} ${g.h ? 'v' : '@'} ${esc(g.oc || g.o)}"><i class="tf-r tf-${g.r === 'W' ? 'w' : g.r === 'T' || g.r === 'D' ? 't' : 'l'}">${g.r}</i> ${esc(g.s)} <span class="tf-o">${g.h ? 'v' : '@'}${clubLogoPath(sport, g.o) ? clubMarkHtml(sport, g.o, undefined, g.oc) : ''}<span class="tf-oc">${esc(g.oc || g.o)}</span></span></span>`).join('') : '—');
    const rest = (f) => { const r = teamRestText(sport, f.days); return r ? `<span class="${r === 'Back-to-back' || /^Short/.test(r) ? 'tf-b2b' : ''}">${esc(r)}</span>` : '—'; };
    const row = (k, fa, fh, cls = '') => `<tr${cls ? ` class="${cls}"` : ''}><th scope="row">${k}</th><td>${fa}</td><td>${fh}</td></tr>`;
    const rec = (f) => `${esc(f.rec)}${f.run ? ` <span class="tf-run tf-${f.run[0] === 'W' ? 'w' : f.run[0] === 'D' ? 't' : 'l'}">${esc(f.run)}</span>` : ''}`;
    const at = (f) => (f.at == null ? '—' : `${f.home ? 'Home' : 'Road'} ${esc(f.at)}`);
    // Each side's outs and doubtfuls as its leg's injury read has them.
    const sideInj = (c) => (Array.isArray(inj) ? inj.find((x) => tfKey(x.team) === tfKey(c.name)) : null);
    const injCell = (c) => { const x = sideInj(c); if (!x) return '—'; const l = [...(x.out || []).map((p) => p.n), ...(x.gtd || []).map((p) => `${p.n} (?)`)]; return l.length ? esc(l.slice(0, 4).join(', ') + (l.length > 4 ? ` +${l.length - 4}` : '')) : 'None listed'; };
    // Each meeting as who won and where ("Pistons won 121-113 at home"), not "at Pistons", which
    // read oddly when the home side won. The score is the winner's first; a tie says so.
    const lead = (gs) => { const w = gs.filter((g) => g.r === 'W').length, tie = gs.filter((g) => g.r === 'T' || g.r === 'D').length, l = gs.length - w - tie;
      return (w === l ? `Even ${w}-${l}` : w > l ? `${nm(A)} ${w}-${l}` : `${nm(H)} ${l}-${w}`) + (tie ? `-${tie}` : ''); };
    // A score never breaks at its hyphen ("121-" / "113").
    const sc = (s) => `<span class="tf-s">${esc(s)}</span>`;
    // Last season's with its year ("Apr 25, 2026") and a playoff game marked.
    const when = (g) => esc(g.last ? new Date(Date.parse(g.d)).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/Los_Angeles' }) : day(g.d)) + (g.po ? ' (playoffs)' : '');
    // A soccer draw "drew", one settled on penalties said so (2026-12-10).
    const what = (g) => { if (g.r === 'T') return `tied ${sc(g.s)}`;
      if (g.r === 'D') return `drew ${sc(g.s)}${g.ot ? ', penalties after' : ''}`;
      const aWon = g.r === 'W', winHome = aWon ? g.h : !g.h;
      return `${esc(aWon ? nm(A) : nm(H))} won ${sc(aWon ? g.s : g.s.split('-').reverse().join('-'))} ${winHome ? 'at home' : 'on the road'}${g.ot ? ' in OT' : ''}`; };
    const one = (g) => `${when(g)}: ${what(g)}`;
    // The last six, this season's and last season's, newest first (teamFormMeets), once the read
    // has last season; this season's alone, oldest first, until it does.
    const six = teamFormMeets(sport, A, H, a.h2h);
    const met = six
      ? (() => { if (!six.length) return 'No meeting this season or last.';
        if (six.length === 1) return `Last meeting, ${when(six[0])}: ${what(six[0])}.`;
        const cur = six.filter((g) => !g.last);
        const note = !cur.length ? ', all last season' : cur.length === six.length ? ', all this season' : `; this season, ${esc(lead(cur).replace(/^Even/, 'even'))}`;
        return `Last ${six.length} meetings: <b>${esc(lead(six))}</b>${note}. ${six.map(one).join('; ')}.`; })()
      : a.h2h.length ? `This season: <b>${esc(lead(a.h2h))}</b>. ${a.h2h.map(one).join('; ')}.` : 'No meeting yet this season.';
    // Points (the NHL's goals) a game, the season's and the last five's.
    const dp = sport === 'nhl' ? 2 : 1;
    const per = (v, v5) => (v == null ? '—' : `${v.toFixed(dp)}${v5 != null ? ` <span class="tf-l5v">· L5 ${v5.toFixed(dp)}</span>` : ''}`);
    if (short) return `<div class="tf-wrap tf-short"><table class="tf"><caption>Team form</caption>`
      + `<thead><tr><td></td>${[A, H].map((c) => `<th scope="col">${clubLogoPath(sport, c.code) ? clubMarkHtml(sport, c.code, undefined, c.ab) : ''}<span class="tf-nm">${esc(nm(c))}</span></th>`).join('')}</tr></thead><tbody>`
      + row('Record', rec(a), rec(h)) + row('Last 5', games(a), games(h), 'tf-l5') + '</tbody></table></div>';
    return `<div class="tf-wrap"><table class="tf"><caption>Team form</caption>`
      + `<thead><tr><td></td>${[A, H].map((c) => `<th scope="col">${clubLogoPath(sport, c.code) ? clubMarkHtml(sport, c.code, undefined, c.ab) : ''}<span class="tf-nm">${esc(nm(c))}</span></th>`).join('')}</tr></thead><tbody>`
      + row('Record', rec(a), rec(h))
      + row('Venue', at(a), at(h))
      + row('Rest', rest(a), rest(h))
      + row('Scored', per(a.pf, a.pf5), per(h.pf, h.pf5), 'tf-pts')
      + row('Allowed', per(a.pa, a.pa5), per(h.pa, h.pa5), 'tf-pts')
      + row('Last 5', games(a), games(h), 'tf-l5')
      + (Array.isArray(inj) && inj.length ? row('Injuries', injCell(A), injCell(H), 'tf-inj') : '')
      + `</tbody></table><p class="tf-met">${met}</p></div>`;
  }
  // A game's injuries as Picks' moneyline legs for it carry them (injuryTag's teams), for an opened
  // price row's form block. Null for a game Picks has no moneyline from: the row says nothing then.
  function mlGameInj(sport, gamePk) {
    const pk = state.picks;
    if (!pk || pk.error || gamePk == null) return null;
    const x = [...(pk.legs || []), ...(pk.mlPool || [])].find((l) => l.kind === `${sport}_ml` && l.spec && String(l.spec.gamePk) === String(gamePk) && l.inj && Array.isArray(l.inj.teams));
    return x ? x.inj.teams : null;
  }
  // Each side's injuries from the team-form read (2026-12-05, the owner's "injuries on every game"),
  // for a price row Picks has no moneyline from. The NFL's and the NHL's come from the league's whole
  // list, so a club it doesn't name has nobody listed; the NBA's from each game's own report, so a game
  // without one is unknown. Null when neither side is known: the row says nothing then.
  function teamFormInjOf(sport, A, H, t) {
    const r = state.teamForm && state.teamForm[sport] && state.teamForm[sport].inj;
    if (!r || !Array.isArray(r.teams)) return null;
    // An NBA list is one game's (x.t its start): the row's own game's, its start within 12 hours of
    // the row's (the odds feed's and ESPN's differ by minutes; a back-to-back's nights by a day), so
    // the second night reads its own report, not the first night's (2026-12-05).
    const mine = (x) => r.league || (Number.isFinite(t) && Math.abs(Date.parse(x.t) - t) < 12 * 3600e3);
    const of = (c) => r.teams.find((x) => tfKey(x.team) === tfKey(c.name) && mine(x)) || (r.league ? { team: c.name, out: [], gtd: [] } : null);
    const l = [of(A), of(H)].filter(Boolean);
    return l.length ? l : null;
  }
  // Where a player leg's games were played (2026-12-05): his club's schedule says which were at
  // home, matched by the club he played and the day. His log's day is the game's local one, ESPN's
  // start UTC, so the start's Pacific day and its Eastern one (five hours back: no game starts in
  // the hour DST moves) -- not a day either side, which lost the NHL's home-and-home pairs on
  // consecutive nights. Tonight's from the same schedule. Null without his club's read, or for the
  // NFL (the passing-TD log's weeks only).
  function legVenue(x) {
    if (!state.teamForm) return null;
    const s = (x && x.spec) || {}, sport = s.sport || (x && x.sport);
    if (sport !== 'nba' && sport !== 'nhl') return null;
    const club = s.team ? teamFormClub(sport, s.team) : null;
    const t = Date.parse((x && x.commence) || '');
    const game = club && Number.isFinite(t) ? club.games.find((g) => Math.abs(Date.parse(g[0]) - t) < 12 * 3600e3) : null;
    if (!game) return null;
    const at = new Map();
    for (const g of club.games) {
      if (typeof g[3] !== 'number') continue;
      const ms = Date.parse(g[0]);
      for (const k of new Set([ptDayOf(ms).slice(5), new Date(ms - 5 * 3600e3).toISOString().slice(5, 10)].map((d) => `${g[1]}|${d}`))) at.set(k, at.has(k) && at.get(k) !== g[2] ? null : g[2]);
    }
    const codes = new Map();
    const espn = (o) => { if (!codes.has(o)) { const c = teamFormClub(sport, o); codes.set(o, c ? c.code : null); } return codes.get(o); };
    return { home: game[2] === 1, of: (e) => { const o = e && e.o ? espn(e.o) : null; const v = o && e.d ? at.get(`${o}|${e.d}`) : undefined; return v === 0 || v === 1 ? v : null; } };
  }
  // Bets with an edge (2026-10-27): prices that beat the sharp line, from the
  // worker's evBets -- best edge first, each with its quarter-Kelly stake and
  // the price it breaks even at, and how old its price is.
  function evBetsHtml(d) {
    const bets = (d && d.evBets || []).filter((b) => Date.parse(b.commence) > Date.now());
    const raw = bets.reduce((s, b) => s + (b.stake || 0), 0);
    // The day's bets together take no more than the daily cap (2026-10-28):
    // past it, each stake is scaled down by the same share.
    const cap = (state.bank && state.bank.cap) || 5;
    const scale = raw > cap ? cap / raw : 1;
    const stakeOf = (b) => Math.round((b.stake || 0) * scale * 100) / 100;
    const total = scale < 1 ? cap : Math.round(raw * 100) / 100;
    // Folded on a phone (2026-11-24, the owner's yes): on the Nov 23 phone check Picks' reference
    // cards ran screens past the legs. Open wider; one tap either way, and the redraws keep it as
    // the reader left it (renderPicks' data-keep). The line under the title shows only folded.
    const wide = typeof window === 'undefined' || window.innerWidth > 640;
    const head = `<summary class="tc-head"><span class="tc-title">Bets with an edge</span>${bets.length ? `<span class="tc-rec">¼ Kelly total <b>${esc(stakeTxt(total))}</b></span>` : ''}`
      // DraftKings only (2026-11-27, the owner's call): the worker prices each side at DraftKings'
      // own number and leaves out what DraftKings does not quote.
      + `<span class="pk-fold-k">${bets.length ? `${bets.length} bet${bets.length === 1 ? '' : 's'} at DraftKings` : 'None right now'}, and Check a price</span></summary>`
      + `<div class="tc-sub">At DraftKings: its prices that beat the sharp line (Pinnacle's where it quotes) by 1.5%+ on game lines, 3%+ on props${d && d.kelly && d.kelly.offPrice ? `, shorter than ${esc(AM(d.kelly.offPrice))}` : ''}. A quarter of Kelly's stake, as a share of your bankroll. Prices are the last read: check DraftKings before you bet.</div>`
      + (scale < 1 ? `<div class="tc-sub pk-capped">Held to your ${esc(String(cap))}% daily cap: each stake is ${Math.round(scale * 100)}% of its Kelly.</div>` : '');
    // Each bet's face (2026-12-06, the owner's "show team logos and pictures on all stats"): the
    // worker's, else initials (a soccer side, a fighter, a total), so the rows line up.
    const betFace = (b) => faceHtml(b.face, b.label) ||avatarHtml({ sport: b.sport, name: String(b.label || '').replace(/ (ML|goals)$/, ''), isTeam: b.market === 'ml' || b.market === 'totals' });
    const list = bets.length ? `<ol class="tc-legs pk-ev-list">${bets.map((b) => `<li><div class="tc-leg has-hs">${betFace(b)}`
      + `<span class="tc-l1"><b>${esc(b.label)}</b><span class="tc-p pk-ev-up">+${esc(String(b.ev))}%</span></span>`
      + `<span class="tc-l2"><span><span class="pk-sport">${esc(PICK_SPORT[b.sport] || b.sport)}</span> · ${esc(b.sub)} · <span class="pk-when">${esc(soccerKick(b.commence))}</span></span></span>`
      // The boards' own book names (2026-10-28): "betmgm" printed as it came.
      // At +200 or longer the stake is halved, an eighth of Kelly (2026-11-01).
      + `<span class="tc-book">${esc(AM(b.price))} ${esc(bkLabel(b.book))} · fair ${esc(pct0(b.fair))} (${esc(AM(b.betAt))}) · <span class="pk-edge up">${b.longHalf ? '⅛' : '¼'} Kelly ${esc(stakeTxt(stakeOf(b)))}${b.capped ? ' (cap)' : ''}${b.longHalf ? ' (half: +200 or longer)' : ''}</span>`
      + `${b.asOf ? ` · <span class="pk-asof">priced ${esc(soccerKick(b.asOf))}</span>` : ''}</span>`
      + priceSparkHtml(b.hist) + betLinkHtml(legLink(b)) + booksHtml(b.books)
      + `</div></li>`).join('')}</ol>`
      : '<div class="tc-wait-note">No DraftKings price beats the sharp line by enough right now. The board reads prices every 5 minutes; a bet shows here once one clears.</div>';
    return `<details class="nba-pp pk-card pk-ev-card pk-fold" data-keep="ev"${wide ? ' open' : ''}>${head}${list}${edgeRecordHtml(d && d.edgeRecord)}${priceCheckHtml(d)}</details>`;
  }
  // The edge bets' own record (2026-10-28): won and lost, units, and how many
  // beat the closing line.
  // At DraftKings from Nov 27 (the owner's call), and the bets before at the best book's price, Oct
  // 28 to Nov 27, on a line of their own: the two are different bets.
  function edgeRecordHtml(r) {
    if (!r) return '';
    const u = (v) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}u`;
    const line = (x) => `<b>${x.hit} of ${x.n}</b> won · ${u(x.units)} at 1 unit each`
      + (x.clv && x.clv.n ? ` · beat the closing line <b>${x.clv.beat} of ${x.clv.n}</b> (average ${x.clv.avg > 0 ? '+' : ''}${x.clv.avg}%)` : '');
    const some = (x) => !!x && (x.n || (x.clv && x.clv.n));
    const dk = r.book === 'draftkings';
    const b = r.before;
    return (some(r) ? `<div class="tc-sub pk-record">${dk ? 'At DraftKings since' : 'These bets since'} ${esc(shortDay(r.since))}: ${line(r)}</div>`
      : `<div class="tc-sub pk-record">${dk ? `At DraftKings from ${esc(shortDay(r.bookFrom))}` : 'Logged from Oct 28'}: each bet as first shown, its closing price, and how it went.${dk ? ' None graded yet.' : ''}</div>`)
      + (some(b) ? `<div class="tc-sub pk-record">Before, at the best book's price, ${esc(shortDay(b.since))} to ${esc(shortDay(b.until))}: ${line(b)}</div>` : '')
      // The long shots left off (2026-11-14, the owner's "do both"): +300 or longer went 0 of 6 on
      // the card. Logged still, so their own line says whether they come back.
      + (r.offCard && r.offCard.price ? `<div class="tc-sub pk-record">${esc(AM(r.offCard.price))} or longer: left off since ${esc(shortDay(r.offCard.from))}, 0 of 6 before`
        + (r.offCard.n ? ` · since then <b>${r.offCard.hit} of ${r.offCard.n}</b> · ${u(r.offCard.units)} at 1 unit each` : ' · still logged, to see if they come back') + '</div>' : '');
  }
  function applySportChrome(sport) {
    // Anything that is not the MLB board hides the MLB-only chrome. Written as
    // "not mlb" rather than "is nfl" so a third sport cannot inherit the batter
    // board's CLV chip and nav links by default.
    const away = sport !== 'mlb';
    document.title = DOC_TITLE[sport] || DOC_TITLE.mlb;
    document.querySelectorAll('.nav-links a').forEach((a) => {
      const href = a.getAttribute('href');
      if (MLB_ONLY_NAV.includes(href)) a.hidden = away;
    });
    // The live-now link manages its own hidden flag (renderLiveNow), for every
    // sport since 2026-10-23.
  }

  // -------------------------------------------------------------------------
  // NBA — moneylines (2026-10-04)
  // -------------------------------------------------------------------------
  // The same shape as the soccer board, two-way: the sharp books' fair line
  // against the best executable price, one row a game, a star for the side the
  // sharp books favour and both sides in the breakdown. Prices are the last
  // capture's (two a day: one early, one inside three hours of tip), and the
  // board says how old they are rather than implying they are live.
  async function refreshNba() {
    if (!LIVE_MODE) return;
    boardReadStart('nba');
    teamFormFetch('nba').then((n) => { if (n && state.nba) renderNba(); });
    const [d, pp, props] = await Promise.all([
      fetchJson('/api/nba-board').catch(() => null),
      fetchJson('/api/nba-pp').catch(() => null),
      fetchJson('/api/nba-props').catch(() => null),
    ]);
    state.nba = d && Array.isArray(d.games) ? d : { games: [], empty: true, error: d ? undefined : 'unreachable' };
    state.nbaPp = pp && Array.isArray(pp.legs) ? pp : { legs: [] };
    if (pp && pp.cold) { state.nbaCold = pp.cold; state.nbaColdAt = Date.now(); }
    if (pp && pp.hot) { state.nbaHotPk = pp.hot; state.nbaHotPkAt = Date.now(); }
    state.propsAt = { ...(state.propsAt || {}), nba: Date.now() };
    if (props && Array.isArray(props.players)) state.props = { ...(state.props || {}), nba: props };
    renderNba();
    propSavedLoad('nba');
  }

  // ---- Tonight's PrizePicks unders (2026-10-06) ------------------------------
  // The NBA Today's card: the logged legs, best under first, rotation players
  // only. The highest chances belong to the bench (an 0.5 line on a player who
  // barely plays), and those are the players who sit out entirely.
  const NBA_ROTATION_MIN = 20;
  const NBA_MK = { threes: 'threes', ast: 'assists', reb: 'rebounds', blk: 'blocks', stl: 'steals' };
  function nbaPpLeg(x) {
    return { id: `nbapp:${x.game_id}:${x.player}:${x.market}`, board: 'PrizePicks',
      title: `${x.player} Under ${x.point} ${MARKET_SHORT[x.market] || x.market}`, sub: x.game, odds: null, tier: null, edge: null,
      // gamePk is the odds feed's event id, the same one the NBA moneyline leg
      // carries, so the slip reads a prop and a moneyline of one game as one game.
      spec: { sport: 'nba', date: ptDayOf(Date.parse(x.commence)), gamePk: x.game_id, playerId: null,
        player: x.player, team: x.team || null, market: x.market, side: 'Under',
        book: { line: x.book_line != null ? x.book_line : null, price: typeof x.book_under === 'number' ? x.book_under : null, under: null },
        pp: { line: x.point, under: x.model_under } } };
  }
  // The over side of the same log (2026-10-22): the legs where the model
  // leaned over, graded at PrizePicks' line -- all of them, the 65%+ ones, and
  // those where PrizePicks' number sat below the books' (the easier over). Early
  // in a season most over leans are last season's numbers on a player in a new
  // role, which is what this record will show or not.
  function nbaOversLineHtml(ov) {
    if (!ov || !ov.graded) return '';
    const hi = ['65-70', '70+'].map((k) => (ov.byBand && ov.byBand[k]) || { n: 0, hit: 0 })
      .reduce((a, c) => ({ n: a.n + c.n, hit: a.hit + c.hit }), { n: 0, hit: 0 });
    const low = (ov.byLineGap && ov.byLineGap.ppLower) || { n: 0, hit: 0 };
    const parts = [`leaned over <b>${ov.hit} of ${ov.graded}</b>`,
      hi.n ? `65%+ <b>${hi.hit} of ${hi.n}</b>` : null,
      low.n ? `PP line below book <b>${low.hit} of ${low.n}</b>` : null].filter(Boolean);
    return `<div class="tc-sub tc-rec-line">Overs: ${parts.join(' · ')}</div>`;
  }
  // A line PrizePicks moved between the first read and the pre-tip one
  // (2026-10-23): raised, the under got easier (teal); lowered, harder.
  function ppMovedTag(x) {
    if (x == null || x.first_point == null || x.first_point === x.point) return '';
    const up = x.point > x.first_point;
    return ` <span class="${up ? 'tc-gap' : 'tc-gap lower'}" title="PrizePicks ${up ? 'raised' : 'lowered'} its line since it first posted it (${esc(String(x.first_point))}); the chance shown is at the new one">PP ${esc(String(x.first_point))} → ${esc(String(x.point))}</span>`;
  }
  // The record the pre-tip read adds: how legs graded at the line read before
  // the start, and how the first line's under landed where PrizePicks then
  // raised its number -- the case for building the entry early.
  function ppCloseLineHtml(r) {
    const c = r && r.atClose, m = r && r.moved;
    if (!c || !c.n) return '';
    const raised = m && m.raised && m.raised.n ? ` · first line, where PP then raised it: <b>${m.raised.hit} of ${m.raised.n}</b>` : '';
    return `<div class="tc-sub tc-rec-line">At the pre-tip line: <b>${c.hit} of ${c.n}</b>${raised}</div>`;
  }
  // The sharp books' chance of the under at PrizePicks' line, de-vigged
  // (2026-10-25), coloured against the break-evens: at or above a 2-pick
  // power's 57.7% it reads as an edge, under 50% as a leg the market rates
  // the other way.
  const sharpBooksText = (src) => (src ? String(src).split(',').map((b) => ({ fanduel: 'FanDuel', pinnacle: 'Pinnacle', lowvig: 'LowVig', betonlineag: 'BetOnline', novig: 'Novig', prophetx: 'ProphetX' })[b] || b).join(', ') : 'the sharp books');
  function sharpTag(p, src, chip) {
    if (typeof p !== 'number') return '';
    const tone = p >= 57.7 ? ' up' : p < 50 ? ' down' : '';
    return `<span class="${chip ? 'tc-sharp-chip' : 'tc-sharp'}${tone}" title="${esc(sharpBooksText(src))}: their price at PrizePicks' line, de-vigged">sharp ${Math.round(p)}%</span>`;
  }
  // The card's third line: the book's line, the sharp chance, and his games
  // this season against today's number (context: recent form regresses). Given
  // `mid`, that goes in the sharp chance's place: the NBA card leads with the
  // sharp chance since 2026-11-16 and puts the model's here (nbaModelBit).
  // The book's line went to a chip on the card's face (2026-12-08, nbaBookChip): DraftKings' where it
  // has the line, else FanDuel's, by the book quotes the log keeps.
  function nbaBookChip(x) {
    if (x.book_line == null || typeof x.book_under !== 'number' || Array.isArray(x.dk_ou)) return null;
    let q = null;
    try { q = typeof x.bookUnders === 'string' ? JSON.parse(x.bookUnders) : x.bookUnders; } catch (e) { q = null; }
    const at = (bk) => !!(q && Array.isArray(q[bk]) && q[bk][0] === x.book_line);
    return { line: x.book_line, price: x.book_under, src: at('draftkings') ? 'DK' : at('fanduel') ? 'FD' : 'Book' };
  }
  function ppBookLine(x, mid) {
    const parts = [];
    const sh = mid !== undefined ? mid : sharpTag(x.sharp_under, x.sharp_src);
    if (sh) parts.push(sh);
    if (x.l10_n > 0) parts.push(`<span title="His games this season against this line">season: under ${x.l10_under} of ${x.l10_n}</span>`);
    return parts.length ? `<span class="tc-book">${parts.join(' · ')}</span>` : '';
  }
  // Unders by how lopsided the game was (2026-10-26): the favourite at 75%+
  // against a game under 60%, for the starters a blowout sits.
  function ppGameLineHtml(g) {
    const s = g && g.starters;
    if (!s || !(s['75+'].n || s['under 60'].n)) return '';
    const c = (x) => (x.n ? `<b>${x.hit} of ${x.n}</b>` : 'none yet');
    return `<div class="tc-sub tc-rec-line">Starters' unders: in a lopsided game (favourite 75%+) ${c(s['75+'])} · in a close one (under 60%) ${c(s['under 60'])}</div>`;
  }
  // PrizePicks More legs (2026-10-27): NBA blocks and the NHL's points and
  // assists, the markets whose More side has landed where the model leaned
  // More. A More leg is the under's log row taken Over, under its own id so a
  // star on one is not a star on the other; the slip reads its chance as 100
  // minus the under's. Listed at a More chance of PP_MORE_MIN or better, the
  // worker's bar for the same record.
  const PP_MORE_MIN = 55;
  // A player ESPN lists out goes last on the NBA tab's lists (2026-11-16, the owner's "do 3"): Klay
  // Thompson, out with ankle soreness on Nov 13, led the unders card at 76%. He stays, flagged, as
  // the tab is the whole log; Picks leaves him off. A stable sort, so the rest keep their order.
  const injOut = (x) => !!(x && x.inj && x.inj.out);
  const outLast = (xs) => [...xs].sort((a, b) => injOut(a) - injOut(b));
  const ppMoreP = (x) => 100 - x.model_under;
  const ppMoreMk = (x, sport) => (sport === 'nhl' ? NHL_MK : NBA_MK)[x.market] || x.market;
  function ppMoreLeg(x, sport) {
    return { id: `${sport}pp:${x.game_id}:${x.player}:${x.market}:over`, board: 'PrizePicks',
      title: `${x.player} Over ${x.point} ${ppMoreMk(x, sport)}`, sub: x.game, odds: null, tier: null, edge: null,
      spec: { sport, date: ptDayOf(Date.parse(x.commence)), gamePk: x.game_id, playerId: x.player_id || null,
        player: x.player, team: x.team || null, market: x.market, side: 'Over',
        book: { line: x.book_line != null ? x.book_line : null, price: null, under: null },
        pp: { line: x.point, under: x.model_under } } };
  }
  // The best More legs to come, one a player, best first.
  function ppMoreTop(legs, ok, n) {
    const now = Date.now(), seen = new Set();
    return (legs || []).filter((x) => Date.parse(x.commence) > now && x.model_under != null && ppMoreP(x) >= PP_MORE_MIN && ok(x))
      .sort((a, b) => injOut(a) - injOut(b) || a.model_under - b.model_under)
      .filter((x) => !seen.has(x.player) && seen.add(x.player)).slice(0, n);
  }
  function ppMoreListHtml(legs, sport) {
    // Legs of one game land or miss together: marked when the list spans three
    // games or more (on a two-game night every leg would carry the tag).
    const perGame = {};
    for (const x of legs) perGame[x.game_id] = (perGame[x.game_id] || 0) + 1;
    const spread = Object.keys(perGame).length >= 3;
    return `<ol class="tc-legs">${legs.map((x) => {
      const same = spread && perGame[x.game_id] >= 2 ? ' <span class="tc-wait">same game</span>' : '';
      // A points or assists More Picks holds off (2026-11-14 and 11-19, the owner's calls), with the record it went by.
      const op = x.offPicks;
      const held = op ? ` <span class="tc-wait" title="NHL points and assists Mores go on Picks only where legs like them have landed 57.7% or better, what a 2-pick Power needs">off Picks: ${op.band ? `at ${esc(op.band)}%` : 'at 55%+'} these landed ${op.n ? `${op.hit} of ${op.n}` : 'too few'}</span>` : '';
      const leg = ppMoreLeg(x, sport);
      const on = !!state.slip[offerLeg(leg)];
      const star = `<button type="button" class="tc-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(leg.title)} ${on ? 'from' : 'to'} your slip">${on ? '★' : '☆'}</button>`;
      const face = avatarHtml({ sport, playerId: x.player_id, team: x.team, name: x.player });
      const opp = legOppText(x, sport === 'nhl' ? NHL_CODE_NICK : NBA_CODE_NICK);
      // His projection against the line as a bar, as the MLB board draws it
      // (projLineHtml, 2026-10-28) -- an NHL skater's is points a game.
      return `<li>${star}<div class="tc-leg has-hs">${face}`
        + `<span class="tc-l1"><b>${esc(x.player)}</b><span class="tc-p">${Math.round(ppMoreP(x))}%</span></span>`
        + `<span class="tc-l2"><span>${x.team ? `<b class="tc-team">${esc(x.team)}</b> · ` : ''}${opp ? `${esc(opp)} · ` : ''}Over ${esc(String(x.point))} ${esc(ppMoreMk(x, sport))} · ${esc(soccerKick(x.commence))}${nbaCardInjTag(x, sport)}${same}${held}</span>`
        + `${projLineHtml(x.proj, x.point, 'Over')}</span>`
        + `</div></li>`;
    }).join('')}</ol>`;
  }
  // Its record: every leg the model leaned More on, and those at the bar.
  function ppMoreLineHtml(m, what) {
    if (!m || !m.leaned || !m.leaned.n) return '';
    // By stat at the bar (2026-11-14, the owner's "do both"): the NHL's points Mores against its assists.
    const by = m.byStat || {};
    const stats = [['pts', 'points'], ['ast', 'assists']].map(([k, name]) => [name, by[k] && by[k].first && by[k].first.atBar]).filter(([, c]) => c && c.n);
    return `<div class="tc-sub tc-rec-line">${what}: where the model leaned More <b>${m.leaned.hit} of ${m.leaned.n}</b>`
      + `${m.atBar && m.atBar.n ? ` · at ${esc(String(m.bar))}%+ <b>${m.atBar.hit} of ${m.atBar.n}</b>` : ''}`
      + `${m.since && m.since.n ? ` · since the rule (${esc(shortDay(m.since.from))}) <b>${m.since.hit} of ${m.since.n}</b>` : ''}`
      + `${stats.length ? ` · at ${esc(String(m.bar))}%+ by stat: ${stats.map(([name, c]) => `${name} <b>${c.hit} of ${c.n}</b>`).join(', ')}` : ''}</div>`;
  }
  // What the model's legs in a range have really landed, under its percentage
  // (2026-11-04). A higher number here doesn't mean a likelier hit: 70%+ has
  // landed less often than 65-70. The same ranges as the record it reads
  // (PP_BANDS in worker.js), and by the unrounded chance, as that record is.
  const NBA_BANDS = [['<55', 0, 55], ['55-60', 55, 60], ['60-65', 60, 65], ['65-70', 65, 70], ['70+', 70, 101]];
  const NBA_BAND_MIN = 30;
  function nbaBandLandedHtml(r, p) {
    const band = typeof p === 'number' ? NBA_BANDS.find(([, lo, hi]) => p >= lo && p < hi) : null;
    const c = band && r && r.byBand && r.byBand[band[0]];
    if (!c || !(c.n >= NBA_BAND_MIN)) return '';
    const what = band[0] === '<55' ? '<55%' : band[0] === '70+' ? '70%+' : `${band[0]}%`;
    return `<span class="tc-landed" title="Every graded leg the model put in this range: rotation players, at PrizePicks' line">${esc(what)} legs landed <b>${Math.round(c.hitRate)}%</b> (${c.hit} of ${c.n})</span>`;
  }
  // The card leads with the sharp books' chance (2026-11-16, the owner's "yes build it"): a
  // replay of 783 graded legs had the model's percentage at 61.7 shown and 51.5 landed, every
  // range landing about the same, while the sharp chance's ranges climbed with it (54-58%
  // landed 57.7%). So the sharp number is the big one and sets the order; under it, what legs
  // in its range have landed -- the record's own ranges (ppSharpRecord in worker.js), at
  // PrizePicks' first line.
  function nbaSharpLandedHtml(r, p) {
    const band = typeof p === 'number' ? [['<50', 0, 50], ['50-54', 50, 54], ['54-58', 54, 58], ['58+', 58, 101]].find(([, lo, hi]) => p >= lo && p < hi) : null;
    const c = band && r && r.sharp && r.sharp.byBand && r.sharp.byBand[band[0]];
    if (!c || !(c.n >= NBA_BAND_MIN)) return '';
    const what = band[0] === '<50' ? 'Below 50%' : band[0] === '58+' ? '58%+' : `${band[0]}%`;
    return `<span class="tc-landed" title="Every graded leg the sharp books put in this range: rotation players, at PrizePicks' first line">${esc(what)} legs landed <b>${Math.round(c.hitRate)}%</b> (${c.hit} of ${c.n})</span>`;
  }
  // The model's own chance, small on the third line, with what its range has landed.
  function nbaModelBit(r, x) {
    if (typeof x.model_under !== 'number') return '';
    const band = NBA_BANDS.find(([, lo, hi]) => x.model_under >= lo && x.model_under < hi);
    const c = band && r && r.byBand && r.byBand[band[0]];
    const has = !!(c && c.n >= NBA_BAND_MIN);
    const what = band && (band[0] === '<55' ? 'under 55%' : band[0] === '70+' ? '70%+' : `${band[0]}%`);
    return `<span class="tc-model" title="The model's chance: last ten games blended with last season${has ? `. Its graded legs at ${esc(what)} landed ${c.hit} of ${c.n}` : ''}">model ${Math.round(x.model_under)}%${has ? ` (its ${esc(what)} landed ${Math.round(c.hitRate)}%)` : ''}</span>`;
  }
  // The NBA tab's legs as Picks draws them (legCardHtml; the page brief's step 7, 2026-11-17). A
  // leg Picks lists is Picks' own, so it reads the same on both pages. An under it doesn't list is
  // read from the tab's log: its big number the sharp books' chance (the card has led with it since
  // Nov 16), green from the 6-Flex break-even; "legs like this" what legs in its sharp range have
  // landed, or with no sharp price in its model range; the model's own chance beside the sharp one.
  const NBA_SHARP_BANDS = [['<50', 0, 50], ['50-54', 50, 54], ['54-58', 54, 58], ['58+', 58, 101]];
  // The worker's PICKS_PROVEN_N, and its NBA_PICK_MODEL_W: a More's chance, as Picks states it.
  const NBA_PROVEN_N = 30;
  const NBA_MORE_MODEL_W = 0.25;
  const nbaRot = (d, now) => outLast((d.legs || []).filter((x) => Date.parse(x.commence) > now && x.min_proj != null && x.min_proj >= NBA_ROTATION_MIN));
  function nbaUnderRecord(r, x) {
    const sh = typeof x.sharp_under === 'number';
    const v = sh ? x.sharp_under : x.model_under;
    if (typeof v !== 'number') return null;
    const by = sh ? r && r.sharp && r.sharp.byBand : r && r.byBand;
    const band = (sh ? NBA_SHARP_BANDS : NBA_BANDS).find(([, lo, hi]) => v >= lo && v < hi);
    const c = band && by && by[band[0]];
    return c && c.n ? { n: c.n, hit: c.hit, hitRate: typeof c.hitRate === 'number' ? c.hitRate : r1(c.hit / c.n * 100), proven: c.n >= NBA_PROVEN_N } : null;
  }
  const nbaGameSub = (x) => { const [away, home] = String(x.game || '').split(' @ '); return away && home ? `${nbaNick(away)} @ ${nbaNick(home)}` : String(x.game || ''); };
  // An under from the log, at the line set on it if one is (nbaLegAtLine, done by the caller).
  function nbaUnderCardLeg(x, r) {
    const leg = nbaPpLeg(x);
    const sh = typeof x.sharp_under === 'number' ? x.sharp_under : null;
    const moves = PP_LINE_MARKETS.has(x.market);
    const trend = propTrend('nba', x, 'under');
    return { kind: 'nba_pp', sport: 'nba', legId: leg.id, title: leg.title, sub: nbaGameSub(x), commence: x.commence,
      p: sh, pIsSharp: true, sharp: sh, modelP: x.model_under, modelBit: nbaModelBit(r, x),
      pTitle: sh == null ? '' : `${sharpBooksText(x.sharp_src)}: ${x.sharpMoved ? 'carried from their own lines to the one you set' : "their price at PrizePicks' line"}, de-vigged, the middle of them`,
      // The slip takes it with the model's chance in its spec, as the entry log reads it.
      proj: x.proj, spec: { ...leg.spec, playerId: x.player_id || null }, record: nbaUnderRecord(r, x),
      // How old the read is comes with ppLineTags: only rebounds and assists lines move between reads.
      readAt: null, dkOu: Array.isArray(x.dk_ou) ? x.dk_ou : null, bookChip: nbaBookChip(x),
      // A player ESPN lists, and only him: on a tab of a few rows "no injury listed" would be on them all.
      vsBook: x.vsBook, inj: x.inj && x.inj.status ? x.inj : null, injUnread: true,
      trend, lineSet: x.lineSet || null, lineStep: moves,
      // The old row's tags: no sharp line yet (the model's chance with it), PrizePicks' move, no book
      // yet and the read's age, then the book's own line and his season against this one.
      tabTags: [
        sh == null ? '<span class="tc-wait" title="None of the sharp books had this line at the last read">no sharp line yet</span>' : '',
        sh == null ? nbaModelBit(r, x) : '',
        // A line set on the leg isn't PrizePicks moving it: "you set 3.5, read 2.5" says that.
        x.lineSet ? '' : ppMovedTag(x).trim(),
        ppLineTags(x).trim(),
        ppBookLine(x, ''),
      ] };
  }
  // A blocks More from the log, at the chance Picks would state for it: the model's, blended with
  // the sharp books' where they priced the line.
  function nbaBlkCardLeg(x, r) {
    const leg = ppMoreLeg(x, 'nba');
    const model = r1(ppMoreP(x));
    const sh = typeof x.sharp_under === 'number' ? r1(100 - x.sharp_under) : null;
    const m = r && r.blkMore, a = m && m.atBar;
    // Held off Picks by hand from Nov 24 (the owner's call): each leg says so, as the NHL's held Mores do.
    const hk = state.picks && state.picks.kinds && state.picks.kinds.nba_blk_more, s = m && m.since;
    const offPicks = hk && hk.held && hk.held.since
      ? { text: `off Picks: ${s && s.n ? `these landed ${s.hit} of ${s.n} since ${shortDay(s.from) || s.from}` : 'since Nov 24'}`,
        title: `Blocks Mores came off Picks of the day from ${shortDay(hk.held.since) || hk.held.since}, under the 54.2% a 6-Flex needs a leg` } : null;
    return { kind: 'nba_blk_more', sport: 'nba', legId: leg.id, title: leg.title, sub: nbaGameSub(x), commence: x.commence, offPicks,
      p: sh == null ? model : r1(NBA_MORE_MODEL_W * model + (1 - NBA_MORE_MODEL_W) * sh), modelP: model, sharp: sh, proj: x.proj, spec: leg.spec,
      record: a && a.n ? { n: a.n, hit: a.hit, hitRate: typeof a.hitRate === 'number' ? a.hitRate : r1(a.hit / a.n * 100), proven: a.n >= NBA_PROVEN_N, ...(m.since && m.since.n ? { since: m.since } : {}) } : null,
      readAt: null, inj: x.inj && x.inj.status ? x.inj : null, injUnread: true, trend: propTrend('nba', x, 'over'),
      dkOu: Array.isArray(x.dk_ou) ? x.dk_ou : null };
  }
  // Picks' NBA props still to come (its list and its PrizePicks pool), at the line set on them, best
  // first; null before Picks has loaded.
  function nbaPicksProps(now = Date.now()) {
    const pk = state.picks;
    if (!pk || pk.error) return null;
    const seen = new Set();
    return [...(pk.legs || []), ...(pk.ppPool || [])]
      .filter((x) => /^nba_(pp|reb_gap|blk_more)$/.test(x.kind) && Date.parse(x.commence) > now && !seen.has(x.legId) && seen.add(x.legId))
      .map(pickAtLine).sort((a, b) => injOut(a) - injOut(b) || (b.p || 0) - (a.p || 0));
  }
  // The card's five unders by the sharp chance, as since Nov 16 (an out player last), then the
  // unders Picks lists that the five leave out (its rebounds Less).
  function nbaUnderLegs(picks) {
    const d = state.nbaPp;
    if (!d) return [];
    const r = d.record || {};
    // Best sharp chance first, at the line on the leg (one set moves it); a leg the sharp books
    // haven't priced goes below them in the model's order, and a player ESPN lists out last.
    const shOf = (x) => (typeof x.sharp_under === 'number' ? x.sharp_under : null);
    const top = nbaRot(d, Date.now()).map((x0, i) => ({ x: nbaLegAtLine(x0), i }))
      .sort((a, b) => injOut(a.x) - injOut(b.x) || (shOf(a.x) == null) - (shOf(b.x) == null) || (shOf(b.x) || 0) - (shOf(a.x) || 0) || a.i - b.i).slice(0, 5);
    const byId = new Map((picks || []).map((x) => [x.legId, x])), ids = new Set();
    const out = top.map(({ x }) => { const id = nbaPpLeg(x).id; ids.add(id); return byId.get(id) || nbaUnderCardLeg(x, r); });
    for (const x of picks || []) if (x.kind !== 'nba_blk_more' && !ids.has(x.legId)) { ids.add(x.legId); out.push(x); }
    return out;
  }
  // The best three blocks Mores to come, as since Oct 27, then any other Picks lists.
  function nbaBlkLegs(picks) {
    const d = state.nbaPp;
    if (!d) return [];
    const r = d.record || {};
    const byId = new Map((picks || []).map((x) => [x.legId, x])), ids = new Set();
    const out = ppMoreTop(nbaRot(d, Date.now()), (x) => x.market === 'blk', 3)
      .map((x) => { const id = ppMoreLeg(x, 'nba').id; ids.add(id); return byId.get(id) || nbaBlkCardLeg(x, r); });
    for (const x of picks || []) if (x.kind === 'nba_blk_more' && !ids.has(x.legId)) { ids.add(x.legId); out.push(x); }
    return out;
  }
  // The PrizePicks unders group. `list` is what is left once the best leg has been drawn large; with
  // none given, the five and Picks' others, with the blocks Mores under them (the card as the tests
  // read it).
  function nbaPpCardHtml(list, ctx) {
    const d = state.nbaPp;
    if (!d) return '';
    const picks = list ? null : nbaPicksProps();
    const all = list || nbaUnderLegs(picks);
    const blk = list ? null : nbaBlkLegs(picks);
    const cx = ctx || { sport: 'nba', same: sameGameMap([...all, ...(blk || [])]), topMl: null };
    // The two numbers that say whether to trust the card: the model's high
    // bands at PrizePicks' own lines (in MLB only 65%+ held up), and legs where
    // PrizePicks' number sat above the books' line.
    const r = d.record || {};
    const sum = (o, ks) => ks.map((k) => (o && o[k]) || { n: 0, hit: 0 }).reduce((a, c) => ({ n: a.n + c.n, hit: a.hit + c.hit }), { n: 0, hit: 0 });
    const shHi = sum(r.sharp && r.sharp.byBand, ['54-58', '58+']);
    const rec = shHi.n
      ? `<span class="tc-rec" title="Graded legs the sharp books put at 54% or better, at PrizePicks' first line; a 6-Flex needs 54.2% a leg">Sharp 54%+: <b>${shHi.hit} of ${shHi.n}</b></span>` : '';
    const hiBand = sum(r.byBand, ['65-70', '70+']);
    const ppHi = (r.byLineGap && r.byLineGap.ppHigher) || { n: 0, hit: 0 };
    const recLine = [
      hiBand.n ? `the model's 65%+ <b>${hiBand.hit} of ${hiBand.n}</b>` : null,
      ppHi.n ? `PP line above book <b>${ppHi.hit} of ${ppHi.n}</b>` : null,
    ].filter(Boolean).join(' · ');
    // The note and the stat lines folded behind a tap (2026-11-24, the owner's yes), as the props
    // cards' are: on the Nov 23 phone check they ran a screen before the first leg. The rebounds
    // line stays out: it says what Picks no longer lists.
    const how = !!(state.prHow && state.prHow['nba-unders']);
    const head = `<div class="tc-head"><h3 class="pk-gh">PrizePicks unders</h3>${rec}</div>`
      + `<button type="button" class="pr-how" data-action="pr-how" data-sport="nba-unders" aria-expanded="${how}">How to read this ${how ? '▾' : '▸'}</button>`
      + `<div class="pr-howd"${how ? '' : ' hidden'}>`
      + `<div class="tc-sub">The sharp books' chance the under lands at PrizePicks' line: FanDuel, Pinnacle and the exchanges, de-vigged, the middle of them. Best first; a leg they haven't priced yet goes below. The model's own chance is beside theirs: its high ranges have landed no more often than its low ones. Threes, assists, rebounds, blocks, steals; rotation players only. Read when PrizePicks posts, often the night before, and again before tip. If PrizePicks shows another number on rebounds or assists, set it on the leg. A player on ESPN's injury report is flagged. A leg Picks lists shows Picks' own chance. Logged, not posted.</div>`
      + (recLine ? `<div class="tc-sub tc-rec-line">Unders: ${recLine}</div>` : '')
      + nbaOversLineHtml(r.overs) + ppCloseLineHtml(r) + ppGameLineHtml(r.byGame) + '</div>' + nbaRebHeldHtml();
    const simple = pickLegView() === 'simple';
    let body = '';
    if (all.length) body = `<ol class="tc-legs pk-pool">${all.map((x) => legCardHtml(x, simple, '', false, cx)).join('')}</ol>`;
    else if (!(list && cx.best && cx.best.kind !== 'nba_blk_more')) {
      body = `<div class="tc-wait-note">${(d.legs || []).some((x) => Date.parse(x.commence) > Date.now())
        ? 'No rotation players among the logged lines yet.'
        : 'PrizePicks has not posted lines for the next games yet: they are read as soon as it does.'}</div>`;
    }
    return `<div class="pk-grp nba-under">${head}${body}</div>` + (blk ? nbaBlkMoreHtml(blk, cx) : '');
  }
  // Rebounds Less held off Picks while its record is under the 6-Flex bar (2026-11-18): the tab
  // says so, as its legs no longer come to it from Picks.
  function nbaRebHeldHtml() {
    const k = state.picks && state.picks.kinds && state.picks.kinds.nba_reb_gap;
    if (!k || !k.held) return '';
    const r = k.record || {};
    // Held by hand from Nov 24: no "while", it isn't coming back on its own.
    if (k.held.since) return `<div class="tc-sub tc-rec-line">Rebounds Less above the sharp line is off Picks from ${esc(shortDay(k.held.since) || k.held.since)}${r.n ? `: <b>${r.hit} of ${r.n}</b> landed, under the 54.2% a 6-Flex needs` : ''}. Its rows stay on the props card.</div>`;
    return `<div class="tc-sub tc-rec-line">Rebounds Less above the sharp line is off Picks while it lands under the ${esc(String(k.held.bar))}% a 6-Flex needs${r.n ? `: <b>${r.hit} of ${r.n}</b> so far` : ''}. Its rows stay on the props card.</div>`;
  }
  // Blocks More (2026-10-27), under the unders.
  function nbaBlkMoreHtml(list, ctx) {
    const m = state.nbaPp && state.nbaPp.record && state.nbaPp.record.blkMore;
    const bestIsBlk = !!(ctx && ctx.best && ctx.best.kind === 'nba_blk_more');
    if (!list.length && !bestIsBlk && !(m && m.leaned && m.leaned.n)) return '';
    const simple = pickLegView() === 'simple';
    // Held off Picks by hand from Nov 24 (the owner's call): the card says so, with the count since the rule.
    const hk = state.picks && state.picks.kinds && state.picks.kinds.nba_blk_more;
    const held = hk && hk.held && hk.held.since ? hk.held : null;
    const s = m && m.since;
    const sub = held
      ? `The other side of the same blocks lines, at ${PP_MORE_MIN}%+. Off Picks of the day from ${esc(shortDay(held.since) || held.since)}${s && s.n ? `: since ${esc(shortDay(s.from) || s.from)} they landed <b>${s.hit} of ${s.n}</b>, under the 54.2% a 6-Flex needs` : ''}. Still logged and graded here.`
      : `The other side of the same blocks lines, at ${PP_MORE_MIN}%+: the one NBA market where the model's More has landed. On Picks of the day too, since Oct 28.`;
    return '<div class="pk-grp nba-blk"><h3 class="pk-gh">Blocks: More</h3>'
      + `<div class="tc-sub">${sub}</div>`
      + ppMoreLineHtml(m, 'Blocks')
      + (list.length ? `<ol class="tc-legs pk-pool">${list.map((x) => legCardHtml(x, simple, '', false, ctx)).join('')}</ol>`
        : bestIsBlk ? '' : `<div class="tc-wait-note">No blocks More at ${PP_MORE_MIN}%+ in the next games yet.</div>`)
      + '</div>';
  }
  // The tab's legs, in the NHL tab's order: today's legs, the best one Picks lists large, the unders
  // and the blocks Mores; then (after the props card) the moneylines, every game's prices under them.
  function nbaTodayParts() {
    const picks = nbaPicksProps();
    const best = (picks || []).find((x) => !injOut(x)) || null;
    const drop = (xs) => xs.filter((x) => !best || x.legId !== best.legId);
    const unders = drop(nbaUnderLegs(picks)), blks = drop(nbaBlkLegs(picks));
    const mls = tabMlCardLegs('nba_ml');
    const ctx = { sport: 'nba', same: sameGameMap([...(best ? [best] : []), ...unders, ...blks, ...mls]), topMl: mls.length ? pickLeg(mls[0]).id : null, hasBest: !!best, best };
    return {
      top: tabTodayHtml('nba', 'The NBA props and moneylines for your PrizePicks entry: the best leg Picks lists first, then the log’s unders and blocks Mores. The call is yours.',
        (best ? legCardHtml(best, false, '', true, ctx) : '') + nbaPpCardHtml(unders, ctx) + nbaBlkMoreHtml(blks, ctx)),
      ml: tabMlHtml('nba', mls, ctx, 'No NBA favourite at 65%+ in the games to come.'),
    };
  }
  // ---- Hot players (2026-11-02, the owner's call) ------------------------------
  // Players on 5+ games in a row above their own average, the team they play ranked for
  // that stat: soft teams first, the rest a tap away. Last season the number had usually
  // caught up with them by then, so each run says which side held, at PrizePicks' number
  // once one is read. A lead, so no star: off Picks and out of the entries. Under 10 games
  // it is the last five or more above last season's average. Replayed on last season that
  // leaned neither way (2026-11-03: 452 priced legs, Under 46.9 v sharp 50.5), so no side.
  // Every other stat PrizePicks posts joined on 2026-11-18, in its names; the worker marks them
  // `tested: false`, as last season's replay never ran them.
  const NBA_HOT_MK = { pts: 'Points', pra: 'Pts+Reb+Ast', pts_reb: 'Pts+Reb', pts_ast: 'Pts+Ast', reb_ast: 'Reb+Ast', reb: 'Rebounds', threes: 'Threes',
    ast: 'Assists', stl: 'Steals', blk: 'Blocked shots', blk_stl: 'Blks+Stls', fga: 'FG attempted', fgm: 'FG made', fg3a: '3-PT attempted', ftm: 'Free throws made',
    tov: 'Turnovers', oreb: 'Offensive rebounds', dreb: 'Defensive rebounds', pf: 'Personal fouls' };
  // How "they allow the most …" reads where the name lowercased doesn't.
  const NBA_HOT_ALLOW = { blk_stl: 'blocks and steals', fga: 'field-goal attempts', fgm: 'made field goals', fg3a: 'three-point attempts', ftm: 'made free throws' };
  const NBA_HOT_NEW_NOTE = "Assists, steals, blocks, shot attempts and the other stats joined on Nov 18 and weren't in last season's replay: no side and no “run goes on” on them.";
  const NBA_HOT_TOP = 5;
  const NBA_HOT_EARLY_READ = "Replayed on last season's games, that leaned neither way (the Under hit 46.9%, sharp books 50.5), so no side.";
  // His own average while teams are still ranked on 5 games wasn't replayed, so no chance on it.
  const NBA_HOT_UNTESTED = 'Not tested, so no side';
  const nbaHotOrd = (n) => { const t = n % 100; return n + (t >= 11 && t <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'); };
  const NBA_HOT_LAND = "Chance at PrizePicks' number";
  // Under 10 games, the replay from the Over's side: the same for every run, because putting each
  // one's sharp number on it did worse than this rate on teams held out (at 54.2+ it said 56 and
  // landed 47). Nearly all of it was November, the weeks it applies to.
  const NBA_HOT_EARLY_LAND = { side: 'Over', rate: 53.1, sharp: 49.5, n: 452, even: true };
  // Rebounds and threes aren't in it: last season's numbers on them start Dec 20, 8 of those legs.
  const NBA_HOT_EARLY_THIN = new Set(['reb', 'threes']);
  // The chance with a bar (2026-11-03, the owner's call), the way Picks shows one: the fill the
  // chance at PrizePicks' number, the tick what a flex needs.
  function nbaHotReadHtml(p, m, be) {
    if (!m.read && (m.lastSeason == null || m.tested === false)) return `<span class="hot-line hot-read">${NBA_HOT_UNTESTED}</span>`;
    if (!m.read && NBA_HOT_EARLY_THIN.has(m.market)) return `<span class="hot-line hot-read">${NBA_HOT_LAND}: too few legs on this stat last season to say</span>`;
    const r = m.read || NBA_HOT_EARLY_LAND, chance = `about ${Math.round(r.rate)}%`;
    const said = r.even || !r.side ? `about even, the ${r.side || 'Under'} ${chance}` : r.clears ? `<b>${r.side} ${chance}</b>` : `${r.side} ${chance}`;
    const why = r.side === 'Over' && p.outs && p.outs.length ? ` · minutes up, ${esc(p.outs.join(', '))} out` : '';
    return `<span class="pp-projbar" title="${r.n} priced legs ${m.read ? 'over two seasons' : 'last season'}"><span class="hot-line hot-read${r.clears ? ' up' : ''}">${NBA_HOT_LAND}: ${said}</span>`
      + `${miniBar(r.rate, be, (v) => v)}<span class="bw-cush">tick: a flex needs <b>${be}%</b> · sharp books ${r.sharp.toFixed(1)}${why}</span></span>`;
  }
  // The average a run is measured by, to one decimal like the NBA's (2026-11-19: the NHL and soccer
  // lists sent 19.88 and 0.79). Two where one would round onto a game the run beat: a 1.97 shown as
  // 2 over a filled 2.
  function hotAvg(m) {
    const ls = m.lastSeason != null, v = ls ? m.lastSeason : m.seasonAvg;
    if (typeof v !== 'number') return String(v);
    const r = Math.round(v * 10) / 10;
    const beat = [m.last5].concat(ls && Array.isArray(m.last10) && Array.isArray(m.up) ? m.last10.filter((x, i) => m.up[i] === 1) : []);
    return String(beat.some((x) => typeof x === 'number' && x <= r) ? Math.round(v * 100) / 100 : r);
  }
  function nbaHotMarketHtml(p, m, be) {
    const most = m.pos <= m.of / 2, place = most ? m.pos : m.of - m.pos + 1;
    const allows = `${esc(nbaNick(p.oppName))} allow the ${place > 1 ? `${nbaHotOrd(place)} ` : ''}${most ? 'most' : 'fewest'} ${esc(NBA_HOT_ALLOW[m.market] || NBA_HOT_MK[m.market].toLowerCase())}`;
    const sharp = sharpTag(m.sharp);
    const num = m.line != null
      ? `PP ${esc(String(m.line))} · cleared it ${m.cleared} of his last ${m.seen}${sharp ? ` · ${sharp}` : ''}`
      : m.read && m.third === 'soft' ? "PrizePicks' number: read about an hour before tip" : 'No PrizePicks number yet';
    const against = `${esc(hotAvg(m))} ${m.lastSeason != null ? 'last season' : 'season'}`;
    return `<span class="hot-mk"><span class="hot-line"><b>${esc(NBA_HOT_MK[m.market])}</b> · ${m.run} in a row · ${esc(String(m.last5))} last five, ${against}</span>`
      + `<span class="hot-line" title="Of ${m.of} teams ranked, for what they let opponents do in this stat">${allows} <span class="tc-dfs">${m.third} team</span></span>`
      + (m.goesOn ? `<span class="hot-line hot-goes" title="${m.goesOn.n} runs like it last season">Run goes on: about <b>${m.goesOn.pct}%</b></span>` : '')
      + (m.line == null && !m.read && (m.lastSeason == null || m.tested === false) ? `<span class="hot-line">${num} · ${NBA_HOT_UNTESTED.toLowerCase()}</span></span>` : `<span class="hot-line">${num}</span>${nbaHotReadHtml(p, m, be)}</span>`);
  }
  // A run's last games (2026-11-03, the owner's call): the boxes a pick has, filled where the
  // game beat what the run is measured by. Faint: too early in his season to count.
  function hotBoxesHtml(m, sport) {
    if (!Array.isArray(m.last10) || !m.last10.length || !Array.isArray(m.up)) return '';
    const by = m.lastSeason != null ? `last season's ${esc(hotAvg(m))}` : 'his average to that point';
    const boxes = m.last10.map((v, i) => `<i class="${m.up[i] === 1 ? 'h' : m.up[i] === 0 ? 'm' : 'n'}">${esc(String(v))}</i>`).join('');
    return `<span class="pk-trend hot-boxes"><span class="tb-boxes" role="img" aria-label="${esc(`Last ${m.last10.length} games, oldest first: ${m.last10.join(', ')}`)}">${boxes}</span>${oppRowHtml(m.o10, sport, 'tb')}`
      + `<span class="tb-cap">oldest → latest · filled: above ${by}</span></span>`;
  }
  // Each league's list has one shape. What differs: the runs' lines, and whether it is the
  // NBA's, whose rule has been tested and whose report and numbers are on it.
  function hotBodyHtml(h, head, all, tapAttrs, sport, oppLine, rowHtml, labelOf, replayed) {
    if (!h.players.length) return `<div class="nba-pp nba-hot">${head}<div class="tc-wait-note">No one is on a run of 5 or more in the next games.</div></div>`;
    const players = outLast(h.players);
    const isSoft = (m) => m.third === 'soft';
    // Runs on a replayed stat first (2026-11-19): the list goes longest run first, and on Nov 19
    // four of the NBA card's five were stats added Nov 18, with no side, ahead of Avdija's threes
    // with one. `replayed` is the league's replayed stats; without it, the list's own order.
    const hasReplayed = (p) => !replayed || p.markets.some((m) => isSoft(m) && replayed(m));
    const soft = players.filter((p) => p.markets.some(isSoft)).sort((a, b) => injOut(a) - injOut(b) || hasReplayed(b) - hasReplayed(a));
    // One run a player until the tap (2026-11-03): every soft run took five players to 3,020px on
    // a phone. His top run (a replayed one first), or the first with a PrizePicks number; the others
    // named in a line.
    const runsHtml = (p) => {
      if (all) return p.markets.map((m) => rowHtml(p, m) + hotBoxesHtml(m, sport)).join('');
      const runs = p.markets.filter(isSoft), lead = replayed ? runs.filter(replayed) : [];
      const top = lead.find((m) => m.line != null) || lead[0] || runs.find((m) => m.line != null) || runs[0], rest = runs.filter((m) => m !== top);
      return rowHtml(p, top) + hotBoxesHtml(top, sport) + (rest.length ? `<span class="hot-line hot-also">Also on a run: ${rest.map((m) => esc(labelOf(m))).join(', ')}</span>` : '');
    };
    const shown = all ? players : soft.slice(0, NBA_HOT_TOP);
    const list = shown.length ? `<ol class="tc-legs">${shown.map((p) => `<li><div class="tc-leg has-hs">${avatarHtml({ sport, playerId: p.id, team: p.team, name: p.name })}`
      + `<span class="tc-l1"><b>${esc(p.name)}</b></span>`
      + `<span class="tc-l2"><span><b class="tc-team">${esc(p.team)}</b> · ${p.isHome ? 'v' : '@'} ${oppLine(p)}</span></span>`
      + (p.role ? `<span class="hot-line hot-role">Bigger role: ${esc(String(Math.round(p.role.min)))} ${esc(p.role.unit || 'minutes')} a game, ${esc(String(Math.round(p.role.before)))} last season</span>` : '')
      + runsHtml(p)
      + `</div></li>`).join('')}</ol>` : `<div class="tc-wait-note">No one is on a run against a soft team in the next games.</div>`;
    // More to see: a player left off, or a shown player's other runs.
    const toggle = all || h.players.length > shown.length || shown.some((p) => p.markets.length > 1)
      ? `<button type="button" class="pp-line-reset hot-all" ${tapAttrs}>${all ? 'Soft teams only' : `Show every run (${h.players.length} player${h.players.length === 1 ? '' : 's'})`}</button>` : '';
    return `<div class="nba-pp nba-hot">${head}${list}${toggle}</div>`;
  }
  function nbaHotCardHtml() {
    const h = state.nbaPp && state.nbaPp.hot;
    if (!h) return '';
    const head = `<div class="tc-head"><span class="tc-title">Hot players</span></div>`
      + (h.early ? `<div class="tc-sub">Early in the season: five or more games in a row above last season's average, with the team he plays ranked for that stat on ${h.gamesNeeded}+ games. ${NBA_HOT_EARLY_READ} At 10 games a player moves to his own average, the version that did lean. Not a pick: off Picks and out of the entries.</div>`
      : `<div class="tc-sub">Five or more games in a row above his own average, with the team he plays ranked for that stat. Last season the number had usually caught up with him by then: the Under beat the Over, most of all against the softest teams. A lead, not a pick: off Picks and out of the entries, read again in January.</div>`
      + (h.players.some((p) => p.markets.some((m) => m.lastSeason != null)) ? `<div class="tc-sub">Under 10 games: five or more in a row above last season's average. ${NBA_HOT_EARLY_READ}</div>` : ''))
      // A run going on isn't the bet (2026-11-03): the owner wants the odds of it landing.
      + `<div class="tc-sub">Last season runs like these went on about ${h.early ? "77% of the time, but the Over at PrizePicks' number landed 53%" : "64% of the time, but the Over at PrizePicks' number landed 45%"}: the number has usually moved up by then.${h.early ? '' : " With 10+ games, last season's November and December landed about 4 points under the chance shown."}</div>`
      + ((h.players || []).some((p) => p.markets.some((m) => m.tested === false)) ? `<div class="tc-sub">${NBA_HOT_NEW_NOTE}</div>` : '');
    if (!h.ready) {
      return `<div class="nba-pp nba-hot">${head}<div class="tc-wait-note">Not enough games yet. A player needs ${h.gamesNeeded} games, and opponents are ranked once ${h.teamsNeeded} teams have played ${h.gamesNeeded}: ${h.teamsReady} have so far.</div></div>`;
    }
    return hotBodyHtml(h, head, !!state.nbaHotAll, 'data-action="nba-hot-all"', 'nba', (p) => `${esc(nbaNick(p.oppName))} · ${esc(soccerKick(p.commence))}${nbaCardInjTag(p)}`, (p, m) => nbaHotMarketHtml(p, m, h.flexBreakEven), (m) => NBA_HOT_MK[m.market], (m) => m.tested !== false);
  }
  const SOC_HOT_REPLAYED = new Set(['shots', 'sot', 'passes', 'tackles', 'clear', 'fouls', 'saves']);
  const HOT_LEAGUE = {
    // Blocked shots, hits and goalie saves, pass and rush attempts, rushing plus receiving yards, and
    // soccer's goals plus assists, fouls drawn and goals conceded joined on 2026-11-18. `allow`: how
    // "they allow the most …" reads where the name lowercased doesn't.
    nhl: { name: 'the NHL', games: 'games', face: 'nhl', rated: 'Last season runs like these went on about 47% of the time, whatever their length, so there is no percentage for each player. Blocked shots, hits and goalie saves weren\'t in that replay.',
      mk: { pts: 'Points', ast: 'Assists', goals: 'Goals', sog: 'Shots on goal', blocks: 'Blocked shots', hits: 'Hits', saves: 'Goalie saves' },
      allow: { saves: (w) => `give goalies the ${w} saves` } },
    nfl: { name: 'the NFL', games: 'games', face: 'nfl-espn', rated: 'Too few runs last season to put a percentage on them yet.',
      mk: { pass_yds: 'Passing yards', pass_td: 'Passing TDs', rush_yds: 'Rushing yards', rec: 'Receptions', rec_yds: 'Receiving yards', pass_att: 'Pass attempts', car: 'Rush attempts', rush_rec_yds: 'Rush+Rec yards' },
      allow: { rush_rec_yds: (w) => `allow the ${w} rushing and receiving yards` } },
    // Replayed through the site's own list, Nov 3, ESPN only. With 10+ starts 46.4% of 647 runs in 2024-25 and 45.9% of 704 in 2025-26.
    // With 5-9, measured against last season's average, 61.4% of 264 in 2025-26, 59-65 on teams held out. Nothing by stat, gap, length or opponent beat these across seasons.
    // The replay ran the first seven stats only: the three since have no "run goes on".
    // `replayed`: the stats that replay ran, listed first. The NHL's and NFL's have no percentage on
    // any stat, so their lists keep their own order.
    soccer: { name: 'soccer', games: 'starts', face: 'soccer', replayed: (m) => SOC_HOT_REPLAYED.has(m.market), goesOn: (m) => (!SOC_HOT_REPLAYED.has(m.market) ? null : m.lastSeason != null ? { pct: 60, of: '264 runs like it last season' } : { pct: 46, of: '1,351 runs like it, the last two seasons' }),
      rated: "“Run goes on” is his next start beating his average, not PrizePicks' number, which we have no history of in soccer. With 10+ starts the next start came back to about his average. Goals plus assists, fouls drawn and goals conceded joined on Nov 18, after that replay, so they have no percentage. ESPN stopped sending passes, tackles and clearances on Oct 12.",
      mk: { shots: 'Shots', sot: 'Shots on target', passes: 'Passes', tackles: 'Tackles', clear: 'Clearances', fouls: 'Fouls', saves: 'Saves', goal_ast: 'Goals + assists', fouls_drawn: 'Fouls drawn', conceded: 'Goals conceded' },
      allow: { fouls_drawn: (w) => `commit the ${w} fouls`, conceded: (w) => `score the ${w} goals` } },
  };
  function hotRowHtml(p, m, lg) {
    const most = m.pos <= m.of / 2, place = most ? m.pos : m.of - m.pos + 1, label = lg.mk[m.market], goes = lg.goesOn ? lg.goesOn(m) : null;
    const against = `${esc(hotAvg(m))} ${m.lastSeason != null ? 'last season' : 'season'}`;
    const w =`${place > 1 ? `${nbaHotOrd(place)} ` : ''}${most ? 'most' : 'fewest'}`;
    const allows = lg.allow && lg.allow[m.market] ? lg.allow[m.market](w) : `allow the ${w} ${label.toLowerCase()}`;
    return `<span class="hot-mk"><span class="hot-line"><b>${esc(label)}</b> · ${m.run} in a row · ${esc(String(m.last5))} last five, ${against}</span>`
      + `<span class="hot-line" title="Of ${m.of} teams ranked, for what they let opponents do in this stat">${esc(p.oppNick)} ${esc(allows)} <span class="tc-dfs">${m.third} team</span>${m.ranksOn ? ` · ranked on ${m.ranksOn} matches` : ''}</span>`
      + (goes ? `<span class="hot-line hot-goes" title="${goes.of}">Run goes on: about <b>${goes.pct}%</b></span>` : '') + '</span>';
  }
  function hotCardHtml(sport) {
    const h = state.hot[sport], lg = HOT_LEAGUE[sport];
    if (!h) return '';
    const head = `<div class="tc-head"><span class="tc-title">Hot players</span></div>`
      + `<div class="tc-sub">Five or more ${lg.games} in a row above his own average, or above last season's average with under 10 ${lg.games}, with the team he plays ranked for that stat${h.early ? ` on ${h.gamesNeeded}+ games${(h.players || []).some((p) => p.markets.some((m) => m.ranksOn)) ? ', or 3 where a row says so' : ''}` : ''}. Not tested in ${lg.name}, so it shows no side. ${lg.rated} A lead, not a pick: off Picks and out of the entries.</div>`;
    if (!h.ready) return `<div class="nba-pp nba-hot">${head}<div class="tc-wait-note">Not enough games read yet: opponents are ranked once ${h.teamsNeeded} teams have played ${h.gamesNeeded}, and ${h.teamsReady} have so far.</div></div>`;
    return hotBodyHtml(h, head, !!state.hotAll[sport], `data-action="hot-all" data-sport="${sport}"`, lg.face, (p) => `${esc(p.oppNick)} · ${esc(soccerKick(p.commence))}`, (p, m) => hotRowHtml(p, m, lg), (m) => lg.mk[m.market], lg.replayed);
  }
  // ---- The NBA board (2026-12-12, the owner's approved "NBA board": design/nba-desktop-, nba-phone-
  // and nba-search-open-, dark and light) ----------------------------------------------------------
  // Stacked on the Picks refresh and built from its pieces: rfHead's section heads, rfChip's chips,
  // the projection bar, the leg-row markup (rf-row) for Search props, the bars chart and the tiles'
  // windows. Top to bottom: the controls (Simple/Detailed, the entry size, Bars/Squares), the games
  // strip (a game picked filters every section), the jump menu, Top legs, Hot players, Every game's
  // price, Search props, Moneylines. Every number is the worker's; the board's are examples. Before
  // it (the page brief's step 7, 2026-11-17): Today's legs (the best leg large, the unders, the blocks
  // Mores), the props card, the moneylines over the price table, then Hot players.
  // The NHL tab is the same board (2026-12-12, the owner's approved "NHL board": design/nhl-board/): every
  // function below draws for nbSp, the tab being drawn, set by renderNba and renderNhl. Each sport's own
  // pieces (the clubs' names, its price board, its legs, its runs) are NB_SPORTS'.
  let nbSp = 'nba';
  const NB_SPORTS = {
    nba: { title: 'NBA', nick: (n) => nbaNick(n), codes: () => NBA_CODE_NICK, board: () => state.nba, open: 'nbaOpen', toggle: 'nba-toggle', ml: 'nba_ml',
      stats: ['pts', 'reb', 'ast', 'pra', 'pts_reb', 'pts_ast', 'reb_ast', 'threes', 'blk', 'stl', 'blk_stl', 'tov'],
      abbr: { pts: 'PTS', reb: 'REB', ast: 'AST', pra: 'PRA', pts_reb: 'P+R', pts_ast: 'P+A', reb_ast: 'R+A', threes: '3PM', blk: 'BLK', stl: 'STL', blk_stl: 'B+S', tov: 'TO' },
      short: { pts: 'Pts', reb: 'Reb', ast: 'Ast', pra: 'PRA', pts_reb: 'Pts+Reb', pts_ast: 'Pts+Ast', reb_ast: 'Reb+Ast', threes: '3PM', blk: 'Blk', stl: 'Stl', blk_stl: 'Blk+Stl', tov: 'TO' },
      words: { points: 'pts', pts: 'pts', point: 'pts', rebounds: 'reb', rebound: 'reb', reb: 'reb', boards: 'reb', assists: 'ast', assist: 'ast', ast: 'ast',
        pra: 'pra', 'pts+reb+ast': 'pra', 'pts+reb': 'pts_reb', 'pts+ast': 'pts_ast', 'reb+ast': 'reb_ast', threes: 'threes', three: 'threes', '3pm': 'threes', '3s': 'threes',
        blocks: 'blk', block: 'blk', blk: 'blk', steals: 'stl', steal: 'stl', stl: 'stl', 'blk+stl': 'blk_stl', 'blks+stls': 'blk_stl', turnovers: 'tov', turnover: 'tov', tov: 'tov', to: 'tov' },
      search: 'Search a player, team or stat (points, assists, PRA…)' },
    nhl: { title: 'NHL', nick: (n) => nhlNick(n), codes: () => NHL_CODE_NICK, board: () => state.nhl, open: 'nhlOpen', toggle: 'nhl-toggle', ml: 'nhl_ml',
      stats: ['pts', 'ast', 'sog', 'goals', 'blocks', 'hits', 'saves'],
      abbr: { pts: 'PTS', ast: 'AST', sog: 'SOG', goals: 'G', blocks: 'BLK', hits: 'HIT', saves: 'SV' },
      short: { pts: 'Pts', ast: 'Ast', sog: 'SOG', goals: 'Goals', blocks: 'Blk', hits: 'Hits', saves: 'Saves' },
      words: { points: 'pts', pts: 'pts', point: 'pts', assists: 'ast', assist: 'ast', ast: 'ast', shots: 'sog', shot: 'sog', sog: 'sog', 'shots on goal': 'sog',
        goals: 'goals', goal: 'goals', g: 'goals', blocks: 'blocks', block: 'blocks', blk: 'blocks', 'blocked shots': 'blocks', hits: 'hits', hit: 'hits',
        saves: 'saves', save: 'saves', sv: 'saves', 'goalie saves': 'saves' },
      search: 'Search a player, team or stat (points, shots, saves…)' },
    // The Soccer board (2026-12-12): its own strip, table and search (socFixtures, socPriceHtml,
    // socSearchHtml); the shared parts read only its name, its board and its row toggle.
    soccer: { title: 'Soccer', nick: (n) => String(n || ''), codes: () => ({}), board: () => state.soccer, open: 'soccerOpen', toggle: 'soccer-toggle', ml: 'soccer_fav',
      stats: [], abbr: {}, short: {}, words: {}, search: 'Search a player or club' },
    // The NFL board (2026-12-12): the week's games (nflWeek); the props read's six stats.
    nfl: { title: 'NFL', nick: (n) => nbaNick(n), codes: () => ({}), board: () => state.nfl, open: 'nflOpen', toggle: 'nfl-toggle', ml: 'nfl_ml',
      stats: ['pass_yds', 'rec_yds', 'rush_yds', 'rec', 'rush_rec', 'pass_td'],
      abbr: { pass_yds: 'PYD', rec_yds: 'RYD', rush_yds: 'RUS', rec: 'REC', rush_rec: 'R+R', pass_td: 'PTD' },
      short: { pass_yds: 'Pass yds', rec_yds: 'Rec yds', rush_yds: 'Rush yds', rec: 'Catches', rush_rec: 'Rush+Rec', pass_td: 'Pass TDs' },
      words: { passing: 'pass_yds', pass: 'pass_yds', 'pass yards': 'pass_yds', receiving: 'rec_yds', 'rec yards': 'rec_yds', rushing: 'rush_yds', rush: 'rush_yds', catches: 'rec', receptions: 'rec', rec: 'rec', tds: 'pass_td', touchdowns: 'pass_td', td: 'pass_td' },
      search: 'Search a player, team or stat (passing, catches, rushing…)' },
  };
  const nbCfg = () => NB_SPORTS[nbSp];
  const nbNick = (n) => nbCfg().nick(n);
  // The game picked on a tab's strip, its search sort and "every line": one each a sport.
  const nbPer = (k) => (state[k] && typeof state[k] === 'object' ? state[k][nbSp] : undefined);
  const NB_JUMPS = [['.nb-legs', 'Top legs', 'legs'], ['.nb-hot', 'Hot players', 'hot'], ['.nb-price', 'Prices', 'price'], ['.nb-search', 'Search props', 'props'], ['.nb-mls', 'Moneylines', 'ml']];
  const nbJumpHtml = (jumps = NB_JUMPS) => '<nav class="pk-jump nb-jump" aria-label="Jump to a section">'
    + jumps.map(([to, l, c]) => `<button type="button" class="pk-jl" data-action="pk-jump" data-to="${to}"><i class="pk-jd jd-${c}" aria-hidden="true"></i>${l}</button>`).join('') + '</nav>';
  // A club's code from its full name ("Minnesota Timberwolves": MIN): the team-form read's, else the
  // code its nickname has.
  function nbCode(name) {
    const c = teamFormClub(nbSp, name);
    if (c && c.code) return c.code;
    const n = nbNick(name), codes = nbCfg().codes();
    return Object.keys(codes).find((k) => codes[k] === n) || n;
  }
  // A game not today carries its day (2026-12-12, the NHL board: Sunday's 10:10 AM moneyline read as today's).
  const nbTime = (iso) => (propDayName(ptDayOf(Date.parse(iso)), Date.now()) === 'today' ? propKick(iso) : soccerKick(iso));
  // The day's games still to start: the props read's (the day propDay picks), with the price board's
  // of that day it doesn't have. One id for a game across both and the PrizePicks log: the odds
  // feed's event id.
  function nbGames(now = Date.now()) {
    const pr = propData(nbSp);
    const pd = pr ? propDay(nbSp, pr.games, pr.underway, now) : null;
    const bd = nbCfg().board(), d = bd && Array.isArray(bd.games) ? bd : null;
    const sp = d ? mlDaySplit(d.games, now) : null;
    const day = pd ? pd.day : sp && sp.day;
    const out = new Map();
    const add = (g, ab) => {
      const t = Date.parse(g.commence);
      if (!(t > now) || !day || ptDayOf(t) !== day || out.has(g.id)) return;
      out.set(g.id, { id: String(g.id), commence: g.commence, away: g.away, home: g.home,
        awayAb: (ab && g.awayAb) || nbCode(g.away), homeAb: (ab && g.homeAb) || nbCode(g.home) });
    };
    for (const g of (pr && pr.games) || []) add(g, true);
    for (const g of (d && d.games) || []) add(g, false);
    return [...out.values()].sort((a, b) => Date.parse(a.commence) - Date.parse(b.commence));
  }
  // The game picked on the strip, or 'all' once it has started or left the list.
  function nbGamePicked(games) {
    const g = nbPer('nbGame');
    return g && g !== 'all' && games.some((x) => x.id === g) ? g : 'all';
  }
  // A player's game among the day's, by his club and the start (Hot players carry no game id).
  const nbGameOfTeam = (games, team, commence) => games.find((g) => (g.awayAb === team || g.homeAb === team)
    && Math.abs(Date.parse(g.commence) - Date.parse(commence)) < 6 * 3600e3) || null;
  // A game's injuries from the team-form read: everyone listed out or day to day on both sides.
  function nbGameInj(g) {
    const l = teamFormInjOf(nbSp, { name: g.away }, { name: g.home }, Date.parse(g.commence));
    return l ? l.reduce((a, t) => a + (t.out || []).length + (t.gtd || []).length, 0) : null;
  }
  // The props read's numbers a game: players with a PrizePicks line (every player listed while there
  // are none), and players with a number at 54%+ (an out player isn't one, as on the props card).
  function nbGameProps(g) {
    const d = propData(nbSp);
    const i = d ? (d.games || []).findIndex((x) => String(x.id) === g.id) : -1;
    if (i < 0) return { players: 0, strong: 0 };
    const ps = (d.players || []).filter((p) => p.g === i);
    const lined = ps.filter((p) => p.lines && Object.keys(p.lines).length).length;
    let strong = 0;
    for (const p of ps) {
      if (injOut(p)) continue;
      if (Object.keys(PROP_STATS[nbSp]).some((s) => { const v = propView(nbSp, d, d.games[i], p, s); return v.p != null && Math.max(v.fair, 100 - v.fair) >= PROP_STRONG; })) strong++;
    }
    return { players: lined || ps.length, strong };
  }
  // The controls in one panel, as the board has them: View, Entry size (its break-even in the label),
  // Last games. The buttons are the site's own (leg-view, entry-size, trend-look).
  function nbControlsHtml(noLook) {
    const view = pickLegView();
    const size = PP_BREAK_EVEN[state.entrySize] ? state.entrySize : 2;
    const be = PP_BREAK_EVEN[size];
    const name = be[0].replace(/(power|flex)$/, (w) => w[0].toUpperCase() + w.slice(1));
    const look = state.trendLook === 'squares' ? 'squares' : 'bars';
    const seg = (lbl, items) => `<div class="nb-ctl"><span class="nb-ck" id="${lbl[0]}">${lbl[1]}</span><div class="rf-seg" role="group" aria-labelledby="${lbl[0]}">${items}</div></div>`;
    const btn = (on, attrs, l) => `<button type="button" class="pk-sz${on ? ' on' : ''}" ${attrs} aria-pressed="${on}">${l}</button>`;
    return '<div class="nb-panel">'
      + seg([nbSp + 'ViewLbl', 'View'], [['simple', 'Simple'], ['detailed', 'Detailed']].map(([v, l]) => btn(v === view, `data-action="leg-view" data-view="${v}"`, l)).join(''))
      + seg([nbSp + 'SizeLbl', `Entry size · ${esc(name)} needs ${be[1]}%`], [2, 3, 4, 5, 6].map((n) => btn(n === size, `data-action="entry-size" data-n="${n}"`, n)).join(''))
      + (noLook ? '' : seg([nbSp + 'LookLbl', 'Last games'], [['bars', 'Bars'], ['squares', 'Squares']].map(([v, l]) => btn(v === look, `data-action="trend-look" data-look="${v}"`, l)).join('')))
      + '</div>';
  }
  // The games strip: All, then each game with its start, both marks and codes, its players with a
  // line, a gray injuries badge and a sky one for its numbers at 54%+. Earliest first.
  function nbStripHtml(games, game) {
    const all = `<button type="button" class="rf-game pk-game nb-all${game === 'all' ? ' on' : ''}" data-action="nba-game" data-sport="${nbSp}" data-game="all" aria-pressed="${game === 'all'}"><b>All</b><span>${games.length} game${games.length === 1 ? '' : 's'}</span></button>`;
    const one = (g) => {
      const n = nbGameProps(g), inj = nbGameInj(g);
      const club = (c) => `<span class="nb-gc">${clubMarkHtml(nbSp, c, 16)}${esc(c)}</span>`;
      return `<button type="button" class="rf-game pk-game nb-g${game === g.id ? ' on' : ''}" data-action="nba-game" data-sport="${nbSp}" data-game="${esc(g.id)}" aria-pressed="${game === g.id}" aria-label="${esc(`${g.away} at ${g.home}, ${nbTime(g.commence)}`)}">`
        + `<span class="nb-gt">${esc(nbTime(g.commence))}</span><span class="nb-gm">${club(g.awayAb)}<i>@</i>${club(g.homeAb)}</span>`
        + `<span class="nb-gp">${n.players} player${n.players === 1 ? '' : 's'}</span>`
        + ((inj || n.strong) ? `<span class="nb-gb">${inj ? `<span class="nb-bi">${inj} inj</span>` : ''}${n.strong ? `<span class="nb-bs">${n.strong} at ${PROP_STRONG}%+</span>` : ''}</span>` : '')
        + '</button>';
    };
    return `<div class="nb-strip"><div class="nb-sh"><span class="nb-ck">Games · tap one to filter the page</span><span>earliest first</span></div>`
      + `<div class="rf-games nb-games" role="group" aria-label="Show one game">${all}${games.map(one).join('')}</div></div>`;
  }

  // ---- Top legs ----
  // A leg at the props read's projection where it has the player and the stat: the one Search props
  // shows, so a player's number reads the same in both (2026-12-12; the README's open question, Cooper
  // Flagg's assists 6.4 here and 6.8 there on Dec 10). The log's own (x.proj) is a plain blend of his
  // game averages; the props read's is his rate a minute times his last five's minutes, the one the
  // Nov 7 replay found closer on every stat. The log's stays where the read doesn't have him.
  function nbProjOf(x) {
    const s = (x && x.spec) || {};
    const d = propData(nbSp);
    if (!d || !s.market) return x.proj;
    const id = s.playerId != null ? String(s.playerId) : null;
    const nm = String(s.player || '').toLowerCase();
    const p = (d.players || []).find((q) => (id && String(q.id) === id) || (!id && String(q.name).toLowerCase() === nm));
    return p && p.proj && typeof p.proj[s.market] === 'number' ? p.proj[s.market] : x.proj;
  }
  const nbAtProj = (x) => { const v = nbProjOf(x); return v === x.proj ? x : { ...x, proj: v }; };
  // The books' chance of the leg's side at its line: the sharp books' where they price it, else
  // DraftKings' two prices de-vigged (as the bars' Books box has it). Null on neither.
  function legBooksOf(x) {
    const s = (x && x.spec) || {}, line = s.pp && typeof s.pp.line === 'number' ? s.pp.line : null;
    const o = x && Array.isArray(x.dkOu) ? x.dkOu : null;
    const imp = (a) => (a > 0 ? 100 / (a + 100) : -a / (-a + 100));
    return !x || line == null ? null
      : typeof x.sharp === 'number' ? { p: x.sharp, src: 'sharp', title: "The sharp books' chance at this line, de-vigged" }
      : x.kind === 'nfl_ptd' && typeof x.p === 'number' ? { p: x.p, src: 'sharp', title: "The sharp books' chance at this line, de-vigged" }
      : o && o[0] === line && typeof o[1] === 'number' && typeof o[2] === 'number'
        ? { p: Math.round(imp(s.side === 'Over' ? o[1] : o[2]) / (imp(o[1]) + imp(o[2])) * 1000) / 10, src: 'DK', title: `DraftKings' chance at ${line}, its two prices de-vigged` }
        : null;
  }
  // The six tiles: L5, L10, the season, home or away, tonight's opponent, the books.
  function nbTilesHtml(x) {
    const t = trendAtLeg(x);
    const ws = t && Array.isArray(t.vals) && typeof t.line === 'number' ? trendWindows(t, legOppCode(x), false, legVenue(x)) : [];
    const bk = legBooksOf(x);
    const tile = (k, v, n, cls, title) => `<span class="nb-tile${cls ? ` ${cls}` : ''}" role="listitem"${title ? ` title="${esc(title)}"` : ''}><span>${esc(k)}</span><b>${v}</b><span class="nb-tn">${esc(n)}</span></span>`;
    const out = ws.map((w) => tile(w.k, `${Math.round(w.rate)}%`, `${w.hit}/${w.n}`, '', w.title));
    if (bk) out.push(tile(bk.src === 'DK' ? 'DK' : 'Books', `${Math.round(bk.p)}%`, bk.src === 'DK' ? 'book' : bk.src, 'bk', bk.title));
    return out.length ? `<div class="nb-tiles" role="list" aria-label="How often the pick landed">${out.join('')}</div>` : '';
  }
  // His last ten as bars: the caption with his average and the line, then the chart the leg cards
  // draw (trendChartHtml), each game over the club he played. Squares when the setting says so.
  function nbChartHtml(x) {
    const t = trendAtLeg(x);
    if (!t || !Array.isArray(t.vals) || !t.vals.length || typeof t.line !== 'number') return '';
    if (state.trendLook === 'squares') return trendBarsHtml(t, nbSp);
    const gs = trendGamesOf(t).slice(-10);
    if (!gs.length) return '';
    const avg = Math.round(gs.reduce((a, e) => a + e.v, 0) / gs.length * 10) / 10;
    return `<div class="nb-chart"><div class="nb-chh"><span>${esc(legStatWord(x) || 'Last games')}, last ${gs.length} · avg ${esc(String(avg))}</span>`
      + `<span><i aria-hidden="true"></i>${x.lineSet ? 'Your line' : 'PrizePicks'} ${esc(String(t.line))}</span></div>`
      + trendChartHtml(t, legOppCode(x), nbSp) + '</div>';
  }
  // A card's chips, in the board's order: injuries, the projection the wrong side of the line, no book
  // yet or model only, history, the read's age, the same game, his minutes. "Same game" is a plain
  // fact on this board (an outline on Picks').
  function nbCardChips(x, ctx) {
    const out = [];
    const s = x.spec || {};
    const it = injuryTag(x);
    if (it) for (const t of it.parts || [it.text]) out.push(rfChip(it.warn ? 'w' : 'n', t));
    const k = rfCushion(x);
    if (k && k.c < 0) out.push(rfChip('w', `Projection ${k.over ? 'under' : 'over'} the line`));
    if (typeof x.sharp !== 'number' && !x.pIsSharp) { if (nbSp === 'nba') out.push(rfChip('n', 'Model only · no sharp book')); }
    else if (!(Array.isArray(x.dkOu) && typeof x.dkOu[0] === 'number') && !(s.book && s.book.line != null)) out.push(rfChip('w', 'No book yet'));
    const l = rfLastTen(x);
    if (l && l.gs.length === 10 && l.hits <= 4) out.push(rfChip('f', `History disagrees · hit ${l.hits} of 10`));
    const ra = x.lineSet ? null : readAgeTag(x);
    if (ra && ra.stale) out.push(rfChip('w', ra.text.replace(': ', ' · ')));
    if (x.lineSet) out.push(rfChip('n', 'Your line'));
    const sg = ctx && ctx.same && ctx.same.get(pickLeg(x).id);
    if (sg) out.push(rfChip('n', sg === pickShortName(x) ? 'Same player as another leg' : `Same game as ${sg}`));
    // The NHL's (2026-12-12, the NHL board): DraftKings' own chance at the line beside the model's, its
    // two prices de-vigged, while no sharp book prices points or assists; the starting goalies; his
    // time on ice.
    const bk = nbSp === 'nhl' ? legBooksOf(x) : null;
    if (bk && bk.src === 'DK') out.push(rfChip('n', `DK says ${Math.round(bk.p)}%`));
    const gn = nbSp === 'nhl' ? goalieNote(x) : null;
    if (gn) out.push(gn.text === 'check the goalie' ? rfChip('w', 'Check the goalie') : rfChip('n', `Goalies: ${gn.text}`));
    const mins = legMinutes(nbSp, s.playerId);
    if (mins) out.push(nbSp === 'nhl' ? rfChip('n', `${toiText(mins.min)} on ice last 5`)
      : legMinutesMoved(nbSp, mins) ? rfChip('n', `Playing ${mins.min > mins.mw ? 'more' : 'less'}: ${mins.min} min`) : rfChip('n', `${mins.min} min last 5`));
    return out.length ? `<div class="rf-chips">${out.join('')}</div>` : '';
  }
  // A Top legs card's minutes and opponent (2026-12-28, the owner: "for the top legs let's also add
  // this ... the NFL and also the NHL"), as the Hot cards say it: "Minutes 23.5 → 24 (up 0.5) ·
  // Warriors allow the 11th most pts+ast". His usual against his last five (the NHL's ice time over ten
  // games against the last five); the NFL has no minutes, so only the opponent. The rank is the props
  // read's (allow), over the whole season, as the Hot cards rank it (2026-12-29). A moneyline card has neither.
  const NB_ALLOW_MK = { pass_tds: 'pass_td', passing_tds: 'pass_td', points: 'pts', rebounds: 'reb', assists: 'ast', blocks: 'blk', steals: 'stl', shots_on_goal: 'sog', shots: 'sog' };
  // " (5th fewest lately)": the club's rank over the props read's last 45 days, beside the season's
  // (2026-12-29, the owner: "Lakers allow the 14th most threes (5th fewest lately)"). By its code, else
  // its full name off the read's games, else its nickname. Nothing where the read hasn't loaded.
  function allowLately(sp, mk, code, name) {
    const d = state.props && state.props[sp];
    const a = d && d.allowRecent && d.allowRecent[NB_ALLOW_MK[mk] || mk];
    if (!a || !a.of || !a.t) return '';
    let c = code || null;
    if (!c && name) {
      const gs = Array.isArray(d.games) ? d.games : Object.values(d.games || {});
      const g = gs.find((x) => x && (x.home === name || x.away === name));
      c = g ? (g.home === name ? g.homeAb : g.awayAb) : null;
      if (!c) { const nick = String(name).split(' ').pop(), codes = propCodes(sp); c = Object.keys(codes).find((k) => codes[k] === nick || name.endsWith(` ${codes[k]}`)) || null; }
    }
    const pos = c ? a.t[c] : null;
    if (!pos) return '';
    const most = pos <= a.of / 2, place = most ? pos : a.of - pos + 1;
    return ` (${place > 1 ? `${nbaHotOrd(place)} ` : ''}${most ? 'most' : 'fewest'} lately)`;
  }
  function nbCardFootText(x, sp) {
    const s = (x && x.spec) || {};
    if (!s.market || !s.player || pickIsTeam(x) || /^(ml|moneyline|h2h)$/i.test(String(s.market))) return '';
    // Picks' own minutes can come without his usual (its NHL ones did before Dec 28): the props read's then.
    const d = state.props && state.props[sp];
    let mins = legMinutes(sp, s.playerId);
    if (mins && typeof mins.mw !== 'number' && d && Array.isArray(d.players)) {
      const q = d.players.find((p) => String(p.id) === String(s.playerId));
      if (q && typeof q.min === 'number' && typeof q.mw === 'number') mins = { min: q.min, mw: q.mw };
    }
    return footLine(sp, s.market, mins, legOppCode(x));
  }
  // The line itself, for a sport, a stat, his minutes ({ min, mw }) and tonight's opponent's code: the
  // Top legs cards' and the Search props rows' (2026-12-29, the owner: "For the search bar when looking up
  // a player, let's also add that").
  function footLine(sp, market, mins, opp) {
    const r1 = (v) => String(Math.round(v * 10) / 10);
    const d = state.props && state.props[sp];
    let mt = '';
    if (mins && typeof mins.mw === 'number' && typeof mins.min === 'number') {
      const dd = Math.round((mins.min - mins.mw) * 10) / 10;
      mt = `${sp === 'nhl' ? 'Ice time' : 'Minutes'} ${r1(mins.mw)} → ${r1(mins.min)} (${dd ? `${dd > 0 ? 'up' : 'down'} ${r1(Math.abs(dd))}` : 'no change'})`;
    }
    const mk = NB_ALLOW_MK[market] || market;
    const a = d && d.allow && d.allow[mk];
    const pos = a && opp && a.t ? a.t[opp] : null;
    let al = '';
    if (pos && a.of) {
      const most = pos <= a.of / 2, place = most ? pos : a.of - pos + 1;
      const w = `${place > 1 ? `${nbaHotOrd(place)} ` : ''}${most ? 'most' : 'fewest'}`;
      const nick = propCodes(sp)[opp] || opp;
      const lg = HOT_LEAGUE[sp];
      al = lg ? `${nick} ${lg.allow && lg.allow[mk] ? lg.allow[mk](w) : `allow the ${w} ${String(lg.mk[mk] || mk).toLowerCase().replace(/\btds\b/, 'TDs')}`}`
        : `${nick} allow the ${w} ${NBA_HOT_ALLOW[mk] || String(NBA_HOT_MK[mk] || mk).toLowerCase()}`;
      al += allowLately(sp, mk, opp, null);
    }
    return [mt, al].filter(Boolean).join(' · ');
  }
  // A Top legs card: the face, the name over the pick and team · game · start, the big chance and
  // whose it is; the chips; DraftKings' line and the gap to the entry size's bar; the projection
  // against the line, drawn; the six tiles; his last ten as bars; Why opens the leg's full card.
  function nbCardHtml(x0, ctx, lead) {
    // The NHL's chance is the model's from its own projection (x.proj), so its card keeps that one.
    const x = nbSp === 'nba' ? nbAtProj(x0) : x0;
    const lg = pickLeg(x), id = esc(lg.id);
    const on = !!state.slip[offerLeg(lg)];
    const opened = PICK_OPEN.has(lg.id);
    const pk = rfPick(x);
    const s = x.spec || {};
    const m = rfMeasure(x);
    const k = rfCushion(x);
    // The gap to the entry size's bar from the big chance, the model's where no book prices it (the NHL's).
    const be = PP_BREAK_EVEN[state.entrySize] || PP_BREAK_EVEN[2];
    const vd = m.vd != null ? m.vd : typeof x.p === 'number' ? Math.round((x.p - be[1]) * 10) / 10 : null;
    const bar = vd != null ? rfChip('n', `${rfNum(Math.abs(vd))} ${vd < 0 ? 'below' : 'over'} ${state.entrySize || 2}-pick bar`) : '';
    const dk = rfDkHtml(x) + legMlHtml(x);
    const simple = pickLegView() === 'simple';
    const ft = nbCardFootText(x, nbSp);
    return `<article class="nb-card${lead ? ' lead' : ''}${on ? ' on' : ''}">`
      + `<div class="nb-ct">${pickFace(x, 44)}<div class="nb-cw"><h3>${esc(pk.name)}</h3>${pk.side ? `<p class="nb-cp">${esc(`${pk.side} ${pk.line} ${pk.rest}`.trim())}</p>` : ''}`
      + `<p class="nb-cs">${esc([pickIsTeam(x) ? '' : s.team, pickGameLabel(x), nbTime(x.commence)].filter(Boolean).join(' · '))}</p></div>`
      + `<div class="nb-cn"><b class="${m.up ? 'up' : ''}">${pct0(x.p)}</b><span>${rfSrc(x)} chance</span></div></div>`
      + nbCardChips(x, ctx)
      + (ft ? `<p class="nb-cmo">${esc(ft)}</p>` : '')
      + ((dk || bar) ? `<div class="nb-cd">${dk}${bar}</div>` : '')
      + (k ? `<p class="nb-cl">Proj ${rfNum(k.proj)} · line ${esc(String(k.line))} · ${rfCushText(k)}</p>${simple ? '' : rfProjBarHtml(x, true)}` : '')
      + (simple ? '' : nbTilesHtml(x) + nbChartHtml(x))
      + `<div class="nb-cf"><button type="button" class="nb-why lc-nb" data-action="leg-open" data-leg="${id}" aria-expanded="${opened}">Why: injuries, his games, every book ${opened ? '▴' : '▾'}</button>`
      + `<button type="button" class="rf-btn nb-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${id}" aria-pressed="${on}">${on ? '★ Added' : '☆ Add'}</button></div>`
      + (opened ? rfOpenCard(x, ctx) : '')
      + '</article>';
  }
  // The record over the unders: the sharp books' 54%+ legs at PrizePicks' first line.
  function nbUnderRec() {
    const r = (state.nbaPp && state.nbaPp.record) || {};
    const by = r.sharp && r.sharp.byBand;
    const c = ['54-58', '58+'].map((k) => (by && by[k]) || { n: 0, hit: 0 }).reduce((a, x) => ({ n: a.n + x.n, hit: a.hit + x.hit }), { n: 0, hit: 0 });
    return c.n ? `sharp 54%+: <b>${c.hit} of ${c.n}</b>` : '';
  }
  // The groups held off Picks, under the unders: the blocks Mores, a line and their cards.
  function nbHeldHtml(blks, ctx) {
    if (!blks.length) return '';
    const m = state.nbaPp && state.nbaPp.record && state.nbaPp.record.blkMore;
    const hk = state.picks && state.picks.kinds && state.picks.kinds.nba_blk_more;
    const held = hk && hk.held && hk.held.since ? hk.held : null;
    const s = m && m.since;
    const bits = [held ? `off Picks since ${esc(shortDay(held.since) || held.since)}` : 'on Picks',
      s && s.n ? `${s.hit} of ${s.n} since ${esc(shortDay(s.from) || s.from)}` : '', held ? 'still graded' : ''].filter(Boolean);
    return `<div class="nb-held"><p class="nb-hh"><b>Blocks: More</b> · ${bits.join(' · ')}</p>`
      + `<div class="nb-cards">${blks.map((x) => nbCardHtml(x, ctx, false)).join('')}</div></div>`;
  }
  function nbLegsHtml(game, ctx) {
    const d = state.nbaPp;
    const inGame = (x) => game === 'all' || String((x.spec && x.spec.gamePk) || '') === game;
    const picks = nbaPicksProps();
    const unders = nbaUnderLegs(picks).filter(inGame), blks = nbaBlkLegs(picks).filter(inGame);
    const how = !!(state.prHow && state.prHow['nba-unders']);
    const rec = nbUnderRec();
    const help = `PrizePicks unders${rec ? ` · ${rec}` : ''} · <button type="button" class="rf-link" data-action="pr-how" data-sport="nba-unders" aria-expanded="${how}">How to read this ${how ? '▾' : '▸'}</button>`;
    const r = (d && d.record) || {};
    const howBody = how ? `<div class="nb-how"><p>The sharp books' chance the under lands at PrizePicks' line: FanDuel, Pinnacle and the exchanges, de-vigged, the middle of them. Best first; a leg they haven't priced yet shows the model's chance, and says so. Rotation players only (20+ minutes).</p>`
      + nbaOversLineHtml(r.overs) + ppCloseLineHtml(r) + ppGameLineHtml(r.byGame) + '</div>' : '';
    // Rebounds Less, held off Picks by hand since Nov 24: a line, Why opening the rest.
    const k = state.picks && state.picks.kinds && state.picks.kinds.nba_reb_gap;
    const why = !!(state.prHow && state.prHow['nba-reb']);
    const kr = (k && k.record) || {};
    const held = k && k.held && k.held.since
      ? `<p class="rf-note nb-hn">Rebounds Less above the sharp line is off Picks since ${esc(shortDay(k.held.since) || k.held.since)}${kr.n ? ` (${kr.hit} of ${kr.n} landed)` : ''}. <button type="button" class="rf-link" data-action="pr-how" data-sport="nba-reb" aria-expanded="${why}">Why ${why ? '▾' : '▸'}</button></p>`
        + (why ? `<p class="rf-note">Under the 54.2% a 6-Flex needs a leg, so it came off by hand; it stays logged and graded, and its lines are in Search props.</p>` : '') : '';
    const wait = !d ? '<p class="rf-note">Loading the PrizePicks log…</p>'
      : `<p class="rf-note">${game !== 'all' ? 'No leg in this game clears the bar.' : (d.legs || []).some((x) => Date.parse(x.commence) > Date.now())
        ? 'No rotation players among the logged lines yet.' : 'PrizePicks has not posted lines for the next games yet: they are read as soon as it does.'}</p>`;
    return `<section class="rf-sec nb-legs" aria-labelledby="${nbSp}LegsH">${rfHead(nbSp + 'LegsH', 'Top legs', 'legs', help)}${howBody}${held}`
      + (unders.length ? `<div class="nb-cards">${unders.map((x, i) => nbCardHtml(x, ctx, i === 0)).join('')}</div>` : wait)
      + nbHeldHtml(blks, ctx) + '</section>';
  }

  // The NHL's Top legs (2026-12-12, the NHL board): the PrizePicks Mores, the model's chance (no sharp
  // book prices points or assists), the best one still open first and amber (the old tab's "Best NHL
  // leg still open"), the Mores' record at the bar over them, the retired unders' under the note.
  function nbNhlLegsHtml(game, ctx, more) {
    const d = state.nhlPp;
    const inGame = (x) => game === 'all' || String((x.spec && x.spec.gamePk) || x.game_id || '') === game;
    const legs = more.filter(inGame);
    const r = (d && d.record) || {};
    const m = r.more || {};
    const how = !!(state.prHow && state.prHow['nhl-more']), why = !!(state.prHow && state.prHow['nhl-unders']);
    const at = m.atBar && m.atBar.n ? ` · at ${esc(String(m.bar))}%+: <b>${m.atBar.hit} of ${m.atBar.n}</b>` : '';
    const help = `PrizePicks: More · model chance${at} · <button type="button" class="rf-link" data-action="pr-how" data-sport="nhl-more" aria-expanded="${how}">How to read this ${how ? '▾' : '▸'}</button>`;
    const howBody = how ? `<div class="nb-how"><p>The chance the skater gets past PrizePicks' line, a point or an assist, from his scoring rate this season and last. Regulars (15+ minutes), at ${PP_MORE_MIN}%+. Read when PrizePicks posts and again before puck drop. "DK says" is DraftKings' own chance at the line, its two prices with the vig taken out.</p>${ppMoreLineHtml(m, 'More')}</div>` : '';
    const note = `<p class="rf-note nb-hn">The model reads each skater's scoring rate this season and last.${r.graded ? ` Unders are no longer listed (${r.hit} of ${r.graded} landed).` : ''} <button type="button" class="rf-link" data-action="pr-how" data-sport="nhl-unders" aria-expanded="${why}">Why ${why ? '▾' : '▸'}</button></p>`
      + (why ? `<p class="rf-note">Their reads were paused on Oct 25, at 39 of 84 at PrizePicks' lines; from Oct 27 the tab lists the More side, which had landed where the model leaned that way.</p>` : '');
    const wait = !d ? '<p class="rf-note">Loading the PrizePicks log…</p>'
      : `<p class="rf-note">${game !== 'all' ? 'No leg in this game clears the bar.' : (d.legs || []).some((x) => Date.parse(x.commence) > Date.now())
        ? `No More at ${PP_MORE_MIN}%+ among the lines read so far.` : 'PrizePicks has not posted NHL lines for the next games yet: they are read as soon as it does, and again about 90 minutes before puck drop.'}</p>`;
    return `<section class="rf-sec nb-legs" aria-labelledby="nhlLegsH">${rfHead('nhlLegsH', 'Top legs', 'legs', help)}${howBody}${note}`
      + (legs.length ? `<div class="nb-cards">${legs.map((x, i) => nbCardHtml(x, ctx, i === 0)).join('')}</div>` : wait) + '</section>';
  }

  // ---- Hot players ----
  // A run's card: the face, the name, team · opponent · start; the run in pink and how much the
  // opponent allows; his last five against his average; his last ten; the replay's two numbers (the
  // run going on, the side at PrizePicks' number); a lead, not a pick.
  // The NHL's (2026-12-12, the NHL board): the site's NHL runs, its words (HOT_LEAGUE.nhl); untested in
  // the NHL, so "No side shown" where the NBA has its two numbers.
  const nbHotMk = (k) => (HOT_LEAGUE[nbSp] ? HOT_LEAGUE[nbSp].mk[k] : NBA_HOT_MK[k]) || k;
  function nbHotCardHtml(p, m, rest) {
    const most = m.pos <= m.of / 2, place = most ? m.pos : m.of - m.pos + 1;
    const opp = p.oppNick || nbNick(p.oppName);
    const w = `${place > 1 ? `${nbaHotOrd(place)} ` : ''}${most ? 'most' : 'fewest'}`;
    const lg = HOT_LEAGUE[nbSp] || null, soc = nbSp === 'soccer';
    const allows = (lg ? `${opp} ${lg.allow && lg.allow[m.market] ? lg.allow[m.market](w) : `allow the ${w} ${nbHotMk(m.market).toLowerCase().replace(/\btds\b/, 'TDs')}`}`
      : `${opp} allow the ${w} ${NBA_HOT_ALLOW[m.market] || String(nbHotMk(m.market)).toLowerCase()}`)
      + (soc ? '' : allowLately(nbSp, m.market, null, p.oppName));
    const { untested, r } = nbaHotRead(m);
    const tile = (k, v, title) => `<div class="nb-ht"${title ? ` title="${esc(title)}"` : ''}><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
    // The NBA's as Picks' (2026-12-17, the owner: "switch the NBA tab hot cards to match"): how many of
    // his last ten went over tonight's number, else the last one posted, dated, with the Over under it,
    // those boxes lit; his minutes; the chance at the foot. No number ever: the run, boxes over his average.
    // The NHL's and NFL's the same way from PrizePicks' last number (2026-12-18), where it posted one.
    const nba = !lg && !soc, counted = nba || (!!lg && !soc);
    const ln = counted ? (m.line != null ? { l: m.line, d: null, cleared: m.cleared } : m.lastLine || null) : null;
    const cells = Array.isArray(m.last10) ? m.last10.map((v, i) => `<b class="${(ln ? v != null && v > ln.l : Array.isArray(m.up) && m.up[i] === 1) ? 'u' : ''}">${esc(String(v))}</b>`).join('') : '';
    const be = (state.nbaPp && state.nbaPp.hot && state.nbaPp.hot.flexBreakEven) || PP_BREAK_EVEN[6][1];
    const pct = (v) => `${Number(v).toFixed(1)}%`;
    const note = ln ? hcOld(ln) || hcAlso(m) : '';
    const hit = !counted || (!nba && !ln) ? '' : `<div class="nb-ht nb-hit"><b${ln && ln.d ? ' class="old"' : ''}>${esc(ln ? `${ln.cleared} of ${(m.last10 || []).filter((v) => v != null).length}` : `${m.run} in a row`)}</b>`
      + `<span>${esc(ln ? `Over ${ln.l}` : 'above his average')}</span>${note ? `<i class="nb-hdk">${hcAlsoHtml(note)}</i>` : ''}</div>`;
    const mins = nba && p.minBefore != null && p.min5 != null ? `<div class="cd-min"><span>Minutes</span><b>${esc(`${rfNum(p.minBefore)} → ${rfNum(p.min5)}`)}</b><span>last 5 v the 15 before</span></div>` : '';
    const chance = !nba ? '' : r ? (!r.even && r.rate >= be ? `<span class="hr-tag">${esc(`${r.side || 'Under'} lean · ${pct(r.rate)} over two seasons`)}</span>`
      : `<span class="nb-cap">${esc(r.side ? `About even: ${r.side} ${pct(r.rate)}, short of the ${be}% a flex needs` : `No side: the Under landed ${pct(r.rate)} over two seasons`)}</span>`)
      : `<span class="nb-cap">${esc(untested ? 'Not replayed on this stat: no side' : 'Too few runs to put a % on')}</span>`;
    const foot = m.line == null && m.read && m.third === 'soft' ? " · tonight's PP number read about an hour before tip" : '';
    return `<article class="nb-hc">`
      + `<div class="nb-hct">${avatarHtml({ sport: nbSp, playerId: p.id, team: p.team, name: p.name, size: 40 })}<div><h3>${esc(p.name)}</h3>`
      + `<span>${esc(`${p.team} · ${p.isHome ? 'v' : '@'} ${opp} · ${nbTime(p.commence)}`)}${lg ? '' : nbaCardInjTag(p)}</span></div></div>`
      + `<div class="rf-chips"><span class="nb-pink">${esc(`${nbHotMk(m.market)} · ${m.run} in a row`)}</span>${rfChip('n', allows)}</div>`
      + `<p class="nb-h5">${esc(String(m.last5))} last five · ${esc(hotAvg(m))} ${m.lastSeason != null ? 'last season' : 'season'}</p>`
      + (counted ? `<span class="rf-why">${esc(hcWhy('above', m, ln))}</span>` : '')
      + (cells ? `<div class="nb-hcells" role="img" aria-label="${esc(`Last ${m.last10.length}, oldest first: ${m.last10.join(', ')}`)}">${cells}</div>${oppRowHtml(m.o10, nbSp)}<span class="nb-cap">${soc ? 'Last starts' : nbSp === 'nfl' ? 'Last games' : `Last ${m.last10.length}`}, oldest → latest</span>` : '')
      + (soc ? (() => { const g = lg.goesOn(m); return g ? `<div class="nb-hts sc-hts">${tile('Next start above his average', `~${g.pct}%`, g.of)}</div>` : ''; })()
        + (rest.length ? `<span class="nb-cap">Also on a run: ${esc(rest.map((x) => nbHotMk(x.market)).join(', '))}</span>` : '')
        + '<span class="nb-cap">No side vs PrizePicks\' line (no soccer line history yet)</span></article>'
      : '')
      + (!nba && hit ? `<div class="nb-hts">${hit}</div>` : '')
      + (soc ? '' : nbSp === 'nfl' ? (typeof p.role === 'string' && p.role ? `<span class="nb-cap">${esc(p.role)}</span>` : '') + '<p class="nb-noside">No side shown · too few NFL runs to put a % on them yet</p>'
        : lg ? '<p class="nb-noside">No side shown · not tested in the NHL</p>' : `${mins}<div class="nb-hts">${hit}${tile('Run goes on', m.goesOn ? `~${m.goesOn.pct}%` : '—', m.goesOn ? `${m.goesOn.n} runs like it last season` : 'Not replayed on this stat')}</div>${chance}`)
      + (soc ? '' : (rest.length ? `<span class="nb-cap">Also on a run: ${esc(rest.map((x) => nbHotMk(x.market)).join(', '))}</span>` : '')
      + (lg ? '' : `<span class="nb-cap">A lead, not a pick${foot}</span>`) + '</article>');
  }
  function nbHotHtml(game, games) {
    const nhl = nbSp === 'nhl', soc = nbSp === 'soccer', nfl = nbSp === 'nfl';
    const h = nhl || soc || nfl ? state.hot && state.hot[nbSp] : state.nbaPp && state.nbaPp.hot;
    // Cold players (2026-12-16): the NBA's, behind a Hot/Cold switch.
    const coldN = nhl || soc || nfl ? 0 : coldPlayers().length;
    if (coldN && (state.nbHotSide === 'cold' || !h)) return nbColdHtml(game, games, h);
    if (!h) return '';
    const n = (h.players || []).length;
    const how = !!(state.prHow && state.prHow[nhl ? 'nhl-hot' : soc ? 'soccer-hot' : nfl ? 'nfl-hot' : 'nba-hot']);
    const head = rfHead(nbSp + 'HotH', coldN ? 'Hot and cold' : 'Hot players', 'hot', `Five+ ${soc ? 'starts' : 'games'} in a row above his own average · ${n} player${n === 1 ? '' : 's'} on a run`)
      + (soc ? (coldN ? hotColdSw('nba', 'hot', n, coldN) : '') : `<div class="cd-sws">${coldN ? hotColdSw('nba', 'hot', n, coldN) : ''}${hcSortSw('hot', nhl || nfl ? 'Soft teams first' : 'Leans first')}</div>`);
    const note = soc ? `<p class="rf-note">A lead, not a pick. ‘Run goes on’ means his next start beats his own average, not PrizePicks' number. <button type="button" class="rf-link" data-action="pr-how" data-sport="soccer-hot" aria-expanded="${how}">How this was tested ${how ? '▾' : '▸'}</button></p>`
      + (how ? `<div class="nb-how"><p>${esc(HOT_LEAGUE.soccer.rated)}</p></div>` : '')
      : nfl ? `<p class="rf-note">A lead, not a pick. NFL runs haven't been tested yet, so no side is shown. <button type="button" class="rf-link" data-action="pr-how" data-sport="nfl-hot" aria-expanded="${how}">More ${how ? '▾' : '▸'}</button></p>`
      + (how ? `<div class="nb-how"><p>${esc(HOT_LEAGUE.nfl.rated)}</p></div>` : '')
      : nhl ? `<p class="rf-note">A lead, not a pick: runs like these haven't been tested in the NHL, so no side is shown. Last season they went on about 47% of the time. <button type="button" class="rf-link" data-action="pr-how" data-sport="nhl-hot" aria-expanded="${how}">More ${how ? '▾' : '▸'}</button></p>`
      + (how ? `<div class="nb-how"><p>${esc(HOT_LEAGUE.nhl.rated)}</p></div>` : '')
      : `<p class="rf-note">Last season the number had usually caught up by now: the Under beat the Over, most of all against soft teams. <button type="button" class="rf-link" data-action="pr-how" data-sport="nba-hot" aria-expanded="${how}">How this was tested ${how ? '▾' : '▸'}</button></p>`
      + (how ? `<div class="nb-how"><p>Each run is against the team he plays, ranked for that stat. Last season runs like these went on about ${h.early ? "77% of the time, but the Over at PrizePicks' number landed 53%" : "64% of the time, but the Over at PrizePicks' number landed 45%"}. Under 10 games it is the last five or more above last season's average. ${NBA_HOT_EARLY_READ}</p>`
        + ((h.players || []).some((p) => p.markets.some((m) => m.tested === false)) ? `<p>${NBA_HOT_NEW_NOTE}</p>` : '') + '</div>' : '');
    if (!h.ready) return `<section class="rf-sec nb-hot" aria-labelledby="${nbSp}HotH">${head}${note}<p class="rf-note">Not enough games yet. A player needs ${h.gamesNeeded} games, and opponents are ranked once ${h.teamsNeeded} teams have played ${h.gamesNeeded}: ${h.teamsReady} have so far.</p></section>`;
    const all = nhl || soc || nfl ? !!(state.hotAll && state.hotAll[nbSp]) : !!state.nbaHotAll;
    const isSoft = (m) => m.third === 'soft', replayed = (m) => (soc ? SOC_HOT_REPLAYED.has(m.market) : m.tested !== false);
    const inGame = (p) => game === 'all' || (nbGameOfTeam(games, p.team, p.commence) || {}).id === game;
    const players = outLast(h.players || []).filter(inGame);
    // "Most over" (2026-12-18): every run, the card's count first, a card with no number last; the
    // first five, the rest behind the button. Not soccer: no number on its cards.
    const byCount = !soc && state.rfHotSort === 'count';
    const hasNum = (m) => m.line != null || ((nhl || nfl) && !!m.lastLine);
    const topOf = (p, wide) => {
      const runs = wide ? p.markets : p.markets.filter(isSoft);
      const lead = runs.filter(replayed);
      const top = lead.find(hasNum) || lead[0] || runs.find(hasNum) || runs[0] || p.markets[0];
      return { top, rest: runs.filter((m) => m !== top) };
    };
    const countOf = (p) => { const m = topOf(p, true).top, ln = m.line != null ? { cleared: m.cleared } : m.lastLine; return ln ? { cleared: ln.cleared, seen: (m.last10 || []).filter((v) => v != null).length } : null; };
    const soft = players.filter((p) => p.markets.some(isSoft))
      .sort((a, b) => injOut(a) - injOut(b) || b.markets.some((m) => isSoft(m) && replayed(m)) - a.markets.some((m) => isSoft(m) && replayed(m)));
    const ranked = byCount ? hcByCount(players, countOf, 1) : null;
    const shown = byCount ? (all ? ranked : ranked.slice(0, NBA_HOT_TOP)) : all ? players : soft.slice(0, NBA_HOT_TOP);
    const card = (p) => { const { top, rest } = topOf(p, all || byCount); return nbHotCardHtml(p, top, rest); };
    const more = all || players.length > shown.length
      ? `<button type="button" class="rf-btn nb-more" data-action="${nhl || soc || nfl ? `hot-all" data-sport="${nbSp}` : 'nba-hot-all'}" aria-expanded="${all}">${all ? (byCount ? `Show the top ${NBA_HOT_TOP} ▴` : 'Soft teams only ▴') : `Show every run (${players.length} player${players.length === 1 ? '' : 's'}) ▾`}</button>` : '';
    return `<section class="rf-sec nb-hot" aria-labelledby="${nbSp}HotH">${head}${note}`
      + (shown.length ? `<div class="nb-hgrid">${shown.map(card).join('')}</div>` : `<p class="rf-note">No one is on a run against a soft team${game === 'all' ? ' in the next games' : ' in this game'}.</p>`)
      + more + '</section>';
  }
  function nbColdHtml(game, games, h) {
    const c = state.nbaCold, all = coldPlayers(), n = all.length, rates = c.rates || {};
    const how = !!(state.prHow && state.prHow['nba-cold']);
    const head = rfHead('nbaHotH', 'Hot and cold', 'cold', `Five+ games in a row below his own average · ${n} player${n === 1 ? '' : 's'}`)
      + `<div class="cd-sws">${hotColdSw('nba', 'cold', h ? (h.players || []).length : 0, n)}${hcSortSw('cold')}</div>`;
    const pct = (k) => (rates[k] ? `${rates[k][0]}% where the sharp books said ${rates[k][1]} (${rates[k][2].toLocaleString('en-US')} priced legs)` : '');
    const note = '<p class="rf-note">Over two seasons a cold run alone was about even, either way. One kind leaned: his minutes down (the Over). '
      + `<button type="button" class="rf-link" data-action="pr-how" data-sport="nba-cold" aria-expanded="${how}">How this was tested ${how ? '▾' : '▸'}</button></p>`
      + (how ? `<div class="nb-how"><p>Replayed on PrizePicks' lines from 2025-26 and 2024-25 against the sharp books' chance at the same number. Five+ games in a row below his own average: the Under landed ${pct('none')}. `
        + `With his minutes down ${c.minDrop || 4}+ over his last five against the fifteen before, the Over landed ${pct('over')}; set before looking on 2025-26, and the same way on 2024-25. `
        + `A third, over tonight's number in ${c.clearedMax != null ? c.clearedMax : 2} or fewer of his last ten against a top-ten defense, had the Under at 60.9% on 2025-26, found after looking at about 45 groups, then 47.9% on 2024-25, so it is no longer shown. `
        + `A cold run went on (his next game below his average) about ${rates.goesOn || 61}% of the time last season, threes ${rates.goesOnThrees || 72}%. The minutes lead is logged from Dec 16 and read in mid-January.</p></div>` : '');
    const inGame = (p) => game === 'all' || (nbGameOfTeam(games, p.team, p.commence) || {}).id === game;
    const coldCount = (p) => { const ln = coldLine(p, p.markets[0]); return ln ? { cleared: ln.cleared, seen: 10 } : null; };
    const players = state.rfHotSort === 'count' ? hcByCount(all.filter(inGame), coldCount, -1) : all.filter(inGame), open = !!state.nbaColdAll;
    const shown = open ? players : players.slice(0, NBA_HOT_TOP);
    const more = players.length > NBA_HOT_TOP
      ? `<button type="button" class="rf-btn nb-more" data-action="nba-cold-all" aria-expanded="${open}">${open ? `Show the top ${NBA_HOT_TOP} ▴` : `Show every cold player (${players.length}) ▾`}</button>` : '';
    return `<section class="rf-sec nb-hot" aria-labelledby="nbaHotH">${head}${note}`
      + (shown.length ? `<div class="nb-hgrid">${shown.map((p) => nbColdCardHtml(p, p.markets[0], p.markets.slice(1), c)).join('')}</div>` : `<p class="rf-note">No one is cold${game === 'all' ? ' in the next games' : ' in this game'}.</p>`)
      + more + '</section>';
  }
  function nbColdCardHtml(p, m, rest, c) {
    const ln = coldLine(p, m), r = coldRate(m, c.rates), run = c.run || 5, mk = NBA_HOT_MK[m.market] || m.market;
    const tile = (k, v, cls, title) => `<div class="nb-ht${cls ? ` ${cls}` : ''}"${title ? ` title="${esc(title)}"` : ''}><span>${esc(k)}</span><b>${esc(v)}</b></div>`;
    const cells = m.last10.map((v) => `<b class="${ln && v > ln.l ? 'u' : ''}">${esc(String(v))}</b>`).join('');
    const goesOn = m.market === 'threes' ? (c.rates || {}).goesOnThrees : (c.rates || {}).goesOn;
    return `<article class="nb-hc cd-hc">`
      + `<div class="nb-hct">${avatarHtml({ sport: 'nba', playerId: p.id, team: p.team, name: p.name, size: 40 })}<div><h3>${esc(p.name)}</h3>`
      + `<span>${esc(`${p.team} · ${p.isHome ? 'v' : '@'} ${nbNick(p.oppName)} · ${nbTime(p.commence)}`)}${nbaCardInjTag(p)}</span></div></div>`
      + `<div class="rf-chips"><span class="cd-pill">${esc(m.run >= run ? `${mk} · ${m.run} below his average` : `${mk} · ${ln ? ln.cleared : '?'} of 10 over the line`)}</span>${rfChip('n', coldAllows(p, m, nbNick))}</div>`
      + `<p class="nb-h5">${esc(`${m.last5} last five · ${m.seasonAvg} season`)}</p><span class="rf-why">${esc(hcWhy('below', m, ln))}</span>`
      + `<div class="nb-hcells" role="img" aria-label="${esc(`Last ${m.last10.length}, oldest first: ${m.last10.join(', ')}`)}">${cells}</div>${oppRowHtml(m.o10, 'nba')}`
      + `<span class="nb-cap">${ln ? esc(`Last 10 v the ${ln.l} line${ln.d ? ` posted ${coldDay(ln.d)}, not read today yet` : ''}: ${ln.cleared} over`) : 'No PrizePicks number yet'}</span>`
      + (p.minBefore != null ? `<div class="cd-min${p.min5 - p.minBefore <= -(c.minDrop || 4) ? ' dn' : ''}"><span>Minutes</span><b>${esc(`${rfNum(p.minBefore)} → ${rfNum(p.min5)}`)}</b><span>last 5 v the 15 before</span></div>` : '')
      + `<div class="nb-hts">${m.run >= run ? tile('Stays cold', goesOn ? `~${goesOn}%` : '—', '', 'His next game below his average, last season') : tile('Over the line', ln ? `${ln.cleared} of 10` : '—')}`
      + (r ? tile(`${r.side} at PP number`, `~${r.rate}%`, m.lead ? 'cd-lt' : '', `${r.n} priced legs over two seasons · sharp books ${r.sharp}`) : '') + '</div>'
      + (m.lead && COLD_TAG[m.lead] ? `<span class="cd-tag">${esc(COLD_TAG[m.lead])}</span>` : '')
      + (rest.length ? `<span class="nb-cap">Also cold: ${esc(rest.map((x) => NBA_HOT_MK[x.market] || x.market).join(', '))}</span>` : '')
      + `<span class="nb-cap">${m.lead && r ? esc(`A lead, not a pick · ${r.n} priced legs over two seasons, sharp books ${r.sharp}`) : 'No lean: a cold run alone was about even over two seasons'}</span></article>`;
  }

  // ---- The moneyline favorites (2026-12-12, the owner: "show the moneyline favorites on the NBA and NHL
  // tabs too", the UFC and NFL tabs' strip) ----
  // Each game on the slate whose sharp-book favorite is at Picks' bar (nba_ml / nhl_ml in worker.js,
  // both 65%+), likeliest first, with its best price, start and whether Picks has it; the rest counted
  // below, the closest named. The games are the price table's (the odds board's slate).
  const NB_ML_MIN = { nba: 65, nhl: 65 };
  function nbFavOf(g) {
    const side = g.pickSide;
    if (!side) return null;
    const fair = side === 'home' ? g.homeFair : g.awayFair;
    if (typeof fair !== 'number') return null;
    return { g, side, fair, nick: nbNick(side === 'home' ? g.home : g.away), opp: nbNick(side === 'home' ? g.away : g.home),
      price: side === 'home' ? g.homePrice : g.awayPrice, book: side === 'home' ? g.homeBook : g.awayBook };
  }
  function nbFavsHtml(game, mls, now = Date.now()) {
    const d = nbCfg().board(), bar = NB_ML_MIN[nbSp];
    if (!d || d.error || !Array.isArray(d.games) || bar == null) return '';
    const all = mlTableGames(nbSp, mlDaySplit(d.games)).filter((g) => (game === 'all' || String(g.id) === game) && Date.parse(g.commence) > now).map(nbFavOf).filter(Boolean);
    if (!all.length) return '';
    const on = all.filter((f) => f.fair >= bar).sort((a, b) => b.fair - a.fair), under = all.filter((f) => f.fair < bar).sort((a, b) => b.fair - a.fair);
    const onPicks = (f) => mls.some((x) => String((x.spec && x.spec.gamePk) || '') === String(f.g.id));
    const pr = (f) => (typeof f.price === 'number' ? `${rfAm(f.price)} ${bkLabel(f.book)}` : '');
    const tile = (f) => `<div class="uf-st uf-fav"><div><b>${esc(f.nick)}</b><span>${esc([`v ${f.opp}`, pr(f), nbTime(f.g.commence), onPicks(f) ? 'on Picks' : 'not on Picks yet'].filter(Boolean).join(' · '))}</span></div><em>${esc(String(f.fair))}%</em></div>`;
    const foot = under.length ? `<p class="uf-fnote">${on.length ? `${scTitle(scNum(under.length))} more ${under.length === 1 ? 'game has its' : 'games have their'} favorite under ${bar}%` : `No favorite at ${bar}%+ ${game === 'all' ? 'on this slate' : 'in this game'}`}: the closest is ${under[0].nick} at ${under[0].fair}%${pr(under[0]) ? ` (${pr(under[0])})` : ''}.</p>` : '';
    return `<div class="uf-strong uf-favs"><span class="nb-ck">Moneyline favorites · ${bar}%+ go on Picks</span>${on.length ? `<div class="uf-sts">${on.map(tile).join('')}</div>` : ''}${foot}</div>`;
  }

  // ---- Every game's price ----
  // The table as the board has it: the game (marks, codes, start), the likelier winner, the fair
  // chance, the best price and its book, the value (sky when the price beats fair), where fair comes
  // from; that cell opens the row's breakdown (mlTabDetail). A row with value is tinted. On a phone
  // each row is a small card.
  // The likelier winner as the old moneyline table drew it (2026-12-12, the owner: "next to each pick, as
  // it did before"): a star that adds its moneyline to the slip (until the start), the name, and a bar
  // with its fair chance against the chance the price needs (the tick).
  function nbWinnerHtml(g, side, fair, price) {
    const name = nbNick(side === 'home' ? g.home : g.away);
    const leg = Date.parse(g.commence) > Date.now() && typeof price === 'number' ? ML_TABS[nbSp].leg(g, side) : null;
    const on = !!(leg && state.slip[offerLeg(leg)]);
    const star = leg ? `<button type="button" class="rf-ib rf-star nb-mstar${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(name)} ML ${on ? 'from' : 'to'} your slip">${rfStarSvg}</button>` : '';
    const need = impliedPct(price);
    const bar = fair != null ? `${miniBar(fair, need, (v) => v)}<span class="nb-mbw">fair <b>${fair}%</b>${need != null ? ` · price needs <b>${r1(need)}%</b>` : ''}</span>` : '';
    return `<span class="nb-mw">${star}<span class="nb-mn">${esc(name)}</span></span>${bar}`;
  }
  function nbPriceHtml(game) {
    const d = nbCfg().board();
    const sp = d && Array.isArray(d.games) ? mlDaySplit(d.games) : null;
    const games = sp ? mlTableGames(nbSp, sp).filter((g) => game === 'all' || String(g.id) === game) : [];
    const sides = games.map((g) => (g.pickSide ? { g, side: g.pickSide, val: g.pickSide === 'home' ? g.homeValue : g.awayValue } : { g }));
    const vals = sides.filter((x) => typeof x.val === 'number' && x.val > 0);
    const srcs = new Set(games.filter((g) => g.pickSide).map((g) => g.fairSrc));
    const from = srcs.size === 1 && srcs.has('pinnacle') ? 'fair from Pinnacle' : 'fair from the sharp books';
    const head = rfHead(nbSp + 'PriceH', 'Every game’s price', 'price', `Likelier winner · ${from} · best book price`);
    if (!d) return `<section class="rf-sec nb-price" aria-labelledby="${nbSp}PriceH">${head}<p class="rf-note">Loading…</p></section>`;
    if (d.error) return `<section class="rf-sec nb-price" aria-labelledby="${nbSp}PriceH">${head}<p class="rf-note">Lines unavailable (${esc(d.error)}).</p></section>`;
    const names = vals.map((x) => nbNick(x.side === 'home' ? x.g.home : x.g.away));
    const legend = `<span class="nb-vl"><b>+ value</b> ${vals.length} of ${games.length} ${propDayName(sp.day || ptDayOf(Date.now()), Date.now()) === 'today' ? 'tonight' : propDayName(sp.day, Date.now())}${names.length ? ` · ${esc(names.join(', '))}` : ''}</span>`;
    const th = ['Game', 'Likelier winner', 'Fair', 'Best price', 'Value', 'Fair from'].map((h, i) => `<span role="columnheader" class="nb-pc${i}">${h}</span>`).join('');
    const row = (x) => {
      const g = x.g, open = state[nbCfg().open] === g.id, side = x.side;
      const fair = side ? (side === 'home' ? g.homeFair : g.awayFair) : null;
      const price = side ? (side === 'home' ? g.homePrice : g.awayPrice) : null;
      const book = side ? (side === 'home' ? g.homeBook : g.awayBook) : null;
      const club = (n) => `<span class="nb-gc">${avatarHtml({ sport: nbSp, isTeam: true, team: nbNick(n), logo: n === g.home ? g.homeLogo : g.awayLogo, name: nbCode(n), size: 18 })}${esc(nbCode(n))}</span>`;
      const src = !side ? 'No sharp book' : g.fairSrc === 'pinnacle' ? 'Pinnacle' : `${g.sharpN} sharp books`;
      const v = x.val;
      return `<div class="nb-pr${typeof v === 'number' && v > 0 ? ' val' : ''}${open ? ' open' : ''}" role="row" data-action="${nbCfg().toggle}" data-id="${esc(g.id)}" tabindex="0" aria-expanded="${open}" aria-label="${esc(`${g.away} at ${g.home}`)} — toggle breakdown">`
        + `<span role="cell" class="nb-pc0"><span class="nb-gm">${club(g.away)}<i>@</i>${club(g.home)}</span><span class="nb-pt">${esc(nbTime(g.commence))}</span></span>`
        + `<span role="cell" class="nb-pc1">${side ? nbWinnerHtml(g, side, fair, price) : '<span class="nb-dim">no sharp book yet</span>'}</span>`
        + `<span role="cell" class="nb-pc2">${fair != null ? `${fair}%` : '—'}</span>`
        + `<span role="cell" class="nb-pc3">${typeof price === 'number' ? priceCellHtml(price, book) : '—'}</span>`
        + `<span role="cell" class="nb-pc4"><b class="nb-v${typeof v === 'number' && v > 0 ? ' up' : ''}">${v == null ? '—' : `${v > 0 ? '+' : ''}${v}%`}</b></span>`
        + `<span role="cell" class="nb-pc5">${esc(src)} ${open ? '▴' : '▾'}</span></div>`
        + (open ? `<div class="nb-pd">${mlTabDetail(g, nbSp)}</div>` : '');
    };
    const table = !games.length ? mlWaitHtml(nbSp, d)
      : `<div class="nb-ptbl" role="table" aria-label="Every game's price"><div class="nb-pr nb-ph" role="row">${th}</div>${sides.map(row).join('')}</div>` + mlLaterHtml(nbSp, sp);
    return `<section class="rf-sec nb-price" aria-labelledby="${nbSp}PriceH">${head}<div class="nb-pbar">${priceFmtHtml()}${games.length ? legend : ''}</div>${table}</section>`;
  }

  // ---- Search props ----
  // One search over every player with a line: a name, a team (code or nickname) or a stat word
  // ("points", "PRA", "reb+ast") picks the stat. Nothing typed and no stat: each player's best
  // number at 54%+, every game. A stat picked: every player with a line in it, his PrizePicks line
  // or, until today's post, his last one, dated and below today's. A search that finds one player:
  // every stat of his, in stat order. Rows are the leg rows' markup (rf-row); ▾ opens his last ten
  // as bars, with the line setter, in place.
  // Each sport's stats in order, their circles' letters, the picks' short names and the words a search knows.
  const nbStats = () => nbCfg().stats;
  const nbAbbr = (k) => nbCfg().abbr[k];
  const nbWords = () => nbCfg().words;
  const nbStatName = (s) => PROP_STATS[nbSp][s][0].replace(/ \+ /g, '+');
  // The short name a row's pick carries, as the leg cards' picks do ("U 5.5 Reb+Ast", "Under 1.5 3PM").
  const nbShort = (k) => nbCfg().short[k];
  // The words typed, split into a stat (the last stat word) and the rest, for names and teams.
  function nbQuery() {
    const raw = String((state.prQuery && state.prQuery[nbSp]) || '').trim().toLowerCase().replace(/\s*\+\s*/g, '+');
    let stat = null;
    const rest = raw.split(/\s+/).filter((w) => { if (nbWords()[w]) { stat = nbWords()[w]; return false; } return !!w; }).join(' ');
    return { raw, stat, q: rest };
  }
  const nbMatchQ = (p, q) => !q || String(p.name).toLowerCase().includes(q) || String(p.team || '').toLowerCase() === q
    || String(nbCfg().codes()[p.team] || '').toLowerCase().includes(q);
  // A row's chips: history, the projection against the sharp side, the injury, minutes moving, a
  // read before a teammate was ruled out.
  function nbPropChips(p, v, hits10, n10, byStat) {
    const out = [];
    if (n10 === 10 && hits10 <= 4) out.push(rfChip('f', `History disagrees · hit ${hits10} of 10`));
    // The NHL board (2026-12-12) says which way: over the line on an Under, short of it on an Over.
    if (propAgainstTag(nbSp, v)) out.push(rfChip('w', nbSp !== 'nba' ? `Projection ${v.side === 'Under' ? 'over' : 'short of'} the line` : 'Projection disagrees'));
    if (nbSp === 'nfl' && !byStat && propStartTag('nfl', p).includes('expected starter')) out.push(rfChip('n', 'Expected starter'));
    if (nbSp === 'nhl' && !byStat && typeof p.min === 'number' && !(p.proj && p.proj.saves != null)) out.push(rfChip('n', `${toiText(p.min)} on ice last 5`));
    if (p.inj && p.inj.status) { const t = injuryTag({ ...p, sport: nbSp }); if (t) out.push(rfChip(t.warn ? 'w' : 'n', t.text)); }
    if (nbSp === 'nba' && typeof p.min === 'number' && typeof p.mw === 'number' && Math.abs(p.min - p.mw) >= PROP_MIN_MOVE) out.push(`<span class="rf-chip ${p.min > p.mw ? 'nb-sky' : 'rf-n'}">Playing ${p.min > p.mw ? 'more' : 'less'}: ${esc(String(p.min))} min, usually ${esc(String(p.mw))}</span>`);
    const late = v.p != null && v.ln && v.ln.late;
    if (late && late.length) out.push(rfChip('w', `Read before ${late.length > 2 ? `${late.slice(0, 2).join(', ')} +${late.length - 2}` : late.join(' and ')} ${late.length === 1 ? 'was' : 'were'} ruled out`));
    return out.length ? `<div class="rf-chips">${out.join('')}</div>` : '';
  }
  // One row. `byStat`: the player's own list (his name is the card above it), so the row leads with
  // the stat in a circle instead of his face.
  function nbPropRowHtml(d, g, p, s, byStat) {
    const sport = nbSp, v = propView(sport, d, g, p, s), key = v.key;
    const leg = propLeg(sport, g, p, s, v);
    const on = !!state.slip[offerLeg(leg)];
    const open = !!(state.prOpen && state.prOpen[key]);
    const opp = p.team && p.team === g.homeAb ? `v ${nbNick(g.away)}` : p.team && p.team === g.awayAb ? `@ ${nbNick(g.home)}` : '';
    const out = injOut(p);
    const none = v.src === 'none';
    const pick = none ? 'No PP line yet' : `${v.side === 'Under' ? (byStat ? 'Under' : 'U') : (byStat ? 'Over' : 'O')} ${v.line}${byStat ? '' : ` ${nbShort(s)}`}`;
    const dated = v.src === 'last' ? `<span class="nb-dated">line from ${esc(shortDay(v.last[1]) || v.last[1])}</span>` : v.src === 'sharp' ? '<span class="nb-dated">books’ line</span>' : '';
    const pickHit = (x) => (v.side === 'Under' ? x < v.line : x > v.line);
    const last10 = !none ? v.vals.slice(-10) : [];
    const hits = last10.filter(pickHit).length;
    const edge = v.p == null && !none && typeof v.proj === 'number' && v.line > 0 ? Math.round((v.side === 'Under' ? v.line - v.proj : v.proj - v.line) / v.line * 100) : null;
    const be = (PP_BREAK_EVEN[state.entrySize] || PP_BREAK_EVEN[2])[1];
    const mBig = out || none ? '—' : v.p != null ? pct0(v.p) : edge != null ? `${edge > 0 ? '+' : ''}${edge}%` : '—';
    const mUp = !out && (v.p != null ? v.p - be > 1 : edge != null && edge > 0);
    const c = !none && typeof v.proj === 'number' ? Math.round((v.side === 'Under' ? v.line - v.proj : v.proj - v.line) * 10) / 10 : null;
    const face = byStat ? `<span class="nb-sab" aria-hidden="true">${nbAbbr(s)}</span>` : propFace(sport, p).replace('<span class="hs', '<span style="--hs-size:34px" class="hs');
    const sub = byStat ? '' : [p.team, opp, nbTime(g.commence)].filter(Boolean).join(' · ');
    const star = out ? '' : v.real
      ? `<button type="button" class="rf-ib rf-star${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(leg.title)} ${on ? 'from' : 'to'} your slip">${rfStarSvg}</button>`
      : `<button type="button" class="rf-ib rf-star" data-action="pr-row" data-key="${esc(key)}" aria-label="Set PrizePicks' line for ${esc(p.name)} first">${rfStarSvg}</button>`;
    const chev = out ? '' : `<button type="button" class="rf-ib rf-chev lc-nb" data-action="pr-row" data-key="${esc(key)}" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} ${esc(p.name)}'s last 10 games">${open ? '▴' : '▾'}</button>`;
    // The clubs he played under the squares, and the game's moneyline (2026-12-12): as Picks' rows.
    const rowOpps = last10.length && Array.isArray(v.games) && v.games.length >= last10.length ? oppRowHtml(v.games.slice(-last10.length).map((e) => e.o), sport, 'sq') : '';
    const sq = last10.length ? `<span class="rf-l10">L10 <b>${hits}/${last10.length}</b>${rowOpps ? '<span class="rf-sqw">' : ''}<span class="rf-sq" role="img" aria-label="${esc(`${v.side} ${v.line} in ${hits} of his last ${last10.length}, oldest first: ${last10.join(', ')}`)}">${last10.map((x) => `<i class="${pickHit(x) ? 'h' : 'm'}"></i>`).join('')}</span>${rowOpps ? `${rowOpps}</span>` : ''}</span>`
      : none ? `<span class="rf-l10">L10 <b>—</b><span class="rf-sq nb-sq0" aria-hidden="true">${'<i></i>'.repeat(10)}</span></span>` : '';
    const r2 = out ? '' : (c != null ? rfProjHtml(v.proj, v.line, c, v.side !== 'Under') : v.proj != null ? rfProjHtml(v.proj, null, null, false) : '') + sq + legMlHtml({ spec: { sport, gamePk: g.id } });
    const gs = v.games.slice(-10);
    const tonight = p.team && p.team === g.homeAb ? g.awayAb : p.team && p.team === g.awayAb ? g.homeAb : null;
    const chart = open && gs.length && !none ? `<div class="nb-pchart"><div class="nb-chh"><span>Last ${gs.length}, oldest → latest</span><span>Line ${esc(String(v.line))}</span></div>`
      + (state.trendLook === 'squares' ? trendBarsHtml({ vals: v.vals.slice(-10), vo: v.games.slice(-10).map((e) => e.o), line: v.line, side: v.side === 'Under' ? 'under' : 'over', hit: hits }, sport)
        : trendChartHtml({ vals: v.vals, vo: v.games.map((e) => e.o), vd: v.games.map((e) => e.d), line: v.line, side: v.side === 'Under' ? 'under' : 'over' }, tonight, sport)) + '</div>' : '';
    const both = v.fair != null ? `Sharp: Under ${r1(v.fair)}% · Over ${r1(100 - v.fair)}%` : 'No sharp price here';
    const side = (x) => `<button type="button" class="sp-save pr-side${v.side === x ? ' on' : ''}" data-action="pr-side" data-key="${esc(key)}" data-side="${x}" aria-pressed="${v.side === x}">${x}</button>`;
    const setter = open ? `<div class="sp-set nb-set"><span class="sp-sh"><span class="sp-lbl">PrizePicks line</span><span class="sp-both">${both}</span></span><span class="sp-line">`
      + `<button type="button" class="sp-step" data-action="pr-line" data-key="${esc(key)}" data-d="-0.5" aria-label="Lower the line">−</button>`
      + `<input class="sp-in" type="number" inputmode="decimal" step="0.5" min="0" value="${esc(String(v.line))}" data-prl="${esc(key)}" aria-label="PrizePicks line for ${esc(p.name)} ${esc(PROP_STATS[nbSp][s][0])}">`
      + `<button type="button" class="sp-step" data-action="pr-line" data-key="${esc(key)}" data-d="0.5" aria-label="Raise the line">+</button>`
      + `${v.ln && v.line === v.ln.l && !(state.prLines && typeof state.prLines[key] === 'number') ? `<span class="sp-lbl" data-prs="${esc(key)}">Read ${esc(soccerKick(v.ln.at))}</span>` : propSaveHtml(key, v.line)}</span>`
      + `<span class="pr-sides">${side('Under')}${side('Over')}</span></div>` : '';
    return `<li class="rf-row nb-prow${open ? ' open' : ''}${on ? ' on' : ''}${out ? ' nb-out' : ''}${none ? ' nb-none' : ''}">`
      + `<div class="rf-r1">${face}<div class="rf-who"><b>${esc(byStat ? PROP_STATS[nbSp][s][0].replace(/ \+ /g, ' + ') : p.name)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}</div>`
      + `<span class="rf-pick nb-pk"><span>${esc(pick)}</span>${dated}</span>`
      + `<span class="rf-m${mUp ? ' up' : ''}"><b>${esc(mBig)}</b><span>${v.p != null ? 'Chance' : edge != null ? 'Edge' : ''}</span></span>${chev}${star}</div>`
      + (r2 ? `<div class="rf-r2">${r2}</div>` : '')
      // His minutes and what tonight's opponent allows in the stat, as the Top legs and Hot cards say it (2026-12-29).
      + (out ? '' : (() => { const t = footLine(sport, s, sport !== 'nfl' && !p.goalie && typeof p.min === 'number' && typeof p.mw === 'number' ? { min: p.min, mw: p.mw } : null, tonight); return t ? `<p class="nb-cmo rf-cmo">${esc(t)}</p>` : ''; })())
      + (out ? `<div class="rf-chips">${rfChip('w', injuryTag({ ...p, sport }).text)}</div>` : nbPropChips(p, v, hits, last10.length, byStat))
      + chart + setter + '</li>';
  }
  function nbSearchHtml(game, games) {
    const sport = nbSp, d = propData(sport);
    const head = (help) => rfHead(nbSp + 'SearchH', 'Search props', 'props', help);
    if (!d) return `<section class="rf-sec nb-search" aria-labelledby="${nbSp}SearchH">${head('')}<p class="rf-note">Loading the props…</p></section>`;
    const now = Date.now();
    const { raw, stat: qStat, q } = nbQuery();
    const picked = state.prStat && state.prStat[nbSp];
    const view = qStat || (nbStats().includes(picked) ? picked : 'best');
    const shown = games.filter((g) => game === 'all' || g.id === game);
    const gi = new Map((d.games || []).map((g, i) => [String(g.id), i]));
    const strongAt = (p, v) => !injOut(p) && v.p != null && Math.max(v.fair, 100 - v.fair) >= PROP_STRONG;
    const dist = (x) => (x.v.p == null ? -1 : Math.abs(x.v.fair - 50));
    const players = [];
    for (const g0 of shown) {
      const i = gi.get(g0.id);
      if (i == null) continue;
      const g = d.games[i];
      for (const p of (d.players || []).filter((x) => x.g === i && nbMatchQ(x, q))) players.push({ g, p });
    }
    const sorts = game === 'all' ? [['chance', 'Chance'], ['edge', 'Edge'], ['l10', 'Hit L10'], ['time', 'Start time']] : [['chance', 'Chance'], ['edge', 'Edge'], ['l10', 'Hit L10'], ['name', 'Name']];
    const sort = sorts.some(([k]) => k === nbPer('nbSort')) ? nbPer('nbSort') : 'chance';
    const edgeOf = (x) => (x.v.src === 'none' || typeof x.v.proj !== 'number' || !(x.v.line > 0) ? -999 : (x.v.side === 'Under' ? x.v.line - x.v.proj : x.v.proj - x.v.line) / x.v.line);
    const l10Of = (x) => { const l = x.v.vals.slice(-10); return l.length ? l.filter((y) => (x.v.side === 'Under' ? y < x.v.line : y > x.v.line)).length / l.length : -1; };
    const stale = (x) => (x.v.src === 'last' ? 1 : x.v.src === 'none' ? 2 : 0);
    const order = (a, b) => injOut(a.p) - injOut(b.p) || stale(a) - stale(b)
      || (sort === 'edge' ? edgeOf(b) - edgeOf(a) : sort === 'l10' ? l10Of(b) - l10Of(a) : sort === 'time' ? Date.parse(a.g.commence) - Date.parse(b.g.commence)
        : sort === 'name' ? String(a.p.name).localeCompare(String(b.p.name)) : 0)
      || dist(b) - dist(a) || edgeOf(b) - edgeOf(a);
    const one = q && !qStat && new Set(players.map((x) => x.p.k)).size === 1 ? players[0] : null;
    let rows = [], help, line, pcard = '';
    const allLines = !!nbPer('nbAllLines');
    if (one) {
      // One player found: every stat of his, in stat order.
      rows = nbStats().filter((s) => one.p.proj && one.p.proj[s] != null || (one.p.lines && one.p.lines[s]) || (one.p.last && one.p.last[s]))
        .map((s) => ({ g: one.g, p: one.p, s, v: propView(sport, d, one.g, one.p, s) }));
      const st = propStartTag(sport, one.p).includes('expected starter') ? rfChip('n', 'Expected starter') : '';
      const mv = nbSp === 'nhl' ? (typeof one.p.min === 'number' ? rfChip('n', `${toiText(one.p.min)} on ice last 5`) : '') : typeof one.p.min === 'number' && typeof one.p.mw === 'number' && Math.abs(one.p.min - one.p.mw) >= PROP_MIN_MOVE
        ? `<span class="rf-chip ${one.p.min > one.p.mw ? 'nb-sky' : 'rf-n'}">Playing ${one.p.min > one.p.mw ? 'more' : 'less'}: ${esc(String(one.p.min))} min, usually ${esc(String(one.p.mw))}</span>` : '';
      const opp = one.p.team === one.g.homeAb ? `v ${nbNick(one.g.away)}` : `@ ${nbNick(one.g.home)}`;
      pcard = `<div class="nb-found">${propFace(sport, one.p).replace('<span class="hs', '<span style="--hs-size:48px" class="hs')}<div><b>${esc(one.p.name)}</b><span>${esc([one.p.team, opp, soccerKick(one.g.commence)].join(' · '))}</span>`
        + ((st || mv) ? `<div class="rf-chips">${st}${mv}</div>` : '') + '</div></div>';
      help = 'Every stat of his at once';
      line = `<b>${rows.length} stat${rows.length === 1 ? '' : 's'} · ${rows.filter((x) => x.v.real || x.v.src === 'last').length} with a PrizePicks line</b><span class="nb-sort">In stat order</span>`;
    } else if (view === 'best') {
      for (const { g, p } of players) {
        const vs = nbStats().map((s) => ({ g, p, s, v: propView(sport, d, g, p, s) }));
        const strong = vs.filter((x) => strongAt(p, x.v)).sort((a, b) => dist(b) - dist(a));
        if (strong.length) rows.push(strong[0]);
        else if (allLines || q || game !== 'all') {
          const any = vs.filter((x) => x.v.real).sort((a, b) => dist(b) - dist(a) || edgeOf(b) - edgeOf(a));
          if (any.length) rows.push(any[0]);
        }
      }
      help = q ? `Players matching “${esc(raw)}”, each one’s best prop` : game === 'all' && !allLines ? `Nothing typed: every player’s best prop${nbSp === 'nfl' && d.record && d.record.at54 && d.record.at54.n ? ` · sharp ${PROP_STRONG}%+: ${d.record.at54.hit} of ${d.record.at54.n}` : ', all games'}` : 'Every player’s best prop';
    } else {
      rows = players.map(({ g, p }) => ({ g, p, s: view, v: propView(sport, d, g, p, view) })).filter((x) => x.v.real || x.v.src === 'last' || x.v.proj != null);
      help = `Showing ${esc(nbStatName(view))} for every player with a line · ${game === 'all' ? 'all games' : '1 game selected'}`;
    }
    if (!one) rows.sort(order);
    const nStrong = rows.filter((x) => strongAt(x.p, x.v)).length;
    if (!one) {
      const what = view === 'best' ? 'Best, any stat' : nbStatName(view);
      const sortBtns = sorts.map(([k, l]) => `<button type="button" class="nb-sb${k === sort ? ' on' : ''}" data-action="nb-sort" data-sport="${nbSp}" data-sort="${k}" aria-pressed="${k === sort}">${l}</button>`).join('<span aria-hidden="true"> · </span>');
      line = `<b>${esc(what)} · ${view === 'best' && game === 'all' && !q && !allLines ? `${nStrong} at ${PROP_STRONG}%+` : `${rows.length} player${rows.length === 1 ? '' : 's'}${view !== 'best' ? ` with a${/^[AEIOU]/i.test(nbStatName(view)) ? 'n' : ''} ${esc(nbStatName(view))} line` : ''}`} · ${game === 'all' ? 'All games' : '1 game'}</b>`
        + `<span class="nb-sort">Sort: ${sortBtns}</span>`;
    }
    const gchip = game !== 'all' ? (() => { const g = shown[0]; const inj = g ? nbGameInj(g) : null; return g ? `<div class="nb-gsel"><span class="nb-gchip">${esc(`${g.awayAb} @ ${g.homeAb} · ${nbTime(g.commence)}`)}${inj ? ` · ${inj} inj` : ''}<button type="button" class="nb-x" data-action="nba-game" data-sport="${nbSp}" data-game="all" aria-label="Show every game">×</button></span></div>` : ''; })() : '';
    const box = `<label class="nb-sbox"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>`
      + `<input class="nb-q" type="search" placeholder="${esc(nbCfg().search)}" value="${esc((state.prQuery && state.prQuery[nbSp]) || '')}" data-prq="${nbSp}" aria-label="Search props"></label>`;
    const chips = `<div class="nb-stats" role="group" aria-label="Stat">${['best', ...nbStats()].map((s) => `<button type="button" class="nb-st${s === view ? ' on' : ''}" data-action="pr-stat" data-sport="${nbSp}" data-stat="${s}" aria-pressed="${s === view}">${esc(s === 'best' ? 'Best' : nbStatName(s))}</button>`).join('')}</div>`;
    const legend = '<p class="rf-legend"><span><i class="h"></i>hit the pick</span><span><i></i>missed</span><span><b>Edge</b> = cushion as % of the line · <b>Chance</b> when a sharp book prices it</span><span>Tap ▾ for the last 10 games</span></p>';
    // Before PrizePicks posts the day's numbers, rows carry his last line, dated (rollout step 5).
    const staleN = rows.filter((x) => x.v.src === 'last').length, ppN = rows.filter((x) => x.v.src === 'pp').length;
    const lastDays = rows.filter((x) => x.v.src === 'last').map((x) => x.v.last[1]).sort();
    const mostDay = lastDays.length ? lastDays.reduce((a, x, i, xs) => (xs.filter((y) => y === x).length > xs.filter((y) => y === a).length ? x : a), lastDays[0]) : null;
    const status = staleN && !ppN ? `<div class="nb-status" role="status"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16h.01"/></svg><p>Waiting for ${propDayName(ptDayOf(Date.parse((shown[0] || {}).commence || now)), now) === 'today' ? 'tonight' : 'the next games'}’s PrizePicks lines. Rows use the last posted line${mostDay ? ` (mostly ${esc(shortDay(mostDay) || mostDay)})` : ''} until then, so check the app before adding.</p></div>`
      : staleN ? `<div class="nb-status" role="status"><p>${staleN} row${staleN === 1 ? '' : 's'} still on PrizePicks’ line from an earlier day, dated, below today’s lines until PrizePicks posts theirs.</p></div>` : '';
    const capped = !one && view === 'best' && game === 'all' && !q && !allLines;
    const topAll = !!(state.prTopAll && state.prTopAll[nbSp]);
    const list = capped && !topAll ? rows.slice(0, PROP_TOP_N) : rows;
    const nothing = !rows.length ? `<p class="rf-note">${q ? `No player matches “${esc(raw)}”${view !== 'best' ? ` in ${esc(nbStatName(view).toLowerCase())}` : ''}.` : view === 'best' ? `No number at ${PROP_STRONG}%+ yet: each game's sharp numbers come about four hours before it.` : `No ${esc(nbStatName(view))} lines yet.`}</p>` : '';
    const foot = capped ? (list.length < rows.length ? `<button type="button" class="rf-btn nb-more" data-action="pr-top-all" data-sport="${nbSp}">Show all ${rows.length} ▾</button>` : '')
      + `<button type="button" class="rf-link nb-every" data-action="nb-all-lines" data-sport="${nbSp}">Every player with a line, under ${PROP_STRONG}% too ▸</button>`
      : view === 'best' && allLines && !q && !one ? `<button type="button" class="rf-link nb-every" data-action="nb-all-lines" data-sport="${nbSp}">Only the ${PROP_STRONG}%+ numbers ▸</button>` : '';
    return `<section class="rf-sec nb-search" aria-labelledby="${nbSp}SearchH">${head(help)}${box}${chips}${gchip}${pcard}<div class="nb-sl">${line}</div>${status}${legend}`
      + (list.length ? `<ol class="rf-list nb-plist">${list.map((x) => nbPropRowHtml(d, x.g, x.p, x.s, !!one)).join('')}</ol>` : nothing) + foot + '</section>';
  }

  // ---- Moneylines ----
  // The short view: a row a favourite Picks prices, an indigo edge, the club's mark, the price at
  // DraftKings, the chance against what the price needs, the gap to it, the game's injury notes.
  function nbMlHtml(mls, game, help) {
    const xs = mls.filter((x) => game === 'all' || String((x.spec && x.spec.gamePk) || '') === game);
    const head = rfHead(nbSp + 'MlH', 'Moneylines', 'ml', help ? esc(help) : 'Short view · <button type="button" class="rf-link" data-action="set-sport" data-sport="picks">full cards on Picks →</button>');
    const row = (x) => {
      const nick = nbNick(pickShortName(x));
      const [a, h] = pickGameLabel(x).split(' @ ').map((s) => s.trim());
      const opp = a && h ? (nbNick(a) === nick ? `@ ${nbNick(h)}` : `v ${nbNick(a)}`) : pickGameLabel(x);
      const need = typeof x.odds === 'number' ? (x.odds < 0 ? -x.odds / (-x.odds + 100) : 100 / (x.odds + 100)) * 100 : null;
      const gap = need != null && typeof x.p === 'number' ? Math.round((x.p - need) * 10) / 10 : null;
      const gn = nbSp === 'nhl' ? goalieNote(x) : null;
      const notes = x.inj && Array.isArray(x.inj.teams) ? x.inj.teams.reduce((n, t) => n + (t.out || []).length + (t.gtd || []).length, 0) : 0;
      return `<div class="nb-ml">`
        + `<div class="nb-mlw">${pickFace(x, 32)}<div><b>${esc(nick)} <span>to win</span></b><span>${esc([opp, nbTime(x.commence), gn ? gn.text : ''].filter(Boolean).join(' · '))}</span></div></div>`
        + (typeof x.odds === 'number' ? `<b class="nb-mlp">DK ${rfAm(x.odds)}</b>` : '<span class="nb-dim">Not offered at DraftKings</span>')
        + `<span class="nb-mlc">Chance <b>${typeof x.p === 'number' ? `${x.p.toFixed(1)}%` : '—'}</b>${need != null ? ` · needs ${need.toFixed(1)}%` : ''}</span>`
        + (gap != null ? rfChip('n', `${rfNum(Math.abs(gap))} pts ${gap < 0 ? 'below' : 'over'} bar`) : '')
        + (notes ? `<span class="nb-mli"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>${notes} injury note${notes === 1 ? '' : 's'}</span>` : '')
        + '</div>';
    };
    return `<section class="rf-sec nb-mls" aria-labelledby="${nbSp}MlH">${head}`
      + (xs.length ? `<div class="nb-mll">${xs.map(row).join('')}</div>`
        : `<p class="rf-note">${!state.picks || state.picks.error ? 'The moneylines show once Picks has loaded.' : game === 'all' ? `No ${nbCfg().title} favourite at 65%+ in the games to come.` : 'No favourite at 65%+ in this game.'}</p>`)
      + '</section>';
  }

  function renderNba() {
    const grid = document.getElementById('nbaGrid');
    if (!grid) return;
    nbSp = 'nba';
    const d = state.nba;
    const count = document.getElementById('nbaCount');
    const note = document.getElementById('nbaNote');
    if (!d) { grid.innerHTML = '<div class="nfl-empty">Loading…</div>'; return; }
    const games = nbGames();
    const sp = Array.isArray(d.games) ? mlDaySplit(d.games) : { day: null, shown: [], later: [] };
    const day = games.length ? ptDayOf(Date.parse(games[0].commence)) : sp.day;
    if (count) count.textContent = games.length ? `${games.length} game${games.length === 1 ? '' : 's'} ${propDayName(day, Date.now())}` : mlPricedText('nba', sp);
    const pre = (d.games || []).some((g) => g.league === 'pre');
    if (note) {
      note.textContent = 'Sharp-book fair line · best DK/FD price'
        + (d.asOf ? ` · prices as of ${soccerKick(d.asOf)}` : '')
        + (pre ? ' · preseason: starters sit, and Pinnacle is the only sharp book' : '');
    }
    // The NBA board (2026-12-12): the controls, the games strip and the jump menu, then Top legs, Hot
    // players, Every game's price, Search props and Moneylines, each filtered to the game picked.
    const game = nbGamePicked(games);
    const picks = nbaPicksProps();
    const mls = tabMlCardLegs('nba_ml');
    const ctx = { sport: 'nba', same: sameGameMap([...nbaUnderLegs(picks), ...nbaBlkLegs(picks), ...mls]), topMl: null, hasBest: false };
    grid.innerHTML = `<div class="rf-top nb-top">${nbControlsHtml()}${nbFavsHtml(game, mls)}${nbStripHtml(games, game)}${nbJumpHtml()}</div>`
      + nbLegsHtml(game, ctx) + nbHotHtml(game, games) + nbPriceHtml(game) + nbSearchHtml(game, games) + nbMlHtml(mls, game);
    for (const b of grid.querySelectorAll('.pk-jl')) b.hidden = !grid.querySelector(b.dataset.to);
  }
  // The NBA and NHL moneyline tabs draw one table. Per sport: the nickname
  // rule, the slip leg, the row toggle and the open-row key.
  const ML_TABS = {
    nba: { nick: (n) => nbaNick(n), leg: (g, sd) => nbaMlLeg(g, sd), toggle: 'nba-toggle', open: 'nbaOpen' },
    nhl: { nick: (n) => nhlNick(n), leg: (g, sd) => nhlMlLeg(g, sd), toggle: 'nhl-toggle', open: 'nhlOpen' },
  };
  function mlTabRow(g, sport) {
    const t = ML_TABS[sport], nick = t.nick, leg = t.leg;
    const open = state[t.open] === g.id;
    const isMkt = !g.pickSide;
    const side = g.pickSide;
    const fair = side ? (side === 'home' ? g.homeFair : g.awayFair) : null;
    const price = side ? (side === 'home' ? g.homePrice : g.awayPrice) : null;
    const book = side ? (side === 'home' ? g.homeBook : g.awayBook) : null;
    const val = side ? (side === 'home' ? g.homeValue : g.awayValue) : null;
    const valColor = val == null ? 'var(--textFaint)' : (val > 0 ? 'var(--positive)' : 'var(--textDim)');
    const upcoming = Date.parse(g.commence) > Date.now();
    const star = upcoming && side && typeof price === 'number' ? offerStar(leg(g, side)) : '';
    const imp = impliedPct(price);
    const bar = !isMkt && fair != null
      ? miniBar(fair, imp, (v) => v) + `<span class="bw-cush">fair <b>${fair}%</b>${imp != null ? ` · tick: price <b>${r1(imp)}%</b>` : ''}</span>`
      : '';
    const pick = isMkt ? '<span class="odds-blank">no sharp book yet</span>'
      : `${ctxPick(nick(side === 'home' ? g.home : g.away), side === 'home' ? g.home : g.away)}${bar}`;
    const odds = typeof price === 'number'
      ? priceCellHtml(price, book)
      : (g.awayPrice != null || g.homePrice != null
        ? `<span class="odds-cell mono">${priceText(g.awayPrice)} / ${priceText(g.homePrice)}</span>` : '<span class="odds-blank">no price</span>');
    const chip = isMkt ? 'MKT' : g.fairSrc === 'pinnacle' ? 'Pinnacle' : 'sharp ' + g.sharpN;
    // Each club's mark beside its name (2026-10-20), kept with the name so a
    // wrapped phone row never strands a logo. The worker sends the path.
    const club = (team, logo) => `<span class="mc-club">${avatarHtml({ sport, isTeam: true, team: nick(team), logo, name: nick(team), size: 22 })}<b>${esc(nick(team))}</b></span>`;
    const row = `<div class="board-row${open ? ' expanded' : ''}" data-action="${t.toggle}" data-id="${esc(g.id)}"
        role="button" tabindex="0" aria-expanded="${open ? 'true' : 'false'}"
        aria-label="${esc(g.away)} at ${esc(g.home)} — toggle breakdown">
        <div class="matchup-cell">
          <span class="mc-head">${star}${club(g.away, g.awayLogo)}<span class="at-sep">@</span>${club(g.home, g.homeLogo)}${
            g.commence ? `<span class="row-when">${esc(soccerKick(g.commence))}</span>` : ''}</span>
          <span class="matchup-sub">${esc(g.away)} at ${esc(g.home)}${g.league === 'pre' ? ' · preseason' : ''}${
            // The start, day and time, on the desktop too (2026-11-10). The head line's .row-when
            // shows only on a phone, so a desktop row never said which day it was -- tonight's game
            // and tomorrow's looked the same. The phone hides this line on a shut row, so the time
            // never shows twice there.
            g.commence ? ` · ${esc(kickWhole(g.commence))}` : ''}</span>
        </div>
        <span>${pick}</span>
        ${odds}
        <span class="edge-cell" style="color:${valColor}">${val == null ? '—' : (val > 0 ? '+' : '') + val + '%'}</span>
        <span class="interval-cell" style="color:var(--model)">${fair != null ? fair + '%' : '—'}</span>
        <span class="tier-cell"><span class="ctx-chip">${chip}</span></span>
        <span class="chevron">${open ? '▲' : '▼'}</span>
      </div>`;
    return row + (open ? mlTabDetail(g, sport) : '');
  }
  function mlTabDetail(g, sport) {
    const { nick, leg: legOf } = ML_TABS[sport];
    const cell = (k, v) => `<div class="nfd-c"><span>${esc(k)}</span><b>${v}</b></div>`;
    const sideCell = (team, fair, price, book, value) => cell(nick(team),
      `${fair != null ? fair + '%' : '—'} fair · ${priceText(price)}${book ? ' ' + bkLabel(book) : ''}`
      + `<span class="rl-cov">${value == null ? '' : (value > 0 ? '+' : '') + value + '% vs fair'}</span>`);
    const upcoming = Date.parse(g.commence) > Date.now();
    const adds = upcoming
      ? ['away', 'home'].filter((sd) => typeof (sd === 'home' ? g.homePrice : g.awayPrice) === 'number')
        .map((sd) => { const leg = legOf(g, sd); return offerButton(leg, `${nick(sd === 'home' ? g.home : g.away)} ML ${AM(leg.odds)}`); }).join('')
      : '';
    const read = g.fairSrc === 'sharp-pool'
      ? `Fair from ${g.sharpN} sharp books, Shin de-vigged and medianed. Value is that fair number minus what the best price implies.`
      : g.fairSrc === 'pinnacle'
        ? 'Fair from <b>Pinnacle alone</b> — no other sharp book has posted this game — Shin de-vigged. Value is that fair number minus what the best price implies.'
        : 'No sharp book has posted this game, so there is no fair line to price against. The prices shown are the market\u2019s.';
    return `<div class="expanded-detail nfl-detail">
      <div class="nfd-k">Price read</div>
      <div class="nfd-read">${read}</div>
      ${adds ? `<div class="leg-adds">${adds}</div>` : ''}
      <div class="nfd-grid">${sideCell(g.away, g.awayFair, g.awayPrice, g.awayBook, g.awayValue)}${sideCell(g.home, g.homeFair, g.homePrice, g.homeBook, g.homeValue)}</div>
      ${bookLinesHtml(g.bookPrices ? [{ name: nick(g.away), prices: bookPriceMap(g.bookPrices.away) }, { name: nick(g.home), prices: bookPriceMap(g.bookPrices.home) }] : [])}
      ${teamFormHtml(sport, g.away, g.home, Date.parse(g.commence || ''), () => mlGameInj(sport, g.id))}
      <div class="nfd-foot">Not modelled and not posted. The side the sharp books favour is logged and graded on the site's own record${g.league === 'pre' ? '; preseason rows are kept apart from the regular season' : ''}.</div>
    </div>`;
  }

  // The NBA and NHL tables, one day at a time (2026-11-11, the owner: "start with the games of the day
  // then follow up by showing the games of the next day once all the games of the day take place"): the
  // Pacific day of the earliest game still to start, as the props cards pick theirs (propDay). A game
  // leaves the table at its start, its pre-game price gone, so the next day's come up as the day's last
  // game starts -- not at its final, which would leave the table empty all evening. Until then one line
  // under the table says when, and shows them early for an early price; that opening lasts the day.
  function mlDaySplit(games, now = Date.now()) {
    const t = (g) => Date.parse(g.commence);
    const up = (games || []).filter((g) => t(g) > now);
    if (!up.length) return { day: null, shown: [], later: [] };
    const day = ptDayOf(Math.min(...up.map(t)));
    return { day, shown: up.filter((g) => ptDayOf(t(g)) === day), later: up.filter((g) => ptDayOf(t(g)) !== day) };
  }
  const mlLaterOpen = (sport, sp) => !!sp.day && !!state.mlLater && state.mlLater[sport] === sp.day;
  // Soccer's table says it in fixtures that kick off (2026-11-11); League of Legends in matches (2026-11-28).
  function mlLaterHtml(sport, sp, now = Date.now(), noun = 'game', starts = 'starts', nouns = noun + 's') {
    if (!sp.later.length || !sp.shown.length) return '';
    const t = (g) => Date.parse(g.commence), open = mlLaterOpen(sport, sp), one = sp.later.length === 1;
    const days = [...new Set(sp.later.map((g) => ptDayOf(t(g))))].sort().map((d) => propDayTitle(d, now)).join(' and ');
    const last = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' })
      .format(new Date(Math.max(...sp.shown.map(t))));
    const ofDay = `${propDayName(sp.day, now)}’s`;
    const text = open ? `${days}’s ${one ? `${noun} is` : `${sp.later.length} ${nouns} are`} in the table, after ${ofDay}.`
      : `${days}’s ${one ? `${noun} shows` : `${sp.later.length} ${nouns} show`} here once ${ofDay} last ${noun} ${starts}, at ${last}.`;
    return `<div class="ml-later"><p>${esc(text)}</p><button type="button" class="pk-days-more" data-action="ml-later" data-sport="${sport}" data-day="${esc(sp.day)}"`
      + ` aria-expanded="${open}">${open ? (one ? 'Hide it' : 'Hide them') : (one ? 'Show it now' : 'Show them now')}</button></div>`;
  }
  // The day's games, and the later ones once shown early.
  const mlTableGames = (sport, sp) => sp.shown.concat(mlLaterOpen(sport, sp) ? sp.later : []);
  const mlCountText = (sp, now = Date.now(), noun = 'game', nouns = noun + 's') => (sp.shown.length ? `${sp.shown.length} ${sp.shown.length === 1 ? noun : nouns} ${propDayName(sp.day, now)}` : '');
  // The NBA and NHL headers and empty tables (2026-11-27, the owner's fixes): a board read takes the
  // games inside 36 hours of it, so on Thanksgiving night the NHL's held 8 of Friday's 15 ("8 games
  // tomorrow" over a props card of 15) and the NBA's none, Friday's first tip at 4:10 PM ("No NBA
  // games in the next day and a half" over 11). The props read lists each day's games from the
  // schedule: the header counts the table's against them, and an empty table says when they are read.
  const mlDayTotal = (sport, day, now = Date.now()) => {
    const d = propData(sport);
    if (!d || !day) return null;
    return (d.games || []).filter((g) => { const t = Date.parse(g.commence); return t > now && ptDayOf(t) === day; }).length;
  };
  function mlPricedText(sport, sp, now = Date.now()) {
    const n = sp.shown.length, all = mlDayTotal(sport, sp.day, now);
    return n && all != null && n < all ? `${n} of ${all} games priced ${propDayName(sp.day, now)}` : mlCountText(sp, now);
  }
  function mlWaitHtml(sport, d, now = Date.now()) {
    const read = d.asOf ? ` — lines last read ${soccerKick(d.asOf)}` : '';
    const t = (g) => Date.parse(g.commence), pr = propData(sport) || {};
    const up = (pr.games || []).filter((g) => t(g) > now);
    if (!up.length) return `<div class="nfl-empty">No ${esc(sport.toUpperCase())} games in the next day and a half${esc(read)}.</div>`;
    const first = Math.min(...up.map(t)), day = ptDayOf(first), n = up.filter((g) => ptDayOf(t(g)) === day).length;
    const whose = `${propDayTitle(day, now)}’s ${n === 1 ? 'game isn’t' : `${n} games aren’t`} priced yet`;
    // The board's first read of a Pacific day comes once a game is inside 36 hours, its second inside
    // 3 hours of a start (the worker's h2hMaybeIngest). A day with games of its own has spent both by
    // the time its table is empty, so the next read is at midnight.
    const at = first - 36 * 3600e3, atDay = ptDayOf(Math.max(at, now));
    const spent = [...(d.games || []), ...(pr.underway || [])].some((g) => t(g) <= now && ptDayOf(t(g)) === atDay);
    // Past that time with nothing read, it says when the lines were last read rather than a time gone by.
    if (!(at > now) && !spent) return `<div class="nfl-empty">${esc(whose + read)}.</div>`;
    const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }).format(new Date(at));
    const when = spent ? 'midnight' : `${clock}${atDay === ptDayOf(now) ? '' : ` ${propDayName(atDay, now)}`}`;
    return `<div class="nfl-empty">${esc(`${whose}: ${n === 1 ? `it’s read from a day and a half before it starts, about ${when}`
      : `each is read from a day and a half before it starts, the first from about ${when}`}.`)}</div>`;
  }

  // -------------------------------------------------------------------------
  // NHL — moneylines (2026-10-20)
  // -------------------------------------------------------------------------
  // The NBA table on hockey: the sharp fair against the best price, captured
  // twice a day, overtime and the shootout in the price. Above it, the log's
  // record -- the 65%+ favourites first, the bar Picks of the day lists other
  // sports' favourites at. NHL joined that list on 2026-10-22, after last season's
  // backtest (65%+ favourites won 114 of 171, stated 69.1%).
  async function refreshNhl() {
    if (!LIVE_MODE) return;
    boardReadStart('nhl');
    teamFormFetch('nhl').then((n) => { if (n && state.nhl) renderNhl(); });
    const [d, pp, hot, props] = await Promise.all([
      fetchJson('/api/nhl-board').catch(() => null),
      fetchJson('/api/nhl-pp').catch(() => null),
      fetchJson('/api/hot-players?sport=nhl').catch(() => null),
      fetchJson('/api/nhl-props').catch(() => null),
    ]);
    state.nhl = d && Array.isArray(d.games) ? d : { games: [], empty: true, error: d ? undefined : 'unreachable' };
    state.nhlPp = pp && Array.isArray(pp.legs) ? pp : null;
    state.hot = { ...state.hot, nhl: (hot && hot.hot) || null };
    state.propsAt = { ...(state.propsAt || {}), nhl: Date.now() };
    if (props && Array.isArray(props.players)) state.props = { ...(state.props || {}), nhl: props };
    renderNhl();
    propSavedLoad('nhl');
  }
  // NHL PrizePicks points and assists (2026-10-22), the NBA card's shape: the
  // best five to come, regulars only, a star each, the record under the
  // title. Logged, not posted. Unders were the card until their reads were
  // paused on Oct 25 (39 of 84 at PrizePicks' lines); from Oct 27 it lists the
  // More side, which had landed where the model leaned that way.
  const NHL_MK = { pts: 'points', ast: 'assists' };
  // ---- The leg card on the NHL tab (2026-11-17, the page brief's step 7) --------------------------
  // The tab's legs drawn as Picks draws them (legCardHtml): the best NHL leg still open, large; the
  // PrizePicks Mores; the NHL moneylines Picks lists. The props card and its stat buttons, and Hot
  // players, stay as they were. A More leg here is read from the tab's own log, not Picks': its
  // chance the model's (no sharp book prices NHL points or assists), "legs like this" every More
  // logged at the bar (the mock's "127 of 229"), his last games of the stat from the props card
  // where he is on it, and the goalies from Picks' leg for that game. The worker's PICKS_PROVEN_N.
  const NHL_PROVEN_N = 30;
  function nhlMoreRecord(r) {
    const a = r && r.more && r.more.atBar;
    if (!a || !a.n) return null;
    return { n: a.n, hit: a.hit, hitRate: typeof a.hitRate === 'number' ? a.hitRate : Math.round(a.hit / a.n * 1000) / 10, proven: a.n >= NHL_PROVEN_N };
  }
  // His last ten of the stat against the line, from the tab's props card where he is on it (the
  // boxes Picks draws). The NBA unders' side is under, the Mores' over. The tab feeds carry his
  // season's games with each leg since step 3 (x.g, with the teams he played): those come first.
  function propTrend(sport, x, side) {
    if (Array.isArray(x.g) && x.g.length && typeof x.point === 'number') return trendFromGames(x.g, x.point, side);
    const d = propData(sport);
    const p = d && x.player_id != null && (d.players || []).find((q) => String(q.id) === String(x.player_id));
    if (!p || !(d.cols || []).includes(x.market)) return null;
    const gs = propGames(d, p, x.market).slice(-10), vals = gs.map((e) => e.v);
    return vals.length ? { vals, vo: gs.map((e) => e.o), vd: gs.map((e) => e.d), line: x.point, side, hit: vals.filter((v) => (side === 'under' ? v < x.point : v > x.point)).length } : null;
  }
  const nhlTrend = (x) => propTrend('nhl', x, 'over');
  function nhlGoaliesOf(gameId) {
    const pk = state.picks;
    if (!pk || pk.error || !gameId) return null;
    const x = [...(pk.legs || []), ...(pk.mlPool || []), ...(pk.ppPool || [])].find((l) => l.goalies && l.spec && l.spec.sport === 'nhl' && l.spec.gamePk === gameId);
    return x ? x.goalies : null;
  }
  function nhlMoreCardLeg(x, rec) {
    const leg = ppMoreLeg(x, 'nhl');
    const [away, home] = String(x.game || '').split(' @ ');
    const p = Math.round(ppMoreP(x) * 10) / 10;
    const goalies = nhlGoaliesOf(x.game_id);
    return { kind: 'nhl_more', sport: 'nhl', legId: leg.id, title: leg.title,
      sub: away && home ? `${nhlNick(away)} @ ${nhlNick(home)}` : String(x.game || ''), commence: x.commence,
      p, modelP: p, proj: x.proj, spec: leg.spec, record: rec, readAt: x.close_at || x.first_at || null,
      // Picks names the goalies only for the games it has a leg in; for the rest the tab hasn't read
      // ESPN, so the card says nothing rather than "no starter listed".
      goalies, goaliesUnread: !goalies, trend: nhlTrend(x), offPicks: x.offPicks || null,
      // A skater ESPN lists, and only him (2026-11-29), as the NBA card's rows.
      inj: x.inj && x.inj.status ? x.inj : null, injUnread: true, dkOu: Array.isArray(x.dk_ou) ? x.dk_ou : null };
  }
  // The NHL Mores Picks lists (its pool, the best PrizePicks takes in each game), by leg id.
  function nhlPicksMoreIds(now = Date.now()) {
    const pk = state.picks;
    if (!pk || pk.error) return null;
    return new Set([...(pk.legs || []), ...(pk.ppPool || [])].filter((x) => x.kind === 'nhl_more' && Date.parse(x.commence) > now).map((x) => x.legId));
  }
  // The best five Mores to come, one a player, as the card has listed them since Oct 27, and any
  // other Picks lists (Nov 17: its three assists Mores at 58-60 sat under five points Mores it holds
  // off), best first. Each knows whether Picks lists it: the large card is the best that does.
  function nhlMoreLegs() {
    const d = state.nhlPp;
    if (!d) return [];
    const rec = nhlMoreRecord(d.record), now = Date.now();
    const top = ppMoreTop(d.legs, () => true, 5);
    const onPicks = nhlPicksMoreIds(now);
    const ids = new Set(top.map((x) => ppMoreLeg(x, 'nhl').id));
    const extra = onPicks ? (d.legs || []).filter((x) => {
      const id = ppMoreLeg(x, 'nhl').id;
      return Date.parse(x.commence) > now && onPicks.has(id) && !ids.has(id) && ids.add(id);
    }) : [];
    return [...top, ...extra].sort((a, b) => injOut(a) - injOut(b) || a.model_under - b.model_under)
      .map((x) => ({ ...nhlMoreCardLeg(x, rec), onPicks: onPicks ? onPicks.has(ppMoreLeg(x, 'nhl').id) : null }));
  }
  // The moneylines Picks lists for a tab (its favourites at the bar), best chance first.
  function tabMlCardLegs(kind, now = Date.now()) {
    const pk = state.picks;
    if (!pk || pk.error) return [];
    const seen = new Set();
    return [...(pk.legs || []), ...(pk.mlPool || [])]
      .filter((x) => x.kind === kind && Date.parse(x.commence) > now && !seen.has(x.legId) && seen.add(x.legId))
      .sort((a, b) => (b.p || 0) - (a.p || 0));
  }
  const nhlMlCardLegs = (now) => tabMlCardLegs('nhl_ml', now);
  // A second leg from a game already shown, tagged with the first one's name. Only once the legs
  // span three games or more: on a one- or two-game night every leg would carry it.
  function sameGameMap(xs) {
    const same = new Map(), first = new Map();
    if (new Set(xs.map(pickGameKey)).size < 3) return same;
    for (const x of xs) {
      const k = pickGameKey(x);
      if (first.has(k)) same.set(pickLeg(x).id, first.get(k));
      else first.set(k, pickShortName(x));
    }
    return same;
  }
  // Simple / Detailed and the entry size, as on Picks: one choice for every tab.
  function tabLegViewHtml() {
    const view = pickLegView();
    return `<div class="pk-view" role="group" aria-label="How much each leg shows">${[['simple', 'Simple'], ['detailed', 'Detailed']]
      .map(([v, l]) => `<button type="button" class="pk-vw${v === view ? ' on' : ''}" data-action="leg-view" data-view="${v}" aria-pressed="${v === view}">${l}</button>`).join('')}</div>`;
  }
  // The entry size, on Picks and the tabs alike. The label reads "Entry size · 2-pick Power needs
  // 57.7% a leg" in full; on a phone (2026-11-30, the design review's step 5) it sits beside the
  // buttons as two short lines, "Entry size" kept for screen readers only (style.css).
  function legSizeToolHtml(lbl) {
    const size = PP_BREAK_EVEN[state.entrySize] ? state.entrySize : 2;
    const be = PP_BREAK_EVEN[size];
    const name = be[0].replace(/(power|flex)$/, (w) => w[0].toUpperCase() + w.slice(1));
    return `<div class="pk-tool pk-size"><span class="pk-tl" id="${lbl}"><span class="pk-szk">Entry size · </span><span class="pk-szn">${esc(name)}</span> <span class="pk-szb">needs ${be[1]}% a leg</span></span>`
      + `<div class="pk-seg" role="group" aria-labelledby="${lbl}">${[2, 3, 4, 5, 6].map((n) => `<button type="button" class="pk-sz${n === size ? ' on' : ''}" data-action="entry-size" data-n="${n}" aria-pressed="${n === size}">${n}</button>`).join('')}</div></div>`;
  }
  // How a leg's last games are drawn (step 3): bars with their hit rates, or the squares from before.
  // With the lines that explain the list, behind the "?" on a phone.
  function trendLookHtml(lbl) {
    const cur = state.trendLook === 'squares' ? 'squares' : 'bars';
    return `<div class="pk-tool pk-tlook pk-hlp"><span class="pk-tl" id="${lbl}">Last games as</span><div class="pk-view" role="group" aria-labelledby="${lbl}">`
      + [['bars', 'Bars'], ['squares', 'Squares']].map(([v, l]) => `<button type="button" class="pk-vw${v === cur ? ' on' : ''}" data-action="trend-look" data-look="${v}" aria-pressed="${v === cur}">${l}</button>`).join('')
      + '</div></div>';
  }
  function tabLegSizeHtml(sport) {
    return `<div class="pk-tools">${legSizeToolHtml(`${sport}SizeLbl`)}${trendLookHtml(`${sport}LookLbl`)}</div>`
      + '<p class="pk-tnote pk-hlp">Entry size sets each leg\'s break-even and the color of its chance.</p>';
  }
  // The "?" beside Today's legs (2026-11-30, step 5): on a phone the lines that explain the list
  // (.pk-hlp) fold behind it; wider, they always show and it hides (style.css).
  function legHelpBtnHtml() {
    return `<button type="button" class="pk-help${state.legHelp ? ' on' : ''}" data-action="leg-help" aria-expanded="${!!state.legHelp}" aria-label="How this list works">?</button>`;
  }
  // The PrizePicks: More group under the best leg. `list` is what is left once the best leg has been
  // drawn large; with none given, all five (the card as the tests read it).
  function nhlPpCardHtml(list, ctx) {
    const d = state.nhlPp;
    if (!d) return '';
    const r = d.record || {};
    const all = list || nhlMoreLegs();
    const cx = ctx || { sport: 'nhl', same: sameGameMap(all), topMl: null };
    const unders = r.graded ? `<div class="tc-sub tc-rec-line">Unders, no longer listed: <b>${r.hit} of ${r.graded}</b> landed</div>` : '';
    const head = '<h3 class="pk-gh">PrizePicks: More</h3>'
      + `<div class="tc-sub">The chance the skater gets past PrizePicks' line, a point or an assist, from his scoring rate this season and last. Regulars (15+ minutes), at ${PP_MORE_MIN}%+. Read when PrizePicks posts and again before puck drop. On Picks of the day too, since Oct 28.</div>`
      + ppMoreLineHtml(r.more, 'More') + unders;
    if (!all.length) {
      if (list && cx.hasBest) return `<div class="pk-grp nhl-more">${head}</div>`;
      const any = (d.legs || []).some((x) => Date.parse(x.commence) > Date.now());
      return `<div class="pk-grp nhl-more">${head}<div class="tc-wait-note">${any ? `No More at ${PP_MORE_MIN}%+ among the lines read so far.`
        : 'PrizePicks has not posted NHL lines for the next games yet: they are read as soon as it does, and again about 90 minutes before puck drop.'}</div></div>`;
    }
    const simple = pickLegView() === 'simple';
    return `<div class="pk-grp nhl-more">${head}<ol class="tc-legs pk-pool">${all.map((x) => legCardHtml(x, simple, '', false, cx)).join('')}</ol></div>`;
  }
  // The tab's legs, in the mock's order: today's legs and the best one, the Mores; then (after the
  // props card) the moneylines, with every game's prices under them.
  function nhlTodayParts() {
    const more = nhlMoreLegs();
    // The best prop still open, as Picks' large card is: the best More Picks lists; before Picks has
    // loaded, the best one it doesn't hold off.
    const best = more.find((x) => (x.onPicks === null ? !x.offPicks : x.onPicks) && !injOut(x)) || null;
    const rest = more.filter((x) => x !== best);
    const mls = nhlMlCardLegs();
    const ctx = { sport: 'nhl', same: sameGameMap([...(best ? [best] : []), ...rest, ...mls]), topMl: mls.length ? pickLeg(mls[0]).id : null, hasBest: !!best };
    return {
      top: tabTodayHtml('nhl', 'The NHL props and moneylines that clear the bar, for your PrizePicks entry. The call is yours.',
        (best ? legCardHtml(best, false, '', true, ctx) : '') + nhlPpCardHtml(rest, ctx)),
      ml: tabMlHtml('nhl', mls, ctx, 'No NHL favourite at 65%+ in the games to come.'),
    };
  }
  // A tab's "Today's legs" section: the heading, Simple / Detailed, the entry size, then its legs.
  // The tab's own line under the heading stays on a phone too; the "?" folds the slip hint and the
  // size note only.
  function tabTodayHtml(sport, sub, body) {
    return `<section class="nba-pp pk-card pk-today tab-legs${state.legHelp ? ' help-open' : ''}" aria-labelledby="${sport}TodayH">`
      + `<div class="pk-th"><h2 class="pk-h2" id="${sport}TodayH">Today’s legs</h2><div class="pk-hctl">${tabLegViewHtml()}${legHelpBtnHtml()}</div>`
      + `<div class="pk-tt"><p class="pk-tsub">${esc(sub)}</p>`
      + (Object.keys(state.slip).length ? '' : '<p class="pks-hint pk-hlp">Tap the star on any leg to start your slip.</p>') + '</div></div>'
      + tabLegSizeHtml(sport)
      + body
      + '</section>';
  }
  // A tab's moneylines: Picks' favourites as leg cards, every game's prices under them.
  function tabMlHtml(sport, mls, ctx, none) {
    const simple = pickLegView() === 'simple';
    return (table) => `<section class="nba-pp pk-card pk-today tab-legs tab-ml" aria-labelledby="${sport}MlH">`
      + `<h3 class="pk-gh" id="${sport}MlH">Moneylines</h3>`
      + (mls.length ? `<ol class="tc-legs pk-pool">${mls.map((x) => legCardHtml(x, simple, '', false, ctx)).join('')}</ol>`
        : `<div class="tc-wait-note">${state.picks && !state.picks.error ? none : 'The moneylines that clear the bar show once Picks has loaded.'}</div>`)
      + `<div class="pf-head"><h3 class="pk-gh">Every game’s price</h3>${priceFmtHtml()}</div>` + table
      + '</section>';
  }
  // "Every game's price" as odds, as the chance each price needs to break even (its implied %), or
  // both (2026-12-05, the design review's step 7, after Unabated's "Format"). The Value and Fair
  // columns were already chances; in % the price sits on the same scale as them.
  function priceFmt() { return state.priceFmt === 'pct' || state.priceFmt === 'both' ? state.priceFmt : 'odds'; }
  function priceFmtHtml() {
    const f = priceFmt();
    return `<div class="pk-view pf-view" role="group" aria-label="Show prices as">${[['odds', 'Odds'], ['pct', '%'], ['both', 'Both']]
      .map(([v, l]) => `<button type="button" class="pk-vw${v === f ? ' on' : ''}" data-action="price-fmt" data-fmt="${v}" aria-pressed="${v === f}"${v === 'pct' ? ' aria-label="Percent"' : ''}>${l}</button>`).join('')}</div>`;
  }
  const pricePct = (p) => (typeof p === 'number' ? `${impliedPct(p).toFixed(1)}%` : '—');
  // A price in a line of text: -166, 62.4%, or -166 · 62.4%.
  function priceText(p) {
    if (typeof p !== 'number') return '—';
    const f = priceFmt();
    return f === 'pct' ? pricePct(p) : f === 'both' ? `${AM(p)} · ${pricePct(p)}` : AM(p);
  }
  // A row's price cell: the price and its book; with both, the chance on a line of its own under them.
  function priceCellHtml(p, book) {
    const f = priceFmt(), tag = book ? `<i class="bk-tag">${esc(bkLabel(book))}</i>` : '';
    if (f === 'pct') return `<span class="odds-cell mono">${pricePct(p)}${tag}</span>`;
    return `<span class="odds-cell mono">${AM(p)}${tag}${f === 'both' ? `<span class="pf-sub">${pricePct(p)}</span>` : ''}</span>`;
  }
  // An open row's prices at every book its best price is taken from, a line a side, the best one
  // outlined (the step's other half). The same books in the same places on every line, DraftKings
  // first, so a book's prices read down a column; a side a book did not quote shows a dash there.
  // sides: [{ name, prices: { book: americanPrice } }]. Nothing unless two books quoted.
  const PRICE_BOOKS = ['draftkings', 'fanduel', 'betmgm', 'betrivers', 'williamhill_us'];
  function bookLinesHtml(sides) {
    const dec = (p) => (p > 0 ? 1 + p / 100 : 1 + 100 / -p);
    const has = (s, b) => !!s.prices && typeof s.prices[b] === 'number';
    const books = PRICE_BOOKS.filter((b) => (sides || []).some((s) => has(s, b)));
    if (books.length < 2) return '';
    const lines = sides.filter((s) => books.some((b) => has(s, b))).map((s) => {
      const top = Math.max(...books.filter((b) => has(s, b)).map((b) => dec(s.prices[b])));
      return `<div class="bk-side"><span class="bk-side-k" title="${esc(s.name)}">${esc(s.name)}</span><span class="bk-chips">${books.map((b) => {
        if (!has(s, b)) return `<span class="bk-chip none"><i>${esc(bkLabel(b))}</i>—</span>`;
        const best = dec(s.prices[b]) === top;
        return `<span class="bk-chip${best ? ' best' : ''}"${best ? ' title="Best price"' : ''}><i>${esc(bkLabel(b))}</i>${priceText(s.prices[b])}${best ? '<span class="bk-best"> best</span>' : ''}</span>`;
      }).join('')}</span></div>`;
    });
    return `<div class="nfd-k bk-lines-k">Every book · the best price outlined</div><div class="bk-lines pf-${priceFmt()}">${lines.join('')}</div>`;
  }
  // Each book's price from a board's [price, hold, link] lists (the NFL's away_books, soccer's books).
  const bookPriceMap = (books) => Object.fromEntries(Object.entries(books || {}).filter(([, v]) => Array.isArray(v) && typeof v[0] === 'number').map(([b, v]) => [b, v[0]]));
  function nhlRecordHtml(r) { return gmRecordHtml(r, 'Record: logged from Oct 20, graded from the NHL’s finals each morning.'); }
  // A moneyline log's record and its favourites at the bar Picks of the day
  // lists them at (r.bar; 65%+, the NFL's 75%+ from 2026-10-26): the NHL tab's
  // line, and the NFL tab's since 2026-10-25.
  function gmRecordHtml(r, none) {
    if (!r || !r.n) return `<p class="soc-note">${none}</p>`;
    const bar = r.bar || 65;
    const hi = (r.byBand && r.byBand[bar + '+']) || { n: 0 };
    const won = hi.n ? Number(String(hi.record).split('–')[0]) : 0;
    // The NFL's 65-75% favourites, off the list since the bar went to 75%.
    const lo = bar === 75 && r.byBand && r.byBand['65-75'];
    const loWon = lo && lo.n ? Number(String(lo.record).split('–')[0]) : 0;
    // NHL home favourites at 60%+ (2026-10-26): logged beside the bar, not on Picks.
    const hf = r.homeFav60;
    const hfWon = hf && hf.n ? Number(String(hf.record).split('–')[0]) : 0;
    return `<p class="soc-note">Record so far <b>${esc(r.record)}</b>`
      + (hi.n ? ` · favourites at ${bar}%+ <b>${won} of ${hi.n}</b> (${esc(String(hi.expected))}% expected)` : ` · none at ${bar}%+ yet`)
      + (lo && lo.n ? ` · at 65–75% <b>${loWon} of ${lo.n}</b> (${esc(String(lo.expected))}% expected), off Picks` : '')
      + (hf && hf.n ? ` · home favourites at 60%+ <b>${hfWon} of ${hf.n}</b> (${esc(String(hf.expected))}% expected)` : '')
      + '</p>';
  }
  function renderNhl() {
    const grid = document.getElementById('nhlGrid');
    if (!grid) return;
    nbSp = 'nhl';
    const d = state.nhl;
    const count = document.getElementById('nhlCount');
    const note = document.getElementById('nhlNote');
    if (!d) { grid.innerHTML = '<div class="nfl-empty">Loading…</div>'; return; }
    const games = nbGames();
    const sp = Array.isArray(d.games) ? mlDaySplit(d.games) : { day: null, shown: [], later: [] };
    const day = games.length ? ptDayOf(Date.parse(games[0].commence)) : sp.day;
    if (count) count.textContent = games.length ? `${games.length} game${games.length === 1 ? '' : 's'} ${propDayName(day, Date.now())}` : mlPricedText('nhl', sp);
    if (note) note.textContent = 'Sharp-book fair line · best DK/FD price' + (d.asOf ? ` · prices as of ${soccerKick(d.asOf)}` : '');
    // The NHL board (2026-12-12, the owner's approved "NHL board"): the NBA board's sections with the
    // NHL's data, the record line kept under the title. Before it (the page brief's step 7, 2026-11-17):
    // the record, today's legs (the best NHL leg large, the Mores), the props card, the moneylines over
    // every game's prices, Hot players.
    const game = nbGamePicked(games);
    const more = nhlMoreLegs();
    // The best More still open leads, as the old tab's large card did: the best Picks lists; before
    // Picks has loaded, the best one it doesn't hold off.
    const best = more.find((x) => (x.onPicks === null ? !x.offPicks : x.onPicks) && !injOut(x)) || null;
    const legs = best ? [best, ...more.filter((x) => x !== best)] : more;
    const mls = tabMlCardLegs('nhl_ml');
    const ctx = { sport: 'nhl', same: sameGameMap([...legs, ...mls]), topMl: null, hasBest: !!best };
    grid.innerHTML = `<div class="rf-top nb-top">${d.error ? '' : `<div class="nb-rec">${nhlRecordHtml(d.record)}</div>`}${nbControlsHtml()}${nbFavsHtml(game, mls)}${nbStripHtml(games, game)}${nbJumpHtml()}</div>`
      + nbNhlLegsHtml(game, ctx, legs) + nbHotHtml(game, games) + nbPriceHtml(game) + nbSearchHtml(game, games) + nbMlHtml(mls, game);
    for (const b of grid.querySelectorAll('.pk-jl')) b.hidden = !grid.querySelector(b.dataset.to);
  }


  // -------------------------------------------------------------------------
  // Men's college basketball (2026-12-14, the owner: "yes spend the credit and build the moneyline
  // tab"): the moneyline only, logged and graded, not on Picks
  // -------------------------------------------------------------------------
  // The NBA's read on another league: the sharp books' fair chance against the best DK/FD price,
  // each game's two teams with ESPN's rank, record and last five over the teams they played, the
  // day's 75%+ favorites as tiles, and the log's record by band beside the replay that put it here.
  async function refreshCbb() {
    if (!LIVE_MODE) return;
    boardReadStart('cbb');
    const d = await fetchJson('/api/cbb-board').catch(() => null);
    state.cbb = d && Array.isArray(d.games) ? d : { games: [], error: d ? d.error || 'no board' : 'unreachable' };
    renderCbb();
  }
  const CBB_BAR = 75;
  // A school by ESPN's short name ("Duke", "UConn"), else the odds feed's name less its nickname.
  const cbbName = (g, side) => g[side + 'Short'] || String(g[side] || '').split(/\s+/).slice(0, -1).join(' ') || g[side] || '';
  // Its last five, oldest first: W or L over each opponent's mark (ufL5Html's look).
  function cbbL5Html(list) {
    if (!Array.isArray(list) || !list.length) return '';
    const five = list.slice(0, 5).reverse();
    const col = (x) => `<i class="uf-l5c" title="${esc(`${x.r} ${x.s} ${x.h ? 'v' : '@'} ${x.o || 'unknown'}`)}"><i class="tf-r tf-${x.r === 'W' ? 'w' : 'l'}">${esc(x.r)}</i>`
      + `${avatarHtml({ sport: 'cbb', isTeam: true, team: x.o, name: x.o || '?', logo: x.ol !== false && /^\d+$/.test(String(x.oid || '')) ? `ncaa/500/${x.oid}.png` : null, size: 20 })}</i>`;
    const said = five.map((x) => `${x.r} ${x.h ? 'v' : '@'} ${x.o || 'unknown'}`).join(', ');
    return `<i class="uf-l5 cb-l5" role="img" aria-label="${esc(`Last ${five.length}, oldest first: ${said}`)}">${five.map(col).join('')}</i>`;
  }
  // The likelier winner of a game, or null with no fair line.
  function cbbFavOf(g) {
    const side = g.pickSide;
    if (!side) return null;
    const fair = side === 'home' ? g.homeFair : g.awayFair;
    if (fair == null) return null;
    const other = side === 'home' ? 'away' : 'home';
    return { g, side, fair, name: cbbName(g, side), opp: cbbName(g, other), price: side === 'home' ? g.homePrice : g.awayPrice, book: side === 'home' ? g.homeBook : g.awayBook };
  }
  const cbbSrc = (g) => (g.fairSrc === 'pinnacle' ? 'Pinnacle' : g.fairSrc === 'sharp-pool' ? `sharp ${g.sharpN}` : 'no sharp book');
  function cbbTeamHtml(g, side, fav) {
    const name = cbbName(g, side), rank = g[side + 'Rank'], rec = g[side + 'Rec'];
    const price = side === 'home' ? g.homePrice : g.awayPrice, book = side === 'home' ? g.homeBook : g.awayBook;
    const fair = side === 'home' ? g.homeFair : g.awayFair;
    const where = side === 'home' ? (g.neutral ? 'neutral' : 'home') : (g.neutral ? 'neutral' : 'away');
    return `<div class="cb-t${fav ? ' fav' : ''}">`
      + avatarHtml({ sport: 'cbb', isTeam: true, team: g[side + 'Ab'] || name, name, logo: g[side + 'Logo'], size: 28 })
      + `<span class="cb-n">${rank ? `<i class="cb-rk">${esc(String(rank))}</i>` : ''}<b>${esc(name)}</b>${rec ? `<span class="cb-rec">${esc(rec)}</span>` : ''}<span class="cb-at">${where}</span></span>`
      + `<span class="cb-l">${cbbL5Html(g[side + 'Last'])}</span>`
      + `<span class="cb-pr mono">${typeof price === 'number' ? `${esc(rfAm(price))}<small>${esc(bkLabel(book))}</small>` : '—'}</span>`
      + `<em class="cb-f">${fair != null ? esc(String(fair)) + '%' : '—'}</em></div>`;
  }
  function cbbGameHtml(g) {
    const fav = cbbFavOf(g);
    return `<article class="cb-g${fav && fav.fair >= CBB_BAR ? ' strong' : ''}">`
      + `<div class="cb-gh"><span>${esc(nbTime(g.commence))}</span><span class="ctx-chip" title="Where the fair chance comes from">${esc(cbbSrc(g))}</span></div>`
      + cbbTeamHtml(g, 'away', fav && fav.side === 'away') + cbbTeamHtml(g, 'home', fav && fav.side === 'home') + '</article>';
  }
  function cbbRecHtml(d) {
    const b = (d.record && d.record.byBand) || {};
    const wins = (x) => parseInt(String((x && x.record) || '0'), 10) || 0;
    const tile = (k, x, why) => `<div class="uf-rt"><span>${esc(k)}</span><b>${x && x.n ? `${wins(x)} of ${x.n}` : '—'}</b>`
      + `<p>${esc([x && x.n ? `shown ${x.expected}%` : 'none graded yet', why].filter(Boolean).join(' · '))}</p></div>`;
    return `<section class="rf-sec lo-rec cb-hist" aria-labelledby="cbbRecH">${rfHead('cbbRecH', 'How the favorites did', 'ml', 'Each game’s favorite at the chance shown before it started')}`
      + `<div class="uf-recs lo-recs">${tile('75%+', b['75+'], 'off Picks for now')}${tile('65–75%', b['65-75'], '')}${tile('Under 65%', b['under 65'], '')}</div>`
      + '<div class="uf-st lo-replay"><div><b>2025-26 replay: 75%+ favorites won 1,495 of 1,724</b><span>87% won vs about 85% shown at DraftKings’ closing price, so the chances were honest or a little low. Betting them straight at DraftKings still lost about 2%: the chance is what this tab is for.</span></div><em>87%</em></div></section>';
  }
  // The favorites strip: the top CBB_FAV_TOP at CBB_BAR%+, the rest behind "Show all" (2026-12-15, the
  // owner: a full college night had 16 tiles, about 1,100px on a phone before the record and the games).
  const CBB_FAV_TOP = 5;
  function cbbFavStripHtml(on, under, all) {
    if (!on.length && !under.length) return '';
    const pr = (f) => (typeof f.price === 'number' ? `${rfAm(f.price)} ${bkLabel(f.book)}` : '');
    const tile = (f) => `<div class="uf-st uf-fav"><div><b>${esc(f.name)}</b><span>${esc([`v ${f.opp}`, pr(f), nbTime(f.g.commence)].filter(Boolean).join(' · '))}</span></div><em>${esc(String(f.fair))}%</em></div>`;
    const cut = on.length > CBB_FAV_TOP;
    const shown = cut && !all ? on.slice(0, CBB_FAV_TOP) : on;
    return `<div class="uf-strong uf-favs"><span class="nb-ck">Moneyline favorites · ${CBB_BAR}%+</span>`
      + (on.length ? `<div class="uf-sts">${shown.map(tile).join('')}</div>` : '')
      + (cut ? `<button type="button" class="rf-btn nb-more" data-action="cbb-fav-all" aria-expanded="${all}">${all ? `Show the top ${CBB_FAV_TOP} ▴` : `Show all ${on.length} ▾`}</button>` : '')
      + (!on.length && under.length ? `<p class="uf-fnote">No favorite at ${CBB_BAR}%+ on this slate: the closest is ${esc(under[0].name)} at ${esc(String(under[0].fair))}%${pr(under[0]) ? ` (${esc(pr(under[0]))})` : ''}.</p>` : '') + '</div>';
  }
  function renderCbb(now = Date.now()) {
    const grid = document.getElementById('cbbGrid');
    if (!grid) return;
    const d = state.cbb, count = document.getElementById('cbbCount'), note = document.getElementById('cbbNote');
    if (!d) { grid.innerHTML = '<div class="nfl-empty">Loading…</div>'; return; }
    const sp = mlDaySplit(d.games || [], now), table = mlTableGames('cbb', sp);
    if (count) count.textContent = d.inSeason === false ? 'Off-season' : mlCountText(sp, now);
    if (note) note.textContent = 'Sharp-book fair line · best DK/FD price' + (d.asOf ? ` · prices as of ${soccerKick(d.asOf)}` : '') + ' · not on Picks';
    const favs = table.map(cbbFavOf).filter(Boolean).sort((a, b) => b.fair - a.fair);
    const on = favs.filter((f) => f.fair >= CBB_BAR), under = favs.filter((f) => f.fair < CBB_BAR);
    const view = state.cbbView === 'fav' ? 'fav' : 'all';
    const strip = cbbFavStripHtml(on, under, !!state.cbbFavAll);
    const shown = view === 'fav' ? table.filter((g) => { const f = cbbFavOf(g); return f && f.fair >= CBB_BAR; }) : table;
    const chips = table.length ? `<div class="sp-chips cb-chips">${[['all', `All games · ${table.length}`], ['fav', `${CBB_BAR}%+ favorites · ${table.filter((g) => { const f = cbbFavOf(g); return f && f.fair >= CBB_BAR; }).length}`]]
      .map(([k, l]) => `<button type="button" class="sp-chip${k === view ? ' on' : ''}" data-action="cbb-view" data-view="${k}" aria-pressed="${k === view}">${esc(l)}</button>`).join('')}</div>` : '';
    const days = [...new Set(shown.map((g) => ptDayOf(Date.parse(g.commence))))];
    const read = d.asOf ? ` Lines last read ${soccerKick(d.asOf)}.` : '';
    const none = d.error ? `The board is unavailable (${d.error}).`
      : d.inSeason === false ? 'College basketball is between seasons. The board comes back in November.'
        : !d.asOf ? 'No college lines read yet: the first read comes once a game is inside a day and a half.'
          : !sp.shown.length ? `No college games priced in the next day and a half.${read}`
            : !shown.length ? `No favorite at ${CBB_BAR}%+ on this slate.` : '';
    const body = days.map((dy) => `<div class="cb-day"><h3 class="ufc-seg-h">${esc(propDayTitle(dy, now))}</h3><div class="cb-gs">${shown.filter((g) => ptDayOf(Date.parse(g.commence)) === dy).map(cbbGameHtml).join('')}</div></div>`).join('')
      + mlLaterHtml('cbb', sp, now) + (none ? `<div class="nfl-empty">${esc(none)}</div>` : '');
    grid.innerHTML = `<div class="rf-top nb-top">${strip}</div>${cbbRecHtml(d)}`
      + `<section class="rf-sec cb-sec" aria-labelledby="cbbGamesH">${rfHead('cbbGamesH', 'Every game’s moneyline', 'price', 'Each team’s last five over the teams it played')}${chips}${body}</section>`;
  }


  // -------------------------------------------------------------------------
  // UFC (2026-11-19): the card, each fight's moneyline, fight time and how it ends
  // -------------------------------------------------------------------------
  // The moneyline is the other sports' (the sharp books' fair chance against the best DK/FD price;
  // a favourite at 65%+ goes on Picks). Fight time is DraftKings' total rounds, and the chance at
  // any number from every UFC fight since January 2024 bent to meet it (the board's curve):
  // PrizePicks' line is typed here, saved by the entries key and graded at that number, off Picks
  // until its record clears the bar. How it ends is information only. All of it graded from
  // ESPN's fight center. Significant strikes and takedowns (2026-11-20) are each fighter's, from
  // their UFC fights since January 2024 and the opponent's, over the same fight-time chances:
  // PrizePicks' line typed on the fighter, logged and graded the same way, off Picks.
  async function refreshUfc() {
    if (!LIVE_MODE) return;
    boardReadStart('ufc');
    const d = await fetchJson('/api/ufc-board').catch(() => null);
    state.ufc = d && Array.isArray(d.bouts) ? d : { bouts: [], error: d ? d.error || 'no card' : 'unreachable' };
    renderUfc();
    ufcSavedLoad();
  }
  const UFC_HOW = { ko: 'KO/TKO', sub: 'submission', dec: 'decision', dq: 'disqualification' };
  const ufcClock = (m) => { if (m == null) return '—'; const s = Math.round(m * 60); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const ufcBout = (id) => ((state.ufc && state.ufc.bouts) || []).find((b) => b.id === id) || null;
  // The line on show: one being stepped, else the one saved, else DraftKings' number in minutes where
  // the fight can reach it (a 4.5 rounds line on a three-round fight started the stepper at 22.5).
  const ufcLineOf = (b) => {
    const set = state.ufcLines && state.ufcLines[b.id], saved = state.ufcSaved && state.ufcSaved[b.id];
    return set != null ? set : saved != null ? saved : b.time && b.time.fits !== false ? b.time.minutes : b.rounds * 2.5;
  };
  const ufcOverAt = (b, line) => { const v = (b.curve || [])[Math.round(line * 2) - 1]; return typeof v === 'number' ? v : null; };
  // ---- The UFC board (2026-12-12, the owner's approved "UFC board": design/ufc/) -----------------------
  // Four record tiles, the amber card until the moneylines open (36 hours before the first fight), the
  // market switch, the strongest fight-time reads past the 2-pick bar, then the card by section, a card
  // a fight: the fighters face to face, fight time as an Over bar, how it ends as one stacked bar, the
  // PrizePicks time stepper. Repeated numbers are right (DraftKings prices fights alike, and the KO
  // share is set per weight class): no flag on them.
  const UF_OPEN_H = 36;
  const ufBar = () => (PP_BREAK_EVEN[2] || ['', 57.7])[1];
  const ufLast = (f) => String((f && f.name) || '').trim().split(/\s+/).pop();
  const ufFirstAt = (d) => Math.min(...d.bouts.map((b) => Date.parse(b.commence)).filter((t) => !isNaN(t)));
  const ufPriced = (d) => d.bouts.some((b) => b.ml && (b.fighters || []).some((f) => b.ml[f.id] && b.ml[f.id].fair != null));
  function ufRecTiles(d, view) {
    const r = d.record || {}, m = d.mlRecord || {}, b65 = m.byBand && m.byBand['65+'];
    const of = (x) => (x && x.n ? `${x.hit} of ${x.n}` : '—');
    const tile = (k, v, s) => `<div class="uf-rt"><span>${esc(k)}</span><b>${esc(v)}</b><p>${esc(s)}</p></div>`;
    const ml = tile('Moneyline 65%+', b65 && b65.n ? String(b65.record) : '—', b65 && b65.n ? 'on Picks' : 'none graded yet · on Picks');
    if (view === 'sig' || view === 'td') {
      const s = (d.propsRecord && d.propsRecord[view]) || {}, pj = s.proj || {};
      const own = view === 'sig' ? s.atMid : s.at05;
      return `<div class="uf-recs">${ml}${tile('At your PP lines', of(s.atPp), s.atPp && s.atPp.n ? 'off Picks until it clears' : 'none graded yet')}`
        + (view === 'sig' ? tile('More at the 50/50 line', own && own.n ? `${own.over} of ${own.n}` : '—', 'information only')
          : tile('A takedown (0.5)', own && own.n ? `${Math.round(own.over / own.n * 1000) / 10}%` : '—', own && own.n ? `shown ${own.shown}%` : 'none graded yet'))
        + tile('Projected v landed', pj.n ? `${pj.shown} v ${pj.landed}` : '—', pj.n ? `${pj.n} fighters` : 'none graded yet') + '</div>';
    }
    return `<div class="uf-recs">${ml}${tile('Fight time at DK line', of(r.timeAtDk), r.timeAtDk && r.timeAtDk.n ? 'off Picks until it clears' : 'none graded yet')}`
      + tile('Likeliest ending', of(r.ends), r.ends && r.ends.n ? 'information only' : 'none graded yet')
      + tile('At your PP lines', of(r.timeAtPp), r.timeAtPp && r.timeAtPp.n ? 'off Picks until it clears' : 'none graded yet') + '</div>';
  }
  // The amber card until the moneylines open: when they do, the event, what comes then.
  function ufNextHtml(d, now) {
    const first = ufFirstAt(d);
    if (!isFinite(first) || ufPriced(d) || d.bouts.every((b) => b.state === 'post')) return '';
    const open = first - UF_OPEN_H * 3600e3;
    const ev = d.event || {};
    const day = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short' }).format(new Date(first));
    return `<div class="sc-next" role="status"><div class="sc-nx"><span class="sc-nk">${open > now ? `Moneylines open ${esc(soccerKick(new Date(open).toISOString()))}` : 'Moneylines open soon'}</span>`
      + `<b>${esc([ev.name || 'UFC', day, scPlural(d.bouts.length, 'fight')].join(' · '))}</b>`
      + `<span>Moneylines are read from ${UF_OPEN_H} hours before the first fight (${esc(soccerKick(new Date(first).toISOString()))}). Favorites at 65%+ go on Picks then. Fight time and endings are here now.</span></div></div>`;
  }
  // The fight's read at the line on show: the side that clears, and its chance.
  function ufRead(b) {
    if (b.result || b.state !== 'pre' || !b.time || b.time.fits === false) return null;
    const line = ufcLineOf(b), p = ufcOverAt(b, line);
    if (p == null) return null;
    const more = p >= 50, ch = more ? p : Math.round((100 - p) * 10) / 10;
    return { line, more, ch, clears: ch >= ufBar() };
  }
  // The moneyline favorites (2026-12-12, the owner: "show the money line favorites on the UFC"): each
  // fight's sharp-book favorite at Picks' bar (ufc_ml in worker.js, 65%+), likeliest first, with its
  // best DK/FD price; the rest counted under them. Not before the moneylines are read, nor after a
  // fight has started.
  const UF_ML_MIN = 65;
  function ufFavOf(b) {
    const ml = b.ml || {};
    if (b.result || b.state !== 'pre') return null;
    const xs = (b.fighters || []).map((f) => ({ f, m: ml[f.id] })).filter((x) => x.m && x.m.fair != null);
    if (xs.length < 2) return null;
    const [fav, dog] = xs[0].m.fair >= xs[1].m.fair ? xs : [xs[1], xs[0]];
    return { b, f: fav.f, opp: dog.f, fair: fav.m.fair, price: fav.m.price, book: fav.m.book };
  }
  // On Picks = Picks lists the bout's moneyline (2026-12-12). Picks builds its legs from the logged
  // sides at the chance logged, so a favorite at 65%+ on the board need not be one: on UFC 335 at
  // 1:11 PM it had five of the eight (Pinas, never logged, Green and Conceição not).
  const ufOnPicks = (b) => !!(b.ml && b.ml.gameId) && tabMlCardLegs('ufc_ml').some((x) => String((x.spec && x.spec.gamePk) || '') === String(b.ml.gameId));
  function ufFavsHtml(d) {
    const all = d.bouts.map(ufFavOf).filter(Boolean);
    if (!all.length) return '';
    const on = all.filter((x) => x.fair >= UF_ML_MIN).sort((a, b) => b.fair - a.fair), rest = all.length - on.length;
    const tile = (x) => `<div class="uf-st uf-fav"><div><b>${esc(x.f.name)}</b><span>${esc([`v ${ufLast(x.opp)}`, x.price != null ? `${rfAm(x.price)} ${bkLabel(x.book)}` : '', x.b.segment, ufOnPicks(x.b) ? 'on Picks' : 'not on Picks yet'].filter(Boolean).join(' · '))}</span></div><em>${esc(String(Math.round(x.fair * 10) / 10))}%</em></div>`;
    const foot = rest ? `<p class="uf-fnote">${rest === all.length ? `No favorite at ${UF_ML_MIN}%+ yet: the ${scNum(rest)} closest are on the cards below.` : `${scTitle(scNum(rest))} more ${rest === 1 ? 'fight has its' : 'fights have their'} favorite under ${UF_ML_MIN}%, on the cards below.`}</p>` : '';
    return `<div class="uf-strong uf-favs"><span class="nb-ck">Moneyline favorites · ${UF_ML_MIN}%+ go on Picks</span>${on.length ? `<div class="uf-sts">${on.map(tile).join('')}</div>` : ''}${foot}</div>`;
  }
  function ufStrongHtml(d) {
    const xs = d.bouts.map((b) => ({ b, r: ufRead(b) })).filter((x) => x.r && x.r.clears).sort((a, b) => b.r.ch - a.r.ch).slice(0, 3);
    if (!xs.length) return '';
    const tile = ({ b, r }) => {
      const why = r.more ? (b.pDist != null ? `goes the distance ${b.pDist}%` : '') : (b.ends && (b.ends.src === 'dk' || b.ends.src === 'rounds') ? `KO/TKO ${b.ends.ko}%` : '');
      // The fight's moneyline favourite beside the read (2026-12-12), as every pick on the other tabs.
      const fv = ufFavOf(b), ml = fv ? `ML ${ufLast(fv.f)} ${fv.price != null ? `${rfAm(fv.price)} · ` : ''}${Math.round(fv.fair)}%` : '';
      return `<div class="uf-st"><div><b>${esc(`${ufLast(b.fighters[0])} vs ${ufLast(b.fighters[1])}`)}</b><span>${esc([`${r.more ? 'More' : 'Less'} than ${r.line} min`, why, ml].filter(Boolean).join(' · '))}</span></div><em>${esc(String(r.ch))}%</em></div>`;
    };
    return `<div class="uf-strong"><span class="nb-ck">Strongest fight-time reads · not on Picks yet</span><div class="uf-sts">${xs.map(tile).join('')}</div></div>`;
  }
  // A fighter's last five under his name (2026-12-12, the owner: "show the moneyline and teams played on
  // the UFC tab too"): W, L or D a fight, oldest to latest as the other tabs' rows, each over the face of
  // the fighter he met (ESPN's id in the history, ufcLastFights). The full list stays in the fold below.
  function ufL5Html(fs) {
    if (!Array.isArray(fs) || !fs.length) return '';
    const col = (x) => {
      const r = x[3] === 'W' ? 'w' : x[3] === 'D' ? 't' : 'l';
      const tip = `${x[3]} v ${x[1] || 'unknown'}, ${UFC_HOW_SHORT[x[4]] || x[4] || ''} · ${ufcDay(x[0])}`;
      return `<i class="uf-l5c" title="${esc(tip)}"><i class="tf-r tf-${r}">${esc(x[3])}</i>${avatarHtml({ sport: 'ufc', playerId: x[2], name: x[1] || '?', size: 20 })}</i>`;
    };
    const said = fs.slice().reverse().map((x) => `${x[3]} v ${x[1] || 'unknown'}`).join(', ');
    return `<i class="uf-l5" role="img" aria-label="${esc(`Last ${fs.length}, oldest first: ${said}`)}">${fs.slice().reverse().map(col).join('')}</i>`;
  }
  // One fight: the weight and rounds, the fighters face to face (their moneylines once read, their last
  // five over the fighters they met), then the view's rows.
  function ufCardHtml(b, view) {
    const ml = b.ml || {};
    const won = (f) => !!(b.result && b.result.winner === f.id);
    const side = (f, right) => {
      // ★ = on Picks (2026-12-12): the favorite at 65%+, as the favorites strip above. It was the
      // logged side (gmpicks), which takes every favorite and can miss one logged late.
      // Since the same day's NBA/NHL change: on Picks itself, not the bar alone (ufOnPicks).
      const fv = ufFavOf(b), pick = !!(fv && fv.f.id === f.id && fv.fair >= UF_ML_MIN && ufOnPicks(b)), m = ml[f.id];
      return `<div class="uf-f${right ? ' r' : ''}${won(f) ? ' won' : ''}">${avatarHtml({ sport: 'ufc', playerId: f.id, name: f.name, size: 40 })}`
        + `<div><b>${esc(f.name)}${won(f) ? ' <span class="ufc-w">W</span>' : ''}</b><span>${esc([f.record, f.country].filter(Boolean).join(' · '))}</span>`
        + (m && m.fair != null ? `<span class="uf-ml">${pick ? '★ ' : ''}${esc(String(Math.round(m.fair)))}% · ${esc(rfAm(m.price))} ${esc(bkLabel(m.book))}</span>` : '')
        + (b.last && !b.result ? ufL5Html(b.last[f.id]) : '') + '</div></div>';
    };
    const head = `<div class="uf-ch"><b>${esc(b.weight || 'Bout')}</b><span>· ${esc(String(b.rounds))} rounds</span>${b.mainEvent ? '<span class="uf-tag">Main event</span>' : ''}${b.title ? '<span class="uf-tag t">Title fight</span>' : ''}</div>`;
    const pair = `<div class="uf-pair">${side(b.fighters[0], false)}<span class="uf-vs">vs</span>${side(b.fighters[1], true)}</div>`;
    let body;
    if (b.result) body = ufcResultHtml(b);
    else if (b.state === 'in') body = ufcTimeHtml(b) + '<div class="ufc-row"><span class="ufc-k">Now</span><span>In progress</span></div>';
    else if (view === 'sig' || view === 'td') body = ufTimeHtml(b) + ufcPropsHtml(b, view);
    else {
      const r = ufRead(b);
      body = ufTimeHtml(b) + ufEndsHtml(b) + `<div class="uf-pp">${ufcPpHtml(b)}</div>`
        + (r && r.clears ? `<p class="uf-clr">${r.more ? 'More' : 'Less'} ${esc(String(r.ch))}% · clears the 2-pick bar (fight time is off Picks)</p>` : '');
    }
    // Each fighter's last five and any meeting (main's 9d80fa3, Dec 10), folded under the card as on the old one.
    const L = b.last, f0 = b.fighters[0], f1 = b.fighters[1];
    const lastIn = L && !b.result ? ufcLastHtml({ ...f0, fights: L[f0.id] || [] }, { ...f1, fights: L[f1.id] || [] }, L.met) : '';
    const lastFold = lastIn ? `<details class="ufl-fold"><summary>Last fights${(L.met || []).length ? ' · they met before' : ''}</summary>${lastIn}</details>` : '';
    return `<article class="uf-card">${head}${pair}${body}${lastFold}</article>`;
  }
  function ufTimeHtml(b) {
    const t = b.time;
    if (!t || t.fits === false) return ufcTimeHtml(b);
    const dist = b.pDist != null ? ` · distance ${esc(String(b.pDist))}%` : '';
    return `<div class="uf-row"><div class="uf-rh"><span class="uf-k">Fight time · DK ${esc(String(t.line))} rounds (${esc(ufcClock(t.minutes))})</span><span>Over <b>${esc(String(t.pOver))}%</b>${dist}</span></div>`
      + `<div class="uf-bar" role="img" aria-label="Over ${esc(String(t.pOver))}%"><i style="width:${Math.max(0, Math.min(100, t.pOver))}%"></i></div></div>`;
  }
  function ufEndsHtml(b) {
    const e = b.ends;
    if (!e || (e.src !== 'dk' && e.src !== 'rounds')) return ufcEndsHtml(b);
    const all = [['ko', 'KO/TKO', e.ko], ['sub', 'Sub', e.sub], ['dec', 'Decision', e.dec]];
    const top = all.reduce((a, x) => (x[2] > a[2] ? x : a));
    return `<div class="uf-row"><div class="uf-rh"><span class="uf-k">How it ends</span><span><b>Likeliest: ${esc(top[1])} ${esc(String(top[2]))}%</b></span></div>`
      + `<div class="uf-ends" role="img" aria-label="${esc(all.map((x) => `${x[1]} ${x[2]}%`).join(', '))}">${all.map(([k, , v]) => `<i class="uf-${k}" style="width:${Math.max(0, Math.min(100, v))}%"></i>`).join('')}</div>`
      + `<div class="uf-el">${all.map(([k, n, v]) => `<span><i class="uf-${k}"></i>${esc(n)} ${esc(String(v))}%</span>`).join('')}</div>`
      + (e.src === 'rounds' ? '<span class="ufc-ends-src">No goes-the-distance price yet: the decision chance is from DraftKings’ rounds line</span>' : '') + '</div>';
  }
  function renderUfc() {
    const grid = document.getElementById('ufcGrid');
    if (!grid) return;
    const d = state.ufc;
    const count = document.getElementById('ufcCount'), note = document.getElementById('ufcNote');
    if (!d) { grid.innerHTML = '<div class="nfl-empty">Loading…</div>'; return; }
    if (!d.bouts.length) { grid.innerHTML = `<div class="nfl-empty">${d.error ? `The card is unavailable (${esc(d.error)}).` : 'No UFC card posted yet.'}</div>`; return; }
    const ev = d.event || {}, now = Date.now(), first = ufFirstAt(d);
    // The UFC board (2026-12-12): "UFC 335 · 13 fights · Sat" beside the title.
    const evShort = String(ev.name || '').split(':')[0].trim();
    if (count) count.textContent = [evShort, scPlural(d.bouts.length, 'fight'), isFinite(first) ? new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', weekday: 'short' }).format(new Date(first)) : ''].filter(Boolean).join(' · ');
    // "Prices as of" only when this card has a price (2026-11-23): mlAsOf is the last read, and
    // after a card it stays on that one, so the next card (unpriced until 36 hours out) read
    // "prices as of" last Saturday. The 36 hours are the amber card's now (2026-12-12).
    if (note) note.textContent = 'Sharp-book fair line · best DK/FD price' + (d.mlAsOf && ufPriced(d) ? ` · prices as of ${soccerKick(d.mlAsOf)}` : '');
    const segs = [];
    for (const b of d.bouts) {
      let s = segs.find((x) => x.name === b.segment);
      if (!s) segs.push(s = { name: b.segment, start: b.commence, bouts: [] });
      s.bouts.push(b);
      if (Date.parse(b.commence) < Date.parse(s.start)) s.start = b.commence;
    }
    const view = ufcView();
    const sw = `<div class="nb-ctl uf-mk"><span class="nb-ck" id="ufcMkLbl">Market</span><div class="rf-seg" role="group" aria-labelledby="ufcMkLbl">${Object.entries(UFC_VIEWS).map(([k, name]) => `<button type="button" class="pk-sz${k === view ? ' on' : ''}" data-action="ufc-stat" data-stat="${k}" aria-pressed="${k === view}">${esc(name)}</button>`).join('')}</div></div>`;
    grid.innerHTML = `<div class="rf-top nb-top">${ufRecTiles(d, view)}${ufNextHtml(d, now)}${ufFavsHtml(d)}${sw}${view === 'time' ? ufStrongHtml(d) : ''}</div>`
      + segs.map((s) => `<section class="uf-seg" aria-label="${esc(s.name)}"><div class="uf-sh"><h2>${esc(s.name)}</h2><span>${esc(`${soccerKick(s.start)} · ${scPlural(s.bouts.length, 'fight')}`)}</span></div>`
        + `<div class="uf-grid">${s.bouts.map((b) => ufCardHtml(b, view)).join('')}</div></section>`).join('');
  }

  // One stat at a time, as the props cards (2026-11-20): fight time and how it ends, or each
  // fighter's significant strikes or takedowns.
  const UFC_VIEWS = { time: 'Fight time', sig: 'Sig. strikes', td: 'Takedowns' };
  const UFC_STAT_WORDS = { sig: 'significant strikes', td: 'takedowns' };
  const ufcView = () => (UFC_VIEWS[state.ufcStat] ? state.ufcStat : 'time');
  function ufcRecordHtml(d, view) {
    const r = d.record || {}, m = d.mlRecord || {}, b65 = m.byBand && m.byBand['65+'];
    const of = (x) => (x && x.n ? `${x.hit} of ${x.n}` : 'none graded yet');
    const ml = `<span><b>Moneyline 65%+</b> ${b65 && b65.n ? esc(b65.record) : 'none graded yet'}</span>`;
    if (view === 'sig' || view === 'td') {
      const s = (d.propsRecord && d.propsRecord[view]) || {}, pj = s.proj || {};
      const own = view === 'sig' ? s.atMid : s.at05;
      const h = d.history;
      return '<div class="ufc-rec">' + ml
        + `<span><b>At your PrizePicks lines</b> ${of(s.atPp)}</span>`
        + (view === 'sig'
          ? `<span><b>More at the model's 50/50 line</b> ${own && own.n ? `${own.over} of ${own.n}` : 'none graded yet'}</span>`
          : `<span><b>A takedown (0.5)</b> ${own && own.n ? `shown ${esc(String(own.shown))}%, landed ${esc(String(Math.round(own.over / own.n * 1000) / 10))}%` : 'none graded yet'}</span>`)
        + `<span><b>Projected v landed</b> ${pj.n ? `${esc(String(pj.shown))} v ${esc(String(pj.landed))} (${pj.n})` : 'none graded yet'}</span>`
        + `<span class="ufc-rec-note">Each fighter's ${UFC_STAT_WORDS[view]} a minute in UFC fights since January 2024${h && h.fights ? ` (${esc(String(h.fights))} fights)` : ''} and what the opponent has given up, over each fight's fight-time chances. Type PrizePicks' line to price it: logged and graded, off Picks until its record clears the bar.</span>`
        + '</div>';
    }
    return '<div class="ufc-rec">' + ml
      + `<span><b>Fight time at DraftKings' line</b> ${of(r.timeAtDk)}</span>`
      + `<span><b>At your PrizePicks lines</b> ${of(r.timeAtPp)}</span>`
      + `<span><b>Likeliest ending</b> ${of(r.ends)}</span>`
      + '<span class="ufc-rec-note">Favourites at 65%+ go on Picks. Fight time stays off Picks until its record clears the bar; how it ends is information only. Both count only the fights DraftKings prices.</span>'
      + '</div>';
  }
  // ---- UFC fighters' last fights (2026-12-10, the owner's "previous teams they've played against
  // and with the results of those stats", their pick "UFC fighters") ----------------------------------
  // Each fighter's last five in the UFC since January 2024 (ufcLastFights in worker.js): the result,
  // how and when it ended, who against, and his significant strikes and takedowns there; and any
  // fight the two have had. f: { id, name, record, fights: [[day, opp, oppId, 'W'|'L'|'D', how,
  // minutes, rounds, sig, td]] }. short: the folded card's line a fighter, the results alone.
  const UFC_HOW_SHORT = { ko: 'KO/TKO', sub: 'Sub', dec: 'Dec', draw: 'Draw' };
  function ufcWhen(how, minutes, rounds) {
    if (how === 'dec' || how === 'draw' || !(minutes > 0)) return `${rounds || 3} rds`;
    const r = Math.min(rounds || 5, Math.floor((minutes - 1e-6) / 5) + 1), t = Math.round((minutes - (r - 1) * 5) * 60);
    return `R${r} ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
  }
  function ufcDay(d) {
    const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(d || '');
    return m ? `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m[2]) - 1]} ${Number(m[3])}, ${m[1]}` : '';
  }
  function ufcLastHtml(a, b, met, short) {
    // Nothing to say for either and no meeting: no block (and no fold for it).
    if (!((a && a.fights) || []).length && !((b && b.fights) || []).length && !(met || []).length) return '';
    const one = (f) => {
      const fs = (f && f.fights) || [];
      const n = { W: 0, L: 0, D: 0 };
      for (const x of fs) n[x[3]] = (n[x[3]] || 0) + 1;
      const rec = fs.length ? `${n.W}-${n.L}${n.D ? `-${n.D}` : ''} in his last ${fs.length}` : 'no UFC fight since January 2024';
      const head = `<div class="ufl-h">${avatarHtml({ sport: 'ufc', playerId: f.id, name: f.name, size: 28 })}<b>${esc(f.name)}</b>`
        + `<span class="ufl-rec">${esc(rec)}${f.record ? ` · ${esc(f.record)} overall` : ''}</span></div>`;
      if (short) return `<div class="ufl-f">${head}<span class="ufl-rs" aria-hidden="true">${fs.map((x) => `<i class="tf-r tf-${x[3] === 'W' ? 'w' : x[3] === 'D' ? 't' : 'l'}">${x[3]}</i>`).join('')}</span></div>`;
      const rows = fs.map((x) => `<li><i class="tf-r tf-${x[3] === 'W' ? 'w' : x[3] === 'D' ? 't' : 'l'}">${x[3]}</i>`
        + `<span class="ufl-how">${esc(UFC_HOW_SHORT[x[4]] || x[4] || '')} ${esc(ufcWhen(x[4], x[5], x[6]))}</span>`
        + `<span class="ufl-v">v ${esc(x[1] || 'unknown')}</span>`
        + `<span class="ufl-st">${typeof x[7] === 'number' ? `${x[7]} sig` : ''}${typeof x[8] === 'number' ? ` · ${x[8]} TD` : ''} · ${esc(ufcDay(x[0]))}</span></li>`).join('');
      return `<div class="ufl-f">${head}${rows ? `<ol class="ufl-list">${rows}</ol>` : ''}</div>`;
    };
    const ids = { [a.id]: a.name, [b.id]: b.name };
    const meets = (met || []).map((m) => `${ufcDay(m[0])}: ${m[1] ? `${esc(ids[m[1]] || 'the other')} won by ${esc(UFC_HOW[m[2]] || m[2])}, ${esc(ufcWhen(m[2], m[3], m[4]))}` : 'a draw'}`);
    const metLine = meets.length && !short ? `<div class="ufl-met">They met before: ${meets.join('; ')}.</div>` : '';
    return `<div class="ufl${short ? ' short' : ''}"><div class="ufl-t">Last fights</div>${one(a)}${one(b)}${metLine}</div>`;
  }
  function ufcBoutHtml(b, view = 'time') {
    const ml = b.ml || {};
    const won = (f) => !!(b.result && b.result.winner === f.id);
    const fighter = (f) => {
      const m = ml[f.id], pick = ml.pick === f.id && !b.result;
      return `<div class="ufc-f${pick ? ' is-pick' : ''}${won(f) ? ' is-won' : ''}">`
        + avatarHtml({ sport: 'ufc', playerId: f.id, name: f.name, size: 44 })
        + `<div class="ufc-fn"><b>${esc(f.name)}${won(f) ? ' <span class="ufc-w">W</span>' : ''}</b>`
        + `<span class="ufc-fr">${esc([f.record, f.country].filter(Boolean).join(' · '))}</span>`
        + (m && m.fair != null ? `<span class="ufc-ml">${pick ? '<span class="ufc-star" title="The side the sharp books favour: logged and graded">★</span> ' : ''}`
          + `${esc(String(Math.round(m.fair)))}% · ${esc(AM(m.price))} ${esc(bkLabel(m.book))}</span>` : '')
        + '</div></div>';
    };
    const tags = [b.mainEvent ? 'Main event' : '', b.title ? 'Title fight' : '', b.weight, `${b.rounds} rounds`].filter(Boolean);
    const now = '<div class="ufc-row"><span class="ufc-k">Now</span><span>In progress</span></div>';
    const body = b.result ? ufcResultHtml(b)
      : view === 'sig' || view === 'td' ? ufcTimeHtml(b) + (b.state === 'in' ? now : ufcPropsHtml(b, view))
        : ufcTimeHtml(b) + ufcEndsHtml(b) + (b.state === 'in' ? now : ufcPpHtml(b));
    // Their last fights (2026-12-10), folded: a card has a dozen bouts.
    const L = b.last, f0 = b.fighters[0], f1 = b.fighters[1];
    const lastIn = L && !b.result ? ufcLastHtml({ ...f0, fights: L[f0.id] || [] }, { ...f1, fights: L[f1.id] || [] }, L.met) : '';
    const lastFold = lastIn ? `<details class="ufl-fold"><summary>Last fights${(L.met || []).length ? ' · they met before' : ''}</summary>${lastIn}</details>` : '';
    return `<article class="ufc-bout"><div class="ufc-tags">${tags.map((t) => `<span>${esc(t)}</span>`).join('')}</div>`
      + `<div class="ufc-pair">${fighter(b.fighters[0])}<span class="ufc-vs">v</span>${fighter(b.fighters[1])}</div>${body}${lastFold}</article>`;
  }
  // The PrizePicks payouts doc's fixes (2026-11-27): no number where DraftKings has none. Machado Garry
  // v Amosov, three rounds, carried DraftKings' 4.5 and read "Over 0%"; with no goes-the-distance
  // price the ending was the UFC's average ("Decision 36.3%" on most of a card); with no DraftKings
  // line at all the PrizePicks row priced the averages ("More 57.1%"). The worker sends no curve then.
  function ufcTimeHtml(b) {
    const t = b.time, dist = b.pDist != null ? ` · goes the distance ${esc(String(b.pDist))}%` : '';
    if (!t) return `<div class="ufc-row"><span class="ufc-k">Fight time</span><span>No DraftKings rounds line yet${dist}</span></div>`;
    if (t.fits === false) return `<div class="ufc-row"><span class="ufc-k">Fight time</span><span>DraftKings’ ${esc(String(t.line))} rounds line doesn’t fit a ${esc(String(b.rounds))}-round fight: no chance shown${dist}</span></div>`;
    return `<div class="ufc-row"><span class="ufc-k">Fight time</span><span>DraftKings ${esc(String(t.line))} rounds (${esc(ufcClock(t.minutes))}): <b>Over ${esc(String(t.pOver))}%</b>${dist}</span></div>`;
  }
  function ufcEndsHtml(b) {
    const e = b.ends;
    if (!e) return '';
    // DraftKings' goes-the-distance price, or (2026-11-28) where it has none, its rounds line, said so.
    if (e.src !== 'dk' && e.src !== 'rounds') return '<div class="ufc-row"><span class="ufc-k">How it ends</span><span>No DraftKings goes-the-distance price yet</span></div>';
    const seg = (cls, v) => `<span class="ufc-bar-${cls}" style="width:${Math.max(0, Math.min(100, v))}%"></span>`;
    return `<div class="ufc-row"><span class="ufc-k">How it ends</span><span class="ufc-ends">`
      + `<span class="ufc-bar" aria-hidden="true">${seg('ko', e.ko)}${seg('sub', e.sub)}${seg('dec', e.dec)}</span>`
      + `<span class="ufc-ends-l"><i class="ufc-dot ufc-bar-ko"></i>KO/TKO ${esc(String(e.ko))}% <i class="ufc-dot ufc-bar-sub"></i>Sub ${esc(String(e.sub))}% <i class="ufc-dot ufc-bar-dec"></i>Decision ${esc(String(e.dec))}%</span>`
      + (e.src === 'rounds' ? '<span class="ufc-ends-src">No goes-the-distance price yet: the decision chance is from DraftKings’ rounds line</span>' : '')
      + '</span></div>';
  }
  function ufcPpHtml(b) {
    const line = ufcLineOf(b), p = ufcOverAt(b, line);
    const saved = state.ufcSaved && state.ufcSaved[b.id];
    const btn = (dd, sym, lab) => `<button type="button" class="sp-step" data-action="ufc-step" data-bout="${esc(b.id)}" data-d="${dd}" aria-label="${lab}">${sym}</button>`;
    const lbl = state.ufcSaving && state.ufcSaving[b.id] ? '<span class="sp-lbl">Saving…</span>'
      : saved === line ? '<span class="sp-lbl" title="Saved as PrizePicks\' line: graded at this number">PP line <span class="sp-ok">✓</span></span>'
        : `<button type="button" class="sp-save" data-action="ufc-save" data-bout="${esc(b.id)}" aria-label="Save ${esc(String(line))} minutes as PrizePicks' line">Save line</button>`;
    return `<div class="ufc-row ufc-pp"><span class="ufc-k">PrizePicks time</span><span class="ufc-pp-in">`
      + `${btn(-0.5, '−', 'Half a minute lower')}<b class="pp-line-v">${esc(String(line))}</b>${btn(0.5, '+', 'Half a minute higher')}<span class="sp-lbl">min</span>`
      + (p != null ? `<span class="ufc-pp-p">More ${esc(String(p))}% · Less ${esc(String(Math.round((100 - p) * 10) / 10))}%</span>`
        : b.priced === false ? '<span class="ufc-pp-p">no DraftKings line yet</span>' : '')
      + lbl + '</span></div>';
  }
  function ufcResultHtml(b) {
    const r = b.result, w = b.fighters.find((f) => f.id === r.winner);
    const what = w ? `${w.name} by ${UFC_HOW[r.method] || 'result'}` : r.method === 'draw' ? 'A draw' : r.method === 'nc' ? 'No contest' : 'Over';
    const when = r.method === 'dec' || r.method === 'draw' ? `${b.rounds} rounds` : r.round ? `round ${r.round}, ${r.clock}` : '';
    const [a, c] = b.fighters.map((f) => f.stats || {});
    const stat = (k, lab) => (a[k] != null && c[k] != null ? `${lab} ${a[k]}–${c[k]}` : '');
    const stats = [stat('sig', 'Sig. strikes'), stat('td', 'Takedowns'), stat('sub', 'Sub attempts'), stat('kd', 'Knockdowns')].filter(Boolean);
    // What the log projected before the start (2026-11-20), beside it.
    const pj = b.projected || {}, [pa, pc] = b.fighters.map((f) => pj[f.id] || {});
    const proj = [['sig', 'Sig. strikes'], ['td', 'Takedowns']].filter(([k]) => pa[k] != null && pc[k] != null).map(([k, lab]) => `${lab} ${pa[k]}–${pc[k]}`);
    return `<div class="ufc-row ufc-res"><span class="ufc-k">Result</span><span><b>${esc(what)}</b>${when ? ` · ${esc(when)}` : ''} · fight time ${esc(ufcClock(r.minutes))}</span></div>`
      + (stats.length ? `<div class="ufc-row"><span class="ufc-k">Stats</span><span>${esc(stats.join(' · '))}</span></div>` : '')
      + (proj.length ? `<div class="ufc-row"><span class="ufc-k">Projected</span><span>${esc(proj.join(' · '))}</span></div>` : '');
  }
  // Each fighter's significant strikes or takedowns (2026-11-20): the projection, and PrizePicks'
  // line typed in, priced from the fighter's curve (curve[i] is the chance of more than i + 0.5).
  // A line shows the saved one, else the model's own 50/50 line for strikes and 0.5 for takedowns.
  const ufcPropKey = (b, f, stat) => `${b.id}:${f.id}:${stat}`;
  const ufcPropLineOf = (b, f, stat) => {
    const k = ufcPropKey(b, f, stat), set = state.ufcPl && state.ufcPl[k], saved = state.ufcPs && state.ufcPs[k];
    const m = b.props && b.props[f.id] && b.props[f.id][stat];
    return set != null ? set : saved != null ? saved : stat === 'sig' && m && m.mid != null ? m.mid : 0.5;
  };
  const ufcPropOverAt = (m, line) => {
    if (!m || !m.curve || !m.curve.length) return null;
    const v = m.curve[Math.min(m.curve.length - 1, Math.floor(line))];
    return typeof v === 'number' ? v : null;
  };
  function ufcPropsHtml(b, stat) {
    if (!b.props) return '<div class="ufc-row"><span class="ufc-k">' + esc(UFC_VIEWS[stat]) + '</span><span class="tc-wait">Once the fight history is in: ESPN\'s UFC cards since January 2024 are being read</span></div>';
    return b.fighters.map((f) => {
      const x = b.props[f.id], m = x && x[stat];
      if (!m) return '';
      const k = ufcPropKey(b, f, stat), line = ufcPropLineOf(b, f, stat), p = ufcPropOverAt(m, line);
      const last = String(f.name || '').split(' ').slice(-1)[0];
      return `<div class="ufc-row ufc-pr"><span class="ufc-k">${esc(f.short || last || f.name)}</span><span class="ufc-pr-in">`
        // The average runs above the middle where an early finish is likely (Stirling, Nov 21:
        // 84 strikes on average, 50/50 at 57.5), so strikes show the 50/50 line beside it.
        + `<span class="ufc-pr-proj">Projected <b>${esc(String(m.mean))}</b>`
        + `<span class="ufc-fr">${stat === 'sig' && m.mid != null ? `50/50 at ${esc(String(m.mid))}` : m.curve && m.curve.length ? `${esc(String(Math.round(m.curve[0])))}% to land one` : ''}</span>`
        + `${x.newcomer ? '<span class="tc-wait" title="No UFC fight since January 2024: a rougher number">first fight in the data</span>' : `<span class="ufc-fr">${esc(String(x.fights))} fight${x.fights === 1 ? '' : 's'} in</span>`}</span>`
        + '<span class="sp-line">'
        + `<button type="button" class="sp-step" data-action="ufc-pstep" data-key="${esc(k)}" data-d="-1" aria-label="Lower the line">−</button>`
        + `<input class="sp-in" type="number" inputmode="decimal" step="1" min="0.5" value="${esc(String(line))}" data-ufcp="${esc(k)}" aria-label="PrizePicks line for ${esc(f.name)} ${esc(UFC_STAT_WORDS[stat])}">`
        + `<button type="button" class="sp-step" data-action="ufc-pstep" data-key="${esc(k)}" data-d="1" aria-label="Raise the line">+</button>`
        + `${ufcPropSaveHtml(k, line)}</span>`
        + (p != null ? `<span class="ufc-pp-p" data-ufcpp="${esc(k)}">More ${esc(String(p))}% · Less ${esc(String(Math.round((100 - p) * 10) / 10))}%</span>` : '')
        + '</span></div>';
    }).join('');
  }
  function ufcPropSaveHtml(k, line) {
    if (state.ufcPsaving && state.ufcPsaving[k]) return `<span class="sp-lbl" data-ufcps="${esc(k)}">Saving…</span>`;
    if (state.ufcPs && state.ufcPs[k] === line) return `<span class="sp-lbl" data-ufcps="${esc(k)}" title="Saved as PrizePicks' line: graded at this number">PP line <span class="sp-ok">✓</span></span>`;
    return `<button type="button" class="sp-save" data-ufcps="${esc(k)}" data-action="ufc-psave" data-key="${esc(k)}" aria-label="Save ${esc(String(line))} as PrizePicks' line">Save</button>`;
  }
  // A half line only (45.5; takedowns 0.5 to 14.5), saved a moment after the last change.
  const ufcPropTimers = {};
  function ufcPropLineSet(k, v, wait = 1200) {
    const stat = k.split(':')[2], top = stat === 'td' ? 14.5 : 299.5;
    if (!isFinite(v)) return;
    const line = Math.min(top, Math.max(0.5, Math.floor(v) + 0.5));
    state.ufcPl = { ...(state.ufcPl || {}), [k]: line };
    clearTimeout(ufcPropTimers[k]);
    if (wait != null) ufcPropTimers[k] = setTimeout(() => ufcPropSend(k), wait);
    renderUfc();
  }
  async function ufcPropSend(k) {
    const [boutId, fighterId, stat] = k.split(':');
    const b = ufcBout(boutId), f = b && b.fighters.find((x) => x.id === fighterId);
    if (!b || !f) return;
    const line = ufcPropLineOf(b, f, stat);
    state.ufcPsaving = { ...(state.ufcPsaving || {}), [k]: true };
    renderUfc();
    try {
      const j = await entriesFetch('POST', { boutId, fighterId, stat, line }, '/api/ufc-lines');
      state.ufcPs = { ...(state.ufcPs || {}), [k]: j.line };
    } catch (e) { toast(`Line not saved: ${e.message}`); }
    state.ufcPsaving = { ...(state.ufcPsaving || {}), [k]: false };
    renderUfc();
  }
  function ufcStep(id, d) {
    const b = ufcBout(id);
    if (!b) return;
    const next = Math.min(b.rounds * 5 - 0.5, Math.max(0.5, ufcLineOf(b) + d));
    state.ufcLines = { ...(state.ufcLines || {}), [id]: next };
    renderUfc();
  }
  async function ufcLineSend(id) {
    const b = ufcBout(id);
    if (!b) return;
    const line = ufcLineOf(b);
    state.ufcSaving = { ...(state.ufcSaving || {}), [id]: true };
    renderUfc();
    try {
      const j = await entriesFetch('POST', { boutId: id, line }, '/api/ufc-lines');
      state.ufcSaved = { ...(state.ufcSaved || {}), [id]: j.line };
    } catch (e) { toast(`Line not saved: ${e.message}`); }
    state.ufcSaving = { ...(state.ufcSaving || {}), [id]: false };
    renderUfc();
  }
  // After a reload: the lines this key has saved for bouts not yet graded. Only a device that
  // already holds a key asks, as on the soccer card.
  async function ufcSavedLoad() {
    let k = null;
    try { k = localStorage.getItem(ENTRY_KEY_STORE); } catch (e) { /* no storage, nothing saved here */ }
    if (!k) return;
    try {
      const j = await entriesFetch('GET', null, '/api/ufc-lines');
      const saved = {}, props = {};
      for (const x of (j.lines || [])) saved[x.bout_id] = x.pp_line;
      for (const x of (j.props || [])) {
        if (x.sig_line != null) props[`${x.bout_id}:${x.fighter_id}:sig`] = x.sig_line;
        if (x.td_line != null) props[`${x.bout_id}:${x.fighter_id}:td`] = x.td_line;
      }
      state.ufcSaved = { ...saved, ...(state.ufcSaved || {}) };
      state.ufcPs = { ...props, ...(state.ufcPs || {}) };
      if (state.sport === 'ufc') renderUfc();
    } catch (e) { /* the card works without them; a save says what is wrong */ }
  }

  // -------------------------------------------------------------------------
  // League of Legends (2026-11-28, the owner's OK of the recommended build)
  // -------------------------------------------------------------------------
  // The LCK, LPL, LEC and LCS from Leaguepedia. Each team's chance is from its map results this
  // season (a rating that moves with every win and loss, every team level in January), turned into
  // a series chance by its format, logged until the start and graded on the favourite. No book in
  // the odds feed prices esports, so there is no price beside it. The day's matches as on the other
  // tabs, the next match day's once the day's last has started; what's under way above them and
  // the last day's results below. /api/lol-board is what the Worker stored, never a Leaguepedia read.
  async function refreshLol() {
    if (!LIVE_MODE) return;
    boardReadStart('lol');
    const d = await fetchJson('/api/lol-board').catch(() => null);
    state.lol = d && Array.isArray(d.matches) ? d : { matches: [], error: d ? d.error || 'no board' : 'unreachable' };
    renderLol();
    lolSavedLoad();
  }
  // Leaguepedia tells teams of one name apart in brackets: "LYON (2024 American Team)".
  const lolName = (n) => String(n || '').replace(/\s*\([^)]*\)\s*$/, '') || String(n || '');
  const LOL_LEAGUE_WORDS = { LCK: 'LCK · Korea', LPL: 'LPL · China', LEC: 'LEC · Europe', LCS: 'LCS · North America' };
  // The day's matches, and the next match day's behind "Show them now": the board holds a week,
  // and a chance four days out moves with every map played before it.
  function lolDaySplit(list, now = Date.now()) {
    const sp = mlDaySplit(list, now), t = (m) => Date.parse(m.commence);
    if (!sp.later.length) return sp;
    const next = ptDayOf(Math.min(...sp.later.map(t)));
    return { ...sp, later: sp.later.filter((m) => ptDayOf(t(m)) === next) };
  }
  // ---- The LoL board (2026-12-12, the owner's approved "LoL board": design/lol/) ------------------------
  // The leagues as chips, the amber card between seasons (when the next one starts, from the worker's
  // schedule read), how the model did as three tiles and the 2026 replay, then the series and props
  // behind the market switch: the matches in season, "nothing to show until" between seasons.
  const loBetween = (d) => !d.error && !(d.matches || []).length;
  function loLeagueChips(have, lg) {
    if (have.length > 1) return `<div class="sp-chips lol-chips">${['all', ...have].map((k) => `<button type="button" class="sp-chip${k === lg ? ' on' : ''}" data-action="lol-league" data-league="${k}" aria-pressed="${k === lg}">${k === 'all' ? 'All' : esc(k)}</button>`).join('')}</div>`;
    return `<div class="sp-chips lol-chips lo-lgs" aria-label="Leagues">${Object.keys(LOL_LEAGUE_WORDS).map((k) => `<span class="sp-chip" title="${esc(LOL_LEAGUE_WORDS[k])}">${esc(k)}</span>`).join('')}</div>`;
  }
  function loNextHtml(d) {
    if (!loBetween(d)) return '';
    const n = d.next || {}, day = shortDay(n.start), s = d.season || {};
    const tile = (k, v) => `<div class="sc-nt"><span>${esc(k)}</span><p>${esc(v)}</p></div>`;
    return `<div class="sc-next" role="status"><div class="sc-nx"><span class="sc-nk">No matches scheduled</span>`
      + `<b>${esc(n.name && day ? `Next: ${n.name} · from ${day}` : 'Next: when the first match is scheduled')}</b>`
      + '<span>LCK, LPL, LEC and LCS are all between seasons. Series chances and props come back with the first matches.</span></div>'
      + (s.maps ? `<div class="sc-nts">${tile(`${s.year} maps read`, Number(s.maps).toLocaleString('en-US'))}${s.teams ? tile('Teams', String(s.teams)) : ''}</div>` : '') + '</div>';
  }
  function loRecHtml(d) {
    const r = d.record || {}, b = r.byBand || {};
    const lo = ['50-55', '55-65'].map((k) => b[k] || { n: 0, hit: 0 }), under = { n: lo[0].n + lo[1].n, hit: lo[0].hit + lo[1].hit };
    if (under.n) under.stated = Math.round((lo[0].n * (lo[0].stated || 0) + lo[1].n * (lo[1].stated || 0)) / under.n * 10) / 10;
    const tile = (k, x, why) => `<div class="uf-rt"><span>${esc(k)}</span><b>${x && x.n ? `${x.hit} of ${x.n}` : '—'}</b>`
      + `<p>${esc([x && x.n ? `shown ${x.stated}%` : 'none graded yet', why].filter(Boolean).join(' · '))}</p></div>`;
    return `<section class="rf-sec lo-rec" aria-labelledby="lolRecH">${rfHead('lolRecH', 'How the model did', 'ml', 'Each series’ favorite at the chance shown when it started')}`
      + `<div class="uf-recs lo-recs">${tile('★ 75%+, both teams 8+ maps', r.picks, 'goes on Picks')}${tile('65–75%', b['65-75'], 'noisy in replay')}${tile('Under 65%', under, '')}</div>`
      + '<div class="uf-st lo-replay"><div><b>2026 replay: ★ 75%+ favorites won 131 of 160</b><span>82% won vs about 83% shown, so the chances were close to honest. The ★ ones go on Picks and in its moneyline entry.</span></div><em>82%</em></div></section>';
  }
  function renderLol(now = Date.now()) {
    const grid = document.getElementById('lolGrid');
    if (!grid) return;
    const d = state.lol, count = document.getElementById('lolCount'), note = document.getElementById('lolNote');
    if (!d) { grid.innerHTML = '<div class="nfl-empty">Loading…</div>'; return; }
    const st = d.status || {};
    if (note) {
      const err = st.error ? ` · Leaguepedia refused the last read (${st.error.what}, ${kickWhole(st.error.at)}): what was read before stands` : '';
      // The LoL board (2026-12-12): the leagues are chips now, so the line is the rest.
      note.textContent = 'Each team’s chance from its map results this season · no book price in our feed'
        + err + (st.filling ? ' · reading this season’s results, a few pages at a time' : '');
    }
    const all = (d.matches || []).map((m) => ({ ...m, commence: m.start }));
    const have = Object.keys(LOL_LEAGUE_WORDS).filter((k) => all.some((m) => m.league === k));
    const lg = have.includes(state.lolLeague) ? state.lolLeague : 'all';
    const mine = all.filter((m) => lg === 'all' || m.league === lg);
    const sp = lolDaySplit(mine, now), table = mlTableGames('lol', sp);
    const on = mine.filter((m) => m.state === 'in');
    const past = mine.filter((m) => m.state === 'post' || m.state === 'void').reverse();
    const between = loBetween(d);
    if (count) count.textContent = between ? 'Off-season' : mlCountText(sp, now, 'match', 'matches');
    // The series, or one player stat at a time (2026-11-28), and the leagues.
    const view = lolView();
    const views = `<div class="nb-ctl uf-mk lo-mk"><span class="nb-ck" id="lolMkLbl">Market</span><div class="rf-seg" role="group" aria-labelledby="lolMkLbl">${Object.entries(LOL_VIEWS).map(([k, name]) => `<button type="button" class="pk-sz${k === view ? ' on' : ''}" data-action="lol-stat" data-stat="${k}" aria-pressed="${k === view}">${esc(name)}</button>`).join('')}</div></div>`;
    const group = (title, list) => (list.length ? `<div class="lol-day"><h3 class="ufc-seg-h">${esc(title)}</h3>${list.map((m) => lolMatchHtml(m, view)).join('')}</div>` : '');
    const dayOf = (m) => ptDayOf(Date.parse(m.start));
    const days = [...new Set(table.map(dayOf))];
    const none = d.error ? `The board is unavailable (${d.error}).` : !sp.shown.length ? lolNoneText(d, lg, on.length + past.length > 0) : '';
    const n = d.next || {}, nDay = shortDay(n.start);
    const body = between
      ? scWaitHtml(nDay ? `Nothing to show until ${nDay}` : 'Nothing to show until the first match is scheduled',
        `When ${n.league || 'the first league'} starts, each series shows both teams’ chances, maps played, and kills, assists and deaths lines for PrizePicks.`)
      : (view === 'ml' ? '' : lolPropsRecordHtml(d, view))
        + group('Under way', on)
        + days.map((dy) => group(propDayTitle(dy, now), table.filter((m) => dayOf(m) === dy))).join('')
        + mlLaterHtml('lol', sp, now, 'match', 'starts', 'matches')
        + (none ? `<div class="nfl-empty">${esc(none)}</div>` : '')
        + group('Results', past)
        + (d.season && d.season.maps ? `<p class="lol-season">${esc(String(d.season.year))} season: ${esc(Number(d.season.maps).toLocaleString())} maps read, ${esc(String(d.season.teams))} teams.</p>` : '');
    grid.innerHTML = `<div class="rf-top nb-top">${loLeagueChips(have, lg)}${loNextHtml(d)}</div>${loRecHtml(d)}`
      + `<section class="rf-sec lo-ser" aria-labelledby="lolSerH">${rfHead('lolSerH', 'Series and props', 'props', between ? 'Back with the first matches' : esc(count ? count.textContent : ''))}${views}${body}</section>`;
  }
  function lolNoneText(d, lg, more) {
    const where = `${more ? 'No more' : 'No'} ${lg === 'all' ? 'LCK, LPL, LEC or LCS' : lg}`, n = d.next;
    return n && n.start ? `${where} matches scheduled. Next: ${n.name}, from ${shortDay(n.start)}.` : `${where} matches scheduled in the next week.`;
  }
  const lolOf = (x) => (x && x.n ? `${x.hit} of ${x.n} · shown ${x.stated}%` : 'none graded yet');
  function lolRecordHtml(d) {
    const r = d.record || {}, b = r.byBand || {};
    const lo = ['50-55', '55-65'].map((k) => b[k] || { n: 0, hit: 0 }), under = { n: lo[0].n + lo[1].n, hit: lo[0].hit + lo[1].hit };
    if (under.n) under.stated = Math.round((lo[0].n * (lo[0].stated || 0) + lo[1].n * (lo[1].stated || 0)) / under.n * 10) / 10;
    return '<div class="ufc-rec">'
      + `<span><b>★ 75%+, both teams 8+ maps</b> ${lolOf(r.picks)}</span>`
      + `<span><b>65–75%</b> ${lolOf(b['65-75'])}</span>`
      + `<span><b>Under 65%</b> ${lolOf(under)}</span>`
      + '<span class="ufc-rec-note">Each series’ favourite, at the chance on show when it started. In the replay of the 2026 season, 75%+ with both teams eight maps in won 131 of 160 (82%, about 83% shown); 65–75% was noisy. The ★ ones go on Picks and in its moneyline entry.</span>'
      + '</div>';
  }
  // Each team's last series (2026-12-10, the owner's "previous teams they've played against and with
  // the results", their pick "LoL teams"): from the series log (lolLastLoad in worker.js), newest
  // first, [day, the other team, 1 won, its maps, theirs, best of, league]; met: the two teams'
  // series in the last two years, [day, team1, team2, maps1, maps2, best of, league]. a, b:
  // { name, series }. short: the folded card's line a team, the results alone.
  function lolLastHtml(a, b, met, short) {
    if (!((a && a.series) || []).length && !((b && b.series) || []).length && !(met || []).length) return '';   // as ufcLastHtml
    const one = (t) => {
      const ss = (t && t.series) || [];
      const w = ss.filter((x) => x[2] === 1).length;
      const rec = ss.length ? `${w}-${ss.length - w} in its last ${ss.length} series` : 'no finished series in the log';
      const head = `<div class="ufl-h"><b>${esc(lolName(t.name))}</b><span class="ufl-rec">${esc(rec)}</span></div>`;
      if (short) return `<div class="ufl-f">${head}<span class="ufl-rs" aria-hidden="true">${ss.map((x) => `<i class="tf-r tf-${x[2] ? 'w' : 'l'}">${x[2] ? 'W' : 'L'}</i>`).join('')}</span></div>`;
      const rows = ss.map((x) => `<li><i class="tf-r tf-${x[2] ? 'w' : 'l'}">${x[2] ? 'W' : 'L'}</i>`
        + `<span class="ufl-how">${x[3] != null && x[4] != null ? esc(`${x[3]}-${x[4]}`) : ''}</span>`
        + `<span class="ufl-v">v ${esc(lolName(x[1]))}</span>`
        + `<span class="ufl-st">${esc([x[5] > 1 ? `Best of ${x[5]}` : 'One map', x[6], ufcDay(x[0])].filter(Boolean).join(' · '))}</span></li>`).join('');
      return `<div class="ufl-f">${head}${rows ? `<ol class="ufl-list">${rows}</ol>` : ''}</div>`;
    };
    const said = (met || []).slice(0, 6).map((x) => {
      const w = x[3] != null && x[4] != null ? (x[3] > x[4] ? 1 : 2) : null;
      const sc = w ? `${Math.max(x[3], x[4])}-${Math.min(x[3], x[4])}` : '';
      return `${ufcDay(x[0])}: ${w ? `${esc(lolName(w === 1 ? x[1] : x[2]))} won${sc ? ` ${esc(sc)}` : ''}` : 'played'}`;
    });
    const metLine = said.length && !short ? `<div class="ufl-met">Last ${said.length === 1 ? 'meeting' : `${said.length} meetings`}: ${said.join('; ')}.</div>` : '';
    return `<div class="ufl${short ? ' short' : ''}"><div class="ufl-t">Last series</div>${one(a)}${one(b)}${metLine}</div>`;
  }
  // A team's last five series under its name (2026-12-12, the owner: "show the moneyline and teams played
  // on the LoL tab too"): W or L a series, oldest to latest as the other tabs' rows, each over the team it
  // played, short (the log has no logos), the full name on hover. The full list stays in the fold.
  // The codes the teams go by on broadcasts, for the 2026 log's teams; any other falls back to its
  // initials (a one-word name to its first three letters), the full name on hover.
  const LOL_CODES = { "Anyone's Legend": 'AL', 'BNK FEARX': 'BFX', 'Bilibili Gaming': 'BLG', Cloud9: 'C9', Dignitas: 'DIG',
    Disguised: 'DSG', 'Dplus Kia': 'DK', 'EDward Gaming': 'EDG', FlyQuest: 'FLY', Fnatic: 'FNC', 'G2 Esports': 'G2', GIANTX: 'GX',
    'Gen.G': 'GEN', 'HANJIN BRION': 'BRO', 'Hanwha Life Esports': 'HLE', 'Invictus Gaming': 'IG', 'JD Gaming': 'JDG', 'KT Rolster': 'KT',
    'Karmine Corp': 'KC', 'Kiwoom DRX': 'DRX', 'LGD Gaming': 'LGD', 'LNG Esports': 'LNG', LYON: 'LYON', 'Movistar KOI': 'MKOI',
    'Natus Vincere': 'NAVI', 'Ninjas in Pyjamas.CN': 'NIP', 'Nongshim RedForce': 'NS', 'SK Gaming': 'SK', Sentinels: 'SEN',
    'Shopify Rebellion': 'SR', T1: 'T1', 'Team Heretics': 'TH', 'Team Liquid': 'TL', 'Team Vitality': 'VIT', 'Team WE': 'WE',
    'ThunderTalk Gaming': 'TT', 'Top Esports': 'TES', 'Weibo Gaming': 'WBG' };
  function lolShort(n) {
    const s = lolName(n).trim(), words = s.split(/\s+/);
    if (LOL_CODES[s]) return LOL_CODES[s];
    if (words.length === 1) return s.length <= 5 ? s : s.slice(0, 3).toUpperCase();
    return words.map((w) => (/^[A-Z0-9]/.test(w) ? w.replace(/[^A-Za-z0-9]/g, '')[0] || '' : '')).join('').toUpperCase().slice(0, 4) || s.slice(0, 3).toUpperCase();
  }
  function lolL5Html(ss) {
    if (!Array.isArray(ss) || !ss.length) return '';
    const xs = ss.slice(0, 5).reverse();
    const col = (x) => `<i class="lol-l5c" title="${esc(`${x[2] ? 'W' : 'L'}${x[3] != null && x[4] != null ? ` ${x[3]}-${x[4]}` : ''} v ${lolName(x[1])} · ${ufcDay(x[0])}`)}"><i class="tf-r tf-${x[2] ? 'w' : 'l'}">${x[2] ? 'W' : 'L'}</i><i class="lol-l5o">${esc(lolShort(x[1]))}</i></i>`;
    return `<i class="lol-l5" role="img" aria-label="${esc(`Last ${xs.length} series, oldest first: ${xs.map((x) => `${x[2] ? 'W' : 'L'} v ${lolName(x[1])}`).join(', ')}`)}">${xs.map(col).join('')}</i>`;
  }
  function lolMatchHtml(m, view = 'ml') {
    const t = m.teams || [], warmAt = (state.lol && state.lol.warmMaps) || 8;
    const when = m.state === 'post' ? 'Final' : m.state === 'void' ? 'Forfeit · not graded' : m.state === 'in' ? 'Under way' : kickWhole(m.start);
    const tags = [LOL_LEAGUE_WORDS[m.league] || m.league, m.bo > 1 ? `Best of ${m.bo}` : 'One map', when];
    // Each team's maps this season before the start: a series that started before it was ever
    // logged has none kept, so it shows none rather than "0 maps".
    const known = m.state === 'pre' || (t[0] && t[0].p != null);
    const row = (x, i) => {
      const fav = m.fav === i + 1;
      return `<div class="lol-t${fav ? ' is-fav' : ''}${x.won ? ' is-won' : ''}">`
        + `<span class="lol-tn"><b>${esc(lolName(x.name))}${x.won ? ' <span class="ufc-w">W</span>' : ''}</b>${known ? `<span class="lol-tm">${esc(String(x.maps))} map${x.maps === 1 ? '' : 's'}</span>` : ''}`
        + `${m.state === 'pre' && m.last && x.name ? lolL5Html(m.last[x.name]) : ''}</span>`
        + (m.score ? `<span class="lol-sc">${esc(String(m.score[i]))}</span>` : '')
        + `<span class="lol-p">${x.p != null ? `${fav && m.bar ? '<span class="ufc-star" title="On Picks: 75%+ with both teams eight maps in">★</span> ' : ''}${esc(String(x.p))}%` : '—'}</span>`
        + '</div>';
    };
    const split = t[0] && t[0].p != null ? `<div class="lol-split" aria-hidden="true"><span style="width:${Math.max(0, Math.min(100, t[0].p))}%"></span></div>` : '';
    const cold = t.filter((x) => x.maps < warmAt);
    const foot = (m.state !== 'pre' && m.state !== 'void' && t[0] && t[0].p == null) ? 'Started before it was logged: not graded.'
      : m.state === 'pre' && cold.length ? `${cold.map((x) => lolName(x.name)).join(' and ')} ${cold.length === 1 ? 'has' : 'have'} played fewer than ${warmAt} maps this season: an early number.`
        : '';
    const body = view !== 'ml' ? lolPropsHtml(m, view) : `${split}${foot ? `<p class="lol-foot">${esc(foot)}</p>` : ''}`;
    // Their last series (2026-12-10), folded, before the start, on the series view.
    const L = m.last, n0 = t[0] && t[0].name, n1 = t[1] && t[1].name;
    const lastIn = L && view === 'ml' && m.state === 'pre' && n0 && n1 ? lolLastHtml({ name: n0, series: L[n0] || [] }, { name: n1, series: L[n1] || [] }, L.met) : '';
    const lastFold = lastIn ? `<details class="ufl-fold"><summary>Last series${(L.met || []).length ? ' · they met before' : ''}</summary>${lastIn}</details>` : '';
    return `<article class="ufc-bout lol-m"><div class="ufc-tags">${tags.map((x) => `<span>${esc(x)}</span>`).join('')}</div>`
      + `<div class="lol-pair">${row(t[0] || {}, 0)}${row(t[1] || {}, 1)}</div>${body}${lastFold}</article>`;
  }

  // Each player's kills, assists and deaths (2026-11-28, the rest of step one), one stat at a time as
  // on the UFC card: the stand-in line at his own 50/50 point over the maps PrizePicks counts (his
  // last 20 maps this season), the Nov 27 replay's side, and PrizePicks' line typed in, saved by the
  // entries key and graded at that number. No chance is shown at a typed line: the replay tested
  // the side at the 50/50 line only, and his maps alone leave out the team's chance the side rests on.
  const LOL_VIEWS = { ml: 'Series', k: 'Kills', a: 'Assists', d: 'Deaths' };
  const LOL_STAT_WORDS = { k: 'kills', a: 'assists', d: 'deaths' };
  // What the side went in the replay outside the LPL, at the 50/50 line.
  const LOL_REPLAY = { k: 'kills 54.2%', a: 'assists 58.5% (1,028 of 1,756)', d: 'deaths 57.1%' };
  const lolView = () => (LOL_VIEWS[state.lolStat] ? state.lolStat : 'ml');
  const lolMatch = (id) => ((state.lol && state.lol.matches) || []).find((m) => m.id === id) || null;
  const lolPropKey = (m, p, stat) => `${m.id}|${p.name}|${stat}`;
  const lolPropPlayer = (k) => { const [mid, name, stat] = k.split('|'), m = lolMatch(mid);
    const p = m && m.props && m.props.players.find((x) => x.name === name);
    return p && p[stat] ? { m, p, stat } : null; };
  // The line on show: one being stepped, else the one saved, else the 50/50 line.
  const lolPropLineOf = (m, p, stat) => {
    const k = lolPropKey(m, p, stat), set = state.lolPl && state.lolPl[k], saved = state.lolPs && state.lolPs[k];
    return set != null ? set : saved != null ? saved : p[stat].line;
  };
  function lolPropsRecordHtml(d, stat) {
    const r = (d.propsRecord && d.propsRecord.byStat && d.propsRecord.byStat[stat]) || {};
    const of = (x) => (x && x.n ? `${x.hit} of ${x.n} (${Math.round(x.hit / x.n * 1000) / 10}%)` : 'none graded yet');
    const big = stat === 'd' ? 'More on a big underdog’s players (under 35% to win the series), Less on a big favourite’s (65%+)'
      : 'Less on a big underdog’s players (under 35% to win the series), More on a big favourite’s (65%+)';
    // How far this stat is from Picks' bar (step three, 2026-11-28): each stat on its own, at the
    // lines typed. Clearing it puts nothing on Picks by itself: that is the owner's call.
    const bar = d.propsBar || { pct: 55, n: 100 }, pp = r.atPp || {};
    const toBar = !pp.n ? `Picks needs ${bar.pct}%+ over ${bar.n}`
      : pp.n < bar.n ? `${bar.n - pp.n} more graded before Picks`
      : pp.hit / pp.n * 100 >= bar.pct ? `<b>clears Picks’ bar</b> (${bar.pct}%+ over ${bar.n}): your call`
      : `under Picks’ ${bar.pct}%`;
    return '<div class="ufc-rec">'
      + `<span><b>The side at the 50/50 line</b> ${of(r.atLine)}</span>`
      + `<span><b>At your PrizePicks lines</b> ${of(r.atPp)} · ${toBar}</span>`
      + `<span><b>More at the 50/50 line</b> ${of(r.over)}</span>`
      + `<span class="ufc-rec-note">Each player’s ${LOL_STAT_WORDS[stat]} over the maps PrizePicks counts (1–2 of a best of three, 1–3 of a best of five), from his last 20 maps this season: the 50/50 line is where they split even. The side: ${big}, both teams eight maps in, none in the LPL. In the replay of the 2026 season it went ${LOL_REPLAY[stat]} at this line outside the LPL. Type PrizePicks’ line to log it. Each stat stays off Picks until its legs at your lines land ${bar.pct}%+ over ${bar.n} or more; then putting it on is your call.</span>`
      + '</div>';
  }
  function lolPropsHtml(m, stat) {
    const pr = m.props, t = m.teams || [];
    if (m.bo === 1) return '<p class="lol-foot">One map: PrizePicks counts maps 1–2 of a best of three and 1–3 of a best of five, so no lines here.</p>';
    if (!pr || !pr.players.some((p) => p[stat])) {
      return `<p class="lol-foot">${m.state === 'pre' ? 'No lines yet: each team’s five come from its last map this season, those with ten maps in.' : 'Started before it was logged: no lines.'}</p>`;
    }
    const team = (i) => {
      const ps = pr.players.filter((p) => p.team === i + 1 && p[stat]);
      // Its series chance beside the name (2026-12-12): the moneyline the LoL board has (an Elo chance, no book).
      const p = (t[i] || {}).p;
      return ps.length ? `<div class="lol-pl"><h4 class="lol-pl-h">${esc(lolName((t[i] || {}).name))}${typeof p === 'number' && m.state === 'pre' ? ` <span class="lol-pl-ml">· ${esc(String(p))}% to win the series</span>` : ''}</h4>${ps.map((p) => lolPlayerHtml(m, p, stat)).join('')}</div>` : '';
    };
    const notes = [`${LOL_STAT_WORDS[stat][0].toUpperCase()}${LOL_STAT_WORDS[stat].slice(1)} over maps 1–${pr.maps}.`];
    if (m.league === 'LPL') notes.push('No side in the LPL: the rule didn’t hold there in the replay.');
    if (pr.players.length < 10) notes.push('A player with fewer than ten maps this season has no line.');
    return team(0) + team(1) + `<p class="lol-foot">${esc(notes.join(' '))}</p>`;
  }
  function lolPlayerHtml(m, p, stat) {
    const x = p[stat], side = x.side, k = lolPropKey(m, p, stat);
    const who = `<span class="ufc-k lol-pn"><b>${esc(lolName(p.name))}</b><span class="ufc-fr">${esc([p.role, `${p.n} maps`].filter(Boolean).join(' · '))}</span></span>`;
    const sideHtml = `<span class="lol-side${side ? ` is-${side}` : ''}">${side === 'over' ? 'More' : side === 'under' ? 'Less' : 'No side'}</span>`;
    // A row: who, the 50/50 line and side, then PrizePicks' line (or what he did) — on a phone the
    // first two share a line and the last goes under them.
    const fair = `<span class="lol-fair">50/50 <b>${esc(String(x.line))}</b>${sideHtml}</span>`;
    if (m.state !== 'pre') {
      const landed = side && (x.result === 'over' || x.result === 'under') ? (x.result === side ? ' <span class="lol-hit" title="The side landed">✓</span>' : ' <span class="lol-miss" title="The side missed">✗</span>') : '';
      const did = x.actual != null ? `did <b>${esc(String(x.actual))}</b>${landed}`
        : x.result === 'void' ? (m.state === 'void' ? 'void: a forfeit' : 'void: not on every map counted') : m.state === 'in' ? 'under way' : 'waiting for the maps';
      return `<div class="ufc-row lol-pr">${who}${fair}<span class="lol-did">${did}</span></div>`;
    }
    const line = lolPropLineOf(m, p, stat);
    return `<div class="ufc-row lol-pr">${who}${fair}<span class="sp-line"><span class="sp-lbl">PP</span>`
      + `<button type="button" class="sp-step" data-action="lol-pstep" data-key="${esc(k)}" data-d="-1" aria-label="Lower the line">−</button>`
      + `<input class="sp-in" type="number" inputmode="decimal" step="0.5" min="0.5" value="${esc(String(line))}" data-lolp="${esc(k)}" aria-label="PrizePicks line for ${esc(lolName(p.name))} ${esc(LOL_STAT_WORDS[stat])}">`
      + `<button type="button" class="sp-step" data-action="lol-pstep" data-key="${esc(k)}" data-d="1" aria-label="Raise the line">+</button>`
      + `${lolPropSaveHtml(k, line)}</span></div>`;
  }
  function lolPropSaveHtml(k, line) {
    if (state.lolPsaving && state.lolPsaving[k]) return '<span class="sp-lbl">Saving…</span>';
    if (state.lolPs && state.lolPs[k] === line) return '<span class="sp-lbl" title="Saved as PrizePicks\' line: graded at this number">PP line <span class="sp-ok">✓</span></span>';
    return `<button type="button" class="sp-save" data-action="lol-psave" data-key="${esc(k)}" aria-label="Save ${esc(String(line))} as PrizePicks' line">Save</button>`;
  }
  // A whole or half line, saved a moment after the last change, as on the UFC card.
  const lolPropTimers = {};
  function lolPropLineSet(k, v, wait = 1200) {
    if (!isFinite(v)) return;
    state.lolPl = { ...(state.lolPl || {}), [k]: Math.min(99.5, Math.max(0.5, Math.round(v * 2) / 2)) };
    clearTimeout(lolPropTimers[k]);
    if (wait != null) lolPropTimers[k] = setTimeout(() => lolPropSend(k), wait);
    renderLol();
  }
  async function lolPropSend(k) {
    const x = lolPropPlayer(k);
    if (!x) return;
    const line = lolPropLineOf(x.m, x.p, x.stat);
    state.lolPsaving = { ...(state.lolPsaving || {}), [k]: true };
    renderLol();
    try {
      const j = await entriesFetch('POST', { matchId: x.m.id, player: x.p.name, stat: x.stat, line }, '/api/lol-lines');
      state.lolPs = { ...(state.lolPs || {}), [k]: j.line };
    } catch (e) { toast(`Line not saved: ${e.message}`); }
    state.lolPsaving = { ...(state.lolPsaving || {}), [k]: false };
    renderLol();
  }
  // After a reload: the lines this key has saved on series not yet graded. Only a device that
  // already holds a key asks, as on the UFC card.
  async function lolSavedLoad() {
    let key = null;
    try { key = localStorage.getItem(ENTRY_KEY_STORE); } catch (e) { /* no storage, nothing saved here */ }
    if (!key) return;
    try {
      const j = await entriesFetch('GET', null, '/api/lol-lines');
      const saved = {};
      for (const x of (j.lines || [])) saved[`${x.match_id}|${x.player}|${x.stat}`] = x.pp_line;
      state.lolPs = { ...saved, ...(state.lolPs || {}) };
      if (state.sport === 'lol') renderLol();
    } catch (e) { /* the tab works without them; a save says what is wrong */ }
  }

  // -------------------------------------------------------------------------
  // Soccer — game lines, context only; the leagues come from the payload
  // -------------------------------------------------------------------------
  // Picks reads the props card without its expected rows, which it never shows. The
  // Soccer tab's stay on a match still waiting; a posted lineup replaces them.
  function socKeepExpected(next, prev) {
    const had = new Map(((prev && prev.matches) || []).filter((m) => m.lineup === 'expected').map((m) => [m.id, m]));
    if (!had.size) return next;
    return { ...next, matches: next.matches.map((m) => (m.lineup === 'waiting' && had.has(m.id) ? { ...m, lineup: 'expected', rows: had.get(m.id).rows, logs: had.get(m.id).logs } : m)) };
  }
  // Back on the tab after two minutes, the props alone: this is where a lineup that
  // has posted replaces the expected rows on a page left open.
  async function refreshSocProps() {
    const pp = await fetchJson('/api/soccer-props?expected=1').catch(() => null);
    if (!pp || !Array.isArray(pp.matches)) return;
    state.socProps = pp;
    state.socPropsAt = Date.now();
    if (state.sport === 'soccer') renderSoccer();
    renderSlip();
    socSavedLoad();
  }
  async function refreshSoccer() {
    if (!LIVE_MODE) return;
    boardReadStart('soccer');
    // A first visit says it is loading (2026-11-24, the owner's yes): the grid was drawn only once
    // all three reads were in, and cold the props' expected starters take some ten seconds, so the
    // tab sat blank under its title (the Nov 23 phone check). With no board yet it draws "Loading…".
    if (!state.soccer) renderSoccer();
    const [d, pp, hot] = await Promise.all([
      fetchJson('/api/soccer-board').catch(() => 'unreachable'),
      fetchJson('/api/soccer-props?expected=1').catch(() => null),
      fetchJson('/api/hot-players?sport=soccer').catch(() => null),
    ]);
    // The clubs' crests and codes on the board (2026-12-12): the team-form read, by name.
    teamFormFetch('soccer').then((n) => { if (n && state.soccer) renderSoccer(); });
    state.soccer = d === 'unreachable' ? { games: [], empty: true, error: 'unreachable' }
      : ((d && Array.isArray(d.games)) ? d : { games: [], empty: true });
    state.socProps = pp && Array.isArray(pp.matches) ? pp : null;
    state.socPropsAt = Date.now();
    state.hot = { ...state.hot, soccer: (hot && hot.hot) || null };
    renderSoccer();
    renderSlip();
    socSavedLoad();
  }

  // ---- Soccer player props (2026-10-10) --------------------------------------
  // PrizePicks' soccer board, which no feed carries: each starter's projection,
  // and the chance at a line the user sets to the app's. The server sends the
  // projection and the dispersion, so the chance follows any line typed here.
  const SOC_STAT = { shots: 'Shots', sot: 'Shots on target', passes: 'Passes', tackles: 'Tackles', clear: 'Clearances', fouls: 'Fouls', saves: 'Goalie saves',
    crosses: 'Crosses', shot_ast: 'Shots assisted', conceded: 'Goals allowed', fouls_drawn: 'Fouls drawn', goal_ast: 'Goal + assist' };
  // Negative binomial P(X <= k) at a mean and variance-to-mean ratio, the
  // worker's negBinomCdf.
  function nbCdf(k, mean, phi) {
    if (!(mean > 0)) return 1;
    if (k < 0) return 0;
    if (!(phi > 1)) { let t = Math.exp(-mean), s = t; for (let i = 1; i <= k; i++) { t *= mean / i; s += t; } return Math.min(1, s); }
    const r = mean / (phi - 1), q = mean / (r + mean);
    let t = Math.pow(r / (r + mean), r), s = t;
    for (let i = 1; i <= k; i++) { t *= (r + i - 1) / i * q; s += t; }
    return Math.min(1, s);
  }
  const socChanceAt = (line, mean, phi) => ({ under: nbCdf(Math.ceil(line) - 1, mean, phi) * 100, over: (1 - nbCdf(Math.floor(line), mean, phi)) * 100 });
  const socKey = (m, r) => `${m.id}:${r.id}:${r.stat}`;
  // The line a row shows: one the user set, else the one its starred leg was
  // taken at (so a reload does not show a starred leg at another number), else
  // the half point above the projection.
  const socLineOf = (m, r) => {
    const v = state.socLines && state.socLines[socKey(m, r)];
    if (typeof v === 'number' && isFinite(v)) return v;
    const leg = state.slip && state.slip[`socp:${socKey(m, r)}`];
    const sl = leg && leg.spec && leg.spec.pp && leg.spec.pp.line;
    return typeof sl === 'number' && isFinite(sl) ? sl : r.line;
  };
  // A line set here is PrizePicks' number, and no feed carries it: each one is
  // saved to the worker (private by the entries key, as the log is) a moment
  // after the last tap, and graded there at that number. That record, not the
  // default line's, decides whether soccer props join Picks of the day. A line
  // that already matches is saved with a tap, or by starring it.
  const socSaveTimers = {};
  function socLineSave(key, line, wait = 1200) {
    if (typeof line !== 'number' || !isFinite(line)) return;
    state.socLines = { ...(state.socLines || {}), [key]: line };
    state.socSaving = { ...(state.socSaving || {}), [key]: true };
    clearTimeout(socSaveTimers[key]);
    socSaveTimers[key] = setTimeout(() => socLineSend(key), wait);
  }
  async function socLineSend(key) {
    const line = state.socLines && state.socLines[key];
    const [mid, pid, stat] = key.split(':');
    const m = ((state.socProps && state.socProps.matches) || []).find((x) => x.id === mid);
    const r = m && (m.rows || []).find((x) => x.id === pid && x.stat === stat);
    try {
      if (!r || typeof line !== 'number') throw new Error('That row has left the card.');
      const j = await entriesFetch('POST', { gameId: mid, playerId: pid, stat, line, proj: r.proj }, '/api/soc-lines');
      // A later tap while this was out wins: only the line it saved is marked.
      state.socSaved = { ...(state.socSaved || {}), [key]: j.line };
    } catch (e) { toast(`Line not saved: ${e.message}`); }
    state.socSaving = { ...(state.socSaving || {}), [key]: false };
    socSaveMark(key);
  }
  // The stepper's label is its save state: a Save button until the worker
  // holds this line, then "PP line ✓". Drawn in place too, so a save landing
  // mid-search keeps focus. (A phone row has room for one of them, not both.)
  function socSaveHtml(key, line) {
    if (state.socSaving && state.socSaving[key]) return `<span class="sp-lbl" data-socs="${esc(key)}">Saving…</span>`;
    if (state.socSaved && state.socSaved[key] === line) return `<span class="sp-lbl" data-socs="${esc(key)}" title="Saved as PrizePicks' line: graded at this number">PP line <span class="sp-ok">✓</span></span>`;
    return `<button type="button" class="sp-save" data-socs="${esc(key)}" data-action="socp-save" data-key="${esc(key)}" data-line="${esc(String(line))}" aria-label="Save ${esc(String(line))} as PrizePicks' line">Save line</button>`;
  }
  function socSaveMark(key) {
    const n = el.soccerGrid && el.soccerGrid.querySelector(`[data-socs="${CSS.escape(key)}"]`);
    const inp = el.soccerGrid && el.soccerGrid.querySelector(`input[data-socp="${CSS.escape(key)}"]`);
    if (n && inp) n.outerHTML = socSaveHtml(key, Number(inp.value));
  }
  // After a reload: the lines this key has saved for matches not yet graded.
  // Only a device that already holds a key asks (no key is made just to look);
  // a line set on this page since keeps its own number.
  async function socSavedLoad() {
    let k = null;
    try { k = localStorage.getItem(ENTRY_KEY_STORE); } catch (e) { /* no storage, nothing saved here */ }
    if (!k) return;
    try {
      const j = await entriesFetch('GET', null, '/api/soc-lines');
      const saved = {};
      for (const x of (j.lines || [])) saved[`${x.game_id}:${x.player_id}:${x.market}`] = x.line;
      state.socSaved = { ...saved, ...(state.socSaved || {}) };
      state.socLines = { ...saved, ...(state.socLines || {}) };
      renderSoccer();
    } catch (e) { /* the card works without them; a save says what is wrong */ }
  }
  function socpLeg(m, r, line, side, under) {
    return { id: `socp:${socKey(m, r)}`, board: 'PrizePicks',
      title: `${r.player} ${side === 'Under' ? 'U' : 'O'} ${line} ${SOC_STAT[r.stat] || r.stat}`, sub: `${m.away} @ ${m.home}`,
      odds: null, tier: null, edge: null,
      // gamePk and playerId are ESPN's: the box scores the leg grades from use them.
      spec: { sport: 'soccer', date: ptDayOf(Date.parse(m.commence)), gamePk: m.id, playerId: Number(r.id), player: r.player, team: r.team || null,
        market: r.stat, side, book: { line: null, price: null, under: null }, pp: { line, under: pct1(under) } } };
  }
  // A row's lean at a line: the side its chance favours there, and that chance.
  function socLean(r, line) {
    const ch = socChanceAt(line, r.proj, r.phi);
    const side = ch.under >= ch.over ? 'Under' : 'Over';
    return { line, ch, side, p: side === 'Under' ? ch.under : ch.over };
  }
  // A soccer leg starred before its lineup posted, and the lineup is up without him.
  function socLegOut(leg) {
    if (!leg || !/^socp:/.test(leg.id) || !leg.spec) return false;
    const m = ((state.socProps && state.socProps.matches) || []).find((x) => String(x.id) === String(leg.spec.gamePk));
    return !!(m && m.lineup === 'posted' && Array.isArray(m.starterIds) && !m.starterIds.includes(String(leg.spec.playerId)));
  }
  // The stat inside a sentence: "Under 2.5 tackles".
  const socStatWords = (stat) => String(SOC_STAT[stat] || stat).toLowerCase();
  // Positions in words (2026-10-21): ESPN's codes ("CD-L", "AM-R") were noise
  // on a phone. The side is dropped: a left centre back is a centre back.
  const SOC_POS = { G: 'goalkeeper', CD: 'centre back', CB: 'centre back', SW: 'sweeper', LB: 'left back', RB: 'right back',
    LWB: 'left wing-back', RWB: 'right wing-back', D: 'defender', DM: 'defensive mid', CM: 'centre mid', AM: 'attacking mid',
    LM: 'left mid', RM: 'right mid', M: 'midfielder', LW: 'left winger', RW: 'right winger', F: 'forward', CF: 'forward', SS: 'forward' };
  const socPosWords = (pos) => SOC_POS[String(pos || '').replace(/-[LRC]$/, '')] || '';
  // One stat of one player (2026-10-21): the lean in words and its chance,
  // teal at 60% or more. A tap opens the line setter, where the line is set to
  // PrizePicks' number and the chance follows; the star takes the side the
  // chance favours at the line shown.
  // A soccer player's last starts in one stat as the props cards' bars take them (2026-12-10, the
  // owner's "Soccer players"): from the match's logs (socLogsOf in worker.js), oldest first, each
  // with the other club's code and ESPN id, and tonight's club at the end. Null without a log.
  function socTrendOf(m, id, stat, line, side, opp) {
    const d = state.socProps, cols = (d && d.logCols) || [];
    const at = cols.indexOf(stat), log = m && m.logs && m.logs[id];
    if (at < 0 || !Array.isArray(log) || typeof line !== 'number') return null;
    const gs = log.filter((e) => Array.isArray(e) && typeof e[3 + at] === 'number');
    if (!gs.length) return null;
    const vals = gs.map((e) => e[3 + at]), under = String(side || '').toLowerCase() !== 'over';
    const ocid = opp && opp === m.home ? m.homeId : opp && opp === m.away ? m.awayId : null;
    return { vals, vo: gs.map((e) => e[1]), vd: gs.map((e) => e[0]), vc: gs.map((e) => e[2]), ocid: ocid ? String(ocid) : null,
      line, side: under ? 'under' : 'over', hit: vals.filter((v) => (under ? v < line : v > line)).length };
  }
  // A soccer prop on Picks: its match's logs, at the leg's line.
  function socLegTrend(x) {
    if (!x || x.kind !== 'soccer_pp' || !x.spec || !state.socProps) return null;
    const s = x.spec, m = (state.socProps.matches || []).find((y) => String(y.id) === String(s.gamePk));
    return m ? socTrendOf(m, String(s.playerId), s.market, s.pp && s.pp.line, s.side, s.opp) : null;
  }
  function socPropRow(m, r) {
    const key = socKey(m, r);
    const l = socLean(r, socLineOf(m, r));
    const st = socTrendOf(m, String(r.id), r.stat, l.line, l.side, r.opp);
    const trend = st ? trendHtml(st, { stat: SOC_STAT[r.stat] || r.stat, opp: r.opp || null, sport: 'soccer',
      lineWord: state.socSaved && state.socSaved[key] === l.line ? 'Your line' : 'Line' }) : '';
    const leg = socpLeg(m, r, l.line, l.side, l.ch.under);
    const on = !!state.slip[offerLeg(leg)];
    const open = !!(state.socOpen && state.socOpen[key]);
    const tags = [];
    if (r.expected) tags.push(`<span class="tc-wait" title="Not confirmed: the lineups post about an hour before kickoff">expected: started ${esc(String(r.expected))} of 5</span>`);
    if (r.ctx != null && r.ctx < 0.9) tags.push(`<span class="tc-gap" title="This opponent allows ${Math.round((1 - r.ctx) * 100)}% less of it than the league">tight opponent</span>`);
    if (r.ctx != null && r.ctx > 1.1) tags.push(`<span class="tc-wait" title="This opponent allows ${Math.round((r.ctx - 1) * 100)}% more of it than the league">open opponent</span>`);
    if (r.early != null && r.early >= 25) tags.push(`<span class="tc-wait" title="Off before 70' in ${r.early}% of starts">off early ${r.early}%</span>`);
    const pos = socPosWords(r.pos);
    const step = r.stat === 'passes' ? 1 : 0.5;
    return `<li class="sp-row${open ? ' open' : ''}" data-sprow="${esc(key)}">`
      + `<button type="button" class="tc-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(leg.title)} ${on ? 'from' : 'to'} your slip">${on ? '★' : '☆'}</button>`
      + `<div class="tc-leg">`
      + `<button type="button" class="sp-tap sp-hs" data-action="socp-row" data-key="${esc(key)}" aria-expanded="${open}">${propFace('soccer', { id: r.id, team: r.team, name: r.player })}`
      + `<span class="tc-l1"><b>${esc(r.player)}</b><span class="pk-sport">${esc(r.team || '')}</span><span class="tc-p${l.p >= 60 ? ' sp-strong' : ''}">${pct0(l.p)}</span></span>`
      + `<span class="tc-l2"><span>${l.side} ${esc(String(l.line))} ${esc(socStatWords(r.stat))}${pos ? ' · ' + esc(pos) : ''}${tags.length ? ' ' + tags.join(' ') : ''}</span>`
      // His projection against the line, as the MLB board draws it (2026-10-28).
      + `${projLineHtml(r.proj, l.line, l.side)}</span>`
      + `</button>`
      // His last starts, as the other sports' props rows show them: under a closed row on a wide
      // screen, in the open row on any.
      + (!open && trend ? `<div class="sp-trend-d">${trend}</div>` : '')
      // Both sides at the line (a whole-number line also pushes), then the
      // stepper on a row of its own: with its label it ran 17px past a 375px
      // phone's row.
      + (open ? `<div class="sp-set"><span class="sp-sh"><span class="sp-lbl">PrizePicks line</span><span class="sp-both">Under ${pct0(l.ch.under)} · Over ${pct0(l.ch.over)}</span></span>`
        + `<span class="sp-line">`
        + `<button type="button" class="sp-step" data-action="socp-line" data-key="${esc(key)}" data-d="${-step}" aria-label="Lower the line">−</button>`
        + `<input class="sp-in" type="number" inputmode="decimal" step="0.5" min="0" value="${esc(String(l.line))}" data-socp="${esc(key)}" aria-label="PrizePicks line for ${esc(r.player)} ${esc(SOC_STAT[r.stat] || r.stat)}">`
        + `<button type="button" class="sp-step" data-action="socp-line" data-key="${esc(key)}" data-d="${step}" aria-label="Raise the line">+</button>`
        + `${socSaveHtml(key, l.line)}</span>${trend}</div>` : '')
      + `</div></li>`;
  }
  // ---- The props cards (2026-11-05) -----------------------------------------
  // Soccer's card for the NBA, NHL and NFL, the owner's call: PrizePicks' number on each row, one
  // stat at a time. The big figure is the sharp books' chance at that exact number, and a row with
  // no sharp book there shows none. Most read 50-53, as they should: PrizePicks' number is a good
  // one. Teal from the 5- and 6-flex break-even up, where last season's legs landed above it. The
  // projection and how often he cleared the line are there to read, with no percentage of their
  // own: rated 70%+ at PrizePicks' real numbers, that formula landed 51% on points.
  const PROP_STATS = {
    nba: { pts: ['Points', 'points'], reb: ['Rebounds', 'rebounds'], ast: ['Assists', 'assists'], pra: ['PRA', 'PRA'], pts_reb: ['Pts + Reb', 'pts + reb'],
      pts_ast: ['Pts + Ast', 'pts + ast'], reb_ast: ['Reb + Ast', 'reb + ast'], threes: ['Threes', 'threes'], blk: ['Blocks', 'blocks'], stl: ['Steals', 'steals'],
      blk_stl: ['Blk + Stl', 'blocks + steals'], tov: ['Turnovers', 'turnovers'] },
    nhl: { pts: ['Points', 'points'], ast: ['Assists', 'assists'], sog: ['Shots on goal', 'shots on goal'], goals: ['Goals', 'goals'], blocks: ['Blocked shots', 'blocked shots'],
      hits: ['Hits', 'hits'], saves: ['Goalie saves', 'saves'] },
    nfl: { pass_yds: ['Passing yards', 'passing yards'], rec_yds: ['Receiving yards', 'receiving yards'], rush_yds: ['Rush yards', 'rushing yards'], rec: ['Catches', 'catches'],
      rush_rec: ['Rush + Rec yards', 'rush + rec yards'], pass_td: ['Passing TDs', 'passing TDs'] },
  };
  // What last season's replay at PrizePicks' numbers said, for each card's head.
  const PROP_NOTE = {
    nba: 'Last season 54%+ on points landed 57%, but 58% and up landed 48% (93 legs): a number that high is more often a stray price than a stronger pick. The projection is his rate a minute times his minutes over his last five games; “playing more” or “playing less” means those minutes are 4 or more off his usual. “Projection disagrees”: his projection is 15% or more the other way. Last season those landed 52% (119 of 229), below what an entry needs. “Read before … ruled out”: a teammate was ruled out after this price was read, so the books have likely moved. Check the line before you use it.',
    nhl: 'Last season 54%+ on points landed 54%, on few games. PrizePicks’ number comes through on points and assists, and sometimes saves: set it by hand on the rest.',
    nfl: 'Last season 54%+ landed 56% on receiving and rushing yards, 49% on catches. Passing yards and catches come in within 20 hours of kickoff; Rush + Rec is set by hand.',
  };
  const propNick = (sport, n) => (sport === 'nhl' ? nhlNick(n) : nbaNick(n));
  const propCodes = (sport) => (sport === 'nhl' ? NHL_CODE_NICK : sport === 'nfl' ? NFL_CODE_NICK : NBA_CODE_NICK);
  const PROP_STRONG = 54;
  // The strongest list above the games shows this many until asked for the rest.
  const PROP_TOP_N = 8;
  const propKey = (sport, g, p, s) => `${sport}:${g.date}:${p.k}:${s}`;
  const propData = (sport) => (state.props && state.props[sport]) || null;
  // His games in one stat, oldest first: { v, o, d }, with the club he played and the day where
  // the worker sent them (p.og, game for game beside p.log). A game with no number in it is left out.
  function propGames(d, p, s) {
    const at = (k) => d.cols.indexOf(k);
    const parts = d.sums && d.sums[s] ? d.sums[s] : [s];
    if (parts.some((k) => at(k) < 0)) return [];
    const og = Array.isArray(p.og) ? p.og : [];
    return (p.log || []).map((r, i) => ({ v: parts.reduce((sum, k) => (sum == null || r[at(k)] == null ? null : sum + r[at(k)]), 0),
      o: (og[i] && og[i][0]) || null, d: (og[i] && og[i][1]) || null })).filter((e) => e.v != null);
  }
  const propVals = (d, p, s) => propGames(d, p, s).map((e) => e.v);
  // A row as it reads now. Its line is one set here, else the one its starred leg was taken at
  // (so a reload doesn't show a starred leg at another number), else PrizePicks' as read. Before
  // that's up (2026-11-05, the owner's call): the sharp books' main line, else PrizePicks' last
  // number for him, the side the projection's against it and no percentage; with neither, the half
  // point above the projection and no side. None of those is taken for PrizePicks'.
  function propView(sport, d, g, p, s) {
    const key = propKey(sport, g, p, s), ln = (p.lines && p.lines[s]) || null;
    const leg = state.slip && state.slip[`prp:${key}`];
    const set = state.prLines && state.prLines[key];
    const taken = leg && leg.spec && leg.spec.pp ? leg.spec.pp.line : null;
    const proj = p.proj && typeof p.proj[s] === 'number' ? p.proj[s] : null;
    const real = typeof set === 'number' || typeof taken === 'number' || !!(ln && ln.l != null);
    // No PrizePicks number but sharp ones: the setter starts at their main line.
    const sharpMain = ((ln && ln.fairs) || []).reduce((a, f) => (a == null || Math.abs(f[1] - 50) < Math.abs(a[1] - 50) ? f : a), null);
    const last = p.last && p.last[s] ? p.last[s] : null;
    const src = typeof set === 'number' ? 'set' : typeof taken === 'number' ? 'taken' : ln && ln.l != null ? 'pp' : sharpMain ? 'sharp' : last ? 'last' : 'none';
    const line = src === 'set' ? set : src === 'taken' ? taken : src === 'pp' ? ln.l : src === 'sharp' ? sharpMain[0] : src === 'last' ? last[0] : proj != null ? Math.floor(proj) + 0.5 : 0.5;
    const fair = ln && line === ln.l && ln.u != null ? ln.u : ((ln && ln.fairs) || []).reduce((a, f) => (f[0] === line ? f[1] : a), null);
    const side = (state.prSide && state.prSide[key]) || (leg && leg.spec && leg.spec.side)
      || (real && fair != null ? (fair >= 50 ? 'Under' : 'Over') : proj != null && proj > line ? 'Over' : 'Under');
    const games = propGames(d, p, s), vals = games.map((e) => e.v);
    return { key, ln, line, src, last, real, proj, fair, side, vals, games, over: vals.filter((v) => v > line).length,
      // The big figure is the chance at PrizePicks' number, never at a number of the app's.
      p: fair == null || !real ? null : side === 'Under' ? fair : Math.round((100 - fair) * 10) / 10 };
  }
  function propLeg(sport, g, p, s, v) {
    return { id: `prp:${v.key}`, board: 'PrizePicks', title: `${p.name} ${v.side} ${v.line} ${PROP_STATS[sport][s][1]}`, sub: `${g.away} @ ${g.home}`,
      odds: null, tier: null, edge: null,
      spec: { sport, date: g.date, gamePk: g.id, playerId: p.id || null, player: p.name, team: p.team || null, market: s, side: v.side,
        book: { line: null, price: null, under: null }, pp: { line: v.line, under: v.fair } } };
  }
  function propFind(key) {
    const [sport, date, k, s] = key.split(':');
    const d = propData(sport);
    const p = d && (d.players || []).find((x) => x.k === k && d.games[x.g] && d.games[x.g].date === date);
    return p ? { sport, d, g: d.games[p.g], p, s } : null;
  }
  // A starred leg follows its row: the slip holds what the row shows.
  function propSlipSync(key) {
    const f = propFind(key);
    if (!f || !state.slip[`prp:${key}`]) return;
    const had = state.slip[`prp:${key}`];
    const line = state.prLines && state.prLines[key];
    const legNow = { ...had, spec: { ...had.spec, ...(state.prSide && state.prSide[key] ? { side: state.prSide[key] } : {}), pp: { ...had.spec.pp, ...(typeof line === 'number' ? { line } : {}) } } };
    state.slip = { ...state.slip, [`prp:${key}`]: legNow };
    const v = propView(f.sport, f.d, f.g, f.p, f.s);
    state.slip = { ...state.slip, [`prp:${key}`]: propLeg(f.sport, f.g, f.p, f.s, v) };
    persistSlip();
    renderSlip();
  }
  function propRedraw(sport) {
    if (sport === 'nba') renderNba();
    if (sport === 'nhl') renderNhl();
    if (sport === 'nfl') renderNfl();
    if (sport === 'soccer') renderSoccer();
  }
  // A line set here is PrizePicks' number: saved a moment after the last tap, as soccer's are,
  // and graded at that number.
  const propSaveTimers = {};
  function propLineSave(key, line, wait = 1200) {
    if (typeof line !== 'number' || !isFinite(line)) return;
    state.prLines = { ...(state.prLines || {}), [key]: line };
    state.prSaving = { ...(state.prSaving || {}), [key]: true };
    propSlipSync(key);
    clearTimeout(propSaveTimers[key]);
    propSaveTimers[key] = setTimeout(() => propLineSend(key), wait);
  }
  async function propLineSend(key) {
    const line = state.prLines && state.prLines[key];
    const f = propFind(key);
    try {
      if (!f || typeof line !== 'number') throw new Error('That row has left the card.');
      const j = await entriesFetch('POST', { sport: f.sport, gameId: f.g.id, player: f.p.name, playerId: f.p.id, team: f.p.team, stat: f.s, line }, '/api/prop-lines');
      state.prSaved = { ...(state.prSaved || {}), [key]: j.line };
    } catch (e) { toast(`Line not saved: ${e.message}`); }
    state.prSaving = { ...(state.prSaving || {}), [key]: false };
    propSaveMark(key);
  }
  function propSaveHtml(key, line) {
    if (state.prSaving && state.prSaving[key]) return `<span class="sp-lbl" data-prs="${esc(key)}">Saving…</span>`;
    if (state.prSaved && state.prSaved[key] === line) return `<span class="sp-lbl" data-prs="${esc(key)}" title="Saved as PrizePicks' line: graded at this number">PP line <span class="sp-ok">✓</span></span>`;
    return `<button type="button" class="sp-save" data-prs="${esc(key)}" data-action="pr-save" data-key="${esc(key)}" data-line="${esc(String(line))}" aria-label="Save ${esc(String(line))} as PrizePicks' line">Save</button>`;
  }
  function propSaveMark(key) {
    const n = document.querySelector(`[data-prs="${CSS.escape(key)}"]`);
    const inp = document.querySelector(`input[data-prl="${CSS.escape(key)}"]`);
    if (n && inp) n.outerHTML = propSaveHtml(key, Number(inp.value));
  }
  // After a reload: the lines this key has saved. Only a device that already holds a key asks.
  async function propSavedLoad(sport) {
    let k = null;
    try { k = localStorage.getItem(ENTRY_KEY_STORE); } catch (e) { /* no storage, nothing saved here */ }
    if (!k) return;
    try {
      const j = await entriesFetch('GET', null, '/api/prop-lines');
      const saved = {};
      for (const x of (j.lines || [])) saved[`${x.sport}:${x.date}:${x.pkey}:${x.market}`] = x.typed_line;
      state.prSaved = { ...saved, ...(state.prSaved || {}) };
      state.prLines = { ...saved, ...(state.prLines || {}) };
      propRedraw(sport);
    } catch (e) { /* the card works without them; a save says what is wrong */ }
  }
  // Who to expect, as the soccer card's regulars (2026-11-05): of his team's last five games, how
  // many he started (NBA), played (NHL, NFL) or started in goal, and ESPN's name for an NHL net.
  // The NBA marks its starters; the others say only when he's been missing.
  function propStartTag(sport, p) {
    // ESPN lists him out (2026-11-13, the owner's "do both fixes"): Klay Thompson, out with ankle
    // soreness, read "expected starter" from his last five starts. The injury tag says it instead.
    if (p.inj && p.inj.out) return '';
    if (p.gl) return ` <span class="${p.gl === 'Confirmed' ? 'pr-start' : 'tc-wait'}" title="ESPN’s ${p.gl === 'Confirmed' ? 'confirmed' : 'expected'} starter in goal">${p.gl === 'Confirmed' ? 'confirmed' : 'expected'} starter</span>`;
    const [n, of] = p.st || [0, 0];
    if (sport === 'nfl' && p.qb1) return ' <span class="pr-start" title="Threw the most for his team last game">expected starter</span>';
    if (of < 3) return '';
    if (sport === 'nba') {
      if (n >= of - 1) return ` <span class="pr-start" title="Started ${n} of his team’s last ${of}">expected starter</span>`;
      // In and out of the lineup says so, as NHL's and NFL's missed games do (2026-11-05); off the bench, no tag.
      return n ? ` <span class="tc-wait" title="Started ${n} of his team’s last ${of}">started ${n} of last ${of}</span>` : '';
    }
    return n <= of - 2 ? ` <span class="tc-wait" title="In ${n} of his team’s last ${of} games">${sport === 'nhl' && p.goalie ? 'started' : 'played'} ${n} of last ${of}</span>` : '';
  }
  // The sharp side with his projection 15% or more the other way (2026-11-06, the owner's ask). Last
  // season's NBA replay at 54%+: those landed 50 of 100 on points and 54% on the other stats, where
  // a smaller gap the other way landed 57%. NFL's held up (35 of 63) and the NHL had too few, so only
  // the NBA says so. The side and the chance stay the sharp books'.
  // Replayed again on the minutes projection (2026-11-07): 15%+ the other way landed 52% (119 of
  // 229), a smaller gap 57% (415 of 727), agreeing 54% (599 of 1,112). The tag stands.
  const PROP_AGAINST = 0.15;
  function propAgainstTag(sport, v) {
    if (sport !== 'nba' || v.p == null || v.p < PROP_STRONG || v.proj == null || v.line == null) return '';
    const projSide = v.proj > v.line ? 'Over' : v.proj < v.line ? 'Under' : null;
    if (!projSide || projSide === v.side || Math.abs(v.proj - v.line) / Math.max(v.line, 0.5) < PROP_AGAINST) return '';
    return ` <span class="tc-wait" title="His projection says ${projSide}, 15% or more from the line">projection disagrees</span>`;
  }
  // Minutes moving (2026-11-07, the owner's ask): his minutes over the last five against his usual
  // (his last ten and last season's, as the worker blends them), 4 or more apart. The projection
  // already uses the last five's minutes; this says why it moved.
  // On every row since 2026-11-17 (the owner's yes), with an NHL skater's time on ice: minutesTagHtml.
  // A goalie's time on ice is the whole game: the card's rows don't flag him, his saves do.
  const PROP_MIN_MOVE = 4;
  function propMinTag(sport, p) {
    const t = p.goalie || (p.proj && p.proj.saves != null) ? '' : minutesTagHtml(sport, p.min, p.mw);
    return t ? ` ${t}` : '';
  }
  // Read before a teammate was ruled out (2026-11-06, the owner's yes): the worker names the rotation
  // players ESPN first listed out after this row's sharp price was read (ppPropMarkLate). Their
  // minutes go somewhere and the books have most likely moved; the number stays as it was read.
  function propLateTag(v) {
    const late = v.p != null && v.ln && v.ln.late;
    if (!late || !late.length) return '';
    const who = late.length > 2 ? `${late.slice(0, 2).join(', ')} +${late.length - 2}` : late.join(' and ');
    return ` <span class="tc-wait" title="This price was read ${esc(soccerKick(v.ln.at))}, before ESPN listed ${esc(late.join(', '))} out. The books have most likely moved since: check the line before you use this number.">read before ${esc(who)} ${late.length > 1 ? 'were' : 'was'} ruled out</span>`;
  }
  // Books that disagree with themselves (2026-11-17, the owner's call): every NHL assist and goal is
  // a point too, so a points Under can't land more often than his assists or goals Under at the same
  // number. On Nov 17 Jackson LaCombe's points Under 0.5 read 71% against his assists Under 0.5 at 56%:
  // one quote was off, and it can't be told which book's. The points row says so and keeps its
  // number. A point of slack, for the de-vigging's rounding.
  const PROP_PARTS = { nhl: { pts: ['ast', 'goals'] } };
  const propFairAt = (ln, line) => (!ln ? null : ln.l === line && ln.u != null ? ln.u : ((ln.fairs || []).find((f) => f[0] === line) || [])[1] ?? null);
  function propDisagreeTag(sport, p, s, v) {
    if (v.fair == null) return '';
    for (const part of (PROP_PARTS[sport] || {})[s] || []) {
      const u = propFairAt(p.lines && p.lines[part], v.line);
      if (u != null && v.fair > u + 1) {
        const name = PROP_STATS[sport][part][1];
        return ` <span class="tc-wait" title="The sharp books put his points Under ${esc(String(v.line))} at ${esc(pct0(v.fair))} and his ${esc(name)} Under ${esc(String(v.line))} at ${esc(pct0(u))}. Every ${name === 'goals' ? 'goal' : 'assist'} is a point too, so the points Under can't be the likelier one: one of the two prices is off.">books disagree</span>`;
      }
    }
    return '';
  }
  // A props card's player, his photo (2026-12-07, the owner's "for players lets show their images"):
  // the card's ids are ESPN's for the NBA, NFL and soccer, the NHL's own for the NHL (by his club);
  // no photo, his initials.
  const propFace = (sport, p) => avatarHtml({ sport: sport === 'nfl' ? 'nfl-espn' : sport, playerId: p.id, team: p.team, name: p.name });
  function propRow(sport, d, g, p, s) {
    const v = propView(sport, d, g, p, s), key = v.key, label = PROP_STATS[sport][s];
    const leg = propLeg(sport, g, p, s, v);
    const on = !!state.slip[offerLeg(leg)];
    const open = !!(state.prOpen && state.prOpen[key]);
    const opp = legOppText({ team: p.team, game: `${g.away} @ ${g.home}` }, propCodes(sport));
    // ESPN lists him out (2026-11-21, the owner's "blank his numbers"): the row keeps his name, the
    // game, the stat and the injury tag, with no chance, side, projection or star, and doesn't open.
    // A leg already on the slip keeps its star, so it can be taken off.
    if (p.inj && p.inj.out) {
      const offStar = on ? `<button type="button" class="tc-add on" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="true" aria-label="Remove ${esc(leg.title)} from your slip">★</button>` : '';
      return `<li class="sp-row sp-out">${offStar}<div class="tc-leg"><div class="sp-tap sp-still sp-hs">${propFace(sport, p)}`
        + `<span class="tc-l1"><b>${esc(p.name)}</b><span class="pk-sport">${esc(p.team || '')}</span></span>`
        + `<span class="tc-l2 pr-l2"><span>${opp ? `${esc(opp)} · ` : ''}${esc(label[1])}${nbaCardInjTag(p, sport)}</span></span>`
        + `</div></div></li>`;
    }
    // A row with no number yet opens its setter: a star there would be the app's guess at PrizePicks' line.
    const star = v.real
      ? `<button type="button" class="tc-add${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(leg.title)} ${on ? 'from' : 'to'} your slip">${on ? '★' : '☆'}</button>`
      : `<button type="button" class="tc-add" data-action="pr-row" data-key="${esc(key)}" aria-label="Set PrizePicks' line for ${esc(p.name)} first">☆</button>`;
    const noPct = v.real ? '' : v.src === 'sharp'
      ? ' <span class="tc-wait" title="No PrizePicks number for this game yet: the side is the projection against the sharp books’ main line">books’ line · no PrizePicks number yet</span>'
      : v.src === 'last' ? ` <span class="tc-wait" title="No PrizePicks number for this game yet: the side is the projection against PrizePicks’ number for him on ${esc(shortDay(v.last[1]))}">PrizePicks’ last, ${esc(shortDay(v.last[1]))}</span>`
        : ' <span class="tc-wait">no PrizePicks number yet</span>';
    const sharpAt = v.ln && v.ln.gap != null && v.ln.l != null ? Math.round((v.ln.l - v.ln.gap) * 2) / 2 : null;
    const both = v.fair != null ? `Sharp: Under ${r1(v.fair)}% · Over ${r1(100 - v.fair)}%`
      : sharpAt != null && sharpAt !== v.line ? `No sharp price at ${esc(String(v.line))}: theirs is ${esc(String(sharpAt))}`
        : 'No sharp price here';
    const side = (x) => `<button type="button" class="sp-save pr-side${v.side === x ? ' on' : ''}" data-action="pr-side" data-key="${esc(key)}" data-side="${x}" aria-pressed="${v.side === x}">${x}</button>`;
    // His last ten as the leg cards draw them (step 3), each bar over the club he played and
    // tonight's at the end (2026-12-08), where the form row has them.
    const tonight = p.team && p.team === g.homeAb ? g.awayAb : p.team && p.team === g.awayAb ? g.homeAb : null;
    const trend = v.vals.length ? trendHtml({ vals: v.vals, vo: v.games.map((e) => e.o), vd: v.games.map((e) => e.d), line: v.line, side: v.side === 'Under' ? 'under' : 'over', hit: v.side === 'Under' ? v.vals.filter((x) => x < v.line).length : v.over },
      { stat: label[0], opp: tonight || null, sport, lineWord: v.src === 'pp' ? 'PrizePicks' : v.src === 'sharp' ? 'Books’ line' : v.src === 'last' ? 'PrizePicks’ last' : v.src === 'none' ? 'Line' : 'Your line' }) : '';
    // The compact row (2026-12-11, the owner's canvas redesign, rollout step 3): where no sharp book
    // prices the number, the Edge in the chance's place -- the cushion as a share of the line, signed
    // for the side shown -- and his last games as ten small squares from the pick's side, with a
    // "History disagrees" flag when the pick went his way 4 times or fewer in the last ten.
    const pickHit = (x) => (v.side === 'Under' ? x < v.line : x > v.line);
    const edgePct = v.p == null && v.src !== 'none' && typeof v.proj === 'number' && typeof v.line === 'number' && v.line > 0
      ? Math.round((v.side === 'Under' ? v.line - v.proj : v.proj - v.line) / v.line * 100) : null;
    const edge = edgePct == null ? '' : `<span class="sp-edge${edgePct > 0 ? ' up' : ''}" title="Edge: the projection's cushion as a share of the line. No sharp book prices this number.">${edgePct > 0 ? '+' : ''}${edgePct}% edge</span>`;
    const last10 = v.src !== 'none' && typeof v.line === 'number' ? v.vals.slice(-10) : [];
    const hits10 = last10.filter(pickHit).length;
    const squares = last10.length ? `<span class="sp-sq" role="img" aria-label="${esc(`${v.side} ${v.line} in ${hits10} of his last ${last10.length}, oldest first: ${last10.join(', ')}`)}">${last10.map((x) => `<i class="${pickHit(x) ? 'h' : 'm'}"></i>`).join('')}</span>` : '';
    const disagree = last10.length === 10 && hits10 <= 4 ? ` <span class="sp-flag" title="The ${esc(v.side)} went his way in ${hits10} of his last 10 games at ${esc(String(v.line))}">History disagrees · hit ${hits10} of 10</span>` : '';
    return `<li class="sp-row${open ? ' open' : ''}">${star}<div class="tc-leg">`
      + `<button type="button" class="sp-tap sp-hs" data-action="pr-row" data-key="${esc(key)}" aria-expanded="${open}">${propFace(sport, p)}`
      + `<span class="tc-l1"><b>${esc(p.name)}</b><span class="pk-sport">${esc(p.team || '')}</span>${v.p != null ? `<span class="tc-p${v.p >= PROP_STRONG && !(p.inj && p.inj.out) ? ' sp-strong' : ''}">${pct0(v.p)}</span>` : edge}</span>`
      + `<span class="tc-l2 pr-l2"><span>${opp ? `${esc(opp)} · ` : ''}${v.src === 'none' ? esc(label[1]) : `${v.side} ${esc(String(v.line))} ${esc(label[1])}`}${noPct}${propLateTag(v)}${propDisagreeTag(sport, p, s, v)}${propAgainstTag(sport, v)}${propStartTag(sport, p)}${propMinTag(sport, p)}${nbaCardInjTag(p, sport)}</span>`
      + (v.src === 'none' ? (v.proj != null ? `<span class="pr-clear dots"><span class="dots-in"><span>proj <b>${esc(String(v.proj))}</b></span>${v.vals.length ? ` <span><span class="dot">·</span> avg ${esc(String(r1(v.vals.reduce((a, x) => a + x, 0) / v.vals.length)))} in last ${v.vals.length}</span>` : ''}</span></span>` : '')
        : `${projLineHtml(v.proj, v.line, v.side)}${v.vals.length ? `<span class="pr-clear">over ${esc(String(v.line))} in ${v.over} of last ${v.vals.length}${squares}</span>` : ''}${disagree}`) + `</span>`
      + `</button>`
      // Closed, a wide screen shows his games under the row (2026-12-08, "bigger, and open on desktop").
      + (!open && trend ? `<div class="sp-trend-d">${trend}</div>` : '')
      + (open ? `<div class="sp-set"><span class="sp-sh"><span class="sp-lbl">PrizePicks line</span><span class="sp-both">${both}</span></span>`
        + `<span class="sp-line">`
        + `<button type="button" class="sp-step" data-action="pr-line" data-key="${esc(key)}" data-d="-0.5" aria-label="Lower the line">−</button>`
        + `<input class="sp-in" type="number" inputmode="decimal" step="0.5" min="0" value="${esc(String(v.line))}" data-prl="${esc(key)}" aria-label="PrizePicks line for ${esc(p.name)} ${esc(label[0])}">`
        + `<button type="button" class="sp-step" data-action="pr-line" data-key="${esc(key)}" data-d="0.5" aria-label="Raise the line">+</button>`
        + `${v.ln && v.line === v.ln.l && !(state.prLines && typeof state.prLines[key] === 'number') ? `<span class="sp-lbl" data-prs="${esc(key)}">Read ${esc(soccerKick(v.ln.at))}</span>` : propSaveHtml(key, v.line)}</span>`
        + `<span class="pr-sides">${side('Under')}${side('Over')}</span>${trend}</div>` : '')
      + `</div></li>`;
  }
  // The stat bar (2026-11-06, the owner's pick): once the stat buttons have scrolled away, a slim
  // bar under the tabs switches stat through the phone's own list, without scrolling back up. It
  // sticks inside its card, so it leaves once the last game has gone by. Set by spStickSync.
  // Every sport at every width (2026-11-08, the owner: "keep it similar"): a wide window used to
  // pin the buttons instead wherever they fit on one row, so NBA showed buttons and soccer the bar.
  function spBarHtml(sport, opts, view, strong) {
    const cur = opts.find((o) => o.value === view) || opts[0];
    const on = !!(state.spBarOn && state.spBarOn[sport]);
    return `<div class="sp-stick${on ? ' on' : ''}"><div class="sp-bar"><span class="sp-bar-l">Stat</span>`
      + `<span class="sp-bar-pick"><span class="sp-bar-v">${esc(cur.name)}${cur.n ? ` · <b>${cur.n}</b> at ${strong}%+` : ''}</span>`
      + `<select class="sp-sel" data-spsel="${esc(sport)}" aria-label="Stat">${opts.map((o) => `<option value="${esc(o.value)}"${o.value === view ? ' selected' : ''}>${esc(o.name)}${o.n ? ` · ${o.n}` : ''}</option>`).join('')}</select></span></div></div>`;
  }
  const spTop = () => { const nav = document.querySelector('.sports'); return nav ? Math.max(0, nav.getBoundingClientRect().bottom) : 0; };
  function spStickSync() {
    const top = spTop();
    // An open game's bar, pinned under the stat bar, gets the bar's shadow; in its place it has none.
    for (const h of document.querySelectorAll('.sp-card .sp-match > .sp-mh[aria-expanded="true"]')) {
      h.classList.toggle('stuck', h.parentElement.getBoundingClientRect().top < h.getBoundingClientRect().top - 1);
    }
    for (const card of document.querySelectorAll('.sp-card[data-sp]')) {
      const chips = card.querySelector('.sp-chips'), stick = card.querySelector('.sp-stick');
      if (!chips || !stick || !card.getClientRects().length) continue;
      const sp = card.dataset.sp;
      const on = chips.getBoundingClientRect().bottom < top && card.getBoundingClientRect().bottom > top + 60;
      stick.classList.toggle('on', on);
      if (!!(state.spBarOn && state.spBarOn[sp]) !== on) state.spBarOn = { ...(state.spBarOn || {}), [sp]: on };
    }
  }
  let spRaf = 0;
  const spStickSoon = () => { if (!spRaf) spRaf = requestAnimationFrame(() => { spRaf = 0; spStickSync(); }); };
  // A stat switched lower down keeps the reader's place: the game under the bar stays where it was,
  // and inside the strongest list the new one starts under the bar. The lists above change length.
  function spSwitch(sport, apply) {
    const below = spTop() + 60;
    const card = document.querySelector(`.sp-card[data-sp="${sport}"]`);
    const first = card && [...card.querySelectorAll('[data-anchor], .sp-match[data-mid]')].find((x) => x.getBoundingClientRect().bottom > below);
    const key = first ? (first.dataset.anchor ? 'top' : first.dataset.mid) : null;
    const was = key === 'top' ? card.querySelector('[data-anchor="top"]') : first;
    const at = was ? Math.max(was.getBoundingClientRect().top, key === 'top' ? below : -Infinity) : 0;
    apply();
    const now = document.querySelector(`.sp-card[data-sp="${sport}"]`);
    const n = key && now && now.querySelector(key === 'top' ? '[data-anchor="top"]' : `.sp-match[data-mid="${CSS.escape(key)}"]`);
    if (n) window.scrollBy({ top: n.getBoundingClientRect().top - at, behavior: 'instant' });
    spStickSync();
  }
  // An open game's bar stays under the stat bar while its players scroll by, so it closes from
  // there (2026-11-08, the owner: no scrolling back up). Closed from there, its players leave and
  // the page would be left far below; the bar is kept where it was tapped, the next game under it.
  function spKeepMatch(sport, id, apply) {
    const head = () => document.querySelector(`.sp-card[data-sp="${sport}"] .sp-match[data-mid="${CSS.escape(id)}"] > .sp-mh`);
    const was = head();
    const at = was ? was.getBoundingClientRect().top : null;
    apply();
    const now = head();
    if (now && at != null) window.scrollBy({ top: now.getBoundingClientRect().top - at, behavior: 'instant' });
    spStickSync();
  }
  // The day the props cards show (2026-11-08, the owner: "only the teams that play the day of"):
  // the Pacific date of the earliest game not yet over, the next day's games held until the last
  // of that day's is over. The worker sends the games under way beside the ones to come (soccer's
  // until ESPN calls them over, the NHL's and NFL's until their list is next built); a game counts
  // as over PROP_GAME_HOURS after its start at the latest, past nearly any game, overtime included.
  const PROP_GAME_HOURS = { nba: 3, nhl: 3, nfl: 4, soccer: 3 };
  function propDay(sport, games, underway, now) {
    const len = (PROP_GAME_HOURS[sport] || 3) * 3600e3, t = (g) => Date.parse(g.commence);
    const all = [...(underway || []), ...(games || [])].filter((g) => Number.isFinite(t(g)));
    const open = all.filter((g) => t(g) + len > now);
    if (!open.length) return null;
    const day = ptDayOf(Math.min(...open.map(t)));
    const ofDay = open.filter((g) => ptDayOf(t(g)) === day);
    const later = all.filter((g) => ptDayOf(t(g)) > day);
    const nextDay = later.length ? ptDayOf(Math.min(...later.map(t))) : null;
    return { day, toStart: ofDay.filter((g) => t(g) > now).length, overBy: Math.max(...ofDay.map(t)) + len,
      nextDay, nextN: later.filter((g) => ptDayOf(t(g)) === nextDay).length };
  }
  // "today", "tomorrow", or the weekday.
  const propDayName = (day, now) => (day === ptDayOf(now) ? 'today' : day === ptDayOf(now + 864e5) ? 'tomorrow'
    : new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(new Date(day + 'T12:00:00Z')));
  const propDayTitle = (day, now) => { const n = propDayName(day, now); return n[0].toUpperCase() + n.slice(1); };
  // All of the day's games under way: when the next day's show.
  function propDayWait(pd, now, noun = 'game') {
    const at = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }).format(new Date(pd.overBy));
    const nouns = noun === 'match' ? 'matches' : `${noun}s`;
    // "with player props" (2026-12-12, the Soccer board): the day is the props fixtures', and a later match can still be on the price table.
    return `All of ${propDayName(pd.day, now) === 'today' ? 'today' : propDayTitle(pd.day, now)}’s ${nouns}${noun === 'match' ? ' with player props' : ''} are under way.`
      + (pd.nextDay ? ` ${propDayTitle(pd.nextDay, now)}’s ${pd.nextN === 1 ? `${noun} shows` : `${pd.nextN} ${nouns} show`} here once the last one is over, by about ${at}.` : '');
  }
  // A game's start on the cards: the time alone, the card being one day's (2026-11-08, the owner's yes).
  const propKick = (iso) => { const t = new Date(iso); return iso && !isNaN(t) ? t.toLocaleString([], { hour: 'numeric', minute: '2-digit' }) : ''; };
  function propsCardHtml(sport) {
    const d = propData(sport);
    if (!d) return '';
    const now = Date.now(), stats = Object.keys(PROP_STATS[sport]);
    const picked = state.prStat && state.prStat[sport];
    const q =String((state.prQuery && state.prQuery[sport]) || '').trim().toLowerCase();
    // One day's games at a time (propDay), the ones still to start.
    const pd = propDay(sport, d.games, d.underway, now);
    const games = (d.games || []).map((g, i) => ({ g, i }))
      .filter((x) => Date.parse(x.g.commence) > now && pd && ptDayOf(Date.parse(x.g.commence)) === pd.day);
    const r = d.record;
    // Beside the whole record, the rows read after the Nov 20 fix (2026-11-24, the owner's call):
    // card legs join Picks or not on those, the earlier reads carrying prices no one could bet.
    const recB = (x) => `<b${x.n >= 5 && x.hit / x.n * 100 >= 54.2 ? '' : ' class="sp-rec-flat"'}>${x.hit} of ${x.n}</b>`;
    const clean = r && r.clean ? ` · <span title="Read after the Nov 20 fix that leaves out prices no one could bet">since the fix ${recB(r.clean)}</span>` : '';
    const rec = r && r.graded
      ? `<span class="tc-rec">Sharp 54%+: ${recB(r.at54)}${clean} · ${r.graded} graded${r.graded >= r.need ? '' : ` of ${r.need}`}</span>` : '';
    // The note folded behind a tap (2026-11-05): on a phone it ran most of a screen before the first player.
    const how = !!(state.prHow && state.prHow[sport]);
    const head = `<div class="tc-head"><span class="tc-title">PrizePicks props, one stat at a time</span>${rec}</div>`
      + `<button type="button" class="pr-how" data-action="pr-how" data-sport="${esc(sport)}" aria-expanded="${how}">How to read this ${how ? '▾' : '▸'}</button>`
      + `<div class="tc-sub"${how ? '' : ' hidden'}>The percentage is the sharp books’ chance at PrizePicks’ exact number, ${d.readHours ? `read about ${esc(String(d.readHours))} hours before each game` : 'from the site’s NFL reads'}. Most read 50-53. ${PROP_NOTE[sport]} No percentage: no sharp book quotes that number. Before PrizePicks posts, the side is the projection against the books’ line or PrizePicks’ last number for him. Tap a player to change the line: what you set is saved and graded there. ${r && r.graded >= (r.need || 100) ? `${esc(String(r.graded))} have graded: they join Picks only when you say.` : `These stay off Picks until ${esc(String((r && r.need) || 100))} have graded.`}${clean ? ' “Since the fix” counts the numbers read after Nov 20, when the card stopped taking prices no one could bet.' : ''}</div>`;
    if (!games.length) return `<div class="nba-pp pk-card sp-card">${head}<div class="tc-wait-note">${pd ? propDayWait(pd, now) : sport === 'nfl' ? 'No games in the coming week.' : 'No games in the next day and a half.'}</div></div>`;
    // How many 54%+ numbers each stat has in the games to come (2026-11-05, the owner's pick): where
    // the strong ones are before tapping through a dozen stats. Best counts players with any.
    // A player ESPN lists out isn't one of them (2026-11-13, the owner's "do both fixes"): Klay
    // Thompson, out with ankle soreness, topped Strongest threes at 56%. He stays in his game's
    // list with the injury tag, and leaves the Strongest list and its counts.
    const strongAt = (p, v) => !(p.inj && p.inj.out) && v.p != null && Math.max(v.fair, 100 - v.fair) >= PROP_STRONG;
    const nStrong = { best: 0 };
    for (const { g, i } of games) {
      for (const p of (d.players || []).filter((x) => x.g === i)) {
        let any = false;
        for (const s of stats) if (strongAt(p, propView(sport, d, g, p, s))) { nStrong[s] = (nStrong[s] || 0) + 1; any = true; }
        if (any) nStrong.best++;
      }
    }
    // Until a stat is picked, the one with the most 54%+ numbers, the first of a tie (2026-11-06, the
    // owner's pick): NFL opened on Passing yards, which has no PrizePicks number until the day before.
    // The data changes only on coming back to the tab, so it never swaps under a scroll.
    const view = picked === 'best' || stats.includes(picked) ? picked
      : stats.reduce((a, s) => ((nStrong[s] || 0) > (nStrong[a] || 0) ? s : a), stats[0]);
    const chipHtml = (s) => {
      const n = nStrong[s] || 0, name = s === 'best' ? 'Best' : PROP_STATS[sport][s][0];
      return `<button type="button" class="sp-chip${s === view ? ' on' : ''}" data-action="pr-stat" data-sport="${esc(sport)}" data-stat="${s}" aria-pressed="${s === view}"${n ? ` aria-label="${esc(name)}, ${n} at ${PROP_STRONG}%+"` : ''}>${esc(name)}${n ? `<span class="sp-n">${n}</span>` : ''}</button>`;
    };
    const chips = `<input class="sp-search" type="search" placeholder="Find a player" value="${esc((state.prQuery && state.prQuery[sport]) || '')}" data-prq="${esc(sport)}" aria-label="Find a player">`
      + `<div class="sp-chips">${[...stats, 'best'].map(chipHtml).join('')}</div>`
      + `<div class="sp-hint">${esc(view === 'best' ? 'Each player’s strongest sharp number' : `${PROP_STATS[sport][view][0]}: sharp numbers first, then by projection`)}</div>`
      + spBarHtml(sport, [...stats, 'best'].map((s) => ({ value: s, name: s === 'best' ? 'Best' : PROP_STATS[sport][s][0], n: nStrong[s] || 0 })), view, PROP_STRONG);
    const dist = (x) => (x.v.p == null ? -1 : Math.abs(x.v.fair - 50));
    let found = 0, staleN = 0, ppN = 0;
    const body = games.map(({ g, i }) => {
      const ps = (d.players || []).filter((p) => p.g === i && (!q || String(p.name).toLowerCase().includes(q)));
      let rows = [];
      if (view === 'best') {
        for (const p of ps) {
          const all = stats.map((s) => ({ p, s, v: propView(sport, d, g, p, s) })).filter((x) => x.v.p != null);
          // Out (2026-11-21): his row shows no number, so Best has none of his to list; a search for
          // him finds his flagged row, once.
          if (injOut(p)) { if (q && all.length) rows.push(all[0]); continue; }
          if (q) rows.push(...all);
          else if (all.length) rows.push(all.sort((a, b) => dist(b) - dist(a))[0]);
        }
      } else {
        rows = ps.map((p) => ({ p, s: view, v: propView(sport, d, g, p, view) })).filter((x) => x.v.real || x.v.proj != null);
      }
      if (!rows.length) return '';
      // A row still on PrizePicks' line from an earlier day sorts below tonight's lines (2026-12-11,
      // rollout step 5): its date tag says so, and it shouldn't outrank a number that can be played.
      const stale = (x) => (x.v.src === 'last' ? 1 : 0);
      rows.sort((a, b) => injOut(a.p) - injOut(b.p) || stale(a) - stale(b) || dist(b) - dist(a) || (b.v.proj || 0) - (a.v.proj || 0));
      found += rows.length;
      staleN += rows.filter((x) => stale(x)).length;
      ppN += rows.filter((x) => x.v.src === 'pp').length;
      const strong = rows.filter((x) => strongAt(x.p, x.v)).length;
      const mOpen = !!q || games.length === 1 || !!(state.prMatch && state.prMatch[g.id]);
      const mHead = `<button type="button" class="sp-mh" data-action="pr-match" data-sport="${esc(sport)}" data-id="${esc(g.id)}" aria-expanded="${mOpen}">`
        + `<span class="sp-mt"><b>${esc(propNick(sport, g.away))} @ ${esc(propNick(sport, g.home))}</b> · <span class="pk-when">${esc(propKick(g.commence))}</span>`
        + `<span class="sp-mc">${rows.length} player${rows.length === 1 ? '' : 's'}${strong ? ` <span class="sp-badge">${strong} at ${PROP_STRONG}%+</span>` : ''}</span></span>`
        + `<span class="sp-chev" aria-hidden="true"></span></button>`;
      if (!mOpen) return `<div class="sp-match" data-mid="${esc(g.id)}">${mHead}</div>`;
      return `<div class="sp-match" data-mid="${esc(g.id)}">${mHead}<ol class="tc-legs">${rows.map((x) => propRow(sport, d, g, x.p, x.s)).join('')}</ol></div>`;
    }).join('');
    const nothing = !found ? `<div class="tc-wait-note">${q ? `No player matches “${esc(state.prQuery[sport])}”${view !== 'best' ? ` in ${esc(PROP_STATS[sport][view][1])}` : ''}.` : view === 'best' ? 'No sharp numbers read yet: each game’s come about four hours before it.' : 'No players to list yet.'}</div>` : '';
    // The stat's 54%+ players from every game, above the games (2026-11-06, the owner's pick): the
    // strong ones without opening game after game. Best takes each player's strongest. A search, or a
    // lone game already open, lists them in place.
    let top = '';
    if (!q && games.length > 1 && found) {
      const tops = [];
      for (const { g, i } of games) {
        for (const p of (d.players || []).filter((x) => x.g === i)) {
          const vs = (view === 'best' ? stats : [view]).map((s) => ({ g, p, s, v: propView(sport, d, g, p, s) })).filter((x) => strongAt(x.p, x.v));
          if (vs.length) tops.push(vs.sort((a, b) => dist(b) - dist(a))[0]);
        }
      }
      tops.sort((a, b) => dist(b) - dist(a) || Date.parse(a.g.commence) - Date.parse(b.g.commence));
      const name = view === 'best' ? 'any stat' : PROP_STATS[sport][view][0];
      const all = !!(state.prTopAll && state.prTopAll[sport]);
      const shown = all ? tops : tops.slice(0, PROP_TOP_N);
      top = `<div class="sp-sec" data-anchor="top">Strongest${view === 'best' ? ', any stat' : ` ${esc(name)}`}<span class="sp-badge">${tops.length} at ${PROP_STRONG}%+</span></div>`
        + (tops.length
          ? `<ol class="tc-legs sp-top">${shown.map((x) => propRow(sport, d, x.g, x.p, x.s)).join('')}</ol>`
            + (shown.length < tops.length ? `<button type="button" class="sp-more" data-action="pr-top-all" data-sport="${esc(sport)}">All ${tops.length}</button>` : '')
          : `<div class="tc-wait-note">No ${view === 'best' ? 'player' : `${esc(name)} number`} at ${PROP_STRONG}%+ right now.</div>`)
        + `<div class="sp-sec" data-anchor="games">${esc(propDayTitle(pd.day, now))}’s games</div>`;
    }
    // What's waiting (2026-12-11, the owner's canvas redesign, rollout step 5): before PrizePicks
    // posts the day's numbers, the card says so, what its rows show meanwhile, and when that changes.
    const sportName = { nba: 'NBA', nhl: 'NHL', nfl: 'NFL' }[sport] || String(sport).toUpperCase();
    const waitNote = !staleN ? ''
      : !ppN ? `<div class="tc-wait-note sp-waiting" role="status"><b>PrizePicks hasn’t posted ${esc(pd ? propDayName(pd.day, now) : 'today')}’s ${esc(sportName)} numbers yet.</b> Each row shows his last PrizePicks line, with its date. They’re replaced as PrizePicks posts, often the night before; back on this tab after a couple of minutes, the card reads them again.</div>`
        : `<div class="tc-wait-note sp-waiting" role="status">${staleN} row${staleN === 1 ? '' : 's'} still on PrizePicks’ line from an earlier day, dated, below ${esc(pd ? propDayName(pd.day, now) : 'today')}’s lines until PrizePicks posts theirs.</div>`;
    return `<div class="nba-pp pk-card sp-card" data-sp="${esc(sport)}">${head}${chips}${waitNote}${top}${body}${nothing}</div>`;
  }
  // Back on a tab after two minutes, the card alone: the reads land through the day.
  async function refreshProps(sport) {
    const d = await fetchJson(`/api/${sport}-props`).catch(() => null);
    state.propsAt = { ...(state.propsAt || {}), [sport]: Date.now() };
    if (d && Array.isArray(d.players)) state.props = { ...(state.props || {}), [sport]: d };
    propRedraw(sport);
  }

  // A record's count, green only once it has cleared PrizePicks' 2-pick
  // break-even (57.7%) over five or more, as the Picks list draws a chance: a
  // first "1 of 3" at the PrizePicks lines is not a result yet.
  const socRecB = (hit, n) => `<b${n >= 5 && hit / n * 100 >= 57.7 ? '' : ' class="sp-rec-flat"'}>${hit} of ${n}</b>`;
  // The soccer props card (2026-10-21): each match opens on its strongest
  // leans, one per starter, best first, and the chips above it list one stat
  // at a time, the way PrizePicks lays out its own board. The lean is at the
  // app's default line until PrizePicks' number is set on the row, so the card
  // says so. Ranked by the chance at the default line: a line being stepped
  // would otherwise move its row, or swap it for another stat, under the
  // finger. A row shows the chance at the line set.
  // Unders and overs apart (2026-10-22): the card shows whichever side its
  // chance favours, so each side's record, at the app's line and at the
  // PrizePicks lines saved here.
  function socSideLineHtml(rec, ppr) {
    const side = (r, sd) => (r && r.bySide && r.bySide[sd] && r.bySide[sd].n ? `${sd}s ${socRecB(r.bySide[sd].hit, r.bySide[sd].n)}` : '');
    const one = (r, label) => { const s = [side(r, 'under'), side(r, 'over')].filter(Boolean).join(', '); return s ? `${label} ${s}` : ''; };
    const parts = [one(rec, 'At the app’s line:'), one(ppr, 'At your PP lines:')].filter(Boolean);
    return parts.length ? `<div class="tc-sub tc-rec-line">${parts.join(' · ')}</div>` : '';
  }
  const SOC_BEST_N = 8;
  const socRankP = (r) => socLean(r, r.line).p;
  function socPropsCardHtml() {
    const d = state.socProps;
    if (!d) return '';
    const now = Date.now();
    const lg = state.soccerLeague;
    const q = String(state.socQuery || '').trim().toLowerCase();
    // One day's matches at a time (propDay), across the leagues, so a league picked shows that day's.
    const pd = propDay('soccer', d.matches, d.underway, now);
    const ms = (d.matches || []).filter((m) => Date.parse(m.commence) > now && pd && ptDayOf(Date.parse(m.commence)) === pd.day
      && (lg === 'all' || !lg || m.league === lg));
    // Two records: the default line's, and the one at the lines saved here --
    // PrizePicks' own numbers, the one that counts.
    const ppr = d.ppRecord;
    const ppRec = ppr && ppr.graded ? `At your PP lines: ${socRecB(ppr.hit, ppr.graded)}`
      : ppr && ppr.saved ? `${ppr.saved} PP line${ppr.saved === 1 ? '' : 's'} saved` : '';
    const rec = (d.record && d.record.graded) || ppRec
      ? `<span class="tc-rec">${d.record && d.record.graded ? `Default line: ${socRecB(d.record.hit, d.record.graded)}` : ''}${d.record && d.record.graded && ppRec ? ' · ' : ''}${ppRec}</span>` : '';
    // Real lineups, and on those still to post the regulars expected to start (2026-11-05).
    const listed = ms.filter((m) => (m.lineup === 'posted' || m.lineup === 'expected') && (m.rows || []).length);
    const waiting = ms.filter((m) => m.lineup !== 'posted' && !(m.rows || []).length);
    // The stats on offer, in PrizePicks' order; a stat picked earlier that no
    // posted match has falls back to Best.
    const stats = Object.keys(SOC_STAT).filter((s) => listed.some((m) => m.rows.some((r) => r.stat === s)));
    const view = stats.includes(state.socStat) ? state.socStat : 'best';
    const hint = view !== 'best' ? `${SOC_STAT[view]}: every player, best first`
      : (q ? 'Every stat of the players found' : 'Each player’s strongest lean, best first');
    const how = !!(state.prHow && state.prHow.soccer);
    const head = `<div class="tc-head"><span class="tc-title">PrizePicks player props</span>${rec}</div>`
      + `<button type="button" class="pr-how" data-action="pr-how" data-sport="soccer" aria-expanded="${how}">How to read this ${how ? '▾' : '▸'}</button>`
      + `<div class="tc-sub"${how ? '' : ' hidden'}>At the app’s line until you set PrizePicks’: tap a player to set it, and the chance follows. Each line you set is saved and graded at that number, if the player starts. Confirmed starters show about an hour before kickoff. Before that, regulars are marked expected: started 5 of their club’s last 5 (about 85% start the next match, 81% in European cups) or 4 of 5 (about 70%, 67%).`
      + `${listed.some((m) => m.rows.some((r) => r.nRecent < 3)) ? ' Early season: most projections are still last season’s numbers.' : ''}</div>`
      + socSideLineHtml(d.record, d.ppRecord)
      + (listed.length ? `<input class="sp-search" type="search" placeholder="Find a player" value="${esc(state.socQuery || '')}" data-socq="1" aria-label="Find a player">`
        + `<div class="sp-chips">${['best', ...stats].map((s) => `<button type="button" class="sp-chip${s === view ? ' on' : ''}" data-action="socp-stat" data-stat="${s}" aria-pressed="${s === view}">${esc(s === 'best' ? 'Best' : SOC_STAT[s])}</button>`).join('')}</div>`
        + `<div class="sp-hint">${esc(hint)}</div>`
        + spBarHtml('soccer', ['best', ...stats].map((s) => ({ value: s, name: s === 'best' ? 'Best' : SOC_STAT[s] })), view) : '');
    let found = 0;
    const body = listed.map((m) => {
      let rows = m.rows.filter((r) => !q || String(r.player).toLowerCase().includes(q));
      if (view !== 'best') rows = rows.filter((r) => r.stat === view);
      else if (!q) {
        // One row a starter. A row open or starred keeps its place, so a line
        // being set never swaps it for the player's other stat.
        const held = (x) => !!((state.socOpen && state.socOpen[socKey(m, x)]) || state.slip[`socp:${socKey(m, x)}`]);
        const by = new Map();
        for (const r of rows) {
          const cur = by.get(r.id);
          if (!cur || (held(r) !== held(cur) ? held(r) : socRankP(r) > socRankP(cur))) by.set(r.id, r);
        }
        rows = [...by.values()];
      }
      if (!rows.length) return '';
      rows.sort((a, b) => socRankP(b) - socRankP(a));
      found += rows.length;
      // A Saturday posts fifteen lineups at once: each match is one line until
      // it is opened, unless it is the only one, or a search reaches into it.
      const mOpen = !!q || listed.length === 1 || !!(state.socMatchOpen && state.socMatchOpen[m.id]);
      const starters = new Set(m.rows.map((r) => r.id)).size;
      const isExp = m.lineup === 'expected';
      const count = q ? `${rows.length} found` : `${view === 'best' ? starters : rows.length} ${isExp ? 'expected' : `starter${(view === 'best' ? starters : rows.length) === 1 ? '' : 's'}`}`;
      // The regulars missing from the posted elevens (2026-11-29), a line a club, away first as the
      // match is named; open or folded. Nothing where neither club has regulars on record.
      const mt = m.lineup === 'posted' && m.missing && m.missing.posted
        ? socMissTag([[m.away, m.awayName], [m.home, m.homeName]].map(([c, nm]) => ({ team: nm || c, ...((m.missing.sides || {})[c] || { known: false, out: [] }) })), m.missing.at) : null;
      const miss = mt && !mt.noRegulars
        ? (mt.parts || [mt.text]).map((t) => `<span class="sp-mmiss${mt.warn ? '' : ' ok'}" title="${esc(mt.title)}">${esc(t)}</span>`).join('') : '';
      const mHead = `<button type="button" class="sp-mh" data-action="socp-match" data-id="${esc(m.id)}" aria-expanded="${mOpen}">`
        + `<span class="sp-mt"><b>${esc(m.awayName || m.away)} @ ${esc(m.homeName || m.home)}</b> <span class="pk-sport">${esc(m.label || '')}</span> · <span class="pk-when">${esc(propKick(m.commence))}</span>`
        + `<span class="sp-mc">${count}</span>${miss}</span><span class="sp-chev" aria-hidden="true"></span></button>`;
      if (!mOpen) return `<div class="sp-match" data-mid="${esc(m.id)}">${mHead}</div>`;
      // Best shows the top eight until asked for the rest; a stat's list and a
      // search show all.
      const all = !!q || view !== 'best' || !!(state.socAll && state.socAll[m.id]);
      const shown = all ? rows : rows.slice(0, SOC_BEST_N);
      const more = shown.length < rows.length
        ? `<button type="button" class="sp-more" data-action="socp-all" data-id="${esc(m.id)}">All ${rows.length} ${isExp ? 'expected' : 'starters'}</button>` : '';
      return `<div class="sp-match" data-mid="${esc(m.id)}">${mHead}<ol class="tc-legs">${shown.map((r) => socPropRow(m, r)).join('')}</ol>${more}</div>`;
    }).join('');
    const nothing = q && listed.length && !found ? `<div class="tc-wait-note">No player matches “${esc(state.socQuery)}”${view !== 'best' ? ` in ${esc(socStatWords(view))}` : ''}.</div>` : '';
    const wait = waiting.length
      ? `<div class="tc-wait-note">Lineups not posted yet: ${waiting.slice(0, 6).map((m) => `${esc(m.away)} @ ${esc(m.home)} ${esc(propKick(m.commence))}`).join(' · ')}${waiting.length > 6 ? ` · and ${waiting.length - 6} more` : ''}.</div>` : '';
    // Nothing to show: no fixture at all, the day's all under way, or none of the day's in the league picked.
    const lgName = (d.leagues && d.leagues[lg]) || 'covered';
    const none = !listed.length && !waiting.length ? `<div class="tc-wait-note">${!pd ? 'No covered fixture in the next two days.'
      : !pd.toStart ? propDayWait(pd, now, 'match') : `No ${esc(lgName)} match ${esc(propDayName(pd.day, now))}.`}</div>` : '';
    // The page that still answers has none of these (socPageRows in worker.js).
    const stale = stats.some((s) => ['passes', 'tackles', 'clear', 'crosses', 'shot_ast'].includes(s))
      ? '<div class="tc-wait-note">Passes, tackles, clearances, crosses and shots assisted run on numbers from before Oct 12: ESPN stopped sending them, so new ones can\'t be graded.</div>' : '';
    return `<div class="nba-pp pk-card sp-card" data-sp="soccer">${head}${body}${nothing}${wait}${none}${stale}</div>`;
  }

  // The best soccer prop in each stat, for the Picks tab (2026-10-21): across
  // the posted lineups, the row whose lean is strongest at the line shown --
  // the app's default line until PrizePicks' is set on the Soccer tab. Its own
  // strip, not the ranked list: that admits only kinds whose chance has held
  // up, and these have not graded at PrizePicks' numbers yet. A stat whose
  // lean has landed under half the time over ten or more at the default line
  // is left off (fouls: 7 of 15 by Oct 15). One per player too, strongest
  // first: on the recorded Fulham v Tottenham lineup three players took six
  // of the eleven stats, a keeper twice.
  const socWeakStat = (rec, s) => { const x = rec && rec.byMarket && rec.byMarket[s]; return !!(x && x.n >= 10 && x.hitRate < 50); };
  function socBestByStat(d, now) {
    const all = [];
    for (const m of (d && d.matches) || []) {
      if (m.lineup !== 'posted' || !(Date.parse(m.commence) > now)) continue;
      for (const r of m.rows || []) if (!socWeakStat(d.record, r.stat)) all.push({ m, r, l: socLean(r, socLineOf(m, r)) });
    }
    all.sort((a, b) => b.l.p - a.l.p);
    const stats = new Set(), players = new Set();
    return all.filter((x) => {
      if (stats.has(x.r.stat) || players.has(x.r.id)) return false;
      stats.add(x.r.stat); players.add(x.r.id);
      return true;
    });
  }
  // No star here: starring saves the line as PrizePicks', and nobody has
  // checked it yet. A tap takes the row to the Soccer tab, open on its line.
  function socBestStripHtml() {
    const d = state.socProps;
    if (!d || !Array.isArray(d.matches)) return '';
    const now = Date.now();
    const list = socBestByStat(d, now);
    const waiting = d.matches.filter((m) => m.lineup !== 'posted' && Date.parse(m.commence) > now && Date.parse(m.commence) - now <= 14 * 3600e3);
    if (!list.length && !waiting.length) return '';
    const weak = Object.keys(SOC_STAT).filter((s) => socWeakStat(d.record, s)).map((s) => {
      const x = d.record.byMarket[s];
      return `${SOC_STAT[s]} left off: the lean has landed ${x.hit} of ${x.n}.`;
    });
    // Folded on a phone, as Bets with an edge is (2026-11-24).
    const wide = typeof window === 'undefined' || window.innerWidth > 640;
    const fold = (body) => `<details class="nba-pp pk-card sp-card sp-best pk-fold" data-keep="socbest"${wide ? ' open' : ''}>${head}${body}</details>`;
    const head = `<summary class="tc-head"><span class="tc-title">Soccer props</span><span class="tc-rec">best in each stat</span>`
      + `<span class="pk-fold-k">${list.length ? `${list.length} at the app’s line, not on the list` : 'Lineups not posted yet'}</span></summary>`
      + `<div class="tc-sub">At the app’s line, not PrizePicks’: tap one to set PrizePicks’ number on the Soccer tab. Not on the list above until these grade at PrizePicks’ lines.${weak.length ? ' ' + esc(weak.join(' ')) : ''}</div>`;
    if (!list.length) {
      const next = waiting.slice().sort((a, b) => Date.parse(a.commence) - Date.parse(b.commence))[0];
      return fold(`<div class="tc-wait-note">Lineups not posted yet (about an hour before kickoff). Next: ${esc(next.away)} @ ${esc(next.home)} ${esc(soccerKick(next.commence))}.</div>`);
    }
    const items = list.map(({ m, r, l }) => {
      const key = socKey(m, r);
      const x = d.record && d.record.byMarket && d.record.byMarket[r.stat];
      const recTxt = x && x.n ? `${SOC_STAT[r.stat]} at the default line: ${x.hit} of ${x.n} landed` : `${SOC_STAT[r.stat]}: none graded yet`;
      const pp = state.socSaved && state.socSaved[key] === l.line;
      return `<li><button type="button" class="tc-leg has-hs" data-action="socp-go" data-key="${esc(key)}">`
        + avatarHtml({ sport: 'soccer', playerId: r.id, name: r.player })
        + `<span class="tc-l1"><b>${esc(r.player)} ${l.side} ${esc(String(l.line))} ${esc(socStatWords(r.stat))}</b><span class="tc-p${l.p >= 60 ? ' sp-strong' : ''}">${pct0(l.p)}</span></span>`
        + `<span class="tc-l2"><span><span class="pk-sport">${esc(m.label || 'Soccer')}</span> · ${esc(m.away)} @ ${esc(m.home)} · <span class="pk-when">${esc(soccerKick(m.commence))}</span></span></span>`
        + `<span class="pk-rec thin">${esc(recTxt)}${pp ? ' · at your PrizePicks line' : ''}</span>`
        + `</button></li>`;
    }).join('');
    return fold(`<ol class="tc-legs">${items}</ol>`);
  }

  function setSoccerLeague(lg) {
    state.soccerLeague = lg || 'all';
    document.querySelectorAll('#soccerLeagues .nflm').forEach((b) =>
      b.classList.toggle('active', b.dataset.league === state.soccerLeague));
    renderSoccer();
  }

  const soccerKick = (iso) => {
    if (!iso) return '';
    const t = new Date(iso);
    if (isNaN(t)) return '';
    // A game six or more days out carries its date (2026-11-13, the owner's "do all three"): a
    // weekday alone named this week's. The NFL Hot card had the Bears "v Saints · Sun 10:00 AM",
    // their game after the bye on Nov 22, with the Saints playing the Panthers that Sunday.
    const day0 = new Date(), day1 = new Date(t);
    day0.setHours(0, 0, 0, 0); day1.setHours(0, 0, 0, 0);
    const far = Math.round((day1 - day0) / 864e5) >= 6;
    return t.toLocaleString([], far ? { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' } : { weekday: 'short', hour: 'numeric', minute: '2-digit' });
  };
  // The same, held on one line (2026-11-10): a row's sub-line that wraps breaks before "Tue 4:40 PM",
  // never inside it.
  const kickWhole = (iso) => soccerKick(iso).replace(/\s/g, ' ');

  // The chips come from the payload, so adding a league to the worker is enough.
  // `games` is the table as drawn on All, one day's fixtures (2026-11-11).
  function renderSoccerLeagues(games = (state.soccer && state.soccer.games) || []) {
    const box = document.getElementById('soccerLeagues');
    if (!box) return;
    // Only leagues with a game on the board get a button (2026-10-15). All
    // seven showed every day -- eight buttons, four rows on a phone -- and
    // Nations League plays only in the international breaks. It, and MLS and
    // Liga MX after their seasons end, now come and go with their fixtures.
    const playing = new Set(games.map((g) => g.league));
    const list = ((state.soccer && state.soccer.leagueList) || []).filter((l) => playing.has(l.key));
    // A league picked earlier that has nothing left falls back to All.
    if (state.soccerLeague !== 'all' && !list.some((l) => l.key === state.soccerLeague)) state.soccerLeague = 'all';
    // One league is the whole board: "All" and it would show the same games.
    if (list.length < 2) { box.innerHTML = ''; return; }
    const chip = (key, label, sub) => `<button class="nflm${state.soccerLeague === key ? ' active' : ''}" data-action="soccer-league" data-league="${esc(key)}">`
      + `<span class="nflm-k">${esc(label)}</span><span class="nflm-t">${esc(sub)}</span></button>`;
    box.innerHTML = chip('all', 'All', `${list.length} leagues`)
      + list.map((l) => chip(l.key, l.label, l.country || '')).join('');
  }

  // An empty board here is usually "no fixtures today", which is most days —
  // say that rather than leaving a blank panel that reads as broken.
  // Two different empties. "Nothing within 36h" is the whole board on a
  // break week and should name the date play resumes; "nothing for this
  // league" is a chip filter and should not claim the season has paused.
  // On All with no day to name (2026-10-21) it said "for this league": the
  // worker sends no nextDay when nothing upcoming is stored at all.
  function soccerEmptyHtml(d, league) {
    const read = d.asOf ? ` — lines last read ${esc(soccerKick(d.asOf))}` : '';
    if (league && league !== 'all') return `<div class="nfl-empty">No fixtures on the next matchday for this league${read}.</div>`;
    if (!d.nextDay) return `<div class="nfl-empty">No fixtures in the next day and a half${read}.</div>`;
    const t = Date.parse(d.nextDay + 'T12:00:00Z');
    const day = isFinite(t) ? new Date(t).toLocaleDateString([], { weekday: 'long', month: 'short', day: 'numeric' }) : d.nextDay;
    return `<div class="nfl-empty">No fixtures in the next day and a half. Next matchday is <b>${esc(day)}</b>${
      d.gamesAllUpcoming ? ` — ${d.gamesAllUpcoming} fixtures are already priced` : ''}.</div>`;
  }
  // The props card's stat chips scroll sideways and every redraw replaces
  // them: the scroll is kept, and the chip picked is brought into view (from
  // the Picks strip it was off the right edge).
  // ---- The Soccer board (2026-12-12, the owner's approved "Soccer board": design/soccer/) ----------
  // The NBA and NHL boards' parts with soccer's data: the record line under the title, the controls
  // (no Last games: soccer rows carry no game log), the amber "Next" card on a night with nothing to
  // pick, the fixtures strip (today's and the next day's, at once: they waited behind "Show them
  // now"), Top legs, the 3-way price table, Hot players, Search props and Moneylines. Before it (the
  // page brief's step 7, 2026-11-17): the record, today's legs, the props card, the moneylines over
  // the table, Hot players, with league buttons over the lot.
  const SOC_JUMPS = [['.nb-legs', 'Top legs', 'legs'], ['.nb-price', 'Prices', 'price'], ['.nb-hot', 'Hot players', 'hot'], ['.nb-search', 'Search props', 'props'], ['.nb-mls', 'Moneylines', 'ml']];
  // Fouls drawn and goals conceded out, goalie saves in (2027-01-02, the owner). Passes and dribbles wait for a
  // source: ESPN stopped sending passes to the Worker about Oct 12, and its box score never had dribbles.
  const SOC_SEARCH_STATS = ['shots', 'sot', 'goal_ast', 'fouls', 'saves'];
  const SOC_STAT_SHORT = { shots: 'Shots', sot: 'SOT', goal_ast: 'G+A', fouls: 'Fouls', fouls_drawn: 'Fouls drawn', conceded: 'Conceded', saves: 'Saves', passes: 'Passes', tackles: 'Tackles', clear: 'Clearances', crosses: 'Crosses', shot_ast: 'Shot ast' };
  const SOC_SEARCH_NAME = { goal_ast: 'Goals + assists', conceded: 'Goals conceded' };
  const scClock = '<svg class="sc-clock" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';
  // A waiting card, the same on every section of the tab: the clock, what's missing, when it fills.
  const scWaitHtml = (b, p) => `<div class="sc-wait">${scClock}<div><b>${esc(b)}</b><p>${esc(p)}</p></div></div>`;
  const SC_NUM = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
  const scNum = (n) => SC_NUM[n] || String(n);
  const scPlural = (n, w) => `${n} ${w}${n === 1 ? '' : w === 'match' ? 'es' : 's'}`;
  // A club's name made comparable across feeds: no accents, no "FC"/"CF"/"and Hove".
  function socNorm(s) {
    return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/\b(fc|cf|sc|afc|ac|as|cd|ud|sd|rc|ssc|club|the|and|hove|de|1)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  // A club's ESPN id and code: the props read's (it carries both for its fixtures), else the
  // team-form read's, by name.
  // The odds feed's names ESPN writes another way.
  const SOC_ALIAS = { 'inter milan': 'internazionale', 'psg': 'paris saint germain', 'wolves': 'wolverhampton wanderers' };
  function socClub(name) {
    const k0 = socNorm(name), k = SOC_ALIAS[k0] || k0;
    if (!k) return null;
    for (const m of (state.socProps && state.socProps.matches) || []) {
      if (socNorm(m.homeName) === k) return { id: m.homeId, ab: m.home };
      if (socNorm(m.awayName) === k) return { id: m.awayId, ab: m.away };
    }
    const t = (state.teamForm && state.teamForm.soccer && state.teamForm.soccer.teams) || {};
    const ids = Object.keys(t);
    const id = ids.find((i) => socNorm(t[i].name) === k)
      || (() => { const w = k.split(' ')[0]; const near = ids.filter((i) => { const n = socNorm(t[i].name); return n.split(' ')[0] === w && (n.includes(k) || k.includes(n)); }); return near.length === 1 ? near[0] : null; })();
    return id ? { id, ab: t[id].ab } : null;
  }
  const socAb = (name) => { const c = socClub(name); return (c && c.ab) || shortClub(name); };
  // c: the club as the fixture's own props match has it ({ id, ab }), where it has one.
  const socCrest = (name, size, c0) => { const c = c0 || socClub(name), ab = (c && c.ab) || shortClub(name);
    return avatarHtml({ sport: 'soccer', isTeam: true, team: ab, logo: c && c.id ? `soccer/500/${c.id}.png` : null, name: ab, size }); };
  // A day's word: "today", else its weekday ("Friday"), as the board writes the next day's.
  const scDay = (day, now) => (day === ptDayOf(now) ? 'today' : new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'long' }).format(new Date(day + 'T12:00:00Z')));
  const scDayShort = (day, now) => (day === ptDayOf(now) ? 'today' : scDay(day, now).slice(0, 3));
  const scTitle = (w) => w[0].toUpperCase() + w.slice(1);
  // The fixtures still to kick off on the next two days that have any, earliest first, coded.
  function socFixtures(now = Date.now()) {
    const d = state.soccer;
    if (!d || d.error) return { list: [], days: [] };
    const all = (d.games || []).concat(d.later || []).filter((g) => Date.parse(g.commence) > now);
    const days = [...new Set(all.map((g) => ptDayOf(Date.parse(g.commence))))].sort().slice(0, 2);
    const seen = new Set();
    const list = all.filter((g) => days.includes(ptDayOf(Date.parse(g.commence))) && !seen.has(g.id) && seen.add(g.id))
      .sort((a, b) => Date.parse(a.commence) - Date.parse(b.commence))
      .map((g) => { const m = socMatchOf(g), ac = m ? { id: m.awayId, ab: m.away } : socClub(g.away), hc = m ? { id: m.homeId, ab: m.home } : socClub(g.home);
        return { ...g, id: String(g.id), awayClub: ac, homeClub: hc, awayAb: (ac && ac.ab) || shortClub(g.away), homeAb: (hc && hc.ab) || shortClub(g.home) }; });
    return { list, days, count: (day) => list.filter((g) => ptDayOf(Date.parse(g.commence)) === day).length };
  }
  // The props read's match for a fixture: the same kickoff, and one of the clubs by name.
  function socMatchOf(g) {
    const t = Date.parse(g.commence);
    return ((state.socProps && state.socProps.matches) || []).find((m) => Math.abs(Date.parse(m.commence) - t) <= 20 * 60e3
      && (socNorm(m.homeName) === socNorm(g.home) || socNorm(m.awayName) === socNorm(g.away))) || null;
  }
  const scLineupAt = (g) => propKick(new Date(Date.parse(g.commence) - 3600e3).toISOString());
  // Picks' soccer legs still to start: the favourites at 65%+ and the props Unders at 70%+.
  function socLegs(now = Date.now()) {
    const pk = state.picks;
    if (!pk || pk.error) return [];
    const seen = new Set();
    return [...(pk.legs || []), ...(pk.ppPool || []), ...(pk.mlPool || [])]
      .filter((x) => (x.kind === 'soccer_fav' || x.kind === 'soccer_pp') && Date.parse(x.commence) > now && !seen.has(x.legId) && seen.add(x.legId))
      .sort((a, b) => (b.p || 0) - (a.p || 0));
  }
  const socLegGame = (x, fx) => { const s = x.spec || {}; if (s.gamePk && fx.list.some((g) => g.id === String(s.gamePk))) return String(s.gamePk);
    const t = Date.parse(x.commence), g = fx.list.find((f) => Math.abs(Date.parse(f.commence) - t) <= 20 * 60e3 && [f.home, f.away].some((n) => socNorm(n) === socNorm(s.team)));
    return g ? g.id : null; };
  // Every lineup, posted or expected, with rows, in the strip's days and the fixture picked.
  function socListed(fx, game, now = Date.now()) {
    const d = state.socProps;
    if (!d || !Array.isArray(d.matches)) return [];
    const pick = game === 'all' ? null : fx.list.find((g) => g.id === game);
    const pm = pick ? socMatchOf(pick) : null;
    return d.matches.filter((m) => Date.parse(m.commence) > now && fx.days.includes(ptDayOf(Date.parse(m.commence)))
      && (m.lineup === 'posted' || m.lineup === 'expected') && (m.rows || []).length && (!pick || m === pm));
  }
  // "Favorites so far 391–317 · −9.8u since Sep 26": the units sky when up, gray when down.
  function socRecordHtml() {
    const rec = state.trackRecord && state.trackRecord.soccerFav;
    if (!rec || !rec.n) return '<p class="nb-rec">Favorites tracked from Sep 26.</p>';
    const u = Number(rec.units);
    return `<p class="nb-rec">Favorites so far <b>${esc(String(rec.record).replace('-', '–'))}</b> · <b class="sc-u${u > 0 ? ' up' : ''}">${u > 0 ? '+' : u < 0 ? '−' : ''}${esc(String(Math.abs(u)))}u</b> since Sep 26</p>`;
  }
  // The amber card on a night with nothing to pick: the next fixture, when its lineups post, the days' counts.
  function socNextHtml(fx, now) {
    const g = fx.list[0];
    if (!g) return `<div class="sc-next" role="status"><div class="sc-nx"><span class="sc-nk">Nothing to pick yet</span><b>No covered fixture in the next two days</b></div></div>`;
    const tile = (day) => `<div class="sc-nt"><span>${esc(scDay(day, now).toUpperCase())}</span><p>${esc(scPlural(fx.count(day), 'match'))}</p></div>`;
    return `<div class="sc-next" role="status"><div class="sc-nx"><span class="sc-nk">Nothing to pick yet</span>`
      + `<b>${esc(`Next: ${g.away} @ ${g.home} · ${soccerKick(g.commence)}`)}</b>`
      + `<span>${esc(`Lineups post about ${scLineupAt(g)}. Props Unders at 70%+ and favorites at 65%+ show up then.`)}</span></div>`
      + `<div class="sc-nts">${fx.days.map(tile).join('')}</div></div>`;
  }
  function socStripHtml(fx, game, now) {
    const counts = fx.days.map((day) => `${fx.count(day)} ${scDayShort(day, now)}`).join(' · ');
    const all = `<button type="button" class="rf-game pk-game nb-all${game === 'all' ? ' on' : ''}" data-action="nba-game" data-sport="soccer" data-game="all" aria-pressed="${game === 'all'}"><b>All</b><span>${esc(counts)}</span></button>`;
    const one = (g) => {
      const m = socMatchOf(g);
      const club = (n, ab, c) => `<span class="nb-gc">${socCrest(n, 16, c)}${esc(ab)}</span>`;
      const st = m && m.lineup === 'posted' ? 'Lineups in' : 'Lineups ~1h before kickoff';
      return `<button type="button" class="rf-game pk-game nb-g sc-g${game === g.id ? ' on' : ''}" data-action="nba-game" data-sport="soccer" data-game="${esc(g.id)}" aria-pressed="${game === g.id}" aria-label="${esc(`${g.away} at ${g.home}`)}">`
        + `<span class="nb-gt">${esc(`${nbTime(g.commence)} · ${g.leagueLabel || ''}`)}</span><span class="nb-gm">${club(g.away, g.awayAb, g.awayClub)}<i>@</i>${club(g.home, g.homeAb, g.homeClub)}</span>`
        + `<span class="nb-gp">${esc(st)}</span></button>`;
    };
    return `<div class="nb-strip"><div class="nb-sh"><span class="nb-ck">Fixtures · today and tomorrow</span><span>earliest first</span></div>`
      + `<div class="rf-games nb-games" role="group" aria-label="Show one fixture">${all}${fx.list.map(one).join('')}</div></div>`;
  }
  function socLegsHtml(fx, game, legs, ctx, now) {
    const head = rfHead('soccerLegsH', 'Top legs', 'legs', 'Favorites at 65%+ · props Unders at 70%+');
    const xs = legs.filter((x) => game === 'all' || socLegGame(x, fx) === game);
    const next = fx.list.find((g) => { const m = socMatchOf(g); return !m || m.lineup !== 'posted'; });
    const body = xs.length ? `<div class="nb-cards">${xs.map((x, i) => nbCardHtml(x, ctx, i === 0)).join('')}</div>`
      : !state.picks || state.picks.error ? '<p class="rf-note">The soccer legs show once Picks has loaded.</p>'
      : scWaitHtml(game === 'all' ? 'No soccer leg on the board yet' : 'No leg in this fixture yet',
        'Picks lists fixtures kicking off within a day at 65%+. Props Unders at 70%+ join once a lineup posts, about an hour before kickoff.'
        + (next ? ` Next check: about ${scLineupAt(next)}${propDayName(ptDayOf(Date.parse(next.commence)), now) === 'today' ? '' : ` ${scDay(ptDayOf(Date.parse(next.commence)), now)}`} for ${next.away} @ ${next.home}.` : ''));
    return `<section class="rf-sec nb-legs" aria-labelledby="soccerLegsH">${head}${body}</section>`;
  }
  // Every fixture's price, 3-way: home, draw and away at the best book, the favourite in bold, then the
  // side closest to value (the lead: the best-priced against its fair, often the Draw; it was "1X2
  // lead", which read as the likeliest winner), its fair and its value. A row opens the breakdown.
  function socPriceHtml(fx, game, now) {
    const d = state.soccer;
    const head = rfHead('soccerPriceH', 'Every game’s price', 'price', '1X2 · fair from Pinnacle · best book price');
    if (!d) return `<section class="rf-sec nb-price" aria-labelledby="soccerPriceH">${head}<p class="rf-note">Loading…</p></section>`;
    if (d.error) return `<section class="rf-sec nb-price" aria-labelledby="soccerPriceH">${head}<p class="rf-note">Lines unavailable (${esc(d.error)}).</p></section>`;
    const gs = fx.list.filter((g) => game === 'all' || g.id === game);
    const ups = gs.filter((g) => g.lead && typeof g.lead.value === 'number' && g.lead.value > 0);
    const gDays = [...new Set(gs.map((g) => ptDayOf(Date.parse(g.commence))))];
    const when = gDays.length === 1 ? (gDays[0] === ptDayOf(now) ? 'tonight' : scDay(gDays[0], now)) : '';
    const legend = `<span class="nb-vl">Favorite in bold · ${ups.length ? `<b>+ value</b> ${ups.length}${when ? ` ${when}` : ''} · ${esc(ups.map((g) => g.lead.selection).join(', '))}` : `no + value${when ? ` ${when}` : ''}`}</span>`;
    const side = (g, w) => (g.oneXtwo || []).find((p) => (w === 'draw' ? p.selection === 'Draw' : p.selection === (w === 'home' ? g.home : g.away))) || null;
    const favOf = (g) => { const h = side(g, 'home'), a = side(g, 'away'); return h && a ? ((h.fair || 0) >= (a.fair || 0) ? 'home' : 'away') : null; };
    const pr = (p) => (p && typeof p.price === 'number' ? esc(priceText(p.price)) : '—');
    const val = (v) => `<b class="nb-v${typeof v === 'number' && v > 0 ? ' up' : ''}">${v == null ? '—' : `${v > 0 ? '+' : ''}${v}%`}</b>`;
    const sub = (g) => [g.leagueLabel, nbTime(g.commence), g.total ? `O/U ${g.total.point}` : null].filter(Boolean).join(' · ');
    const lead = (g) => (g.lead ? `<b>${esc(g.lead.selection)}</b> ${typeof g.lead.price === 'number' ? priceCellHtml(g.lead.price, g.lead.book) : ''}` : '<span class="nb-dim">fewer than two sharp books</span>');
    const row = (g) => {
      const open = state.soccerOpen === g.id, fav = favOf(g);
      const cell = (w) => `<span role="cell" class="sc-c sc-${w}${fav === w ? ' fav' : ''}">${pr(side(g, w))}</span>`;
      return `<div class="sc-pr${g.lead && g.lead.value > 0 ? ' val' : ''}${open ? ' open' : ''}" role="row" data-action="soccer-toggle" data-id="${esc(g.id)}" tabindex="0" aria-expanded="${open}" aria-label="${esc(`${g.away} at ${g.home}`)} — toggle breakdown">`
        + `<span role="cell" class="sc-fx"><span class="sc-fn">${socCrest(g.away, 18, g.awayClub)}${esc(g.away)} <i>@</i> ${socCrest(g.home, 18, g.homeClub)}${esc(g.home)}</span><span class="sc-fs">${esc(sub(g))}</span></span>`
        + cell('home') + cell('draw') + cell('away')
        + `<span role="cell" class="sc-lead">${lead(g)}</span>`
        + `<span role="cell" class="sc-fair">${g.lead && g.lead.fair != null ? `${g.lead.fair}%` : '—'}</span>`
        + `<span role="cell" class="sc-val">${val(g.lead ? g.lead.value : null)} <span class="sc-chev" aria-hidden="true">${open ? '▴' : '▾'}</span></span></div>`
        + (open ? `<div class="nb-pd">${soccerDetail(g)}</div>` : '');
    };
    // On a phone, a card a fixture: the codes and the kickoff, three tiles, then closest to value.
    const card = (g) => {
      const open = state.soccerOpen === g.id, fav = favOf(g);
      const tile = (w, l) => `<div class="sc-ct${fav === w ? ' fav' : ''}"><span>${esc(l)}</span><p>${pr(side(g, w))}</p></div>`;
      return `<div class="sc-card${open ? ' open' : ''}" data-action="soccer-toggle" data-id="${esc(g.id)}" role="button" tabindex="0" aria-expanded="${open}" aria-label="${esc(`${g.away} at ${g.home}`)} — toggle breakdown">`
        + `<div class="sc-ch"><span class="nb-gm"><span class="nb-gc">${socCrest(g.away, 16, g.awayClub)}${esc(g.awayAb)}</span><i>@</i><span class="nb-gc">${socCrest(g.home, 16, g.homeClub)}${esc(g.homeAb)}</span></span><span>${esc(`${g.leagueLabel || ''} · ${nbTime(g.commence)}`)}</span></div>`
        + `<div class="sc-cts">${tile('home', `${g.homeAb} win`)}${tile('draw', 'Draw')}${tile('away', `${g.awayAb} win`)}</div>`
        + `<div class="sc-cl"><span>Closest to value: ${g.lead ? `<b>${esc(`${g.lead.selection} ${typeof g.lead.price === 'number' ? priceText(g.lead.price) : ''}`)}</b> ${esc(bkLabel(g.lead.book) || '')}${g.lead.fair != null ? ` · fair ${g.lead.fair}%` : ''}` : '—'}</span>${val(g.lead ? g.lead.value : null)}</div>`
        + '</div>' + (open ? `<div class="nb-pd">${soccerDetail(g)}</div>` : '');
    };
    const th = ['Fixture', 'Home', 'Draw', 'Away', 'Closest to value', 'Fair', 'Value'].map((h, i) => `<span role="columnheader" class="sc-h${i}">${h}</span>`).join('');
    const d0 = fx.days[0], d1 = fx.days[1];
    const later = d0 === ptDayOf(now) && d1 && fx.count(d1) && game === 'all'
      ? `<p class="rf-note">${esc(scTitle(scDay(d1, now)))}’s fixtures show here now, below today’s, instead of waiting until today’s last match kicks off.</p>` : '';
    // No fixture in two days: the old table's line, naming the next matchday the worker has priced.
    const body = !gs.length ? (fx.list.length ? '<p class="rf-note">No price for this fixture yet.</p>' : soccerEmptyHtml(d, 'all'))
      : `<div class="sc-tbl" role="table" aria-label="Every fixture's price"><div class="sc-pr sc-ph" role="row">${th}</div>${gs.map(row).join('')}</div>`
        + `<div class="sc-cards">${gs.map(card).join('')}</div>${later}`;
    return `<section class="rf-sec nb-price" aria-labelledby="soccerPriceH">${head}<div class="nb-pbar">${priceFmtHtml()}${gs.length ? legend : ''}</div>${body}</section>`;
  }
  // Search props: one row a player at the app's line until PrizePicks' is set (▾ opens the setter,
  // ☆ takes it to the slip), the board's six stats, every lineup posted or expected in the strip's days.
  function socSearchRowHtml(m, r, now) {
    const key = socKey(m, r);
    const l = socLean(r, socLineOf(m, r));
    const leg = socpLeg(m, r, l.line, l.side, l.ch.under);
    const on = !!state.slip[offerLeg(leg)];
    const open = !!(state.socOpen && state.socOpen[key]);
    const opp = r.opp ? `${r.team === m.home ? 'v' : '@'} ${r.opp}` : '';
    const sub = [r.team, opp, nbTime(m.commence)].filter(Boolean).join(' · ');
    const c = typeof r.proj === 'number' ? Math.round((l.side === 'Under' ? l.line - r.proj : r.proj - l.line) * 10) / 10 : null;
    const be = (PP_BREAK_EVEN[state.entrySize] || PP_BREAK_EVEN[2])[1];
    const chips = [];
    if (r.expected) chips.push(rfChip('n', `Expected starter · started ${r.expected} of 5`));
    if (r.ctx != null && r.ctx < 0.9) chips.push(rfChip('n', 'Tight opponent'));
    if (r.ctx != null && r.ctx > 1.1) chips.push(rfChip('n', 'Open opponent'));
    if (r.early != null && r.early >= 25) chips.push(rfChip('w', `Off before 70' in ${r.early}% of starts`));
    if (c != null && c < 0) chips.push(rfChip('w', `Projection ${l.side === 'Under' ? 'over' : 'short of'} the line`));
    const step = r.stat === 'passes' ? 1 : 0.5;
    // The player's last starts at the line (main's eb79c0d, Dec 10), shown with the setter when the row is opened.
    const st = open ? socTrendOf(m, String(r.id), r.stat, l.line, l.side, r.opp) : null;
    // Closed too (2026-12-12, the owner: "show the moneyline and teams played on the soccer tab too"):
    // his last ten as squares over the clubs he played, then the fixture's moneyline, as the other tabs' rows.
    const t10 = socTrendOf(m, String(r.id), r.stat, l.line, l.side, r.opp);
    const l10 = t10 ? rfLastTen({ trend: t10 }) : null;
    const sq = l10 ? `<span class="rf-l10">L10 <b>${l10.hits}/${l10.gs.length}</b>${rfL10Opps(l10, { sport: 'soccer' })}</span>` : '';
    const ml = legMlHtml({ spec: { sport: 'soccer', gamePk: m.id } });
    const trend = st ? `<div class="nb-pchart">${trendHtml(st, { stat: SOC_STAT[r.stat] || r.stat, opp: r.opp || null, sport: 'soccer',
      lineWord: state.socSaved && state.socSaved[key] === l.line ? 'Your line' : 'Line' })}</div>` : '';
    const setter = open ? `<div class="sp-set nb-set"><span class="sp-sh"><span class="sp-lbl">PrizePicks line</span><span class="sp-both">Under ${pct0(l.ch.under)} · Over ${pct0(l.ch.over)}</span></span><span class="sp-line">`
      + `<button type="button" class="sp-step" data-action="socp-line" data-key="${esc(key)}" data-d="${-step}" aria-label="Lower the line">−</button>`
      + `<input class="sp-in" type="number" inputmode="decimal" step="0.5" min="0" value="${esc(String(l.line))}" data-socp="${esc(key)}" aria-label="PrizePicks line for ${esc(r.player)} ${esc(SOC_STAT[r.stat] || r.stat)}">`
      + `<button type="button" class="sp-step" data-action="socp-line" data-key="${esc(key)}" data-d="${step}" aria-label="Raise the line">+</button>`
      + `${socSaveHtml(key, l.line)}</span></div>` : '';
    return `<li class="rf-row nb-prow${open ? ' open' : ''}${on ? ' on' : ''}" data-sprow="${esc(key)}">`
      + `<div class="rf-r1">${propFace('soccer', { id: r.id, team: r.team, name: r.player }).replace('<span class="hs', '<span style="--hs-size:34px" class="hs')}<div class="rf-who"><b>${esc(r.player)}</b><span>${esc(sub)}</span></div>`
      + `<span class="rf-pick nb-pk"><span>${esc(`${l.side === 'Under' ? 'U' : 'O'} ${l.line} ${SOC_STAT_SHORT[r.stat] || r.stat}`)}</span></span>`
      + `<span class="rf-m${l.p - be > 1 ? ' up' : ''}"><b>${pct0(l.p)}</b><span>Chance</span></span>`
      + `<button type="button" class="rf-ib rf-chev" data-action="socp-row" data-key="${esc(key)}" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Set'} PrizePicks' line for ${esc(r.player)}">${open ? '▴' : '▾'}</button>`
      + `<button type="button" class="rf-ib rf-star${on ? ' on' : ''}" data-action="leg-add" data-leg="${esc(leg.id)}" aria-pressed="${on}" aria-label="${on ? 'Remove' : 'Add'} ${esc(leg.title)} ${on ? 'from' : 'to'} your slip">${rfStarSvg}</button></div>`
      + (c != null || sq || ml ? `<div class="rf-r2">${c != null ? rfProjHtml(r.proj, l.line, c, l.side !== 'Under') : ''}${sq}${ml}</div>` : '')
      + (chips.length ? `<div class="rf-chips">${chips.join('')}</div>` : '') + trend + setter + '</li>';
  }
  function socSearchHtml(fx, game, now) {
    const d = state.socProps;
    const side = (sd) => { const x = d && d.record && d.record.bySide && d.record.bySide[sd]; return x && x.n ? `${scTitle(sd)}s ${x.hit} of ${x.n} (${Math.round(x.hit / x.n * 100)}%)` : ''; };
    const rec = [side('under'), side('over')].filter(Boolean).join(' · ');
    const head = rfHead('soccerSearchH', 'Search props', 'props', `At the app’s line${rec ? ` · ${rec}` : ''}`);
    const wrap = (b) => `<section class="rf-sec nb-search sp-card" data-sp="soccer" aria-labelledby="soccerSearchH">${head}${b}</section>`;
    if (!d) return wrap('<p class="rf-note">Loading the lineups…</p>');
    const q = String(state.socQuery || '').trim().toLowerCase();
    const view = SOC_SEARCH_STATS.includes(state.socStat) ? state.socStat : 'best';
    const listed = socListed(fx, game, now);
    const box = `<label class="nb-q"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`
      + `<input class="sp-search" type="search" placeholder="Search a player or club" value="${esc(state.socQuery || '')}" data-socq="1" aria-label="Search a player or club"></label>`;
    const chips = `<div class="sp-chips nb-stats" role="group" aria-label="Stat">${['best', ...SOC_SEARCH_STATS].map((s) => `<button type="button" class="sp-chip${s === view ? ' on' : ''}" data-action="socp-stat" data-stat="${s}" aria-pressed="${s === view}">${esc(s === 'best' ? 'Best' : SOC_SEARCH_NAME[s] || SOC_STAT[s])}</button>`).join('')}</div>`;
    if (!listed.length) {
      const d0 = fx.days[0], d1 = fx.days[1];
      const first = (day) => fx.list.find((g) => ptDayOf(Date.parse(g.commence)) === day);
      const when = [d0 && first(d0) ? (d0 === ptDayOf(now) ? `Tonight: about ${scLineupAt(first(d0))}.` : `${scTitle(scDay(d0, now))}: from about ${scLineupAt(first(d0))}.`) : '',
        d1 && first(d1) ? `${scTitle(scDay(d1, now))}’s ${fx.count(d1) === 1 ? 'match' : `${scNum(fx.count(d1))} matches`}: from about ${scLineupAt(first(d1))}.` : ''].filter(Boolean).join(' ');
      return wrap(box + chips + scWaitHtml('Props open when lineups post', `Each player's line, projection and last starts show here about an hour before kickoff.${when ? ` ${when}` : ''}`));
    }
    let rows = [];
    for (const m of listed) {
      for (const r of m.rows) {
        if (!SOC_SEARCH_STATS.includes(r.stat)) continue;
        if (view !== 'best' && r.stat !== view) continue;
        if (q && ![r.player, r.team, r.opp, m.homeName, m.awayName].some((s) => String(s || '').toLowerCase().includes(q))) continue;
        rows.push({ m, r, p: socRankP(r) });
      }
    }
    if (view === 'best' && !q) {
      const by = new Map();
      for (const x of rows) { const k = `${x.m.id}:${x.r.id}`, cur = by.get(k); if (!cur || x.p > cur.p) by.set(k, x); }
      rows = [...by.values()];
    }
    rows.sort((a, b) => b.p - a.p);
    const all = !!state.socAllRows || !!q;
    const shown = all ? rows : rows.slice(0, PROP_TOP_N);
    const strong = rows.filter((x) => x.p >= 60).length;
    const pickName = game === 'all' ? 'All fixtures' : (() => { const g = fx.list.find((f) => f.id === game); return g ? `${g.awayAb} @ ${g.homeAb}` : 'This fixture'; })();
    const meta = `<div class="nb-meta"><b>${esc(view === 'best' ? 'Best, any stat' : SOC_SEARCH_NAME[view] || SOC_STAT[view])} · ${strong} at 60%+ · ${esc(pickName)}</b><span>Sort: <b>Chance</b></span></div>`;
    const legend = '<p class="nb-leg">At the app’s line until you set PrizePicks’: ▾ sets it, and the chance follows. Each line you set is saved and graded at that number, if the player starts.</p>';
    const more = rows.length > shown.length || (all && !q && rows.length > PROP_TOP_N)
      ? `<button type="button" class="rf-link nb-every" data-action="soc-all-rows">${all ? `Only the best ${PROP_TOP_N} ▴` : `Every player with a line (${rows.length}) ▸`}</button>` : '';
    return wrap(box + chips + meta + legend
      + (shown.length ? `<ol class="rf-rows nb-prows">${shown.map((x) => socSearchRowHtml(x.m, x.r, now)).join('')}</ol>` : `<p class="rf-note">No player matches “${esc(state.socQuery || '')}”.</p>`) + more);
  }
  // Moneylines: the favourites at 65%+ within a day, one row each; with none, the closest tonight and
  // the next day's biggest favourite, at their prices.
  function socMlHtml(fx, game, mls, now) {
    if (mls.some((x) => game === 'all' || socLegGame(x, fx) === game)) return nbMlHtml(mls.filter((x) => game === 'all' || socLegGame(x, fx) === game), 'all', 'Favorites at 65%+');
    const head = rfHead('soccerMlH', 'Moneylines', 'ml', 'Favorites at 65%+');
    const best = (day) => fx.list.filter((g) => ptDayOf(Date.parse(g.commence)) === day && g.fav && typeof g.fav.price === 'number' && g.fav.fair != null)
      .sort((a, b) => b.fav.fair - a.fav.fair)[0] || null;
    const [d0, d1] = fx.days;
    const b0 = d0 ? best(d0) : null, b1 = d1 ? best(d1) : null;
    const p = [b0 ? `The closest ${d0 === ptDayOf(now) ? 'tonight' : `on ${scTitle(scDay(d0, now))}`} is ${b0.fav.selection} at ${AM(b0.fav.price).replace('-', '−')} (about ${Math.round(b0.fav.fair)}%).` : '',
      b1 ? `${scTitle(scDay(d1, now))}’s biggest favorite is ${b1.fav.selection} at ${AM(b1.fav.price).replace('-', '−')}.` : ''].filter(Boolean).join(' ');
    return `<section class="rf-sec nb-mls" aria-labelledby="soccerMlH">${head}${scWaitHtml('No favorite at 65%+ within a day', p || 'No covered fixture in the next two days.')}</section>`;
  }

  function renderSoccer() {
    const was = el.soccerGrid && el.soccerGrid.querySelector('.sp-chips');
    const left = was ? was.scrollLeft : 0;
    renderSoccerGrid();
    const box = el.soccerGrid && el.soccerGrid.querySelector('.sp-chips');
    const on = box && box.querySelector('.sp-chip.on');
    if (!on) return;
    box.scrollLeft = left;
    const a = box.getBoundingClientRect(), b = on.getBoundingClientRect();
    if (b.left < a.left || b.right > a.right) box.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
  }
  function renderSoccerGrid() {
    if (!el.soccerGrid) return;
    nbSp = 'soccer';
    const d = state.soccer, now = Date.now();
    // The fixtures strip filters the page (the board): the league buttons it replaces stay empty.
    const lgBox = document.getElementById('soccerLeagues');
    if (lgBox) { lgBox.innerHTML = ''; lgBox.hidden = true; }
    if (!d) { el.soccerGrid.innerHTML = '<div class="nfl-empty">Loading…</div>'; return; }
    const fx = socFixtures(now);
    const [d0, d1] = fx.days;
    if (el.soccerCount) el.soccerCount.textContent = !d0 ? 'No fixture in the next two days'
      : [`${scPlural(fx.count(d0), 'fixture')} ${scDay(d0, now)}`, d1 ? `${fx.count(d1)} ${scDay(d1, now)}` : ''].filter(Boolean).join(' · ');
    const game = nbGamePicked(fx.list);
    const legs = socLegs(now);
    const mls = legs.filter((x) => x.kind === 'soccer_fav');
    const ctx = { sport: 'soccer', same: sameGameMap(legs), topMl: null, hasBest: !!legs.length };
    const quiet = !legs.length && !socListed(fx, 'all', now).length;
    el.soccerGrid.innerHTML = `<div class="rf-top nb-top">${socRecordHtml()}${nbControlsHtml(true)}${quiet ? socNextHtml(fx, now) : ''}${socStripHtml(fx, game, now)}${nbJumpHtml(SOC_JUMPS)}</div>`
      + socLegsHtml(fx, game, legs, ctx, now) + socPriceHtml(fx, game, now) + nbHotHtml(game, fx.list) + socSearchHtml(fx, game, now) + socMlHtml(fx, game, mls, now);
    for (const b of el.soccerGrid.querySelectorAll('.pk-jl')) b.hidden = !el.soccerGrid.querySelector(b.dataset.to);
  }

  // The soccer tab's legs (step 7). Soccer's props were off Picks until 2026-12-10 (the owner's call
  // then: "Soccer player props"; their Unders at 70%+ are on Picks once a lineup posts), so its legs
  // are the favourites to win Picks lists: the best one large, the others as the moneylines' cards.
  // They take the place of "Most likely to win" (soccerFavCard, left in place): its record is the
  // tab's first line, and every fixture's favourite is in the table under them.
  function socTodayParts() {
    const mls = tabMlCardLegs('soccer_fav');
    const best = mls[0] || null;
    const ctx = { sport: 'soccer', same: sameGameMap(mls), topMl: null, hasBest: !!best, best };
    const body = best ? legCardHtml(best, false, '', true, ctx)
      : `<div class="tc-wait-note">${state.picks && !state.picks.error ? 'No soccer favourite on Picks yet: it lists the fixtures kicking off within a day, at 65%+.' : 'The soccer legs show once Picks has loaded.'}</div>`;
    return {
      top: tabTodayHtml('soccer', 'The soccer favourites Picks lists, for your PrizePicks entry. Soccer props Unders at 70%+ join Picks once a lineup posts, about an hour before kickoff: the props card is under this.', body),
      ml: tabMlHtml('soccer', mls.slice(1), ctx, best ? 'No other favourite at 65%+ in the fixtures kicking off within a day.' : 'No favourite at 65%+ in the fixtures kicking off within a day.'),
    };
  }
  // The favourites' record: socRecordHtml, with the Soccer board (2026-12-12).


  // "Brighton and Hove Albion" cannot sit three-to-a-row on a phone. Drop the
  // connecting words and keep the first distinctive one; the full names are
  // already on the head line directly above.
  const CLUB_DROP = /^(afc|fc|cf|sc|ac|as|real|club|deportivo)$/i;
  function shortClub(name) {
    const parts = String(name || '').split(/\s+/).filter(Boolean);
    if (!parts.length) return '';
    const keep = parts.filter((w) => !CLUB_DROP.test(w) && !/^(and|of|de|the)$/i.test(w));
    // Three letters, the way every book and scoreboard writes them. Written out
    // the strip wrapped to two lines inside the matchup column — "Bournemouth
    // +400" alone is most of the width — and cost 60px on every row.
    return (keep[0] || parts[0]).slice(0, 3).toUpperCase();
  }

  // The likeliest winners on the slate, by the sharp books' win probability --
  // "the highest rated teams to win", as asked. It answers that and nothing more,
  // so the price and the value sit beside every one: a 75% favourite at -400 and
  // a 55% one at +110 are both likely, and only the price says which one pays.
  // Kicked-off fixtures drop out; the board is built before games, not during.
  function soccerFavCard(games) {
    const now = Date.now();
    const favs = games.filter((g) => g.fav && g.fav.fair != null && g.fav.price != null
      && g.fairSrc !== 'MKT' && Date.parse(g.commence || 0) > now)
      .sort((x, y) => y.fav.fair - x.fav.fair).slice(0, 5);
    if (!favs.length) return '';
    const rec = state.trackRecord && state.trackRecord.soccerFav;
    const recHtml = rec && rec.n
      ? `<span class="tc-rec">So far <b>${esc(rec.record)}</b> · ${rec.units >= 0 ? '+' : ''}${rec.units}u</span>`
      : '<span class="tc-rec">tracked from Sep 26</span>';
    return `<div class="soc-fav">`
      + `<div class="tc-head"><span class="tc-title">Most likely to win</span>${recHtml}</div>`
      + `<div class="tc-sub">Ranked by the sharp books' win probability. Value is that probability minus what the price implies.</div>`
      + `<ol class="tc-legs">${favs.map((g) => {
        const f = g.fav;
        const isHome = f.selection === g.home;
        const opp = isHome ? g.away : g.home;
        const v = f.value;
        const vc = v == null ? 'var(--textFaint)' : (v > 0 ? 'var(--positive)' : 'var(--textDim)');
        return `<li><button type="button" class="tc-leg" data-action="soccer-fav-jump" data-id="${esc(g.id)}">`
          + `<span class="tc-l1"><b>${esc(f.selection)}</b><span class="soc-fav-opp">${isHome ? 'vs' : '@'} ${esc(opp || '')}</span>`
          + `<span class="tc-p">${Math.round(f.fair)}%</span></span>`
          + `<span class="tc-l2"><span>${esc(g.leagueLabel || '')}${g.commence ? ' · ' + esc(soccerKick(g.commence)) : ''}</span>`
          + `<span class="tc-book">${esc(AM(f.price))} ${esc(bkLabel(f.book))} · <b style="color:${vc}">${v == null ? '—' : (v > 0 ? '+' : '') + v}</b> value</span></span>`
          + `</button></li>`;
      }).join('')}</ol></div>`;
  }

  function soccerRow(g) {
    const open = state.soccerOpen === g.id;
    // 'pinnacle' is a fair line too: Pinnacle alone, where a league allows it.
    const isMkt = !g.fairSrc || g.fairSrc === 'MKT';
    const lead = g.lead && g.lead.value != null ? g.lead : null;
    const val = lead ? lead.value : null;
    const valColor = val == null ? 'var(--textFaint)' : (val > 0 ? 'var(--positive)' : 'var(--textDim)');
    // The three moneyline prices on the row itself. The lead selection alone
    // answered "which side does the model like" but not "what is this game" —
    // and with the fixtures that are actually up right now, that is the number
    // worth reading. Home / draw / away in that order, always, so the shape of
    // a match is readable at a glance without expanding anything.
    const ml = (g.oneXtwo || []).length === 3
      ? `<span class="soc-ml">${(g.oneXtwo || []).map((p) => {
          const isLead = lead && p.selection === lead.selection;
          const who = p.selection === 'Draw' ? 'DRW' : (p.selection === g.home ? shortClub(g.home) : shortClub(g.away));
          return `<i class="${isLead ? 'soc-ml-lead' : ''}"><b>${esc(who)}</b>${p.price == null ? '—' : priceText(p.price)}</i>`;
        }).join('')}</span>`
      : '';
    // Kickoff for the desktop, where the head line's .row-when is hidden (see mlTabRow).
    const sub = [g.leagueLabel, g.commence ? kickWhole(g.commence) : null, g.total ? `O/U ${g.total.point}` : null].filter(Boolean).join(' · ');
    // Same bar as every other board: our fair is the fill, what the price implies
    // is the tick, and the gap between them is the value cell in picture form.
    const bar = (!isMkt && lead && lead.fair != null)
      ? miniBar(lead.fair, lead.implied, (v) => v)
        + `<span class="bw-cush">fair <b>${lead.fair}%</b>${lead.implied != null ? ` · tick: price <b>${lead.implied}%</b>` : ''}</span>`
      : '';
    const pick = isMkt
      ? '<span class="odds-blank">fewer than two sharp books</span>'
      : `${ctxPick(lead ? lead.selection : '—')}${bar}`;
    const odds = (!isMkt && lead && lead.price != null)
      ? priceCellHtml(lead.price, lead.book)
      : '<span class="odds-blank">no price</span>';
    // The star takes the row's lead side; the breakdown offers all three.
    const upcoming = g.commence && Date.parse(g.commence) > Date.now();
    const star = upcoming && lead && typeof lead.price === 'number' ? offerStar(soccerMlLeg(g, lead)) : '';
    const row = `<div class="board-row${open ? ' expanded' : ''}" data-action="soccer-toggle" data-id="${esc(g.id)}"
        role="button" tabindex="0" aria-expanded="${open ? 'true' : 'false'}"
        aria-label="${esc(g.away || '')} at ${esc(g.home || '')} — toggle breakdown">
        <div class="matchup-cell">
          <span class="mc-head">${star}<b>${esc(g.away || '')}</b><span class="at-sep">@</span><b>${esc(g.home || '')}</b>${
            g.commence ? `<span class="row-when">${esc(soccerKick(g.commence))}</span>` : ''}</span>
          <span class="matchup-sub">${esc(sub)}</span>
          ${ml}
        </div>
        <span>${pick}</span>
        ${odds}
        <span class="edge-cell" style="color:${valColor}">${val == null ? '—' : (val > 0 ? '+' : '') + val + '%'}</span>
        <span class="interval-cell" style="color:var(--model)">${lead && lead.fair != null ? lead.fair + '%' : '—'}</span>
        <span class="tier-cell"><span class="ctx-chip">${isMkt ? 'MKT' : g.fairSrc === 'pinnacle' ? 'Pinnacle' : 'sharp ' + g.sharpN}</span></span>
        <span class="chevron">${open ? '▲' : '▼'}</span>
      </div>`;
    return row + (open ? soccerDetail(g) : '');
  }

  function soccerDetail(g) {
    const cell = (k, v) => `<div class="nfd-c"><span>${esc(k)}</span><b>${v}</b></div>`;
    const outcomes = (g.oneXtwo || []).map((p) => cell(
      p.selection,
      `${p.fair != null ? p.fair + '%' : '—'} fair · ${priceText(p.price)}${p.book ? ' ' + bkLabel(p.book) : ''}`
        + `<span class="rl-cov">${p.value == null ? '' : (p.value > 0 ? '+' : '') + p.value + '% vs fair'}</span>`,
    )).join('');
    const t = g.total;
    const totals = t
      ? cell(`Over ${t.point}`, `${t.overFair != null ? t.overFair + '%' : '—'} fair · ${priceText(t.overPrice)}${t.overBook ? ' ' + bkLabel(t.overBook) : ''}`
          + `<span class="rl-cov">${t.overValue == null ? '' : (t.overValue > 0 ? '+' : '') + t.overValue + '% vs fair'}</span>`)
        + cell(`Under ${t.point}`, `${t.underFair != null ? t.underFair + '%' : '—'} fair · ${priceText(t.underPrice)}${t.underBook ? ' ' + bkLabel(t.underBook) : ''}`
          + `<span class="rl-cov">${t.underValue == null ? '' : (t.underValue > 0 ? '+' : '') + t.underValue + '% vs fair'}</span>`)
      : '';
    const read = g.fairSrc === 'sharp-pool'
      ? `Fair from ${g.sharpN} sharp book${g.sharpN === 1 ? '' : 's'}, de-vigged across <b>all three outcomes</b> — home, draw and away — then medianed. `
        + `Value is that fair number minus what the best DraftKings or FanDuel price implies.`
      : g.fairSrc === 'pinnacle'
        ? `Fair from <b>Pinnacle alone</b> — the other sharp books have not posted this fixture — de-vigged across all three outcomes. `
          + `Value is that fair number minus what the best DraftKings or FanDuel price implies.`
        : `Fewer than two sharp books quoted this fixture, so there is no fair line to price against. The prices shown are the market's, not a value read.`;
    const upcoming = g.commence && Date.parse(g.commence) > Date.now();
    const adds = upcoming
      ? (g.oneXtwo || []).filter((p) => typeof p.price === 'number')
        .map((p) => offerButton(soccerMlLeg(g, p), `${p.selection === 'Draw' ? 'Draw' : shortClub(p.selection)} ${AM(p.price)}`)).join('')
      : '';
    return `<div class="expanded-detail nfl-detail">
      <div class="nfd-k">Price read</div>
      <div class="nfd-read">${read}</div>
      ${adds ? `<div class="leg-adds">${adds}</div>` : ''}
      <div class="nfd-grid">${outcomes}${totals}</div>
      ${bookLinesHtml((g.oneXtwo || []).map((p) => ({ name: p.selection, prices: bookPriceMap(p.books) })))}
      <div class="nfd-foot">Not modelled and not posted; the board's picks are logged and graded on the site's own record. The draw is a real outcome here, so a "value side" is one of three, not one of two.</div>
    </div>`;
  }

  // A separator dot never starts a line (2026-11-01). Meta lines join their parts
  // with " · ", and a phone wraps at the space before the dot as readily as the
  // one after. Gluing the dot to what comes before it, once rendered, covers the
  // page's strings and the worker's alike.
  const glueDots = (s) => s.replace(/ · /g, ' · ');
  function glueDotsIn(node) {
    if (node.nodeType === 3) { if (node.data.includes(' · ')) node.data = glueDots(node.data); return; }
    if (node.nodeType !== 1) return;
    const walk = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) if (t.data.includes(' · ')) t.data = glueDots(t.data);
  }
  glueDotsIn(document.body);
  // Out of season: the MLB tab's place in the row, and its board's one line.
  placeMlbTab();
  mlbOffSync();
  // The props cards' stat bar follows the scroll, and every redraw (spStickSync).
  new MutationObserver((muts) => { for (const m of muts) m.addedNodes.forEach((n) => glueDotsIn(n)); spStickSoon(); }).observe(document.body, { childList: true, subtree: true });
  window.addEventListener('scroll', spStickSoon, { passive: true });
  window.addEventListener('resize', spStickSoon);

})();
