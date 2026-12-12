# AIMPLIFIED: build the NBA tab redesign

Instructions for Claude Code, working in `alandominguez92/AIMPLIFIED` (`index.html`, `app.js`, `style.css`).

## The goal

Make the live **NBA** tab look exactly like the design in `design/`: the same colors, fonts, sizes, spacing, section order and wording. The owner approved this board as the final NBA tab. Treat it as the spec, not as inspiration. Change the site to match the board, never the board to match the site.

| file | what it is |
| --- | --- |
| `design/nba-desktop-dark.html` | the whole NBA tab, desktop 1280px, dark (the default) |
| `design/nba-desktop-light.html` | the same, light mode |
| `design/nba-phone-dark.html` | phone, 390px, dark |
| `design/nba-phone-light.html` | phone, light mode |
| `design/nba-search-open-desktop-dark.html` | Search props with a stat and a game picked (PRA, Wolves @ Kings), desktop |
| `design/nba-search-open-phone-dark.html` | the same on a phone |
| `tokens.css` | every color, font and radius the boards use, dark and light (same file as the Picks package) |
| `redesign-spec.md` | the wider redesign spec |

Open the files in a browser (the fonts load from Google Fonts). Every element uses inline styles, so you can read exact values straight from the markup.

## Where to start

Build this **after the Picks refresh PR** (the first package), stacked on it. That PR sets the board's colors, fonts (JetBrains Mono for numbers), card and border values, and the compact leg row. The NBA tab reuses all of them:
- Search props rows are the same component as Picks' leg rows.
- The section titles, chips and ⚠ warnings are the same.

Build each piece once and share it between the two pages.

Follow the repo's conventions:
- Every rule a test encodes gets updated in the same PR, with the old rule dated in a comment.
- Bump the cache buster (`node tests/assetversion.mjs`).
- Run every `tests/*.mjs`. `pulledtest` and `trackrecord` need the live feed and D1 and fail offline, even on `main`.
- Check it with `NBADEMO=1 node tests/outageserver.mjs` (sample NBA data) at 1280, 390 and 320px, dark and light.

## Rules

1. **Live data only.** The boards' players and numbers are examples (Kuminga, Ausar Thompson, Poeltl, Timberwolves −424…). Never copy a number from a board.
2. **Same look.** Use the values in `tokens.css`. No red, no green, no brown:
   - hits and +value are sky blue (`#5AB8FF`, light `#0B63B8`)
   - misses and −value are gray
   - warnings are outlined chips with ⚠
   - amber `#FFB020` (light: a `#F5A400` fill with dark text) marks legs and the best card
3. **Only adjust where the site forces it:**
   - Text drawn below 11–12px goes up to the repo's type floor (`tests/typefloor.mjs`).
   - Real logos and headshots replace the boards' initials circles.
4. **Every width works:** 1280, 390 and 320px, in dark and light.

## The tab, top to bottom (compare against the board as you go)

1. **Site header:** tabs with their counts (PICKS 6 · NBA 13 · NHL 1), the active tab underlined in amber, "Track Record" and the theme switch on the right.
2. **Title:** "NBA BOARD" with "13 games today" beside it, then "Sharp-book fair line · best DK/FD price · prices as of {time}".
3. **Controls panel** (one card):
   - VIEW: Simple / Detailed
   - ENTRY SIZE: 2·3·4·5·6, 2 by default, with "2-pick power needs 57.7% a leg"
   - LAST GAMES: Bars / Squares
   These exist on the tab today; restyle them to the board.
4. **Games strip:** "GAMES · TAP ONE TO FILTER THE PAGE", with "earliest first" on the right.
   - "All · 13 games" first, then each game in start-time order: the time, both logos and abbreviations, "16 players", plus a gray "3 inj" badge and a sky "1 at 54%+" badge when they apply.
   - Tapping a game filters every section below it.
5. **Jump menu:** Top legs · Hot players · Prices · Search props · Moneylines. Pill chips with color dots (amber, pink, teal, slate, indigo), sticky under the tabs.
6. **TOP LEGS** (amber bar):
   - Helper: "PrizePicks unders · sharp 54%+: 169 of 311 · How to read this ▸". A note line under it about kinds held off Picks ("… Why ▸").
   - Cards two across on desktop. The first card has the amber border and glow.
   - Each card, top to bottom:
     - the face, the name, the pick ("Under 1.5 3PM") and team · game · time
     - the big chance with "sharp chance" (or "model chance") under it
     - chips: neutral "Same game as …", outlined ⚠ "Projection over the line" / "GTD: …" / "No book yet" / "PP line read 9h ago", and "31.8 min last 5"
     - the DK price chip in mono, with a neutral "0.7 below 2-pick bar" on the right
     - "Proj 1.3 · line 1.5 · 0.2 cushion"
     - the projection bar with "Line 1.5" and "Proj 1.3" labelled
     - six tiles: L5 · L10 · Season · Away/Home · v OPP · Books
     - "Threes, last 10 · avg 1.4" with "PrizePicks 1.5" on the right: the bar chart with the dashed line, the values, and the opponents' logos
     - footer: "Why: injuries, his games, every book ▾" and "☆ Add"
   - Then the held-off groups, as on the board ("Blocks: More · off Picks since Nov 24 …").
   - Data: the tab's existing legs (`legCardHtml`, `trendAtLeg`, the L5/L10/Season tiles it already computes).
7. **HOT PLAYERS** (pink bar), right after Top legs:
   - Helper: "Five+ games in a row above his own average · 61 players on a run". The note line ends with "How this was tested ▸".
   - Cards three across, each with a pink top edge, top to bottom:
     - the face, the name, and team · opponent · time
     - a pink chip ("Reb+Ast · 8 in a row") and a neutral chip ("Bucks allow the 2nd most reb+ast")
     - "11.6 last five · 9.6 season"
     - ten number cells, "Last 10, oldest → latest"
     - two tiles: "RUN GOES ON ~45%" and "UNDER AT PP NUMBER ~57%"
     - "A lead, not a pick · PP number read about an hour before tip"
   - Then "Show every run (61 players) ▾".
   - Data: the tab's existing Hot players read (`state.nbaPp.hot`, `nbaHotCardHtml`).
8. **EVERY GAME'S PRICE** (teal bar). The owner uses this daily, so keep it in full:
   - Helper: "Likelier winner · fair from Pinnacle · best book price".
   - An Odds / % / Both switch, and a "+ value" legend with "1 of 13 tonight · Raptors".
   - Table: GAME (logos) · LIKELIER WINNER · FAIR · BEST PRICE (with the book's code) · VALUE (+ in sky, − in gray) · FAIR FROM (Pinnacle ▾). A +value row has a tinted background.
9. **SEARCH PROPS** (slate bar):
   - Helper: "Nothing typed: every player's best prop, all games".
   - The search box: "Search a player, team or stat (points, assists, PRA…)".
   - Stat chips: Best · Points · Rebounds · Assists · PRA · Pts+Reb · Pts+Ast · Reb+Ast · Threes · Blocks · Steals · Blk+Stl · Turnovers.
   - "Best, any stat · 34 at 54%+ · All games", and "Sort: Chance · Edge · Hit L10 · Start time".
   - The legend: hit / missed · "Edge = cushion as % of the line · Chance when a sharp book prices it · Tap ▾ for the last 10 games".
   - Compact rows, the **same component as Picks' leg rows**:
     - row 1: name · team · opponent · time · "U 5.5 Reb+Ast" in mono · the chance (or Edge) · ▾ · ☆
     - row 2: "Proj 6.4 · 0.9 cushion", "L10 4/10" with squares
     - row 3: chips, including "History disagrees · hit X of 10" at 4 or fewer
     - ▾ opens the bar chart in place (the first row on the board is open)
   - Then "Show all 34 ▾" and "Every player with a line, under 54% too ▸".
   - **With a stat and a game picked** (`nba-search-open-*`): "Showing PRA for every player with a line · 1 game selected", the game chip "MIN @ SAC · 7:10 PM · 4 inj", "15 players with a PRA line", and "Sort: Biggest edge · Hit L10 · Name".
     - Every player with a line is listed (the owner asked for this).
     - Lines from an earlier day say "line from Dec 6" and sort below today's lines (PR #5 already does the sorting).
   - Data: the props card (`propsCardHtml`, `propRow`), its search, stat chips and Best view. Most of this is built in PRs #3 and #5; restyle it to the board.
10. **MONEYLINES** (indigo bar):
    - Helper: "Short view · full cards on Picks →".
    - One row per team, with an indigo left edge: the logo, "Timberwolves to win", "@ Kings · 7:10 PM", "DK −424" in mono, "Chance 78.7% · needs 80.9%", a neutral "2.2 pts below bar" chip, and "4 injury notes".
11. **Footer:** as the board.

## Open questions to check while building

- **Cooper Flagg's assists projection:** the live site showed 6.4 in Top legs and 6.8 in the props list on the same load (Dec 10). Find which source each uses, and make both read the same one.
- **Games strip counts** (players, injuries, "at 54%+"): the props read and the injury report should have them. If the worker doesn't send a per-game count, compute it from what the tab already loads.

## Done when

- At 1280 and 390px, in dark and light, the NBA tab next to the matching `design/` file shows the same sections in the same order, with the same colors, fonts, sizes and spacing. The only differences are live data and the adjustments in Rules 3.
- Search with a stat and a game picked matches `nba-search-open-*`.
- Every test passes (with dated updates), and the cache buster is bumped.
- One PR, stacked on the Picks refresh PR, with before/after screenshots at both widths.
