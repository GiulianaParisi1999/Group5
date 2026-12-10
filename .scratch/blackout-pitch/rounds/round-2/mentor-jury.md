# Round 2 · Mentor J (jury and pitch)

I read the harness README, the blackout condition, `concept.md` (round 1, second pass), my
round-1 review and the four round-2 files. Checked myself this round:

- `npm test` in `src/visualization`: **64 pass, 0 fail**, 77 s (the real-data heard test makes it
  slow).
- `node scripts/atis-parse.js --test`: all 7 pass.
- The scout's failure case is still live in the shipped parser: `parseAtis("Wind to niner 0
  degrees 12 knots, gusting to 2 knots")` returns **dirDeg 90, gust 2 kt**. That parser now
  feeds the page.
- All three map components still load `tiles.openfreemap.org` (`PlumeMap.svelte:40`,
  `MapLibreMap.svelte:24`, `WindMap.svelte:42`). No `@media print` and no `valueOfInformation`
  anywhere in `src/`. `BlackoutPanel.svelte` has the ATIS box, the confirm button and the
  "heard" badge.
- **The story clock (new finding, see must-fix 2).** In `data/plume/episode-2017-01.json` the
  story hour is `["2017-01-24T07:00Z", 270, 2, "E", 40]`; times are the **start** of the hour in
  UTC (`plume-episode.js:217`), and KNMI HH 8 is 07–08 UT. So the 270° wind is the mean over
  **08:00–09:00 local**. The hour before (`06:00Z`, i.e. 07:00–08:00 local) is **260°, 2 m/s,
  class D, lid 50 m**. An operator at 07:45 local hears the 260° wind, not the 270° one.

Not checked: the page in a browser, any build or served page, anything with the Wi-Fi off,
`voi.mjs` (16 min; I take B's table as reported), `ensemble-check.js` (I take the engineer's
table as reported), the scout's sandbox runs, A's PDOK look-ups.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Unchanged. The scout now has DCMR's own action from the Draaiboek §2.3 (LML website, RIVM e-mail in; pager, phone, e-mail out). "Staffed, responsible and blind" is the line a juror retells. Charlois is now checked on a map. What keeps it from 8: the person helped (a Charlois KDV) is flagged by the real weather in only 4 of 72 stagnant hours, so the problem and the persona are a rarer coincidence than the pitch implies. |
| Insight | 7 | Up from 6. A real, honest number from a repo script, over the whole episode, weighted by ten years of airport wind: **the direction is the most valuable first input in 72 of 72 hours; it cuts the expected list about 3× (1,357 → 424, 410–517); learning speed, class or lid first cuts nothing.** Smaller than round 1's 14×, but true at every hour. That is a juror-proof insight. It is not 8 because it does not show at our own story hour (1,357 → 1,279). |
| Solution | 5 | Unchanged. The pieces exist (ensemble, heard wind, confirm), but the team still has no decided sentence, and the climax it rehearsed (the list collapses) does not happen at the story hour. B's twist (right calls 0/30 → 26/30) is the better climax, but its 26 needs a weighting that is **not in the app** and whose shape (1 − Δ/30°) is assumed; the app as built would give 6/30. |
| Proof | 7 | Up from 6. 64 tests; out-of-sample cone (94.6–98.1% on 2023, same table without 2023); class fix with a before/after table; heard wind missed **0 of 3,250 PM10 and 0 of 10,778 NOx** site-hours; the build runs with the network denied (two people, two methods); the ATIS chain is timed at 1.4–2.3 s with the network denied; and the team publishes its own confident failure (290° → 90°). That is honesty a jury trusts. Weak spots: three different heard-list numbers for the same hour (1,239 PM10 browser; 1,279 NOx `voi.mjs`; 1,301 NOx test), and the replay check is near-tautological (heard = true wind), as A says. |
| Next step | 6 | Unchanged. The adopter is right and now described in its own terms. Still no contact, no sentence from DCMR itself, and "phone and pager work without the Internet" is assumed. |
| Blackout resilience | 6 | Up from 5. The radio really enters the page now, a person confirms, and the build needs no network. But the blackout is still told, not shown: nobody has served the build with the network off, and the map would be blank there. |
| Demo readiness | 4 | Unchanged. On stage today, Wi-Fi off: a blank map, a heard-wind step that works but moves the count by 6–8%, no "most valuable missing input" line, no print, no cached hour, a clip we may not play in public (Apple licence), a parser that can turn 290° into 90°, and no rehearsal timing. |

**Confidence that this entry wins among eleven teams: 0.25** (up from 0.20). The team now owns
the strongest evidence base I would expect in this field, and a real insight number. It is still
far from 0.9: the demo is not shown offline, the map is blank offline, and the climax as planned
fails at the hour the story is set in.

## Verdict

The best round of evidence so far and the most important bad news. Ideator B did exactly what I
asked and found that our own story hour is close to the worst hour for our own demo: with a
westerly, the port's plumes cover the city, so a heard ±20° wind shortens the list from 1,357 to
about 1,279. "From almost all of Rijnmond to the few hundred that matter" is **dead as a claim
for 08:00 on 24 January**, and my round-1 sentence has to go with it. The insight survives, at
3× and 72 of 72 hours. What changes at our hour is **who is on the phone page**, not how long
the list is: 0 of 30 right calls before the radio, 26 of 30 after (with a weighting still to
build). That is a better climax than any counter: a juror holds a sheet and is told "before the
radio, none of these thirty calls was right; after one sentence, 26 are". It is concrete, it is
about people, and it does not need a big number to shrink.

Two things must not be glossed over. First, the replay is circular: the heard wind is the true
wind, so "26 of 30" is the best case. The fix is also the fix of the story clock: at 07:45 the
operator hears the **260°** wind of the hour before, and the triage is for the 270° hour. That
is a real forecast-by-persistence step, it is not tautological, and it is within ±20°. Re-run
every stage number with that. Second, the 26 depends on an assumed vote weighting; it may stand
on stage only if it is in the app, said as assumed, and checked over the episode (B's 80% vs
69%).

The sentence I now propose (it replaces my round-1 sentence):

**"When the Internet goes down, our AI knows which number it is missing: the wind direction.
Without it, a smog control room's thirty phone calls are a lottery; one sentence from the
airport radio, confirmed by a person, makes them the right thirty."**

Slide form: *"No Internet. One missing number. One radio sentence. The right thirty calls."*
The "N of 30" figure goes on the slide only after the re-run in must-fix 3.

## Must fix (before round 3 closes)

1. **A real offline run with a map that cannot go blank.** This is now the third time on my
   list. GeoJSON-only MapLibre style (domain outline, CBS squares or wijk outlines, sources,
   sites; no tiles, glyphs or sprite) in `PlumeMap` at least. Then serve `build/` on localhost
   with the network off (or the scout's `sandbox-exec` denial if Wi-Fi off is impossible for the
   agents, said as such), open `/smog`, run the full silent → heard sequence, screenshot into the
   round file, every step timed. If this is not done in round 3, my demo score stays at 4.
2. **Fix the story clock.** The 270° wind is the 08:00–09:00 local mean. Either (a) keep 07:45
   and let the operator hear **260° / 4 kt** (the 07:00–08:00 local wind), triage the 08:00 hour
   with it; or (b) move the call to about 08:30 and keep 270°. My strong preference: (a). It
   makes the demo non-circular, it answers A's question 2, and 260° is inside the ±20° band of
   the truth. The pitch clip (must-fix 6) then says 260.
3. **One stage-number script, `scripts/story-hour.js`, as A specified**, NOx ≥ 1, the 08:00 hour,
   heard 260° at 07:45. It prints silent / held / heard list sizes, the first-30 right calls in
   each stage (uniform and weighted), Prokino's rank, the true list (208), and writes
   `static/plume/story-hour.json` as the cached demo hour. Every stage number comes from this
   one file; 1,239 / 1,279 / 1,301 are reconciled or retired.
4. **Weighted heard votes in the app**, the shape marked assumed, with the episode Top-30 check
   (69% uniform vs 80% weighted) re-run by a repo script. Without it, the climax is 6 of 30.
5. **"Most valuable missing input: wind direction" in the panel,** computed in the app from B's
   function, with the climatology by month and hour stored in `blackout-store.json` (B's ask 3),
   so the slide and the page use the same weights.
6. **A pitch clip we may play.** A teammate reads the ATIS line (with 260°) into the microphone,
   labelled "read by a team member, not a real broadcast", run once through the chain offline,
   transcript kept as the fallback.
7. **The parser fixes** from the scout (direction only as three digits ending in 0 and ≤ 360;
   gust only above the mean), with the six cases from `atis-whisper-cases.json` as tests. A wrong
   wind stated with confidence on stage would end us.
8. **Print the phone page.** Print CSS per A's spec; a "Print call sheet" button enabled only
   after a heard or measured wind; one copy pre-printed from the dry-run build.

## Drop

- **"The list collapses" as the climax,** and every list-size claim for 08:00 ("almost
  everyone → a few hundred", "1,350 → 422", "1,340 → 97"). The count is a side counter only.
- **My round-1 sentence** ("shrinks that list from almost all of Rijnmond to the few hundred
  that matter") and A's ending line where it rests on list size. Use the sentence above.
- **The "replay check line" as proof on stage** ("every site the real weather flagged is still
  on the list"). Under a heard = true wind it is circular. Proof is the episode number (0 of
  10,778 missed).
- **The lid step** (188 → 55) anywhere in the pitch: a model artefact (all-or-nothing lid).
- **Moving the story hour** to an easterly or southerly night. B is right: we would lose the
  checked persona for a bigger number and a worse phone page.
- **ATIS cloud → class** for tomorrow. Q&A line only.
- **The Apple-voice clip** in anything public.
- **PM10 numbers** (422 / 227, 39.6%) on any slide: NOx is decided.
- **A slow test in the default `npm test`**: fine for now, but if it threatens the stage laptop
  rebuild, tag it.

## Guidance per participant

**Ideator A.** Your structure is right and the timing work is good; the climax content is wrong
for our hour. Do: rewrite beats 3d–3e and the ending around **right calls**: the phone page
before the radio (a lottery, "0 of 30 right") and after ("N of 30"), with the list count as a
quiet side number. Adopt must-fix 2(a): 07:45, the operator hears 260° / 4 kt, and say in Q&A
why this is not circular. Keep the Prokino persona, but stop promising "Prokino is number P on
page 1": B finds it at #37 / #11 / #63 depending on the order. Write the beat so it works if
Prokino is on page 1 *or* page 2 ("her nursery is on the sheet; the call reaches her"). Answer
your own Q3: print "N = 30 per caller (assumed: 3 min per call)". Q4: under a silent wind,
broadcast page only. Stop: new slots and specs; the wind engineer has enough to build. Expect: a
script read aloud and timed with a stopwatch, under 4:30, with the new sentence as the last line.

**Ideator B.** You found the most important thing this round; thank you for not hiding it.
Do: (1) re-run `voi.mjs` with the story clock fixed (heard 260° for the 08:00 hour) and report
the first-30 right calls silent / held / heard-uniform / heard-weighted at the story hour and
over the 72 hours with a heard wind that is one hour old (persistence, not truth). (2) Test the
weighting shape's sensitivity: 1 − Δ/20°, 1 − Δ/30°, Gaussian σ = 10°; if the 80% is robust,
say so; if it is one shape's artefact, say that. (3) Hand `valueOfInformation` to the wind
engineer as `lib/plume/voi.js` with a test. Stop: new alternatives; the twist is chosen.
Expect: one table, "right calls in the first 30", story hour and episode, with a range.

**Data scout.** Excellent round: the DCMR sentence, the timed chain, the licence, the
independent sun check, and a real failure found. Do: (1) the clip read by a teammate with
**260° / 4 kt**, run through the chain offline, transcript saved; (2) the CBS wijk names or a
simplified wijk polygon file for the region, stored, with its size, for page 2 and the base map;
(3) store the KNMI 344 direction × speed climatology by month and UTC hour in
`blackout-store.json` (B's ask 3), so the app can weight without the download cache; (4) one
honest line on DCMR staffing per shift if you can find it, else say N stays assumed. Stop:
catalogue work. Expect: a usable clip, the wijk file, the climatology in the store.

**Wind engineer.** Strong, honest engineering; the heard wind in the browser is the first time
the blackout story touches the page. But the demo blockers I named first in round 1 are still
open. Do, in this order: (1) the GeoJSON-only map style and the served offline run with
screenshot and step times (must-fix 1); (2) the scout's parser fixes plus six tests; (3)
`story-hour.js` and the cached hour (must-fix 3), using 260° at 07:45; (4) weighted heard votes
and the Top-30 check; (5) the "most valuable missing input" line; (6) print CSS and button. If
time runs short, (1)–(3) are non-negotiable; (5)–(6) can be a slide and a pre-printed sheet.
Stop: new physics (ATIS cloud class, heard-1-h speed-ups). Expect: a screenshot of `/smog` with
the network off, a map with outlines, the heard step, and the phone page with its right-call
count.

**Documenter.** Do: rewrite `concept.md` around the decided story: blind control room → "one
missing number" (3×, 72 of 72) → radio heard at 07:45 (260°) → the phone page goes from a
lottery to the right calls → episode proof (0 missed) → DCMR drill. Replace the sentence with
the one above (or the team's better one), retire every list-collapse number for 08:00, retire
386/203 and 1,340 → 97, and put the story clock correction in Decisions. Keep one numbers ledger
with pollutant, hour, script, in repo, and "on stage yes/no"; mark 26/30 "pending: weighting
in app". Start the five pitch slides now, with placeholders only where `story-hour.js` will
fill them. Stop: long per-file summaries. Expect: a concept a juror understands in 60 seconds,
and no two numbers that contradict each other.
