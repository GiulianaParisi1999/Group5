# Concept · Group 5, AIR × AI, Rotterdam

This is the current version, after round 2. The documenter owns it.

Labels:

- **[model]**: output of our dispersion model. It covers industrial sources only, with assumed
  stack heights. It ranks places; it does not give levels.
- **[measured]**: station, register or reanalysis data.
- **[assumed]**: our own reasoning, not checked.
- **[pending]**: a script still has to produce this number.

Every number below has a script path in the ledger (Proof). A number goes on stage only if the
ledger says "yes".

**In 60 seconds.** In a blackout the DCMR smog control room is staffed but blind. Our page runs
on one laptop. It knows which input it is missing: the wind direction, which is worth about 3×
on the warning list in every stagnant hour. It hears that wind on the airport radio, and a
person confirms it. Then the control room's phone page turns from a lottery into calls that
reach the right places.

## One sentence

**Working sentence (Mentor J, round 2):** "When the Internet goes down, our AI knows which number
it is missing: the wind direction. Without it, a smog control room's thirty phone calls are a
lottery; one sentence from the airport radio, confirmed by a person, makes them the right
thirty."

Slide form: *"No Internet. One missing number. One radio sentence. The right thirty calls."*

"The right thirty" stays **[pending]** until `story-hour.js` gives the right calls with the 260°
heard wind and the weighting in the app (decision 2.2). If that number comes out weak, the last
clause changes, not the start.

**Candidate closing line (Ideator A):** "When the Internet goes down, the room is no longer
blind. It knows which number it is missing, and where to hear it."

**Retired:**

- Round 1 first pass: "…which day nurseries to call first … warns wider, never less."
- Round 1 second pass (Mentor J): "…shrinks that list from almost all of Rijnmond to the few
  hundred that matter." It is false at our own hour.
- Ideator B's round-1 version.

## Problem

In a smog episode the air over Rotterdam stalls under a low lid. The decision that protects small
children (keep them inside, shut the windows, move the walk) is taken early in the morning.

**Who is blind in a blackout.** The DCMR control room (meldkamer) runs the Zuid-Holland smog
protocol around the clock. In the Draaiboek Smog 2024 (§2.3) it "volgt de situatie, raadpleegt
regelmatig de site van het LML". It receives RIVM's smog message by e-mail and passes it on by
pager, phone and e-mail **[data scout, round 2, sourced; not re-read by the documenter]**. Both
inputs (the LML website and the e-mail) need the Internet. In a global blackout the room is
**staffed, responsible and blind**. Its outputs, pager and phone, do not need the Internet. That
they keep working in an outage is **[assumed]**.

**The hour of the story.** Tue 24 Jan 2017, after a stagnant night. At **07:45 local** the duty
operator (fictional person, real role) triages the **08:00 hour** (08:00–09:00 local). The
person helped is the location manager of **Prokino Charlois KDV**: a fictional person at a real
register site, in wijk **Charlois** (checked with PDOK reverse geocoding, Ideator A, round 2).
Her decision: children inside, windows shut, the walk after lunch. The advice wording is
**[assumed]** and not checked with a GGD.

Context only, never next to the model numbers: SO₂ at Geulhaven reached 326 µg/m³ at 13:00 on
21 Jan 2017 **[measured, Luchtmeetnet, via the app README]**.

Said before anyone asks: the page ranks where the port's stacks could reach. Traffic NOx in
Charlois is the background, and we do not model it.

## Insight

**Of everything a blackout takes away, only one number changes the warning list: the wind
direction.** Knowing it cuts the expected list about **3×, from 1,357 sites to 424** (410–517
over the 72 stagnant hours of January 2017, weighted by ten years of airport wind). It is the
most valuable first input in **72 of 72 hours**. Knowing the speed, the stability or the lid
first cuts nothing.

Source: **[model, `src/visualization/scripts/voi.mjs`, Ideator B, NOx ≥ 1 µg/m³]**. The weights
are KNMI 344 and ERA5 for the same month and UTC hour ±1, 2015–2024. The class weights are
uniform **[assumed]**.

**Provisional.**

- Mentor T: at NOx ≥ 1 the silent list covers 99% of sites, so the 3× is partly a threshold
  effect. The number stands on stage only after the threshold sweep fixes the level by a rule
  stated in advance, and after a re-run at that level (open issue).
- The story hour is a westerly, close to the worst hour for this insight. There the heard wind
  barely shortens the list (1,357 → 1,279, heard = true wind). What changes at our hour is **who
  is on the phone page**, not the length of the list.

## Solution

The `/smog` page (episode triage, source tracing, all client-side) becomes an **autonomous
triage that knows what it does not know**:

1. **Every lost input is replaced by all its plausible values.** The page warns on the union of
   those weathers. A badge per input shows its state: measured, held, heard or unknown.
   *Built.*
2. **It names the missing input worth most:** "Most valuable missing input: wind direction". It
   is computed in the app with B's function and the stored climatology by month and hour. After
   a heard direction, the next input is "speed". *To build.*
3. **The airport radio supplies the direction.**
   - Speech-to-text runs offline on the laptop (Whisper, natively).
   - The parser turns the text into a direction and a speed. *Built*, but the parser fix is
     still open.
   - A person checks it and confirms: "I heard this: use it". *Built.*
   - The badge turns to "heard". The cone collapses to ±20° on a 5° grid and the speed to ±1 m/s
     **[assumed uncertainty]**. Class and lid stay unknown.
4. **The call sheet has two tiers.**
   - The **phone page** shows the first N, where N = 30 per caller **[assumed: 1 caller, 3 min
     per call]**. It is ordered by vote share, weighted toward the heard value (1 − Δ/30°,
     **[assumed]**; *to build*). It prints only after a heard or measured wind.
   - The **broadcast page** lists the warned sites by wijk, for regional radio. With a silent
     wind, only this page prints.

   *Print CSS: to build.*

The AI, said honestly, has three parts: a physics ensemble over the unknowns, a
value-of-information rule that chooses what to fetch, and offline speech recognition as its
ears. No LLM writes or decides warnings. The language is "in the plume footprint" and "flagged
by k of M weathers", never a health level.

## Blackout mode

| Question from the brief | Answer | Status |
| --- | --- | --- |
| **What runs locally** | The production build, served on the laptop (localhost). In the browser: plume model, ensemble (Web Worker), triage and tracing. Natively on the same laptop: `whisper-cli` 1.9.2 with `ggml-large-v3-turbo` (1.62 GB) and ffmpeg. The ATIS chain (clip → text → wind) takes **1.4–2.3 s** with the network denied. | `npm run build` succeeds with the network blocked (engineer: `fetch` stubbed; scout: `sandbox-exec`, exit 0, 25 MB, 146 files). Prebuild only copies `data/`; `windsim-fake.js` would fetch 3DBAG if its field were stale. **The served page has never been run with the network off.** |
| **What data is stored** | In the app: 94 industrial sources, 19,890 CBS squares, 1,369 sensitive sites, KNMI 344 climatology 2015–2024, the 2017 episode (classes regenerated). `data/plume/blackout-store.json`: lid percentiles, the 10-year wind-turn table, the 2023 series. `data/blackout/`: `knmi344-2017-01.csv`, `atis-whisper-cases.json`, the clip text. | To add: the direction × speed climatology by month and UTC hour; CBS wijk outlines and names; `static/plume/story-hour.json` (the cached demo hour). |
| **When sensors or services go silent** | **Wind direction:** every direction in a cone around the last reading, widening with its age. The cone is the 10-year light-wind p95: **±90/110/120/140/160/170° at 1/2/3/6/12/24 h**, out of sample 94.6–98.1% on 2023. With no reading, all 36 directions. **Heard wind:** ±20°, ±1 m/s, widening with age but never below ±20°. **Speed:** the ladder 0.5/1/2/u/u+2 m/s. **Class:** every class possible at the hour. **Lid:** 100/150/200/300/400 m plus the class default; every lid is floored at 100 m, and we say so. **Badges** show measured, held, heard and unknown. **A silent wind prints the broadcast page only.** | Cone and heard wind are in code and tested. `possibleClasses` currently allows all six classes at a midwinter sunrise; it is **to narrow** by solar elevation band. Forecast mode (Open-Meteo) must fail quietly. |
| **What is client-side** | Everything at run time, with no server. Whisper runs natively, outside the browser, and we say so openly. | Still remote in the built page: `tiles.openfreemap.org` in all three map components, so **the map is blank offline** until the GeoJSON-only style lands. Also `api.open-meteo.com` (forecast mode) and the loaders.gl/Draco and Cesium/3DBAG CDNs (only `/plume3d`, which is out of the demo). |
| **Who still gets helped** | Day nurseries, schools and care homes on the phone page, called by the DCMR control room. The wider footprint goes by wijk on the broadcast page, for regional radio. | Phone and pager working in an outage: **[assumed]**. DCMR's membership of the NCV emergency network: **[unknown]**. Site phone numbers are not in our data; they come from the room's own list. Paper needs no assumption. |

## Demo plan (five minutes, offline)

**Before going on stage:**

1. Run `npm run build`.
2. Serve `build/` on localhost and open `/smog` at the 08:00 hour, with the cached demo hour
   loaded.
3. Turn the Wi-Fi off.
4. Have one pre-printed phone page from the dry-run build at hand.

**None of the served, offline steps has been tried.** The times are Ideator A's (355 words at
110 wpm, 4:26). The silent seconds are **[assumed]** until the dry run measures them, and beats
3d–3e will be rewritten around right calls.

| # | Time | What | Runs from | Fallback |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:37 | **Problem.** 07:45, Tuesday, no Internet. The DCMR room is staffed, responsible and blind. A nursery in Charlois has just opened. | slide | none needed |
| 2 | 0:37–1:07 | **Insight.** One missing number: the wind direction (3×, 72 of 72 hours). | slide | none needed |
| 3a | 1:07–1:43 | **Silent.** Wi-Fi visibly off. Badges: wind "held 3 h", lid and class "unknown". "Most valuable missing input: wind direction". The phone page cannot be ranked yet, so only the broadcast page prints. The list count is a quiet side number ([S0]). | `/smog` on localhost | screenshot of the silent state |
| 3b | 1:43–2:08 | **Radio.** The teammate's clip: "wind 260 degrees, 4 knots", labelled "read by a team member, not a real broadcast". | audio file on the laptop | read the line aloud |
| 3c | 2:08–2:35 | **Heard.** The offline transcript appears. The parser reads 260° / 4 kt and the operator confirms. Badge "heard"; the cone narrows from ±120° to ±20°. | panel (built) + native Whisper | stored transcript, said as such |
| 3d | 2:35–3:15 | **Right calls.** The phone page appears. Before the radio, [R0] of 30 calls reach a site the hour's real weather flags; after it, [R1] of 30. "Her nursery is on the sheet." The list count changes [S0] → [S1], unremarked. | `/smog` + `story-hour.json`; print button **[to build]** | the pre-printed page |
| 4 | 3:15–3:58 | **Proof.** Page 1 is handed to a juror. Episode numbers with their scripts: a heard wind missed 0 of 10,778 NOx site-hours; losing the lid and class costs about nothing. Limits said. | paper + slide | the sheet survives a projector failure |
| 5 | 3:58–4:26 | **Next step.** One laptop in the DCMR room and one stagnant-night drill with this sheet. Close on the sentence. | slide | none needed |

**Why the heard step is not circular:** the radio gives the reading from just before eight
(260°). The page triages the 08:00 hour, whose true wind is 270°, inside the ±20° band.

**Five pitch slides (skeleton; placeholders are filled only by `story-hour.js`):**

1. **Problem:** "07:45 · Charlois · no Internet · DCMR: staffed, responsible, blind". Source line:
   Draaiboek Smog 2024 §2.3.
2. **Insight:** "One missing number." Wind direction: expected list 1,357 → 424 (about 3×),
   direction first in 72 of 72 hours. Script: `voi.mjs`. *Provisional on the threshold.*
3. **Solution and live demo:** silent → radio (260°) → heard → phone page. Side counter [S0] →
   [S1]. Right calls [R0]/30 → [R1]/30. Prokino on the sheet (page [P_page]).
4. **Proof:**
   - 0 of 10,778 NOx site-hours missed with a heard wind.
   - Lid + class lost: about 0 missed.
   - Cone 95% out of sample.
   - 64 tests.
   - The 290° → 90° failure, and how the parser now refuses it.
   - Limits: industrial sources only, lid floor 100 m, weights assumed.
5. **Next step:** DCMR control room, one laptop, one drill this winter. The sentence.

## Proof

What we can show today:

- **64 tests pass** in `src/visualization` (the wind engineer ran them; both mentors re-ran
  them). svelte-check reports 0 errors.
- `atis-parse.js --test` passes 7/7.
- The heard wind works on `/smog` in a browser, with the network **on** (engineer: 1.6 s,
  1,350 → 1,239 PM10, all 422 true sites kept).
- The build needs no network.

Nothing has been shown with the network off.

**Numbers ledger.** "Stage" means: yes = may go on a slide now; backup = backup slide or Q&A;
pending = waiting for a script or fix; no = retired or never. Hours: "08:00" is the app's hour
08:00–09:00 local, Tue 24 Jan 2017 (`07:00Z` in the episode file).

| Number | Meaning | Pollutant, hour | Script | In repo | Stage |
| --- | --- | --- | --- | --- | --- |
| 3× (1,357 → 424, range 410–517); 72 of 72 hours | value of the wind direction, climate-weighted | NOx ≥ 1, 72 stagnant hours | `scripts/voi.mjs` | yes | **yes, provisional** on the threshold sweep |
| 0 of 10,778 site-hours missed; call order 68.7% | a heard wind (±20°) never drops a truly warned site | NOx ≥ 1, whole episode (144 h); heard = true wind rounded | `scripts/ensemble-check.js` | yes | **yes** (0 missed); 68.7% backup. Pending: the "previous hour heard 15 min ago" case |
| 2 of 10,778 missed (0.0%); call order 84.9% | lid + class lost, wind known | NOx ≥ 1, whole episode | `scripts/ensemble-check.js` | yes | **yes** ("costs about nothing") |
| 0.2–0.4% missed; union 10.9–16.0×; call order 34–43% | wind silent 1–6 h | NOx ≥ 1, whole episode | `scripts/ensemble-check.js` | yes | backup |
| ±90/110/120/140/160/170° at 1/2/3/6/12/24 h; 94.6–98.1% on 2023 | the cone, 10-year light-wind p95, out of sample | wind, KNMI 344 2015–2024 | `scripts/blackout-store.js`, `scripts/cone-check.js` | yes | **yes** (measured) |
| 208 sites | the 08:00 hour's true list | NOx ≥ 1, 08:00 | test "real data … ATIS wind heard" in `ensemble.test.js` | yes | pending `story-hour.js` (threshold open) |
| 106 day nurseries (of the 208) | per type | NOx ≥ 1, 08:00 | wind engineer's scratch count | no | pending `story-hour.js` |
| [S0] silent, [S1] heard 260° | list sizes, side counter only | NOx, 08:00, heard 260° at 07:45 | `scripts/story-hour.js` | **not yet** | pending |
| [R0]/30 → [R1]/30, uniform and weighted | right calls in the first 30 | NOx, 08:00, heard 260° | `scripts/story-hour.js` + weighting in the app | **not yet** | pending (the climax) |
| 0 / 6 / 26 / 30 of 30 | right calls silent / heard uniform / heard weighted / exact | NOx ≥ 1, 08:00, **heard = 270° (self-scoring)** | `scripts/voi.mjs` | yes | **no**: replaced by [R0]/[R1] |
| 14% / 32% / 69% / 80% / 95% | episode right calls in the first 30: silent climate-weighted / held turn-weighted / heard uniform / heard weighted / exact | NOx ≥ 1, 72 h, heard = true | `scripts/voi.mjs` | yes | 14–32% backup (why no phone page under a silent wind); 69/80% pending the persistence re-run |
| 1,357 → 1,279 (NOx); 1,350 → 1,239 (PM10); 1,301 (NOx, test) | heard list at 08:00, heard = 270° | 08:00 | `voi.mjs` (10° grid) / browser / `ensemble.test.js` (5° grid, ±1 m/s) | yes | **no**: to be reconciled or retired by `story-hour.js` |
| #37 / #11 / #63 | Prokino's rank (uniform / weighted / exact) | NOx ≥ 1, 08:00, heard 270° | `scripts/voi.mjs` | yes | **no**: say "on the sheet" |
| 4 of 72 hours | Prokino flagged by the real weather (all at 260–270°) | NOx ≥ 1 | `voi.mjs --site` | yes | backup (honest Q&A) |
| C → E; 14 of 144 hours changed | stability class fix at low sun | episode | `plume-episode.js --reclass`, `climate.test.js` | yes | backup ("class C at sunrise?") |
| −1.4° sun mid-hour; sunrise 08:34 local | story hour is before sunrise | 08:00 | `scripts/sun-check.js` | yes | backup |
| 1.4–2.3 s | ATIS clip to wind, network denied | synthetic clip | scout's `whisper-cli` runs (native) | no (native binary) | yes as "about two seconds", once re-timed with the teammate's clip |
| 290° heard as 90° | a confident wrong wind from Whisper | test clip | `data/blackout/atis-whisper-cases.json` | yes | **yes**, with the parser refusal shown (after the fix) |
| 64 tests | engineering | — | `npm test` | yes | yes |
| p10 40 m, median 120 m, p90 372 m | ERA5 lid, low-wind winter nights | lid | `scripts/blackout-store.js` | yes | backup, with the 100 m floor said |
| N = 30 per caller | phone capacity | — | none | — | yes, labelled **[assumed: 3 min per call]** |
| 326 µg/m³ SO₂ | it happens here | SO₂, 13:00 21 Jan 2017 | Luchtmeetnet via the app README | — | yes, context only |
| 422 / 227 | true list / nurseries | PM10 ≥ 5, 08:00 | test + scratch | partly | **no** (NOx decided) |
| 0 of 3,250; 39.6% | heard wind, PM10 | PM10 ≥ 5, episode | `ensemble-check.js` | yes | **no** (NOx decided) |
| 188 → 55 | lid step after the direction | NOx, 72 h | `voi.mjs` | yes | **no** (all-or-nothing lid artefact) |
| 386 / 203; 1,340 → 97; 1,340 → 545 → 386; 20 / 66 / 411; 87% / 97%; 4,140 weathers in 5 s; 1.7 s | round-1 numbers (class C, uniform weights, old cones, scratch) | — | — | — | **no**: retired |

**Limits said out loud:**

- The model is industrial-only, and 6 to 400 times below the stations.
- Hourly timing correlation is r ≈ 0.
- Stack heights are assumed per sector.
- It is a steady-plume screening model.
- Every lid is floored at 100 m, while ERA5 gives 40 m at the story hour.
- The heard uncertainty (±20°) and the vote weighting are assumed. We hold no ATIS recordings to
  compare with.
- Airport wind is not port wind.
- NOx ≥ 1 µg/m³ is a near-zero increment, so the threshold is under review.

## Next step

**Adopter: the DCMR control room**, which runs the province's smog protocol around the clock
**[data scout, sourced]**. With our page, its work does not change; only its input does. Pager
and phone stay its outputs.

First action: keep the page and its stored data on one control-room laptop, and run one
stagnant-night drill this winter with the call sheet.

Still missing:

- A contact, or a sentence from DCMR itself.
- Whether pager and phone work in an outage **[assumed]**.
- Whether DCMR takes part in the NCV **[unknown]**.
- Staffing per shift: N stays assumed.

Later: port masts as a local wind feed (closing the airport-to-port gap), and a lid source.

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
5. "Warns wider, never less" becomes the rule on the badges, with its qualifier.
6. "Which to call first" only with a known direction.
7. One cone: the 10-year light-wind p95 from `blackout-store.json`.
8. The lid's 100 m floor is kept and said; 40 and 65 m members are dropped.
9. Speed ladder instead of "low speed".
10. Two-tier call sheet.
11. GeoJSON-only map.
12. Only numbers from repo scripts go on slides.
13. Dropped: source throttling (Q&A only), "Prokino 1st or 180th", a demo ending on growth,
    Coastguard VHF, PMTiles, Whisper in the browser.

**Round 2** (this version)

1. **Story clock corrected.** The app's 08:00 hour is 08:00–09:00 local (270°, class E). At
   07:45 the operator hears the previous hour's wind, **260° / 4 kt** (KNMI HH 7), and triages
   the 08:00 hour with it. The demo is no longer circular.
2. **Climax under review.** It moves from list size to **right calls in the first 30**. It stays
   pending until it is recomputed with heard 260°, the weighting is in the app with a test, and
   the weight-shape sensitivity is reported. If the number is weak, the stage gives its range.
3. **Sentence:** Mentor J's round-2 sentence. The round-1 sentences are retired.
4. **Insight number:** 3× (1,357 → 424), 72 of 72 hours, provisional on the threshold.
5. **Pollutant NOx.** PM10 figures leave the slides. 386/203 is retired; NOx 208/106 is in the
   ledger.
6. **Stage threshold open** until a sweep and a stated rule (Mentor T).
7. **Class bands at low sun:** no A or B at a January sunrise.
8. **The Apple-voice clip is out of anything public.** A teammate re-records the line at 260°.
9. **Parser hardening** (three digits ending in 0, at most 360; gust only above the mean); the
   refusal is shown on stage.
10. **A silent wind prints the broadcast page only.** "N = 30 per caller (assumed)" is printed.
11. **Persona and hour kept.** No move to an easterly or southerly night, and no promise of
    Prokino's rank.
12. **The replay check line is no longer proof.** Proof is the episode figures.
13. **Dropped:** "the list collapses" and every list-size claim for 08:00; the lid step 188 → 55;
    ATIS cloud → class (Q&A only); the 1-h-old heard case at ±90° as evidence; 20/66/411.
14. **Traffic NOx** is said up front as not modelled.

## Open issues

| Issue | Owner |
| --- | --- |
| GeoJSON-only map style; serve `build/` with the network off; run silent → heard; time every step; screenshot (asked 3–4 times) | wind engineer |
| ATIS parser fix + the six `atis-whisper-cases.json` cases as tests | wind engineer |
| `possibleClasses` by solar elevation band; re-run `ensemble-check.js` and the story hour | wind engineer |
| `scripts/story-hour.js` (NOx, 08:00, heard 260°) → `static/plume/story-hour.json`. Fills S0, S1, R0, R1 and P; reconciles 1,239 / 1,279 / 1,301 | wind engineer |
| "Previous hour heard 15 min ago" case in `ensemble-check.js` | wind engineer |
| Weighted heard votes in the app, with a test; weight-shape sensitivity (uniform, triangle 20/30/45°, Gaussian σ 10°) | wind engineer (app), Ideator B (sensitivity) |
| Threshold sweep (NOx 1/5/10/20, PM10 2/5/10) and the rule for the stage level | Ideator B and wind engineer |
| `valueOfInformation` as `lib/plume/voi.js`; "most valuable missing input" in the panel | Ideator B, then wind engineer |
| Direction × speed climatology by month and UTC hour in `blackout-store.json` | data scout |
| CBS wijk outlines and names, simplified and stored (base map and broadcast page) | data scout |
| Teammate recording at 260° / 4 kt, run through the chain offline, transcript kept | data scout, with a team member (a person must record it) |
| Is KNMI hourly DD the last-10-minute mean? If so, HH 7 is measured 07:50–08:00 local, just after 07:45: find the wording | data scout, then Ideator A |
| Print CSS and a "Print call sheet" button (enabled only after a heard or measured wind); one pre-printed copy | wind engineer |
| Move the 58 s real-data test out of the default `npm test` | wind engineer |
| Script rewritten around right calls, timed against a stopwatch, under 4:30; Q&A line on traffic NOx | Ideator A |
| DCMR staffing per shift; phones and pager in an outage; NCV | data scout |
| Should the m4a in `data/blackout/` stay in the repo if it goes public? | team |

## Mentors' steering for the next round

Confidence: **Mentor J 0.25, Mentor T 0.27** (from 0.20). Demo readiness is stuck at **4** for
both.

- **Mentor J:** Tell one story: blind control room → one missing number (3×, 72 of 72) → radio
  heard at 07:45 (260°) → the phone page goes from a lottery to the right calls → episode proof
  (0 missed) → DCMR drill. The must-fixes:
  - a real offline run with a map that cannot go blank;
  - the story clock;
  - `story-hour.js` as the single source of stage numbers;
  - weighted votes in the app;
  - the VOI line in the panel;
  - a clip we may play;
  - the parser fix;
  - print.

  Without the offline run, demo readiness stays 4.
- **Mentor T:** "Narrow what our own choices widen." That means class bands at low sun and a
  threshold chosen by rule. Hear 260° and score the 08:00 hour against it, so that whatever
  happens is a real result. "Do not paper over that with a cleverer metric scored against
  itself." For the fourth time: a tile-free map, Wi-Fi off, the served build, timed steps and a
  screenshot.

Per role: `rounds/round-2/log.md`, "Steering for round 3".
