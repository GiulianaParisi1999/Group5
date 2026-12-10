# Round 2 · Ideator B (contrarian and edge)

Labels: **[model]** output of the repo's dispersion code, **[measured]** station, register or
reanalysis data, **[assumed]** my reasoning, not checked. Every number below comes from one repo
script, `src/visualization/scripts/voi.mjs`, which I wrote this round. There are no scratch
numbers. I read `concept.md`, the round-1 mentor files and log, `ensemble.js`, `gaussian.js`,
`episode.js`, `climate.js`, `blackout-store.js` and Ideator A's round-2 file.

**Scope of every number.** NOx at 1 µg/m³ (the level `ensemble-check.js` uses). The 72 stagnant
hours of the January 2017 episode (`isStagnant`). 1,369 sensitive sites. Industrial sources only,
with stack heights assumed per sector. The episode file and classes are the ones the wind engineer
regenerated **this round** (sun below 15° gives night classes; the story hour is now class E,
not C). The cone is the 10-year light-wind p95 from `blackout-store.json`
(90/110/120/140/160° at 1/2/3/6/12 h). It is now also the table in `ensemble.js`.

## How I acted on the steering

| Asked | Done |
| --- | --- |
| J: weight directions and speeds by the stored climatology, by month and hour | Done from the 10-year KNMI 344 and ERA5 rows in `.cache/plume/`: same month, UTC hour ±1. `blackout-store.json` has **no direction table by month and hour** (only lid by month/hour, turn quantiles and the 2023 series). So the weights come from the cache. Without the cache, the script falls back to the all-year climate in `rotterdam.json` and says so. See ask 3 below. |
| J: weight by the age of the held reading | Done: the 10-year distribution of the signed turn after 3 h from a light-wind start, inside the cone ("turn-weighted"). |
| J: all stagnant hours, chosen pollutant, one slide number with its range | Done: 72 hours, NOx. Slide number in section 2. |
| J/T: the script in the repo | `src/visualization/scripts/voi.mjs`. It runs in about 16 min on 13 worker threads. |
| T: shipped cone, speed ladder, class unknown, fixed classes, ≥ 3 hours | Done: `UNKNOWN_SPEEDS`, `heldSpeeds`, `possibleClasses`, `LIDS` plus the class default, all imported from `ensemble.js`. 72 hours. |
| T: cone weighting and climatology separately | Both are in the held table (section 1c). |
| T: a function for the panel | `valueOfInformation({ members, hits, words, inputs, weights })` is exported from `voi.mjs`. It is pure, with no Node APIs. See the handover in section 5. |
| J: three hardest Q&A on the reversed demo; T: technical attacks re-ranked with "class C at sunrise?" | Section 6. |
| J/T: stop new twists, stop rival speculation and Coastguard VHF | No rival speculation and no VHF. I bring one twist, and it comes **out of the numbers**: change what the climax counts (section 3). The harness asks for one alternative. |

## 1. Critique: the reversed demo breaks at our own story hour

### 1a. The value-of-information table, weighted, over the episode **[model]**

Silent state: no wind reading, class and lid unknown. Expected list size if one input becomes
known. Climate weights: KNMI 344 direction and speed, and the ERA5 lid snapped to the lid ladder,
same month, UTC hour ±1, 2015–2024. The class is weighted uniformly over the classes possible at
that hour **[assumed: we have no class climatology we trust]**.

| 72 stagnant hours, NOx ≥ 1 | median | p10–p90 | min–max |
| --- | --- | --- | --- |
| Silent list (nothing known) | 1,357 | 1,357 | 1,357 |
| E[list] if the **direction** becomes known, climate-weighted | **424** | 413–502 | 410–517 |
| same, uniform over 36 directions (round 1's method) | 327 | 327–393 | 327–393 |
| E[list] if the speed becomes known | 1,357 | 1,357 | 1,357 |
| E[list] if the class becomes known | 1,357 | 1,357 | 1,357 |
| E[list] if the lid becomes known | 1,357 | 1,357 | 1,357 |
| Silent / E[direction], climate-weighted | **3.2×** | 2.7–3.3× | 2.6–3.3× |

The direction is the most valuable first input in **72 of 72 hours**. Learning anything else
first buys nothing at all: with the direction unknown, every other value still reaches 1,357
sites through some direction. Climate weighting makes the figure honest and smaller. Round 1's
uniform weights claimed about 14× at one PM10 hour; the weighted figure is about 3× in NOx. The
reason is that the January light-wind climatology favours the directions that blow over the city.

### 1b. What really happens when the true values arrive (realised) **[model]**

| 72 stagnant hours, NOx ≥ 1 | median | p10–p90 | min–max |
| --- | --- | --- | --- |
| Silent | 1,357 | 1,357 | 1,357 |
| Direction known (exact) | 228 | 181–729 | 82–1,179 |
| Direction and speed known | 188 | 89–642 | 56–1,136 |
| Direction, speed, class known | 165 | 73–451 | 51–958 |
| Direction, speed, lid known (class unknown) | 55 | 14–226 | 7–1,029 |
| Everything known (the hour's real weather) | 44 | 13–208 | 9–787 |
| **Heard** direction ±20° with speed (the app's `HEARD_HALF`) | **451** | 288–1,177 | 159–1,287 |
| Direction ±30° with speed | 571 | 342–1,253 | 175–1,338 |

Real-weather sites missing from the direction-and-speed union: **0 site-hours** in 72 hours, with
the new classes and with the old-rule classes.

Three things a juror or Mentor T will see:

1. **A heard wind is not an exact wind.** The reading's own ±20° uncertainty more than doubles the
   list: a median of 451, against 188 for an exact direction. The demo's "collapse" is the ±20°
   number, not the exact one.
2. **After the direction, the lid is what shrinks the list in reality** (188 → 55). Yet the
   expected value ranks speed as the second input in 60 of 72 hours (lid 5, class 7). The
   January ERA5 climatology expects a higher lid than this episode had. A low lid shrinks the
   list because the model's plume either penetrates the lid fully or not at all, and Mentor T has
   already flagged that as an artefact. **Do not pitch the lid step.**
3. **The story hour is close to the worst hour of the episode for our insight.** See 1c.

### 1c. The story hour: Tue 24 Jan, 07–08 UTC (08:00 local), Prokino Charlois **[model]**

Wind 270° at 2 m/s, class E (was C before the fix), ERA5 lid 40 m (floored to 100 m).

| | Sites | Prokino Charlois KDV |
| --- | --- | --- |
| Silent | 1,357 | on the list |
| Direction known (270°) | 1,167 | |
| Direction and speed known | 1,104 | |
| Heard (270° ±20°, speed known) | 1,279 | |
| Direction, speed, class known | 911 | |
| Everything known (real weather) | 208 (old class C: 169) | flagged |

The planned climax "the list collapses when the radio speaks" goes **from 1,357 to about
1,279** at this hour: 6% shorter. A westerly blows the port's plumes along the whole city, so the
direction rules out little. Charlois is downwind of the port only in these westerly hours: Prokino Charlois KDV is
flagged by the real weather in **4 of the 72** stagnant hours, all with a wind of 260–270°
(`--site`). **The persona and the insight pull against each other.** By list size, the hours that make
the insight shine are the easterly and southerly nights (for example 01-21 21:00 UTC: 1,357 → 82
→ 67, real weather 10), and Prokino is not on those lists.

The held-reading state at the same hour (last reading 3 h old, 310°): the list is still 1,357.
The cone is ±120°, which is nearly everything.

### 1d. Call order: "who to call first" **[model]**

The share of the first 30 calls that go to a site the hour's real weather flags (30 = Ideator A's
phone capacity, **[assumed]**). Pooled over all hours: hits / possible hits.

| Order (72 stagnant hours) | Pooled | Median per hour |
| --- | --- | --- |
| Silent, uniform vote share | 349 / 1,953 = 18% | 3 of 30 |
| Silent, **climate-weighted** vote share | 265 / 1,953 = **14%** | 0 of 30 |
| Held 3 h, uniform in the cone | 440 / 1,891 = 23% | 5 of 30 |
| Held 3 h, **turn-weighted** | 608 / 1,891 = **32%** | 8 of 30 |
| Heard ±20°, uniform (as the app would do it now) | 1,343 / 1,953 = 69% | 21 of 30 |
| Heard ±20°, **weighted toward the heard value** **[assumed shape: 1 − Δ/30°]** | 1,557 / 1,953 = **80%** | 25 of 30 |
| Exact direction and speed | 1,859 / 1,953 = 95% | 30 of 30 |

Mentor J asked whether a weighted order beats round 1's 19–23% for a silent wind. **It does not.**
Climate weighting makes the silent order worse (14%). A turn-weighted held cone gets to 32%, which
is still not a call order. **"Who to call first" stays off the stage for a silent or held wind**,
now with a number behind the rule. With a heard wind the order is useful, but only if the votes
are weighted toward the heard value. At the story hour: uniform ±20° puts **6 of 30** right calls
on the phone page, weighted puts **26 of 30**, and the exact wind 30 of 30. Prokino Charlois ranks
#37, #11 and #63 in those three orders. That #63 under the exact wind shows how fragile a
"Prokino is on page 1" line is.

## 2. The edge, made honest

**Slide number (one, with its range):** *"Of everything a blackout takes away, only one number
changes the list: the wind direction. Knowing it cuts the expected warning list by about three
times, from 1,357 sites to 424 (410–517 over the 72 stagnant hours of January 2017, weighted by
ten years of airport wind). Knowing the lid, the stability or the speed first cuts nothing."*
**[model, `voi.mjs`, NOx ≥ 1]**

Why it is still the edge: it is the one statement about the blackout that our data backs at
**every** hour (72 of 72). It turns "we lost our inputs" into "we know which one to get". And it
is a decision method, not a commodity model. The radio is only the ears.

What it does **not** back: a dramatic list collapse at 08:00 on 24 January. Section 3 is the fix.

## 3. Alternatives and the one twist

1. **Twist (recommended): the climax counts right calls, not sites.** At the story hour the list
   barely moves (1,357 → 1,279), but the phone page changes completely. Before the radio, 0 of
   its 30 calls go to a site the real weather hits (silent and held orders, story hour). After the
   heard wind, weighted toward the heard value, 26 of 30 do. On stage: *"Without the wind, her
   thirty calls are a lottery: none of them is right. One sentence from the radio, and 26 of the
   30 are."* This matches both mentors' rule (call first only with a direction). It survives the
   westerly hour. It hands the juror a sheet that is right. Episode-wide, the weighted heard order
   gets 80% of the first-30 calls right (1,557 of 1,953), against 14–32% without a heard wind. **Better than the current line: yes**, because the current climax fails
   at our own hour. Conditions: the weighting must be in the app (ask 1 below), and the 1 − Δ/30°
   shape is **[assumed]**, not measured.
2. **Alternative: move the story hour** to an hour where the list really collapses (for example
   Mon 23 Jan 08:00 local, 170° at 2 m/s: 1,357 → 285 → 229, real weather 68). **Not better.**
   Prokino Charlois is not flagged then, so the persona and the map check go, and Ideator A's
   fallback rule picks a nursery we have not checked. The phone page is also poor there (heard
   uniform 8/30, weighted 11/30). Record it, do not take it.
3. **Alternative: let the ATIS sentence also give the class** (it carries cloud cover; with the
   wind and the clock that is the Pasquill night table). Realised median 188 → 165 sites; story
   hour 1,104 → 911. **Not better as a story.** Keep it as a Q&A line ("the same sentence also
   fixes the stability"). It needs a cloud parser in `atis.js`, which I did not check.

PM10 cross-check at the story hour, same script: silent 1,350 → direction 619 → direction and
speed 473; real weather 422 (386 in round 1 with class C). Heard weighted 30/30, uniform 17/30.
It is the same picture: the list moves little and the call order moves a lot.

## 4. Recommendation

1. **Keep the insight, change the climax.** Use the slide number of section 2 for the insight
   beat. Demo climax: the phone page goes from 0 of 30 to 26 of 30 right calls. Show the list
   length only as a side counter, without celebrating it.
2. **The wind engineer (ask 1):** weight heard members toward the heard value in the vote share
   (for example 1 − |Δ|/30°, or the error shape the scout can source). Without it, the heard
   phone page at our hour is 6 of 30.
3. **Panel line:** in the silent state "most valuable missing input" is the direction in every
   hour of this episode, so the line is safe. After a heard direction, show the next one honestly
   as "speed" (60/72 hours in expectation), not the lid.
4. **Retire from every slide** "almost everyone → the few hundred that matter" as a list-size
   claim at 08:00 (it is 1,357 → 1,279), and the round-1 "1,340 → 97" (uniform weights, class C).
5. **Proof line, safe:** "a heard wind never dropped a site the real weather flags: 0 of
   5,730 site-hours over 72 stagnant hours" (direction-and-speed union, `voi.mjs`). The ±20° heard
   union contains it too.

## 5. Handover to the wind engineer (panel "most valuable missing input")

- `valueOfInformation({ members, hits, words, inputs, weights })` in `scripts/voi.mjs`. It takes
  members as plain objects, `hits` as a per-member site bitset (`Uint32Array`, members × ⌈sites/32⌉),
  the unknown input keys, and optional weight functions per key. It returns `{ now, expected, best }`.
  Move it to `lib/plume/voi.js` if you adopt it.
- **Needed in the worker:** `envelope()` keeps only votes. VOI needs the per-member hit bitsets.
  For 4,140 members × 1,369 sites that is about 0.7 MB.
- **Needed in the store (ask 3):** a direction climatology by month and UTC hour (12 × 24 × 36
  counts from the same KNMI cache; I did not compute its file size). Without it the app can only
  use the all-year `rotterdam.json` climate bins.

## 6. Q&A: the hardest attacks, with answers from the script

**Mentor J's three, on the reversed demo**

1. **"You just moved the problem to the radio."** No: the page names the one number it needs and
   takes it from **any** source a person confirms: ATIS, a phoned-in port reading, a ship, a look
   at a flag or a chimney plume. Even a rough octant (±20°) cuts the list from 1,357 to a median
   of 451, and ±30° to 571. With no source at all the page still works. It gives the broadcast
   page by area and says plainly that it cannot rank calls (14–32% right in the first 30, so it
   does not pretend).
2. **"Is 386 still too many to call?"** 386 is a retired PM10 number. In NOx the real-weather list
   is a median of 44 sites per stagnant hour (9–787), 208 at our story hour. We never phone the
   list. The phone page is capped at 30 (**[assumed]** capacity) and the rest go to broadcast by
   area. The question that matters is whether the 30 are the right 30: with a heard wind, 80% over the
   episode (weighted), 26 of 30 at our hour.
3. **"Airport wind is not port wind."** True, and we cannot measure the gap offline: there are no
   port masts in our store **[not checked how large the gap is]**. What we can say is what a gap
   costs. A 20° disagreement is exactly the heard ±20° band. It keeps every real-weather site on
   the list (0 missed) and costs list length (188 → 451 median). Port masts as a local feed are
   the next step.

**Mentor T's technical attacks, re-ranked**

1. **"Class C at sunrise?"** It was a bug, now fixed. At 07–08 UTC on 24 Jan the sun was at
   −1.3° at mid-hour (`solarElevation`). The class is now E. Before and after, story hour, NOx:
   the real-weather list is 169 (C) and 208 (E). Episode median 43 and 44, p90 136 and 208. With
   the class unknown, the ensemble already allowed all six classes at that hour, so the union
   was never affected (0 missed, both rules).
2. **"Your heard reading is ±20°: what does that cost?"** Median list 188 → 451. The call order
   holds only if the votes are weighted toward the heard value (69% uniform, 80% weighted).
3. **"Why does the list shrink so much when the lid is known?"** (188 → 55). The model's
   all-or-nothing lid penetration does that. We do not pitch it, and the expected value ranks the
   lid last.
4. **"Is the 10-year cone out of sample?"** Yes. In the episode the true direction 3 h later fell
   outside the p95 cone in 4 of 69 held hours (6%), about what a p95 cone should give.
5. **"Uniform class weights?"** Assumed, and they do not matter first: the class buys nothing
   until the direction is known.

## Open questions for the mentors

1. Mentor J: is "0 of 30 right calls → 26 of 30" a stronger climax than a list counter, given
   that the list barely moves at our hour? Or would you move the hour and lose Charlois?
2. Mentor T: is a triangular heard-error weight (1 − Δ/30°) acceptable as **[assumed]**, or must
   it be sourced (the ATIS 10° rounding and the 2-minute mean against KNMI's hourly DD) before it
   shapes the phone page?
3. Mentor T: is NOx ≥ 1 µg/m³ the right level for the stage? It flags 1,357 of 1,369 sites when
   silent. I did not run other levels.
4. Both: should the climatology by month and hour go into `blackout-store.json` (the data scout
   or the wind engineer), so that the panel uses the same weights as the slide?

## What I did not check

- Only NOx ≥ 1 over all 72 hours. PM10 ≥ 5 only at two hours (79, 103). No other levels.
- The heard members in my script are the 10° grid within ±20° at the exact speed. The app uses
  a 5° grid and the speed ±1 m/s (`HEARD_STEP`, `heardSpeeds`). So my heard lists are a slight
  approximation.
- The climate speed weights are KNMI FH snapped to the ladder; the lid weights are ERA5 snapped
  to the nearest ensemble lid. The class weights are uniform.
- The held state uses the episode's own reading 3 h earlier as "the last reading".
- The 30-call capacity is Ideator A's assumption. The weighted heard shape is mine.
- I did not run the app, the build or `npm test`. `voi.mjs` is outside the svelte-check scope
  (`src/` only), and I did not type-check it.
- The airport-to-port wind gap, and whether ATIS cloud parsing works.

## Re-run

From `src/visualization`, with the download cache present:

```
node scripts/voi.mjs NOx 1                                  # all 72 stagnant hours, ~16 min
node scripts/voi.mjs NOx 1 --hours=103 "--site=Prokino Charlois KDV"
node scripts/voi.mjs PM10 5 --hours=79,103
```
