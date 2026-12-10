---
theme: default
title: Group 5 · Blackout round ideation
info: |
  The ideation process of Group 5 (AIR × AI, Rotterdam) after the organisers' global Internet
  blackout condition. One section per round. Works offline: no remote fonts, images or scripts.
fonts:
  provider: none
  sans: system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif
  mono: ui-monospace, Menlo, Consolas, monospace
download: false
drawings:
  enabled: false
transition: none
---

# Blackout round · ideation

Group 5 · AIR × AI · Rotterdam

The new condition: the solution must keep working in a global Internet blackout.

Seven agents: Ideator A, Ideator B, data scout, wind engineer, documenter, Mentor J (jury),
Mentor T (technical).

---

# How a round works

1. Participants work in parallel → commit
2. Mentors score on the rubric (0–10) and give a confidence (0–1) → commit
3. Documenter: round log, `concept.md`, this deck → commit

Stop: at least five rounds. Overnight run: rounds go on while it is before 06:10 and at least
40% of the weekly limit is left; then the final pitch is written.

Round 1 ran twice: the overnight gate restarted it. Both passes are below (1a, 1b).

---
layout: section
---

# Round 1 · first pass

---

# Round 1a · what the participants brought

| Who | Contribution |
| --- | --- |
| Ideator A | The hour with a face: Tue 24 Jan 2017, 08:00, school run; 203 day nurseries in the plume footprint (model); a printed call sheet for a juror |
| Ideator B | Two holes: the lid (mixing height) a blackout removes, and no AI; rule "missing input → wider warning, never silence" |
| Data scout | 20 data streams; offline speech-to-text of the airport's ATIS broadcast as the blackout-native AI; NOAA APT is gone (2025) |
| Wind engineer | Station fallback chain measured → held → typical, with badges; 10 new tests, 41 pass; on `/windsim` |

---

# Round 1a · the lid test (Mentor T)

NOx, 1 µg/m³, sector switched off in the 72 stagnant hours, person-hours avoided (model):

| Sector off | Stored lid | No lid (class defaults) | Lid 100 m |
| --- | --- | --- | --- |
| energy (150 m) | 0% | 14% | 0% |
| logistics (15 m) | 24% | 3% | 34% |

Without the lid the advice flips. A fixed 100 m lid misses 35% of the stored NOx site-hours.

**Decision: lid ensemble, warn on the union.**

<small>Scratch script on the repo's `episode.js`, not in the repo.</small>

---

# Round 1a · mentors' scores

| Mentor | Problem | Insight | Solution | Proof | Next step | Blackout | Demo | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| J (jury) | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 0.12 |
| T (technical) | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 0.12 |

Confidence trend: R1 J 0.12 · T 0.12

Weakest: no adopter, nothing shown offline.

---

# Round 1a · decisions

- **Sentence:** "When the Internet goes down, Rotterdam still knows which day nurseries to call
  first: our AI listens to the airport radio for the wind, and when even that goes silent, it
  warns wider, never less."
- **Story:** the 08:00 school-run hour; the SO₂ spike as context only
- **Blackout:** missing lid → ensemble; silent wind → widening cone; union, never fewer sites
- **AI:** autonomous triage + offline ATIS speech-to-text (labelled clip)
- **Demo:** production build on localhost, Wi-Fi off, one pre-printed call sheet
- **Dropped:** `/plume3d`, LBM as a section, live LLM warnings, LoRa, the atlas, noses, flares

---

# Round 1a · steering

| Who | Next |
| --- | --- |
| Ideator A | Timed 5-minute script, call sheet from a run in the repo |
| Ideator B | Top-3 jury attacks with answers; demo failure points |
| Data scout | One adopter with source, ATIS sample and night operation, map extract size |
| Wind engineer | Lid ensemble + cone + monotonic tests on `/smog`; cached forecast; offline build check |
| Documenter | One-page concept, numbers list, demo runbook, pitch skeleton |

Open: offline base map, ATIS at night, adopter, figures from scripts not in the repo.

---
layout: section
---

# Round 1 · second pass

The overnight gate restarted the round; the team answered the first-pass steering.

---

# Round 1b · what the participants brought

| Who | Contribution |
| --- | --- |
| Data scout | **Adopter, sourced:** the DCMR control room runs the smog protocol 24/7, but its chain starts with an RIVM e-mail and a website: in a blackout it is staffed and blind. ATIS clip (synthetic, labelled) → Whisper on the laptop in 1.7 s → parser (7/7). A 10-year offline store (`blackout-store.json`). |
| Wind engineer | Ensemble on `/smog`: cone, speed ladder, every possible class, five lids; badges; 53 tests pass. Whole episode: a lost lid misses 0 PM10 site-hours; a lost wind misses 1–3% and the list grows 25–35×. |
| Ideator A | NOx in Charlois; persona at Prokino Charlois KDV; phone and broadcast tiers; a timed script |
| Ideator B | "Warns wider" ends at everyone; "low speed" drops far sites. The edge: **value of information**: the wind direction is the missing number worth most. Reverse the demo. |

<small>All dispersion numbers: model, industrial sources only, on hold until the stability fix.</small>

---

# Round 1b · the turn of the round

Wind silent 3 h at 08:00 (PM10, browser run): **1,350 of 1,369** sites warned. Honest, but no
triage.

If one input becomes known (one hour, PM10, uniform weights, scratch script):

| Learn… | Expected list |
| --- | --- |
| nothing | 1,340 |
| the speed | 1,150 |
| the lid | 686 |
| **the wind direction** | **97** |

**So the demo runs backwards:** start silent, the radio gives the direction, the list shrinks.

<small>Ideator B, `voi.mjs`, not in the repo; class held at C (wrong class). Not a slide number yet.</small>

---

# Round 1b · two physics findings (Mentor T)

1. **Wrong class at sunrise.** `pasquill()` treats any radiation > 0 as day: 08:00 on 24 Jan is
   class C, 09:00–10:00 class B, under a 20–40 m ERA5 lid. Fix with solar elevation; re-run
   every story-hour number.
2. **Lids below 100 m do nothing.** The code floors every lid at 100 m. Keep the floor, say it
   out loud, drop the 40 and 65 m members.

---

# Round 1b · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 0.12 |
| 1a | T | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 0.12 |
| **1b** | **J** | **7** | **6** | **5** | **6** | **6** | **5** | **4** | **0.20** |
| **1b** | **T** | **6** | **5** | **5** | **6** | **5** | **5** | **3** | **0.20** |

Confidence trend: 0.12 → **0.20** (both). Biggest gain: next step (sourced adopter).
Weakest: demo readiness: nothing shown offline, map tiles remote, no way for the radio wind into
the page.

---

# Round 1b · decisions

- **Problem:** the DCMR control room, staffed and blind. **Adopter:** DCMR.
- **Story:** NOx in Charlois, 08:00 Tue 24 Jan 2017 (provisional until the class fix)
- **Insight:** the wind direction is the one number worth most; the lid result is proof and Q&A
- **Demo:** silent → ATIS clip → transcript → person confirms the wind → list shrinks → phone
  page printed
- **Sentence:** open choice, Mentor J's or Ideator B's; "warns wider, never less" becomes the
  badge rule (97–99% kept when the wind is lost)
- **Cone:** 10-year light-wind p95 (90/110/120/140/160° at 1/2/3/6/12 h); 40/60/90° removed
- **Lid:** 100 m floor kept and said. **Speed:** ladder 0.5/1/2/u/u+2 m/s, not "low speed".
- **Map:** our own GeoJSON only. **Numbers:** only from scripts in the repo.
- **Dropped:** source throttling (Q&A only), "1st or 180th", a demo ending on growth, Coastguard
  VHF, PMTiles, Whisper in the browser

---

# Round 1b · steering for round 2

| Who | Next |
| --- | --- |
| Wind engineer | Class fix and re-run; 10-year cone; wind entry field ("heard"); GeoJSON map; **offline dry run, written down**; cached demo hour; print CSS |
| Ideator B | Value of information from a repo script: weighted, three or more hours, chosen pollutant |
| Ideator A | Script under 4:50 around the shrinking list; two-page call sheet from the repo; Charlois on a map |
| Data scout | DCMR's first action in its words; ATIS chain timed offline; voice licence; on-disk checklist |
| Documenter | Numbers ledger: no number without its script and status |

Mentors expect: a demo shown with Wi-Fi off, and a concept a juror gets in 60 seconds.

---
layout: section
---

# Round 2

Physics fixed, the radio enters the page, and the climax breaks at our own hour.

---

# Round 2 · what the participants brought

| Who | Contribution |
| --- | --- |
| Wind engineer | **Class fix** at low sun: story hour C → E. **One cone**, 10-year p95 (±90/110/120/140/160/170°), 94.6–98.1% on 2023 out of sample. **Heard wind** on `/smog`: paste the ATIS text, a person confirms, badge "heard", ±20°. Heard wind misses **0 of 10,778** NOx site-hours. **64 tests** pass. Build runs with `fetch` blocked. |
| Data scout | DCMR in its own words (Draaiboek §2.3: LML website and RIVM e-mail in; pager, phone, e-mail out). ATIS chain **1.4–2.3 s** with the network denied. **A confident wrong wind:** "two niner zero" became **90°**. Apple voice not allowed in public. Independent sun check: −1.4° at the story hour. |
| Ideator A | Charlois checked on a map (PDOK). Clock moved to **07:45**. Timed script 4:26. Two-page call-sheet print spec, N = 30 per caller (assumed). |
| Ideator B | `voi.mjs` in the repo, 72 stagnant hours, climate-weighted: **direction first in 72 of 72 hours, about 3× (1,357 → 424)**. But at our westerly hour, heard ±20°: **1,357 → 1,279**. Twist: count **right calls**, not sites. |

<small>All dispersion numbers: model, industrial sources only, NOx ≥ 1 µg/m³ unless said.</small>

---

# Round 2 · the turn of the round

At 08:00 on 24 Jan (westerly) the list barely moves when the radio speaks.

Right calls in the first 30 (sites the hour's real weather flags), story hour, `voi.mjs`:

| Order | Right calls of 30 |
| --- | --- |
| silent | 0 |
| heard ±20°, uniform (as the app does now) | 6 |
| heard ±20°, weighted toward the heard value (assumed 1 − Δ/30°) | 26 |
| exact wind | 30 |

**But it scores itself:** the heard wind was the true wind.

**The clock fix (Mentor J):** the app's 08:00 hour is 08:00–09:00 local (270°). At 07:45 the
operator hears the hour before: **260°, 4 kt**. Score 270° against heard 260°.

<small>Pending: re-run with 260°, weighting in the app, sensitivity to the shape.</small>

---

# Round 2 · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 0.12 |
| 1a | T | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 0.12 |
| 1b | J | 7 | 6 | 5 | 6 | 6 | 5 | 4 | 0.20 |
| 1b | T | 6 | 5 | 5 | 6 | 5 | 5 | 3 | 0.20 |
| **2** | **J** | **7** | **7** | **5** | **7** | **6** | **6** | **4** | **0.25** |
| **2** | **T** | **7** | **6** | **6** | **7** | **5** | **6** | **4** | **0.27** |

Confidence: 0.12 → 0.20 → **0.25 / 0.27**. Gains: insight, proof, blackout.
**Demo readiness stuck at 4:** no served page with the network off, map still OpenFreeMap.

---

# Round 2 · decisions

- **Sentence (Mentor J):** "When the Internet goes down, our AI knows which number it is
  missing: the wind direction. Without it, a smog control room's thirty phone calls are a
  lottery; one sentence from the airport radio, confirmed by a person, makes them the right
  thirty."
- **Clock:** 07:45, heard 260° / 4 kt, triage the 08:00 hour (270°). Not circular.
- **Climax under review:** right calls of 30, not list size. Pending a non-self-scored re-run.
- **NOx** decided; 386/203 retired; threshold open (sweep, stated rule).
- **Classes at low sun narrowed:** no A or B at a January sunrise.
- **Clip:** the Apple voice is out; a teammate reads 260°. **Parser** hardened; show the refusal.
- **Silent wind prints the broadcast page only.** N = 30 per caller, assumed.
- **Dropped:** "the list collapses", every list-size claim for 08:00, the lid step 188 → 55,
  moving the story hour, ATIS cloud → class (Q&A), Prokino's rank as a promise.

---

# Round 2 · steering for round 3

| Who | Next |
| --- | --- |
| Wind engineer | **Tile-free map + served offline run, timed, screenshot**; parser fix + 6 tests; class bands; `story-hour.js` (260°) → cached hour; weighted votes; VOI line; print |
| Ideator B | Story hour and episode with heard 260° vs truth; threshold sweep; weight-shape sensitivity; `voi.js` with a test |
| Data scout | Climatology by month × hour in the store; CBS wijk outlines; teammate clip at 260°; KNMI DD convention |
| Ideator A | Beats around right calls; stopwatch run under 4:30; traffic-NOx Q&A line |
| Documenter | One ledger with an "on stage" column; five pitch slides with placeholders |

Mentors expect: a screenshot of `/smog` with the network off, a map with outlines, and stage
numbers from one script.

---
layout: section
---

# Round 3

The honest re-run: the climax falls, the insight gets stronger, and the team finds its own bug.

---

# Round 3 · what the participants brought

| Who | Contribution |
| --- | --- |
| Wind engineer | **Tile-free map** on `/smog` (our own CBS wijk outlines). **Served dry run: 51 requests, all to localhost** (Wi-Fi not physically off). Parser fix, 6 whisper cases as tests. **Class bands** by sun elevation (0 misses on 87,696 h). Weighted votes. `story-hour.js` → cached hour. **81 tests in 1.9 s.** Reported two bad results himself. |
| Ideator B | `voi-sweep.mjs` + `voi.js`, non-self-scored. **Direction first in 71 of 71 hours at all 7 levels**; value rises with the level (NOx 3.2× → 6.2×). Stage level NOx ≥ 1 **by a rule written before the sweep**. Mechanic: **widen the list, weight the order**. |
| Data scout | Direction × speed climatology in the store (288/288 cells match). CBS wijken (215 kB) + site → wijk (1,369/1,369). **KNMI DD = last 10 minutes of the hour.** Clip tooling; **no teammate recording yet.** DCMR reachable 24/7. |
| Ideator A | Script around right calls and **two sheets** (refuse → rank). Machine-voice timing 4:09–4:13, not a human stopwatch. Ran `story-hour.js` herself: **her own bars fail**. |

<small>All dispersion numbers: model, industrial sources only, NOx ≥ 1 µg/m³ unless said.</small>

---

# Round 3 · the turn of the round

Heard = the previous hour's wind (260°), scored on the 08:00 hour (270°). Two scripts, one answer.

| Story hour, 08:00 | Right calls of 30 |
| --- | --- |
| silent | 0 |
| heard 260°, uniform | 3 |
| heard 260°, weighted (any shape) | 5 |
| chance (30 × 208 / 1,298) | ≈ 4.8 |

| Episode, 71 stagnant hours | Right calls | True site-hours missed |
| --- | --- | --- |
| silent | 18% | — |
| heard, ±20° cone (as built) | 42–43% | **762 of 5,703 (13.4%)** |
| heard, cone aged to the end of the hour | 42% | **6 of 5,703 (0.1%)** |
| true direction (oracle) | 95% | — |

**"The right thirty" and "a heard wind never dropped a site" were self-scored.** Both retired.

<small>`story-hour.js`, `voi-sweep.mjs`; the age-correct row is not yet in the app.</small>

---

# Round 3 · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 0.12 |
| 1a | T | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 0.12 |
| 1b | J | 7 | 6 | 5 | 6 | 6 | 5 | 4 | 0.20 |
| 1b | T | 6 | 5 | 5 | 6 | 5 | 5 | 3 | 0.20 |
| 2 | J | 7 | 7 | 5 | 7 | 6 | 6 | 4 | 0.25 |
| 2 | T | 7 | 6 | 6 | 7 | 5 | 6 | 4 | 0.27 |
| **3** | **J** | **7** | **8** | **5** | **7** | **6** | **7** | **5** | **0.27** |
| **3** | **T** | **7** | **7** | **5** | **7** | **6** | **7** | **4** | **0.27** |

Confidence: 0.12 → 0.20 → 0.25 / 0.27 → **0.27 / 0.27**. Up: insight, blackout, next step.
Down: solution (T). **Still missing:** the clip, a Wi-Fi-off run, print, the VOI line on screen,
the cache in the page; **the true wind shows in the panel header during blackout mode.**

---

# Round 3 · decisions

- **New spine:** the AI knows the missing number, **how old** its copy is, and **when to refuse**
  to rank. Silent → broadcast page only. Heard → confirmed, aged → phone page.
- **Mechanic:** list = cone aged to the end of the triaged hour (about ±95°); order = votes
  weighted toward the heard value. Test: 07:00 local (truth 260°, heard 310°) misses 0.
- **Sentence (Mentor J):** "When the Internet goes down, our AI knows the one number it is
  missing, the wind direction, and how old it is. One sentence from the airport radio, confirmed
  by a person, more than doubles the calls that reach the right places, and nobody drops off the
  warning." (Numbers pending the cone fix.)
- **Insight frozen:** 71 of 71 hours, about 3×, NOx ≥ 1 by rule.
- **Prokino:** "on the broadcast page for Charlois", no rank. **Hide the replay truth** on screen.
- **Clip 0655 / operator 07:55** (Mentor T; Mentor J to confirm). **Story frozen.**
- **Retired:** the right thirty, 26/30, 80%, 0 of 10,778, "never drops", "on the sheet", "forty
  degrees", 1,239 / 1,279 / 1,300 / 1,301.

---

# Round 3 · steering for round 4

| Who | Next |
| --- | --- |
| Wind engineer | Age-correct cone + test, full 71-h re-run, cache regenerated; hide the true weather; wire the cache; VOI line with age; print + two sheets; four screenshots |
| Ideator B | Make the app reproduce 0.1% / 42%; reconcile 13.4% vs 16.9% and the Prokino rank; the "we found our own bug" beat |
| Data scout | Checklist for the human at the laptop; transcript-fallback slide; no catalogue rows |
| Ideator A | One script on the new spine, ledger numbers only, under 4:15 on a human stopwatch |
| Documenter | Ledger with no dead number; pitch deck in `src/slides/pitch/` |

**Human-only, raised tonight:** record the clip · one run with Wi-Fi physically off on the stage
laptop · one stopwatch read. No agent can do these.

---
layout: section
---

# Round 4

The honest cone is in the app and two scripts agree. The price: the radio no longer shortens the
list, so the screen and the claims must say what it does change.

---

# Round 4 · what the participants brought

| Who | Contribution |
| --- | --- |
| Wind engineer | **Age-correct heard cone in the app** (±92–95°); 07:00-local hour **258 → 0** missed. Full run from the app's code path: **6 of 5,703** stagnant site-hours missed (old cone 762). **Cache wired: ~50 ms** (was 9.0 s / 5.6 s). True weather hidden; **VOI line on screen**; two sheets with print CSS. **85 tests, 1.6 s.** Reported the price himself: heard list **1,357 = silent**. |
| Ideator B | One home for the shared code. `voi-sweep.mjs` on the app path, before/after from one script: **missed 13.4% → 0.1%, right calls 18% → 42%**, uniform 35% (not 31%), oracle 95%. **Table 2** with block bootstraps. Reconciled 16.9% and the Prokino ranks. The "we found our own bug" beat. |
| Data scout | Clip re-timed to **0655**. **`stage-checklist.md`**. Server from source: **`npm run preview`** (Python 404s on `/smog`). **PDOK wijken: CC BY 4.0**, credit line. **Clip still not recorded.** |
| Ideator A | **One script**, five parts, 386 words, **4:09 at machine pace**. No human has read it. Every spoken number tied to the ledger. |

<small>All dispersion numbers: model, industrial sources only, NOx ≥ 1 µg/m³, 71 stagnant hours unless said.</small>

---

# Round 4 · the turn of the round

| Episode, 71 stagnant hours | Right calls | Missed site-hours |
| --- | --- | --- |
| silent (no wind reading) | 18% | — |
| held 3 h | 23% | — |
| heard 1 h old, round-3 cone | 43% | 762 of 5,703 (13.4%) |
| **heard 1 h old, cone aged to the end of the hour (app)** | **42%** | **6 of 5,703 (0.1%)** |
| oracle (exact wind) | 95% | — |

**Story hour, 08:00:** list **1,357 → 1,357** after the radio. The radio changes **the order,
not the list.**

Mentors: the stage shows **held**, so 42 / 23 = 1.8, not "more than double". Name the baseline.

<small>`voi-sweep.mjs` (B), misses confirmed by `ensemble-check.js` (engineer); `story-hour.json`.</small>

---

# Round 4 · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J / T | 6 / 6 | 5 / 4 | 4 / 4 | 4 / 4 | 2 / 3 | 4 / 4 | 3 / 3 | 0.12 / 0.12 |
| 1b | J / T | 7 / 6 | 6 / 5 | 5 / 5 | 6 / 6 | 6 / 5 | 5 / 5 | 4 / 3 | 0.20 / 0.20 |
| 2 | J / T | 7 / 7 | 7 / 6 | 5 / 6 | 7 / 7 | 6 / 5 | 6 / 6 | 4 / 4 | 0.25 / 0.27 |
| 3 | J / T | 7 / 7 | 8 / 7 | 5 / 5 | 7 / 7 | 6 / 6 | 7 / 7 | 5 / 4 | 0.27 / 0.27 |
| **4** | **J / T** | **7 / 7** | **8 / 8** | **6 / 6** | **8 / 7** | **6 / 6** | **7 / 7** | **6 / 5** | **0.33 / 0.30** |

Confidence up for both for the first time since round 2. Up: solution, proof (J), insight (T),
demo readiness. **Ceilings:** J's demo stays at 6 and his confidence below about 0.4 without the
four human steps; T: above 0.5 needs paper in a juror's hand, a clip with Wi-Fi off, a stopwatch.

---

# Round 4 · decisions

- **Cone fix accepted**, two scripts: 762 → 6 of 5,703; 258 → 0 at 07:00 local.
- **The visible change at the radio:** no call order before a direction ("No phone list …"); after
  it the top 30, the phone button, and "List unchanged (1,357) · call order now weighted toward
  260°". "1,357 → 1,357" goes.
- **Baseline named:** "without a wind reading, one in six; with a radio reading an hour old, two in
  five". The verb waits for Mentor T's paired ratio test (point 2.34).
- **Sentence:** "… and **almost** nobody drops off the warning."
- Held cone gets the same fix; fold the residents timeline and the truth-check line; refusal from a
  stored case before the clip; `pbcopy`; `npm run preview`; limit **4:15**; PDOK credit.
- **Mentors differ:** finishing the silent `ensemble-check` run (J yes, T not for the stage);
  refusal in the panel (T) or the terminal (J).
- **Retired:** 1,357 → 1,298, 31%, 16.9%, "nobody", "the cone closes", every Prokino rank, R1 on
  stage, "5% by design" spoken, screenshot 5 as app output (hand-drawn highlight).

---

# Round 4 · steering for round 5

| Who | Next |
| --- | --- |
| Wind engineer | No ranking before a direction; replace the shrink line; fold the truth leaks; held-cone fix + test; refusal message; PDOK attribution; new held and heard screenshots |
| Ideator B | One `voi-sweep` run after the held fix; paired block bootstrap of heard ÷ silent and ÷ held; one verdict on the verb |
| Data scout | `pbcopy`; limit 4:15; a print slot and print-preview check; get names on the checklist |
| Ideator A | Three word edits; then a human stopwatch |
| Documenter | The pitch deck in `src/slides/pitch/`, slide text ready in `concept.md` |

**Four human tasks, owners still blank:** record the clip · Wi-Fi physically off with `npm run
preview` · print both sheets · one stopwatch read under 4:15.

---
layout: section
---

# Round 5

The screen now says what the script says. The verb gets its interval: **about doubles**. What is
left is human: a clip, Wi-Fi off, paper, a stopwatch, and the pitch deck.

---

# Round 5 · what the participants brought

| Who | Contribution |
| --- | --- |
| Wind engineer | **Panel matches the script:** held shows no names, "No phone list: without a direction the order is no better than the list. Print the broadcast page."; heard shows **"List unchanged (1,357) · call order now weighted toward 260°"**, the top 8 and the phone button. Truth check and residents timeline folded. **Live refusal** "Direction unclear (heard 'to 90') …". PDOK credit on the map. Held cone aged to the end of the hour (no change at 3 h). Silent cross-check **349 / 1,926 = 18.1%**, equal to B hour by hour. **90 tests**; 41 requests, all to 127.0.0.1. |
| Ideator B | One `voi-sweep` run after the held fix. **Paired 6-h block bootstrap: heard ÷ silent ×2.34 (1.68–3.38)**; heard ÷ held ×1.82 (1.46–2.33); held from hour 3 **23%**. Proof-slide line and footer. |
| Data scout | **`pbcopy`** in `atis-clip.sh run`. Checklist: **four owner slots** (A clip, B Wi-Fi off, D print, C stopwatch), limit 4:15, print-preview step. PDOK line and transcript fallback handed over. |
| Ideator A | Three edits: beat 4 names **three baselines** (one in six, one in four, two in five), "almost nobody", refusal before the clip. Machine read **4:21**. |

**Human steps: 0 of 4 done, no owner named.**

<small>Dispersion numbers: model, industrial sources only, NOx ≥ 1 µg/m³, 71 stagnant hours unless said.</small>

---

# Round 5 · the turn of the round

| Right calls, 71 stagnant hours | Point | 90%, paired 6-h blocks |
| --- | --- | --- |
| silent (no wind reading) | 18% (two scripts) | 12–25% |
| held 3 h (from hour 3) | 23% | 15–31% |
| heard, 1 h old | 42% | 33–52% |
| **heard ÷ silent** | **×2.34** | **1.68–3.38** |
| heard ÷ held | ×1.82 | 1.46–2.33 (Q&A only) |

The team's own rule, written in round 4: "more than doubles" only if the lower bound is ≥ 2. It
is 1.68, so the sentence says **"about doubles"**, and the slide says **×2.3**.

<small>`voi-sweep.mjs` (B); 18% also `ensemble-check.js` (engineer). Block length chosen, not fitted.</small>

---

# Round 5 · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J / T | 6 / 6 | 5 / 4 | 4 / 4 | 4 / 4 | 2 / 3 | 4 / 4 | 3 / 3 | 0.12 / 0.12 |
| 1b | J / T | 7 / 6 | 6 / 5 | 5 / 5 | 6 / 6 | 6 / 5 | 5 / 5 | 4 / 3 | 0.20 / 0.20 |
| 2 | J / T | 7 / 7 | 7 / 6 | 5 / 6 | 7 / 7 | 6 / 5 | 6 / 6 | 4 / 4 | 0.25 / 0.27 |
| 3 | J / T | 7 / 7 | 8 / 7 | 5 / 5 | 7 / 7 | 6 / 6 | 7 / 7 | 5 / 4 | 0.27 / 0.27 |
| 4 | J / T | 7 / 7 | 8 / 8 | 6 / 6 | 8 / 7 | 6 / 6 | 7 / 7 | 6 / 5 | 0.33 / 0.30 |
| **5** | **J / T** | **7 / 7** | **8 / 8** | **7 / 7** | **8 / 8** | **6 / 6** | **7 / 7** | **6 / 5** | **0.36 / 0.33** |

Up: solution (both), proof (T), confidence (both). Demo readiness is held down by the human
steps, not by software. J: below about 0.4 until a person runs it offline and the deck exists.

---

# Round 5 · decisions

- **"About doubles"** in the sentence and on slide 5; **"×2.3"** on the proof slide. "More than
  doubles" and "doubles" retired.
- **Beat 4 keeps A's three baselines**; "one in four" (23%) is now yes. Ledger closed: 18% and
  13.4% two scripts; no pending row; 16.4% never near a slide.
- **Beat 3b: type the misheard line** `Wind to niner 0 degrees, 4 knots`, so the real transcript
  stays on the clipboard for 3c. The checklist tests that exact string.
- **"The top 8 appears; the phone page holds 30."** `NO_PHONE` text kept as in the code.
- **Mentors differ on the heard VOI count (426 → 562):** J hide or reword with a test; T correct
  physics, optional label. Working line: reword to "a fresher reading would leave about N".
- Two cuts now; zoom about 150% checked from 5 m; **no "Wi-Fi is off" unless a person did step B**;
  engine frozen.
- **Pitch deck not built in this step** (third slip); its full text is in `concept.md`.

---

# Round 5 · steering for round 6

| Who | Next |
| --- | --- |
| Wind engineer | Reword or hide the heard VOI count, with a test; `test:slow`; one stage-zoom screenshot; freeze |
| Ideator A | "About doubles", two cuts, typed 3b, "top 8", two pointing cues, Q&A 12, role table |
| Ideator B | Backup slide (6-h row); three hardest proof questions, ≤ 15 s each |
| Data scout | Checklist B5 strings, clipboard order, zoom and 5 m check, time 3b |
| Documenter | Build `src/slides/pitch/` from `concept.md` |

**Four human tasks, owners still blank:** A clip · B Wi-Fi off with `npm run preview` · D print
both sheets · C stopwatch ≤ 4:15. Not done tonight → first task tomorrow, with names.

---
layout: section
---

# Round 6

The cleanest round: the story, the screen and the numbers agree, and the code is frozen. What is
left is a pitch deck and four human steps. Scores flat; confidence +0.01.

---

# Round 6 · what the participants brought

| Who | Contribution |
| --- | --- |
| Wind engineer | **Heard VOI count hidden**, with a test: "Most valuable missing input: **a fresher wind direction** (last heard 5 min ago)." No more 426 → 562 at the payoff. **91 tests**, svelte-check 0 errors, **`test:slow` 3 of 3**. One sentence on 426 → 562 (different weather sets; which dominates not measured). **`src/visualization` frozen.** |
| Ideator A | **Script final** (not timed by a human): "about doubles", typed 3b, "top 8", two **▶ POINT + READ** cues, 3a conditional on step B. **Role table** (presenter, laptop driver, sheet holder; blank). **Stopwatch sheet.** Ledger all "yes". **Q&A 12.** Machine read about 4:20–4:30. |
| Ideator B | No runs. **Backup slide** (6-h row, "paired" line, footer). **Three proof answers** ≤ 15 s: "Is 42% good?", "Why only January 2017?", "What if the radio is wrong?". Five-line handover. |
| Data scout | **Checklist on one page**: exact typed string and refusal, full `NO_PHONE`, "top 8 shows", clipboard order, zoom and 5 m check. Results: 7 rows "not done, owner ______". Transcript fallback slide and PDOK credit for the deck. |

**Human steps: 0 of 4 done, no owner named** (fourth round). **`src/slides/pitch/` does not exist.**

---

# Round 6 · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J / T | 6 / 6 | 5 / 4 | 4 / 4 | 4 / 4 | 2 / 3 | 4 / 4 | 3 / 3 | 0.12 / 0.12 |
| 1b | J / T | 7 / 6 | 6 / 5 | 5 / 5 | 6 / 6 | 6 / 5 | 5 / 5 | 4 / 3 | 0.20 / 0.20 |
| 2 | J / T | 7 / 7 | 7 / 6 | 5 / 6 | 7 / 7 | 6 / 5 | 6 / 6 | 4 / 4 | 0.25 / 0.27 |
| 3 | J / T | 7 / 7 | 8 / 7 | 5 / 5 | 7 / 7 | 6 / 6 | 7 / 7 | 5 / 4 | 0.27 / 0.27 |
| 4 | J / T | 7 / 7 | 8 / 8 | 6 / 6 | 8 / 7 | 6 / 6 | 7 / 7 | 6 / 5 | 0.33 / 0.30 |
| 5 | J / T | 7 / 7 | 8 / 8 | 7 / 7 | 8 / 8 | 6 / 6 | 7 / 7 | 6 / 5 | 0.36 / 0.33 |
| **6** | **J / T** | **7 / 7** | **8 / 8** | **7 / 7** | **8 / 8** | **6 / 6** | **7 / 7** | **6 / 5** | **0.37 / 0.34** |

Every score flat. Agent work done and verified (both re-ran `npm test`: 91 pass). J: about
0.5–0.55 with the deck and steps A–D; not above about 0.6 without a real adopter voice. T: "the
gap between 0.34 and 0.6 is about two hours of human work".

---

# Round 6 · decisions

- **Heard VOI count hidden** (with a test); **code frozen** at `d7e4776`; **the demo stays on the
  story hour**.
- **Cut 1 taken now:** "one caller, ninety minutes" out of 3c. Cut 2 (95%) stays the stopwatch's call.
- **One typed string everywhere:** `Wind to niner 0 degrees, 4 knots`.
- **Q&A 2, mentors differ in detail.** Working line: "…The wind cone comes from ten years of KNMI
  and was checked on 2023." Never "holds on 2023" about the results.
- Q&A 12 stands; B's backup slide and three answers adopted; roles and two pointing cues
  adopted, **names blank**.
- **A → B → D → C, owners first**; heard screenshot at 150% in step B; round-5 screenshots are
  placeholders.
- **Pitch deck offline-safe** (T): no remote fonts or assets, **pinned** Slidev, static build or
  PDF (laptop and USB), opened with Wi-Fi off in step B, **never `slidev dev`**.
- **Pitch deck not built in this step** (fourth slip); its full text and rules are in `concept.md`.

---

# Round 6 · steering for round 7

| Who | Next |
| --- | --- |
| Ideator A | Slide-text table (slide → ≤ 15 words → beat); "switch slides ↔ app" row on the stopwatch sheet; nothing else |
| Ideator B | Check every number on the deck against the ledger; if no deck, one line and stop |
| Data scout | Checklist B0: install, build or PDF-export the deck; open it with Wi-Fi off and switch to `/smog`; PDF location; heard-150 screenshot row |
| Wind engineer | Frozen; exact panel strings for the demo slide if needed; act only on a step-B defect |
| Documenter / final step | **Build `src/slides/pitch/`** offline-safe; script in the notes; build or parse, reported honestly |

**People:** write seven names (four step owners, three stage roles), then A → B → D → C. Until
step B, the line is "served from this laptop's own address", never "Wi-Fi is off".

---
layout: section
---

# Round 7

A disciplined closing round: the story, the slide text, the screen strings and the checklist
agree. The pitch deck still does not exist, and no human step is done. Scores flat; confidence
−0.01 each, the first fall.

---

# Round 7 · what the participants brought

| Who | Contribution |
| --- | --- |
| Ideator A | **Cut 1 taken**; one typed string (`Wind to niner 0 degrees, 4 knots`). **Slide table**: five slides of about 15 words, every number a ledger "yes", every script line mapped to S1–S5 or APP. **Switch row** (slides ↔ app, two boxes) on the stopwatch sheet. Names blank; not timed by a human. |
| Ideator B | Deck absent, so no number check; one line. **Q2 in two sentences**, 2023 only about the wind cone. |
| Data scout | Checklist **B0** (online: build the deck to `dist/`, export `slides-export.pdf`, PDF to USB), **B11** (`heard-150.png`), **B12** (Wi-Fi off: deck on 127.0.0.1:4174 ↔ `/smog`, timed); one results row. Nothing filled in. |
| Wind engineer | **No change**, code frozen; 91 pass. Quoted the three panel strings from source. |

**Human steps: 0 of 4 done, no owner named** (fifth round). **`src/slides/pitch/` does not exist.**

---

# Round 7 · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J / T | 6 / 6 | 5 / 4 | 4 / 4 | 4 / 4 | 2 / 3 | 4 / 4 | 3 / 3 | 0.12 / 0.12 |
| 1b | J / T | 7 / 6 | 6 / 5 | 5 / 5 | 6 / 6 | 6 / 5 | 5 / 5 | 4 / 3 | 0.20 / 0.20 |
| 2 | J / T | 7 / 7 | 7 / 6 | 5 / 6 | 7 / 7 | 6 / 5 | 6 / 6 | 4 / 4 | 0.25 / 0.27 |
| 3 | J / T | 7 / 7 | 8 / 7 | 5 / 5 | 7 / 7 | 6 / 6 | 7 / 7 | 5 / 4 | 0.27 / 0.27 |
| 4 | J / T | 7 / 7 | 8 / 8 | 6 / 6 | 8 / 7 | 6 / 6 | 7 / 7 | 6 / 5 | 0.33 / 0.30 |
| 5 | J / T | 7 / 7 | 8 / 8 | 7 / 7 | 8 / 8 | 6 / 6 | 7 / 7 | 6 / 5 | 0.36 / 0.33 |
| 6 | J / T | 7 / 7 | 8 / 8 | 7 / 7 | 8 / 8 | 6 / 6 | 7 / 7 | 6 / 5 | 0.37 / 0.34 |
| **7** | **J / T** | **7 / 7** | **8 / 8** | **7 / 7** | **8 / 8** | **6 / 6** | **7 / 7** | **6 / 5** | **0.36 / 0.33** |

Scores flat; confidence down 0.01 each because the clock moved and nothing a juror sees changed.
T traced every slide number to the ledger and re-ran `npm test` (91/0). J's ceilings: about
0.5–0.55 with the deck and steps A–D; not above about 0.6 without a real DCMR or GGD voice.

---

# Round 7 · decisions

- **Slide 5:** "Next: a DCMR drill, this winter. One radio sentence about doubles the right calls."
  The 95% is spoken only (cut 2) and on the backup slide (J).
- **Slide 3's title:** "The AI refuses twice before it helps." (J). Slide 4 as A wrote it.
- **Old slide form retired:** "About twice the right calls…" ("twice" ≠ "about doubles", T).
- **No clip without step A:** 3b pastes `atis-pitch-260.txt`, never "listen" (J). The spoken
  wording is open: that file is the script, not an offline transcript (documenter).
- **Deck setup:** `fonts.provider: none`, **`routerMode: hash`**, exact pins, `build` → `dist/`,
  `export` → `slides-export.pdf`, no remote assets, placeholders labelled (T, J).
- **B0, B11, B12 adopted**; check `python3` online or use Vite preview; open the PDF online (T).
- **Pitch deck not built in this step** (fifth slip); full spec in `concept.md`.

---

# Round 7 · steering for the final step

| Who | Next |
| --- | --- |
| Final step | **Build `src/slides/pitch/`** from the spec: 5 + 3 slides, notes by Screen column, hash routing, pinned; try the build or say why not; settle the 3b fallback wording |
| Ideators A, B | Only if a round runs: check the built deck against the table and the ledger |
| Data scout | Align B0/B12 with the real `package.json`; `python3` check or Vite; drop "never reload" with hash routing |
| Wind engineer | Frozen; only a step-B defect, with a test |

**People:** write seven names, then A → B → D → C first thing tomorrow. "Wi-Fi is off" only after
B; "printed from this build" only after D; a time only after C; over 4:15 → cut 2.

---
layout: section
---

# Round 8

An empty round, honestly reported. The slide text is confirmed; the deck's offline server no
longer needs `python3`. The pitch deck still does not exist (sixth round), and no human step is
done. Scores flat; confidence −0.01 each again, for the clock.

---

# Round 8 · what the participants brought

| Who | Contribution |
| --- | --- |
| Ideator A | No deck to check, so checked `concept.md` slides 1–5 against her table with J's two rulings: **they match**. No new lines. |
| Ideator B | One line: `src/slides/pitch/` does not exist, so no ledger check. |
| Data scout | Two checklist lines. **B12:** serve the deck's `dist/` with the installed Vite (`vite/8.4.2`) on 127.0.0.1:4174, no `python3`. **B0:** open the PDF in Preview. "Never reload" kept until a deck shows hash routing. Nothing filled in. |
| Wind engineer | **No change**; 91 pass, 0 fail; svelte-check 0 errors, 9 warnings. |

**Human steps: 0 of 4 done, no owner named** (sixth round). **`src/slides/pitch/` does not exist.**

---

# Round 8 · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J / T | 6 / 6 | 5 / 4 | 4 / 4 | 4 / 4 | 2 / 3 | 4 / 4 | 3 / 3 | 0.12 / 0.12 |
| 1b | J / T | 7 / 6 | 6 / 5 | 5 / 5 | 6 / 6 | 6 / 5 | 5 / 5 | 4 / 3 | 0.20 / 0.20 |
| 2 | J / T | 7 / 7 | 7 / 6 | 5 / 6 | 7 / 7 | 6 / 5 | 6 / 6 | 4 / 4 | 0.25 / 0.27 |
| 3 | J / T | 7 / 7 | 8 / 7 | 5 / 5 | 7 / 7 | 6 / 6 | 7 / 7 | 5 / 4 | 0.27 / 0.27 |
| 4 | J / T | 7 / 7 | 8 / 8 | 6 / 6 | 8 / 7 | 6 / 6 | 7 / 7 | 6 / 5 | 0.33 / 0.30 |
| 5 | J / T | 7 / 7 | 8 / 8 | 7 / 7 | 8 / 8 | 6 / 6 | 7 / 7 | 6 / 5 | 0.36 / 0.33 |
| 6 | J / T | 7 / 7 | 8 / 8 | 7 / 7 | 8 / 8 | 6 / 6 | 7 / 7 | 6 / 5 | 0.37 / 0.34 |
| 7 | J / T | 7 / 7 | 8 / 8 | 7 / 7 | 8 / 8 | 6 / 6 | 7 / 7 | 6 / 5 | 0.36 / 0.33 |
| **8** | **J / T** | **7 / 7** | **8 / 8** | **7 / 7** | **8 / 8** | **6 / 6** | **7 / 7** | **6 / 5** | **0.35 / 0.32** |

Scores flat for the third round; confidence −0.01 each for the second round. J: "The story is
ready but the stage is not." T reproduced 91/0. J's ceilings: about 0.5–0.55 with the deck and
steps A–D; not above about 0.6 without a real adopter voice.

---

# Round 8 · decisions

- **Slide table final** (A): slides 1–5 as in `concept.md`, J's two rulings applied.
- **B12:** the installed Vite serves the deck on 127.0.0.1:4174, no `python3`; **B0** opens the
  PDF in Preview (scout, both mentors). On paper; not run.
- **No `vite.config.*`** in the pitch deck (T).
- **3b fallback line:** "the broadcast's text, prepared earlier" (T; J silent). Conflict closed.
- **"Never reload"** leaves B12 only once a built deck shows `routerMode: hash`.
- **B0 must really export the PDF** online (`playwright-chromium`, a download) (T).
- **No more participant rounds without a deck** (both). The next step is the final one.
- **Pitch deck not built in this step** (sixth slip); full spec in `concept.md`.

---

# Round 8 · steering for the final step

| Who | Next |
| --- | --- |
| Final step | **Build `src/slides/pitch/`** exactly from the spec: 5 + 3 slides, notes by Screen column, hash routing, `fonts.provider: none`, exact pins, `build`/`export`, no `vite.config.*`, placeholders labelled; try `npm install && npm run build`, say in one line whether it built |
| Ideators A, B | Only if a deck exists: text against the table; numbers against the ledger |
| Data scout | Only if a deck exists: drop "never reload" with hash routing; align B0 with its `package.json` |
| Wind engineer | Frozen; only a step-B defect, with a test |

**People:** write seven names, then A → B → D → C first thing. "Wi-Fi is off" only after B;
"printed from this build" only after D; a time only after C; over 4:15 → cut 2; no clip without A.

---
layout: section
---

# Final

The pitch deck exists and is built (first time in nine steps). Both mentors reviewed it; their
fixes are in and the deck was rebuilt. Nothing has been run by a person.

---

# Final · mentors' scores

| Round | Mentor | Prob | Ins | Sol | Proof | Next | Blackout | Demo | Conf |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1a | J / T | 6 / 6 | 5 / 4 | 4 / 4 | 4 / 4 | 2 / 3 | 4 / 4 | 3 / 3 | 0.12 / 0.12 |
| 4 | J / T | 7 / 7 | 8 / 8 | 6 / 6 | 8 / 7 | 6 / 6 | 7 / 7 | 6 / 5 | 0.33 / 0.30 |
| 8 | J / T | 7 / 7 | 8 / 8 | 7 / 7 | 8 / 8 | 6 / 6 | 7 / 7 | 6 / 5 | 0.35 / 0.32 |
| **Final** | **J / T** | **7 / 7** | **8 / 7** | **7 / 7** | **7 / 7** | **6 / 5** | **7 / 8** | **6 / 5** | **0.38 / 0.30** |

J up 0.03: the deck exists and is honest; proof down to 7 (three metrics, slide 2 vs 3c). T down
0.02: timing did not close, untimed, never run offline by a person. With steps A → B → D → C done:
J about 0.5, T about 0.4. Above about 0.6 needs a named DCMR or GGD contact.

---

# Final · fixes made (scores are from before them)

- **About 25 s cut:** cone misses off slide 4 (backup 7 and Q&A); closing sentence ends at
  "…reach the right places." Estimate now about **4:15 without cut 2**, not timed.
- **Cut 2 dropped by default;** pre-agreed cuts 3 and 4, then slide 1 shortened, all at 4:15.
- **Slide 2:** "knowing it exactly would cut…", so it no longer clashes with 3c's "List unchanged".
- **3b:** "a misread our speech model really made in testing" (the string is typed).
- **No working notes on screen:** slide 3 captions "screenshot, earlier build", backups 6 and 9.
- **Q&A:** "Right according to what?" and "Why the radio, not a roof vane?" in the notes.
- **B0:** no reinstall on pitch morning; export the PDF only. **Deck rebuilt: built.**

---

# Final · what remains open

| Open | Owner |
| --- | --- |
| Seven names, then **A** clip → **B** Wi-Fi-off run → **D** print → **C** stopwatch | People, first thing |
| The deck opened in a browser, served offline (B12) | Step B person |
| PDF export (`playwright-chromium`, online) | Online, before the venue |
| Held and heard screenshots at stage zoom (B11) | Step B person |
| Real timing; cuts 2–4 and slide 1 decided from step C | Step C person |
| A named DCMR or GGD contact and a drill date | Not tomorrow |

**On stage:** "Wi-Fi is off" only after B; "printed from this build" only after D; a time only
after C; no clip and no "listen" without A. Human steps: **0 of 4**.
