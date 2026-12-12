# AIMPLIFIED: build the Soccer tab redesign

Instructions for Claude Code, working in `alandominguez92/AIMPLIFIED` (`index.html`, `app.js`, `style.css`).

## The goal

Make the live **Soccer** tab look exactly like the design in `design/`: the same colors, fonts, sizes, spacing, section order and wording. The owner approved this board as the final Soccer tab. Treat it as the spec. Change the site to match the board, never the board to match the site.

| file | what it is |
| --- | --- |
| `design/soccer-desktop-dark.html` | the whole Soccer tab, desktop 1280px, dark (the default) |
| `design/soccer-desktop-light.html` | the same, light mode |
| `design/soccer-phone-dark.html` | phone, 390px, dark |
| `design/soccer-phone-light.html` | phone, light mode |
| `tokens.css` | every color, font and radius, dark and light (same file as the earlier packages) |
| `redesign-spec.md` | the wider redesign spec |

The board shows **a quiet night**: one match today, three on Friday, nothing on the list yet. Most sections here are in their waiting state. When there are legs, props and favorites, those sections use the NBA tab's parts (Top legs cards, Hot players cards, the compact props row), in the colors and wording below.

## Owner's decisions (same as the Picks and NBA packages)

1. **Design files go in the repo, never served:** put them under `design/soccer/`, and make sure `.assetsignore` lists `design/` (the Picks PR adds the line).
2. **Footer:** the live site's full footer text, word for word, in the board's style, the same on every tab. That includes the "not affiliated with … PrizePicks or any sportsbook" paragraph and the Privacy and Terms links.
3. **Pushing:** push the branch and open its PR **stacked on the NHL tab PR**. Do not push `main`.

## Where to start

Build this after the NHL tab PR, stacked on it. Reuse what the Picks, NBA and NHL PRs built: the section titles, chips, games strip, jump menu, the leg row and the Hot players card. This PR should mostly be soccer wording, the 3-way price table and the waiting states.

Follow the repo's conventions:
- Every rule a test encodes gets updated in the same PR, with the old rule dated in a comment.
- Bump the cache buster.
- Run every `tests/*.mjs`. `pulledtest` and `trackrecord` fail offline, even on `main`.
- Check it at 1280, 390 and 320px, dark and light.

## Rules

1. **Live data only.** Guadalajara @ Cruz Azul, 391–317, Chaïbi and the rest are examples.
2. **Same look:** `tokens.css`. No red, no green, no brown.
   - "−9.8u" is gray, not red.
   - Warnings are outlined chips with ⚠.
3. **Only adjust where the site forces it:** the type floor (`tests/typefloor.mjs`), and real crests and headshots in place of initials.
4. **Every width works:** 1280, 390 and 320px, dark and light.

## The tab, top to bottom

1. **Site header:** Soccer active.
2. **Title:** "SOCCER BOARD", with "1 fixture today · 3 Friday" beside it, then "Sharp-book fair line · best DK/FD price".
3. **Record line under the title:** "Favorites so far **391–317** · **−9.8u** since Sep 26" (the units in gray when negative, sky blue when positive).
4. **Controls:** VIEW Simple / Detailed · ENTRY SIZE 2–6 (2 by default). There is no Last games switch on this tab.
5. **The amber "Next" card**, shown only when nothing is on the list:
   - "NOTHING TO PICK YET"
   - "Next: Guadalajara @ Cruz Azul · Thu 6:00 PM"
   - "Lineups post about 5:00 PM. Props Unders at 70%+ and favorites at 65%+ show up then."
   - two tiles: "TODAY · 1 match" and "FRIDAY · 3 matches"

   It replaces the four gray one-line notes the tab shows today. The lineup time is about an hour before kickoff.
6. **Fixtures strip:** "FIXTURES · TODAY AND TOMORROW" / "earliest first".
   - "All · 1 today · 3 Fri" first, then each fixture: the day and time · league, both crests and codes, and "Lineups ~1h before kickoff" until lineups are in.
   - **Tomorrow's fixtures show right away**, not behind "Show them now".
   - Tapping a fixture filters the page.
7. **Jump menu:** Top legs · Prices · Hot players · Search props · Moneylines (the order on this tab), sticky, with color dots.
8. **TOP LEGS** (amber bar):
   - Helper: "Favorites at 65%+ · props Unders at 70%+".
   - Empty: a waiting card with a clock icon, "No soccer leg on the board yet", then "Picks lists fixtures kicking off within a day at 65%+. Props Unders at 70%+ join once a lineup posts, about an hour before kickoff. Next check: about 5:00 PM for Guadalajara @ Cruz Azul."
   - Every waiting card on this tab (Top legs, Search props, Moneylines) has the same look: a clock icon, a bold line, then when it fills.
   - With legs: the NBA tab's Top legs cards.
9. **EVERY GAME'S PRICE** (teal bar), kept in full:
   - Helper: "1X2 · fair from Pinnacle · best book price"; the Odds / % / Both switch; "Favorite in bold · no + value tonight".
   - **3-way table:** FIXTURE (both crests and names, with "league · day time · O/U 2.5" under them) · HOME · DRAW · AWAY (the favorite's price in bold) · **CLOSEST TO VALUE** · FAIR · VALUE (+ sky, − gray).
   - **"1X2 lead" is renamed "Closest to value"**: it's the best-priced side (often the Draw), not the likeliest winner.
   - Under the table: "Friday's fixtures show here now, below today's, instead of waiting until today's match kicks off."
10. **HOT PLAYERS** (pink bar):
    - Helper: "Five+ starts in a row above his own average · 43 players on a run".
    - Note: "A lead, not a pick. 'Run goes on' means his next start beats his own average, not PrizePicks' number. How this was tested ▸".
    - Cards three across, each with a pink top edge, top to bottom:
      - the face, the name, and club · opponent · day time
      - a pink chip ("Shots · 8 in a row") and a neutral chip ("Gladbach allow the 3rd most shots")
      - "3.6 last five · 1.5 last season"
      - the number cells, "Last starts, oldest → latest"
      - one tile: "NEXT START ABOVE HIS AVERAGE ~60%"
      - "Also on a run: Shots on target"
      - "No side vs PrizePicks' line (no soccer line history yet)"
    - Then "Show every run (43 players) ▾".
11. **SEARCH PROPS** (slate bar):
    - Helper: "At the app's line · Unders 3535 of 5573 (63%) · Overs 1250 of 2230 (56%)".
    - The search box, and stat chips: **Best · Shots · Shots on target · Goals + assists · Fouls · Fouls drawn · Goals conceded**.
    - Waiting state: "Props open when lineups post", then "Each player's line, projection and last starts show here about an hour before kickoff. Tonight: about 5:00 PM. Friday's three matches: from about 10:30 AM."
    - With props: the compact props row, as on NBA.
12. **MONEYLINES** (indigo bar):
    - Helper: "Favorites at 65%+".
    - Empty: "No favorite at 65%+ within a day", then "The closest tonight is Cruz Azul at +120 (about 45%). Friday's biggest favorite is Sevilla at −105."
    - With favorites: one row each, as on NBA.
13. **Footer:** the live site's full footer text in the board's style (Owner's decisions item 2).

## Copy fix to make while here

The live tab says "All of today's matches are under way" when the matches *with player props* have started, even if the price table still lists a later match (`propDayWait` counts props fixtures only). Say **"All of today's matches with player props are under way."**

## Data the waiting states need

The tab's existing reads should cover all of it. If one doesn't, compute it from what the tab already loads:
- the next fixture and its kickoff
- lineup time (kickoff minus about an hour)
- today's and tomorrow's fixture counts
- the closest favorite tonight and tomorrow's biggest favorite with their prices

## Done when

- At 1280 and 390px, in dark and light, the Soccer tab next to the matching `design/` file matches on a quiet night like the board's. With legs, props and favorites, it uses the shared parts in the same style.
- Every test passes (with dated updates), and the cache buster is bumped.
- One PR, stacked on the NHL tab PR, with before/after screenshots at both widths.
