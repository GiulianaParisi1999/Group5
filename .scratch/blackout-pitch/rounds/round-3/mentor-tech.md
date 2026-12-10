# Round 3 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
participant files and `concept.md`. In the code I read `ensemble.js` (`classesForElevation`,
`possibleClasses`, `HEARD_HALF`, `heardHalfWidth`, and the cone line in `plausibleWeather`),
`SmogControls.svelte` (the weather header), and the episode file's stored classes. I also looked
at the heard-step screenshot.

What I ran myself (04:00–04:10):

- `npm test` in `src/visualization`: **81 pass, 0 fail, 1.3 s.** It was 77 s in round 2. That
  item is closed.
- `possibleClasses` at the story hour (2017-01-24T07:00Z) gives `C, D, E, F`. At 2017-01-22
  11:00Z and 12:00Z it gives `B, C, D`. This confirms the sun-band fix.
- The stored episode classes are F 37, D 75, E 22, C 5, B 5. All five B hours are around
  midday (22 Jan 10–12Z and 24 Jan 10–11Z), at 1–2 m/s.
- `grep` for `story-hour` in `src/`: the cache is read only by tests. **It is not wired into the
  page.**
- `SmogControls.svelte` lines 82–86 print `Wind {hour.direction}°`, `Lid` and `Class` from the
  replay's real hour, whatever the blackout state. The heard-step screenshot shows it: the top
  left says **"Wind 270° W 2.0 m/s, Lid 100 m, Class E"** while the panel says the wind is heard
  and the class and lid are unknown.

What I did not do: I ran no `svelte-check`, no build and no served page. I did not run
`story-hour.js`, `voi-sweep.mjs` or `ensemble-check.js`, so I take their tables as reported.
Where they overlap, two independently written scripts agree on the story hour: heard list
1,298, right calls 3 uniform and 5 weighted. On Prokino's rank they disagree, #506 (B, tri30)
against #554 (engineer, tri30). That is probably a different tie-break or peak; it is irrelevant
because she is not on the page either way, but the stage must cite one script.

## What the round got right

- **The team ran the honest test and reported that it fails.** Heard 260° (the previous hour),
  scored on the 270° hour, from two scripts written apart. The round-2 "26 of 30" and the
  "0 of 10,778 missed" were both self-scored, and the team found that out, not the jury. This is
  the most valuable thing any team can do the night before. Most of the other ten will not.
- **The insight held up under the sweep and got stronger.** The direction is the most valuable
  first input in 71 of 71 hours, at all seven levels, and its factor rises with the threshold
  (NOx 3.2× → 6.2×, PM10 5.8× → 12.8×). That answers my round-2 worry that the 3× was a
  threshold artefact: at NOx ≥ 1 it is the conservative end. The stage level came from a rule
  written before the run (the median true list must fill a 30-call page). Good practice.
- **The map is tile-free.** The served page made 51 requests, all to 127.0.0.1, and there are
  screenshots. After four rounds of asking, the blackout is partly *shown*. The `.mjs` MIME
  failure was found and named, and it is a real stage failure mode.
- **The parser fix is in, with the scout's six cases as tests.** "To niner 0" now returns null.
- **The class bands miss 0 of 87,696 KNMI hours** against our own `pasquill`, and January never
  allows A. That is how a physics fix should be checked.
- **The data scout delivered what was asked:** the climatology (288/288 cells equal to
  `voi.mjs`), the wijk outlines and a site → wijk index (1,369 of 1,369 sites), and the KNMI DD
  definition from KNMI's own header. She also did not open a microphone with no one there.

## What is wrong or missing (in order of risk to tomorrow)

### 1. The radio step, as built, breaks the system's core rule

The heard cone is `max(±20°, cone(broadcast age))`, about ±22.5° at 15 min. That is the age of
the broadcast, not the distance to the hour being triaged. The heard reading is the 10-min mean
at the start of the hour; the "truth" in our episode is the 10-min mean at its end. Over the
episode the ±20° cone misses **13.4% (B, all 71 h)** or **16.9% (engineer, every 6th hour)** of
the true NOx site-hours. The worst is 07:00 local, the hour before the story hour, with 258 sites
missed. "Warns wider, never less" is false with the radio switched on. That is worse than a weak
climax: it is the one property a control room would trust us for.

**Fix (my answer to B's Q2):** yes. The list cone is the 10-year p95 at the age to the **end**
of the triaged hour, `coneHalfWidth(ageMin + 60)`, about ±90–95°. The call order keeps its
weights centred on the heard value. By design that is a p95 cone, so the honest out-of-sample
claim is "at most about 5% by construction; 0.1% in this episode" (B: 6 of 5,703). Do not round
0.1% to "never". Use a 10° grid outside ±45° to keep the weathers down, as the engineer
proposes. After the change, re-run the full 71 hours of `ensemble-check.js` 'heard prev' (not
stride 6) and `story-hour.js` from the **app's** code path, not B's `--age` flag. Then B checks
that his 0.1% / 42% / 31% reproduce.

Consequence for the script: the list cone on screen goes from ±120° to about ±95°, **not** to
"forty degrees". The ±20° is where the weights peak, not what the page warns on.

### 2. The page shows the true wind during the blackout

The weather header (`SmogControls.svelte` 82–86) prints the replay's real 270°, class E and lid
100 m in every mode. In the heard screenshot it sits right above the badge that says "heard
260°" and "class unknown". The first technical juror to look will say "your page knows the
answer". In blackout mode, hide that line or replace it with the panel's states. Label the right
column ("Who to warn first", "Check against measurements") as **"replay truth: not known to the
room"**, or hide it. This takes ten minutes and removes a demo-killing question.

### 3. The climax is dead at the story hour; say what is true instead

At 08:00 the heard order has 5 of 30 right (tri30). Chance is 30 × 208 / 1,298 ≈ 4.8. **At our
hour the radio's call order is no better than a random pick.** Prokino is #506–#554. Neither the
weight shape nor the threshold rescues it: at NOx 10 and 20 the true list is empty.

What is true, measured and repeatable:

- **Insight:** the direction first in 71 of 71 hours, about 3× at the stage level and more at
  higher levels.
- **The radio's worth over the episode:** right calls from **18% silent to 42–43%** with an
  hour-old heard wind (bootstrap 35–50%; the hours are correlated, so say "about"). Weighting is
  needed once the cone is honest (31% → 42%); the shape is not (±1 point).
- **What a fresh direction is worth:** the oracle (true direction and speed, class and lid still
  unknown) gives **95%**. The gap from 42% to 95% is the value of a *fresher* direction. That is
  the honest next step, and it comes out of our own insight.
- **At the story hour:** nothing true is dropped (0 of 208, heard ≠ truth), Prokino is on the
  broadcast list for Charlois in every state, and the phone page is printed with its age and the
  episode expectation, not a promise.

The climax is therefore the insight beat made physical: **the page refuses, names the one number
it needs and how old its copy is, and states what that copy is worth.** Ideator A's replacement
3d and ending ("…asks for it, and never pretends to know more than it heard") are close to
right. Mentor J owns the wording; physics only requires that no spoken number is the story
hour's R1 dressed up as success.

### 4. Every demo step still waits on something not built

- `story-hour.json` exists but the page does not read it. On stage that means 9.0 s for the held
  step and 5.6 s for the heard step. After the cone fix the heard step will be wider and slower.
- There is no phone page, no broadcast page by wijk, no print CSS and no button. That means no
  two sheets.
- "Most valuable missing input" is not in the panel. The insight, the strongest thing we have,
  is not on screen.
- There is no clip read by a person, no Wi-Fi-off run on the stage laptop, and no stopwatch run.
  **These three need a human and cannot be done by an agent.** The user should hear that now,
  not at 06:10.

### 5. Smaller, cheap and worth doing

- **Clip clock.** The 260° is the mean over 06:50–07:00 UT (07:50–08:00 local), from KNMI's
  header. A broadcast stamped "0645" (07:45 local) cannot contain it. The clip has not been
  recorded yet, so change it to **time 0655, operator at 07:55**. It costs one word in the script
  ("five to eight") and closes a hole a meteorologist would find.
- **One home for the shared code.** `angleBetween`, the weight shapes and `callOrder` exist in
  both `voi.js` and `ensemble.js`. Let `voi.js` import from `ensemble.js`. Then Prokino's rank
  and R come from one function, and the 506/554 split disappears.
- **The truth is itself a 10-min sample** (the end-of-hour DD), and the model has one steady
  plume per hour, with σy from Pasquill–Gifford curves, which hold for short averaging times
  **[from memory]**. A light-wind hourly footprint meanders wider than that. So the right-calls
  metric is harsh on a 10° error, and the real hourly plume probably lay between 260° and 270°.
  This is a **Q&A defence, not a rescue**: stage the current, conservative scoring. If B has
  time, he may run one sensitivity with the rule written down first (truth = the mean over
  sub-hour plumes, direction interpolated across the hour) for a backup slide only.
- **B's Q4, class B on 22 and 24 Jan around midday:** expected. The sun is above 15°, the bands
  allow B–D, and Turner's slight insolation below 2 m/s gives B. No re-class is needed. Those
  hours are not on stage.
- **B's Q3, "re-listen before each batch":** acceptable as an **[assumed]** operating rule. Do not
  put a number on a 15-minute-old reading; we hold no sub-hour wind.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Unchanged, and sourced (Draaiboek; DCMR reachable 24/7 per the 2024 peer review). Staffing per shift unknown; traffic NOx not modelled, with the line ready. |
| Insight | 7 | 71 of 71 hours at seven levels, the factor rising with the threshold, the level fixed by a rule written in advance, and two scripts. The best-supported claim in the entry. It describes list length; at the story hour it does not turn into better calls. |
| Solution | 5 | The mechanic must change (age-correct list cone, weighted order), it is not built yet, and the one-sentence pitch is dead. What remains is honest but quieter: knows what it misses, asks, says what the answer is worth. |
| Proof | 7 | Non-circular scoring from two independent scripts, the self-scored numbers retired openly, 81 fast tests, the class bands checked on 87,696 hours. Against: the proof number for the radio is now 18% → 42% episode-wide and chance level at the story hour, and the "never drops" proof is broken until the cone fix lands. |
| Next step | 6 | Up one: the oracle gap (42% → 95%) gives a concrete, data-backed next step, a fresher direction source. DCMR adoption, the phone path and NCV are still assumed or unknown. |
| Blackout resilience | 7 | The tile-free map is served with 51 localhost-only requests and screenshots; the build runs with fetch blocked; the ATIS chain runs network-denied; the climatology and wijken are stored. Not yet: Wi-Fi physically off, the clip, and the true wind leaking on screen. |
| Demo readiness | 4 | Fast tests and an offline map, but no cache in the page, no sheets, no print, no "most valuable missing input" on screen, no human clip, no human stopwatch, the true wind visible, and a climax being rewritten with about two rounds left. |

**Confidence that this entry wins among eleven: 0.27.** It is flat. The offline map and the
honesty are real gains, but the climax fell, the radio step currently breaks the no-miss rule,
and the demo has no finished screen. The ceiling is still high: few teams will have an insight
with 71/71 behind it and a page that refuses when it should. Reaching it needs the next round
to *build* the pages and the human tasks done, not more analysis.

## Verdict

A painful round, and the right one. Both new tests were done honestly, the previous hour heard
and scored on the next hour, and they kill "the right thirty" (5 of 30, chance level) and the
"never drops" line (13–17% of site-hours missed with the radio on). The insight survives and is
better supported than before. The fixes are now known and small: age the list cone to the end of
the triaged hour, weight only the order, hide the true wind in blackout mode, wire the cache,
build the two sheets, and put "most valuable missing input" on screen. The story has to stop
moving. Freeze it this round around what is measured (71/71, 18% → 42%, 95% with a fresh
direction, nothing true dropped), and spend the rest of the night on screens, paper and the
three human tasks.

## Must fix (in order)

1. **Heard cone for the list = p95 at age to the end of the triaged hour** (about ±95°), weights
   centred on the heard value for the order only. Add a test: the 07:00-local hour (truth 260°,
   heard 310°) misses 0 at NOx 1. Re-run the full 71 h `ensemble-check.js` 'heard prev' and
   `story-hour.js`. Regenerate the cache.
2. **Hide the true wind, class and lid in blackout mode** (`SmogControls.svelte` .wx). Label or
   hide the replay-truth column.
3. **Wire `story-hour.json` into `/smog`**, so there is no wait for the held or heard step at the
   story hour.
4. **Build the two sheets:** a broadcast page by wijk (`site-wijk.json`) and a phone page with the
   heard wind's age and "N = 30 per caller (assumed)". Add print CSS. Pre-print both from the
   build.
5. **"Most valuable missing input: wind direction (last heard N min ago)"** in the panel, computed
   with `voi.js`. It may be from the cached hour, if it is labelled.
6. **Retire from every script, slide and the concept:** "the right thirty", "26 of 30", "80%",
   "0 of 10,778 / never dropped a site with a heard wind", "her nursery is on the sheet", "the
   cone closes to forty degrees". Ideator A's beat 4 still says "never dropped a site … not one, in
   more than ten thousand site-hours". It is false and must go.
7. **Human tasks, owners named:** a teammate records the clip (3 minutes, `atis-clip.sh`);
   Wi-Fi physically off on the stage laptop with the server you will really use (check that it
   serves `.mjs` as JavaScript); one stopwatch read of the final script.
8. **Clip time 0655 / operator at 07:55**, to match the KNMI 10-minute DD window.
9. **One home for `angleBetween`, the weight shapes and `callOrder`.** The stage cites one rank and
   one R.

## Drop

- The right-calls climax at the story hour, and the sentence "makes them the right thirty".
- 26 of 30, 80%, the self-scored heard270 rows (reconciliation footnote only).
- "Never drops" with a heard wind as a general claim. After the fix: "0.1% in this episode, ≤ 5%
  by design".
- "Cone closes to forty degrees" as the list cone.
- Prokino on the phone page, or any rank for her.
- NOx 10 and 20, and PM10, as stage levels.
- The mean-concentration order variant.
- Any new story hour, persona, channel or twist.
- More catalogue rows.
