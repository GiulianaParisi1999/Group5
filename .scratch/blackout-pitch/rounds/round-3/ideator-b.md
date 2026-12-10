# Round 3 · Ideator B (contrarian and edge)

Labels: **[model]** output of the repo's dispersion code, **[measured]** station, register or
reanalysis data, **[assumed]** my reasoning, not checked. Every number below comes from one repo
script, `src/visualization/scripts/voi-sweep.mjs` (new this round), run on the episode file and
the classes as they are in the working tree at 03:30–03:45. No scratch numbers. The summaries
(pooled percentages, bootstrap intervals, the angle split) were read off its `--json` output
with two throw-away readers in my scratchpad. They only sum the JSON; re-running the script
prints the pooled figures itself.

**The short version.** The insight survives and gets stronger. The climax does not. With an
honest heard wind (the previous hour's 260°, scored against the 08:00 hour's 270°), the story
hour's phone page has **3 to 5 right calls of 30**, not 26. Over the episode it is **42–43%**,
not 80%, whatever the weight shape. And the "0 missed" proof was self-scored too. A heard ±20°
cone misses **13%** of the true site-hours once the heard wind is an hour old. The fix is one
mechanic, not a new twist: **widen the list, weight the order.** It brings the misses down to
0.1% and keeps the 42%.

## How I acted on the steering

| Asked | Done |
| --- | --- |
| J, T: re-run with heard 260° for the 08:00 hour, a persistence step, no self-scoring | Done. In every hour the heard wind is the **previous hour's stored wind** (story hour: 260° / 2 m/s for truth 270° / 2 m/s / E). Built with the app's own `plausibleWeather()` (5° grid, `heardSpeeds`, ±max(20°, cone)). The self-scored case is kept, labelled "retired", for reconciliation only. |
| J: right calls in the first 30 (silent, held, heard uniform, heard weighted) at the story hour and over the 72 hours, with a range | Table 1 (story hour) and Table 2 (episode). The range is a 90% bootstrap over the hours, plus the per-hour p10–p90. 71 hours, not 72: the episode's first hour has no previous hour to hear, and the script says so. |
| J: weight shapes 1−Δ/20°, 1−Δ/30°, Gaussian σ 10°; T: uniform, triangle 30°, triangle 45° | All five are in `HEARD_WEIGHTS` (`lib/plume/voi.js`) and in every table (Table 3). |
| J: does 80% / 26-of-30 hold up? | **No.** Section 2. |
| J: hand `valueOfInformation` over as `lib/plume/voi.js` with a test | Done: `src/lib/plume/voi.js` (`pop`, `unionSize`, `valueOfInformation`, `angleBetween`, `HEARD_WEIGHTS`, `callOrder`, `rightCalls`) and `voi.test.js` (6 tests, pass). `scripts/voi.mjs` now imports from it and still re-exports the old names. svelte-check: 0 errors. |
| T: threshold sweep NOx 1/5/10/20, PM10 2/5/10, from a repo script; a stated rule for the stage level | Table 2 and section 3b. I wrote the rule down **before** the sweep ran: *the highest swept level at which the episode-median true list fills the phone page (≥ 30 sites)*. Result: **NOx ≥ 1**. |
| T: re-run the story hour after the class bands | Done. Every run uses C–F at the story hour (no A, no B). The wind engineer's new `possibleClasses()` gives the same `['C','D','E','F']` at 07:00Z (checked). My `--classes=band` rule is the same banding, written independently. |
| J, T: stop new twists | No new twist and no new story. Section 4 is a **correction the numbers force** on the chosen line: the list uses the age-correct cone, the order uses the heard weights. I say plainly where the current line fails. |
| Cross-check | The wind engineer's `scripts/story-hour.js` (written separately this round) gets the same story-hour result: heard list 1,298, right calls 3 (uniform), 5 (tri30), 5 (tri45). That makes two scripts with one answer. |

## 1. The table: right calls in the first 30, honest heard wind

Heard = the previous hour's wind, 15 min old (the app's state at 07:45). Truth = the hour's
stored wind, class and ERA5 lid. "Right" = a site the hour's real weather puts at or above the
level. Classes C–F at the story hour. N = 30 per caller **[assumed]**.

### Table 1 · Story hour, Tue 24 Jan 08:00–09:00 local (truth 270° / 2 m/s / E / lid 40 m → floored 100 m; heard 260° / 2 m/s; held 310° / 3 m/s, 3 h)

| Level | silent list | heard list | true list | VOI: silent ÷ E[list given direction] | silent U / C | held 3 h | **heard U** | **heard tri20 / tri30 / tri45 / gauss10** | oracle (true direction and speed, class and lid unknown) | Prokino rank, heard tri30 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **NOx 1** | 1,357 | 1,298 | 208 | 2.96× | 0 / 0 | 1 | **3** | **5 / 5 / 5 / 5** | 30 | #506 (on the list, not the sheet) |
| NOx 5 | 1,357 | 1,250 | 79 | 4.09× | 0 / 0 | 0 | 3 | 3 / 3 / 3 / 3 | 30 | #253 |
| NOx 10 | 1,357 | 1,187 | **0** | 4.90× | — | — | — | — | — | not flagged |
| NOx 20 | 1,357 | 1,174 | **0** | 6.11× | — | — | — | — | — | not flagged |
| PM10 2 | 1,357 | 1,185 | 541 | 5.27× | 4 / 0 | 0 | 8 | 8 / 11 / 11 / 9 | 30 | #746 |
| PM10 5 | 1,347 | 1,157 | 422 | 8.77× | 5 / 0 | 2 | 4 | 5 / 5 / 5 / 5 | 30 | #758 |
| PM10 10 | 1,083 | 1,049 | 216 | 12.33× | 3 / 1 | 1 | 1 | 2 / 1 / 1 / 2 | 30 | not flagged |

Missed true sites at this hour: 0 in every state (260° is within ±20° of 270°).

Retired, for reconciliation only (heard = the hour's own 270°, fresh, on the app's ensemble):
NOx 1 uniform 5, tri20 30, tri30 13, tri45 8, gauss10 27 of 30. **The round-2 "26 of 30" does
not even reproduce self-scored on the app's ensemble** (13 with tri30). It came from `voi.mjs`'s
10° grid at the exact speed. With the app's ±1 m/s and 5° grid it is 13.

### Table 2 · Episode, 71 stagnant hours (January 2017), the same heard rule

Pooled = right calls ÷ possible calls (min(30, true list) per hour), with a 90% hour-bootstrap.
"Per hour" = right calls of 30 in the hours whose true list is at least 30.

| Level | true list, median (p10–p90) | hours with true ≥ 30 | VOI factor, median (min–max) | silent U | silent C | held 3 h | **heard U** | **heard weighted, 4 shapes** | oracle | heard ±20° misses (true site-hours) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **NOx 1** | **44** (13–208) | 52 | **3.20×** (2.63–3.31) | 18% (15–22) | 14% (9–19) | 23% (18–27) | **42%** (36–50) | **42–43%** (35–50) | 95% | **762 of 5,703 = 13.4%**, in 14 h |
| NOx 5 | 10 (0–44) | 10 | 4.34× (3.68–4.46) | 12% | 5% | 13% | 31% | 32% | 78% | 101 of 1,639 = 6.2%, 8 h |
| NOx 10 | 2 (0–17) | 4 | 5.03× (4.57–5.39) | 16% | 3% | 18% | 42% | 42–43% | 77% | 6 of 720, 2 h |
| NOx 20 | 0 (0–6) | 0 | 6.15× (5.86–10.25) | 18% | 0% | 21% | 70% | 66–73% | 81% | 6 of 122, 2 h |
| PM10 2 | 18 (7–194) | 27 | 5.79× (4.44–6.14) | 21% | 16% | 22% | 41% | 41–43% | 99% | 1,126 of 4,410, 15 h |
| PM10 5 | 14 (4–131) | 19 | 9.32× (7.46–9.98) | 18% | 14% | 17% | 35% | 36–37% | 100% | 861 of 2,995, 17 h |
| PM10 10 | 6 (0–82) | 12 | 12.77× (9.48–13.73) | 17% | 16% | 19% | 29% | 31–33% | 100% | 554 of 1,676, 15 h |

NOx 1, per hour (52 hours with ≥ 30 true sites): silent U median 5 of 30 (p10–p90 0–14), heard
tri30 median 13 (0–30), oracle 30 (28–30). **The direction was the most valuable first input in
71 of 71 hours at all seven levels.**

### Table 3 · Does the weight shape matter? (NOx 1)

| | uniform | tri20 | tri30 | tri45 | gauss10 |
| --- | --- | --- | --- | --- | --- |
| Story hour, heard 260° (of 30) | 3 | 5 | 5 | 5 | 5 |
| Episode, heard = previous hour, ±20° cone | 42% | 42% | 43% | 43% | 43% |
| Episode, heard = previous hour, **age-correct cone ±90°** (section 4) | **31%** | 42% | 42% | 42% | 43% |
| Retired: heard = the hour's own wind (self-scored) | 70% | 83% | 78% | 74% | 81% |

The answer: **the shape barely matters (±1 point); whether there is a shape matters once the
cone is honest** (31% → 42%). The shape only pays off when the heard value is right. Split by
how far the wind turned in the hour (heard vs truth, 56 non-calm hours):

| Turn in the hour | hours | silent U | heard U | heard tri30 | heard gauss10 | oracle |
| --- | --- | --- | --- | --- | --- | --- |
| 0° | 16 | 20% | 73% | 82% | 85% | 98% |
| 10° (the story hour's case) | 9 | 19% | 64% | 63% | 64% | 100% |
| 20° or more | **31** | 15% | 27% | 23% | 21% | 93% |
| previous hour calm | 15 | 23% | 25% | 25% | 25% | 91% |

## 2. Critique: what these numbers kill

1. **"The right thirty" is false at our own hour.** Silent 0 → heard 3 (uniform) or 5 (any
   shape) of 30. Prokino Charlois is #476–#552 on the heard order, so she is not on the phone
   page or page 2. She **is** on the heard list (the broadcast page). A juror who asks "show me
   her on the sheet" gets a no.
2. **26 of 30 and 80% were the heard wind scoring itself.** Honest: 3–5 of 30 at the hour, 42–43%
   over the episode (bootstrap 35–50%). The weighting that was meant to turn 6 into 26 adds 2
   calls at the hour and about 1 point over the episode.
3. **Why, in one physical sentence:** on a stagnant night the plume is a pencil. At 10 km a 10°
   error moves it about 1.7 km sideways (10 km × sin 10° **[arithmetic]**), a whole neighbourhood,
   while σy in class E there is a few hundred metres **[assumed, from the Pasquill–Gifford curves,
   not computed here]**. Any order made from a ±20° cone ranks sites that *many* directions
   reach, mostly close to the stacks. The hour's real plume is one streak. The oracle (exact
   direction, class and lid unknown) gets 30 of 30. **The order needs the direction to about 5°.
   ATIS gives 10°, and the wind turns more than that.**
4. **The proof line "a heard wind missed 0 of 10,778 site-hours" is also self-scored.**
   `ensemble-check.js` sets heard = the hour's own wind, rounded. With the previous hour heard
   15 min ago (Mentor T's case), the ±20° cone misses **762 of 5,703 NOx-1 site-hours (13.4%) in
   14 of 71 hours**. The worst hour is the one just before our story hour: 07:00 local (truth
   260°, heard 310°), with 258 sites missed. **"Warns wider, never less" is broken by the radio
   step as built.** Until it is fixed, this slide line must not go on stage.
5. **The wind turns more than the ±20° cone assumes.** In 31 of 56 non-calm stagnant hours the
   hour's wind is 20° or more from the previous hour's. In 15 more the previous reading was
   calm. The 10-year table already says this (p95 turn ±90° at 1 h, light-wind start). The app's
   heard cone uses the age of the *broadcast* (15 min → ±22.5°). The age that matters is the
   distance to the hour it triages: about 60–75 min.

Where a jury would yawn: a list that goes 1,357 → 1,298 and a sheet with 5 of 30 right. Where
another team would beat us: anyone with a fresh local wind (a port mast, a weather station on a
roof) has the 82–98% rows of Table 3 every hour, while we have the 27% row half the time.

## 3. What survives, and gets stronger

### 3a. The insight: the one number worth fetching is the wind direction

It is the most valuable first input in **71 of 71 hours at all seven levels**. Its value **rises**
with the threshold: NOx 3.2× → 4.3× → 5.0× → 6.2× (levels 1/5/10/20), PM10 5.8× → 9.3× → 12.8×.
So the "3×" is the **conservative end**, not a threshold artefact. Mentor T's worry (at NOx 1 the
silent list covers 99%) holds for the list length, but the factor only grows when the level goes
up. Slide number, unchanged: **1,357 → 424, about 3×** (the episode median, range 2.6–3.3×).

### 3b. The stage level by a rule fixed before the sweep

Rule: *the highest swept level whose episode-median true list fills the phone page (≥ 30 sites)*.
The reason: a right-calls number means nothing if most hours cannot fill 30 calls.

| NOx level | median true list | rule |
| --- | --- | --- |
| 1 | 44 | fills: **chosen** |
| 5 | 10 | does not |
| 10 | 2 | does not (and the story hour has 0 true sites) |

So **NOx ≥ 1 µg/m³ stays, now by a rule.** Say it as "the plume footprint of the port's stacks,
however thin", never as a health level. PM10 passes at no level (median 18 at PM10 2). The rule
that would have avoided NOx ≥ 1 ("the silent list must cover less than 90% of sites") passes at
no NOx level either: the silent list is 1,357 at all four.

### 3c. What the radio is honestly worth

Over the episode, a heard wind one hour old lifts the right calls from **about 1 in 6 (silent,
18%) to about 2 in 5 (42–43%)**: more than double, bootstrap 35–50%. That is real, it is
measured against the hour's own weather, and it survives every weight shape. It is not a
per-hour promise: in an hour after the wind turned 20° or more it is 21–27%.

## 4. The edge: widen the list, weight the order (the mechanic the numbers require)

This is not a new twist. It is what the two-tier sheet should have meant from the start, now
backed by Table 2/3 and the `--age=60` run:

| Heard wind's cone | list (broadcast page) misses, NOx 1 | right calls, heard tri30 | right calls, heard uniform |
| --- | --- | --- | --- |
| ±20° (app today: broadcast age 15 min) | **762 / 5,703 = 13.4%** in 14 h | 43% | 42% |
| **±90° (age to the end of the triaged hour, the 10-year p95 at 1 h)** | **6 / 5,703 = 0.1%** in 1 h | **42%** | 31% |
| held 3 h, no radio (±120°) | 35 / 5,703 = 0.6% | — | 23% |

- **The broadcast page** is the union over the heard reading's *age-correct* cone, the 10-year p95
  at the age of the hour being triaged. It almost never drops a true site (0.1%), at a price:
  the heard list is a median 1,343 of 1,357. The radio does not shorten the list, and we stop
  saying it does.
- **The phone page** is ordered by votes weighted toward the heard value (any shape: tri30 is
  the app's `DEFAULT_SHAPE`). It keeps 42% right calls. Without the weighting, the wide cone
  drops to 31%. So **weighting is necessary, and the shape is a free choice.**
- **Age-aware value of information.** The panel line becomes "Most valuable missing input: a
  fresh wind direction (last heard 45 min ago)". The numbers behind it: a fresh reading is the
  82–85% row of Table 3 when the wind holds, and a one-hour-old reading falls to 21–27% when it
  turns. ATIS repeats continuously. In the blackout the operator re-listens and re-confirms
  before each batch of calls, and the badge shows the age. **[assumed: we have no sub-hour data
  to measure a 15- or 30-minute-old reading. KNMI hourly is the finest we hold. The 0° row
  (82–85%) is the upper bound.]**
- **Graceful degradation, said in one line.** Silent: broadcast page only. Heard but older than
  the hour: broadcast page plus a phone page marked "order from a heard wind, N min old".
  Calm heard: the cone stays full and the phone page is not printed (25% right, the same as
  silent).

**Better than the current line?** As a climax it is less dramatic than "the right thirty". But
"the right thirty" is false at our hour and the "0 missed" line is false once the heard wind is
honest. This version is the only one of the three that is true. **It is better because it is
the only one that survives Mentor T's re-run on stage.**

## 5. Alternatives

No new alternative, as both mentors asked. For the record, the options the team now has for
beat 3d, with my verdict:

1. **Keep the story hour and change the climax to the honest pair** (recommended). Silent: the
   page names the missing number and prints only the broadcast page. Radio: heard 260°, a person
   confirms, the phone page appears, marked with its age. Spoken number: "over the whole
   episode a heard wind more than doubles the calls that reach the right places, from 1 in 6 to
   2 in 5". Prokino: "her nursery is on the broadcast list for Charlois"
   (true at the story hour, every state). Then "and when the wind turns, the page asks again".
2. **Keep "right calls" as the climax at the story hour.** Not possible honestly: 3–5 of 30.
3. **Move the hour to one where the wind held** (Δ 0°: 73–85%). Better numbers, but it is the
   move both mentors dropped. Prokino is flagged by the real weather in only 4 of 72 hours,
   all at 260–270°. **Not better.**
4. **A fresher input (a port mast or a person reading a flag) as the next step**, not in the
   demo: it is the oracle column, 95% right calls. This is the honest "next step" line: the page
   already knows the one number it needs. The next step is a fresher source of it.

## 6. Recommendation

1. **Insight slide, unchanged and stronger:** direction first in 71 of 71 hours at every level,
   about 3× at NOx 1, and more at higher levels. Add the rule line for NOx ≥ 1.
2. **Retire now:** "the right thirty", "26 of 30", "80%", "0 of 10,778 missed with a heard wind",
   and "her nursery is on the sheet". Replace them with: 18% → 42–43% (35–50%) over the episode;
   "on the broadcast list"; misses 0.1% *after* the cone fix (section 4).
3. **Wind engineer (one change, one test):** in `plausibleWeather`, the heard cone for the list
   uses the age to the end of the triaged hour (or `heardHalfWidth(ageMin + 60)`), while the
   call order keeps the weights centred on the heard value. Test: the 07:00-local hour (k = 102,
   truth 260°, heard 310°) must miss 0 sites at NOx 1. Add the persistence case to
   `ensemble-check.js` with these numbers. Mine are 762 → 6 site-hours.
4. **Sentence (for Mentor J, a proposal):** "When the Internet goes down, our AI knows which
   number it is missing, the wind direction, and how old it is. One sentence from the airport
   radio, confirmed by a person, more than doubles the calls that reach the right places, and
   when the wind turns, it asks again."

## 7. Handover

- `src/visualization/src/lib/plume/voi.js`: pure, no Node or browser APIs. `valueOfInformation({
  members, hits, words, inputs, weights })` → `{ now, expected, best }`. Also `callOrder(hits,
  words, sites, w, peak)`, with ties broken by the peak value as in the app's
  `ensemble.js callOrder`, `rightCalls`, `HEARD_WEIGHTS` (5 shapes) and `angleBetween`.
  **Duplication to resolve:** `ensemble.js` now has its own `angleBetween`, `WEIGHT_SHAPES`
  (3 shapes) and `callOrder(env)` from the wind engineer. One home is better: I suggest
  `voi.js` imports `angleBetween` from `ensemble.js`, and the panel uses `WEIGHT_SHAPES`. I did
  not change `ensemble.js` (not mine).
- `src/visualization/src/lib/plume/voi.test.js`: 6 tests (bit counts, VOI on a toy ensemble
  where the direction is worth 4×, weight renormalisation, angle wrap, shape properties, call
  order and tie-break, right calls).
- `src/visualization/scripts/voi-sweep.mjs`: about 3 s per hour on 12 threads. It computes the
  sites only at the grid cells `sample()` reads, for NOx and PM10 in one pass. `--check`
  compares against `gridConcentration` + `sample`: max relative difference 5.9e-8, 0 threshold
  flips on 4 members.
- For the panel's "most valuable missing input", the worker still has to keep the per-member
  hit bitsets (`envelope()` keeps votes and score only).

## 8. Q&A this creates (answers from the script)

- **"Your heard wind is an hour old. How often did the wind turn in that hour?"** By 20° or more
  in 31 of 56 non-calm stagnant hours. That is why the list uses the 10-year 1-hour cone (misses
  0.1%) and the radio only orders the calls.
- **"Does your weighting shape matter?"** No: 42–43% for all four shapes. Weighting at all
  matters: 31% → 42% with the honest cone.
- **"Isn't NOx ≥ 1 cherry-picked?"** It was fixed by a rule stated in advance (the median true
  list must fill a 30-call page). And the direction's value is larger at every higher level.
- **"Is Prokino on the phone page?"** No: #476–#552. She is on the broadcast list for her
  neighbourhood, in every state.

## Open questions for the mentors

1. Mentor J: is "more than doubles, from 1 in 6 to 2 in 5, over the episode" a climax you can
   sell? Or should the climax move to the insight beat (the page names the number it needs) and
   the radio become a quieter step?
2. Mentor T: is "list cone = age to the end of the triaged hour" the right fix, or is
   `heardHalfWidth(15 + 60)` too generous for a reading heard at 07:45 for 08:00–09:00?
3. Both: the 0° row (82–85%) is the upper bound for a fresh reading. Without sub-hour wind data
   we cannot say what a 15-minute-old reading gives. Is "re-listen before each batch" an
   acceptable **[assumed]** operating rule on stage?
4. Mentor T: the episode stores class B for some January hours (k = 59, 220° / 1 m/s / B). Is that
   expected after the regeneration, or should `plume-episode.js --reclass` run again with the
   new bands?

## What I did not check

- Sub-hour wind: every heard reading here is the previous hour's KNMI 10-minute mean, not an ATIS
  2-minute mean. We hold no ATIS recordings. The 4 kt of the clip is 2.06 m/s; I used the
  stored 2 m/s. The engineer used 2.06 and got the same right calls.
- The bootstrap resamples hours independently. Neighbouring hours are correlated, so the true
  interval is wider.
- The climate weights for silent C and the VOI are the same as `voi.mjs` (KNMI and ERA5,
  2015–2024, same month, UTC hour ±1). The class is uniform over the possible classes.
- I did not run the full `npm test` (the 58 s real-data test), the build or the app. Only
  `node --test src/lib/plume/voi.test.js` (6/6) and svelte-check (0 errors).
- σy at 10 km in class E (section 2.3) is quoted, not computed.
- The mean-concentration order (an exploratory variant in the script, labelled as such) does not
  rescue the story hour either (5–7 of 30). I report it and do not recommend it.

## Re-run

From `src/visualization`, with `.cache/plume/` present:

```
node scripts/voi-sweep.mjs --check                 # cell path = gridConcentration + sample
node scripts/voi-sweep.mjs --hours=103             # story hour, ~4 s
node scripts/voi-sweep.mjs                         # 71 stagnant hours, heard 15 min, ~4–12 min
node scripts/voi-sweep.mjs --age=60                # age-correct cone (section 4)
node scripts/voi-sweep.mjs --age=0                 # a fresh heard previous-hour wind: same as 15 min
node --test src/lib/plume/voi.test.js
```
