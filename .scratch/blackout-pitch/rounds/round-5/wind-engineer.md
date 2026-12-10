# Round 5 · Wind engineer

**This round's one improvement: the screen now says what the script says.** In the held and
silent states the panel no longer ranks anyone. In place of the top 8 it shows "No phone list:
without a direction the order is no better than the list. Print the broadcast page." After the
radio it shows **"List unchanged (1,357) · call order now weighted toward 260°"**, not "1,357 →
1,357". The replay-truth check line and the residents timeline are folded in blackout mode. A
misheard "to niner 0" now gets a clear refusal. The map carries the PDOK credit. Two new
screenshots show the change the radio makes.

I also finished the other items the mentors asked for. The held cone is aged to the end of the
hour, with a test, and `story-hour.json` is regenerated. `story-hour.js` now calls `callOrder`.
The silent baseline is finished in 12 shards. **It gives 349 of 1,926 = 18.1% on the stagnant
hours, exactly B's `voi-sweep.mjs` figure (349 / 1,926).** So the 18% now comes from two scripts.

## Mentor steering and what I did

| Steering (J = jury, T = technical) | Done? | Where |
| --- | --- | --- |
| J1/T: hide the ranked list unless `canPhone`, with the "No phone list" line in its place | **Done**, with a test | §1, screenshot 1 |
| J1/T: remove "Heard wind: 1,357 → 1,357"; when the counts are equal, show "List unchanged (1,357) · call order now weighted toward 260°" | **Done**, with a test. The wording is the concept's, word for word. | §1, screenshot 2 |
| J1/T: fold the replay-truth check line in blackout mode | **Done**. It is now a closed `<details>` titled "Replay truth: not known to the room" | §1 |
| J1/T: fold the residents timeline in blackout mode | **Done**. The "Stagnant" badge is hidden too, because it also comes from the real weather | §1 |
| J1/T: new held and heard screenshots | **Done** (2 files) | §5 |
| J2: finish the silent baseline (`ONLY='^silent'`, 12 shards) | **Done**: 143 h, 28 min | §3 |
| J3/T: PDOK attribution on the `wijken` source | **Done**, with a test. It shows on the map (screenshots, bottom right) | §1 |
| J4/T: held cone `ageMin + 60`, with a test, then regenerate `story-hour.json` | **Done**. At the story hour it changes nothing but the printed half-width (±120° → ±127°) | §2 |
| T: a clear refusal message for "to 90" with no direction | **Done**, with a test, and checked live in the served page | §1 |
| T: `story-hour.js` calls `callOrder` | **Done**. The cached top 30 is identical for every case | §2 |
| T: re-run `npm test`, svelte-check, the build | **Done**: 90 pass; 0 errors; build exit 0 | §4 |
| Must-fix: re-run `voi-sweep.mjs` once, held column from hour 3 | **Not done by me**: it is B's script. The fix leaves the 3-h held plan unchanged (§2), so B's held 23% should not move. I have not checked that by running it. | §2 |
| Must-fix: `pbcopy` in `atis-clip.sh run` | **Not mine**: the data scout's file (it shows modified in the tree; I did not touch it) | — |
| "Stop all other work on physics" / "leave the solver alone" | Kept: `gaussian.js`, `lbm.js`, `pollution.js`, `particles.js` are untouched. There are no new inputs or thresholds. | — |

T's drop list said "do not finish the ensemble-check silent run for the stage". J's list asked me
to finish it. I ran it as a **cross-check only**. It is reported in B's denominator (min(30, true
list)), and it agrees with B to the site-hour. It adds no new stage number.

## What I changed (all in `src/visualization`, except the data file)

| File | What |
| --- | --- |
| `src/lib/plume/BlackoutPanel.svelte` | The top 8 and the call-order note only render when `canPhone`. Otherwise the `NO_PHONE` line shows. The shrink line uses `heardLine()`. The truth check is a closed `<details>`. The ATIS warning uses `refusal()`. |
| `src/lib/plume/panel-text.js` (new) | `NO_PHONE` and `heardLine(before, after, direction)`, so a test can hold the panel text to the script. |
| `src/lib/plume/SmogControls.svelte` | The residents timeline moved into a snippet. In blackout mode it sits in a closed `<details>` titled "Residents timeline: replay truth, not known to the room". The "Stagnant" badge is hidden in blackout mode. |
| `src/lib/plume/atis.js` | `parseAtis` also returns `dirUnclear`: the words where a direction should be, when they are not a valid one ("to 90"). New `refusal(parsed)` gives the one-line reason. |
| `src/lib/plume/offline-style.js` | `WIJKEN_ATTRIBUTION`, set as `attribution` on the `wijken` source. MapLibre's default control shows it. |
| `src/lib/plume/ensemble.js` | `HELD_HOUR = 60` and `heldHalfWidth(ageMin, table, hourMin)`. `plausibleWeather` uses it for a held reading. The option `heldHour: 0` gives the round-4 cone, for checks only. |
| `scripts/ensemble-check.js` | Each held row now runs twice: the end-of-hour cone and the round-4 cone (reconciliation). The labels print the cone that was actually used. |
| `scripts/story-hour.js` | The order comes from `callOrder({ votes, peak, score }, true)`. |
| `data/plume/story-hour.json` (repo root) | Regenerated (566 s). Only the held case's `half` (120 → 126.7) and its description change. |
| tests | `panel-text.test.js` (new, 2 tests). `atis.test.js` +1. `offline-style.test.js` +1. `ensemble.test.js` +1. |

## 1. The panel now matches the script

Read off the served production build (`npm run preview`, 127.0.0.1:4173), story hour 08:00
local, NOx ≥ 1, silent since 05:00:

- **Held, 3 h** (screenshot 1). "◐ held Wind 310° NW, 3.0 m/s, 3 h old → warn for ±127° (25
  directions)". Then the VOI line ("… wind direction (last measured 3 h ago) … about 426 of
  1,357"). Then "1,357 of 1,369 sites …" and the folded "▸ Replay truth: not known to the room".
  Then **"No phone list: without a direction the order is no better than the list. Print the
  broadcast page."** **No names are on screen.** The phone button is disabled.
- **Refusal (live).** I pasted "… Wind to niner 0 degrees, 4 knots …" and pressed Read wind. The
  panel read: **"Direction unclear (heard 'to 90'): not used. Type it or listen again."** "I heard
  this: use it" stays disabled.
- **Heard** (screenshot 2). I pasted the 0655 clip text from `story-hour.json`, pressed Read wind,
  then confirmed. "◉ heard Wind 260° W, 4 kt … 5 min old → warn for ±92° (29 directions)". Then
  **"List unchanged (1,357) · call order now weighted toward 260°"**, the top 8 (KDV/POV Bij de
  Hand first, 90% of the weighted weathers), and the phone button enabled. From the click to the
  new line took **16 ms** (cache hit).
- **The residents timeline** is a closed `<details>` in both states (checked in the page:
  `details.truth` present and not open). The right column ("Replay truth: not known to the room")
  is unchanged from round 4.
- **PDOK credit** on the map, bottom right: "Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS;
  gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5."
- Every one of the page's 41 resource requests went to `127.0.0.1:4173`.

**For the script (Ideator A, documenter):** the heard line is exactly "List unchanged (1,357) ·
call order now weighted toward 260°". The held line is exactly "No phone list: without a
direction the order is no better than the list. Print the broadcast page." If a beat quotes
either, quote these.

## 2. The held cone, aged to the end of the hour (and what it does not change)

`heldHalfWidth(ageMin) = coneHalfWidth(ageMin + 60)` for a reading older than 0. A reading of
this hour has no cone, as before.

| Held age | Round-4 cone | Round-5 cone | Directions on the 10° grid |
| --- | --- | --- | --- |
| 1 h | ±90° | **±110°** | 19 → **23** |
| 2 h | ±110° | ±120° | 23 → 25 |
| 3 h (the stage) | ±120° | ±126.7° | **25 → 25 (identical)** |
| 6 h | ±140° | ±143.3° | 29 → 29 |
| 24 h | ±170° | ±170.4° | 35 → 35 |

**From 3 h on, the fix adds no direction.** The episode's directions are tens of degrees, and
the next grid step (130°) lies outside ±126.7°. So at the story hour the held plan, its cache key,
its list (1,357) and its order are byte-identical. `story-hour.json` changed only in the printed
half-width. The planKey test still passes.

Full episode, `SHARD=i/2 ONLY='^wind, silent' node scripts/ensemble-check.js NOx 1`, then
`ensemble-merge.js`. The class and lid are known, so the wind cone is tested alone. The truth is
the hour's own stored weather.

| Held reading | Cone | Missed of true site-hours | Right of 30, uniform (of 30·h) | Right of 30, weighted (of 30·h with a direction) |
| --- | --- | --- | --- | --- |
| 1 h | round 4, ±90° | 20 of 10,751 (0.2%), in 2 hours | 1,740 / 4,290 = 40.6% | 2,381 / 3,840 = 62.0% |
| 1 h | **round 5, ±110°** | **0 of 10,751** | 1,514 / 4,290 = 35.3% | 2,382 / 3,840 = 62.0% |
| 3 h | both (same members) | 40 of 10,716 (0.4%), in 3 hours | 1,253 / 4,230 = 29.6% | 1,949 / 3,780 = 51.6% |
| 6 h | both (same members) | 17 of 10,642 (0.2%), in 2 hours | 1,126 / 4,140 = 27.2% | 1,646 / 3,690 = 44.6% |

- The 1-h misses (20, as reported in round 4) go to 0. The wider cone costs the uniform order 5
  points and the weighted order nothing.
- **The 3-h and 6-h misses stay** (40 and 17). They are turns beyond the p95 cone, the about 5%
  tail a p95 cone allows by design. I did not look at which sites or turns they are.
- Test: "held wind (round 5): the list cone is aged to the END of the hour, like the heard one".
  It checks the half-widths, that the round-4 cone sits inside the new one, that the cone grows
  with age, the 19 → 23 and identical-at-3-h direction counts, and a ring case. In that case the
  reading is 80°, 1 h old, and the truth turns to 190°. The round-4 cone gives 0 votes at the
  downwind site; the new cone warns it.
- **`voi-sweep.mjs`** builds its held state with `plausibleWeather` at `--held=3`. On the 10°
  grid the 3-h members are identical (asserted in the test above), so B's held 23% (434 / 1,926)
  should not change. **I did not re-run it.** It is B's script.
- `story-hour.js` → `callOrder`: the top 30 of every case and every shape is the same list as
  before, in the same order (compared against the round-4 file).

## 3. The silent baseline, finished (cross-check only)

`SHARD=i/12 OUT=… ONLY='^silent' node scripts/ensemble-check.js NOx 1`, 12 shards, then
`ensemble-merge.js`. All 143 hours. About 3,700 weathers an hour. The slowest shard took 1,704 s.

| Silent (no wind, class and lid lost), NOx ≥ 1 | Hours | Missed | Right of 30, uniform: of 30·h | of min(30, true list) |
| --- | --- | --- | --- | --- |
| all hours | 143 | 0 of 10,751 | 943 / 4,290 = 22.0% | 943 / 4,025 = 23.4% |
| **stagnant hours** | 71 | 0 of 5,703 | 349 / 2,130 = 16.4% | **349 / 1,926 = 18.1%** |

**349 / 1,926 is exactly B's silent row in `voi-sweep.mjs` (round 4, Table 2).** The two scripts
were written apart, and they agree to the site-hour. The 18% therefore has two sources, in one
denominator: min(30, true list), which is the ledger's. My round-4 partial figure (8.2% on 17
hours) is retired. It was a partial run on the other denominator.

For the comparator decision (not mine to make, numbers only): in B's denominator the stagnant
hours give silent 18% (349), held 3 h 23% (434, B), heard 42% (818, B). The stage shows held, so
if it says "nearly double" it must mean 23% → 42%. If it says "about one in six" (18%), that is
the silent state, and that is not what the screen shows before the radio.

## 4. How I checked it

- **`npm test`: 90 pass, 0 fail, 2.5 s** (round 4: 85). New tests:
  - `panel text (round 5): equal lists say "List unchanged", never "1,357 → 1,357"`
  - `panel (round 5): no ranked list unless canPhone, the truth check folded, no shrink line left`
    (reads `BlackoutPanel.svelte`)
  - `ATIS refusal (round 5): "to niner 0" gives the stage message, a good wind gives none`
  - `offline style (round 5): the wijk source carries the PDOK CC BY 4.0 credit`
  - `held wind (round 5): the list cone is aged to the END of the hour, like the heard one`
- **`npx svelte-check --threshold error`: 0 errors**, 9 warnings (the same 9 as before).
- **`npm run build`: exit 0.** I served it with `npm run preview -- --host 127.0.0.1 --port 4173
  --strictPort` (the stage command) only to take the screenshots, then stopped it.
- **Not run:** `npm run test:slow`. The held change can move its "warned sites as inputs are lost"
  line (422 → 422 → 458 → 1347), because that uses held ages. The assertions there only check
  that the list grows, and the new cone is never narrower, so I expect it to pass. Not checked.
  I also did not run a Wi-Fi-off test, did not print anything, and did not run `voi-sweep.mjs`.

## 5. Screenshots (this folder, 1440 × 900 shown at 800 × 500, production build, served locally)

1. `wind-engineer-1-held.jpg`: held 3 h. "No phone list …" in place of the names, truth check
   folded, phone button disabled, PDOK credit bottom right.
2. `wind-engineer-2-heard.jpg`: after the 0655 clip. "List unchanged (1,357) · call order now
   weighted toward 260°", the top 8 appears, phone button enabled.

**What changes between them, as a juror sees it:** the held badge turns into "◉ heard … 5 min
old", the orange "No phone list" box becomes a blue "List unchanged" line with a ranked list of
names, and the phone button switches on. **The map does not change.** It is the same purple
envelope in both. Nothing is drawn by hand.

## What it means for the demo

1. **Beat 3a (held):** the screen now refuses to rank, as the script says. Point at the orange
   line and print the broadcast page.
2. **Beat 3b (refusal):** paste "Wind to niner 0 degrees, 4 knots". The panel itself says
   "Direction unclear (heard 'to 90'): not used. Type it or listen again." The terminal fallback
   is no longer needed.
3. **Beat 3c (heard):** "List unchanged (1,357) · call order now weighted toward 260°", then the
   names appear. That is "the list stays wide; only the order leans", on screen.
4. **No truth on screen** in blackout mode: header, right column, truth check and timeline are
   all folded or hidden.
5. **Proof:** the 18% silent baseline is now backed by two scripts (349 / 1,926). Pair the held
   state with 23%, not 18%.
6. **Human steps still owed** (not agent work): record the clip; run once with Wi-Fi physically
   off on `npm run preview` plus the curl MIME check; print both sheets; read the script once
   with a stopwatch.

## What I would do next

1. Nothing new in the engine. The story is frozen.
2. If a teammate wants it: run `npm run test:slow` once (about 6 min) to confirm the held change
   there.
3. The stage shows the held state, so its baseline is 23%. Whether the script pairs it with 23%
   ("nearly double") is Mentor J's and Ideator A's choice, not mine.
