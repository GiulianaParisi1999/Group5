# Round 2 · Log

Documenter. Commits: participants `766e8a1`, mentors `778be8b`. Sources: the six files in this
folder. I ran no model, test, build or script. I checked one line myself: the four story rows in
`data/plume/episode-2017-01.json` (`05:00Z 310° 2 m/s D 60`, `06:00Z 260° 2 m/s D 50`,
`07:00Z 270° 2 m/s E 40`, `08:00Z 270° 1 m/s F 30`). They match Mentor J's clock finding. I
quote every other number from the file named next to it.

## What each participant did

| Who | Brought (short) | What the mentors found |
| --- | --- | --- |
| **Wind engineer** | **Class fix:** night classes until the sun is 15° up. Regenerated offline. 14 of 144 episode hours changed, and the story hour went **C → E**. **One cone:** 10-year light-wind p95, 90/110/120/140/160/170° at 1/2/3/6/12/24 h. It holds **94.6–98.1%** on 2023 with 2023 left out (`cone-check.js`). **Heard wind on `/smog`:** you paste the ATIS text, it is parsed, a person confirms, and the badge shows "heard". The cone becomes ±20° (5° grid) at ±1 m/s. **Episode:** the heard wind misses **0 of 10,778** NOx site-hours (call order 68.7%) and 0 of 3,250 PM10 (39.6%). New story-hour truth: **NOx 208** (106 nurseries), PM10 422 (227). **64 tests pass**, svelte-check 0 errors. The build ran with `fetch` blocked. | Both mentors re-ran `npm test`: 64/0, 77 s, of which one real-data test takes 58 s. Not done: a served offline run, the map (still OpenFreeMap), the parser fix, a cached hour, print. At 08:00 the heard wind moves the list only **1,350 → 1,239** (PM10). |
| **Data scout** | **DCMR in its own words** (Draaiboek Smog 2024, §2.3). The control room "raadpleegt regelmatig de site van het LML", gets RIVM's message by e-mail, and passes it on by pager, phone and e-mail. **ATIS chain** run with the network denied (`sandbox-exec`): **1.4–2.3 s**. **A confident wrong wind:** six new clips; Whisper heard "two niner zero" as "to niner 0", and the parser returned **90°** (`data/blackout/atis-whisper-cases.json`). **Licence:** the Apple voice may not be used in public. **Sun check:** `scripts/sun-check.js` (a second algorithm, within 0.3°) puts the story hour at **−1.4°**. Stored `knmi344-2017-01.csv`. **Build with the network denied:** exit 0, 25 MB. | Praised by both. Its offline test is a sandbox, not Wi-Fi off. The parser fix is not in the code yet (it is the wind engineer's file). |
| **Ideator A** | Keeps NOx, Charlois and Prokino. **Charlois checked:** the five top sites fall in wijk Charlois (PDOK reverse geocoding). **Clock moved to 07:45**, because the clip's 270° is not audible at 06:30. A timed script: 355 words, **4:26 at 110 wpm**. A print spec for the two-page call sheet, N = 30 **[assumed]**. Every stage number is a slot (S0, S1, P) for a new `story-hour.js`. She spotted herself that the replay check is circular. | Mentor J: the climax ("the list collapses") does not happen at our hour, so rewrite it around right calls. Do not promise Prokino's rank. |
| **Ideator B** | Wrote **`scripts/voi.mjs`**: 72 stagnant hours, NOx ≥ 1, weighted by 10 years of KNMI 344. The **wind direction is the most valuable first input in 72 of 72 hours**: the expected list drops from **1,357 to 424** (410–517), about **3×**. Speed, class or lid known first cut nothing. **Bad news:** at the westerly story hour a heard ±20° wind gives **1,357 → 1,279**. **Twist:** count right calls in the first 30 instead: **0/30** silent, **6/30** heard uniform, **26/30** heard weighted (1 − Δ/30°, **[assumed]**). Over the episode: 14–32% without a heard wind, 69% uniform, 80% weighted. | Both: the most honest analysis so far. But the 26/30 **scores itself**: the heard wind is the true wind, and the weight is assumed and not in the app. Mentor T: NOx ≥ 1 flags 99% of sites, which is partly a threshold artefact. |

## Mentors' scores and confidence

Each item 0–10. Confidence is the chance the entry wins among eleven teams.

| Round | Mentor | Problem | Insight | Solution | Proof | Next step | Blackout | Demo | Sum | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1, first pass | J | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 28 | 0.12 |
| 1, first pass | T | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 28 | 0.12 |
| 1, second pass | J | 7 | 6 | 5 | 6 | 6 | 5 | 4 | 39 | 0.20 |
| 1, second pass | T | 6 | 5 | 5 | 6 | 5 | 5 | 3 | 35 | 0.20 |
| **2** | **J** | **7** | **7** | **5** | **7** | **6** | **6** | **4** | **42** | **0.25** |
| **2** | **T** | **7** | **6** | **6** | **7** | **5** | **6** | **4** | **41** | **0.27** |

**Trend.** Confidence went 0.12 → 0.20 → 0.25 (J) and 0.27 (T). Proof and blackout rose by 1
for both. Insight rose for both (J 7, T 6), on the 72-of-72 VOI number. **Demo readiness is
stuck at 4 for both mentors.** Neither will raise it until someone shows the served page with
the network off and a map that cannot go blank. Mentor T has now asked for this four times,
Mentor J three times.

## Decisions taken this round

Where both mentors agree, I record the decision as the team's working line. Where they differ,
I say so.

1. **Story clock corrected.** The episode file stamps each hour at its start in UTC, and KNMI HH
   is (HH−1)–HH UT. So the app's "Tue 24 Jan, 08:00" hour is **08:00–09:00 local, 270°, class E,
   ERA5 lid 40 m**. At 07:45 local the operator hears the **previous hour: 260°, 2 m/s (≈ 4 kt)**
   (KNMI HH 7, the app's `06:00Z` row) and triages the 08:00 hour with it. Both mentors chose
   this; the 08:30 option is rejected. This also ends the circular replay, because the heard wind
   is no longer the true wind.
2. **Climax under review: "right calls", not "the list collapses".** The list barely moves at the
   westerly 08:00 hour (NOx 1,357 → 1,279; PM10 1,350 → 1,239). The proposed climax is the phone
   page going from a lottery to right calls (B's twist, which Mentor J endorses). It stays
   **pending** until three things are done:
   - It is recomputed with heard 260° against the 270° truth.
   - The weighted heard votes are in the app, with a test.
   - The sensitivity to the weight shape is reported.

   Mentor T keeps the metric but says that 26/30, as computed now, may not stand.
3. **Sentence.** Mentor J's round-2 sentence replaces his round-1 sentence (see `concept.md`).
   The words "the right thirty" depend on decision 2. Ideator A's closing two lines remain the
   candidate last line.
4. **Insight number:** **3× (1,357 → 424, 410–517), the direction first in 72 of 72 hours**
   (`voi.mjs`). Mentor T calls it provisional: it was computed at NOx ≥ 1, and that threshold is
   under review (decision 6).
5. **Pollutant: NOx** (Mentor J: decided). PM10 numbers leave the slides. **386/203 is retired**,
   replaced by 208/106 (NOx). 422/227 (PM10) goes to the ledger only.
6. **Stage threshold open.** Mentor T: no NOx ≥ 1 on stage without a sweep (NOx 1/5/10/20, PM10
   2/5/10) and a rule stated in advance. Mentor J did not raise it. The sweep is an open item.
7. **Classes at low sun narrowed** (Mentor T). `possibleClasses` must work by solar elevation
   band, with no A or B at a January sunrise. After that, the checks are re-run.
8. **Clip:** the Apple-voice clip is out of anything public. A teammate reads the ATIS line
   with **260° / 4 kt**, labelled "read by a team member, not a real broadcast". It is run once
   through the offline chain, and the transcript is kept as the fallback.
9. **Parser:** a direction is accepted only as three digits ending in 0, at most 360. A gust is
   accepted only above the mean speed. The scout's six cases become tests. On stage, show the
   refusal, don't only describe it.
10. **Call sheet:** with a silent wind, print the broadcast page only. The phone page prints only
    after a heard or measured wind. It shows "N = 30 per caller (assumed: 3 min per call)".
11. **Persona and hour kept.** No move to an easterly or southerly night. Stop promising "Prokino
    is number P". Say "her nursery is on the sheet".
12. **Proof on stage:** the episode figures (heard wind: 0 of 10,778 NOx site-hours missed;
    lid + class lost: about 0 missed). The replay check line ("every site the real weather
    flagged is still on the list") stops being proof.
13. **Dropped:** "the list collapses" and every list-size claim for 08:00 (almost everyone →
    a few hundred; 1,350 → 422; 1,340 → 97; 1,340 → 545 → 386); the lid step 188 → 55; ATIS cloud
    → class for tomorrow (Q&A only); the 1-h-old heard case at ±90° as evidence; the 40/60/90°
    and episode cones; 20/66/411; "Prokino 1st or 180th".
14. **Say before they ask:** the model has industrial sources only. Traffic NOx in Charlois is
    the background and is not modelled.

## Steering for round 3

| Who | Do (in this order) | Stop | Expected |
| --- | --- | --- | --- |
| **Wind engineer** | (1) a GeoJSON-only map style (no tiles, glyphs or sprite), then serve `build/` with the network off and run silent → heard on `/smog`, timing each step, with a screenshot; (2) parser fix + six tests; (3) `possibleClasses` by elevation band, then re-run `ensemble-check.js`; (4) `scripts/story-hour.js` (NOx, the 08:00 hour, heard 260°) → `static/plume/story-hour.json`, reconciling or retiring 1,239 / 1,279 / 1,301; add the "previous hour heard 15 min ago" case to `ensemble-check.js`; (5) weighted heard votes with a test; (6) the "most valuable missing input" line; (7) print CSS + button; move the 58 s test out of the default `npm test` | New physics, ATIS cloud class, solver work | Tests green, a dry-run table (step, seconds, what failed), an offline screenshot. J: if (1) is not done, demo readiness stays 4 |
| **Ideator B** | Re-run the story hour with heard 260° vs truth 270°: right calls of 30 (silent, held, heard uniform, heard weighted). Do the same over the episode with the wind heard one hour earlier. Run the threshold sweep. Report the weight-shape sensitivity (uniform, triangle 20/30/45°, Gaussian σ 10°). Hand over `valueOfInformation` as `lib/plume/voi.js` with a test. Re-run after the class bands | New alternatives (the twist is chosen) | One table: story hour and episode, threshold × (silent, heard 260°, truth, right calls of 30), with a range |
| **Data scout** | (1) The direction × speed climatology by month and UTC hour (12 × 24 × 36) in `blackout-store.json`, with its size. (2) CBS wijk outlines and names, simplified and stored, with size. (3) Get the 260° clip recorded by a teammate and run through the chain offline, transcript stored. (4) Check whether KNMI hourly DD is the last-10-minute mean. (5) DCMR staffing per shift, or say that N stays assumed | Catalogue growth, new streams | Those files with their sizes |
| **Ideator A** | Rewrite beats 3d–3e around right calls, with the list count as a quiet side number. Clock at 07:45 with heard 260°. A Q&A line on traffic NOx. Read the script aloud against a stopwatch, under 4:30, ending on the sentence | New slots, channels, personas | A timed script with slots filled from `story-hour.js` and the silent seconds taken from the dry run |
| **Documenter** | Keep one ledger with an "on stage" column and a script path for every number. Draft the five pitch slides with placeholders for `story-hour.js` | Long per-file summaries | A concept a juror gets in 60 s, with no two numbers that contradict each other |

## Observations by the documenter (not decided)

- **Clock detail.** Mentor T says KNMI's hourly DD is the mean of the hour's last 10 minutes.
  He gives this from memory, and the scout will check it. If it holds, HH 7's 260° was measured
  at 07:50–08:00 local, 5–15 minutes after 07:45. It is the closest stored value, not the exact
  broadcast. Say "the reading just before eight", or ask Mentor T whether this matters.
- **Three "0 missed" denominators exist:**
  - 0 of 10,778 NOx site-hours: `ensemble-check.js`, 144 hours, heard = the true wind rounded.
  - 0 of 3,250 PM10 site-hours: the same script.
  - 0 of 5,730 site-hours: `voi.mjs`, 72 stagnant hours, direction-and-speed union.

  Only the first is in the stage ledger.

## Not checked by the documenter

The app, any build or served page, the tests, `voi.mjs`, `ensemble-check.js`, `cone-check.js`,
`sun-check.js`, the sandbox runs, the PDOK look-ups, the draaiboek text, the licence text.
