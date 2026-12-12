# AIMPLIFIED: build the NHL tab redesign

Instructions for Claude Code, working in `alandominguez92/AIMPLIFIED` (`index.html`, `app.js`, `style.css`).

## The goal

Make the live **NHL** tab look exactly like the design in `design/`: the same colors, fonts, sizes, spacing, section order and wording. The owner approved this board as the final NHL tab. Treat it as the spec, not as inspiration. Change the site to match the board, never the board to match the site.

| file | what it is |
| --- | --- |
| `design/nhl-desktop-dark.html` | the whole NHL tab, desktop 1280px, dark (the default) |
| `design/nhl-desktop-light.html` | the same, light mode |
| `design/nhl-phone-dark.html` | phone, 390px, dark |
| `design/nhl-phone-light.html` | phone, light mode |
| `tokens.css` | every color, font and radius, dark and light (same file as the Picks and NBA packages) |
| `redesign-spec.md` | the wider redesign spec |

Open the files in a browser (the fonts load from Google Fonts). Every element uses inline styles, so you can read exact values straight from the markup.

## Where to start

Build this **after the NBA tab PR**, stacked on it. The NHL tab has the same layout as the NBA tab: controls, games strip, jump menu, Top legs, Hot players, Every game's price, Search props, Moneylines. Reuse the NBA tab's sections and the Picks leg row; don't build them a second time. This PR should mostly be NHL data and NHL wording.

Follow the repo's conventions:
- Every rule a test encodes gets updated in the same PR, with the old rule dated in a comment.
- Bump the cache buster (`node tests/assetversion.mjs`).
- Run every `tests/*.mjs`. `pulledtest` and `trackrecord` need the live feed and D1 and fail offline, even on `main`.
- Check it at 1280, 390 and 320px, dark and light.

## Rules

1. **Live data only.** The board's players and numbers are examples (Marner, McDavid, 218–140, Predators −225…). Never copy a number from the board.
2. **Same look.** Use the values in `tokens.css`. No red, no green, no brown:
   - hits and +value are sky blue
   - misses and −value are gray
   - warnings are outlined chips with ⚠
   - amber marks legs and the best card
3. **Only adjust where the site forces it:**
   - Text below 11–12px goes up to the repo's type floor (`tests/typefloor.mjs`).
   - Real logos and headshots replace the board's initials circles.
4. **Every width works:** 1280, 390 and 320px, in dark and light.

## The tab, top to bottom (compare against the board as you go)

1. **Site header:** as on the NBA tab, with NHL active.
2. **Title:** "NHL BOARD" with "11 games today" beside it, then "Sharp-book fair line · best DK/FD price · prices as of {time}".
3. **The record line stays under the title** (sized as on the board): "Record so far **218–140** · favorites at 65%+ **46 of 63** (70.3% expected) · home favorites at 60%+ **66 of 92** (66.5% expected)". Data: `nhlRecordHtml(d.record)` today.
4. **Controls panel:** VIEW Simple / Detailed · ENTRY SIZE 2–6 (2 by default) · LAST GAMES Bars / Squares. Same as NBA.
5. **Games strip:** "GAMES · TAP ONE TO FILTER THE PAGE" / "earliest first".
   - "All · 11 games" first, then each game in start-time order: the time, both logos and abbreviations, "28 players", plus "1 at 54%+" (sky) and "2 inj" (gray) when they apply.
   - Tapping a game filters every section below it.
6. **Jump menu:** Top legs · Hot players · Prices · Search props · Moneylines, sticky, with the same color dots as NBA.
7. **TOP LEGS** (amber bar):
   - Helper: "PrizePicks: More · model chance · at 55%+: 264 of 505 · How to read this ▸". The note line: "The model reads each skater's scoring rate this season and last. Unders are no longer listed (1032 of 2043 landed). Why ▸".
   - The **best NHL leg is the highlighted first card** (amber border and glow). The live page shows it as "Best NHL leg still open"; that becomes this card.
   - Each card, top to bottom:
     - the face, the name, the pick ("Over 0.5 Ast") and team · game · time
     - the big chance with "model chance" under it
     - chips: outlined ⚠ "PP line read 2h ago"; **"DK says 51%"**; "Goalies: Hart @ Ullmark, confirmed"; "22:00 on ice last 5"
     - the DK price chip in mono ("DK O0.5 −120 · U0.5 −115"), with "+6.3 over 2-pick bar" on the right
     - "Proj 1.01 · line 0.5 · 0.51 cushion"
     - the projection bar with "Line 0.5" and "Proj 1.01" labelled
     - six tiles: L5 · L10 · Season · Away/Home · v OPP · the book's %
     - "Assists, last 10 · avg 0.9" with "PrizePicks 0.5" on the right: the bar chart with the dashed line, the values, and the opponents' logos
     - footer: "Why: injuries, his games, every book ▾" and "☆ Add"
8. **HOT PLAYERS** (pink bar):
   - Helper: "Five+ games in a row above his own average · 22 players on a run". The note line: "A lead, not a pick: runs like these haven't been tested in the NHL, so no side is shown. Last season they went on about 47% of the time. More ▸".
   - Cards three across, each with a pink top edge, top to bottom:
     - the face, the name, and team · opponent · time
     - a pink chip ("Blocked shots · 8 in a row") and a neutral chip ("Senators allow the 6th most blocked shots")
     - "2.8 last five · 1.8 season"
     - ten number cells, "Last 10, oldest → latest"
     - **"No side shown · not tested in the NHL"** in place of the NBA's two tiles (NHL runs aren't tested, so no "run goes on" or "Under at PP number")
   - Then "Show every run (22 players) ▾".
   - Data: `/api/hot-players?sport=nhl` (`state.hot.nhl`, `hotCardHtml('nhl')`).
9. **EVERY GAME'S PRICE** (teal bar), kept in full:
   - Helper: "Likelier winner · fair from Pinnacle · best book price"; the Odds / % / Both switch; "+ value · 2 of 11 tonight · Capitals, Panthers".
   - Table: GAME · LIKELIER WINNER · FAIR · BEST PRICE (book code) · VALUE (+ sky, − gray) · FAIR FROM (Pinnacle ▾). A +value row has a tinted background.
10. **SEARCH PROPS** (slate bar):
    - Helper: "Nothing typed: every player's best prop, all games", and the search box.
    - Stat chips: **Best · Points · Assists · Shots on goal · Goals · Blocked shots · Hits · Goalie saves**.
    - "Best, any stat · 4 at 54%+ · All games", and "Sort: Chance · Edge · Hit L10 · Start time"; the legend.
    - Compact rows, the same component as NBA and Picks:
      - "U 2.5 SOG" in mono, the chance (or Edge), ▾ · ☆
      - "Proj 2.3 · 0.2 cushion" and "L10" with squares
      - chips: "24:30 on ice last 5", ⚠ "Projection over the line" / "short of the line", and "History disagrees · hit 2 of 10" at 4 or fewer
      - ▾ opens the last 10 chart in place (the first row on the board is open)
    - Then "Every player with a line, under 54% too ▸".
    - Data: `propsCardHtml('nhl')`.
11. **MONEYLINES** (indigo bar):
    - Helper: "Short view · full cards on Picks →".
    - One row per team: the logo, "Predators to win", "@ Canucks · 6:10 PM · Saros @ Merilainen, expected", "DK −225" in mono, "Chance … · needs 69.2%", a neutral "0.2 pts below bar" chip, and "2 injury notes".
12. **Footer:** as the board.

## New on this tab (data)

- **"DK says X%"** on every NHL leg: DraftKings' own chance at that line with the vig taken out, from the leg's DraftKings over/under (`x.dkOu`, the worker's `dk_ou`), shown next to the model chance. On the night the board was made, the model ran 5 to 13 points above DraftKings on every leg. The owner wants that gap visible before he trusts a leg. Leave the chip off when DraftKings has no price.
- **Time on ice** ("22:00 on ice last 5") exists already (`minutesTagHtml` / `toiText`); it goes in the chips as on the board.
- **Games strip counts:** players, "at 54%+" and injuries per game, computed from what the tab already loads if the worker doesn't send them.

## Done when

- At 1280 and 390px, in dark and light, the NHL tab next to the matching `design/` file shows the same sections in the same order, with the same colors, fonts, sizes and spacing. The only differences are live data and the adjustments in Rules 3.
- Every test passes (with dated updates), and the cache buster is bumped.
- One PR, stacked on the NBA tab PR, with before/after screenshots at both widths.
