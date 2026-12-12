# AIMPLIFIED: build the NFL tab redesign

Instructions for Claude Code, working in `alandominguez92/AIMPLIFIED` (`index.html`, `app.js`, `style.css`).

## The goal

Make the live **NFL** tab look exactly like the design in `design/`: the same colors, fonts, sizes, spacing, section order and wording. The owner approved this board as the final NFL tab. Treat it as the spec. Change the site to match the board, never the board to match the site.

| file | what it is |
| --- | --- |
| `design/nfl-desktop-dark.html` | the whole NFL tab, desktop 1280px, dark (the default) |
| `design/nfl-desktop-light.html` | the same, light mode |
| `design/nfl-phone-dark.html` | phone, 390px, dark |
| `design/nfl-phone-light.html` | phone, light mode |
| `tokens.css` | every color, font and radius, dark and light (same file as the earlier packages) |
| `redesign-spec.md` | the wider redesign spec |

The board shows **a Thursday of week 14**: one game tonight (Vikings @ Patriots), nothing at 54%+, and 13 games on Sunday. With no legs tonight, Search props sits right under Top legs and carries the tab. On a Sunday with legs, Top legs uses the NBA tab's cards.

## Owner's decisions (same as the earlier packages)

1. **Design files go in the repo, never served:** put them under `design/nfl/`; `.assetsignore` lists `design/` (the Picks PR adds it).
2. **Footer:** the live site's full footer text, word for word, in the board's style, the same on every tab. That includes the "not affiliated with …" paragraph and the Privacy and Terms links.
3. **Pushing:** push the branch and open its PR **stacked on the Soccer tab PR**. Do not push `main`.

## Where to start

Build this after the Soccer tab PR, stacked on it. Reuse what the earlier PRs built: section titles, chips, games strip, jump menu, the compact props row, the Hot players card, the price table and the amber "Tonight" card (the Soccer tab's "Next" card). This PR should mostly be NFL wording, spreads and totals, and the section order.

Follow the repo's conventions:
- Every rule a test encodes gets updated in the same PR, with the old rule dated in a comment.
- Bump the cache buster.
- Run every `tests/*.mjs`. `pulledtest` and `trackrecord` fail offline, even on `main`.
- Check it at 1280, 390 and 320px, dark and light.

## Rules

1. **Live data only.** Week 14, Henry, Kiner, 97–54, Bears −1320 and the rest are examples.
2. **Same look:** `tokens.css`. No red, no green, no brown. Warnings are outlined chips with ⚠.
3. **Only adjust where the site forces it:** the type floor (`tests/typefloor.mjs`), and real logos and headshots in place of initials.
4. **Every width works:** 1280, 390 and 320px, dark and light.

## The tab, top to bottom

1. **Site header:** NFL active.
2. **Title:** "NFL BOARD", with "Week 14 · 1 game tonight · 13 Sunday" beside it, then "Sharp-book fair line · best DK/FD price · prices as of {time}".
3. **Record line under the title:** "Record so far **97–54** · favorites at 75%+ **23 of 29** (79% expected) · at 65–75% **32 of 46** (69.8% expected, off Picks)".
4. **Controls:** VIEW Simple / Detailed · ENTRY SIZE 2–6 (2 by default) · LAST GAMES Bars / Squares.
5. **The amber "Tonight" card:**
   - "TONIGHT", then "Vikings @ Patriots · 5:15 PM · nothing at 54%+ yet"
   - "The strongest prop is 53%. Search props below lists every player with a line. Sunday's three big favorites join Picks Saturday morning."
   - two tiles: "TONIGHT · 1 game" and "SUNDAY · 13 games"
   - It shows when tonight has nothing at 54%+. On a night with legs, Top legs shows them instead.
6. **Games strip:** "GAMES · WEEK 14" / "earliest first".
   - "All · 1 Thu · 13 Sun" first, then **every game of the week** in start-time order: day and time, both logos and abbreviations, and **the spread and total** ("MIN −4.5 · O/U 39.75").
   - Sunday's games show now, not later.
   - Tapping a game filters the page.
7. **Jump menu, in this tab's order:** Top legs · Search props · Prices · Hot players · Moneylines.
8. **TOP LEGS** (amber bar):
   - Helper: "Props and favorites within a day".
   - Empty, as on the board: a clock-icon card, "No NFL leg at 54%+ tonight", then "The closest is Hunter Henry Under 23.5 receiving yards at 53%, but his projection is 40.9 and he has gone over in 8 of his last 10. Search props below shows every player with a line."
   - The closest leg's name, line, chance, projection and record come from live data.
   - With legs: the NBA tab's Top legs cards.
9. **SEARCH PROPS** (slate bar), **right under Top legs on this tab**:
   - Helper: "Nothing typed: every player's best prop · sharp 54%+: 32 of 65".
   - The search box, and stat chips: **Best · Passing yards · Receiving yards · Rush yards · Catches · Rush + Rec yards · Passing TDs**.
   - "Best, any stat · MIN @ NE · none at 54%+", and "Sort: Chance · Edge · Hit rate"; the legend.
   - Compact rows (same component as NBA and Picks):
     - "U 23.5 Rec yds" in mono, the chance or Edge, ▾ · ☆
     - "Proj 40.9 · 17.4 cushion" (sky only when on the pick's side)
     - L10 squares
     - chips: "History disagrees · hit 2 of 10", ⚠ "Projection over the line", "Expected starter"
     - ▾ opens the last 10 chart with the line marked (the first row on the board is open)
   - Then "All 15 players ▾".
10. **EVERY GAME'S PRICE** (teal bar), kept in full:
    - Helper: "Fair from 4 sharp books · best book price"; the Odds / % / Both switch; "No + value this week · 3 favorites at 75%+ Sunday".
    - Table: GAME (logos) · **SPREAD · O/U** · LIKELIER WINNER · FAIR · BEST PRICE (book code) · VALUE (+ sky, − gray).
    - **A favorite at 75%+ gets an indigo "75%+" tag** beside the likelier winner in the table.
11. **HOT PLAYERS** (pink bar):
    - Helper: "Five+ games in a row above his own average · 11 players on a run".
    - Note: "A lead, not a pick. NFL runs haven't been tested yet, so no side is shown. More ▸".
    - Cards three across, each with a pink top edge, top to bottom:
      - the face, the name, and team · opponent · day time
      - a pink chip ("Receiving yards · 5 in a row") and a neutral chip ("Patriots allow the 9th most receiving yards")
      - "102.2 last five · 76.9 season"
      - the number cells, "Last games, oldest → latest"
      - "Also on a run: Rush+Rec yards" when he has one
      - a role note when there is one ("Bigger role: 20 carries and targets a game, 8 last season")
      - "No side shown · too few NFL runs to put a % on them yet"
    - **No % tiles** on this tab.
    - Then "Show every run (11 players) ▾".
12. **MONEYLINES** (indigo bar):
    - Helper: "Favorites at 75%+ within a day".
    - Empty tonight: "None tonight: Vikings are 68.1%", then "Coming Sunday, on Picks from Saturday morning: Bears 92.5% (−1320 DK), Lions 80.3% (−500 MGM), Seahawks 76.4% (−355 FD)."
    - With favorites within a day: one row each, as on NBA.
13. **Footer:** the live site's full footer text in the board's style (Owner's decisions item 2).

## One fix to the board

The board shows Hunter Henry's row (Under 23.5, projection 40.9) as "17.4 cushion" in sky blue, and Corey Kiner's (Under 19.5, projection 30.2) the same way. For an Under whose projection is above the line, it should read **"17.4 over the line"** in gray, as on the Picks and NBA rows. Follow the rule, not the board, here. (The ⚠ "Projection over the line" chip on those rows is right.)

## Data to check

- **Spread and total per game:** the price read should carry them. If it doesn't, add them from the same odds feed.
- **Role notes:** "Bigger role: N carries and targets a game" compares this season's touches with last season's. Show it only if the tab already has touches per game; otherwise leave it off and say so in the PR.
- **"Sunday's favorites join Picks Saturday morning":** this matches Picks' "within a day" rule. Take the day from that rule, not from fixed text.

## Done when

- At 1280 and 390px, in dark and light, the NFL tab next to the matching `design/` file matches on a quiet Thursday like the board's. With legs, it uses the shared parts in the same style.
- Every test passes (with dated updates), and the cache buster is bumped.
- One PR, stacked on the Soccer tab PR, with before/after screenshots at both widths.
