# Concept · Group 5, AIR × AI, Rotterdam

This is the current version, after round 8 and the final mentors' review. The documenter owns it.

**Deck status (final step): BUILT, not opened offline. Human steps: 0 of 4 done.** The pitch deck
is in `src/slides/pitch/` (`slides.md`, `demo-script.md`, built `dist/`), rebuilt after both
mentors' final fixes (see `rounds/final/fixes.md`). Not opened in a browser, not served with
Wi-Fi off, PDF not exported. Timing after the fixes: about **4:15 without cut 2**, estimate, not
timed; cut 2 dropped by default; pre-agreed cuts 3 and 4 and a hard rule for slide 1 are in the
slide-5 notes and the demo script. The round-8 state below is kept as it was written.

**State at round 8 (06:10, the gate).** Nothing a juror will see changed in round 8, and the team
reported that honestly. `src/visualization` is **frozen** (91 tests pass, re-run by Mentor T at
06:10; svelte-check 0 errors, 9 warnings, engineer). The script is **final** (Ideator A): cut 1
taken, one typed string in 3b (`Wind to niner 0 degrees, 4 knots`). Ideator A confirmed that the
slide table below matches her round-7 table with Mentor J's two rulings applied (slide 3 title,
slide 5 without the 95%). The checklist's **B12** now serves the deck with the Vite already
installed in `src/visualization` (`vite/8.4.2`, on 127.0.0.1:4174), so it no longer needs
`python3`; **B0** now opens the exported PDF in Preview.

**Deck status: NOT BUILT.** `src/slides/pitch/` does not exist (sixth round; checked with `ls` at
06:11). Nobody has built, exported or opened a pitch deck, online or offline. This documentation
step was limited to the round log, this file and the ideation deck, without installing packages,
so the deck again goes to the final step, with its full text and setup in "Pitch deck" below.
**Human steps: 0 of 4 done. Owners: none named** (all seven names blank).

**Say "Wi-Fi is off" only after step B.** Say "printed from this build" only after step D. Say a
timing only after step C. If step C is over 4:15, take cut 2 without discussion.

**FOUR HUMAN TASKS, EACH WITH A NAMED OWNER. NO AGENT CAN DO THESE.** At round 8 (data scout;
both mentors, 06:10): none done, no owner named. They are the **first task tomorrow**,
before any run-through, in this order, with the names written here.

| Slot | **Task** | **Owner** | **Done?** |
| --- | --- | --- | --- |
| A | **Record the 260° clip** (`atis-clip.sh record 40`, then `run`; the text says "time zero six five five"). A teammate reads it, consents, and clicks Allow on the microphone prompt. `run` puts the transcript on the clipboard: copy nothing else before step B. Keep the transcript, the clip length and the offline time. | **______** | **not done** |
| B | **One run with Wi-Fi physically off** on the stage laptop. **B0, online first:** `dist/` is already built, do not reinstall (T, final); only `npm run export` in `src/slides/pitch` (`npm ci` if a reinstall is unavoidable) (PDF `slides-export.pdf`), PDF to a USB stick; `open -a Preview src/slides/pitch/slides-export.pdf`, every slide there? (`export` needs `playwright-chromium`, a download: do it online, T). Then the app: `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, the `curl -sI` MIME check, `/smog` at the story hour. Held → **type** `Wind to niner 0 degrees, 4 knots` → refusal → clear → ⌘V the real transcript → confirm → heard. Zoom about 150%, readable from about 5 m; write the zoom down. Heard VOI line has no count. **Print phone page** reachable by one scroll. Time beat 3b. **B11:** save a held **and** a heard screenshot at stage zoom (T, final); to show them on slide 3, copy them as JPEGs over `src/slides/pitch/public/placeholder-held.jpg` / `placeholder-heard.jpg` and rebuild, or keep the earlier-build screenshots. **B12:** with Wi-Fi off, serve the deck's `dist/` with the installed Vite (`src/visualization/node_modules/.bin/vite preview src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort`, repo root), open it, switch to `/smog` and back once, write the seconds; if the deck is blank, open the PDF. | **______** | **not done** |
| D | **Print both sheets** from B's build: **Print broadcast page (by wijk)** in the held state, **Print phone page** in the heard state. Check the print preview first: one sheet per page, stamp visible. Also print A's stopwatch sheet (with the two switch boxes) for the step-C person. | **______** | **not done** |
| C | **Read the final script aloud once with a stopwatch**, with the slides and the app, the laptop driver doing the real keystrokes and both switches. Limit **4:15** (255 s). Over 4:15: take cut 2. | **______** | **not done** |

Stage roles (names blank until a person writes them): presenter **______** · laptop driver
**______** (the person who did step B) · sheet holder **______** (the person who did step D).

Order A → B → D → C. Commands and the results table (8 rows, all "not done, owner ______"):
`data/blackout/stage-checklist.md`.

Labels:

- **[model]**: output of our dispersion model. It covers industrial sources only, with assumed
  stack heights. It ranks places; it does not give levels.
- **[measured]**: station, register or reanalysis data.
- **[assumed]**: our own reasoning, not checked.

Every stage number has a script path in the ledger (Proof). A number goes on stage only if the
ledger says "yes". No number is pending. Dead numbers are in the "Retired" table.

**In 60 seconds.**

- In a blackout the DCMR smog control room is staffed but blind.
- Our page runs on one laptop. It knows which number it is missing, the wind direction: in all
  71 stagnant hours this is the input worth most (about 3×). The page says so on screen.
- It also knows how old its copy is. Without a direction, it refuses to rank the phone calls
  and prints only the broadcast page by neighbourhood.
- The airport radio gives the direction. Speech-to-text runs offline, the parser refuses a
  misheard direction with a reason, and a person confirms. Then the page ranks the calls, stamped
  with the reading's age. The list stays wide; the order changes.
- Over the episode, right calls go from about one in six without a wind reading (18%) to about
  two in five with a radio reading an hour old (42%): ×2.3, **about doubles**. Our first radio
  step missed 13.4% of the places it should have warned; the fixed one misses 0.1%.

## One sentence

**Sentence (Mentor J's wording, round 5; verb by the team's own rule):**

> "When the Internet goes down, our AI knows the one number it is missing, the wind direction,
> and how old it is. One sentence from the airport radio, confirmed by a person, **about
> doubles** the calls that reach the right places, and almost nobody drops off the warning."

Slide form (slide 5, Ideator A's table with J's round-7 ruling): **"Next: a DCMR drill, this
winter. One radio sentence about doubles the right calls."** The older slide form ("About twice
the right calls; 6 in 5,700 missed") is retired: "twice" breaks the team's "about doubles" rule (T).

The repeatable line (J, round 6): **"The AI refuses twice before it helps."** Since round 7 it is
**slide 3's title**, so the screen says it, not only the presenter (J).

Conditions:

- "About doubles" is against the **silent** baseline (18%, "without a wind reading"), which beat
  4 names out loud. Point ×2.34, paired 6-h block bootstrap 90% **1.68–3.38** (Ideator B, round
  5). The rule written in round 4: "more than doubles" only if the lower bound is ≥ 2. It is not,
  so "about doubles".
- Never with the held screen as the "before": held → heard is ×1.82 (Q&A only).
- "Almost nobody drops" stands on 6 of 5,703 (0.1%), two scripts. Never "nobody", never "never".

**Retired sentences:**

- Round 1, first pass: "…which day nurseries to call first … warns wider, never less."
- Round 1, second pass: "…shrinks that list … to the few hundred that matter". False at our hour.
- Round 2 (J): "…makes them the right thirty". False at our hour: chance level.
- Round 3 (J): "…and nobody drops off the warning". False next to 6 of 5,703.
- Round 4: "…more than doubles the calls…". The paired lower bound is 1.68 (round 5).
- Round 5 (B's proposal): "…doubles the calls…". The team keeps its own rule: "about doubles".

## Problem

In a smog episode the air over Rotterdam stalls under a low lid. The decision that protects small
children (keep them inside, shut the windows, move the walk) is taken early in the morning.

**Who is blind in a blackout.** The DCMR control room (meldkamer) runs the Zuid-Holland smog
protocol around the clock.

- In the Draaiboek Smog 2024 (§2.3) it "volgt de situatie, raadpleegt regelmatig de site van het
  LML". It receives RIVM's smog message by e-mail and passes it on by pager, phone and e-mail
  **[data scout, round 2, sourced]**.
- DCMR's control room is reachable 24/7 **[DCMR peer review 2024, data scout round 3]**. Staffing
  per shift: not found.
- Both inputs (the LML website and the e-mail) need the Internet. In a global blackout the room
  is **staffed, responsible and blind**.
- Its outputs, pager and phone, do not need the Internet. That they keep working in an outage is
  **[assumed]**.
- Nobody at DCMR has confirmed this workflow (J: problem stays at 7 for this).

**The hour of the story.**

- **When:** Tue 24 Jan 2017. At **07:55 local** the duty operator (fictional person, real role)
  hears the airport radio (clip "time zero six five five") and triages the **08:00 hour**
  (08:00–09:00 local; episode row `2017-01-24T07:00Z`, stored 270°, class E).
- The 260° is KNMI HH 7, the mean of 06:50–07:00 UT **[measured, KNMI header]**. A 0655
  broadcast falls inside that window; the ATIS time is illustrative, and the Q&A says so.
- **Who is helped:** the location manager of **Prokino Charlois KDV**, a fictional person at a
  real register site in wijk **Charlois** (`site-wijk.json` → WK059915).
- **Where she is on the sheets:** on the **broadcast page for Charlois (64 sites), in every
  state** (silent, held, heard) **[model, `story-hour.json`]**. She is **not** on the 30-call phone
  page, and no rank for her is ever spoken.
- **Her decision:** children inside, windows shut, the walk after lunch. The advice wording is
  **[assumed]** and not checked with a GGD.

Context only, never next to the model numbers: SO₂ at Geulhaven reached 326 µg/m³ at 13:00 on
21 Jan 2017 **[measured, Luchtmeetnet, via the app README]**.

Said before anyone asks: the page ranks where the port's stacks could reach. Traffic NOx in
Charlois is the background, and we do not model it (its share **[assumed, not checked]**).

## Insight

**Of everything a blackout takes away, one number is worth fetching first: the wind
direction.**

- It is the most valuable first input in **71 of 71 stagnant hours** of January 2017, **at all
  seven swept levels** (NOx 1/5/10/20 µg/m³, PM10 2/5/10).
- Knowing it cuts the expected warning list by **about 3×** at the stage level (episode median
  3.2×, range 2.91–3.29; 1,357 → 424 expected sites). Same values in the round-4 and round-5
  runs.
- Its value **rises with the level** (round 3): NOx 3.2× → 6.2×, PM10 5.8× → 12.8×. So the 3× is
  the conservative end, not a threshold artefact.
- Knowing the speed, the class or the lid first cuts far less.
- **It is on screen.** Held: "Most valuable missing input: wind direction (last measured 3 h ago)
  … Knowing it would leave about 426 of 1,357". **Heard (round 6):** "Most valuable missing input:
  a fresher wind direction (last heard 5 min ago)." with **no count**, so the juror never sees
  426 turn into 562 (`BlackoutPanel.svelte` lines 206–210, `voiHeardName`, one test).

Source: **[model, `src/visualization/scripts/voi-sweep.mjs --classes=shipped` with
`src/lib/plume/voi.js`, Ideator B, rounds 3–5]**. Weights: KNMI 344 and ERA5, same month and UTC
hour ±1, 2015–2024 (the store's climatology matches in 288 of 288 cells). Class weights: uniform
over the classes possible at the hour **[assumed]**.

**The stage level, NOx ≥ 1 µg/m³, was chosen by a rule written before the sweep:** the highest
swept level whose episode-median true list fills a 30-call phone page (median true list 44 at
NOx 1, 10 at NOx 5). Say it as "the plume footprint of the port's stacks, however thin", never as
a health level.

**What the insight is not.** At NOx ≥ 1 the silent and held lists hold 1,357 of 1,369 sites. A
heard direction an hour old does not shorten the list (1,357 in every state at the story hour;
episode median 1,326). Said first, this is the insight (T): "with no wind, the honest warning is
the whole city; that is why the direction is worth 3×". The radio's worth shows in **who gets
called first, on average over the episode**, and in **keeping the warning complete**.

## Solution

The `/smog` page (episode triage, source tracing, all client-side) is an **autonomous triage
that knows what it does not know, how old what it knows is, and when to refuse**. All of it is
built and tested (**91 tests**, round 6). **The code is frozen.**

1. **Every lost input is replaced by all its plausible values.** The page warns on the union of
   those weathers. A badge per input shows measured, held, heard or unknown.
2. **It names the missing input worth most** (VOI line, with the reading's age). In the heard
   state the line names "a fresher wind direction" and gives no count. Known fragility (T): the
   heard line prints "a fresher {input}" for whichever input wins; at the story hour that is the
   direction. **The demo never leaves the story hour.**
3. **Without a direction, it refuses to rank.** In the held and silent states the panel shows no
   names; in their place: "No phone list: without a direction the order is no better than the
   list. Print the broadcast page." (`NO_PHONE`, `panel-text.js`, held to the script by a test).
   The phone-page button is disabled until a wind is heard or measured (`canPhone`).
4. **The airport radio supplies the direction.**
   - Speech-to-text runs offline on the laptop (Whisper, native, `atis-clip.sh run`), which also
     copies the transcript to the clipboard (`pbcopy`, local).
   - ⌘V into the panel, Read wind, a person confirms. The badge turns "heard" and shows the age.
   - The parser accepts only three digits ending in 0; a two-digit direction is never accepted
     (T, round 6). A misheard `Wind to niner 0 degrees, 4 knots` gets: "Direction unclear (heard
     'to 90'): not used. Type it or listen again." (`refusal()` in `atis.js`). T tried six typing
     slips: every one still refuses; a misspelt "degrees" gives the other wording, "No direction
     in …: not used."
5. **Widen the list, weight the order.**
   - The **heard** list is the union over the reading's cone **aged to the end of the hour it
     triages**: `coneHalfWidth(ageMin + 60)`, ±91.7° at 5 min (29 directions), ±95° at 15 min; 5°
     steps within ±45°, 10° beyond. It misses 6 of 5,703 stagnant site-hours (0.1%).
   - The **held** cone is aged the same way since round 5 (`heldHalfWidth`): ±110° at 1 h (1-h
     misses 20 → 0), ±126.7° at 3 h (25 directions). At 3 h it adds no direction on the 10° grid,
     so the story hour is unchanged (`test:slow` confirms, round 6).
   - The **order** is votes weighted toward the heard value (tri30, **[assumed]** shape). Without
     the weighting, right calls fall from 42% to 35%.
   - On screen after the radio: **"List unchanged (1,357) · call order now weighted toward
     260°"**, the top 8 names, and the phone button on (`heardLine()`, tested).
6. **The phone page** shows the first N, N = 30 per caller **[assumed: 1 caller, 3 min per
   call]**, stamped with the wind's age and "a best guess of who is hit first, not a promise".
   **The broadcast page** groups every listed site by CBS wijk. Print CSS gives one sheet each;
   **never printed on paper yet.**
7. **Re-listen before each batch of calls** **[assumed operating rule]**.

The AI, said honestly, has three parts:

- a physics ensemble over the unknowns;
- a value-of-information rule that chooses what to fetch, and says it on screen;
- offline speech recognition as its ears, with a parser that refuses what it cannot trust.

No LLM writes or decides warnings. The language is "in the plume footprint" and "flagged by k of
M weathers", never a health level.

## Blackout mode

| Question from the brief | Answer | Status |
| --- | --- | --- |
| **What runs locally** | The production build, served on the laptop with `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. In the browser: plume model, ensemble (Web Worker), triage, tracing, VOI, the two sheets, and the tile-free map (our own CBS wijk outlines, PDOK credit on the map). Natively on the same laptop: `whisper-cli` with `ggml-large-v3-turbo`, ffmpeg, the parser and `pbcopy` (`atis-clip.sh run`). **The pitch deck** must also run locally: built to static `dist/` (hash routing, so a reload survives a plain file server) and exported to a PDF while online (B0), served on 127.0.0.1:4174 by the Vite already installed in `src/visualization` (B12, round 8), never `slidev dev`; the PDF in Preview is the zero-server fallback. | Served page: **41 requests, all to 127.0.0.1** (engineer, round 5). **Wi-Fi has never been physically off** (step B). The ATIS chain ran network-denied on synthetic voices (round 3: four runs, 260°/4 kt in 1.35–1.45 s, `atis-pitch-260-synthetic-runs.json`); **no teammate clip exists** (step A). **The pitch deck does not exist** (round 8, sixth round); Slidev is not installed here. B12 now uses `vite preview` (`vite/8.4.2`, `--version` and `--help` checked by the scout and T); whether it serves a Slidev `dist/` correctly, and survives a reload, is **[assumed, not run]**. It reads any `vite.config.*` in `src/slides/pitch/`, so the deck must have none (T). `slidev export` needs `playwright-chromium`, a download (B0, online) **[assumed from Slidev docs]**; without it there is no zero-server fallback. |
| **What data is stored** | In the app: 94 industrial sources, 19,890 CBS squares, 1,369 sensitive sites, the 2017 episode, KNMI 344 2015–2024. `data/plume/blackout-store.json` (235 kB): lid percentiles, the 10-year wind-turn table, the 2023 series, the direction × speed climatology by month × UTC hour. `data/blackout/`: `cbs-wijken-2024.geojson` (211 wijken, CC BY 4.0 via PDOK), `site-wijk.json`, `knmi344-2017-01.csv`, `atis-whisper-cases.json`, `atis-pitch-260.txt` (0655), `stage-checklist.md`. `data/plume/story-hour.json` (about 511 kB): the cached demo hour with three envelopes (silent, held, heard). | The cache is wired: held and heard at the story hour in about 50 ms (round 4); 16 ms from click to the heard line (round 5, cache hit). Any other hour computes live (6.7 s measured under load). A `planKey` test guards against a stale cache. |
| **When sensors or services go silent** | **Wind direction:** every direction in a cone around the last reading. Held: the 10-year light-wind p95 cone aged to the end of the hour (±110/120/126.7/143.3/170.4° at 1/2/3/6/24 h; 94.6–98.1% out of sample on 2023 for the base cone). Heard: aged to the end of the hour (about ±92–95°), order weighted toward the heard value. No reading: all 36 directions. **Speed:** the ladder 0.5/1/2/u/u+2 m/s. **Class:** the classes allowed by the sun's elevation (C–F at the story hour). **Lid:** 100/150/200/300/400 m plus the class default, floored at 100 m, and we say so. **No direction:** no phone ranking, broadcast page only. **Misheard direction:** refused with a reason. **Airport radio down too:** the page stays where it is; any wind a person reads from any source goes in the same box. | All in code and tested (91 tests; `test:slow` 3 of 3). **True weather hidden in blackout mode:** header "Weather: not known to the room", truth column folded, the replay-truth check and the residents timeline in closed `<details>`, the "Stagnant" badge hidden. Forecast mode (Open-Meteo) must fail quietly (not re-checked). |
| **What is client-side** | Everything at run time, with no server logic. Whisper runs natively, outside the browser, and we say so. | `/smog` uses the offline style. Still remote: OpenFreeMap on `/plume`, `/plume3d`, `/windsim`; `api.open-meteo.com` (forecast mode); loaders.gl/Draco and Cesium/3DBAG CDNs (`/plume3d`). All outside the demo. |
| **Who still gets helped** | Day nurseries, schools and care homes on the phone page, called by the DCMR control room. Every site in the footprint is on the broadcast page by wijk, for regional radio; this is where Prokino Charlois is (Charlois, 64 sites). GGD and Veiligheidsregio receive the same two sheets **[assumed]**. Port workers are not served by this demo, and we say so. | Phone and pager in an outage: **[assumed]**. DCMR in the NCV emergency network: **[unknown]**. Site phone numbers are not in our data; they come from the room's own list. Paper needs no assumption, but **nothing has been printed yet** (step D). |

## Demo plan (five minutes, offline)

**Before going on stage** (after the four human tasks at the top):

1. Online, once (B0): `(cd src/slides/pitch && npm install && npm run build)` → `dist/`;
   `(cd src/slides/pitch && npm run export)` → `slides-export.pdf`; open the PDF in Preview; copy
   it to a USB stick. (`export` needs `playwright-chromium`, a download: online only.)
   `npm run build` in `src/visualization`.
2. `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`; `curl -sI` on the worker
   `.mjs` (must be `text/javascript`). Serve the deck's `dist/` on 127.0.0.1:4174 with
   `src/visualization/node_modules/.bin/vite preview src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort`
   (repo root; B12).
3. Turn the Wi-Fi off, visibly (only if step B was done by a person). Open the deck on slide 1 and
   `/smog` in a second tab; switch between them once. In `/smog`, move the clock to 05:00, "Inputs
   go silent at this hour", then to the 08:00 hour (the cached hour, held 3 h). Browser zoom as
   recorded in step B (about 150%). **Stay on this hour.**
4. Terminal open next to the browser, the real transcript on the clipboard (or, without step A,
   the fallback in 3b below); both sheets pre-printed from this build.

**Roles:** presenter ______ (speaks all beats, does the two ▶ POINT + READ cues, does not touch
the laptop) · laptop driver ______ (the step-B person: slides, both switches, the typing, ⌘V,
confirm, scroll) · sheet holder ______ (the step-D person: sheet 1 in 3a, sheet 2 in 3c, sheet 2
to a juror in beat 4).

**Not rehearsed (round 8).** No clip, no Wi-Fi-off run, no paper, no human stopwatch, no deck. Timing is
Ideator A's machine read (macOS `say`, about 103 wpm): **about 4:20–4:30 before the two switches**,
against **4:15**. Cut 1 is taken (about −2 s, A's estimate **[assumed]**). The two slide ↔ app
switches and the read-aloud lines are not estimated; T expects cut 2 to be needed. The stopwatch
decides.

**Final script** (Ideator A, round 7: cut 1 taken, one typed string, a Screen column). **[S#]** =
slide on screen, **[APP]** = `/smog` on screen, **[D]** = laptop driver, **[H]** = sheet holder.
▶ POINT + READ = the presenter points at the panel line and reads it aloud, word for word.

| # | Screen | Line |
| --- | --- | --- |
| 1 | S1 | "Five to eight, a Tuesday in January. The air over Rotterdam has not moved all night. The DCMR control room runs the smog protocol, and it starts with a website and an e-mail. Tonight the Internet is gone. The room is staffed, responsible, and blind. In Charlois, a day nursery has just opened." |
| 2 | S2 | "One number: the wind direction. In all seventy-one stagnant hours of the January 2017 episode, it is the input worth most: knowing it exactly would cut the warning list about three times." (final: "exactly would", J and T) |
| — | S3 → APP | [D] advances to S3, then switches to `/smog` at the 08:00 hour, zoom as recorded in step B (about 150%). **Switch 1, timed.** |
| 3a | APP | *Only if a person did step B:* "This laptop has no Wi-Fi." *Otherwise:* "This page is served from this laptop's own address." |
| 3a | APP | "The page's last wind reading is three hours old, so it keeps every wind that could be blowing. It names what it misses most: the wind direction. And it refuses to rank phone calls it cannot justify." |
| 3a | APP | ▶ POINT + READ: "No phone list: without a direction the order is no better than the list. Print the broadcast page." |
| 3a | APP | "It prints one thing: the broadcast page, by neighbourhood." [H] holds up sheet 1. |
| 3b | APP | [D] clicks the transcript box and **types** `Wind to niner 0 degrees, 4 knots` (never pastes), then Read wind. The panel shows "Direction unclear (heard 'to 90'): not used. Type it or listen again." [D] clears the box. |
| 3b | APP | "First, a misread our speech model really made in testing: to niner zero. The page says: direction unclear, not used. Now the real broadcast." The clip plays, cut to the wind line, labelled "read by a team member, not a real broadcast". *If a typing slip gives "No direction in …", the presenter says "The page says: not used." and goes on.* **Without step A (J, round 7): no clip and no word "listen"**; see the 3b fallback below. |
| 3c | APP | [D] presses ⌘V and Read wind, confirms 260° / 4 kt, and the badge shows "heard, 5 min". The top 8 appears; the phone page holds 30. [D] scrolls once to Print phone page. |
| 3c | APP | "The laptop turns the radio into text, offline. A person checks: two sixty, four knots, and confirms. Now the page ranks: thirty calls, stamped with the reading's age." |
| 3c | APP | ▶ POINT + READ: "List unchanged (1,357) · call order now weighted toward 260°." |
| 3c | APP | "The list stays wide, because by nine this reading is an hour old; only the order leans toward two sixty. Prokino Charlois is on the broadcast page for Charlois, in every state." [H] holds up sheet 2. |
| — | APP → S4 | [D] switches back to the slides and advances to S4. **Switch 2, timed.** If the app failed earlier, [D] stays on S3 and shows the screenshots, then goes on to S4. |
| 4 | S4 | "Over the whole episode, without a wind reading, about one call in six is right; with the three-hour-old reading, one in four; with the radio reading, an hour old, about two in five." [H] hands sheet 2 to a juror. |
| 4 | S4 | "It ranks places; it does not measure air." (Final, J: the cone-miss passage "And we found our own bug … six in five thousand seven hundred." is cut; backup slide 7 and Q&A only.) **Cut 3** (T, only under the timing rule): drop "with the three-hour-old reading, one in four;" from the line above. |
| 5 | S5 | "Next: one laptop in the DCMR control room and one stagnant-night drill this winter, with these two sheets." |
| 5 | S5 | "Then a fresher source for the one number: with the exact wind, right calls reach ninety-five percent." **(cut 2, only if the stopwatch run was at or under 4:15)** |
| 5 | S5 | "When the Internet goes down, our AI knows the one number it is missing, the wind direction, and how old it is. One sentence from the airport radio, confirmed by a person, about doubles the calls that reach the right places." (Final, J: ends here; "and almost nobody drops off the warning" is cut from the spoken sentence.) |

Cut 2 is about 8 s. Since round 7 the 95% is **not on slide 5** (J): if cut 2 is taken, nothing
on screen shows a number nobody says. The 95% stays in the backup table and Q&A 1.

**3b fallback without step A (J's ruling 3, round 7; wording settled by T, round 8).** No clip
is played and nobody says "listen". The driver pastes the committed text
`data/blackout/atis-pitch-260.txt` (put on the clipboard beforehand with
`pbcopy < data/blackout/atis-pitch-260.txt`). The documenter ran the app's parser on that file in
node in round 7: `parseAtis` gives 260°, 4 kt, time 0655, "wind 260 degrees 4 knots", no refusal.
**Spoken line: "the broadcast's text, prepared earlier"** (T, round 8: it is the script, not a
model output; J did not object). Never say it was transcribed on this laptop unless step A was
done on it. The four synthetic-voice offline runs (`atis-pitch-260-synthetic-runs.json`, round 3)
heard the time as "0645" and are not used on stage.

**Stopwatch sheet** (Ideator A, round 7, with T's switch row; printed in step D). Start on the
presenter's first word; lap on the last words.

| Beat | Lap at (last words) | Machine read | Seconds (person) |
| --- | --- | --- | --- |
| 1 Problem | "…a day nursery has just opened." | 32.6 s | |
| 2 Insight | "…about three times." | 20.5 s | |
| **Switch slides ↔ app** | 1: S3 → `/smog` on screen · 2: `/smog` → S4 on screen | **not estimated** | 1: ____ 2: ____ |
| 3a Held | "…by neighbourhood." + sheet 1 up | 33.7 s + read-aloud line | |
| 3b Bad read; radio | clip ends (or the pasted text is read) | about 30.5 s | |
| 3c Heard | "…in every state." + sheet 2 up | 51.2 s + read-aloud line, minus cut 1 | |
| 4 Proof | "…it does not measure air." | 46.4 s | |
| 5 Sentence | "…drops off the warning." (final: "…reach the right places.", about 32 s without cut 2, estimate) | 45.0 s | |
| **Total** | | **about 4:20–4:30 before the switches** | **must be ≤ 4:15 (255 s)** |

Timer ______ · date/time ______ · zoom used ______ % · over 4:15? Take cut 2.

**Why the heard step is not circular:** the radio gives 260°, the 06:50–07:00 UT mean. The page
triages 08:00–09:00 local, whose stored wind is 270°, and every score is against that hour.

**Q&A ready (not spoken unless asked).**

Ideator B's three proof answers (round 6, ≤ 15 s each by word count, not stopwatched):

1. **"Is 42% good?"** "It is not the ceiling. Without a reading, one call in six is right; with
   the radio, two in five; with the exact wind, ninety-five percent. The gap to ninety-five is
   what a fresher reading buys."
2. **"Why only January 2017?"** (B, round 7, two sentences as T asked) "It is the stagnant
   episode we have hour by hour, with weather and measurements: about four days, so we show an
   interval, not a point. The wind cone was checked on 2023." Never "holds on 2023" about right
   calls: the right-call numbers are January 2017 only.
3. **"What if the radio is wrong?"** "Two guards. A misheard direction is refused, you saw it. A
   heard one is never trusted exactly: it is aged, about ninety degrees each side, and only
   reorders the calls. The warning list does not shrink."

Ideator A's list (rounds 5–6) and T's additions:

- **"Right according to what?"** (T, final) "The places our model plume reaches with the wind
  measured that hour at the airport station; it is a ranking check, not a measured
  concentration."
- **"Why the airport radio, not a wind vane on the roof?"** (T, final, first answer to give) "Any
  wind a person reads goes in the same box; a roof vane is the obvious next step, and the radio
  is what exists in every city today."
- **"Does the radio cone miss places?"** (J, final: moved here from beat 4) "We found our own
  bug. Our first radio cone was too narrow: it missed thirteen in a hundred of the site-hours the
  real weather reached. Aged to the end of the hour, it misses six in five thousand seven
  hundred."

- "Isn't the radio step circular?" No: see above.
- "Traffic is most of the NOx in Charlois." Yes, and we do not model it; the page ranks where the
  port's stacks could reach.
- "Why no phone list without the wind?" Without a wind reading a top thirty gets about one call in
  six right; with a three-hour-old reading, one in four.
- "Thirty calls?" One caller, three minutes a call, ninety minutes: our assumption, printed on the
  phone page.
- "Where is Prokino on the list?" On the broadcast page for Charlois, in every state; no rank.
- "Is the speech recognition in the browser?" No, natively on the same laptop, offline.
- "What if the airport radio is down too?" The page stays on the broadcast page and "most
  valuable missing input: wind direction"; any wind a person reads goes in the same box.
- "And at your own hour?" Five of the first thirty; chance is about 4.6 (30 × 208 / 1,357,
  re-read from `story-hour.json` by A, round 6). A westerly that turned ten degrees, which is why
  the page stamps the age and asks again.
- "Where does 260° come from?" KNMI's 10-minute mean ending 07:00 UT; a real ATIS uses its own
  averaging, which we did not check. 4 kt is 2.06 m/s, in line with KNMI's 2.0 m/s (T).
- "Never misses?" Six in 5,700 in this episode; by design the cone is a p95, so up to about one
  in twenty.
- "Compared to the three-hour-old reading?" 23% → 42%, nearly double (×1.8; 90%: 1.5–2.3).
- **12. "After the radio, why does the panel still say the wind direction is the most valuable
  missing input?"** "Because by nine the reading is an hour old. The page keeps every direction
  the wind could have turned to in that hour, so a fresher direction is still worth the most.
  That is why it stamps the reading's age and asks again before each batch of calls." (No count
  is spoken; none is on screen.)
- **"Why did the held screen show a count and the heard one not?"** (engineer, round 6) The two
  counts average over different weather sets: held 25 directions within ±127° of 310°, 5 speeds;
  heard 29 directions within ±92° of 260°, 7 speeds. Which difference dominates was **not
  measured**; say so, do not invent a cause (T).
- **"±92° for a reading five minutes old?"** It is the p95 turn over ten years of KNMI 344 for the
  age at the **end** of the triaged hour (65 min); light winds wander.
- **"The map did not change."** "With an hour-old reading the honest warning is still the whole
  city; what changes is the order of the calls." Say it before a juror notices.
- Isn't NOx ≥ 1 cherry-picked? Fixed by a rule before the sweep; the direction is worth more at
  every higher level. Does the weight shape matter? Barely; weighting at all does (35% → 42%).
  The hours are correlated (71 hours, about 4 days), so the intervals are block bootstraps.

### Pitch deck (for `src/slides/pitch/`; NOT built, sixth round)

**Status (round 8, 06:11):** the folder does not exist. Nobody has built, exported or opened it, online or offline.
Below is everything the final step needs to create it without asking: the setup (T and J, round
7), the five slides from Ideator A's round-7 table with J's two rulings applied, and the three
backup slides. Speaker notes: the "Final script" table above, split by its Screen column (S1 → slide
1, S2 → slide 2, the S3 → APP switch row and every APP row → slide 3, the APP → S4 switch row and
S4 → slide 4, S5 → slide 5).

**Setup (must-fix of both mentors, rounds 7 and 8):**

- Headmatter: `theme: default`, `title: Group 5 · Blackout pitch`, `fonts: { provider: none }`
  with system font stacks (as in the ideation deck), **`routerMode: hash`** (T: a static `dist/`
  then survives a reload or deep link on a plain file server; with the default history mode a
  reload of `/3` gives a 404 **[assumed from Slidev docs, not run]**), `download: false`,
  `drawings: { enabled: false }`, `transition: none`. No remote images, fonts, scripts or iframes.
- `package.json`: name `group5-pitch-slides`, private, scripts `dev: slidev`, `build: slidev
  build` (output `dist/`, as the checklist's B0/B12 assume), `export: slidev export` (default
  output `slides-export.pdf`, as B0 assumes). `@slidev/cli` and `@slidev/theme-default` **pinned
  to exact versions, not `latest`**; if the versions are not known when the file is written, B0
  installs them online with `npm install --save-exact` and the exact versions are committed.
  `playwright-chromium` is needed for `export` **[assumed from Slidev docs]**: list it, or install
  it in B0 online.
- **No `vite.config.*`** in `src/slides/pitch/` (T, round 8): B12's `vite preview` would load it
  from that folder, and Slidev plugins are not installed in `src/visualization`.
- Present from `dist/` (served on 127.0.0.1:4174 by the installed Vite, B12) or the PDF. **Never
  from `slidev dev`.**
- After writing the files: try `npm install && npm run build` in `src/slides/pitch/` if allowed
  and report the exact result, or the exact reason it was not run (T). Never write "built",
  "exported" or "works offline" for anything not run.
- Images local only. Slide 3's fallback copies the round-5 screenshots into the deck folder
  (`rounds/round-5/wind-engineer-1-held.jpg`, `-2-heard.jpg`), each **labelled "placeholder, to be
  replaced by the 150% run"** until `data/blackout/heard-150.png` exists. The round-5 heard one
  shows the old VOI count.
- Ledger-"yes" numbers only on slides 1–5 (T traced every one, round 7).

**Main slides** (body text; small source footers not counted):

| Slide | On-screen words | Words | Notes |
| --- | --- | --- | --- |
| 1 Problem | **07:55 · Charlois · no Internet.** DCMR smog room: staffed, responsible, blind. | 10 | Beat 1. Footer: Draaiboek Smog 2024 §2.3; DCMR peer review 2024 (24/7). |
| 2 Insight | **One missing number: wind direction.** Worth most in 71 of 71 stagnant hours · about 3×. | 15 | Beat 2. Footer: "NOx ≥ 1 µg/m³ plume footprint, level fixed by a rule before the sweep; `voi-sweep.mjs`." |
| 3 Demo | **The AI refuses twice before it helps.** held → refused → radio → heard. Served from this laptop. *(fallback: the two placeholder screenshots)* | about 15 | J's ruling 2: the repeatable line is the title, replacing "Live, offline:". Never "Wi-Fi is off" on the slide. Shown while the driver switches, or as the fallback if the app fails. Notes: the switch row, beats 3a–3c with both ▶ lines, the 3b fallback. |
| 4 Proof | **Right calls in the first 30: 18% → 42% · ×2.3.** Cone misses: 13.4% → 0.1%. | 13 | Beat 4. Footer (B, round 6): "Right calls in the first 30: 18% without a wind reading → 42% with a radio wind an hour old, about doubles (×2.3; 90%: 1.7–3.4). 71 stagnant hours, January 2017, NOx ≥ 1 µg/m³." "One in four" (23%) is spoken, not on the slide. Never "more than". |
| 5 Next step | **Next: a DCMR drill, this winter.** One radio sentence about doubles the right calls. | 14 (J: 13) | J's ruling 1: "Exact wind: 95%" removed (spoken only, cut 2 rule; in the backup table). Notes: beat 5, all three lines, cut 2 marked. |

**Backup slides (shown only if needed):**

6. **Fallback: transcript** (scout, round 6; J's ruling 3, round 7). Title **"Airport radio,
   07:55: the broadcast's text"**. Quote: "… Wind two six zero degrees, four knots …" → parser
   260°, 4 kt → operator confirms. Spoken: "the broadcast's text, prepared earlier" (T, round 8).
   Label until step A is done: "prepared text, not a recording";
   after step A, the words from `atis-pitch-260-teammate.transcript.txt` and "read by a team
   member, not a real broadcast". Never play the synthetic audio (macOS voice licence).
7. **Backup: the proof table** (B, round 6, exact text). Title: "Right calls in the first 30, with
   intervals".

   | | without a wind reading | 3-h-old reading | radio wind, 1 h old | radio ÷ none |
   | --- | --- | --- | --- | --- |
   | point | 18% (349 / 1,926) | 23% (434 / 1,891) | 42% (818 / 1,926) | ×2.3 |
   | 90%, 6-h blocks | 12–25% | 15–31% | 33–52% | 1.7–3.4 |

   Line under the table: "Paired: every resample draws the same hours for all three columns, so
   the ratio's interval keeps their link. 10,000 resamples of 6-hour blocks; 3 h and 12 h give a
   lower bound of 1.77 and 1.65." Add one line (documenter, so J's "it stays in the backup table" holds; ledger row "95%"): "With the exact wind: 95% (92–97%)." Footer: "71
   stagnant hours, January 2017 · NOx ≥ 1 µg/m³ · 3-h column from hour 3 (69 h) ·
   `voi-sweep.mjs`; 18% also `ensemble-check.js`." No ×1.82 column.
8. **Credits.** "Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via
   PDOK, CC BY 4.0. Vereenvoudigd door Group 5." Also KNMI, ERA5, Luchtmeetnet, the register
   sites.

## Proof

What we can show today:

- **91 tests pass** in `src/visualization` (engineer, rounds 6–8; Mentor T re-ran `npm test` at
  06:10 in round 8, 91 pass, 0 fail, 1.6 s). svelte-check: 0 errors, 9 warnings. **`npm run test:slow`: 3 of 3, 184 s** (engineer,
  round 6; taken as reported by both mentors). Build exit 0 (engineer, round 5; not re-run).
- **The panel text is held to the script by tests** (`panel-text.test.js`): "No phone list …"
  with no names before a direction; "List unchanged (1,357) · call order now weighted toward
  260°" after it; the heard VOI line without a count (new, round 6).
- **The refusal:** `Wind to niner 0 degrees, 4 knots` → "Direction unclear (heard 'to 90'): not
  used. Type it or listen again." Checked in node by the scout, J and T in round 6; T also ran six
  typing slips (all refuse). Seen in the served page by the engineer in round 5.
- **The cone fix, two scripts written apart:** the age-correct heard cone misses **6 of 5,703**
  stagnant site-hours; the round-3 cone missed **762**; at the 07:00-local hour **258 → 0**
  (`test:slow` re-confirms, round 6).
- **Right calls over the episode**, one definition: for each hour, the first 30 places of the call
  order, counted if the real plume reached them (NOx ≥ 1 µg/m³, that hour's own weather), pooled:
  Σ hits ÷ Σ min(30, places reached). Silent 18% (two scripts) → heard 42%; oracle 95%.
- **The served `/smog` made 41 requests, all to 127.0.0.1** (round 5). Wi-Fi was not physically
  off.
- The team found and retired its own numbers (self-scored claims in round 3, the 13.4% bug and
  the 16.9% sample in round 4, "more than doubles" in round 5, the heard VOI count in round 6)
  before the jury did.

**The proof table (full, for the ledger).** Right calls in the first 30, NOx ≥ 1, stagnant hours,
`voi-sweep.mjs --classes=shipped`, 05:18 run (Ideator B, round 5). Paired 6-h block bootstrap,
90%, 10,000 draws; block length chosen, not fitted **[assumed]**; 3 h and 12 h give lower bounds
1.77 and 1.65 for heard ÷ silent.

| | silent | held 3 h (from hour 3, 69 h) | heard 1 h old (tri30) | heard ÷ silent | heard ÷ held |
| --- | --- | --- | --- | --- | --- |
| point | 349 / 1,926 = **18%** | 434 / 1,891 = **23%** | 818 / 1,926 = **42%** | **×2.34** | ×1.82 |
| 90%, 6-h blocks | 12–25% | 15–31% | 33–52% | **1.68–3.38** | 1.46–2.33 |

Also from `voi-sweep.mjs` (round 4): heard without weights 35% (28–43%); oracle 95% (92–97%).
Heard − silent: +24.4 pp (15–34). Share of resamples with heard ÷ silent ≥ 2: 79%.

**Numbers ledger.**

"Stage": **yes** = may go on a slide or be spoken; **backup** = backup slide or Q&A; **no** =
retired. "Two scripts" = reproduced by a second script written apart. "08:00" is the app's hour
08:00–09:00 local, Tue 24 Jan 2017.

| Number | Meaning | Pollutant, hours | Script | Stage |
| --- | --- | --- | --- | --- |
| **71 of 71 hours, all 7 levels** | the direction is the most valuable first input | NOx 1/5/10/20, PM10 2/5/10; 71 h | `voi-sweep.mjs` | **yes** |
| **about 3×** (median 3.2×, 2.91–3.29) | expected list, silent ÷ direction known | NOx ≥ 1, 71 h | `voi-sweep.mjs --classes=shipped` | **yes** |
| 1,357 → 424 | the 3× as expected list sizes | NOx ≥ 1, 71 h | same run | backup |
| 3.2× → 6.2× (NOx); 5.8× → 12.8× (PM10) | the value rises with the level | 71 h | `voi-sweep.mjs` (round 3) | backup |
| NOx ≥ 1 by rule; median true list 44 / 10 | the stage level, from a rule stated in advance | 71 h | `voi-sweep.mjs` | **yes** (as a rule line) |
| **18%**, "about one in six" | right calls, silent (349 / 1,926) | NOx ≥ 1, 71 h | `voi-sweep.mjs` **and** `ensemble-check.js ONLY='^silent'` (equal hour by hour) | **yes**, two scripts |
| **23%**, "one in four" | right calls, held 3 h, from hour 3 (434 / 1,891) | NOx ≥ 1, 69 h | `voi-sweep.mjs` (05:18 run, after the held fix) | **yes** (beat 4) |
| **42%**, "about two in five" | right calls, heard tri30 (818 / 1,926) | NOx ≥ 1, 71 h | `voi-sweep.mjs`; `ensemble-check.js` gives 43.4% under another denominator | **yes** |
| **×2.3, "about doubles"** (×2.34; 90% 1.68–3.38) | heard ÷ silent, paired 6-h block bootstrap | NOx ≥ 1, 71 h | B's reader of the `voi-sweep` JSON | **yes** ("×2.3" on slide 4, "about doubles" spoken and on slide 5: "One radio sentence about doubles the right calls.") |
| 90% intervals 12–25 / 15–31 / 33–52%; 1.7–3.4 | the backup table | NOx ≥ 1, 71 h (69 h held) | same | backup slide |
| ×1.82 (1.46–2.33), "nearly double" | heard ÷ held 3 h | NOx ≥ 1, 69 h | same | **Q&A only** |
| **13.4% → 0.1%** (762 → 6 of 5,703) | true site-hours missed: round-3 cone → age-correct cone | NOx ≥ 1, 71 h | `voi-sweep.mjs` (`--heard-hour=0` and default) **and** `ensemble-check.js` (round-4 cross-check) | **yes**, two scripts |
| 258 → 0 | the 07:00-local hour, before → after | NOx ≥ 1, 07:00 local | `test:slow` + `voi-sweep.mjs` | backup, two scripts |
| 6 of 10,751; 792 (7.4%) | the same on all 143 hours | NOx ≥ 1 | `ensemble-check.js` | backup |
| held 1 h misses 20 → 0 | the held-cone fix at 1 h | NOx ≥ 1, 143 h | `ensemble-check.js` (engineer, round 5) | backup |
| "at most about 5% by design" | the cone is a p95 | — | `cone-check.js` | **Q&A only** |
| **95%** | right calls with the true direction and speed | NOx ≥ 1, 71 h | `voi-sweep.mjs` | **yes**, spoken only (beat 5, cut 2) and Q&A 1; backup slide 7. Not on slide 5 since round 7 (J) |
| 35% | heard without weights | NOx ≥ 1, 71 h | `voi-sweep.mjs` | backup |
| 1,357 in every state; 0 of 208 missed | story-hour list and misses | NOx ≥ 1, 08:00 | `story-hour.json`; `test:slow` (round 6) | backup; "List unchanged (1,357)" is on screen and read aloud |
| R1 5 of 30 (tri30), 0 (uniform); chance ≈ 4.6 | right calls at the story hour | NOx ≥ 1, 08:00 | `story-hour.json` (re-read by A, round 6) | **Q&A only** |
| 208 (88 / 106 / 12 / 2) | the 08:00 hour's true list by type | NOx ≥ 1, 08:00 | `story-hour.json` | backup |
| VOI 426 of 1,357 (held) | the held VOI line on screen | NOx ≥ 1, 08:00 | `story-hour.json`, `voi.js` | on screen; not spoken |
| VOI heard: "a fresher wind direction", no count | the heard VOI line on screen | 08:00 | `BlackoutPanel.svelte`, `panel-text.test.js` (round 6) | on screen; not seen in a browser yet |
| Held ±127° (126.7°, 25 directions) at 3 h; heard ±92° (91.7°, 29 directions) at 65 min | the two cones at the story hour | — | `story-hour.json` (engineer, round 6) | Q&A |
| Prokino on the broadcast page, Charlois 64 sites, every state | where the persona is | NOx ≥ 1, 08:00 | `story-hour.json`; the broadcast sheet | **yes**, as "on the broadcast page for Charlois". No rank |
| ±90/110/120/140/160/170°; 94.6–98.1% on 2023 | the base held cone, 10-year p95, out of sample | KNMI 344 2015–2024 | `blackout-store.js`, `cone-check.js` | backup; Q&A 2 as "the wind cone was checked on 2023" |
| ±91.7° (5 min) / ±95° (15 min) | the heard list cone | — | `ensemble.js`, tests | backup |
| 0 of 87,696 hours; C–F at the story hour | class bands never exclude our own class | KNMI 344 | `class-check.js` | backup |
| 41 requests, all localhost | served `/smog` (`npm run preview`) | — | engineer, round 5 | **yes**, said as "served from this laptop's own address"; not "Wi-Fi off" until step B |
| 91 tests; `test:slow` 3 of 3 | engineering | — | `npm test`, `npm run test:slow` | **yes** |
| `Wind to niner 0 degrees, 4 knots` → refused with a reason | a confident wrong wind, caught | — | `atis.test.js`; node runs by scout, J, T (round 6) | **yes**, shown |
| about 2 s | clip to wind, network denied | synthetic voice, 0655 | `atis-clip.sh run` | backup until the teammate's clip (step A) |
| N = 30 per caller | phone capacity | — | none | **yes** ("thirty calls"), labelled on the phone page **[assumed: 3 min per call]**; "one caller, ninety minutes" Q&A only |
| 326 µg/m³ SO₂ | it happens here | SO₂, 21 Jan 2017 | Luchtmeetnet via the app README | yes, context only |
| p10 40 m, median 120 m, p90 372 m | ERA5 lid, low-wind winter nights | lid | `blackout-store.js` | backup, with the 100 m floor said |
| −1.4° sun; sunrise 08:34 local | the story hour is before sunrise | 08:00 | `sun-check.js` | backup |
| 288 of 288; 1,369 of 1,369 | climatology = VOI weights; every site has a wijk | — | `climatology-check.js`, `cbs-wijken.js` | backup |

**Retired numbers and claims (not to be used anywhere, with the reason):**

| Retired | Reason |
| --- | --- |
| **"More than doubles"** in any form; B's bare "doubles"; "doubles" with held as the "before" | Paired lower bound 1.68 < 2 (round 5); the team keeps its own rule. |
| "Nearly double" (23% → 42%) on stage | Q&A only (J). |
| **16.4%** (349 / 2,130) | ensemble-check's other denominator (30 × hours). Never near a slide. |
| The heard VOI count ("about 562") on screen or spoken | Not comparable with the held 426 (different weather sets); hidden in code, round 6. |
| "One caller, ninety minutes" spoken in 3c | Cut 1, taken in round 6 (both mentors). Printed on the phone page; Q&A only. |
| "Holds on 2023" about the results; the tail of B's Q2 | Only the wind cone was checked on 2023 (T); J's cut (round 6). |
| `wind to niner 0 degrees 4 knots` (no comma) as the rehearsed string | Refuses the same, but one string everywhere: the checklist's, with the comma (J, round 6). |
| `wind to 90 knots` as the test string | Parses 90 kt and gives a different message (T). |
| "The top 30 appears" as a stage direction | The panel shows 8; the phone page holds 30. |
| The round-5 heard screenshot as the demo fallback, once the 150% one exists | It shows the old VOI count (J, round 6). |
| Presenting from `slidev dev`; `@slidev/cli` at `latest` in the pitch deck | Needs a server and lazy module loads; an npm fetch (T, round 6). |
| "Exact wind: 95%" on slide 5 | If cut 2 is taken, the slide would show a number nobody says (J, round 7). Spoken only; backup slide. |
| "Live, offline:" as slide 3's heading | Replaced by the repeatable line "The AI refuses twice before it helps." (J, round 7). |
| Slide form "About twice the right calls; 6 in 5,700 missed" | "Twice" breaks the "about doubles" rule (T, round 7). |
| "Never reload a slide URL" as an operator rule | Not needed once the deck uses `routerMode: hash` (T, round 7). Still in B12 (round 8) until a built deck shows hash routing; the scout deletes it then. |
| Playing or mentioning an audio clip without step A; "listen" without a clip | J, round 7. The 3b fallback pastes the prepared text. |
| "The radio transcript, made offline on this laptop" for `atis-pitch-260.txt` | That file is the pitch script, not a speech-model output. Settled in round 8: "the broadcast's text, prepared earlier" (T). |
| B's "13.4% single-source" row; B's alternative beat 4 ("it doubles … one in a thousand") | 13.4% is two scripts (T); A's three-baseline beat stays (J). |
| Pasting the misheard line in beat 3b | It would overwrite the real transcript on the clipboard (T). |
| The engineer's round-4 partial silent figure (8.2% on 17 hours) | Partial run, other denominator. |
| "The right thirty"; 26 of 30; 80%; 69% | Self-scored (heard = true wind). Round 3. |
| "Nobody drops off the warning"; "never dropped"; 0 of 10,778; "warns wider, never less" as a rule | 6 of 5,703 were missed. |
| 1,357 → 1,298; "Heard wind: 1,357 → 1,357"; any shrinking list or map after the radio | Round-3 cone; the honest heard list is 1,357. |
| "The cone closes to forty degrees" | The list cone is about ±92–95°. |
| 31% (heard uniform); 16.9% | 10° grid gives 35%; 16.9% was a stride-6 sample. |
| Every Prokino rank | Unstable in a flat part of the order; she is on the broadcast page. |
| R1 = 5 of 30 as a stage number; "at most about 5% by design" spoken | Chance level; invites a statistics debate. Q&A only. |
| Screenshot 5 (round 4, broadcast page) as app output | Hand-drawn highlight. |
| Python `http.server` for the app and for the deck; the 5:00 / 4:45 limit; 9.0 s / 5.6 s waits | Use `npm run preview` for the app and the installed `vite preview` for the deck (B12, round 8); limit 4:15; cache wired. (Step B's app fallback line still names `python3`, only if `npm run preview` fails.) |
| 1,239, 1,279, 1,300, 1,301; heard270 rows; PM10 stage rows; 188 → 55; 14% / 32%; round-1 numbers | Older grids, artefacts and scripts. |
| The mean-concentration order; B's in-hour re-listen twist; the sub-hour truth sensitivity | Exploratory; story frozen. |

**Limits said out loud:**

- The model is industrial-only, and 6 to 400 times below the stations.
- Hourly timing correlation is r ≈ 0.
- Stack heights are assumed per sector.
- It is a steady-plume screening model with Pasquill–Gifford σy; a light-wind plume meanders
  wider, so our right-calls scoring is harsh on a 10° error.
- Every lid is floored at 100 m, while ERA5 gives 40 m at the story hour.
- The heard reading is a KNMI 10-minute mean, not an ATIS 2-minute mean. We hold no ATIS
  recordings and no sub-hour wind.
- The weighting shape, N = 30 and the bootstrap block length are assumed.
- Airport wind is not port wind.
- NOx ≥ 1 µg/m³ is a near-zero increment, chosen by a rule. It is the footprint, not a health
  level.
- The 71 hours are correlated (about 4 days), one episode. The bootstrap resamples per-hour
  counts and does not model error within an hour.

## Next step

**Adopter: the DCMR control room**, which runs the province's smog protocol around the clock and
is reachable 24/7 **[sourced]**. With our page its work does not change; only its input does.
Pager and phone stay its outputs.

First action: keep the page and its stored data on one control-room laptop, and run one
stagnant-night drill this winter with the two sheets.

**The next source is a fresher direction.** With the exact direction (class and lid still
unknown) right calls reach 95%, against 42% for an hour-old heard wind (`voi-sweep.mjs`). A port
mast, or a person reading a wind sock on site, goes in the same box as the radio. This also
closes the airport-to-port gap.

Still missing (both mentors keep next step at 6 for this; J: no path above about 0.6 without it):

- A named contact at DCMR or GGD, or a sentence from one ("we would drill this"); a date for the
  drill.
- Whether pager and phone work in an outage **[assumed]**.
- Whether DCMR takes part in the NCV **[unknown]**.
- Staffing per shift (not found), so N stays assumed.

## Decisions (round by round)

**Round 1, first pass** (`c9defdc`)

1. Story hour 08:00, Tue 24 Jan 2017; the SO₂ spike as context only.
2. A missing lid becomes a lid ensemble, warned on the union.
3. AI: autonomous triage plus offline ATIS speech-to-text, with a person confirming.
4. Ranking language only, never health levels.
5. Demo from a production build on localhost with the Wi-Fi off; one pre-printed call sheet.
6. Dropped: `/plume3d`, LBM as a section, live LLM warnings, LoRa, EUMETCast, Meteor, AIS,
   "static build" as the answer, noses as sensors, the atlas, flares, NOAA APT, live printing,
   live ATIS reception.

**Round 1, second pass** (`772ed03`)

1. Problem line: the DCMR control room, staffed and blind. Adopter: DCMR.
2. Story: NOx in Charlois, Prokino Charlois KDV.
3. Insight: value of information (the wind direction).
4. Demo reversed: silent → radio → a person confirms → the result → the phone page.
5. One cone: the 10-year light-wind p95. Lid floor 100 m, said. Speed ladder.
6. Two-tier call sheet. GeoJSON-only map. Only numbers from repo scripts go on slides.
7. Dropped: source throttling (Q&A only), "Prokino 1st or 180th", Coastguard VHF, PMTiles,
   Whisper in the browser.

**Round 2** (`22a89d2`)

1. Story clock corrected: the operator hears the previous hour's 260° and triages the 08:00 hour.
2. Climax moved from list size to right calls in the first 30, pending an honest re-run.
3. NOx decided; PM10 off the slides.
4. Class bands at low sun; parser hardening; the Apple-voice clip out of anything public.
5. A silent wind prints the broadcast page only; "N = 30 per caller (assumed)" is printed.
6. Dropped: "the list collapses", the lid step, ATIS cloud → class, 20/66/411.

**Round 3** (`b1c6ac6`)

1. The right-calls climax at the story hour is dropped (chance level).
2. New spine: the AI knows the missing number, how old its copy is, and when to refuse to rank.
3. Mechanic: widen the list (cone aged to the end of the hour), weight the order.
4. "Never drops" retired until the fix is in the app.
5. Insight frozen: 71 of 71 hours, about 3×, NOx ≥ 1 by rule.
6. Mentor J's sentence; Prokino "on the broadcast page for Charlois"; the phone page after the
   radio kept, stamped with the age.
7. Hide the replay truth in blackout mode. Clip 0655 / operator 07:55. One home for the shared
   code. Story frozen. Next step: a fresher direction source (95%).

**Round 4** (`70b42ce`)

1. The cone fix is done in the app and confirmed by two scripts: 762 → 6 of 5,703; 258 → 0.
2. The radio changes the order, not the list (1,357 in every state); the visible change must be
   no call order before a direction and "List unchanged …" after it.
3. The doubling's baseline is named (silent, "without a wind reading"); the verb waits for a
   paired test.
4. Sentence: "almost nobody drops off the warning".
5. Held cone gets the end-of-hour fix; truth leaks folded; refusal shown before the clip;
   `pbcopy`; `npm run preview`; limit 4:15; PDOK credit; four human tasks with owner slots.
6. Retired: 1,357 → 1,298, 31%, 16.9%, "nobody", "the cone closes", every Prokino rank.

**Round 5** (`8ca856b`)

1. Verb: "about doubles" (A's pre-written rule; paired lower bound 1.68); "×2.3" on the slide.
2. Beat 4: A's three baselines, no verb; "one in four" (23%) yes.
3. Ledger closed: 18% and 13.4% two scripts; ×1.82 Q&A only; 16.4% retired.
4. `NO_PHONE` kept with "Print the broadcast page."
5. Beat 3b: the misheard line is typed, so the real transcript stays on the clipboard.
6. "Top 8 appears; the phone page holds 30"; scroll to Print phone page checked in step B.
7. Heard VOI count: reword or hide with a test (mentors differed; working line: reword).
8. Two cuts in beat 2; stage zoom about 150% from 5 m; "Wi-Fi is off" only after step B; engine
   to be frozen after the VOI change and one `test:slow`.
9. Pitch deck: not built in that documentation step.

**Round 6** (`910bf18`)

1. **Heard VOI count hidden, with a test:** "a fresher wind direction (last heard 5 min ago)".
   Closes the round-5 disagreement.
2. **`src/visualization` frozen** at `d7e4776` (91 tests; `test:slow` 3 of 3). Changes only for a
   rehearsal defect, with a test.
3. **The demo stays on the story hour** (T: the heard VOI wording is right only where the
   direction is the best input).
4. **Cut 1 taken now** (both): "one caller, ninety minutes" out of 3c. Cut 2 (95% sentence) stays
   the stopwatch's call.
5. **One typed string everywhere:** `Wind to niner 0 degrees, 4 knots` (J).
6. **Q&A 2, mentors differ in detail** (J: keep the 2023 sentence; T: two sentences, 2023 only
   about the cone). **Working line:** J's three-sentence cut with "the wind cone … was checked on
   2023".
7. **Q&A 12 stands**; B's three proof answers and backup slide adopted.
8. **Stage roles** (presenter, laptop driver = step-B person, sheet holder = step-D person) and
   **two ▶ POINT + READ cues** adopted; **names blank**.
9. **Human steps A → B → D → C, owners first**; heard screenshot at 150% in step B; round-5
   screenshots are placeholders only.
10. **Pitch deck offline-safe** (T): no remote fonts or assets, pinned Slidev, static build or PDF,
    PDF on laptop and USB, opened with Wi-Fi off in step B, never `slidev dev`.
11. **Pitch deck: not built in this documentation step** (fourth slip; this step limited to the
    log, this file and the ideation deck). Its full text and rules are above.
12. **Dropped:** any code change without a rehearsal defect; any new number, run, interval, beat,
    persona, channel or Q&A item; B's critique and alternatives (story frozen).

**Round 7** (`0ac182b`)

1. **Cut 1 taken** in the script (A); "one caller, ninety minutes" is Q&A only.
2. **One typed string** in 3b: `Wind to niner 0 degrees, 4 knots` (A, as the checklist's B8).
3. **Slide table adopted** (A): five slides, about 15 words each, every number a ledger "yes"
   (T traced each), every script line mapped to S1–S5 or APP; two timed switches.
4. **Slide 5 without the 95%** (J): "Next: a DCMR drill, this winter. One radio sentence about
   doubles the right calls." The 95% is spoken only (cut 2) and on the backup slide.
5. **Slide 3's title is the repeatable line** (J): "The AI refuses twice before it helps."
6. **Slide 4 as A wrote it** (J); "about one in six" for 18% stays spoken (T: generous but inside
   "about"; never "exactly").
7. **No clip without step A** (J): 3b pastes the prepared text; never "listen". The spoken
   wording is open (see the 3b fallback; documenter's working line).
8. **Deck setup** (T and J): `fonts.provider: none`, `routerMode: hash`, exact pinned versions,
   `build` → `dist/`, `export` → `slides-export.pdf`, no remote assets, placeholders labelled.
9. **Checklist B0, B11, B12 adopted** (scout); T adds the `python3` stub risk (check in B0 or use
   Vite preview) and asks that the PDF is opened in Preview online.
10. **Q2 in two sentences** (B), 2023 only about the wind cone.
11. **Pitch deck: not built in this documentation step** (fifth slip; the step was limited to
    the log, this file and the ideation deck, without installing packages). It goes to the final
    step with the full spec above.
12. **Dropped:** any change to `src/visualization`, the script, Q&A or the numbers; "Exact wind:
    95%" on slide 5; "Live, offline:"; the "twice" slide form; a clip without step A; "Wi-Fi is
    off" before step B; "printed from this build" before step D; ×1.82 on stage; presenting from
    `slidev dev`; participant rounds that only restate the frozen story.

**Round 8** (this version)

1. **Slide table confirmed** (A): `concept.md` slides 1–5 match A's table with J's two rulings.
   No new lines.
2. **B12 serves the deck with the installed Vite** (scout, as T asked): `vite preview
   src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort`, no `python3`.
   **B0 opens the PDF in Preview.** Both mentors accept these on paper; neither was run.
3. **No `vite.config.*` in the pitch deck** (T), so B12 cannot load Slidev plugins it lacks.
4. **3b fallback spoken line: "the broadcast's text, prepared earlier"** (T; J did not object).
   Closes the round-7 wording conflict.
5. **"Never reload a slide URL" and the `package.json` alignment wait for a built deck** (scout;
   both mentors agree).
6. **Code frozen, no change** (engineer): 91 pass, svelte-check 0 errors, 9 warnings; T re-ran
   `npm test` (91/0).
7. **B0 online must really produce the PDF** (T): `export` needs `playwright-chromium`, a
   download. Without it there is no fallback that runs without a server.
8. **No further participant rounds while the deck does not exist** (both mentors).
9. **Pitch deck: not built in this documentation step** (sixth slip; the step was limited to
   the log, this file and the ideation deck, without installing packages). Its full spec is
   above; it is the final step's one deliverable.
10. **Dropped:** any change to `src/visualization`, the script, Q&A, numbers or checklist (except
    aligning B0/B12 with a built deck and deleting "never reload" once hash routing is in); "Exact
    wind: 95%" on any slide; participant rounds that only report "no deck"; calling the deck
    "built", "exported" or "works offline" without running it.

## Open issues

**Human-only tasks:** the four at the top of this file (A, B with B0/B11/B12, D, C) and the three
stage-role names. **0 of 4 done; no name written** (round 8, 06:10). They are the first task
tomorrow, before any run-through, in the order A → B → D → C.

**Agent tasks (final step):**

| Issue | Owner |
| --- | --- |
| **Build `src/slides/pitch/`** from "Pitch deck" above: five slides, three backup slides, notes by the Screen column, `routerMode: hash`, `fonts.provider: none`, exact pins, `build`/`export`, no `vite.config.*`, no remote assets, placeholders labelled; try `npm install && npm run build` or say exactly why not, in one line | final step (documenter's role) |
| Once a deck exists: delete "never reload a slide URL" from B12 if it has `routerMode: hash`; align B0 with its `package.json`; flag any `vite.config.*` | data scout |
| Once a deck exists: slide text against A's table (A); every number on slides and notes against the ledger (B) | Ideators A and B, only if a pass runs |
| DCMR or GGD contact; phones and pager in an outage; NCV | team (open; not for tonight) |
| Should the m4a in `data/blackout/` stay in the repo if it goes public? | team |

**Stage risks named by the mentors (round 8):**

- **No deck** (sixth round), and **no review round after the final step** to catch its errors (J, T).
- **The PDF fallback does not exist** until B0 runs `export` online with `playwright-chromium` (T).
- **B12's Vite preview** serving a Slidev `dist/` is **[assumed, not run]** (scout, J, T).
- **The app has never run with Wi-Fi off**; nobody has timed the pitch: 4:20–4:30 at machine pace
  before two untimed switches, against 4:15; cut 2 is the stopwatch's call (T).
- The visible change at the radio is small text in a side panel; the map does not change. Answer:
  zoom, the two pointing cues, reading the lines aloud.
- The heard VOI line has not been seen rendered in a browser; beat 3b is not rehearsed.

## Mentors' steering for the next round

Confidence: **Mentor J 0.35, Mentor T 0.32** (from 0.36 / 0.33). Every rubric score flat for the
third round: J 7, 8, 7, 8, 6, 7, 6; T 7, 8, 7, 8, 6, 7, 5. Both lowered confidence by 0.01 for the
clock, not for the work. The next step is the final one; there is no further participant round.

- **Mentor J:**
  - "The story is ready but the stage is not." Everything depends on the final step building the
    deck and on people doing A → B → D → C.
  - Must fix: build `src/slides/pitch/` exactly from "Pitch deck" (slide 3 title "The AI refuses
    twice before it helps."; slide 5 without the 95%; three backup slides; notes by the Screen
    column; placeholders labelled; the 3b fallback; credits with the PDOK line;
    `fonts.provider: none`, no remote assets, `routerMode: hash`, pinned `@slidev/cli`, `build` →
    `dist/`, `export` → `slides-export.pdf`); say in one line whether it built. People write
    seven names, then A → B → D → C before any run-through. "Wi-Fi is off" only after B,
    "printed from this build" only after D, a time only after C; over 4:15 → cut 2; no clip if A
    is not done.
  - Ceilings: about 0.5–0.55 with the deck built and steps A–D done; not above about 0.6 without
    a real adopter voice.
- **Mentor T:**
  - Must fix: the deck with hash routing, `fonts.provider: none`, exact pins, `build`/`export`, no
    `vite.config.*`, no remote assets, placeholders labelled; if installing is not allowed, write
    the source files anyway and say plainly it was never built. B0 must actually produce the PDF.
    Seven names, then A → B → D → C; until B, "served from this laptop's own address"; until C,
    cut 2 is the stopwatch's call.
  - Drop: any change to the app, script, Q&A or numbers; rounds that only report "no deck";
    "never reload" once hash routing is in; "built", "exported" or "works offline" without a run.

Per role: `rounds/round-8/log.md`, "Steering for the next step".
