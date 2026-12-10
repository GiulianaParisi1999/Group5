# Concept · Group 5, AIR × AI, Rotterdam

Current version after round 1 (second pass). Owner: documenter. Labels: **[model]** is output of
our dispersion model (industrial sources only, assumed stack heights; it ranks places, it gives
no levels), **[measured]** is station, register or reanalysis data, **[assumed]** is our
reasoning, not checked. **Every story-hour number is on hold until the stability fix** (see
Proof).

## One sentence

**Working sentence (Mentor J, round 1):** "When the Internet goes down, our AI knows which number
it is missing: until the airport radio gives the wind, it warns every nursery that could be
downwind; one sentence from the radio shrinks that list from almost all of Rijnmond to the few
hundred that matter."

Slide form: *"No Internet. One radio sentence. From almost everyone to the few that matter."*
(Numbers go in only after they are re-run in the chosen pollutant.)

**Open choice, decide in round 2:** Ideator B's version: "When the Internet goes down, our AI
still knows which nurseries to call first: it works out which single number it is missing, gets
it from the airport radio, and until then warns everyone who could be downwind."

Retired: the first-pass sentence ("…still knows which day nurseries to call first … it warns
wider, never less"). It over-claims for a silent wind: the code cannot rank who to call first
without the direction. **"Warns wider, never less" is now the rule on the badges**, with its
qualifier: losing the wind keeps 97–99% of the warned site-hours, not 100%.

## Problem

In a smog episode the air over Rotterdam stalls under a low lid. Small children, the elderly and
the sick are at risk, and the decision that protects them (children inside, windows shut, walk
moved) is taken before 08:00.

**Who is blind in a blackout:** the DCMR control room (meldkamer) runs the province's smog
protocol 24/7. But its chain starts with an RIVM e-mail and the LML website. In a global Internet
blackout the room is staffed and responsible, and gets no input **[source: Draaiboek Smog 2024
Zuid-Holland and the GS letter of 28 Jan 2025, read by the data scout; not re-read by the
documenter]**. The computation could still run; the inputs (forecast, sensors) and the outputs
(apps, e-mail) are what fail.

It happens here: SO₂ at Geulhaven reached 326 µg/m³ at 13:00 on 21 Jan 2017 **[measured,
Luchtmeetnet, via `src/visualization/README.md`]**. Context only, never beside the dispersion
numbers.

The hour of the story: **Tue 24 Jan 2017, 08:00**, school run after a stagnant night. The
pollutant and district are **provisional: NOx in Charlois**, with the manager of Prokino
Charlois KDV (fictional person, real register site) as the person helped and the DCMR operator
as the user on stage. Confirmed only after the class fix and a map check of the district.

## Insight

**In a blackout, one number from the radio, the wind direction, is worth more than every other
missing input together.** A narrow plume's direction decides which sites it reaches; lid and
speed mostly scale it (Mentor T: physically sound).

First figures, one hour, PM10, from a scratch script **[model, Ideator B, `voi.mjs` outside the
repo, uniform over 36 directions, class held at C (the wrong class), old cone; not for a slide]**:
from "no wind" (1,340 sites), learning the direction gives an expected 97 sites; the lid, 686; the
speed, 1,150. Realised at that hour: 1,340 → 545 (direction) → 386 (direction and speed).

To become a slide number: re-run from a repo script with the shipped cone, the speed ladder, the
class unknown and fixed, three or more stagnant hours, in the chosen pollutant, weighted by the
cone around the last reading and by the KNMI 344 climatology (round 2, Ideator B).

Supporting proof line, not the headline: **losing the lid costs almost nothing.** Over the whole
2017 episode a lost lid and class miss 0 PM10 site-hours, and the call order keeps 84–88% of the
real list **[model, `ensemble-check.js`, in repo, in-sample, old classes]**.

## Solution

The existing `/smog` page (episode triage, source tracing, forecast mode, all client-side)
becomes an **autonomous triage that knows what it does not know**.

1. Each input it loses (wind, lid, class) is replaced by every value still plausible for it.
   The page warns on the union of those weathers and shows a badge per input: measured, held,
   heard, unknown.
2. It shows which missing input would narrow the list most (**"most valuable missing input:
   wind direction"**).
3. The airport radio supplies that number: offline speech-to-text of the ATIS broadcast, parsed
   to direction and speed, **confirmed by a person** before it enters the model (badge "heard").
4. The list shrinks, and the page prints a two-tier call sheet: a **phone page** (top N; N
   **[assumed]** until the adopter gives a figure) and a **broadcast page** by area.

AI, said honestly: a physics ensemble over the unknowns, a value-of-information rule to choose
what to fetch, offline speech recognition as its ears. No LLM writes or decides warnings.
Language: "ranked first", "in the plume footprint", "flagged by 5 of 6 lids"; never a health
level.

## Blackout mode

| Question from the brief | Answer | Status |
| --- | --- | --- |
| What runs locally | The production build served on the laptop (localhost). Plume model, ensemble (Web Workers), triage and tracing in the browser. Whisper (`whisper-cli`, `large-v3-turbo`, 1.6 GB) natively on the same laptop; the transcript goes to the page through a field a person confirms. | Ensemble on `/smog`: built. Wind entry field: **to build**. Production build of the current code: **not made**. |
| What data is stored | In the app: 94 industrial sources (2024), 19,890 CBS squares, 1,369 sensitive sites, KNMI 344 climatology 2015–2024 (87,696 h), the 2017 episode (144 h). New: `data/plume/blackout-store.json` (100 kB): lid percentiles, the 10-year wind-turn table, the 2023 hourly series; the ATIS clip and its transcript. | Built. Not yet copied into `static/`. Offline base style from stored GeoJSON: **to build**. Cached forecast with its age: **to build**. |
| When sensors or services go silent | **Wind direction:** every 10° direction within a cone around the last reading that widens with its age: the 10-year light-wind p95, 90/110/120/140/160° at 1/2/3/6/12 h (`blackout-store.json`); all 36 directions with no reading. **Speed:** the ladder 0.5/1/2/u/u+2 m/s (a single low speed would shorten the plume under the 6 h travel cap). **Class:** every class possible at that hour. **Lid:** 100/150/200/300/400 m plus the class default; every lid is floored at 100 m in the code, and we say so. A heard ATIS reading collapses the cone to the reading's own uncertainty (±10–20° **[assumed]**). | Ensemble in code with 12 tests. Cone in code is still the episode p95 (80/110/120° at 1/3/6 h): **to replace** with the 10-year table. |
| What is client-side | Everything at run time; no server. Whisper runs natively, outside the browser, said openly. | |
| Who still gets helped | Day nurseries, schools and care homes on the phone page, called by the DCMR control room; the wider footprint by area on the broadcast page, for regional radio and, if the authority chooses, NL-Alert. | Phone, radio and NL-Alert without the Internet: **[assumed]**. Site phone numbers are not in our data. Paper needs no assumption. |

## Demo plan (five minutes, offline)

Before: `npm run build` while online, serve `build/` on localhost, open `/smog`, Wi-Fi off,
blackout state and ensemble for 08:00 precomputed. **None of this has been tried yet.**

| # | Time | What | Runs from | Fallback |
| --- | --- | --- | --- | --- |
| 1 | 0:00–0:45 | Problem: 06:30, Tuesday, no Internet. The DCMR control room is staffed and blind; a nursery in Charlois opens at 07:30. | slide | none needed |
| 2 | 0:45–1:15 | Insight: one missing number is worth more than all the others: the wind direction. | slide | none needed |
| 3a | 1:15–1:35 | Blackout: Wi-Fi visibly off; inputs silent; the list is wide (almost every site); badges "unknown"; panel says "most valuable missing input: wind direction". | `/smog` on localhost | screenshot of the wide state |
| 3b | 1:35–2:00 | Play the labelled synthetic ATIS clip. | audio file on the laptop | read the line aloud |
| 3c | 2:00–2:15 | The transcript appears (made offline by Whisper; precomputed if the live run fails). | native step, text shown | pre-made transcript, said as such |
| 3d | 2:15–2:40 | The operator types the parsed wind and confirms it: badge "heard". | BlackoutPanel field **[to build]** | screenshot of the confirmed state |
| 3e | 2:40–3:15 | The list shrinks; the check line says every real site is still on it; the map colours by vote share. | `/smog` | cached result for the hour; else screenshots |
| 3f | 3:15–3:30 | The phone page is printed from the page. | print CSS **[to build]** | the pre-printed copy |
| 4 | 3:30–4:15 | Proof: hand the phone page to a juror; the numbers with their scripts; limits said. | paper + slide | the sheet survives a projector failure |
| 5 | 4:15–5:00 | Next step: the DCMR control room, one laptop, one drill. | slide | none needed |

Five pitch slides: 1 Problem (the scout's line: staffed and blind) · 2 Insight (value of the
wind direction) · 3 Solution and live demo · 4 Proof · 5 Next step.

## Proof

What we can show today: **53 tests pass** in `src/visualization` (wind engineer; both mentors
re-ran them). `atis-parse.js --test`: 7 of 7 (both mentors re-ran it). The blackout button on
`/smog` works in a browser with the network on (wind engineer). Nothing has been shown offline.

**Numbers ledger.** "On hold" = to recompute after the `pasquill()` low-sun fix (round 2). Only
rows marked "slide: yes" may go on a slide today.

| Number | Meaning | Pollutant, hour | Script | In repo | Status |
| --- | --- | --- | --- | --- | --- |
| 0 site-hours missed; call order 84–88% | a lost lid and class cost almost nothing | PM10 ≥ 5, whole episode | `scripts/ensemble-check.js` | yes | on hold; in-sample |
| 0.2% / 0.1% missed; call order 85–86% | same | NOx ≥ 1, whole episode | `scripts/ensemble-check.js` | yes | on hold |
| 1.0–2.8% missed; list 25–35×; call order 19–23% | a lost wind: union too wide, ranking weak | PM10 ≥ 5, wind silent 1–6 h | `scripts/ensemble-check.js` | yes | on hold; old cone |
| 0.4–1.2% missed; call order 37–45% | same | NOx ≥ 1, wind silent 1–6 h | `scripts/ensemble-check.js` | yes | on hold; old cone |
| 386 → 386 → 473 → 1,350 sites | inputs lost one by one, none dropped | PM10 ≥ 5, 08:00 24 Jan 2017 | `ensemble.test.js` ("real data") | yes | on hold (class C) |
| 1,350 of 1,369 sites, 4,140 weathers, ~5 s | wind 3 h silent at sunrise | PM10 ≥ 5, 08:00 | browser run, `BlackoutPanel` | code yes, run not scripted | on hold |
| 386 sites, 203 day nurseries | the hour's footprint | PM10 ≥ 5, 08:00 | Ideator A / B scratch | no | on hold; leaves the pitch if NOx is chosen |
| 1,340 → 97 expected; 1,340 → 545 → 386 realised | value of information | PM10 ≥ 5, 08:00 | `voi.mjs` (Ideator B) | no | on hold; uniform weights |
| 20 → 66 → 411 calls | sheet size as inputs vanish | NOx, 08:00 | `callsheet/cone/sheet.mjs` (Ideator A) | no | on hold; ±60° cone not shipped |
| 90/110/120/140/160° | 10-year p95 wind turn, light wind, 1/2/3/6/12 h | wind, 2015–2024 | `scripts/blackout-store.js` | yes | slide: yes (measured) |
| p10 40 m, median 120 m, p90 372 m (n = 2,747) | ERA5 lid, low-wind winter nights | lid | `scripts/blackout-store.js` | yes | slide: yes, with the 100 m floor said |
| 1.7 s | ATIS clip to text on the laptop | synthetic clip | `whisper-cli` run by the scout | no (native binary) | slide: yes, if timed again offline |
| 53 tests | engineering | — | `npm test` | yes | slide: yes |
| 326 µg/m³ SO₂ | it happens here | SO₂, 13:00 21 Jan 2017 | Luchtmeetnet via app README | — | slide: yes, context only |

Limits said out loud: the model is industrial-only and 6 to 400 times below the stations; hourly
timing r ≈ 0; stack heights assumed per sector (app README); a steady-plume screening model, not
a forecast of where the smog goes; every lid is floored at 100 m while ERA5 says 20–40 m at the
story hours; the cone check so far is in-sample; with a lost wind 1–3% of warned site-hours are
still missed.

## Next step

Adopter: **the DCMR control room**, which already runs the province's smog protocol 24/7 **[data
scout, sourced]**. First action: keep the page and its stored data on one control-room laptop,
and run one stagnant-night drill with the call sheet. Still to get: DCMR's first action in its
own words, and whether its phones work without the Internet **[assumed]**. Later: port masts as a
local wind feed, a lid source.

## Decisions (round by round)

**Round 1, first pass** (`c9defdc`)

1. Story hour 08:00 Tue 24 Jan 2017; SO₂ spike as context only.
2. Missing lid → lid ensemble and union.
3. AI: autonomous triage plus offline ATIS speech-to-text, a person confirms.
4. Ranking language only, never health levels.
5. Demo from a production build on localhost, Wi-Fi off; one pre-printed call sheet.
6. Dropped: `/plume3d`, LBM as a section, live LLM warnings, LoRa, EUMETCast, Meteor, AIS,
   "static build" as the answer, noses as sensors, the atlas, the flares story, NOAA APT, live
   printing, live ATIS reception.

**Round 1, second pass** (this version)

1. Problem line: the DCMR control room, staffed and blind. Adopter: DCMR.
2. Story: NOx in Charlois, Prokino Charlois KDV (provisional until the class fix and a map check).
3. Insight: value of information (wind direction); the lid result becomes proof and Q&A.
4. Demo reversed: silent → radio → person confirms → list shrinks → phone page printed.
5. Sentence: open choice between Mentor J's and Ideator B's; the first-pass sentence retired;
   "warns wider, never less" moves to the badges, with the 97–99% qualifier.
6. "Which to call first" only with a known direction.
7. Cone: the 10-year light-wind p95 from `blackout-store.json`; the p90 40/60/90° figures are
   removed.
8. Lid: 100 m floor kept and said; 40 and 65 m members dropped (no-ops in the code).
9. Silent speed: the ladder 0.5/1/2/u/u+2 m/s; "low speed" removed.
10. Call sheet in two tiers, capped, printable.
11. Map: GeoJSON-only style, no tiles or glyphs; colour by vote share.
12. Only numbers from repo scripts go on slides.
13. Dropped: source throttling from the five minutes (Q&A only), the lid table as headline,
    "Prokino 1st or 180th", a demo ending on growth, vote-share ranking under a silent wind,
    Coastguard VHF, PMTiles, Whisper in the browser, rival speculation.

## Open issues

| Issue | Owner |
| --- | --- |
| `pasquill()` low-sun fix, classes regenerated offline, every number re-run (before/after) | wind engineer |
| Offline dry run: build, localhost, Wi-Fi off, steps timed, failures written down; does `prebuild` need the network | wind engineer, round 2, right after the class fix |
| 10-year cone in code with a recomputing test; check on the 2023 series | wind engineer |
| Wind entry field ("heard", person confirms) and the cone collapse, with its test | wind engineer |
| GeoJSON-only map style; vote-share colouring | wind engineer |
| Cached ensemble for the demo hour; print CSS for the two-tier sheet | wind engineer |
| Value of information from a repo script, weighted, three or more hours; "most valuable missing input" on the panel | Ideator B, then wind engineer |
| Choose the sentence | team, round 2 |
| NOx/Charlois confirmed (class fix, map check); call sheet from the repo; N for the phone page | Ideator A |
| DCMR first action in its words; phones without the Internet; voice licence or open-voice clip; ATIS chain timed offline; on-disk checklist | data scout |
| Ideator A's and B's scripts moved into `src/visualization/scripts/` | Ideators A and B, with the wind engineer |
| Airport wind (KNMI 344) vs port wind under a stagnant lid | Q&A answer, Ideator B |

## Mentors' steering for the next round

Both mentors at confidence **0.20** (up from 0.12). Demo readiness is the weakest item (J 4, T 3).

- **Mentor J:** one decided story (blind control room → value of information → reversed radio
  demo → proof → DCMR drill); a map that cannot go blank; a real offline dry run with a
  screenshot; the transcript into the page; the value of information computed in the app and
  climatology-weighted; a capped, printable sheet; one persistence table; every stage number
  from a repo script.
- **Mentor T:** fix the stability class first and recompute; one out-of-sample cone; the wind
  entry field with a never-drop test; an offline base style; build and dry run written down; a
  cached demo hour; the claim must match the code ("call first" only with a known direction).

Per role: `rounds/round-1/log.md`, "Steering for round 2".
