# Round 1 · Wind engineer

**Note on the round number.** The harness was restarted after commit b7ba2fc and calls this
round 1 again. Round 1 already has a wind-engineer pass, the station fallback chain on
`/windsim` (commit 39541a2), and both mentors reviewed it (`mentor-tech.md`, `mentor-jury.md`).
This file now describes the second pass, which follows the mentors' guidance for that work. The
first pass is summarised at the end; the full text is in git (`git show 39541a2`).

**One improvement this pass:** the "plausible weather" ensemble for the regional model on
`/smog`. When the inputs go silent, the page stops falling back to one typical wind (240°). It
warns for every weather that is still plausible: a direction cone that widens with the age of
the last reading, a set of speeds, every stability class possible at that hour, and five lids
plus the class default. It shows the union on the map and ranks the call list by how many of
those weathers reach each site. Losing an input never removes a site from the list: the
plausible sets only grow, and this is tested. Against the replay's real inputs the union misses
**0% of the warned PM10 site-hours when the lid and class are lost, and 1.0–2.8% when the wind is
1–6 h old**. It is wired into `/smog` and I checked it in the browser.

## What I changed

| File | What |
| --- | --- |
| `src/visualization/src/lib/plume/ensemble.js` (new) | Pure and offline. `plausibleWeather(knowledge)` builds the members from what is known (last reading and its age, class or null, lid or null, classes possible at the hour). `directionPersistence(hours, q)` computes the cone table from hourly data. `coneHalfWidth`, `coneDirections` (10° grid, nested), `heldSpeeds`, `solarElevation`, `possibleClasses` (sun up or down at any moment of the hour). `envelope(...)` returns the highest value per grid cell and, per site, the number of members at or above the level and its peak. `envelopeInWorker` splits the members over up to 8 Web Workers and merges the results. `describe` gives the screen text. |
| `src/visualization/src/lib/plume/ensemble-worker.js` (new) | Worker for `envelope`. |
| `src/visualization/src/lib/plume/ensemble.test.js` (new) | 12 tests, listed below. |
| `src/visualization/src/lib/plume/BlackoutPanel.svelte` (new) | A block in the left smog panel with the button "⏻ Inputs go silent at this hour" and "Inputs back". It shows a badge per input (● measured, ◐ held, ○ unknown) and what the page warns for: the cone, the speeds, the classes, the lids and the number of plausible weathers. Then the count of sites by type, a check against the replay's real inputs, and the first 8 sites of the call order with their share of the weathers. |
| `src/visualization/src/lib/plume/SmogView.svelte` | Builds the knowledge for the hour shown. From `ps.silentFrom` on: wind from that hour's reading with its age; its class only in its own hour; the lid unknown throughout, because the stored ERA5 lid comes from the Internet. Runs the envelope in workers, and works out from the episode samples which sites the real inputs would warn, for the check. |
| `src/visualization/src/lib/plume/PlumeMap.svelte` | New props `envelope` and `silent`. In a blackout the map draws the envelope field and the site states come from it. The particles are hidden, because they show one wind. |
| `src/visualization/src/lib/plume/SmogControls.svelte` | Renders a `children` snippet (the blackout block) under the hour's weather. |
| `src/visualization/src/routes/smog/+page.svelte` | `ps.silentFrom` (null), which is reset when the user switches between replay and forecast. |
| `src/visualization/scripts/ensemble-check.js` (new) | Offline check on the stored 2017 episode, explained below. Run it with `node scripts/ensemble-check.js [pollutant level]`. |

I did not change `gaussian.js`, `episode.js`, `trace.js` or anything in `lib/windsim`. The
`/windsim` station chain still falls back to the typical wind, because the LBM needs one wind.
Mentor J said to stop `/windsim` work.

## Why

Both mentors asked for this, in this order. The old last step jumped from the smog wind (80°)
to the typical 240°, a clean south-westerly, at the moment we know least. Mentor T's lid table
showed that a single guessed lid flips the advice. The concept now has two decisions: "missing
lid: ensemble and union" and "silent wind: widening cone, low speed, union". This pass puts both
in code, on the page the pitch uses.

How each input is replaced when it is lost, and where the numbers come from:

| Input lost | Replaced by | Source |
| --- | --- | --- |
| Wind direction, reading *a* min old | Every 10° direction within ±`coneHalfWidth(a)` of the reading | **[measured]** p95 of the direction change at KNMI 344, 2017 episode, hours where either end is calm left out: ±80° at 1 h, 90° at 2 h, 110° at 3 h, 120° at 6 h, 160° at 12 h and 24 h. **[assumed]** 0° at age 0, linear in between, 180° from 48 h. |
| Wind speed, held reading *u* | 0.5, 1 and 2 m/s, *u* and *u* + 2 | **[measured]** the speed changed by at most 2 m/s within 1–2 h, and in 9 of 10 cases by at most 2 m/s at every lag up to 24 h. All three light winds are needed because the concentration is not monotonic in speed: under the 6 h travel limit a plume at 0.5 m/s reaches only 10.8 km, at 2 m/s 43 km. |
| Calm reading, or no reading at all | All 36 directions. With no reading at all, speeds 0.5, 1, 2, 4 and 6 m/s | **[assumed]** |
| Stability class | Every class possible at that hour: A–D with the sun up, D–F with it down, all six in the hour of sunrise or sunset | Pasquill–Turner definitions. **[checked]** all 144 stored episode classes fall inside the set (test). |
| Lid | 100, 150, 200, 300 and 400 m plus the class default | Mentor T, round 1 |

**Correction to my round-1 numbers.** I earlier wrote p90 = 40° at 1 h, 60° at 3 h and 90° at
6 h, and the concept quotes them. The function now in the repo uses nearest rank and leaves out a
pair if either hour is calm. It gives p90 = 50° at 1 h, 50° at 2 h, 80° at 3 h and 90° at 6 h. I
can no longer reproduce the 40°/60° figures and do not know which quantile rule I used then.
**Please quote the new table; the test recomputes it from the file.** The cone now uses p95, not
p90: on the check below the p90 cone missed too much (see the table).

## How I checked it

### Tests

`npm test` in `src/visualization`: **53 pass, 0 fail** (41 before + 12 new).
`npx svelte-check --threshold error`: **0 errors** (9 warnings, all in code I did not write,
the same 9 as before).

New tests in `ensemble.test.js`:

- `cone: the p95 direction change of the stored 2017 episode, recomputed from the file`: the
  constant `PERSISTENCE` equals `directionPersistence(hours, 0.95)` on
  `static/plume/episode-2017-01.json`. The test also records p90 (50/50/80° at 1/2/3 h) and the
  largest change (130/150/180°).
- `cone: 0 at age 0, the table at its rows, linear between, full circle from 48 h, never narrowing`
- `persistence of a made-up series: changes of 10°, 30° and 350° (= 10°), calm pairs left out`
  (worked by hand)
- `cone directions: a 10° grid around the reading, wrapping through north; ±180° is all 36`
- `sun: noon elevation at Rotterdam is 90° − 51.9° + declination` (18.1° on 21 Jan, 61.5° on
  21 Jun, within 1°)
- `classes possible: day A–D at noon, night D–F at midnight, all six in the hour of sunrise`
- `the stored 2017 episode: every hour's class is among the classes possible at that hour`
- `the plausible sets only grow: older reading, lost class, lost lid, calm, no reading`: every
  member at one age is a member at every later age (0 to 5,000 min). The same holds for losing
  the lid, then the class. A fresh reading with all inputs known is exactly one member.
- `envelope: the field is the highest of the members, votes count the members at or above the level`
- `warned stays warned: as the station stays silent the warned sites only grow` (synthetic stack
  and a ring of 36 sites, ages 0 to 48 h)
- `cautious, not typical: 4 h after the station falls silent, the site downwind of the last wind
  is still warned`. This test also confirms the regression it fixes: `resolveWind` in
  `station.js` falls back to 240°, and the site 2 km west of a stack under an 80° wind then gets
  0 votes; under the cone it is warned.
- `real data, Tue 24 Jan 2017 08:00: each input lost keeps every warned site (PM10, 5 µg/m³)`:
  real sources and sites, inputs lost one by one. Warned sites:
  **386 → 386 → 473 → 1,350** (stored lid snapped to the nearest ensemble lid, 100 m → lid lost →
  class lost → wind 1 h old). No site drops at any step.

### Check on the whole 2017 episode (`scripts/ensemble-check.js`)

Per episode hour, the "truth" is the hour's stored wind, class and ERA5 lid. For each case below
the script asks two things. Does the union still flag every site the truth flags ("missed")?
And is the call order any good: of the K sites the truth flags, what share are among the first K
of the blackout ranking (most plausible weathers, then the highest value)? The wind cases keep
the class and lid known so that the cone is tested on its own. **In-sample:** the cone is taken
from the same episode it is checked on, so this is a consistency check, not a validation.

Shipped configuration: p95 cone on the 10° grid, speeds 0.5, 1 and 2 m/s plus *u* and *u* + 2.
"Growth" is how many times larger the union is than the real list.

| Pollutant, level | Input lost | Hours | Members per hour | Site-hours, real inputs | Site-hours, union | Growth | Missed | Missed in stagnant hours | Top-K call order holds |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| PM10 ≥ 5 µg/m³ | lid | 144 | 28 | 3,082 | 15,865 | 5.1× | **0** | 0 of 2,844 | 88.4% |
| PM10 ≥ 5 | lid + class | 144 | 94 | 3,082 | 17,616 | 5.7× | **0** | 0 of 2,844 | 84.3% |
| PM10 ≥ 5 | wind, silent 1 h (±80°) | 143 | 83 | 3,071 | 75,537 | 24.6× | **32 (1.0%)** | 32 of 2,833 | 22.5% |
| PM10 ≥ 5 | wind, silent 3 h (±110°) | 141 | 107 | 3,052 | 98,538 | 32.3× | **45 (1.5%)** | 42 of 2,814 | 19.0% |
| PM10 ≥ 5 | wind, silent 6 h (±120°) | 138 | 115 | 3,037 | 104,996 | 34.6× | **86 (2.8%)** | 86 of 2,799 | 19.6% |
| NOx ≥ 1 µg/m³ | lid | 144 | 28 | 10,388 | 43,991 | 4.2× | **20 (0.2%)** | 1 of 5,297 | 85.9% |
| NOx ≥ 1 | lid + class | 144 | 94 | 10,388 | 47,302 | 4.6× | **6 (0.1%)** | 0 of 5,297 | 85.0% |
| NOx ≥ 1 | wind, silent 1 h (±80°) | 143 | 83 | 10,361 | 106,826 | 10.3× | **39 (0.4%)** | 36 of 5,270 | 44.8% |
| NOx ≥ 1 | wind, silent 3 h (±110°) | 141 | 107 | 10,326 | 132,516 | 12.8× | **125 (1.2%)** | 35 of 5,235 | 37.2% |
| NOx ≥ 1 | wind, silent 6 h (±120°) | 138 | 115 | 10,252 | 140,780 | 13.7× | **84 (0.8%)** | 81 of 5,161 | 37.0% |

The variants I tried on the way, all PM10 ≥ 5 (cone fitted to the same episode). The first
three rows still had the narrower speed set (0.5 m/s, *u*, *u* + 2):

| Wind silent | p90 cone, old speeds | p95 cone, old speeds | Largest change (max) cone, old speeds | p95 cone on a 5° grid, old speeds | **p95, shipped speeds** |
| --- | --- | --- | --- | --- | --- |
| 1 h | 12.3% missed (±50°) | 4.1% (±80°) | 1.0% (±130°) | 3.9% | **1.0%** |
| 3 h | 7.6% (±80°) | 2.2% (±110°) | 0.7% (±180°) | not run | **1.5%** |
| 6 h | 6.9% (±90°) | 5.4% (±120°) | 2.6% (±180°) | not run | **2.8%** |

What the variants say:

- **Losing the lid or the class is handled.** For PM10, 0 site-hours are missed. For NOx, 20 of
  10,388 are missed (0.2%), only 1 of them in a stagnant hour. These are the hours where the
  stored lid falls between two ensemble lids, as expected; see the header of `ensemble.js`.
- **The wind is the hard part.** Speed mattered more than the cone. Adding the 1 and 2 m/s light
  winds took the 1 h misses from 4.1% to 1.0%. A 5° grid instead of 10° barely helped (4.1% to
  3.9%). Even the full circle misses 0.7–2.6% with the old speeds, so the rest of the misses is
  speeds, not directions. **The ensemble does not yet keep every site.** About 1–3% of the
  site-hours that the real inputs warn are not in the union, almost all of them in stagnant hours.
- **The union is no triage.** The union is 25 to 35 times the real list (PM10). Ranking by the
  share of plausible weathers puts only **19–23%** of the real PM10 list in the first K places
  (37–45% for NOx). A random pick from the union would give about 3–4% for PM10. So the ranking is better
  than random, but it is weak. When the lid or class is lost, the call order holds at 84–88%.
- I did not run the lid, class and wind losses together on the whole episode; that is slow
  single-threaded. I did run them together for one hour, in the browser (below).

Unit note: the episode check samples the sites from the 200 m grid by bilinear interpolation, as
the page does.

Before all of this, the very first draft of the cone (p90 ±40/60/90°, and a 1 m/s light wind
only after 75 min) missed **23.8%, 20.1% and 10.3%** of the PM10 site-hours at 1, 3 and 6 h.

### In the browser

I used the team's dev server, which was already running on localhost:5173 (I did not start one),
in the Claude browser pane, page `/smog`, PM10, 5 µg/m³. I set the clock to Tue 24 Jan 05:00,
pressed "Inputs go silent", and moved the clock to 08:00 (3 h of silence). The panel showed:
held wind 310° NW, 3.0 m/s, 3 h old, warn for ±110° (23 directions) at 0.5, 1, 2, 3 and 5 m/s;
class unknown, A–F (it is the sunrise hour); lid unknown, 100–400 m and the class default;
**4,140 plausible weathers**, finished in about 5 s on 8 workers. Result: **1,350 of 1,369
sites** in at least one weather, and the check line read "they warn 386 sites; all are in the
blackout list". The top of the call order: IKC De Driemaster (school, 15% of the weathers), INOVA
basisschool Hoek van Holland (14%), Kinderdagverblijf De Zeebaboe (14%). The map was purple over
the whole computed area. No console errors. On a first try with only 0.5, 3 and 5 m/s, 33 of the
386 were missing; adding the 1 and 2 m/s speeds fixed that hour. I pressed "Inputs back"
afterwards.

**Not checked:** the page with the network really off. The base map is still OpenFreeMap, so
offline the envelope floats on nothing; the mentors asked for that dry run and I did not do it.
Also not checked: a production build (`npm run build`), forecast mode with a blackout, NOx in the
browser, small screens, speed on a slower laptop than this one (14 cores), and any data outside
the January 2017 episode.

## What it means for the demo

There is now a blackout moment on `/smog` itself: press "Inputs go silent" at 05:00 and step the
clock to 08:00. The badges turn from measured to held and unknown, the cone widens, the map fills
in and the call list reorders, in about 5 s. The honest on-stage line is the check: "the real
inputs warn 386 sites; all of them are in our blackout list."

Three things the team must hear before it writes the pitch:

1. **A lost lid is solved.** For PM10 nothing is missed over the whole episode, and the call
   order keeps 84–88% of the real list. This is the strongest blackout result we have and it
   supports the concept's insight directly ("we don't know the lid tonight, so we warn for every
   lid").
2. **A lost wind is only partly solved.** The union keeps 97–99% of the warned site-hours, but it
   grows 25–35 times. After even 1 h of silence at sunrise it covers almost every site (1,350 of
   1,369). "Warn on the union" is honest but is not triage.
3. **The call order is still weak when the wind is lost** (19–23% for PM10). Do not pitch "it
   tells you who to call first" for a silent wind until the ranking improves. Pitch the lid
   result and the "never drops a site" property, with the 1–3% we still miss said out loud.

The concept's line "it warns wider, never less" is true for losing an input. Against reality it
is 97–99% true for the wind. Say it that way.

## What I would do next

1. **A better call order when the wind is lost.** Weight the members by how likely they are
   instead of counting them: the direction change and speed distributions over the age, from the
   same `directionPersistence` data, so that the held reading counts most. Measure it with the
   Top-K column against today's 19–23%. This is the step that turns the union into triage.
2. **Close the last 1–3%:** find which hours and speeds the misses come from (they are almost
   all in stagnant hours), and test a finer speed ladder around 0.5–3 m/s.
3. **Offline dry run:** a production build served on localhost with Wi-Fi off, and an offline
   base style from stored data, coordinated with whoever owns the map. This is the mentors'
   must-fix that is still open.
4. **Speed of the solver:** about 7 ms per member per thread. Sharing the lid-independent work
   between lid members would bring the worst hour (4,140 members) under a second.
5. **Cone out of sample:** recompute `directionPersistence` on a full year of KNMI 344 hours once
   the data scout has stored them.

---

## First pass of round 1 (commit 39541a2), in short

The station fallback chain on `/windsim`: `lib/windsim/station.js` (`resolveWind`: measured up
to 75 min, held up to 3 h, then the typical KNMI 344 wind, 240°, 3.6 m/s, class D, 14.5% of
hours), `StationFeed.svelte` (an offline replay of the real 2017 KNMI 344 hours, with badges),
and 10 tests. The mentors' verdict: clean and honest, but on the wrong page, and the last step
(240°) is not cautious. This pass answers that for `/smog`; `/windsim` is unchanged.
