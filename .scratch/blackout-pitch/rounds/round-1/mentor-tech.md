# Round 1 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
participant files, `data-streams.md`, the harness README, the blackout condition, and the code in
`lib/windsim/station.js`, `StationFeed.svelte`, `lib/plume/gaussian.js`, `episode.js`,
`SmogView.svelte`, `forecast.js`, `MapLibreMap.svelte`, `vite.config.js`. There is no
`concept.md` yet.

What I ran myself:

- `npm test` in `src/visualization`: **41 pass, 0 fail** (matches the wind engineer).
- **The lid test Ideator B asked for** (scratch Node scripts outside the repo, using the repo's own
  `episodeFields`, `samplePoints`, `summarise`, `isStagnant` on the bundled 2017 episode and
  `rotterdam.json`; the sources are built as `SmogView.svelte` builds them). Three cases: the
  stored ERA5 lid; no lid (`mix` undefined, so the per-class defaults E 400 m, F 200 m, which is
  what the code does in a blackout today); and a fixed 100 m lid (Ideator A's "worst case").
  Results below. I did not run a build, did not open any page, did not test anything with the
  network off.

## The lid result (the most important finding of this round)

NOx, level 1 µg/m³, one sector switched fully off in the stagnant hours. Share of person-hours
avoided. "Own" uses the stagnant hours as that case defines them; "2017" uses the 72 stagnant
hours of the stored lid, so the two cases are compared on the same hours.

| Sector switched off | Stored lid (own) | No lid, class defaults (own / 2017 hours) | Lid fixed at 100 m (own / 2017 hours) |
| --- | --- | --- | --- |
| energy (150 m stacks) | 0% | 7% / **14%** | 0% / 0% |
| refining (100 m) | 0% | 1% / 8% | 0% / 0% |
| metals (40 m) | 10% | 0% / 1% | 19% / 18% |
| logistics (15 m) | **24%** | 0% / **3%** | 36% / 34% |
| other (30 m) | 9% | 1% / 1% | 15% / 13% |
| Total person-hours, no action | 11.65 M | 25.20 M | 7.88 M |
| Stagnant hours (own definition) | 72 | 28 | 83 |

**Ideator B is right: without the lid the headline finding flips.** With the class defaults,
switching off energy becomes the best lever and logistics almost does nothing. With the lid at
100 m the finding holds and gets stronger. So the insight is blackout-proof only if the page says
what lid it assumes, and the choice of lid decides the advice.

**Ideator A's rule "no lid: take 100 m, the worst case; the list can only grow" is false.** In
this model a plume that rises above the lid gives zero at the ground (full penetration), so a low
lid removes the tall stacks from the map. Sensitive site-hours above the level:

| | Stored lid | No lid | 100 m | Union of no lid and 100 m | Stored site-hours the union misses |
| --- | --- | --- | --- | --- | --- |
| PM10 ≥ 5 µg/m³ | 3,082 | 413 | 3,366 | 3,377 | 0 |
| NOx ≥ 1 µg/m³ | 10,388 | 23,224 | 7,069 | 24,008 | 532 (5%) |

For PM10 a 100 m lid covers everything the stored lid finds; the class default would hide 87% of
the site-hours (2,680 of 3,082). For NOx the 100 m lid misses 35% of the stored site-hours
(3,630), and even the union of two lids misses 5%, because the true lid sits between them for
some hours. **The honest blackout rule is a lid ensemble** (for example 100, 150, 200, 300, 400 m
and the class default), warning on the union, with a test that removing an input never removes a
site. This is cheap: concentration is linear in emission and the per-hour field takes well under
a second per lid.

A second physics warning, not computed: the measured SO₂ spike at Geulhaven (326 µg/m³, 13:00,
21 January, "as the morning lid lifted") looks like **fumigation**: a rising lid reaching plumes
from tall stacks that sat above it and mixing them down. Our model sets those plumes to zero.
Do not put that spike next to "the low stacks, not the big emitters" in the same slide: a
dispersion person on the jury will say it shows the opposite. Use it only as "it really happens
here", or first check what the model gives at Geulhaven at 13:00.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 6 | Rotterdam, a stagnant January, day nurseries at the school-run hour, a measured spike. The persona is invented, and who makes the call (DCMR, GGD, Veiligheidsregio) is still open. |
| Insight | 4 | "Low stacks under the lid" is a good insight, but as coded it flips when the blackout removes the lid (above). It survives only as "under a low lid", stated as an assumption, or as an ensemble. |
| Solution | 4 | Four directions (call sheet, smog atlas, ATIS plus speech, station chain), no sentence agreed, no concept file. AIR × AI fit still weak. |
| Proof | 4 | Real model numbers from the repo's code, 41 green tests, a real fallback chain in code. But magnitudes are 6 to 400 times below the stations, hourly timing r ≈ 0, ranking checked on four stations, stacks assumed. |
| Next step | 3 | No adopter named; every channel (NL-Alert, Rijnmond radio, DCMR control room, port sensors, ATIS at night) is assumed, not checked. |
| Blackout resilience | 4 | The station chain is a real, tested, honest piece. But the map is remote on every page, the forecast is not cached, and the chain's last step is wrong for smog (below). Nothing has been run offline. |
| Demo readiness | 3 | No offline run, no production build tested, blank base map offline, the USB-stick plan will not work as described (below), live printing is a risk. |

**Confidence that this entry wins among eleven: 0.12.** The base is stronger than most teams
will have (a real dispersion model, real Rotterdam data, tests), but nothing yet is shown working
offline and the central insight is not robust to the blackout as coded.

## Verdict

A good start with a real foundation and one honest piece of new code. The team has correctly
found where the blackout hurts (inputs and outputs, not compute), and Ideator B found the real
hole: the lid. I checked it: without the lid the advice flips, and with Ideator A's "100 m worst
case" the NOx list shrinks rather than grows. That is not a reason to give up the insight; it is
the best material for the blackout story if the page runs a lid ensemble and warns on the union,
and says so on screen. The station chain is well built and tested, but its last step hands a
ventilated south-westerly to a stagnant easterly smog night, which is the opposite of cautious.
The demo is not yet runnable offline: OpenFreeMap is hard-coded in three map components and the
forecast is not stored. Next round: one story, one adopter, offline map, lid ensemble, cautious
wind fallback, and a full offline dry run on a production build.

## Must fix

1. **Lid ensemble with a monotonic union.** Replace "missing lid → class default" (today's code)
   and "missing lid → 100 m" (Ideator A) with an ensemble of lids, warn on the union of sites,
   and add a test that dropping any input never removes a site or an hour. Show "lid unknown:
   warning for every lid from 100 to 400 m" on screen.
2. **The station chain's last step must be cautious, not typical.** After the hold limit it jumps
   from 80°, 3.0 m/s to 240°, 3.6 m/s, class D: from the smog wind to a clean, ventilated wind,
   which clears the map exactly when we know least. For warnings: widen a direction cone around
   the last reading with age (the wind engineer already measured the spread: p90 40° at 1 h,
   60° at 3 h, 90° at 6 h, 150° at 24 h, from one episode), keep a low speed, and warn on the
   union. Show the climatological wind only as context. Also: a missing stability class
   defaults to D; at night with light wind that is not cautious (E or F would be).
3. **Offline base map.** `MapLibreMap.svelte`, `PlumeMap.svelte` and `WindMap.svelte` load
   `https://tiles.openfreemap.org/styles/positron`. Offline the plume floats on nothing. Either a
   local PMTiles extract with local glyphs and sprite, or a plain style built from data we hold
   (CBS squares, site points, a stored river and city outline). The second is lower risk by
   tomorrow.
4. **Cache the last forecast** (`forecast.js` only fetches) with its issue time, and open it when
   the fetch fails, with its age on screen.
5. **The demo must be served, not opened from a USB stick by double-click.** The build is
   SvelteKit with ES modules and `fetch` of `rotterdam.json` and the episode; from `file://` the
   browser will block those (I did not test it; this is standard browser behaviour). Serve the
   `build/` folder from the laptop itself (`npx vite preview` or any static server on
   localhost) with Wi-Fi off. Do a full dry run that way, today.
6. **Numbers in words a jury cannot break.** "401,080 residents above 5 µg/m³" is the industrial
   contribution only, from a model 6 to 400 times below the stations. Say "in the plume
   footprint" or "ranked first", never "exposed above a level", and never show the 5 µg/m³ as a
   health threshold.
7. **Separate the SO₂ spike from the low-stack insight** (fumigation, above), or check the model
   at Geulhaven at that hour first.
8. **One sentence, one story, one adopter** in `concept.md` before round 2 ends.

## Drop

- `/plume3d` and the remote 3D tiles from the demo.
- NOAA APT in any slide (decommissioned 2025, the scout checked); EUMETCast as more than one line.
- LoRa mesh as the lead; the "plants flare when the network fails" story (no evidence).
- Live ATIS reception on stage (no hardware, airband reception indoors is unreliable). A recorded
  or clearly labelled synthetic clip, or the wind typed in, is enough.
- An LLM writing warnings live in an emergency. If language AI is used, texts per weather state
  are generated beforehand, reviewed, and stored.
- An unconditioned climatology ensemble ("in 8 of 10 plausible winds"): from the whole wind rose
  almost every school is in some plume. Condition it on the last known wind and its age.
- The two-thermometer inversion proxy as a lid height. As a yes/no "inversion tonight" flag it is
  sound physics, but a roof sensor is biased by the roof surface and gives no height; use it only
  to choose the low end of the lid ensemble.
- Live printing on stage; bring the sheets printed from the same page.

## Answers to the open questions put to me

- **AI.** The honest AI here is perception, not decision: offline speech-to-text that turns an
  ATIS clip or a phoned-in observation into wind, cloud and a complaint point, with the parsed
  values shown for a human to confirm. The physics decides. That is defensible to a technical
  juror; an LLM deciding whom to warn is not.
- **Ranking versus level.** Ranking only, with the measured spike as context. Never a level.
- **Paper path.** Yes: the paper path is the only output that needs no assumption about SMS,
  NL-Alert or radio. Keep the other channels as "assumed, to confirm with the Veiligheidsregio".
- **ATIS details to get right if used.** Wind in knots; ATIS and tower winds are given in
  magnetic degrees, METAR in true (a few degrees here, small against a 30° sector, but say it if
  asked). The scout found "H24" in the eAIP; Rotterdam The Hague Airport has a night closure, and
  the smog hours are at night, so check that the broadcast really runs then before building the
  story on it. I have not checked this.

## Guidance per participant

**Ideator A (users and impact).** Keep the nursery at 08:00 and the call sheet: it is the
strongest human moment this round. Stop calling 100 m "the worst case" and stop claiming the list
can only grow; my run shows it shrinks for NOx. Rewrite the story so the uncertain lid is part of
it ("we do not know the lid tonight, so we warn for every lid"). Name one adopter and one caller
and check who that really is. Replace "above 5 µg/m³" with ranking language. Drop the USB
double-click; the laptop serves the page. Next round I expect: a 5-minute script with seconds per
beat, the one sentence, the call sheet's exact content (which fields, which sites, from which
run), and every channel claim marked checked or assumed.

**Ideator B (contrarian and edge).** Your lid critique was the best contribution of the round,
and it is now confirmed with numbers (see the tables above); use them. Next: attack the
station chain's climatology step and the "ensemble" idea in the same way, and attack the demo's
failure points one by one (map, build, file://, projector, printer). Narrow the smog atlas to the
stagnant states and count the pages from real bins, or drop it to a lookup in the app. Stop
adding alternatives (noses as sensors stays a 15-second closer at most). Expect: a ranked list of
the three things most likely to lose us the jury's technical question, each with the fix.

**Data scout.** The catalogue is honest and useful; the NOAA and TTN corrections saved us from
bad lines. Next: (1) find a stored lid source for the ensemble bounds: ERA5 boundary-layer height
over Rotterdam per month and hour, or at least the 2017 episode's distribution, so the ensemble
range is from data and not chosen; (2) the full-year KNMI 344 hourly series, if it is in
`.cache/plume/` or can be fetched now, so the wind engineer can test the 3 h hold and the cone
spread on more than one episode; (3) check ATIS night operation at Rotterdam and the PMTiles size
for the city bbox. Stop widening the catalogue (20 streams is enough); deepen the three that the
demo uses. Expect: files or numbers in the repo, each marked checked or assumed.

**Wind engineer.** The station chain is clean, tested and honest; good work. Two fixes before
anything new: (1) the post-hold fallback for warnings must be a widening cone around the last
direction at low speed, warning on the union, not a jump to the typical 240°; the typical wind
stays on screen as context only; (2) wire the same chain into `/smog` and `/plume`, with the lid
ensemble and the union (must fix 1, 2), and add tests that dropping an input never removes a
site. The `/windsim` LBM stays as a 10-second wow, not the core. If time remains, the offline base
style from stored data (must fix 3), coordinated with whoever owns the map components. Expect:
`npm test` green with the new monotonicity tests, svelte-check 0 errors, and a production build
served on localhost with the network off, with what you saw written down.

**Documenter.** Write `concept.md` with one sentence, one adopter, one story, the decisions and
the open checks. Record the lid result as a decision ("missing lid: ensemble and union"), with
the table and how it was made (scratch script on the repo's `episode.js`, not in the repo). Keep a
running list of every number we will say on stage, its source and whether it is model or
measured. Start the demo runbook: what runs, from where, in what order, with the network off,
and the fallback if a step fails. Expect: a concept a juror could repeat after one reading, and
no number in it without its source.
