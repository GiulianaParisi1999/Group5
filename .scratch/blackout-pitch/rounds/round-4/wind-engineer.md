# Round 4 · Wind engineer

**This round's one improvement: the heard wind no longer breaks the core rule, and the stage
no longer waits.** The heard list cone is now aged to the **end** of the triaged hour, in the app's
own `plausibleWeather`. One full-episode run (all 143 hours, not every 6th) gives **6 missed of
10,751 true NOx site-hours (0.1%)**. The round-3 cone, in the same run, missed 792 (7.4%), and 13.4% on the stagnant hours. The 07:00-local hour that missed 258 sites
now misses **0** (test). `/smog` reads `story-hour.json`, so the held and the heard step appear in
**about 50 ms**, down from 9.0 s and 5.6 s. Around that core I did the mentors' items 2–5 (hide the
true weather, the VOI line, the two sheets with print CSS). Item 6 (one home for the helpers) was
done by Ideator B in `voi.js` this round. I checked it and did not change it.

**The price, reported as it is:** with the honest cone the **heard list is 1,357 sites, the same
as the held and the silent list.** The radio no longer shortens the list at the story hour. It
sets the order: **5 of the first 30 right (tri30)**, against 0 silent and 0 held (tri30). The map
looks the same before and after the heard wind. The stage line "the cone closes" is gone for good.

## Mentor steering and what I did

| Steering | Done? | Where |
| --- | --- | --- |
| T1/J1: list cone = `coneHalfWidth(ageMin+60)`, 10° grid outside ±45°, weights centred on the heard value; 07:00-local test; full 71 h + all hours of 'heard prev'; `story-hour.js`; regenerate the cache; report misses, R and weather counts | **Done** | sections 1–3 |
| T2/J2: hide `.wx` in blackout mode; label the replay-truth column | **Done** | section 4 |
| T3/J3: wire `story-hour.json` into `/smog`, no waits | **Done**: 52 ms held, 51 ms heard | section 5 |
| T4/J5: phone page with age stamp and N = 30 (assumed), broadcast page by wijk, print CSS, button enabled only after a heard or measured wind | **Done**, but not printed on paper (section 6) | section 6 |
| T5/J4: "Most valuable missing input: wind direction (last heard N min ago)" from `voi.js` | **Done**, live from the worker's bitsets; the cached hour carries its own | section 5 |
| T6: one home for `angleBetween`, the shapes, `callOrder` | Done **by Ideator B** (`voi.js` re-exports `ensemble.js`). I used it and did not touch it | — |
| J6: one screenshot of each of the four demo states | **Done** (five files) | section 7 |
| Keep `npm test` < 5 s, svelte-check 0 errors | **1.6 s, 85 pass; 0 errors** | section 8 |
| Do not touch the solver, no new inputs | Kept: `gaussian.js` and `lbm.js` are untouched, and there are no new inputs | — |

## What I changed (all in `src/visualization` unless marked)

| File | What |
| --- | --- |
| `src/lib/plume/ensemble.js` | `heardHalfWidth(ageMin, table, hourMin = HEARD_HOUR)` = max(±20°, `coneHalfWidth(ageMin + 60)`). New `heardDirections`: 5° within ±45° (`HEARD_FINE`), 10° beyond. `plausibleWeather` takes `heardHour` (0 = the round-3 cone, for reconciliation only). `envelope({ bits: true })` also returns one bitset per member, and `envelopeInWorker` puts them back in member order. New `planKey`, `toBase64`, `fromBase64` for the cache. |
| `src/lib/plume/ensemble-worker.js` | Passes `bits` and transfers `hits`. |
| `src/lib/plume/SmogView.svelte` | `fromCache`: when the page's plan has exactly the cached members, plus the same weights, pollutant, level and hour with every sector on, it uses the cached envelope at once. Otherwise it computes, now with `bits`. |
| `src/routes/smog/+page.svelte` | Loads `plume/story-hour.json` and `plume/site-wijk.json` (optional, the page still works without them). |
| `src/lib/plume/BlackoutPanel.svelte` | The VOI line. A "Cached demo hour" note. The two sheets: a broadcast page by CBS wijk and a phone page of 30 rows, with print CSS and two buttons. The heard-wind help text now describes the end-of-hour cone. |
| `src/lib/plume/SmogControls.svelte` | In blackout mode the line "Wind 270° … Class E" becomes "Weather: **not known to the room** (blackout)". |
| `src/lib/plume/SmogTriage.svelte` | In blackout mode the right column is titled **"Replay truth: not known to the room"**, with a red note. It folds while the blackout lasts and unfolds after. |
| `scripts/story-hour.js` | Every case now runs through the app's `envelope()`. New case `heard_r3` (round-3 cone, reconciliation only). The cached envelopes for silent, held and heard, with their `planKey`. VOI per case. Version 2. |
| `scripts/ensemble-check.js` | `SHARD=i/n` and `OUT=` write one JSON line per case per hour. New rows: the round-3 cone, and silent. |
| `scripts/ensemble-merge.js` (new) | Merges the shards into one table, for every hour and for the stagnant hours (B's 71 h). |
| `scripts/plume-data.js` | Copies `data/blackout/site-wijk.json` to `static/plume/`. |
| `data/plume/story-hour.json` (repo root) | Regenerated. It is 499 kB (was 35 kB) because it holds three cached envelopes. |
| tests | `ensemble.test.js`: 4 new tests and 2 rewritten. `ensemble.slow-test.js`: 1 new test, and the clip time is no longer hard-coded. |

## 1. The cone fix and the 07:00-local test

- **Fast test** (`npm test`): "heard wind (round 4): the 07:00-local hour (truth 260°, heard 310° 15
  min before) has its true weather in the heard ensemble, so it misses 0 sites". The hour's own
  weather (260°, 2 m/s, class D, lid 50 m floored to 100 m) is a member of the heard ensemble.
  The envelope is the maximum over the members, so it cannot miss a site. The test also checks that
  the round-3 cone did not contain 260°.
- **Slow test** (`npm run test:slow`, computed on the real sources): `07:00 local, NOx ≥ 1: true
  350; missed with the age-correct cone 0, with the round-3 cone 258; list 1357 vs 567`. **258 is
  exactly Ideator B's number for this hour**, so two scripts written apart agree.
- Cone numbers: `heardHalfWidth(15)` = **±95°**, `heardHalfWidth(5)` = **±91.7°**. Both give the
  same 29 directions (19 at 5° within ±45°, 5 a side at 10°). So moving the clip from 0645 to 0655
  changes no list, only the age printed on screen.

## 2. One full-episode run, all hours, from the app's code path (must fix "one script")

`SHARD=i/12 OUT=… ONLY='heard prev|silent' node scripts/ensemble-check.js NOx 1` (12 shards side by
side), then `node scripts/ensemble-merge.js`. Heard = the **previous hour's** stored wind, said in
whole knots, 15 min before the hour. Class and lid are unknown. Scored on the hour's own weather.
"R" counts the right calls in the first 30, over 30 × hours. The weighted column counts only hours
with a direction, so its denominator is its own.

| Case (NOx ≥ 1) | Hours | Weathers / h | True site-hours | Missed | Hours with a miss | R uniform | R weighted (tri30) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| **heard prev, round-4 cone, all hours** | 143 | **3,999** | 10,751 | **6 (0.1%)** | 1 (24 Jan 12:00Z, 6 of 26) | 1,927 / 4,290 = **44.9%** | 2,319 / 3,840 = **60.4%** |
| **heard prev, round-4 cone, stagnant hours** | **71** | 3,705 | **5,703** | **6 (0.1%)** | 1 | 682 / 2,130 = **32.0%** | 729 / 1,680 = **43.4%** |
| *heard prev, round-3 cone, all hours (reconciliation)* | 143 | 1,491 | 10,751 | 792 (7.4%) | 18 (worst 24 Jan 06:00Z, 258 of 350) | 2,397 / 4,290 = 55.9% | 2,314 / 3,840 = 60.3% |
| *heard prev, round-3 cone, stagnant hours (reconciliation)* | 71 | 1,653 | 5,703 | **762 (13.4%)** | 14 | 813 / 2,130 = 38.2% | 736 / 1,680 = 43.8% |
| silent (no wind, class and lid lost): **partial, 33 of 143 hours done when I stopped** | 33 (17 stagnant) | 3,404 | 1,489 | 0 | 0 | 145 / 990 = 14.6% (stagnant 42 / 510 = 8.2%) | — |

**Reconciliation.**
- **13.4% vs 16.9%.** Both were the round-3 cone. They differ by the hours used. The same script on
  the same cone gives **762 of 5,703 = 13.4% on B's 71 stagnant hours, exactly B's number**, and
  792 of 10,751 = 7.4% on all 143 hours. My 16.9% was every 6th hour (23 hours, 282 of 1,670): a
  sample that happened to catch the bad stagnant hours. It is retired. Neither is the stage number
  now. With the round-4 cone, **one run gives 6 of 5,703 = 0.1% (stagnant) and 6 of 10,751
  = 0.1% (all hours)**. **That is B's `--age=60` row (6 / 5,703) exactly.**
- **Right calls.** B's 31% (uniform) and 42% (weighted) on the stagnant hours with the
  age-correct cone match my 32.0% and 43.4%. With the narrow round-3 cone the stagnant right calls
  were 38.2% / 43.8%. So the honest cone costs the uniform order 6 points and the weighted order
  nothing. **The silent baseline is not finished** (14.6% on the 33 hours done; B's 18% from
  `voi-sweep.mjs` is still the only full number). Weighting is what keeps the order useful once the
  cone is honest (+11 points stagnant, +15 all hours).
- **Prokino #506 vs #552/#554.** #552/#554 was my round-3 cone. #506 was B's script. With the
  round-4 cone and the 0655 clip, `story-hour.json` gives **#538 (tri30)**, #691 (uniform) and
  #487 (tri45). Per the drop list, **no rank is spoken for her.** She is on the broadcast page under
  **Charlois (Rotterdam), 64 sites** (screenshot 5).
- **The stage claim, after the fix:** "0.1% in this episode, at most about 5% by design (a p95
  cone)". Not "never".

## 3. The story hour, regenerated (`node scripts/story-hour.js`, 542 s, NOx ≥ 1, 08:00 local)

The clip now says **time 0655** (the data scout changed `data/blackout/atis-pitch-260.txt` this
round). So the heard wind is **5 min old** at the start of the hour.

| Case | Cone | Weathers | List (S) | Missed of 208 | Right of 30: uniform / tri30 / tri45 | VOI: best → expected list |
| --- | --- | --- | --- | --- | --- | --- |
| silent | ±180° | 4,320 | **1,357** | 0 | 0 / 0 / 0 | direction → 357 |
| held 310°, 3 m/s, 3 h | ±120° | 3,000 | **1,357** | 0 | 1 / 0 / 0 | direction → 426 |
| **heard 260°, 4 kt, 0655Z (round-4 cone)** | **±91.7°** | **4,872** | **1,357** | **0** | **0 / 5 / 3** | **direction → 562** |
| *heard_r3 (round-3 cone, reconciliation only)* | ±20° | 1,512 | 1,298 | 0 | 3 / 5 / 5 | direction → 984 |
| *heard270 (circular, footnote only)* | ±90° | 2,088 | 1,357 | 0 | 0 / 10 / 5 | direction → 519 |

For the ledger, from `data/plume/story-hour.json` only: **S0 = S1 = 1,357. R0 = 0, R1 = 5
(tri30, the app's order).** By chance about 30 × 208 / 1,357 ≈ 4.6 would be right, so **R1 at the
story hour is chance level.** That has been true since round 3 and still is. The radio's value is
the episode figure (43% vs 32% stagnant, section 2), not this hour. "1,357 → 1,298" is **retired**:
it came from the round-3 cone. VOI says the direction is the most valuable input in every case. With
the heard wind it would leave about 562 of 1,357 on average.

## 4. True weather hidden (must fix)

In blackout mode the header no longer shows "Wind 270° W … Lid 100 m … Class E". It shows
"Weather: **not known to the room** (blackout). What the page still knows is below." The right
column's title becomes "**Replay truth: not known to the room**", with a red note, and it is
folded. The panel's own check line ("Check against the replay's real inputs (not known in a real
blackout)") stays, because it is labelled. **Not hidden:** the residents timeline in the left panel
is still drawn from the replay's real weather. It shows no wind or class, but a sharp juror could
read the peak from it. Fold it in blackout mode if the team wants.

## 5. No waits on stage, and the VOI line

Timed with `performance.now()` in the page. I served the production build from a 30-line static
server on 127.0.0.1:4173, which sends `.mjs` as `text/javascript`. It ran only for this check and is
stopped now. The page made 38 requests, all to `127.0.0.1:4173`.

| Step | Round 3 | Round 4 | Note |
| --- | --- | --- | --- |
| Clock to 08:00, held 3 h | 9.0 s | **0.05 s** | cache hit, "Cached demo hour" shown |
| "I heard this: use it" (0655 clip) | 5.6 s | **0.05 s** | cache hit |
| Any other hour (e.g. 07:00, held 2 h, 2,070 weathers) | — | 6.7 s | computed live. **Measured while 12 check processes held the CPU**, so not a stage time |

The VOI line in the panel reads, exactly: "Most valuable missing input: **wind direction** (last heard
5 min ago). Knowing it would leave about **562** of 1,357 sites on average." In the held state it
reads "(last measured 3 h ago) … about 426". Off the story hour it is computed live from the members'
bitsets (`voi.js valueOfInformation`, uniform over the values). At the story hour it comes from the
cache, and the panel says the hour is cached.

## 6. The two sheets

- **Broadcast page:** every site on the list, grouped by CBS wijk (`site-wijk.json`), alphabetical,
  with a stamp line (hour, level, wind state and age, cone, "class and lid unknown"). It can be printed
  in every blackout state. At the story hour: 1,357 sites in 142 wijken, **Charlois (Rotterdam) 64**,
  and Prokino Charlois KDV is in it.
- **Phone page:** the first 30 of the call order with type, wijk, share and a tick box. The stamp
  carries the wind's age. The text says "N = 30 per caller (**assumed**)" and "a best guess of who is
  hit first, not a promise". **The button is disabled until a wind is heard or measured.** I checked
  this: held state, disabled; heard state, enabled.
- **Print CSS:** `@media print` shows only the chosen sheet. The sheet is moved to `<body>` so the
  scrolling panel does not clip it.
- **Not done: printing on paper, and the print dialog itself.** I did not press the buttons, because
  `window.print()` would open a system dialog. The screenshots of the sheets are the on-screen sheet
  with the print styles copied in by hand (section 7). **Pre-printing the two sheets is a human step**
  on the stage laptop.

## 7. Screenshots (in this folder, 1440 × 900 shown at 800 × 500, production build, served locally)

1. `wind-engineer-1-measured.jpg`: 08:00, inputs measured (before the silence). The real wind is
   shown, as it should be outside blackout mode.
2. `wind-engineer-2-held.jpg`: blackout since 05:00, held 3 h, "Weather: not known to the room", the
   right column titled "Replay truth: not known to the room", the VOI line, the cache note.
3. `wind-engineer-3-heard.jpg`: after the 0655 clip, "◉ heard … 5 min old → ±92° (29
   directions)", "Heard wind: 1,357 → 1,357", the weighted call order (the Heijplaat and Pernis
   sites first).
4. `wind-engineer-4-phone-page.jpg`: the phone page, 30 rows, stamp and "assumed".
5. `wind-engineer-5-broadcast-page.jpg`: the broadcast page by wijk, Charlois (64) highlighted. **I
   added the yellow highlight on Charlois and the mark on Prokino by hand for the screenshot. The
   app does not draw them.**

Screenshot 1 was taken before the last fix to `SmogTriage.svelte`, the one that unfolds the column
after the blackout. That is why it shows "Who to warn first" folded. The current code unfolds it.

## 8. How I checked it

- **`npm test`: 85 pass, 0 fail, 1.6 s** in the final run (3.5 s while the check processes held the CPU; round 3: 81 pass, 1.9 s).
  New or rewritten tests in `ensemble.test.js`:
  - "heard wind (round 4): the list cone is the p95 at the age to the END of the hour …" (±90° fresh, ±95° at 15 min, the exact grid, the round-3 cone inside the new one, monotone with age)
  - "… the 07:00-local hour … misses 0 sites"
  - "envelope bits (round 4) …" (bitsets match the votes, base64 round trip)
  - "the cached demo hour is keyed to exactly the plans /smog builds for held and heard": this guards the wiring. If the plan changes, the key stops matching and the page computes instead of showing a stale cache.
  - "weighted heard votes …" (weight 0 beyond 30°, still in the list)
  - the cached-hour test (accepts the 0655 clip)
- **`npm run test:slow`: 3 pass** (388 s under load). Output: "warned sites as inputs are lost …:
  422 → 422 → 458 → 1347" (PM10, unchanged), "NOx ≥ 1, 08:00: true 208, heard 260° (5 min) 1357,
  4872 weathers", "07:00 local … 0 … 258".
- **`npx svelte-check --threshold error`: 0 errors** (9 warnings, the same as before).
- `npm run build`: exit 0. The page was driven in the browser pane by script, as above.

## What it means for the demo

1. **Say:** "A heard wind never drops a site? In this episode it dropped 0.1% (6 of 5,703 stagnant
   site-hours), and at most about 5% by design." Do not say "never". Do not say "the cone closes".
2. **The radio does not shorten the list at our hour** (1,357 → 1,357). It changes the order. Over
   the stagnant hours, 43% of the first 30 calls are right with the heard wind against 32% without
   the weighting. At our hour it is 5 of 30, chance level. That is the "asks for one number and says
   what it is worth" climax, and the VOI line now says it on screen.
3. **No waits:** the held and heard steps are instant at the story hour. Any other hour still
   computes, so stay on the script.
4. **Nothing on screen gives the answer away** in blackout mode, apart from the residents timeline
   (section 4).
5. **Human-only, still owed:** record the 0655 clip (260°), one run with Wi-Fi physically off on the
   stage laptop with the real server (it must send `.mjs` as JavaScript, or the map stays blank),
   one stopwatch read of the final script, and printing the two sheets on paper.

## What I would do next

1. **The held cone has the same flaw as the old heard cone.** It ages the reading to the start of
   the hour, not the end. In the same run, with the class and lid known so that the wind cone is
   tested alone, the held reading missed **20 of 10,751 site-hours (0.2%) at 1 h (±90°)**, 40 of
   10,716 (0.4%) at 3 h and 17 of 10,642 (0.2%) at 6 h. (This happened because my `ONLY` pattern
   'silent' also matched these rows.) Fixing it the same way (`ageMin + 60`) is one
   line, but it changes the held numbers, so I left it for the team to decide. Tell me and I'll make
   the change and re-run.
2. Fold the residents timeline in blackout mode (section 4).
3. Make the silent baseline (R0 over the episode) a ledger number from this script. The silent run
   needs about 3,400 weathers per hour. I stopped it after 33 of 143 hours to finish the round
   (section 2). To finish it, run `ONLY='^silent'` in 12 shards (about 25 min on this laptop).
4. Nothing else. The story is frozen, so no new physics or inputs.
