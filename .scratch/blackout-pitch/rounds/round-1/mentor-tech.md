# Round 1 (second pass) · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. The harness re-ran
round 1; my first round-1 review is in git (`1ddc768`). This file replaces it and reviews the
second pass: the four participant files, `concept.md`, `data-streams.md`, and the code the
participants added (`lib/plume/ensemble.js`, `ensemble-worker.js`, `ensemble.test.js`,
`BlackoutPanel.svelte`, the `SmogView`/`PlumeMap` changes, `scripts/ensemble-check.js`,
`scripts/atis-parse.js`, `scripts/blackout-store.js`, `data/plume/blackout-store.json`). I also
re-read `gaussian.js`, `climate.js` (`pasquill`) and `scripts/plume-episode.js`.

What I ran myself:

- `npm test` in `src/visualization`: **53 pass, 0 fail** (matches the wind engineer).
- `node scripts/atis-parse.js --test`: **7 of 7 pass**.
- Read `data/plume/blackout-store.json`: the fields the scout names exist. Low-wind winter nights,
  lid values `[30, 40, 65, 120, 220, 372, 480]` m, n = 2,747. Low-wind wind turn, p50/p75/p90/p95:
  1 h 20/40/70/90°, 3 h 30/60/90/120°, 6 h 40/70/120/140°, 12 h 50/90/140/160°.
- Read the story hours from `episode-2017-01.json` (below).

Not done by me: no build, no page opened, nothing with the network off, `ensemble-check.js` not
re-run (I take the wind engineer's table as reported), Ideator A's and B's scratch scripts not
re-run.

## Two physics findings this round

### 1. The story hour's stability class is wrong (B/C on a January sunrise under a 30–40 m lid)

The stored hours around the story:

| UTC (start) | local | dir | u10 | class | ERA5 lid |
| --- | --- | --- | --- | --- | --- |
| 05:00Z | 06:00 | 310° | 2 | D | 60 |
| 06:00Z | 07:00 | 260° | 2 | D | 50 |
| **07:00Z** | **08:00** | **270°** | **2** | **C** | **40** |
| 08:00Z | 09:00 | 270° | 1 | **B** | 30 |
| 09:00Z | 10:00 | 270° | 1 | **B** | 20 |

Sunrise in Rotterdam on 24 January is about 08:35 local (07:35Z) **[from general knowledge, not
looked up]**. `pasquill()` in `climate.js` treats **any** radiation above 0 W/m² as daytime and
picks at least "slight insolation". With u < 2 m/s that gives class B, and with u = 2 m/s it gives
class C. Turner's method keeps the night classes until about one hour after sunrise, and
"slight insolation" means a solar elevation of 15–35°. In late January at 08:00–10:00 the sun
stands at 0–10°. So the story hour is classed as slightly unstable, and the next two hours as
unstable, while ERA5 puts the lid at 20–40 m, i.e. a strong surface inversion. A dispersion juror
who asks "what class did you use at 08:00?" breaks the 386 / 203-nurseries figure with one
question. The figure is the concept's headline number for the hour.

What it changes: the nursery counts, the lid result at that hour, Ideator A's Prokino ranks and
Ideator B's value-of-information numbers all come from a class-C hour. The fix is cheap.
Use solar elevation, not radiation > 0: night classes below about 15° (or a radiation threshold
of tens of W/m²). Then regenerate the episode classes offline from the cached KNMI rows
(`.cache/plume/`) and re-run the numbers. The wind engineer's `solarElevation` already exists.
The ensemble partly hides the bug: in the sunrise hour `possibleClasses` allows all six
classes, so the union is fine. But every "truth" row in `ensemble-check.js` uses the stored
class. **I have not re-run anything with corrected classes; the size of the change is unknown.**

### 2. The data scout's low lids (40, 65 m) are a no-op in this code

`gaussian.js` floors every observed lid at `URBAN_MIN_MIX = 100` m (line 92, `mixingHeight`).
A 40 m member and a 65 m member are computed as 100 m, the same member twice. The scout's
proposal (40/65/120/220/370) does not change the model unless the floor is changed. Keep the
floor: an urban mixed layer of at least about 100 m over a warm city is a defensible
assumption, and ERA5's 30 km cells undershoot over cities. But **say on screen and in Q&A that
the floor exists**, because ERA5 itself says 20–40 m at the story hours. Use the scout's
distribution only for the top of the ensemble (p90 372 m, so 400 m covers it). Drop the 40/65 m
proposal.

### 3. Smaller physics notes

- **All-or-nothing penetration makes the lid ranks jumpy.** In `plumeRise`, a plume that rises
  above L contributes zero at the ground (`above`). Ideator A's "Prokino is 1st, 1st, 180th, 4th,
  13th, 3rd across the six lids" is mostly this switch flipping single sources in and out.
  Real penetration is partial (AERMOD-type schemes split the plume). "1st or 180th" as a stage
  line invites "that is your model's step function, not the atmosphere". Use "flagged by 5 of 6
  lids" (robust), not the 180th.
- **The 6 h travel cap** (`TRAVEL_HOURS`, `gaussian.js` line 179) is why a lower speed shortens
  the plume. Ideator B found it; the speed ladder 0.5/1/2/u/u+2 fixes the effect in the ensemble.
  It is still a steady-state Gaussian applied to stagnant air at 0.5 m/s. Say "steady-plume
  screening model" if asked, never "forecast of where the smog goes".
- **Cone width: use the 10-year table, not the episode.** The wind engineer's cone is the p95
  of the 2017 episode, fitted and checked on the same 144 hours (he says so). The scout's 10-year
  low-wind table is out of sample, has about 20,000 pairs per lag and is **wider**: p95 is 90° at
  1 h, 120° at 3 h and 140° at 6 h, against the cone's 80°, 110° and 120°. Use the 10-year p95 and
  re-run `ensemble-check.js` on the 2023 series in `blackout-store.json`. Expect the PM10 miss
  rate (1.0–2.8%) to fall and the union to grow further.
- **Stale numbers are still in circulation.** `concept.md` and the scout still quote the p90 of
  40/60/90°, which the wind engineer can no longer reproduce (he now gets 50/50/80/90°). Ideator
  A uses a ±60° cone and Ideator B ±40/60/90°. So the team has three cone tables and three
  different list sizes for the same hour: 411, 1,188–1,340 and 1,350. One cone, from one file,
  from now on.

## What the round got right

- **The lid ensemble is real, in the app, tested and checked over the whole episode.** For PM10
  no site-hour is missed when the lid and class are lost. For NOx 0.2% is missed, and the call
  order holds at 84–88%. This is the strongest proof the team has, and it is honest
  (in-sample is said).
- **The wind engineer is honest about the bad news.** The wind-silent union is 25–35 times the
  real list, the vote ranking recovers only 19–23% of the PM10 list, and 1–3% is still missed,
  mostly in stagnant hours. He writes "do not pitch who to call first for a silent wind". He is
  right.
- **Ideator B's two findings are correct and important.** (a) "Warn wider" collapses to
  "everyone" within an hour: the page itself showed 1,350 of 1,369 sites after 3 h. (b) "Low
  speed" was not cautious, because of the travel cap. (b) is now fixed in code.
- **The value-of-information twist is the way out of (a), and it is physically sound.** Direction
  is the input that decides which sites a narrow plume reaches; lid and speed mostly scale it.
  This also gives the ATIS clip a job: it buys back the direction.
- **The adopter is sourced.** The scout found the DCMR control room in the Draaiboek Smog 2024:
  staffed 24/7, with a chain that starts with an RIVM e-mail and a website. "Staffed but blind
  in a blackout" is a good, checkable line.
- **The ATIS chain works on the laptop.** A synthetic clip, honestly labelled, goes through
  whisper-cli in 1.7 s, then the parser gives 270°/4 kt, the stored wind of the story hour.

## What is still wrong or missing

1. **Nothing has been run with the network off, and no production build of the current code
   exists.** `build/` is from 00:22, before the ensemble. `prebuild` runs `plume-data.js` and
   `plume-episode.js`, which fetch unless `.cache/plume` covers them; not tested offline.
   This is the third time this is asked.
2. **The map is still OpenFreeMap in all three map components.** The scout decided on "no tiles,
   our own layers"; nobody has built it. Offline the purple envelope floats on nothing.
3. **There is no way to put the ATIS wind into the page.** `BlackoutPanel` has "go silent" and
   "inputs back", but no field for a typed or parsed wind. The demo's AI moment (clip, text,
   wind, the list shrinks) has no path into the app. Whisper runs natively, so the honest
   path is: transcript on screen, then the parsed wind is typed or pasted into a field, and a
   person confirms.
4. **The union is not a call sheet.** 1,350 sites is a regional broadcast. The page needs the
   two tiers (phone and broadcast) and a cap, and the ranking within the phone tier has to be
   defensible. With a known direction and only the lid and class lost, the ranking holds at
   84–88%. That is the regime to pitch, which is why the fresh direction matters.
5. **The story-hour class** (finding 1).
6. **Value-of-information numbers are uniform over directions, for one hour, with the class
   held at C** (the wrong class). They are not yet a slide number.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 6 | Rotterdam, a stagnant January morning, nurseries, and now a sourced adopter whose smog chain starts with an e-mail. The persona's district (Charlois) is not checked on a map. The story hour's numbers rest on a wrong stability class. |
| Insight | 5 | The lid result is solid and in code. The value-of-information line ("the wind direction is worth more than every other input together") is the best candidate. But it is computed for one hour, uniformly weighted, with the wrong class, and not in the app. Three cone tables are in use. |
| Solution | 5 | The product is clear: offline triage on `/smog`, ensemble on what is lost, call sheet. The sentence still promises "which nurseries to call first", and the code shows that is not true once the wind is lost. The VOI rewrite fixes this but is not yet adopted. |
| Proof | 6 | 53 green tests, including monotonicity on real data. A whole-episode check script in the repo, honest in-sample caveats, a browser check (386 of 386 kept), and an ATIS parser with tests. Against: Ideator A's and B's numbers come from scratch scripts outside the repo, and the class bug. |
| Next step | 5 | DCMR control room, with a source; "one laptop, one drill" is concrete. Phones, NL-Alert and radio in a blackout are still assumed. |
| Blackout resilience | 5 | The ensemble runs client-side in workers, the data is stored, the ATIS chain works on the laptop, and missing inputs are badged. But the map is remote, there is no ATIS-to-page path, the forecast is still not cached, and there has been no offline run. |
| Demo readiness | 3 | No offline dry run, no current build, a blank map offline, no wind entry field, 5 s compute per step on a 14-core machine (unknown on the pitch laptop), and the map turns uniformly purple, which is not a picture a jury reads. |

**Confidence that this entry wins among eleven: 0.2.** Up from 0.12: the ensemble is real,
tested and honest, the adopter is sourced, and the value-of-information idea gives the AI and the
blackout one shared story. It stays low because none of it has been shown offline, the AI moment
has no path into the page, and a basic physics question (the class at 08:00) can still break the
headline number.

## Verdict

A strong engineering round. The lid ensemble with its monotonic tests and whole-episode check is
exactly what was asked, and it holds up: losing the lid and the class costs almost nothing. The
same honesty showed the hard truth: once the wind is lost, the union becomes the whole region and
the ranking is weak. So "it knows which nurseries to call first" is false in a wind blackout,
and "warns wider, never less" ends at "warn everyone". Ideator B's value-of-information turn is
the right answer, and it is physically sound: the wind direction is the input that matters, the
airport radio provides it, and the page should show the list collapsing when it arrives.
Two physics problems must be fixed before any number reaches a slide. The story hour is class C
(and the next hours B) on a January sunrise under a 30–40 m inversion, because of a radiation > 0
rule. And the scout's 40/65 m lids are floored to 100 m in the code. The demo is still not
runnable offline: map, build, and the ATIS-to-page path are all missing. Next round must close
those three, with a written offline dry run.

## Must fix

1. **Stability at low sun.** In `pasquill()` (`climate.js`): night classes until the sun is above
   about 15° (or a radiation threshold of tens of W/m², stated), not radiation > 0. Regenerate the
   episode classes offline from the cache, re-run the tests and `ensemble-check.js`, and
   re-compute the story-hour counts. Record the before and after numbers.
2. **One cone, out of sample.** Replace `PERSISTENCE` with the 10-year low-wind p95 from
   `blackout-store.json` (90/110/120/140/160° at 1/2/3/6/12 h). Keep a test that recomputes it from
   the stored file. Re-run the check on the 2023 series, not only on the episode it was fitted
   to. Remove 40/60/90° from `concept.md`.
3. **A wind entry on the blackout panel.** A field for direction and speed, marked "typed / from
   ATIS, confirmed by a person". On entry, the cone collapses to the reading's own uncertainty
   (ATIS in 10° steps, a 2-minute mean: ±10–20°, stated) and the list shrinks. This is the demo's
   AI moment. Without it the clip is a separate show.
4. **Offline map.** A MapLibre style built only from stored GeoJSON (domain outline, CBS squares
   or a coastline/river outline from data we hold, sources, sites), with no glyphs and no
   sprite. In blackout mode, colour by vote share, not by "any member", so the map is not one
   purple sheet.
5. **Production build and offline dry run, written down.** `npm run build` now, while online.
   Then serve `build/` on localhost, turn Wi-Fi off, run the exact demo steps, and record times
   and what failed. If `prebuild` needs the network, say so and keep the built folder.
6. **Precompute the demo hour.** Cache the ensemble result for the 08:00 demo steps (silent, then
   direction known), so the stage does not depend on 4,140 members in 5 s on an unknown laptop.
7. **Numbers from the repo only.** Ideator A's 20/66/411 and Ideator B's VOI table must come from
   a script in `src/visualization/scripts/` with the shipped cone and the fixed classes, or they
   do not go on a slide.
8. **Pitch claim matches the code.** "Which nurseries to call first" only for the case where the
   direction is known (radio or held fresh). For a silent wind the claim is "who could be
   downwind, and what we need to know to narrow it".

## Drop

- The 40 m and 65 m lid members (no-op under the 100 m floor). Say the floor out loud instead.
- "Prokino 1st or 180th" as a stage line (penetration step-function artefact); keep "flagged by
  5 of 6 lids".
- The p90 40/60/90° cone figures everywhere.
- Ranking by vote share as the call order when the wind is silent (19–23% recovery; Ideator B's
  earlier test showed agreement ranking points at the wrong place).
- "Warns wider, never less" as the closing promise without the qualifier. The union keeps 97–99%
  of the warned site-hours when the wind is lost, not 100%.
- Coastguard VHF as a second voice source until someone checks that it exists; it is not needed
  for the demo.
- PMTiles for tomorrow (the scout already parked it).

## Answers to the questions put to me

- **Ideator B, speed ensemble or lift the travel cap?** The speed ladder (0.5/1/2/u/u+2) is the
  right fix and is in code. Do not lift the cap: an unlimited steady plume at 0.5 m/s is worse
  physics than a capped one. Close the last 1–3% by finding which hours miss (the wind engineer's
  plan), not by stretching the plume.
- **Ideator B, uniform weighting over directions?** Not for a slide. Weight by the KNMI 344
  climatology for that month, or better, by the cone around the last known direction (the actual
  blackout situation). The realised figure for the hour (1,340 → 545 → 386, recomputed with the
  fixed class) is the stronger slide anyway: it is what happened, not an expectation.
- **Ideator A, NOx in Charlois or PM10 near Maassluis?** NOx in Charlois is the better story,
  because the lid matters there and it is Rotterdam. Check the district on a map, and re-run after
  the class fix before you commit to it.
- **Ideator A, stored weather as a "perfect forecast"?** Acceptable if said once on screen ("replay
  of 2017: we use the observed weather as if it were last night's forecast"). Better: say the
  replay is a hindcast and the panel's "check against the real inputs" is how we know the union
  holds.
- **Ideator A, say the stale-wind catch on stage?** Yes, in one line. It is the reason the radio
  matters, and it sets up the VOI moment.

## Guidance per participant

**Ideator A (users and impact).** Your NOx-in-Charlois persona and the phone/broadcast split are
the right user story; keep them. Merge your counter with Ideator B's direction: the demo starts in
the blackout with the list wide, then the ATIS wind arrives and the phone tier shrinks to what
one room can call. Stop using "1st or 180th" (model artefact) and ±60° (not the shipped cone).
Stop building numbers in scratch scripts. Give the wind engineer the exact steps and let him put
them in `scripts/`. Next round I expect: the 285 s script re-timed around the shrinking list, the
call sheet page 1 regenerated from the repo after the class fix, Charlois confirmed on a map, and
the per-call capacity (sites per 90 minutes) stated as an assumption with one source or a clear
"assumed".

**Ideator B (contrarian and edge).** The value-of-information turn is the best idea of the round
and it is physically right. Make it hold up: (1) re-run it with the shipped cone, the speed
ladder, the class unknown and the fixed stability, for at least three stagnant hours, not one;
(2) weight directions by the cone around the last reading (the realistic case) and separately by
climatology; (3) give the wind engineer the function so "most valuable next input" can be one
line on the panel. Stop the rival-team speculation and the Coastguard VHF idea. Next round I
expect: a table of the realised list size (silent → direction known → direction and speed known)
for three or more hours, from a repo script, and the three hardest technical questions
re-ranked after the class fix (I would put "class C at sunrise?" on your list).

**Data scout.** The DCMR source and the 10-year store are the most useful data work so far. Two
corrections: the 40/65 m lid proposal is a no-op under the 100 m floor in `gaussian.js` (finding
2), and your "episode p90 40/60/90°" is stale (the wind engineer gets 50/50/80/90°). Next: (1)
give the wind engineer the cached KNMI rows needed to recompute the stability classes with a
solar-elevation rule, and check the sunrise time for 24 Jan 2017 at Rotterdam from a stored
almanac or a formula; (2) record exactly what the offline demo needs on disk (build folder size,
whisper binary and model path and size, the clip) as a checklist; (3) one check that the DCMR
control room has a non-Internet phone path, or mark it assumed. Stop new streams. Expect: the
checklist, and the store's 10-year cone in a form the code can import.

**Wind engineer.** Excellent, honest round. The ensemble, the monotonic tests and the
whole-episode check are the backbone of the proof. In order: (1) the `pasquill()` low-sun fix,
regenerated classes and re-run checks, with before and after numbers (must fix 1); (2) the cone
from the 10-year p95, checked on the 2023 series (must fix 2); (3) the wind entry field and the
collapse of the cone on a fresh reading, with a test that a fresh reading never removes a site
the reading's own ±uncertainty flags (must fix 3); (4) the offline base style and vote-share
colouring (must fix 4); (5) `npm run build`, served on localhost with Wi-Fi off, steps timed and
written down (must fix 5); (6) a cached result for the demo hour. Do not optimise the solver
before 1–5 are done. Expect: tests green, svelte-check 0 errors, and a written offline dry run
with what failed.

**Documenter.** Fix the numbers ledger first. Remove p90 40/60/90°, and mark every story-hour
count (386, 203, 20/66/411, the VOI table) as "to recompute after the stability fix". Record two
decisions: the cone comes from the 10-year store, and the lids keep the 100 m floor, said out
loud. Record the open choice between Ideator B's sentence ("works out which single number it is
missing, gets it from the airport radio") and the current one, and note that the current one
over-claims for a silent wind. Update the runbook. Step 3 becomes: blackout, wide list, ATIS clip,
transcript, typed wind, list shrinks, phone tier printed. Add a fallback per step. Expect: no
number in `concept.md` without its script path, and the offline dry run as a named owner and a
time.
