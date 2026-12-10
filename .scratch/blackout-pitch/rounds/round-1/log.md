# Round 1 · Log

Documenter. Sources: the six files in this folder (`ideator-a.md`, `ideator-b.md`,
`data-scout.md`, `wind-engineer.md`, `mentor-jury.md`, `mentor-tech.md`) and
`../../data-streams.md`. I ran nothing myself this round; every number below is quoted from the
file named next to it.

## What each participant did

| Who | Brought | Main open point |
| --- | --- | --- |
| **Ideator A** (users and impact) | The hour with a face: Tue 24 Jan 2017, 08:00, school run after a stagnant night. Model (PM10, industrial only, level 5 µg/m³): 401,080 residents and 386 sensitive sites in the footprint, 203 of them day nurseries. A fictional nursery manager at a real register site. The prop: a printed A4 call sheet handed to a juror. Who gets helped and through which non-Internet channel (table, channels assumed). | Proposed "no lid: take 100 m, the worst case, the list only grows"; Mentor T's run shows this is false for NOx. Figures come from a scratch script not in the repo. |
| **Ideator B** (contrarian) | The two holes: (1) the mixing height ("lid") is the input a blackout removes first, and without it the code uses class defaults (E 400 m, F 200 m), which may flip the "low stacks" insight; (2) there is no AI. The rule "a missing input never means no warning". A degradation ladder from forecast to a person at a window to paper. Alternatives: smog atlas, "noses as sensors", local LLM translator. | Several alternatives the mentors dropped (atlas, noses, flares, LoRa). |
| **Data scout** | `data-streams.md` (20 streams). The app already stores 10 years of KNMI 344 wind climatology, 94 sources, sites, CBS squares, the 2017 episode. The AI that exists because of the blackout: offline speech-to-text of the airport's ATIS voice broadcast (128.565 MHz, H24 per LVNL eAIP). Killed false lines: NOAA APT decommissioned 2025; EUMETCast and TTN not blackout-safe. | ATIS at night (airport night closure) not checked; PMTiles size not checked. |
| **Wind engineer** | `lib/windsim/station.js` + `StationFeed.svelte`: a station fallback chain *measured* (≤ 75 min) → *held* (≤ 3 h) → *typical* (240°, 3.6 m/s, class D), with a badge on screen. Replays real KNMI 344 hours from the 2017 episode. 10 new tests, 41 pass; svelte-check 0 errors. Measured direction persistence in the episode (p90 change: 40° at 1 h, 60° at 3 h, 90° at 6 h, 150° at 24 h). | Built on `/windsim`, not `/smog`. The last step (most common wind, 240°) is the least cautious choice in an easterly smog episode. |

## Mentors' scores and confidence

Each item 0–10; confidence is the chance the entry wins among eleven teams.

| Round | Mentor | Problem | Insight | Solution | Proof | Next step | Blackout | Demo | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | J (jury) | 6 | 5 | 4 | 4 | 2 | 4 | 3 | **0.12** |
| 1 | T (technical) | 6 | 4 | 4 | 4 | 3 | 4 | 3 | **0.12** |

Trend: round 1 is the first round, so there is no earlier row. Weakest items for both mentors:
next step (no adopter) and demo readiness (nothing shown offline).

## The key result of the round: the lid test (Mentor T)

Made by Mentor T with scratch Node scripts outside the repo, calling the repo's own
`episodeFields`, `samplePoints`, `summarise`, `isStagnant` (`src/visualization/src/lib/plume/episode.js`)
on the bundled 2017 episode and `rotterdam.json`. Not reproduced by the documenter.

NOx, level 1 µg/m³, one sector switched off in the stagnant hours, share of person-hours avoided
(own stagnant hours / the stored lid's 72 stagnant hours):

| Sector off | Stored lid | No lid (class defaults) | Lid fixed at 100 m |
| --- | --- | --- | --- |
| energy (150 m stacks) | 0% | 7% / **14%** | 0% / 0% |
| refining (100 m) | 0% | 1% / 8% | 0% / 0% |
| metals (40 m) | 10% | 0% / 1% | 19% / 18% |
| logistics (15 m) | **24%** | 0% / **3%** | 36% / 34% |
| other (30 m) | 9% | 1% / 1% | 15% / 13% |

Sensitive site-hours above the level:

| | Stored lid | No lid | 100 m | Union of no lid and 100 m | Stored site-hours the union misses |
| --- | --- | --- | --- | --- | --- |
| PM10 ≥ 5 µg/m³ | 3,082 | 413 | 3,366 | 3,377 | 0 |
| NOx ≥ 1 µg/m³ | 10,388 | 23,224 | 7,069 | 24,008 | 532 (5%) |

Meaning: without the lid the headline advice flips (energy becomes the best lever); a fixed 100 m
lid misses 35% of the stored NOx site-hours. Only an ensemble of lids, warned on the union, is
honest.

## Decisions taken this round

Both mentors asked for one story; I record their joint recommendation as the team's working
decision (they agree on every point below).

1. **Story:** the 08:00 school-run hour of Tue 24 Jan 2017 (Ideator A) is the spine; the measured
   Geulhaven SO₂ spike is "it happens here" context only, never on the same slide as the
   low-stack insight (fumigation, Mentor T).
2. **Blackout mechanic:** a missing input makes the warning wider, never silent (Ideator B).
3. **Missing lid:** lid ensemble (e.g. 100/150/200/300/400 m plus class default), warn on the
   union, test that dropping an input never removes a site or hour. Replaces both the current
   code (class default) and "take 100 m".
4. **Silent wind:** after the hold limit, a cone around the last direction that widens with age
   (spread from the measured persistence), at low speed, union of sites. The 240° typical wind is
   context only. A missing stability class at night is not D.
5. **AI:** autonomous triage (the brief's own words) plus offline speech-to-text of an ATIS
   clip, recorded or labelled synthetic, values shown for a person to confirm. No LLM writes or
   decides warnings live.
6. **Language:** ranking ("ranked first", "in the plume footprint"), never "exposed above a
   level".
7. **Demo:** served from the laptop on localhost (production build), Wi-Fi off; not `file://`
   from a USB stick. One pre-printed call sheet as the prop.
8. **Dropped:** `/plume3d` and remote 3D tiles; LBM street wind as a section (one 10 s shot at
   most, offline only); live LLM warnings; LoRa, EUMETCast, Meteor LRPT, AIS as demo items;
   "it is a static build" as the blackout answer; noses as sensors; concentrations as health
   levels; the 72–432 page atlas; the "port flares" story; NOAA APT; unconditioned climatology
   ensemble; two-thermometer lid height (yes/no inversion flag at most); live printing; live ATIS
   reception on stage.

## Steering for round 2

| Who | Do | Stop | Expected |
| --- | --- | --- | --- |
| Ideator A | Timed 5-min script (45/45/120/45/30 s); call sheet content from a run in the repo; persona site after the lid ensemble; uncertain lid inside the story | "100 m worst case", "above 5 µg/m³", USB double-click, more channels | Script, sheet as a file, every channel marked checked or assumed |
| Ideator B | Three hardest technical and AI questions with answers; attack the station chain, the ensemble and each demo failure point; check the rival (AIR × Data-driven) | New alternatives | Ranked top-3 risks with fixes, one cut |
| Data scout | Who issues smog warnings in Rijnmond (one adopter, with source); an ATIS sample and phrase format; ATIS night operation; PMTiles size and licence; a stored lid range (ERA5 BLH) and the full-year KNMI 344 hourly series | Widening the catalogue | Files or numbers in the repo, checked/assumed marked |
| Wind engineer | (1) lid ensemble with union and monotonic tests; (2) widening cone instead of 240°; (3) wire the ladder into `/smog` with a cached forecast and its age; offline base style if time | `/windsim` work | `npm test` green, svelte-check 0 errors, a production build served on localhost with the network off, written down |
| Documenter | One-page concept, numbers list with sources, demo runbook, five-slide pitch skeleton | Long file summaries | A concept a juror repeats after one reading |

## Not checked by the documenter

The app offline, a production build, Ideator A's figures and Mentor T's lid tables (both from
scratch scripts not in the repo), any communication-channel assumption.
