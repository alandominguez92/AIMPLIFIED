# Redesign spec (Dec 2026)

The build spec for the site redesign the owner approved on the design canvas
(Claude artifact "Picks page: before / after",
https://claude.ai/artifact/FGqeQgfonps8Zx1743V9pY). Read this before changing any
page's look. When this file and the canvas disagree, the canvas wins; say so in
the PR and fix this file.

## Ground rules

1. **Real data only.** The canvas mixes live numbers with examples. Every number on
   the site comes from the worker; nothing is copied from a board. Where a board
   shows something the worker does not compute yet, see "Data work" below.
2. **Keep what the owner asked for before.** Picks of the day outcomes (Last night)
   on top; player and team pictures; the projection bar; Hot players; games in
   start-time order; My slip hidden until a leg is added; every player with a line
   listed in a stat view; "Every game's price" kept in full (used daily); calm tags
   on leg cards (Dec 9).
3. **Numbers over pictures for history.** The owner finds hit-history bars hard to
   read: lead with the values (last 10 as numbers, "hit 6 of 10"), bars only behind
   a tap.
4. **No red on a leg.** Misses, "short of the bar" and losing days are gray. A
   warning is an outlined chip with a ⚠, never a red fill.
5. **One PR a step**, tests updated in the same PR with the old rule dated in a
   comment (see the PR for steps 1-2), cache buster bumped (`node tests/assetversion.mjs`).

## Colour

Palette D with sky blue for hits. Tokens live in `style.css` (both themes).

| role | token | dark | light |
| --- | --- | --- | --- |
| legs, best leg, Today's legs | `--secLegs` | `#ffb020` | `#f5a400` (a fill; text on it is dark) |
| moneylines | `--secMl` | `#8c9eff` | `#3f4dc0` |
| prices, edge bets | `--secPrice` | `#2dd4bf` | `#0b7466` |
| hot players | `--secHot` | `#f06bc5` | `#b0247f` |
| props-by-stat / search | `--secProps` | `#8a93a3` | `#6b7383` |
| records (Last night, How the list did, Track Record) | `--secRec` | `#5ab8ff` | `#0b63b8` |
| a hit | `--hit` / `--hitTint` | `#5ab8ff` / `#10263a` | `#0b63b8` / `#e3f0fc` |
| a miss (fill / text) | `--miss` / `--missText` | `#3a4458` / `#c9ced6` | `#c5cbd5` / `#3d4452` |
| warning chip outline | `--flag` | `#8a93a3` | `#6b7383` |

- No brown anywhere, in either theme (the owner rejected it twice). Gold in light
  mode is a fill with dark text, never gold text.
- No green for hits (rejected Dec 10): sky blue.
- The site's existing `--accent` gold stays until a step changes it on purpose.

## Type and section titles

- Section and card titles: Barlow Condensed (`--display`), 700, uppercase,
  letter-spacing .04em. Page sections ~28-30px, card titles ~22-24px; on a phone
  20-22px.
- Each title has a 6px colour bar at its left in its section's colour, and a page
  section's title has a 2px rule under it in the same colour.
- Helper text sits right of the title on desktop, under it on a phone, in `--textDim`.

## Components

**Leg row (compact, props by stat and search).** One row a player:
face · name · team/game · pick and line (mono) · Chance or Edge · ▾ · ☆.
Second line: `Proj 1.3  0.2 cushion` (cushion in `--hit` when the projection is on
the pick's side; on the wrong side it reads `0.9 over the line` / `short of the line`
in `--missText`) · `L10 5/10` with ten small squares (hit `--hit`, miss `--miss`).
Third line, only when there are any: chips.

**Chance or Edge.** Chance when a sharp book prices that line (label "Chance").
Otherwise Edge = cushion as a % of the line (label "Edge"), e.g. proj 17.3 at 13.5
→ +28%. Never both on one row.

**Chips.**
- Warning (`.tc-wait`): outlined, `--flag` border, text colour, ⚠ before it:
  injury (GTD/Questionable), projection disagrees, line read before a ruling,
  PrizePicks' last line from another day, no sharp line yet.
- Flag: `History disagrees · hit X of 10` when the pick hit 4 or fewer of the last
  10. Outlined in `--missText`, no ⚠.
- Neutral gray fill: facts that are not warnings: `0.7 below the 2-pick bar`,
  `Playing more: 23.6 min`, `Same game as …`.

**Best leg card.** Amber border, 4px amber top, soft amber glow (dark) /
shadow (light). Big chance at right, chips, projection bar with the line marked
and labelled (`Line 1.5`, `Proj 1.3`), last 10 as numbers (hit cells tinted),
book price, Why ▸, ☆ Add to slip.

**Projection bar.** A track 0 → a round number above the line; a white tick at the
line with its value; an amber dot at the projection with its value; the span between
them in `--hit` when the projection is on the pick's side.

**Moneyline card.** Team logo + name, win chance, book price, "−395 needs 79.8% ·
0.8 short" as a neutral chip, goalie/injury chip, then both teams' last 5: result,
score, @/v, the opponent's logo and abbreviation (the owner wants to see who they
played without opening anything).

**Entry size.** 2 by default ("2-pick Power needs 57.7% a leg"); 3-6 selectable.
It sets each leg's break-even and whether its chance is sky blue (over by more than
a point) or plain.

## Pages

**Picks of the day** (boards `PicksDesk*`, `PicksPhone*`), in this order:
title + one line; entry size; games strip in start-time order (filters the page);
sticky jump menu (Last night · Best leg · Legs · Hot players · Moneylines · Edge
bets · Record); **Last night** (PrizePicks entry, Moneyline entry, Edge bets, each
leg ✓/✗/void, units per entry, "pulled before the start"); **Today's best leg**;
**Today's legs** (compact rows, sort: Chance / Start time / Legs like this);
**Hot players** (last 10 as numbers); **Moneylines**; **Bets with an edge**
(empty state says what clears the bar; record since Nov 27; Check a price);
**How the list did** (table: entry, days won, units, return).

**Sport tabs** (NBA `NBADesk*`, NHL, Soccer, NFL, UFC, LoL boards): same order of
ideas: Today's legs → Hot players → search props by stat (Best by default when
nothing is typed; every player with a line listed when a stat is picked) →
Moneylines → Every game's price (kept full). NHL hits are sky blue like the rest.

**Why panel** (`WhyDesk*`, `WhyPhone*`): right-side panel on desktop, bottom sheet
on a phone. Sharp chance / projection / line tiles; For it / Against it as plain
lines; with and without the injured teammate (when one is listed); last 10 with
minutes; the opponent against this stat (allowed a game, rank of 30, to the
position); injuries in this game (both teams); how the line moved today
(PrizePicks, DraftKings, sharp chance, open → now, one plain note each); every
book; Add to slip.

**Opened slip** (`SlipDesk*`, `SlipPhone*`): entry-size picker; each leg with its
chance and what it needs; outlined injury chip; a same-game, same-stat warning box;
"both land (if independent)" vs what the entry needs, and the gap as a neutral chip;
Log this entry · Open PrizePicks ↗ · Clear slip; the note that logging is not a bet.

**Track Record** (`TrackDesk*`, `TrackPhone*`): the PrizePicks entry first (Top 2
Power units as the headline, sky blue), the moneyline entry and DK edge bets beside
it, a table of every entry size; each kind of leg as a card with its hit bar and the
54.2% break-even tick, grouped On Picks / Held off / Off Picks; ⚠ chip for under 30
graded; MLB batter unders; Honest limits.

**Entries** (`EntriesDesk*`, `EntriesPhone*`): your units, entries won, legs landed,
open now; open entries (amber) then graded (HIT/MISS chips); the key hidden by
default with Show / Copy, and the app-vs-Safari note in plain words.

## Build order

| step | what | status |
| --- | --- | --- |
| 1 | section titles with colour bars, best-leg glow | PR #2 |
| 2 | sky-blue hits, gray misses, outlined ⚠ warnings, no red on legs | PR #2 |
| 3 | compact prop rows: Chance or Edge, L10 squares, History disagrees | PR #3 |
| 4 | games strip (start-time order) + sticky jump menu | PR #4 |
| 5 | empty and waiting states that say what is missing and when it fills | PR #5 |
| 6 | phone pass at 390 and 320 | PR #6 |
| 7 | Picks page order and Last night / best leg / moneyline cards | PR #7 |
| 8 | Why panel (needs the data work below) | |
| 9 | opened slip | |
| 10 | Track Record and Entries | |

## Data work (worker.js) the design needs

Check what is already stored before adding anything.

- With / without a teammate: a player's stat in games the listed teammate played
  vs missed, this season (needs box-score minutes per game).
- Minutes in each of the last 10 games, and the last-4 average.
- Opponent against a stat: allowed a game over the last 15, rank of 30, and to the
  player's position where available.
- Line movement: PrizePicks' first and latest line today, DraftKings' first and
  latest price, the sharp chance at the first and latest read.

## Open data questions

- Cooper Flagg's assists projection read 6.4 in Top legs and 6.8 in the props list
  on the same load (Dec 10). Find which source each uses.
- Old PrizePicks lines ("PrizePicks' last, Dec 6") sort below the day's lines in
  the props card since step 5 (PR #5).
- Soccer's "All of today's matches are under way" counts matches with player props
  only; say "matches with player props".
