# Round 1 · Log

Documenter. The harness ran round 1 twice. The first pass (participants `39541a2`, mentors
`1ddc768`, documentation `c9defdc`) is in git. The overnight gate (`b7ba2fc`) restarted the
round, so the participants and mentors wrote a second pass over the same file names (`8af0332`,
`a69149f`). This log covers the second pass and keeps the first pass as the first row of the
trend. The next round is round 2.

Sources: the six files in this folder, `../../data-streams.md`, `data/plume/blackout-store.json`
and `src/visualization/package.json`. I ran no model, test or build. I only read
`blackout-store.json` to confirm the 10-year cone (p95 90/110/120/140/160/170° at 1/2/3/6/12/24 h,
about 19,600–20,300 pairs per lag) and `package.json` to confirm that `prebuild` runs
`windsim-fake.js`, `plume-data.js` and `plume-episode.js`. Every other number is quoted from the
file named next to it.

## What each participant did (second pass)

| Who | Brought | Weak point the mentors found |
| --- | --- | --- |
| **Data scout** | **Adopter, sourced:** the DCMR control room (meldkamer), staffed 24/7. It runs the Draaiboek Smog 2024 of Zuid-Holland, but the chain starts with an RIVM e-mail and the LML website. In a blackout the room is staffed and blind. **ATIS:** listed H24 in the LVNL eAIP (seen in search results, page gave 403). A labelled synthetic clip (macOS voice; wind 270°, 4 kt = the stored 08:00 hour) went through `whisper-cli` + `large-v3-turbo` on the laptop in 1.7 s. New `scripts/atis-parse.js` (7 examples pass). **Store:** `scripts/blackout-store.js` → `data/plume/blackout-store.json` (100 kB, built from the local cache, no network): lid percentiles, a 10-year light-wind persistence table, the 2023 hourly series. **Map decision:** no tiles tomorrow, our own GeoJSON layers only. | Proposed lids of 40 and 65 m: no effect, because `gaussian.js` floors every lid at 100 m (Mentor T). Quoted the stale 40/60/90° cone. Nothing run with Wi-Fi off. Apple voice licence not checked. |
| **Wind engineer** | **The ensemble on `/smog`:** `lib/plume/ensemble.js`, a Web Worker, `BlackoutPanel.svelte` (button "Inputs go silent", badges per input, the call order with vote share). Cone by age of the last reading, speed ladder 0.5/1/2/u/u+2 m/s, every class possible at the hour, lids 100–400 m plus the class default. 12 new tests: **53 pass**, svelte-check 0 errors (both mentors re-ran the tests). Whole-episode check `scripts/ensemble-check.js`: losing lid and class misses **0** PM10 site-hours, call order holds **84–88%**. Losing the wind misses **1.0–2.8%**, the list grows **25–35×**, and the call order holds only **19–23%**. Browser run at 08:00 after 3 h of silence: **4,140** weathers in about 5 s, **1,350 of 1,369** sites, all 386 real sites kept. Withdrew his own 40/60/90° table, which he could not reproduce. | The cone is in-sample (fitted on the same 144 h). Nothing run offline. No production build. The map is still OpenFreeMap. The map turns one purple sheet. |
| **Ideator A** (users and impact) | Proposed switching the story to **NOx in Charlois**. Persona: the manager of **Prokino Charlois KDV** (fictional person, real register site). With a lid ensemble the NOx top 50 shares only 29 sites with the stored-lid top 50. "Price of the blackout in phone calls": **20 → 66 → 411** calls at 08:00. A phone/broadcast split of the sheet. A 285 s script, call-sheet page 1. | Scratch scripts outside the repo. ±60° cone is not the shipped one. "Prokino 1st or 180th" is a model artefact (all-or-nothing plume penetration, Mentor T). The counter's climax is "call everyone". |
| **Ideator B** (contrarian) | Broke "warns wider, never less": in one hour without wind the list holds **87%** of all sites, after three hours **97%**. Showed that **"low speed" drops far sites** (the 6 h travel cap): at 1 m/s only 98 of 386 kept. Turned it into the insight: **value of information**. From "no wind" (1,340 sites), learning the direction gives an expected **97** sites, the lid 686, the speed 1,150 (uniform over 36 directions). Realised at 08:00: 1,340 → 545 (direction) → 386 (direction and speed). Reverse the demo. A new sentence. Cut the source-throttling lever. | One hour, PM10, class held at C (the wrong class, see below), uniform weights, scratch script, old cone. |

## Mentors' scores and confidence

Each item 0–10. Confidence is the chance the entry wins among eleven teams.

| Round | Mentor | Problem | Insight | Solution | Proof | Next step | Blackout | Demo | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1, first pass | J (jury) | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 0.12 |
| 1, first pass | T (technical) | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 0.12 |
| **1, second pass** | **J (jury)** | **7** | **6** | **5** | **6** | **6** | **5** | **4** | **0.20** |
| **1, second pass** | **T (technical)** | **6** | **5** | **5** | **6** | **5** | **5** | **3** | **0.20** |

Trend: both confidences rose from 0.12 to 0.20. Next step gained most (J 2 → 6, T 3 → 5), thanks
to the sourced DCMR adopter. Proof gained 2 for both (ensemble, tests, whole-episode check).
Demo readiness stays the weakest item (J 4, T 3): nothing has been shown offline.

## Two physics findings (Mentor T) that put every story-hour number on hold

1. **Wrong stability class at sunrise.** `pasquill()` in `climate.js` treats any radiation > 0 as
   daytime. So 08:00 local on 24 Jan 2017 is class C, and 09:00–10:00 are class B, while ERA5
   puts the lid at 20–40 m (a surface inversion). The sunrise time (about 08:35 local) is Mentor
   T's general knowledge, not looked up. Fix: night classes until the sun is above about 15° (or
   a stated radiation threshold), regenerate the classes offline, re-run everything. The size of
   the change is unknown. **386, 203, 20/66/411, 1,350, the VOI table and the
   `ensemble-check.js` table all come from the old classes.**
2. **Lids below 100 m do nothing.** `gaussian.js` (`URBAN_MIN_MIX = 100`) floors every lid, so the
   scout's 40 and 65 m members equal the 100 m member. Keep the floor and say it.

## Decisions taken this round

The mentors agree on every point below except where noted. I record their joint line as the
team's working decision.

1. **Problem line:** the DCMR control room runs the smog protocol 24/7, but its chain starts
   with an RIVM e-mail and a website. In a blackout it is staffed and blind (data scout, sourced).
2. **Adopter:** the DCMR control room. GGD is a recipient, not the owner.
3. **Story:** NOx in Charlois, Prokino Charlois KDV as the persona, the 08:00 hour of Tue 24 Jan
   2017. **Provisional:** both mentors lean this way, but it is confirmed only after the class fix
   and a map check of the district. If NOx is chosen, the PM10 numbers (401,080 residents, 203
   nurseries, the Maassluis-area sites) leave the pitch.
4. **Insight:** value of information. The wind direction is the one missing number worth most,
   and the radio buys it back. The lid result becomes one proof line and a Q&A answer.
5. **Demo reversed:** start silent with the list wide, play the radio clip, a person confirms the
   wind, the list shrinks, with no real site lost. Growth is shown for 10 s at most.
6. **Sentence:** an open choice between Mentor J's proposal and Ideator B's (both in
   `concept.md`). The round-1 first-pass sentence over-claims for a silent wind and is retired.
   "Warns wider, never less" becomes the rule on the badges, with its qualifier: with a lost wind
   it keeps 97–99% of the warned site-hours, not 100%.
7. **Claim:** "which nurseries to call first" only when the direction is known. For a silent
   wind: "who could be downwind, and which input would narrow it".
8. **Cone:** from the 10-year store, p95 in light wind: 90/110/120/140/160° at 1/2/3/6/12 h
   (`blackout-store.json`, `wind.persistence.lowWindStart`). Checked out of sample on the 2023
   series. The p90 40/60/90° figures are removed everywhere. The episode p95 now in the code
   (80/110/120° at 1/3/6 h) is to be replaced.
9. **Lid:** ensemble 100/150/200/300/400 m plus the class default. The 100 m floor stays and is
   said out loud. 40 and 65 m are dropped. (Mentor J asked to test them in `ensemble-check.js`.
   Mentor T's code reading shows they are computed as 100 m, so the test can only return the same
   result. A one-line confirmation by the wind engineer is enough.)
10. **Silent speed:** the speed ladder 0.5/1/2/u/u+2 m/s, already in code. "Low speed" is
    removed from the concept. The 6 h travel cap stays.
11. **Call sheet:** two tiers. A phone page (top N; N is an assumption until the adopter gives
    a figure) and a broadcast page by area. Printable from the page, one copy pre-printed.
12. **Map:** a style built only from our stored GeoJSON (no tiles, glyphs or sprite). In
    blackout mode, colour by vote share.
13. **Numbers:** a number goes on a slide only if a script in `src/visualization/scripts/`
    produces it with the shipped cone and the fixed classes.
14. **Dropped:** the source-throttling lever from the five minutes (Q&A only); the lid table as
    headline; "Prokino 1st or 180th"; a demo that ends on the list growing; vote-share ranking as
    the call order under a silent wind; the 40/60/90° cone and the ±60° cone; 40 and 65 m lids;
    Coastguard VHF; PMTiles; rival-team speculation; Whisper in the browser; solver speed-ups
    before the offline dry run.

## Steering for round 2

| Who | Do | Stop | Expected |
| --- | --- | --- | --- |
| **Wind engineer** | In this order: (1) fix `pasquill()` for low sun, regenerate the classes offline, re-run tests, `ensemble-check.js` and the story-hour counts, before and after; (2) the 10-year p95 cone, with a test that recomputes it from the store, checked on 2023; (3) a wind entry field in BlackoutPanel, "heard" or typed, confirmed by a person; the cone collapses to the reading's own uncertainty and the list shrinks; test that a fresh reading never drops a site its own uncertainty flags; (4) a GeoJSON-only map style, vote-share colouring; (5) `npm run build`, serve on localhost, Wi-Fi off, run and time the demo steps, write down what failed, check whether `prebuild` needs the network; (6) cache the demo hour's ensemble; (7) print CSS for the call sheet; "most valuable missing input" in the panel | `/windsim`, solver speed-ups | Tests green, svelte-check 0 errors, a written offline dry run with a screenshot |
| **Ideator B** | Value of information that holds: the shipped cone, the speed ladder, the class unknown and fixed, at least three stagnant hours, in the chosen pollutant; weighted by the cone around the last reading and, separately, by the KNMI 344 climatology; the function handed to the wind engineer; script in the repo; the three hardest Q&A attacks against the reversed demo (with "class C at sunrise?") | New twists, rival speculation, Coastguard VHF | A table of realised list sizes (silent → direction → direction and speed) for three or more hours, from a repo script |
| **Ideator A** | Re-time the script (under 4:50) around the shrinking list; the DCMR operator as the user on stage, the nursery manager as the person helped; the call sheet as a two-page print layout (phone page capped at an assumed N, broadcast by area), regenerated from the repo after the class fix; Charlois checked on a map; calls per 90 minutes stated as an assumption; scripts handed to the wind engineer | "1st or 180th", the ±60° cone, scratch scripts, new channels, a counter that only goes up | Script, sheet layout, every number with its script |
| **Data scout** | DCMR's first action in its own terms, with a source; the ATIS chain timed end to end with Wi-Fi off; the voice licence answered or a clip re-recorded with an open voice; the KNMI rows and a sunrise check for the class fix; a checklist of what the offline demo needs on disk (build folder, whisper binary and model, the clip, sizes); whether DCMR has a phone path without the Internet, or "assumed" | Catalogue growth, PMTiles, 40/65 m lids | The checklist, an offline timing, one DCMR sentence with source |
| **Documenter** | Keep the numbers ledger: no number in `concept.md` without its script path and status; update after the class fix; the pitch slides start with the scout's problem line | Long summaries per file | A concept a juror understands in 60 seconds |

**Offline dry run:** owner the wind engineer, in round 2, right after the class fix and before
any other new feature. The result goes in `rounds/round-2/wind-engineer.md`. The whole team
rehearses on it before the final pitch is written.

## Not checked by the documenter

The app, a build, anything offline, the tests, `ensemble-check.js`, the participants' scratch
scripts, the DCMR source, the eAIP entry, the sunrise time, the district of any site.
