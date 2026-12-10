# Round 2 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
participant files, the round-2 diff (`git show --stat HEAD`), and in the code `atis.js`,
`ensemble.js` (`possibleClasses`, `plausibleWeather`, the heard wind), `climate.js`
(`pasquill`, `LOW_SUN`), `episode.js` (`localTime`), `scripts/plume-episode.js` (KNMI hour
mapping), `scripts/ensemble-check.js` (the heard case) and `data/blackout/atis-whisper-cases.json`.

What I ran myself:

- `npm test` in `src/visualization`: **64 pass, 0 fail**, 77 s in all, of which the real-data story-hour test takes 58 s. It prints PM10 true 422, heard 1,239 (top-422 holds 23%), held 3 h 1,350; NOx true 208, heard 1,301 (top-208 holds 31%). Matches the wind engineer.
- Read the KNMI hour mapping: `plume-episode.js` puts KNMI HH at `(HH − 1)` UT, so the app's
  "Tue 24 Jan, 08:00" is 07:00–08:00 UT = **08:00–09:00 local**, KNMI HH 8. Confirmed in code.
- Read `atis.js`: the data scout's two parser fixes are **not** in it. `"to niner 0 degrees"`
  normalises to `90 degrees` and the regex `\d{2,3} degrees` accepts it.

Not done by me: no build, no page opened, nothing with Wi-Fi off, `ensemble-check.js`,
`cone-check.js` and `voi.mjs` not re-run (I take their tables as reported; they are mutually
consistent where they overlap: PM10 422 true at the story hour, heard 1,239 in the app and the
test, NOx heard 1,279 in `voi.mjs` vs 1,301 in the test, explained by B's 10° grid vs the app's 5°
grid and ±1 m/s).

## What the round got right

- **All three of my first physics must-fixes are done, tested and regenerated offline.** The
  story hour is class E (sun −1.4° at mid-hour, two independent solar formulas within 0.3°), the
  old rule reproduces all 144 stored classes before the change (so the diff is the rule, not
  the data), and the before/after table is honest (422/227 PM10, 208/106 NOx). The question that
  broke the headline in round 1 now has a one-line answer.
- **The cone is out of sample and stable.** 10-year light-wind p95, leave-2023-out gives the same
  table, 94.6–98.1% on 2023. PM10 misses with a lost wind fell from 1.0–2.8% to 0–0.1%. One cone,
  from one file, with a test. Exactly what I asked.
- **The heard wind has a path into the page** and a test that it never drops a site within its
  own uncertainty (synthetic off-grid winds, and the real story hour). The browser check (1.6 s,
  422 of 422 kept) is the first demo step actually seen working.
- **Ideator B's `voi.mjs` is the most honest analysis so far.** Weighted by 10 years of KNMI 344
  by month and hour, 72 hours, in the repo. It confirms the insight (direction first in 72 of 72
  hours) and it reports the bad news: at our own story hour the list barely moves.
- **The data scout found a real failure mode** (Whisper turned 290° into a confident 90°) and
  turned it into six test cases. That is what a field person does. The offline build under a
  network-denied sandbox (exit 0, 25 MB) settles the "does prebuild fetch" fear.
- **Charlois checked on a map** (PDOK, five sites in the wijk), and the clock inconsistency of
  the clip was found by Ideator A herself.

## What is wrong or missing (in order of risk to tomorrow)

### 1. Still no Wi-Fi-off run of the served page, and the map is still remote

Fourth time asked. The build works offline; serving it and pressing the buttons has not been
done, and all three map components still load `tiles.openfreemap.org`. Offline, the audience sees
a purple envelope on a grey void. This is the single condition the organisers named ("show it")
and the one thing nobody has shown.

### 2. The confident-wrong ATIS wind is still live in the parser

The scout's fix (direction only as exactly three digits ending in 0, at most 360; gust only above
the mean) is not in `atis.js`, and the six cases are not tests. The human confirm step catches it
only if the human listens. On stage a juror who asks "what if it mishears?" should be shown the
refusal, not told about it.

### 3. The climax does not happen at the story hour, and the reason is partly our own choices

At 08:00 the heard wind takes the list from 1,350 to 1,239 (PM10) or 1,357 to 1,279 (NOx). That
is not a collapse. Three causes, two of which are ours, not the atmosphere's:

- **(a) `possibleClasses` allows A–F whenever the sun crosses the horizon in the hour, and all
  six all day in midwinter.** That contradicts the code's own `pasquill()`, which says night
  classes below 15°. Class A needs strong insolation (sun above about 60° in Turner's table
  **[from memory, not looked up]**); B needs at least slight insolation (15–35°). At a sun of 0–15°
  the defensible set is C–F, with C only as the hedge for Turner's "one hour after sunrise" rule.
  On 24 Jan the noon sun is 18.6°, so even the day set is slight insolation only: B–D, never A.
  The ensemble is currently wider than physics allows, and a dispersion juror will ask "you
  allow class A at sunrise in January?". Fix: classes possible by the elevation band the hour
  reaches, not by "up and low". Ideator B's table shows the class step (1,104 → 911 at the story
  hour) is the second biggest cut; part of it comes for free from physics.
- **(b) NOx ≥ 1 µg/m³ is a near-zero threshold.** It flags 1,357 of 1,369 sites when silent (99%).
  At that level a plume capped at 6 h travel reaches the whole city along any westerly, so the
  direction cannot rule much out. This is a choice, not a finding. 1 µg/m³ of industrial NOx
  increment is not a health-relevant level against a Rotterdam NO₂ background of tens of µg/m³
  **[general knowledge, not looked up for 2017]**. Run a threshold sweep (NOx 1/5/10/20, PM10
  2/5/10) for the story hour: silent, heard, truth. Pick the level where the true list is tens to
  low hundreds, and say on screen why that level. Do not pick it by which number looks best; pick
  it by a stated rule (for example: the increment that is a fixed fraction of the alert level),
  and report the sweep in the backup slide.
- **(c) The westerly hour is the worst case for direction.** That is real (B's finding) and
  honest to say.

### 4. The "0 of 30 → 26 of 30" twist is near-tautological as computed

In the replay the heard wind is the hour's own stored wind rounded, and the 26/30 order is
weighted toward that value, so it scores itself. Ideator A spotted the same circularity for the
check line. **The fix is also the fix for her clock problem:** at 07:45 local (06:45 UT) the ATIS
would broadcast a wind from the KNMI HH 7 slot (06–07 UT): 260°, 2 m/s. KNMI's hourly DD is the
mean of the last 10 minutes of the hour **[KNMI convention, from memory]**, so HH 7 DD = 260° is
measured at 07:50–08:00 local, the closest thing we hold to a 07:45 broadcast. Since the pitch
clip must be re-recorded by a teammate anyway (licence), record **260°, 4 kt** and score the 08:00
hour (truth 270°) against it. That turns the demo from self-confirming into a genuine
out-of-sample step, and every number (list, right calls, P) must be recomputed for it. Episode-
wide, add the matching case to `ensemble-check.js`: the previous hour's wind heard 15 min ago
(not 1 h ago at ±90°, which is useless).

### 5. Right calls under a weighted heard wind are not in the app

`envelope()` counts votes uniformly; at the story hour that is 6 of 30 right (B). The 26/30
depends on a triangular weight (1 − Δ/30°) that is **[assumed]**. I accept it as assumed for
tomorrow, on two conditions: it is in the app (one function, a test), and B reports the
sensitivity (uniform, triangular 30°, triangular 45°). If 26/30 drops to 15/30 under a 45°
triangle, the stage says the range, not the best case.

### 6. Smaller

- `npm test` now includes a 58 s real-data test (77 s for the whole run on this machine). Put it behind an env flag or a separate
  `test:slow` script, so the pre-demo check is fast and nobody kills it on stage day.
- No cached demo hour (`story-hour.js` / `story-hour.json`) yet. The live run took 1.6 s on this
  machine; on the pitch laptop unknown. Precompute.
- Source inventory is industrial point sources only. In Charlois traffic is a large share of NOx
  **[assumed, not checked]**. A DCMR juror will ask. The line: "the page ranks where the port's
  stacks could reach; traffic is the background, not modelled". Say it before they ask.
- The 24 Jan 10:00Z hour is still B at 16.6° under a 35 m ERA5 lid (the engineer flags it). It is
  a consequence of the 15° line; fine, but do not use that hour on screen.
- DCMR's pager and phone surviving an Internet outage: still assumed; NCV participation unknown.
  Fine as labelled.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | DCMR's own chain (RIVM e-mail, LML website) sourced from the draaiboek, Charlois checked on a map, one person, one hour. Remaining doubt: industrial-only NOx in a traffic-dominated district. |
| Insight | 6 | "The wind direction is the one input that changes the list" holds in 72 of 72 hours, climate-weighted, from a repo script: real and honest (~3×, 1,357 → 424). But at NOx ≥ 1 the list is near the whole region, so the number is partly a threshold artefact, and at the story hour it barely shows. |
| Solution | 6 | The panel does what the sentence says: knows what it misses, takes a heard wind with a human confirm. The call order under a heard wind is 40% (PM10) / 69% (NOx) uniform; the 80% needs a weighting not yet built. |
| Proof | 7 | 64 tests incl. the low-sun class, the out-of-sample cone and heard-never-drops; whole-episode before/after tables; VOI over 72 hours. Every new number has a script. Against: the story-hour right-calls figure scores itself. |
| Next step | 5 | Unchanged: DCMR, one laptop, one drill. Phone path and NCV assumed/unknown. N = 30 assumed. |
| Blackout resilience | 6 | Build and ATIS chain proven with the network denied, heard wind in the page, stored 10-year cone. But the map is remote, forecast mode not cached, no Wi-Fi-off served run. Told well, not yet shown. |
| Demo readiness | 4 | One heard-wind step seen in the browser (online). Still: blank map offline, parser bug live, no cached hour, no dry run, no clip the team may use, climax that does not move at the chosen hour. |

**Confidence that this entry wins among eleven: 0.27.** Up from 0.20: the physics holes I named
are closed, and the analysis is now more honest than most teams will manage. It stays low because
nothing has been shown offline and the planned climax is flat at the chosen hour.

## Verdict

The strongest technical round so far. The class bug, the in-sample cone and the missing wind
entry are all fixed, regenerated offline, tested and measured before and after. The new analysis
(`voi.mjs`) is honest enough to show that our own climax fails: at the westerly story hour the
heard wind cuts the list by only 6–8%. Do not paper over that with a cleverer metric scored
against itself. Narrow what our own choices widen: classes that physics rules out at low sun,
and a near-zero threshold. Hear the previous hour's wind (260° at 07:45) and score the 08:00
hour against it. Then whatever the list and the right calls do is a real result. And for the
fourth time: tile-free map, Wi-Fi off, served build, timed steps, screenshot. Without that, the
blackout part of the pitch stays told, not shown.

## Must fix

1. **Offline map + Wi-Fi-off dry run, written down with times and a screenshot.** GeoJSON-only
   MapLibre style (domain outline, rivers/coast or CBS wijk outlines, sources, sites), no glyphs,
   no sprite. Serve `build/` on localhost, Wi-Fi physically off, run the exact demo steps.
2. **ATIS parser refuses non-three-digit directions and gusts at or below the mean**, with the six
   scout cases as tests (`safe` field as expected value).
3. **`possibleClasses` by solar elevation band**: below 0°: night classes; 0–15°: C–F (C as the
   hedge); 15–35°: B–D plus the night set only while any part of the hour is below 15°; A only
   above the strong-insolation band. Test: no A or B at the story hour; 21 Dec noon has no A.
   Re-run `ensemble-check.js` (miss rate must stay ~0) and `voi.mjs` at the story hour.
4. **Threshold sweep and a stated rule for the stage level** (NOx and PM10, story hour and
   episode), from a repo script.
5. **Honest heard step**: the pitch clip says 260° 4 kt at 07:45 (KNMI HH 7), the page scores the
   08:00 hour against it, and `ensemble-check.js` gets the "previous hour heard 15 min ago" case.
   Every stage slot (S0, S1, P, right calls) recomputed for that.
6. **Weighted heard votes in the app** if the right-calls climax is kept, with a test and the
   weight-shape sensitivity reported.
7. **Cached demo hour** (`story-hour.js` → `static/plume/story-hour.json`), and the slow test
   moved out of the default `npm test`.

## Drop

- Class A (and B) at a January sunrise in the ensemble.
- NOx ≥ 1 µg/m³ as the stage level unless the sweep and a stated rule justify it.
- "The list collapses when the radio speaks" as a stage line at the westerly hour.
- "26 of 30" as computed (heard = truth). Keep the metric, recompute with the 260° clip.
- The Apple-voice clip in the pitch (licence; scout already settled).
- The 1 h-old heard case at ±90° as evidence for the radio (it is a silent wind by another name).
- Moving the story to the 23 Jan southerly hour (B already rejected it; agree).

## Answers to the questions put to me

- **Ideator B, triangular heard weight (1 − Δ/30°): assumed or sourced?** Assumed is acceptable for
  tomorrow, if it is labelled and the sensitivity to the width (30° vs 45°, uniform) is on the
  backup slide. It cannot be sourced tonight: we hold no ATIS recordings to compare with KNMI DD.
- **Ideator B, NOx ≥ 1 for the stage?** No, not without the sweep (must fix 4). At 99% of sites
  flagged when silent, it is the threshold that makes the list long, not the blackout.
- **Ideator B / both, a direction climatology by month and hour in `blackout-store.json`?** Yes:
  12 × 24 × 36 counts is small, and the panel and the slide must use the same weights offline.
  Data scout builds it from the cache; wind engineer imports it.
- **Ideator A, move the clock to 07:45?** Yes, but then the clip must carry the 07:45 wind, which
  is the HH 7 value (260°), not 270°. Since a teammate re-records the clip anyway, do that. It also
  answers your question 2: the heard wind is no longer the truth.
- **Ideator A, N per caller?** Show "N = 30 per caller (assumed: 3 min per call)"; it lets DCMR
  scale it and costs nothing.
- **Ideator A, silent wind prints only the broadcast page?** Yes. B's numbers (14–32% right) make
  a phone page under a silent wind indefensible, stamp or no stamp.

## Guidance per participant

**Ideator A (users and impact).** The person, the hour, the district and the paper are right;
keep them. Re-record plan: the teammate's clip says 260°, 4 kt, time 0645 Z (07:45 local), and the
08:00 hour is scored against it. Rewrite beat 3d: do not promise a collapse; the visible change is
the cone (240° → 40° wide), the class badge if the cloud is parsed, and the phone page changing
from "none can be ranked" to N rows. Keep every number a slot. Add one Q&A line on traffic NOx
(not modelled). Stop: nothing new on channels or personas. Expect next round: the script with
slots filled from `story-hour.js` (S0, S1, P, right calls), and the silent seconds replaced by the
wind engineer's dry-run times.

**Ideator B (contrarian and edge).** `voi.mjs` is the best analysis in the project, and your
critique of the climax is correct. Next: (1) re-run the story hour with the 260° heard wind
against the 270° truth (no self-scoring); (2) the threshold sweep (must fix 4), with the VOI ratio
and right calls per level; (3) the weight-shape sensitivity (uniform, 30°, 45°); (4) after the
wind engineer narrows `possibleClasses`, re-run the story hour. Stop: new twists. The insight is
fixed; your job is to make its number survive. Expect: one table, story hour, threshold ×
(silent, heard 260°, truth, right calls of 30), from the repo script.

**Data scout.** Excellent field work: the 90° mishearing is the most useful finding for Q&A. Next:
(1) build the direction climatology by month and UTC hour (12 × 24 × 36) into
`blackout-store.json` from the cache, with its size; (2) CBS wijk outlines and names for the
region, simplified, stored offline, with size (map and page 2 both need them); (3) get the
teammate recording of the 260° clip made and run through the chain with the network denied,
transcript stored; (4) one line on whether KNMI hourly DD is the last-10-minute mean (I am from
memory). Stop: no new streams. Expect: those four files and their sizes.

**Wind engineer.** The best round you have had: every fix measured before and after. Order for
the next round, do not reorder: (1) tile-free style and the Wi-Fi-off served dry run, timed, with a
screenshot (must fix 1); (2) the parser fixes and six tests (must fix 2, 15 minutes); (3)
`possibleClasses` by elevation band, re-run checks (must fix 3); (4) `story-hour.js` and the cached
hour, with the 260° heard input (must fixes 5, 7); (5) weighted heard votes if time remains (must
fix 6); (6) move the slow test out of the default run. Stop: no new solver work, no new inputs
(ATIS cloud parsing is a nice Q&A line, not tonight). Expect: tests green, svelte-check 0 errors,
a dry-run table (step, seconds, what failed) and an offline screenshot.

**Documenter.** Update the ledger: 386/203 out, 422/227 (PM10) and 208/106 (NOx) in, each with
its script; the cone is 90/110/120/140/160/170° from the store; the climax is under review (list
barely moves at 08:00, right calls proposed, currently self-scored). Record decisions: Apple clip
out of the pitch; clip re-recorded at 260° for 07:45; silent wind prints the broadcast page only.
Record open items with an owner: offline map + dry run (wind engineer), parser fix (wind
engineer), threshold rule (B + engineer), class bands (engineer). Expect: no stage number in
`concept.md` without a script path and the hour it was computed for.
