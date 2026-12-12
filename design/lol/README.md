# AIMPLIFIED: build the UFC and LoL tab redesigns

Instructions for Claude Code, working in `alandominguez92/AIMPLIFIED` (`index.html`, `app.js`, `style.css`).

## The goal

Make the live **UFC** and **LoL** tabs look exactly like the designs in `design/`: the same colors, fonts, sizes, spacing, section order and wording. The owner approved these boards as the final tabs. Treat them as the spec. Change the site to match the boards, never the boards to match the site.

| file | what it is |
| --- | --- |
| `design/ufc-desktop-dark.html`, `ufc-desktop-light.html` | the UFC tab, desktop 1280px, dark and light |
| `design/ufc-phone-dark.html`, `ufc-phone-light.html` | the UFC tab, phone 390px, dark and light |
| `design/lol-desktop-dark.html`, `lol-desktop-light.html` | the LoL tab, desktop, dark and light |
| `design/lol-phone-dark.html`, `lol-phone-light.html` | the LoL tab, phone, dark and light |
| `tokens.css` | every color, font and radius, dark and light (same file as the earlier packages) |
| `redesign-spec.md` | the wider redesign spec |

The UFC board shows **fight week for UFC 335**, before moneylines open. The LoL board shows **the off-season**.

## Owner's decisions (same as the earlier packages)

1. **Design files go in the repo, never served:** put them under `design/ufc/` and `design/lol/`; `.assetsignore` lists `design/` (the Picks PR adds it).
2. **Footer:** the live site's full footer text, word for word, in the boards' style, the same on every tab. That includes the "not affiliated with …" paragraph and the Privacy and Terms links.
3. **Pushing:** one PR for UFC and LoL, **stacked on the NFL tab PR**. Two commits, one per tab, so either can be reverted alone. Do not push `main`.

## Where to start

Build this after the NFL tab PR, stacked on it. Reuse the shared parts from the earlier PRs: section titles, chips, the amber "next / waiting" card, the record tiles and the market switch. The UFC fight card is new, and only UFC uses it.

Follow the repo's conventions:
- Every rule a test encodes gets updated in the same PR, with the old rule dated in a comment.
- Bump the cache buster.
- Run every `tests/*.mjs`. `pulledtest` and `trackrecord` fail offline, even on `main`.
- Check it at 1280, 390 and 320px, dark and light.

## Rules

1. **Live data only.** UFC 335, Oliveira vs. Lopes, 16 of 22, LEC from Jan 15, 131 of 160 and the rest are examples.
2. **Same look:** `tokens.css`. No red, no green, no brown. Warnings are outlined chips with ⚠.
3. **Only adjust where the site forces it:** the type floor (`tests/typefloor.mjs`), and real photos, flags and team marks in place of initials.
4. **Every width works:** 1280, 390 and 320px, dark and light.

---

## UFC, top to bottom

1. **Title:** "UFC BOARD", with "UFC 335 · 13 fights · Sat" beside it, then "Sharp-book fair line · best DK/FD price".
2. **Four record tiles**, each with its number, label and status:

   | tile | number | status |
   | --- | --- | --- |
   | Moneyline 65%+ | 4–3 | on Picks |
   | Fight time at DK line | 16 of 22 | off Picks until it clears |
   | Likeliest ending | 11 of 22 | information only |
   | At your PP lines | none graded yet | |

3. **The amber card** when moneylines aren't open yet:
   - "MONEYLINES OPEN FRI 2:00 AM", then "UFC 335: Oliveira vs. Lopes · Sat · 13 fights"
   - "Moneylines are read from 36 hours before the first fight (Sat 2:00 PM). Favorites at 65%+ go on Picks then. Fight time and endings are here now."
   - The open time is 36 hours before the first fight, from live data. Once moneylines are open, the card goes and the favorites show.
4. **Market switch:** Fight time · Sig. strikes · Takedowns (the tab's existing `UFC_VIEWS`).
5. **"Strongest fight-time reads · not on Picks yet":** three tiles for the reads past the 2-pick bar.
   - Each tile: the bout ("Moreno vs Johnson"), "More than 12.5 min · goes the distance 73.4%", and the chance in sky ("77.4%").
   - "Not on Picks yet" because fight time is off Picks until its record clears.
6. **The card, by section:** "Main card · Sat 6:00 PM · 5 fights", "Prelims · Sat 4:00 PM · 4 fights", "Early prelims · Sat 2:00 PM · 4 fights". **One card per fight**, top to bottom:
   - the weight class · rounds, and a "MAIN EVENT" tag on the main event
   - the two fighters face to face: photo, name, record · country
   - **FIGHT TIME · DK 2.5 rounds (12:30):** an Over bar with its %, then "distance 27.6%"
   - **HOW IT ENDS:** one stacked bar for KO/TKO · Sub · Decision, the three %s under it, and "Likeliest: KO/TKO 50%" named above it
   - **PP TIME:** the stepper ("12.5 min"), "More X% · Less Y%" and "Save line" (the tab's existing `ufc-save`)
   - under it, when the read clears the 2-pick bar: "More 77.4% · clears the 2-pick bar (fight time is off Picks)"
   - Data: the worker's fight-time and ending reads (`ufcDistOf`, `ufcTimeShape`, `ufcEnds`).
7. **Footer:** the live site's full footer text in the board's style.

**Don't flag repeated numbers.** Several fights can show the same Over % (DraftKings prices them the same). Fights in the same weight class with the same distance price show the same ending split, because the KO share is set per weight class. Both are correct. No ⚠ chips for either; earlier drafts had them and they were removed.

---

## LoL, top to bottom

1. **Title:** "LOL BOARD", with "Off-season" beside it (the match count in season), then "Each team's chance from its map results this season · no book price in our feed".
2. **League chips:** LCK · LPL · LEC · LCS.
3. **The amber card** when no matches are scheduled:
   - "NO MATCHES SCHEDULED", then "Next: LEC 2027 Winter · from Jan 15"
   - "LCK, LPL, LEC and LCS are all between seasons. Series chances and props come back with the first matches."
   - two tiles: "2026 MAPS READ · 1,832" and "TEAMS · 46"
4. **"How the model did"** card: "Each series' favorite at the chance shown when it started", then three rows:
   - "★ 75%+, both teams 8+ maps": none graded yet · goes on Picks
   - "65–75%": none graded yet · noisy in replay
   - "Under 65%": none graded yet
5. **The replay card:** "2026 replay: ★ 75%+ favorites won 131 of 160", then "82% won vs about 83% shown, so the chances were close to honest. The ★ ones go on Picks and in its moneyline entry."
6. **"Series and props · Back with the first matches":**
   - the market switch: Series · Kills · Assists · Deaths
   - empty: "Nothing to show until Jan 15", then "When LEC starts, each series shows both teams' chances, maps played, and kills, assists and deaths lines for PrizePicks."
7. **In season:** each series shows both teams' chances and maps played, with kills, assists and deaths lines, in the same card style.
8. **Footer:** the live site's full footer text in the board's style.

## Data to check

- **UFC "moneylines open" time:** 36 hours before the first fight's start, from the event's schedule.
- **UFC record tiles:** the four records should come from what the tab and the track record already grade. "At your PP lines" counts the lines the owner saved with "Save line".
- **LoL next league and date, maps read and team count:** from the LoL read. If the worker doesn't send the next season's start, show "Next: when the first match is scheduled" rather than a fixed date.

## Done when

- At 1280 and 390px, in dark and light, both tabs next to their `design/` files match on a fight week (UFC) and in the off-season (LoL).
- Every test passes (with dated updates), and the cache buster is bumped.
- One PR, two commits, stacked on the NFL tab PR, with before/after screenshots at both widths.
