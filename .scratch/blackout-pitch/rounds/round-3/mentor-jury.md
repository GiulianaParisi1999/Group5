# Round 3 · Mentor J (jury and pitch)

I read the harness README, the blackout condition, `concept.md` (round 2), my round-2 review, the
four round-3 files and the engineer's two screenshots. Checked myself this round:

- `npm test` in `src/visualization`: **81 pass, 0 fail, 1.4 s**.
- No `@media print` and no "most valuable missing input" in any `.svelte` file. `/smog` passes
  the offline style; `PlumeMap` still defaults to OpenFreeMap, and `MapLibreMap.svelte:24` and
  `WindMap.svelte:42` still load it (pages outside the demo).
- The heard screenshot (`wind-engineer-offline-2-heard.jpg`): wijk outlines, the purple envelope,
  the badge "heard … ±23°", "Heard wind: 1,357 → 1,298 sites", and a call order. **The panel
  header also shows the replay's true wind, "Wind 270° W 2.0 m/s … Class E"**, in the same view
  as the "unknown" badges. A juror who reads the screen sees the answer the page is supposed not
  to know.

Not checked: any served build, the Wi-Fi-off state, `story-hour.js`, `voi-sweep.mjs` and
`ensemble-check.js` (I take the three tables as reported; two independent scripts agreeing on the
story hour is good enough for me), the scout's sandbox runs, svelte-check.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Unchanged and still the best part: "staffed, responsible and blind", from DCMR's own Draaiboek. The person helped is now honestly on the broadcast page, not the phone page; that weakens the human beat a little and strengthens its truth. |
| Insight | 8 | Up from 7. The direction is the most valuable first input in **71 of 71 hours at all seven levels**, its value **rises** with the threshold (NOx 3.2× → 6.2×), and the stage level (NOx ≥ 1) now comes from a rule written down before the sweep. Mentor T's threshold objection is answered. This is the number a juror could repeat. |
| Solution | 5 | Unchanged. My round-2 sentence is false at our own hour ("the right thirty": 3–5 of 30), and so is the "never drops" rule as built (13–17% of true site-hours missed with an hour-old heard wind). B's mechanic, "widen the list, weight the order", is the right repair, but it is not in the app, and the team has no decided sentence for the third round running. |
| Proof | 7 | Held, for a different reason. The honest re-run is exemplary: two scripts, one answer, the self-scored figures retired by the team itself. But **every proof line on the round-2 slides is now dead** (26/30, 80%, "0 of 10,778", "on the sheet"), and the replacements (0.1% misses, 42% right calls) exist only in a script, not in the app. Two numbers for one thing again: 13.4% (B, 71 h) vs 16.9% (engineer, every 6th hour); Prokino #506 vs #552. |
| Next step | 6 | Unchanged. DCMR reachable 24/7 is now sourced; no contact, no staffing, phone and pager in an outage still assumed. B's "the next step is a fresher source of the one number" (a port mast) is a good honest line. |
| Blackout resilience | 7 | Up from 6. The map draws from our own wijk outlines, the served page made **51 requests, all to localhost**, the build runs with fetch blocked, the parser refuses "to niner 0", and the class bands are checked on 87,696 hours. Still told, not shown: Wi-Fi was never off, the clip does not exist, and the heard cone drops sites over the episode. |
| Demo readiness | 5 | Up from 4, for the offline map only. On stage today: no clip we may play, no print button and no sheets, no "most valuable missing input" line, the cache is not wired (9.0 s and 5.6 s waits), the truth wind visible in the header, no phone page with its count, no human stopwatch run, and the climax has no number to stand on. |

**Confidence that this entry wins among eleven teams: 0.27** (from 0.25). The evidence base is the
strongest I would expect in the room and the insight is now jury-proof. But with perhaps two
rounds left before the final, the climax collapsed and has not been replaced, and the demo still
has no proven offline run, no clip and no paper.

## Verdict

The team did what we asked and the truth hurt. With an honest heard wind (260°, the hour before,
scored against 270°) the phone page at 08:00 is close to a random pick: 3 of 30 uniform, 5 of 30
weighted, Prokino at #500-something. Worse, the round-2 proof line "a heard wind never dropped a
site" was self-scored too: an hour-old heard wind misses 13–17% of the true site-hours, the worst
case in the hour just before our story hour. I would rather the team learn this tonight than a
juror tomorrow, and the way it was found and reported is itself a selling point.

**What survives, and what the pitch now is.** Not "the radio fixes the phone page". The pitch is:
**an AI that knows which number it is missing, how old that number is, and what it may and may
not do with it.** Concretely, three honest beats:

1. **Silent:** the page names the missing input (the wind direction, 71 of 71 hours, about 3×)
   and refuses to rank calls. It prints the broadcast page only. A page that ranked anyway would
   have had 0 of 30 right at this hour (label: "not printed, scored afterwards").
2. **Heard:** the laptop listens to the airport radio offline, refuses a misheard "to niner 0",
   a person confirms 260°, and the page ranks, marked with the reading's age. The list stays wide
   (the age-correct cone), so nobody drops off the broadcast page.
3. **Proof over the episode:** a heard wind **more than doubles the right calls, from about 1 in 6
   to about 2 in 5** (18% → 42%, 35–50%), and with the widened list **misses 6 of 5,703 true
   site-hours (0.1%)**, against 762 (13.4%) with the narrow cone. "We found our own bug" is a
   strong 15 seconds if told in one breath.

The wow moment is no longer a number. It is the live chain on a laptop with Wi-Fi visibly off:
a voice on the radio → text in two seconds → the page refuses a bad reading → a person confirms →
the cone closes on the map. That must work, rehearsed, and it is the item I score hardest next
round.

**The sentence (replaces my round-2 sentence; numbers only after the cone fix is in the app):**

**"When the Internet goes down, our AI knows the one number it is missing, the wind direction,
and how old it is. One sentence from the airport radio, confirmed by a person, more than doubles
the calls that reach the right places, and nobody drops off the warning."**

Slide form: *"No Internet. One missing number. Heard on the radio. Twice the right calls; no one
dropped."* "No one dropped" may stand only when the app's own check gives 0.1% or less with the
age-correct cone; otherwise say "6 in 5,703".

Answers to the open questions put to me:

- A Q1–Q2 (bars): moot. "The right thirty" is retired; the story-hour R1 is not the climax.
- A Q3 (R0): yes, "a page that ranked anyway would have had 0 of 30" is honest if the slide says
  the silent order is not printed and was scored afterwards.
- A Q4 / B Q1: say the **weighted** figure with "weighting assumed", because the shape moves it by
  at most 1 point; the episode doubling is a proof number, not the climax.
- A Q5: keep the phone page after the radio, stamped with the reading's age; it is twice as good
  as silent over the episode.
- A Q6: replace your ending with the sentence above; keep "never pretends to know more than it
  heard" as the last spoken line of beat 3c if it fits.
- A Q7 / B alternative 3: **keep the hour and Prokino.** Prokino is on the broadcast page for
  Charlois in every state; say exactly that. Moving the hour now costs the checked persona and
  invites "why this hour?".
- B Q3: "re-listen before each batch of calls" is acceptable on stage as **[assumed]** operating
  rule.

## Must fix (before round 4 closes)

1. **The age-correct heard cone in the app** (list = union over the cone aged to the end of the
   triaged hour; order = votes weighted toward the heard value), with B's 07:00-local test (truth
   260°, heard 310°, 0 missed). Then **one** full-episode run of one script gives the stage
   numbers: misses, right calls silent / heard uniform / heard weighted. 13.4% vs 16.9% and
   #506 vs #552 are reconciled or one is retired.
2. **Re-run `story-hour.js` after that fix** and refill the ledger: S0, S1, R0, R1, Prokino's
   page (broadcast or phone), all from `data/plume/story-hour.json`.
3. **Hide the true weather in blackout mode.** The header "Wind 270° W … Class E" must not show
   while inputs are silent or heard (or show "replay truth, hidden from the triage" only after
   the reveal). On stage it would undo the whole story.
4. **Wire the cache into `/smog`** so the held and heard states appear at once at the story hour
   (no 9 s bar), and show on the panel the age of the heard reading and "Most valuable missing
   input: wind direction (last heard N min ago)".
5. **Print:** print CSS, the button enabled only after a heard or measured wind, a silent state
   that prints the broadcast page by wijk (the scout's `site-wijk.json`), and the two sheets
   pre-printed from the dry-run build.
6. **A human, not an agent: record the clip** (`atis-clip.sh record`, then `run`), and do **one
   run with Wi-Fi physically off** on the stage laptop with the server we will use (check `.mjs`
   MIME), the whole script read aloud with a stopwatch. The team must ask the person tonight; no
   agent can do this, and without it demo readiness cannot pass 6.
7. **The pitch deck skeleton** with only ledger-"yes" numbers, so round 5 reviews a pitch, not
   a plan.

## Drop

- "Makes them the right thirty", "26 of 30", "80%", "R1 ≥ 27" bars, and every claim that the radio
  makes the phone page good at 08:00.
- "A heard wind never dropped a site", "0 of 10,778", "warns wider, never less" as a general rule,
  until the age-correct cone is in the app and checked.
- "Her nursery is on the sheet" (phone page). Say "on the broadcast page for Charlois".
- 1,239 / 1,279 / 1,300 / 1,301 (all retired); the list size 1,357 → 1,298 as anything but an
  unspoken side number.
- The mean-concentration order variant, further weight-shape sweeps, PM10 rows on slides.
- Any new persona, channel, input, threshold or twist. Freeze the story after round 4.
- The scout's catalogue work for the rest of the night.

## Guidance per participant

**Ideator A.** Rewrite the script around the three beats above and the new sentence: silent and
refusing → heard, confirmed, aged → episode proof ("more than doubles", "6 of 5,703" or "no one
dropped" only per the ledger) → DCMR drill. Prokino: "on the broadcast page for Charlois, in every
state". Keep your Q&A 1–8, add: "and at your own hour?" (answer: "five of thirty, the first five;
a westerly that turned ten degrees; that is why the page stamps the age and asks again"), and
"the KNMI 260° is the 07:50–08:00 mean, five minutes after the broadcast" (scout §4). Stop
writing alternative scripts and bars. Expect: one script, one table of times, under 4:15 on a
**human** stopwatch, or a clear note that no human has read it yet.

**Ideator B.** Your round was the most valuable on the team; now stop analysing and hand over.
Pair with the engineer so the age-correct cone in the app reproduces your `--age=60` row (0.1%
misses, 42% weighted). Write the one-paragraph "we found our own bug" proof beat with its numbers
and their script. Resolve the `voi.js` / `ensemble.js` duplication with the engineer (one home for
`angleBetween` and the weight shapes). No new sweeps, levels or alternatives. Expect: the stage
numbers in one ledger table, each with one script and one run.

**Data scout.** The files are done and checked; thank you for not using the microphone without a
person. Now your job is the human steps: write a two-minute checklist for the person at the
laptop (record the clip, run it offline, Wi-Fi off, serve `build/` with the chosen server, open
`/smog`, stopwatch) and make sure the team raises it before the final. Prepare the transcript
fallback slide. No catalogue rows. Expect: the clip's length and offline time, or the honest
"not recorded".

**Wind engineer.** In order: (1) age-correct heard cone with the 07:00-local test, re-run
`ensemble-check.js` 'heard prev' on **all** hours and `story-hour.js`; (2) hide the true weather
in blackout mode; (3) wire `story-hour.json` into `/smog` (no waits at the story hour); (4) the
VOI line with the reading's age; (5) print CSS, the button and the silent broadcast page by wijk;
(6) a screenshot of each of the four demo states. Keep `npm test` fast and green. Stop: new
physics, new inputs, cloud parsing. Expect: four screenshots and one table that the slides copy.

**Documenter.** Rewrite `concept.md` around the new spine (knows the missing number, knows its
age, refuses then ranks; episode doubling; no one dropped after the fix). Move every dead number
to "retired" in the ledger with a reason, and mark the replacements "pending the cone fix". Put
the human-only steps (clip, Wi-Fi off, stopwatch) at the top of the open issues in bold, with no
agent owner. Start the pitch-deck skeleton (five slides) with ledger-"yes" numbers only. Expect:
a concept a juror could read in one minute and a ledger with no live dead number.
