# Concept · Group 5, AIR × AI, Rotterdam

Current version after round 1. Owner: documenter. Every number has its source; **[model]** =
output of our dispersion model (industrial contribution only), **[measured]** = station or
register data, **[assumed]** = our reasoning, not checked.

## One sentence

**When the Internet goes down, Rotterdam still knows which day nurseries to call first: our AI
listens to the airport radio for the wind, and when even that goes silent, it warns wider, never
less.**

(Proposed by Mentor J, adopted as the working sentence in round 1. Risk: ATIS at night, see Open
issues.)

Considered and not chosen (do not argue again):

- A: "One laptop with our page on a USB stick tells the city which nurseries and care homes to
  call first and which low stacks to ask to throttle, and prints that list on paper." (USB
  `file://` will very likely not load; two messages in one sentence.)
- B: "Our triage still tells Rotterdam which schools and care homes to warn first: from a
  forecast, from a person at a window, or from a printed page." (No AI; the window observer is
  hard to show.)
- Scout: a "silence ladder" from live to cache to climatology. (A mechanism, not a sentence; kept
  as the blackout mechanic.)
- "Our model was built before the Internet existed." (Sounds like an excuse for not using AI.)

## Problem

In a smog episode the air over Rotterdam stalls under a low lid for hours. The people at risk
are small children, the elderly and the sick; the decision that protects them (keep the children
in, close the windows, move the outdoor walk) has to be taken before 08:00. In a global Internet
blackout the usual signals stop: no Luchtmeetnet app, no website, no e-mail from the authority,
no forecast. The computation could still run; the **inputs** (forecast, sensors) and the
**outputs** (apps, e-mail) are what fail.

It happens here: SO₂ at Geulhaven reached 326 µg/m³ at 13:00 on 21 Jan 2017 **[measured,
Luchtmeetnet, via `src/visualization/README.md`]**. Context only; never on the same slide as the
low-stack insight (Mentor T: likely fumigation from tall stacks).

The hour of the story: **Tue 24 Jan 2017, 08:00**, school run after a stagnant night. In the
model's ranking that hour has 203 day nurseries, 153 schools, 26 care homes and 4 hospitals in the
plume footprint **[model, Ideator A, scratch script on `episode.js`, not in the repo; PM10,
level 5 µg/m³ used for ranking only]**.

## Insight

**Under a low lid the low stacks reach the children, not the big chimneys; but you only know
which lever works if you know the lid, and the blackout takes the lid away.**

| Sector switched off in the stagnant hours (NOx, 1 µg/m³) | Stored lid | No lid (class defaults) | Lid fixed 100 m |
| --- | --- | --- | --- |
| energy (150 m stacks) | 0% | 14% | 0% |
| logistics (15 m) | 24% | 3% | 34% |

Share of person-hours avoided on the 72 stagnant hours of the stored lid **[model, Mentor T,
scratch Node script calling the repo's `episodeFields`, `samplePoints`, `summarise`,
`isStagnant` on the bundled 2017 episode; not in the repo]**. The full table is in
`rounds/round-1/log.md`.

So the honest blackout insight: with the lid unknown, the page must warn for every plausible lid
and say so. A single guessed lid either flips the advice (class defaults) or hides sites (100 m
misses 35% of the stored NOx site-hours, Mentor T).

## Solution

The existing `/smog` page (episode triage, source tracing, forecast mode, all client-side) becomes
a blackout-proof **autonomous triage**: it ranks which nurseries, schools and care homes to call
first and which low-stack sectors to ask to cut back, from whatever inputs are left, and prints
a call sheet.

- **AI piece (one):** offline speech-to-text turns the airport's ATIS voice broadcast ("wind 230
  degrees 8 knots") into model input, shown for a person to confirm. Plus the autonomous triage
  itself (the brief's title). No LLM writes or decides warnings.
- **Output:** a ranked call sheet on paper; ranking language only ("ranked first", "in the plume
  footprint"), never a health level.

## Blackout mode

| Question from the brief | Answer |
| --- | --- |
| What runs locally | The production build served on the laptop (localhost); plume model, triage, tracing in the browser (JS, Web Workers). Offline speech-to-text on the same laptop **[to build]**. |
| What data is stored | Already in the app: 94 industrial sources (2024), 19,890 CBS squares, 1,369 sensitive sites, KNMI 344 wind climatology 2015–2024 (87,696 h, 216 bins), the 2017 episode (144 h) **[checked, data scout]**. To add: last forecast with issue time **[to build]**, offline base map **[to build]**. |
| When sensors or services go silent | Ladder, each step with a badge (measured / held / typed / assumed): cached forecast with its age → held or typed wind (ATIS, a station display) → a cone around the last direction that widens with age (p90 spread 40° at 1 h, 60° at 3 h, 90° at 6 h, 150° at 24 h **[measured persistence, 2017 episode only, wind engineer]**), low speed, union of sites. Missing lid → lid ensemble (100/150/200/300/400 m plus class default), union. Rule: **a missing input widens the warning, never silences it**; less information never removes a site (to be tested). |
| What is client-side | Everything at run time; no server. |
| Who still gets helped | Day nurseries, schools and care homes on the call sheet, phoned by the adopter's control room. Phone, NL-Alert and regional radio are **[assumed]** to work without the Internet; the paper path needs no assumption. |

## Demo plan (five minutes, offline)

Runbook draft (Mentor T asked for it; rehearse with Wi-Fi off before the final).

| # | Time | What | Runs from | Fallback |
| --- | --- | --- | --- | --- |
| 0 | before | `npm run build`, serve `build/` on localhost, open `/smog`, then turn Wi-Fi off | laptop | screenshots of each step |
| 1 | 0:00–0:45 | Problem: 06:30, Tue, no Internet; the nursery manager | slide | none needed |
| 2 | 0:45–1:30 | Insight: the lid table, "we don't know the lid tonight, so we warn for every lid" | slide | none needed |
| 3 | 1:30–3:30 | Live: Wi-Fi off on the projector; page opens with cached forecast and its age; play the labelled ATIS clip, the parsed wind appears for confirmation; cut the wind: the cone widens, the list grows, badges change | `/smog` on localhost | recorded screen capture |
| 4 | 3:30–4:15 | Proof: hand the pre-printed call sheet to a juror; the numbers with sources | paper | sheet survives a projector failure |
| 5 | 4:15–5:00 | Next step: the adopter and their first action | slide | none needed |

Pitch skeleton (five slides, the brief's structure): 1 Problem · 2 Insight · 3 Solution and live
blackout demo · 4 Proof · 5 Next step. Content still placeholders.

## Proof

What we can show today: 41 tests pass in `src/visualization` (wind engineer; both mentors re-ran
it). The station fallback chain with badges works on `/windsim` (wind engineer, in a browser).
Nothing has been shown with the network off.

Numbers we may say on stage, so far:

| Number | Meaning | Type | Source |
| --- | --- | --- | --- |
| 326 µg/m³ SO₂, Geulhaven, 13:00, 21 Jan 2017 | it happens here | measured | Luchtmeetnet via app README |
| 203 day nurseries in the footprint, 08:00 24 Jan 2017 | the hour | model | Ideator A, scratch script, not in repo |
| 24% / 0% person-hours avoided, logistics / energy off, stored lid | low stacks matter | model | Mentor T, scratch script; matches app README |
| 3% / 14%, same, no lid | the advice flips without the lid | model | Mentor T, scratch script |
| 87,696 hours of KNMI 344 wind stored | data on board | measured | `rotterdam.json`, data scout |
| 41 tests pass | engineering | checked | `npm test` |

Limits we say out loud: the model is industrial-only and 6 to 400 times below the stations;
hourly timing r ≈ 0; stack heights assumed per sector (app README). It ranks; it does not give
levels.

## Next step

Adopter (working choice, **[assumed]**, to confirm in round 2): the control room of DCMR
Milieudienst Rijnmond, if it is the body that issues smog warnings in Rijnmond; otherwise GGD
Rotterdam-Rijnmond. First action: keep the page and its stored data on one control-room laptop,
and run one stagnant-night drill with the call sheet. Later: port hydro-meteo masts as a local
wind feed, a lid source (next-step lines only).

## Decisions (round by round)

**Round 1**

1. Story: the 08:00 school-run hour (Tue 24 Jan 2017); SO₂ spike as context only.
2. Sentence: Mentor J's proposal above; the others go to "considered".
3. Blackout mechanic: missing input → wider warning, never silence.
4. Missing lid: ensemble and union (replaces class defaults and "take 100 m").
5. Silent wind: widening cone around the last direction, low speed, union; 240° as context only.
6. AI: autonomous triage + offline ATIS speech-to-text (recorded or labelled synthetic clip).
7. Ranking language only; never health levels.
8. Demo served on localhost from a production build, Wi-Fi off; one pre-printed call sheet.
9. Dropped: `/plume3d`; LBM as a section; live LLM warnings; LoRa, EUMETCast, Meteor, AIS as
   demo items; "static build" as the blackout answer; noses as sensors; the printed atlas; the
   flares story; NOAA APT; unconditioned climatology ensemble; thermometer lid height; live
   printing; live ATIS reception.

## Open issues

| Issue | Owner |
| --- | --- |
| Lid ensemble + union + "warned stays warned" tests, on `/smog` | wind engineer |
| Widening-cone wind fallback; night stability not D | wind engineer |
| Cached forecast with its age | wind engineer |
| Offline base map (outline from stored data, or PMTiles + local glyphs) | wind engineer / data scout (size, licence) |
| Production build served on localhost, full offline dry run | wind engineer, then whole team |
| ATIS sample and phrase format; does ATIS run at night (airport night closure) | data scout |
| Who issues smog warnings in Rijnmond (one adopter, with source) | data scout |
| Stored lid range (ERA5 BLH) and full-year KNMI 344 hours for the hold limit | data scout |
| Persona site after the lid ensemble; call sheet content | Ideator A |
| Top-3 jury attacks with answers | Ideator B |
| Ideator A's and Mentor T's figures come from scratch scripts not in the repo | whoever re-runs them puts the script in the repo |

## Mentors' steering for the next round

Both at confidence 0.12. Mentor J: one story, the ladder on `/smog`, an offline map, an adopter,
the demo rehearsed with Wi-Fi off. Mentor T: lid ensemble and cautious wind fallback with
monotonic tests, served build offline, ranking language, keep the SO₂ spike apart from the
low-stack insight. Per role: see `rounds/round-1/log.md`, "Steering for round 2".
