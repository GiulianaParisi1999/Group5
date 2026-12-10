# Concept · Group 5, AIR × AI, Rotterdam

This is the current version, after round 3. The documenter owns it.

Labels:

- **[model]**: output of our dispersion model. It covers industrial sources only, with assumed
  stack heights. It ranks places; it does not give levels.
- **[measured]**: station, register or reanalysis data.
- **[assumed]**: our own reasoning, not checked.
- **[pending]**: a script or fix still has to produce or confirm this number.
- **[pending the cone fix]**: holds only once the age-correct heard cone is in the app and
  re-run.

Every number below has a script path in the ledger (Proof). A number goes on stage only if the
ledger says "yes". Dead numbers are in the "Retired" table, each with its reason.

**In 60 seconds.**

- In a blackout the DCMR smog control room is staffed but blind.
- Our page runs on one laptop. It knows which number it is missing, the wind direction: in all
  71 stagnant hours this is the input worth most (about 3×).
- It also knows how old its copy of that number is. Without one, it refuses to rank the phone
  calls and prints only the broadcast page by neighbourhood.
- The airport radio gives the direction. Speech-to-text runs offline, refuses a misheard number,
  and a person confirms it. Then the page ranks the calls, stamped with the reading's age.
- Over the episode this more than doubles the calls that reach the right places (18% → 42%),
  and the warning keeps everyone on it **[pending the cone fix]**.

## One sentence

**Working sentence (Mentor J, round 3):** "When the Internet goes down, our AI knows the one
number it is missing, the wind direction, and how old it is. One sentence from the airport
radio, confirmed by a person, more than doubles the calls that reach the right places, and
nobody drops off the warning."

Slide form: *"No Internet. One missing number. Heard on the radio. Twice the right calls; no one
dropped."*

Conditions:

- "More than doubles" rests on the episode figure 18% → 42% **[pending the cone fix: one
  script, one run in the app's code path]**.
- "Nobody drops off the warning" / "no one dropped" may stand only if the app's own check gives
  ≤ 0.1% missed. Otherwise say "6 in 5,703". Never "never".

Last line of beat 3c, if it fits (Ideator A): "…and it never pretends to know more than it
heard."

**Retired sentences:**

- Round 1, first pass: "…which day nurseries to call first … warns wider, never less."
- Round 1, second pass: "…shrinks that list … to the few hundred that matter". False at our hour.
- Round 2 (Mentor J): "…makes them the right thirty". False at our hour: 3–5 of 30, chance level.
- Ideator A's round-3 ending ("…asks for it, and never pretends to know more than it heard"): its
  last clause is kept for beat 3c.

## Problem

In a smog episode the air over Rotterdam stalls under a low lid. The decision that protects small
children (keep them inside, shut the windows, move the walk) is taken early in the morning.

**Who is blind in a blackout.** The DCMR control room (meldkamer) runs the Zuid-Holland smog
protocol around the clock.

- In the Draaiboek Smog 2024 (§2.3) it "volgt de situatie, raadpleegt regelmatig de site van het
  LML". It receives RIVM's smog message by e-mail and passes it on by pager, phone and e-mail
  **[data scout, round 2, sourced]**.
- DCMR's control room is reachable 24/7 **[DCMR peer review 2024, data scout round 3]**. Staffing
  per shift: not found.
- Both inputs (the LML website and the e-mail) need the Internet. In a global blackout the room
  is **staffed, responsible and blind**.
- Its outputs, pager and phone, do not need the Internet. That they keep working in an outage is
  **[assumed]**.

**The hour of the story.**

- **When:** Tue 24 Jan 2017. At **07:55 local** the duty operator (fictional person, real role)
  hears the airport radio and triages the **08:00 hour** (08:00–09:00 local).
  - 07:55 is the working line (round-3 decision 11). It was 07:45 until round 3.
  - The reason: KNMI's DD is the mean of the last 10 minutes of the hour, so the 260° of KNMI HH 7
    is the 06:50–07:00 UT mean **[measured, KNMI header]**.
  - Mentor J still has to confirm the move.
- **Who is helped:** the location manager of **Prokino Charlois KDV**, a fictional person at a
  real register site in wijk **Charlois** (PDOK, round 2; `site-wijk.json` → WK059915, round 3).
- **Where she is on the sheets:** on the **broadcast page for Charlois, in every state** (silent,
  held, heard) **[model, `story-hour.json`]**. She is **not** on the 30-call phone page.
- **Her decision:** children inside, windows shut, the walk after lunch. The advice wording is
  **[assumed]** and not checked with a GGD.

Context only, never next to the model numbers: SO₂ at Geulhaven reached 326 µg/m³ at 13:00 on
21 Jan 2017 **[measured, Luchtmeetnet, via the app README]**.

Said before anyone asks: the page ranks where the port's stacks could reach. Traffic NOx in
Charlois is the background, and we do not model it.

## Insight

**Of everything a blackout takes away, one number is worth fetching first: the wind
direction.**

- It is the most valuable first input in **71 of 71 stagnant hours** of January 2017, **at all
  seven swept levels** (NOx 1/5/10/20 µg/m³, PM10 2/5/10).
- Knowing it cuts the expected warning list by **about 3×** at the stage level (episode median
  3.20×, range 2.63–3.31).
- Its value **rises with the level**:
  - NOx: 3.2× → 4.3× → 5.0× → 6.2×.
  - PM10: 5.8× → 9.3× → 12.8×.

  So the 3× is the conservative end, not a threshold artefact.
- Knowing the speed, the class or the lid first cuts far less (round 2, `voi.mjs`: nothing).

Source: **[model, `src/visualization/scripts/voi-sweep.mjs` with `src/lib/plume/voi.js`,
Ideator B, round 3]**.

- Weights: KNMI 344 and ERA5, same month and UTC hour ±1, 2015–2024. The store's climatology
  matches these weights in 288 of 288 cells (`climatology-check.js`).
- Class weights: uniform over the classes possible at the hour **[assumed]**.

**The stage level, NOx ≥ 1 µg/m³, was chosen by a rule written before the sweep:** the highest
swept level whose episode-median true list fills a 30-call phone page. The median true list is
44 at NOx 1 and 10 at NOx 5. Say it as "the plume footprint of the port's stacks, however thin",
never as a health level.

**What the insight is not.** At a single westerly hour a heard direction barely shortens the
list. The radio's worth is in **who gets called first, on average over the episode**, and in
**keeping the warning complete**. The list length is not where it shows.

## Solution

The `/smog` page (episode triage, source tracing, all client-side) is an **autonomous triage
that knows what it does not know, how old what it knows is, and when to refuse**:

1. **Every lost input is replaced by all its plausible values.** The page warns on the union of
   those weathers. A badge per input shows measured, held, heard or unknown. *Built.*
2. **It names the missing input worth most:** "Most valuable missing input: wind direction (last
   heard N min ago)". It is computed with `voi.js` and the stored climatology; a cached hour is
   allowed if labelled. *To build.*
3. **Without a direction, it refuses to rank.** The silent state prints only the **broadcast
   page, by wijk** (`site-wijk.json`). *To build (print).*
4. **The airport radio supplies the direction.**
   - Speech-to-text runs offline on the laptop (Whisper, native).
   - The parser accepts only three digits ending in 0 (010–360), and a gust only above the mean.
     It refuses "to niner 0". *Built, 6 whisper cases as tests.*
   - A person checks it and confirms. *Built.*
   - The badge turns "heard" and shows the reading's age. *Built.*
5. **Widen the list, weight the order** (round-3 decision; *to build*).
   - The **list** (broadcast page) is the union over the heard reading's cone **aged to the end of
     the hour it triages**: the 10-year p95 at age + 60 min, about ±90–95°. That keeps everyone
     whom the hour's real weather flags (B's run: 6 of 5,703 site-hours missed, 0.1%).
   - The **order** (phone page) is votes weighted toward the heard value. The shape is a free
     choice (tri30 by default, **[assumed]**). The weighting is needed: without it, right calls
     fall from 42% to 31%.
   - Today the app still uses the ±20° cone (±22.5° at 15 min). That cone misses 13–17% over the
     episode.
6. **The phone page** shows the first N, N = 30 per caller **[assumed: 1 caller, 3 min per
   call]**. It is stamped "order from a heard wind, N min old" and prints only after a heard or
   measured wind. *To build.*
7. **Re-listen before each batch of calls** **[assumed operating rule]**. When the wind turns, the
   page asks again.

The AI, said honestly, has three parts:

- a physics ensemble over the unknowns;
- a value-of-information rule that chooses what to fetch;
- offline speech recognition as its ears, with a parser that refuses what it cannot trust.

No LLM writes or decides warnings. The language is "in the plume footprint" and "flagged by k of
M weathers", never a health level.

## Blackout mode

| Question from the brief | Answer | Status |
| --- | --- | --- |
| **What runs locally** | The production build, served on the laptop (localhost). In the browser: plume model, ensemble (Web Worker), triage, tracing, and the tile-free map (our own CBS wijk outlines). Natively on the same laptop: `whisper-cli` with `ggml-large-v3-turbo`, ffmpeg and the parser (`atis-clip.sh run`). | The build runs with `fetch` blocked (exit 0). **Served dry run of `/smog`: 51 requests, all to 127.0.0.1** (engineer, round 3). The first try had a blank map: the server sent the MapLibre `.mjs` worker with the wrong MIME type. **Wi-Fi has never been physically off.** The ATIS chain ran network-denied on synthetic voices in 1.35–1.45 s; it has not run on the teammate's clip, which does not exist yet. |
| **What data is stored** | Already in the app: 94 industrial sources, 19,890 CBS squares, 1,369 sensitive sites, the 2017 episode (classes regenerated), and KNMI 344 2015–2024. `data/plume/blackout-store.json` (235 kB) holds the lid percentiles, the 10-year wind-turn table, the 2023 series and the **direction × speed climatology by month × UTC hour**. `data/blackout/` holds `cbs-wijken-2024.geojson` (211 wijken, 220 kB), `site-wijk.json` (24 kB), `knmi344-2017-01.csv`, `atis-whisper-cases.json` and `atis-pitch-260.txt`. `data/plume/story-hour.json` (35 kB) is the cached demo hour. | The cache is read only by tests: **not wired into the page**, so the page waits 9.0 s (held) and 5.6 s (heard). The cache must be regenerated after the cone fix. The clip text says "time 0645". Change it to 0655 if the 07:55 clock holds. |
| **When sensors or services go silent** | **Wind direction:** every direction in a cone around the last reading, widening with its age. The cone is the 10-year light-wind p95: ±90/110/120/140/160/170° at 1/2/3/6/12/24 h, out of sample 94.6–98.1% on 2023. With no reading, all 36 directions. **Heard wind:** the list cone is aged to the end of the triaged hour (about ±95°), with the order weighted toward the heard value **[pending the cone fix]**. **Speed:** the ladder 0.5/1/2/u/u+2 m/s. **Class:** the classes allowed by the sun's elevation over the hour (C–F at the story hour; 0 misses on 87,696 KNMI hours). **Lid:** 100/150/200/300/400 m plus the class default. Every lid is floored at 100 m, and we say so. **Silent wind:** no phone ranking, broadcast page only. **Airport radio down too:** the page stays in the silent state, and any wind a person reads from any source goes in the same box. | Cone, speed ladder, class bands and heard entry are in code and tested. The age-correct heard cone is **to build**, with the 07:00-local test. **The page still shows the replay's true wind, class and lid in its header during blackout mode** (`SmogControls.svelte` 82–86). This is a must-fix. Forecast mode (Open-Meteo) must fail quietly. |
| **What is client-side** | Everything at run time, with no server logic. Whisper runs natively, outside the browser, and we say so openly. | `/smog` passes the offline style. Still remote: OpenFreeMap as `PlumeMap`'s default and in `MapLibreMap.svelte` and `WindMap.svelte`, used by `/plume`, `/plume3d` and `/windsim`, which are outside the demo. Also `api.open-meteo.com` (forecast mode) and the loaders.gl/Draco and Cesium/3DBAG CDNs (`/plume3d`, out of the demo). |
| **Who still gets helped** | Day nurseries, schools and care homes on the phone page, called by the DCMR control room. Every site in the footprint is on the broadcast page by wijk, for regional radio; this is where Prokino Charlois is. | Phone and pager in an outage: **[assumed]**. DCMR in the NCV emergency network: **[unknown]**. Site phone numbers are not in our data; they come from the room's own list. Paper needs no assumption. |

## Demo plan (five minutes, offline)

**Human-only preparation (no agent can do these):**

1. A teammate records the clip: `atis-clip.sh record 40`, then `run`. Keep the transcript.
2. One full run with **Wi-Fi physically off** on the stage laptop, serving `build/` with the
   server we will really use. Check that it serves `.mjs` as JavaScript.
3. One stopwatch read of the final script.

**Before going on stage:**

1. Build.
2. Serve `build/` on localhost and open `/smog` at the 08:00 hour, with the cached demo hour
   loaded **[to build]**.
3. Turn the Wi-Fi off, visibly.
4. Have both sheets pre-printed from the dry-run build: the broadcast page (silent) and the phone
   page (heard).

**Not rehearsed.** Neither the served offline run with Wi-Fi off nor the clip exists yet. The
times are from Ideator A's machine read at about 103 wpm (4:09–4:13 for the round-3 drafts),
not a human stopwatch. The script is being rewritten on this spine.

| # | What | Runs from | Fallback |
| --- | --- | --- | --- |
| 1 | **Problem.** Five to eight, Tuesday, no Internet. The DCMR room is staffed, responsible and blind. A nursery in Charlois has just opened. | slide | none needed |
| 2 | **Insight.** One missing number: the wind direction. It is worth most in 71 of 71 stagnant hours, about 3×. | slide | none needed |
| 3a | **Silent.** Wi-Fi visibly off. Badges: wind "held 3 h", class and lid "unknown"; **no true weather on screen**. The panel shows "Most valuable missing input: wind direction". The page **refuses to rank** calls and prints the broadcast page by wijk (sheet 1 held up). | `/smog` on localhost + cache **[to build]** | screenshot of the silent state; pre-printed sheet 1 |
| 3b | **Radio.** The teammate's clip: "wind two six zero degrees, four knots", labelled "read by a team member, not a real broadcast". | audio file on the laptop | read the line aloud |
| 3c | **Heard.** The offline transcript appears in about two seconds. The parser shows that it refuses a misheard "to niner 0". The operator confirms 260° / 4 kt. Badge "heard", with its age. "It never pretends to know more than it heard." | native Whisper + panel (built) | stored transcript, said as such |
| 3d | **Ranks.** The phone page appears, stamped with the reading's age and "N = 30 per caller (assumed)" (sheet 2 held up). The list stays wide; nobody drops off the broadcast page **[pending the cone fix]**. Prokino: "on the broadcast page for Charlois". | `/smog` + `story-hour.json` + print **[to build]** | pre-printed sheet 2 |
| 4 | **Proof: "we found our own bug".** Over the episode, a heard wind more than doubles the right calls, **18% → 42%**. Our first radio cone missed 13% of the sites it should have kept; the age-correct cone misses 0.1% **[both pending the cone fix]**. Sheet 2 goes to a juror. Limits said. | slide + paper | the sheet survives a projector failure |
| 5 | **Next step.** One laptop in the DCMR room and one stagnant-night drill this winter with the two sheets. The next source is a fresher direction (a port mast): with the true direction the right calls reach 95%. Close on the sentence. | slide | none needed |

**Why the heard step is not circular:** the radio gives the wind from just before eight (260°,
the 06:50–07:00 UT mean). The page triages the 08:00–09:00 hour, whose stored wind is 270°, and
every score is against that hour.

**Q&A ready (not spoken unless asked):**

- "And at your own hour?" Five of thirty, the first five. This is a westerly that turned ten
  degrees, which is why the page stamps the age and asks again (`story-hour.json`; chance is
  about 4.8).
- "Isn't NOx ≥ 1 cherry-picked?" The level was fixed by a rule written before the sweep, and the
  direction is worth more at every higher level.
- "Does the weight shape matter?" No: 42–43% for every shape. Weighting at all does (31% → 42%).
- "How often did the wind turn in that hour?" By 20° or more in 31 of 56 non-calm stagnant hours.
- Traffic NOx; Whisper is native, not in the browser; thirty calls are an assumption printed on
  the page.

**Pitch deck skeleton (five slides; ledger-"yes" numbers only, each with its script).** It moves
to `src/slides/pitch/` in round 4.

1. **Problem:** "07:55 · Charlois · no Internet · DCMR: staffed, responsible, blind". Source:
   Draaiboek Smog 2024 §2.3; DCMR peer review 2024 (24/7).
2. **Insight:** "One missing number." The wind direction is worth most in **71 of 71** stagnant
   hours, at every level, **about 3×** (`voi-sweep.mjs`). Level NOx ≥ 1 by a stated rule.
3. **Live demo:** silent (refuses; broadcast page) → radio → heard (confirmed, aged) → phone page.
   No number on this slide beyond the badges.
4. **Proof:**
   - Built and on the slide now:
     - 81 tests;
     - 51 requests, all localhost;
     - the cone holds 95% out of sample;
     - the parser refuses "to niner 0";
     - the class bands miss 0 of 87,696 hours.
   - **[pending the cone fix]:** 18% → 42% right calls; 13% → 0.1% missed.
   - Limits: industrial sources only, lid floor 100 m, weighting and N assumed.
5. **Next step:** DCMR control room, one laptop, one drill this winter. A fresher direction
   source: 95% with the true direction. The sentence.

## Proof

What we can show today:

- **81 tests pass in 1.3–1.9 s** in `src/visualization`. The wind engineer ran them, and both
  mentors re-ran them. svelte-check: 0 errors (engineer). The two slow real-data tests run with
  `npm run test:slow` (2 pass, 72 s).
- **The served `/smog` made 51 requests, all to 127.0.0.1**, with the tile-free map, and there
  are two screenshots. Wi-Fi was not physically off.
- The parser refuses "to niner 0" and passes the scout's 6 whisper cases.
- **Two scripts written apart give one answer at the story hour:** `story-hour.js` and
  `voi-sweep.mjs` both give heard list 1,298 and right calls 3 (uniform) and 5 (weighted).
- The team found and retired its own self-scored numbers before the jury did.

**Numbers ledger.**

"Stage" means:

- **yes** = may go on a slide now;
- **backup** = backup slide or Q&A;
- **pending** = waiting for a script or fix;
- **no** = retired (see the Retired table below).

"08:00" is the app's hour 08:00–09:00 local, Tue 24 Jan 2017 (`07:00Z` in the episode file).
"Heard" means the previous hour's wind (260° / 2 m/s at the story hour), scored on the hour's own
weather.

| Number | Meaning | Pollutant, hours | Script | Stage |
| --- | --- | --- | --- | --- |
| **71 of 71 hours, all 7 levels** | the direction is the most valuable first input | NOx 1/5/10/20, PM10 2/5/10; 71 stagnant hours | `scripts/voi-sweep.mjs` | **yes** |
| **about 3×** (median 3.20×, range 2.63–3.31) | expected list, silent ÷ direction known | NOx ≥ 1, 71 h | `voi-sweep.mjs` | **yes** |
| 3.2× → 6.2× (NOx 1 → 20); 5.8× → 12.8× (PM10) | the value rises with the level | 71 h | `voi-sweep.mjs` | backup (answers "threshold artefact?") |
| 1,357 → 424 | the 3× as list sizes | NOx ≥ 1, 72 h, **before the class bands** | `scripts/voi.mjs` (round 2) | backup, until `voi-sweep.mjs` prints the pair with the current classes |
| NOx ≥ 1 by rule; median true list 44 (NOx 1), 10 (NOx 5) | the stage level, from a rule stated in advance | 71 h | `voi-sweep.mjs` | **yes** (as a rule line) |
| **18% → 42–43%** (bootstrap 35–50%) | right calls in the first 30: silent → heard | NOx ≥ 1, 71 h | `voi-sweep.mjs`; to be reproduced by the app's code path | **pending the cone fix** (the proof beat) |
| **6 of 5,703 (0.1%)** vs **762 of 5,703 (13.4%)** | true site-hours missed: age-correct cone vs ±20° cone | NOx ≥ 1, 71 h | `voi-sweep.mjs --age=60` | **pending the cone fix**. Say "0.1% in this episode, at most about 5% by design" |
| 16.9% (282 of 1,670) | the ±20° cone's misses, another sample | NOx ≥ 1, every 6th hour | `ensemble-check.js` 'heard prev' (stride 6) | pending: reconcile with 13.4% via one full 71-h run, then keep one |
| 31% → 42% | right calls without vs with weighting under the wide cone | NOx ≥ 1, 71 h | `voi-sweep.mjs --age=60` | backup |
| 42–43% for all 4 shapes | the weight shape barely matters | NOx ≥ 1, 71 h | `voi-sweep.mjs` | backup |
| **95%** | right calls with the true direction and speed (class and lid unknown) | NOx ≥ 1, 71 h | `voi-sweep.mjs` | **yes** (next-step slide, labelled "true direction known") |
| 31 of 56 hours turned ≥ 20° | why an hour-old reading needs a wide list cone | 56 non-calm stagnant hours | `voi-sweep.mjs` | backup |
| 0 of 208 missed, heard 260° ≠ truth 270° | nothing true dropped at the story hour | NOx ≥ 1, 08:00 | `story-hour.js` → `data/plume/story-hour.json` | pending the re-run (expected to hold: the fix only widens the list) |
| 208 (88 / 106 / 12 / 2) | the 08:00 hour's true list by type | NOx ≥ 1, 08:00 | `story-hour.json` | backup |
| 1,357 silent → 1,298 heard | list sizes at 08:00 | NOx ≥ 1, 08:00 | `story-hour.json` | unspoken side number only; S1 changes after the cone fix |
| R0 0 of 30; R1 3 (uniform) / 5 (weighted) of 30; chance ≈ 4.8 | right calls at the story hour | NOx ≥ 1, 08:00 | `story-hour.json`, `voi-sweep.mjs` | backup (Q&A "and at your own hour?"); R0 only as "not printed, scored afterwards"; re-run after the fix |
| Prokino on the broadcast page, every state | where the persona is | NOx ≥ 1, 08:00 | `story-hour.json` (`person.inTrueList`; list membership) | **yes**, as "on the broadcast page for Charlois". No rank |
| ±90/110/120/140/160/170° at 1/2/3/6/12/24 h; 94.6–98.1% on 2023 | the cone, 10-year light-wind p95, out of sample | KNMI 344 2015–2024 | `blackout-store.js`, `cone-check.js` | **yes** (measured) |
| 0 of 87,696 hours; C–F at the story hour | class bands by solar elevation never exclude our own `pasquill` class | KNMI 344 2015–2024 | `scripts/class-check.js` | backup ("class C at sunrise?") |
| 51 requests, all localhost | served `/smog`, tile-free map | — | engineer's dry run (browser resource log) | **yes**, said as "served, network-free"; not "Wi-Fi off" until a human does it |
| 81 tests | engineering | — | `npm test` | **yes** |
| "to niner 0" → refused | a confident wrong wind, now caught | test clip | `atis.test.js`, `atis-whisper-cases.json` | **yes**, shown |
| about 2 s | ATIS clip to wind, network denied | synthetic voices, 1.35–2.39 s | `atis-clip.sh run` (native) | pending the teammate's clip |
| 9.0 s / 5.6 s | page wait for held / heard | 08:00 | engineer's dry run | internal only; removed by wiring the cache |
| 288 of 288 cells; 1,369 of 1,369 sites in a wijk | stored climatology = VOI weights; every site has a wijk | — | `climatology-check.js`, `cbs-wijken.js` | backup |
| N = 30 per caller | phone capacity | — | none | **yes**, labelled **[assumed: 3 min per call]** |
| 326 µg/m³ SO₂ | it happens here | SO₂, 13:00 21 Jan 2017 | Luchtmeetnet via the app README | yes, context only |
| p10 40 m, median 120 m, p90 372 m | ERA5 lid, low-wind winter nights | lid | `blackout-store.js` | backup, with the 100 m floor said |
| −1.4° sun; sunrise 08:34 local | the story hour is before sunrise | 08:00 | `scripts/sun-check.js` | backup |

**Retired numbers and claims (not to be used anywhere, with the reason):**

| Retired | Reason |
| --- | --- |
| "The right thirty"; 26 of 30; 80%; 69% episode heard uniform | Self-scored: heard = true wind. Honest: 3–5 of 30 at 08:00 (chance level), 42–43% over the episode. 26/30 does not even reproduce self-scored on the app's ensemble (13). |
| R1 ≥ 27 and R1 − R0 ≥ 10 bars | Moot: right calls at 08:00 are not the climax. |
| "A heard wind never dropped a site"; 0 of 10,778; "warns wider, never less" as a general rule | Self-scored (heard = true wind). With the previous hour heard, the ±20° cone misses 13.4–16.9%. It may return as "0.1% in this episode, at most about 5% by design" only after the cone fix. |
| "Her nursery is on the sheet" (phone page); Prokino #37/#11/#63, #506, #552/#554 | She is #500-something; she is on the broadcast page, not the phone page. No rank is ever spoken. |
| "The cone closes to forty degrees" | ±20° is where the weights peak. The list cone after the fix is about ±95°. |
| 1,239 (PM10, browser), 1,279 (`voi.mjs`), 1,300 (heard270), 1,301 (round-2 test) | All heard = truth, and on different grids. The only list sizes are 1,357 → 1,298 from `story-hour.json`, as a side number. |
| The heard270 rows (5/12/13 of 30, 70–83%) | Circular; a reconciliation footnote only. |
| 0 of 3,250 and 39.6% (PM10); 422 / 227 | PM10 is not a stage pollutant. |
| 188 → 55 | The lid step is an all-or-nothing artefact of the lid floor. |
| 14% / 32% (round-2 silent climate-weighted and held turn-weighted right calls, `voi.mjs`) | Replaced by `voi-sweep.mjs` (class bands, 71 h): silent 18% uniform / 14% climate-weighted, held 3 h 23%. |
| 386 / 203; 1,340 → 97; 1,340 → 545 → 386; 20 / 66 / 411; 87% / 97%; 4,140 weathers in 5 s; 1.7 s | Round-1 numbers (class C, uniform weights, old cones, scratch scripts). |
| The mean-concentration order variant | Exploratory, does not rescue the hour (5–7 of 30), not recommended. |

**Limits said out loud:**

- The model is industrial-only, and 6 to 400 times below the stations.
- Hourly timing correlation is r ≈ 0.
- Stack heights are assumed per sector.
- It is a steady-plume screening model with Pasquill–Gifford σy. A light-wind hourly plume
  meanders wider, so our right-calls scoring is harsh on a 10° error. This is a Q&A defence, not
  a rescue (Mentor T).
- Every lid is floored at 100 m, while ERA5 gives 40 m at the story hour.
- The heard reading is a KNMI 10-minute mean, not an ATIS 2-minute mean. We hold no ATIS
  recordings and no sub-hour wind.
- The weighting shape and N = 30 are assumed.
- Airport wind is not port wind.
- NOx ≥ 1 µg/m³ is a near-zero increment, chosen by a rule. It is the footprint, not a health
  level.

## Next step

**Adopter: the DCMR control room**, which runs the province's smog protocol around the clock and
is reachable 24/7 **[sourced]**. With our page, its work does not change; only its input does.
Pager and phone stay its outputs.

First action: keep the page and its stored data on one control-room laptop, and run one
stagnant-night drill this winter with the two sheets.

**The next source is a fresher direction.** The page already knows the one number it needs. With
the true direction (class and lid still unknown) right calls reach 95%, against 42% for an
hour-old heard wind (`voi-sweep.mjs`). A port mast, or a person reading a wind sock on site, goes
in the same box as the radio. This also closes the airport-to-port gap.

Still missing:

- A contact at DCMR, or a sentence from DCMR itself.
- Whether pager and phone work in an outage **[assumed]**.
- Whether DCMR takes part in the NCV **[unknown]**.
- Staffing per shift (not found), so N stays assumed.

## Decisions (round by round)

**Round 1, first pass** (`c9defdc`)

1. Story hour 08:00, Tue 24 Jan 2017; the SO₂ spike as context only.
2. A missing lid becomes a lid ensemble, warned on the union.
3. AI: autonomous triage plus offline ATIS speech-to-text, with a person confirming.
4. Ranking language only, never health levels.
5. Demo from a production build on localhost with the Wi-Fi off; one pre-printed call sheet.
6. Dropped: `/plume3d`, LBM as a section, live LLM warnings, LoRa, EUMETCast, Meteor, AIS,
   "static build" as the answer, noses as sensors, the atlas, flares, NOAA APT, live printing,
   live ATIS reception.

**Round 1, second pass** (`772ed03`)

1. Problem line: the DCMR control room, staffed and blind. Adopter: DCMR.
2. Story: NOx in Charlois, Prokino Charlois KDV.
3. Insight: value of information (the wind direction). The lid result becomes proof and Q&A.
4. Demo reversed: silent → radio → a person confirms → the result → the phone page.
5. One cone: the 10-year light-wind p95. The lid's 100 m floor is kept and said. Speed ladder.
6. Two-tier call sheet. GeoJSON-only map. Only numbers from repo scripts go on slides.
7. Dropped: source throttling (Q&A only), "Prokino 1st or 180th", a demo ending on growth,
   Coastguard VHF, PMTiles, Whisper in the browser.

**Round 2** (`22a89d2`)

1. Story clock corrected: the app's 08:00 hour is 08:00–09:00 local (270°, class E); the operator
   hears the previous hour's 260° and triages the 08:00 hour.
2. Climax moved from list size to right calls in the first 30, pending an honest re-run.
3. NOx decided; PM10 off the slides.
4. Class bands at low sun; parser hardening; the Apple-voice clip out of anything public.
5. A silent wind prints the broadcast page only; "N = 30 per caller (assumed)" is printed.
6. Persona and hour kept; no promise of Prokino's rank.
7. Dropped: "the list collapses" and every list-size claim for 08:00, the lid step, ATIS cloud →
   class, 20/66/411.

**Round 3** (this version)

1. **The right-calls climax at the story hour is dropped.** Honest re-run: 3–5 of 30, chance
   level. "The right thirty", 26/30 and 80% are retired.
2. **New spine:** the AI knows the missing number, how old its copy is, and when to refuse to
   rank. Silent → refuses, broadcast page. Heard → confirmed, aged, ranks. Proof over the
   episode. The wow is the live offline radio chain with Wi-Fi visibly off.
3. **Mechanic: widen the list, weight the order.** The list cone is aged to the end of the
   triaged hour (`coneHalfWidth(ageMin + 60)`, about ±95°). The order is weighted toward the
   heard value. Test: the 07:00-local hour (truth 260°, heard 310°) misses 0.
4. **"Never drops" with a heard wind is retired** until the fix is in the app; afterwards say
   "0.1% in this episode, at most about 5% by design".
5. **Insight frozen:** 71 of 71 hours at every level, about 3×, rising with the level. NOx ≥ 1
   by a rule stated before the sweep.
6. **Sentence:** Mentor J's round-3 sentence.
7. **Hour and persona kept.** Prokino is "on the broadcast page for Charlois, in every state".
8. **The phone page after the radio is kept**, stamped with the age; quote the weighted figure
   with "weighting assumed".
9. **Hide the replay truth in blackout mode** (header wind, class, lid; the truth column).
10. **The list cone on screen is about ±95° after the fix**, not "forty degrees".
11. **Clip 0655 / operator 07:55** (Mentor T). This is the working line; Mentor J to confirm.
12. **One home for `angleBetween`, the weight shapes and `callOrder`**, so the stage cites one R
    and one rank.
13. "Re-listen before each batch" is an **[assumed]** operating rule. Class B at midday is
    expected; no re-class. No ATIS cloud parsing.
14. **Story frozen:** no new persona, channel, input, threshold, twist or hour. The scout's
    catalogue work stops.
15. **Next step adds a fresher direction source** (oracle 95%).
16. **Human-only tasks** (clip, Wi-Fi off, stopwatch) are raised with the team tonight.

## Open issues

**Human-only tasks. No agent can do these; a teammate must own each, named by the team
tonight.**

| Task | Owner | Why it matters |
| --- | --- | --- |
| **Record the clip** (`atis-clip.sh record 40`, then `run`; time 0655 if Mentor J agrees). Keep the transcript and the timings. | **a teammate (to be named), not an agent** | No clip we may play exists. The Apple voice is not allowed in public. |
| **One full run with Wi-Fi physically off** on the stage laptop, serving `build/` with the server we will really use (check that `.mjs` is served as JavaScript). | **a teammate (to be named), not an agent** | Turning Wi-Fi off cuts the agent session. Without this run, Mentor J caps demo readiness at 6. |
| **One stopwatch read** of the final script, with the app and the slides. | **a teammate (to be named), not an agent** | All times so far are a machine voice at about 103 wpm. |

**Agent tasks:**

| Issue | Owner |
| --- | --- |
| **Age-correct heard cone** (list = union over the cone aged to the end of the hour; order weighted toward the heard value; 10° grid outside ±45°), the 07:00-local test, a full 71-h re-run of `ensemble-check.js` 'heard prev', `story-hour.js` re-run, cache regenerated | wind engineer, with Ideator B checking 0.1% / 42% / 31% |
| **Hide the replay's true wind, class and lid in blackout mode** (`SmogControls.svelte` 82–86); hide or label the replay-truth column | wind engineer |
| Reconcile 13.4% vs 16.9% and Prokino #506 vs #554 (one script, one run); one home for `angleBetween`, the weight shapes and `callOrder` | Ideator B and wind engineer |
| Wire `story-hour.json` into `/smog` (no 9.0 s / 5.6 s waits) | wind engineer |
| "Most valuable missing input: wind direction (last heard N min ago)" in the panel, via `voi.js` | wind engineer |
| Print CSS; a button enabled only after a heard or measured wind; the silent broadcast page by wijk (`site-wijk.json`); the phone page with the age and N; both pre-printed from the dry-run build | wind engineer |
| Screenshots of the four demo states | wind engineer |
| Refill the ledger (S1, R0, R1, the 0.1%, the 18% → 42%) from the re-run only | documenter |
| One script on the new spine, with ledger numbers only; Q&A "and at your own hour?" and the KNMI 10-minute line | Ideator A |
| A two-minute checklist for the human at the laptop; a transcript-fallback slide | data scout |
| Pitch deck in `src/slides/pitch/` from the skeleton above | documenter |
| Change `atis-pitch-260.txt` to 0655, if Mentor J agrees to the 07:55 clock | data scout |
| DCMR contact; phones and pager in an outage; NCV | team (open; not for tonight) |
| Should the m4a in `data/blackout/` stay in the repo if it goes public? | team |

## Mentors' steering for the next round

Confidence: **Mentor J 0.27, Mentor T 0.27** (J from 0.25, T flat). Demo readiness: J 5, T 4.

- **Mentor J:**
  - The pitch is now an AI that knows which number it is missing, how old it is, and what it may
    do with it.
  - The wow is the live offline radio chain with Wi-Fi visibly off: rehearsed, and scored
    hardest next round.
  - Must fix: the age-correct cone in the app with the 07:00-local test; one full-episode run;
    hide the true weather; wire the cache and the VOI line; print and the two sheets.
  - The human steps (clip, Wi-Fi off, stopwatch) are raised tonight.
  - A five-slide pitch skeleton with ledger-"yes" numbers only. Freeze the story after round 4.
- **Mentor T:**
  - Freeze the story on what is measured: 71/71; 18% → 42%; 95% with a fresh direction; nothing
    true dropped after the cone fix.
  - Then build the screens and the paper.
  - The radio step as built breaks the no-miss rule: fix the cone first, from the app's code
    path, on all 71 hours.
  - Hide the true wind: it is a demo-killing question.
  - Clip at 0655, operator at 07:55.
  - Name an owner for each human task.
  - Start the pitch deck in `src/slides/pitch/` with every number linked to its script.

Per role: `rounds/round-3/log.md`, "Steering for round 4".
