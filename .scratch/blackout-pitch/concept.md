# Concept · Group 5, AIR × AI, Rotterdam

This is the current version, after round 4. The documenter owns it.

**FOUR HUMAN TASKS, EACH WITH A NAMED OWNER, BEFORE 06:10. NO AGENT CAN DO THESE.**

| # | **Task** | **Owner** | **Done?** |
| --- | --- | --- | --- |
| 1 | **Record the 260° clip** (`atis-clip.sh record 40`, then `run`; the text says "time zero six five five"). A teammate reads it, consents, and clicks Allow on the microphone prompt. Keep the transcript, the clip length and the offline time. | **______** | **not done** |
| 2 | **One run with Wi-Fi physically off** on the stage laptop: `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, the `curl -sI` check that the worker `.mjs` is `text/javascript`, `/smog` at the story hour, held and heard, the ⌘V path from the transcript into the panel. | **______** | **not done** |
| 3 | **Print both sheets** (broadcast page, phone page) from that build. Check the print preview first: one sheet per page, stamp visible. | **______** | **not done** |
| 4 | **Read the final script aloud once with a stopwatch**, with the slides and the app. Limit **4:15**. | **______** | **not done** |

Details and the results table: `data/blackout/stage-checklist.md` (it still has three slots and a
5:00 limit; to be changed to four slots and 4:15).

Labels:

- **[model]**: output of our dispersion model. It covers industrial sources only, with assumed
  stack heights. It ranks places; it does not give levels.
- **[measured]**: station, register or reanalysis data.
- **[assumed]**: our own reasoning, not checked.
- **[pending]**: a script still has to produce or confirm this number.

Every number below has a script path in the ledger (Proof). A number goes on stage only if the
ledger says "yes". Dead numbers are in the "Retired" table, each with its reason.

**In 60 seconds.**

- In a blackout the DCMR smog control room is staffed but blind.
- Our page runs on one laptop. It knows which number it is missing, the wind direction: in all
  71 stagnant hours this is the input worth most (about 3×). The page says so on screen.
- It also knows how old its copy is. Without a direction, it refuses to rank the phone calls
  and prints only the broadcast page by neighbourhood.
- The airport radio gives the direction. Speech-to-text runs offline, refuses a misheard number,
  and a person confirms it. Then the page ranks the calls, stamped with the reading's age. The
  list stays wide; the order changes.
- Over the episode, without a wind reading about one call in six is right; with a radio reading
  an hour old, about two in five (18% → 42%). Our first radio step missed 13.4% of the places it
  should have warned; the fixed one misses 0.1%.

## One sentence

**Sentence (Mentor J, round 4, with "almost"):** "When the Internet goes down, our AI knows the
one number it is missing, the wind direction, and how old it is. One sentence from the airport
radio, confirmed by a person, more than doubles the calls that reach the right places, and
almost nobody drops off the warning."

Slide form (J): *"No Internet. One missing number. Heard on the radio. Twice the right calls; 6 in
5,700 missed."*

Conditions:

- "More than doubles" is against the **silent** baseline (18%, "without a wind reading"), never
  against held (23%). Point ratio 2.34 (B's Table 2 counts, my division). **[pending]** Mentor T's
  paired 6-h block bootstrap: if the ratio's lower bound is below 2, the verb becomes "about
  doubles". The rest of the sentence stays.
- "Almost nobody drops" stands on 6 of 5,703 (0.1%), two scripts. Never "nobody", never "never".

**Retired sentences:**

- Round 1, first pass: "…which day nurseries to call first … warns wider, never less."
- Round 1, second pass: "…shrinks that list … to the few hundred that matter". False at our hour.
- Round 2 (Mentor J): "…makes them the right thirty". False at our hour: chance level.
- Round 3 (Mentor J): "…and nobody drops off the warning". False next to 6 of 5,703; "almost"
  added in round 4.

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
Charlois is the background, and we do not model it.

## Insight

**Of everything a blackout takes away, one number is worth fetching first: the wind
direction.**

- It is the most valuable first input in **71 of 71 stagnant hours** of January 2017, **at all
  seven swept levels** (NOx 1/5/10/20 µg/m³, PM10 2/5/10).
- Knowing it cuts the expected warning list by **about 3×** at the stage level (episode median
  3.2×, range 2.91–3.29 in the round-4 app-path run; 1,357 → 424 expected sites).
- Its value **rises with the level** (round 3): NOx 3.2× → 6.2×, PM10 5.8× → 12.8×. So the 3× is
  the conservative end, not a threshold artefact.
- Knowing the speed, the class or the lid first cuts far less.
- **It is on screen:** "Most valuable missing input: wind direction (last measured 3 h ago) …
  about 426 of 1,357" (held), "(last heard 5 min ago) … about 562" (heard), from `voi.js` over
  the members' bitsets, cached at the story hour.

Source: **[model, `src/visualization/scripts/voi-sweep.mjs --classes=shipped` with
`src/lib/plume/voi.js`, Ideator B, rounds 3–4]**. Weights: KNMI 344 and ERA5, same month and UTC
hour ±1, 2015–2024 (the store's climatology matches in 288 of 288 cells). Class weights: uniform
over the classes possible at the hour **[assumed]**.

**The stage level, NOx ≥ 1 µg/m³, was chosen by a rule written before the sweep:** the highest
swept level whose episode-median true list fills a 30-call phone page (median true list 44 at
NOx 1, 10 at NOx 5). Say it as "the plume footprint of the port's stacks, however thin", never as
a health level.

**What the insight is not.** At NOx ≥ 1 the silent and held lists hold 1,357 of 1,369 sites. A
heard direction an hour old does not shorten the list (1,357 → 1,357 at the story hour; episode
median 1,326). Said first, this is the insight (Mentor T): "with no wind, the honest warning is
the whole city; that is why the direction is worth 3×". The radio's worth shows in **who gets
called first, on average over the episode**, and in **keeping the warning complete**.

## Solution

The `/smog` page (episode triage, source tracing, all client-side) is an **autonomous triage
that knows what it does not know, how old what it knows is, and when to refuse**:

1. **Every lost input is replaced by all its plausible values.** The page warns on the union of
   those weathers. A badge per input shows measured, held, heard or unknown. *Built.*
2. **It names the missing input worth most** (VOI line, with the reading's age). *Built.*
3. **Without a direction, it refuses to rank.** The broadcast page by wijk can always print; the
   phone-page button is disabled until a wind is heard or measured. *Built.* **Not yet true on
   screen:** the held state still draws a ranked top 8 (`BlackoutPanel.svelte` 227–234). *To fix:*
   no list unless `canPhone`, and in its place "No phone list: without a direction the order is
   no better than the list. Print the broadcast page."
4. **The airport radio supplies the direction.**
   - Speech-to-text runs offline on the laptop (Whisper, native).
   - The parser accepts only three digits ending in 0, and refuses "to niner 0" (gives no
     direction). *Built, tested.* *To build:* the message "Direction unclear (heard 'to 90'): not
     used. Type it or listen again."
   - `atis-clip.sh run` copies the transcript to the clipboard (`pbcopy`). *To build.* Then ⌘V,
     Read wind, a person confirms. *Built.*
   - The badge turns "heard" and shows the reading's age. *Built.*
5. **Widen the list, weight the order.** *Built (round 4).*
   - The **list** is the union over the heard reading's cone **aged to the end of the hour it
     triages**: `coneHalfWidth(ageMin + 60)`, ±91.7° at 5 min, ±95° at 15 min; 5° steps within
     ±45°, 10° beyond. It misses 6 of 5,703 stagnant site-hours (0.1%).
   - The **order** is votes weighted toward the heard value (tri30, **[assumed]** shape). Without
     the weighting, right calls fall from 42% to 35%.
   - The **held** cone still ages to the start of the hour (0.2–0.4% missed). *To fix* the same
     way.
   - On screen after the radio: "List unchanged (1,357) · call order now weighted toward 260°"
     replaces "Heard wind: 1,357 → 1,357". *To fix.*
6. **The phone page** shows the first N, N = 30 per caller **[assumed: 1 caller, 3 min per
   call]**, stamped with the wind's age and "a best guess of who is hit first, not a promise".
   *Built.* **The broadcast page** groups every listed site by CBS wijk. *Built.* Print CSS shows
   one sheet. *Built; never printed on paper.*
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
| **What runs locally** | The production build, served on the laptop with `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`. In the browser: plume model, ensemble (Web Worker), triage, tracing, VOI, the two sheets, and the tile-free map (our own CBS wijk outlines). Natively on the same laptop: `whisper-cli` with `ggml-large-v3-turbo`, ffmpeg and the parser (`atis-clip.sh run`). | Served page: 38 requests, all to 127.0.0.1 (engineer, round 4, his own static server). `npm run preview` serves `.mjs` as `text/javascript` and answers `/smog` with the app shell, **read from source only** (scout). Python's `http.server` returns 404 on `/smog`: fallback only. **Wi-Fi has never been physically off.** The ATIS chain ran network-denied on a synthetic voice at 0655 in 2.0 s; **no teammate clip exists.** |
| **What data is stored** | In the app: 94 industrial sources, 19,890 CBS squares, 1,369 sensitive sites, the 2017 episode, KNMI 344 2015–2024. `data/plume/blackout-store.json` (235 kB): lid percentiles, the 10-year wind-turn table, the 2023 series, the direction × speed climatology by month × UTC hour. `data/blackout/`: `cbs-wijken-2024.geojson` (211 wijken, CC BY 4.0 via PDOK), `site-wijk.json`, `knmi344-2017-01.csv`, `atis-whisper-cases.json`, `atis-pitch-260.txt` (0655), `stage-checklist.md`. `data/plume/story-hour.json` (511 kB): the cached demo hour with three envelopes (silent, held, heard). | **The cache is wired:** held and heard at the story hour in about 50 ms (were 9.0 s / 5.6 s). Any other hour computes live (6.7 s measured under load). A `planKey` test guards against a stale cache. To regenerate after the held-cone fix. |
| **When sensors or services go silent** | **Wind direction:** every direction in a cone around the last reading. Held: ±90/110/120/140/160/170° at 1/2/3/6/12/24 h (10-year light-wind p95, 94.6–98.1% out of sample on 2023). Heard: the cone aged to the end of the triaged hour (about ±92–95°), order weighted toward the heard value. No reading: all 36 directions. **Speed:** the ladder 0.5/1/2/u/u+2 m/s. **Class:** the classes allowed by the sun's elevation (C–F at the story hour). **Lid:** 100/150/200/300/400 m plus the class default, floored at 100 m, and we say so. **Silent direction:** no phone ranking, broadcast page only. **Airport radio down too:** the page stays silent; any wind a person reads from any source goes in the same box. | All in code and tested (85 tests). The held cone still ages to the start of the hour (to fix). **True weather hidden in blackout mode:** header "Weather: not known to the room", truth column titled and folded. **Still leaking:** the residents timeline and the green "Check against the replay's real inputs" line (to fold). Forecast mode (Open-Meteo) must fail quietly. |
| **What is client-side** | Everything at run time, with no server logic. Whisper runs natively, outside the browser, and we say so. | `/smog` uses the offline style. Still remote: OpenFreeMap on `/plume`, `/plume3d`, `/windsim`; `api.open-meteo.com` (forecast mode); loaders.gl/Draco and Cesium/3DBAG CDNs (`/plume3d`). All outside the demo. |
| **Who still gets helped** | Day nurseries, schools and care homes on the phone page, called by the DCMR control room. Every site in the footprint is on the broadcast page by wijk, for regional radio; this is where Prokino Charlois is (Charlois, 64 sites). | Phone and pager in an outage: **[assumed]**. DCMR in the NCV emergency network: **[unknown]**. Site phone numbers are not in our data; they come from the room's own list. Paper needs no assumption, but **nothing has been printed yet.** |

## Demo plan (five minutes, offline)

**Before going on stage** (after the four human tasks at the top):

1. `npm run build`; `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`; `curl -sI`
   on the worker `.mjs`.
2. Turn the Wi-Fi off, visibly. Open `/smog`, move the clock to 05:00, "Inputs go silent at this
   hour", then to the 08:00 hour (the cached hour, held 3 h).
3. Terminal open next to the browser, the clip ready; both sheets pre-printed from this build.

**Not rehearsed.** No clip, no Wi-Fi-off run, no paper, no human stopwatch. Timing is Ideator A's
machine read: **4:09** at about 103 wpm (3:34 at 130 wpm), 6 s under the 4:15 limit.

| # | What (one script, Ideator A, with the round-4 word fixes) | Runs from | Fallback |
| --- | --- | --- | --- |
| 1 | **Problem.** Five to eight, a Tuesday in January, no Internet. The DCMR room is staffed, responsible and blind. In Charlois a day nursery has just opened. | slide 1 | none needed |
| 2 | **Insight.** One missing number: the wind direction. The input worth most in all 71 stagnant hours; knowing it cuts the warning list about three times. | slide 2 | none needed |
| 3a | **Silent / held.** Wi-Fi off. Badges: wind "held 3 h", class and lid "unknown"; no true weather on screen. VOI line: "Most valuable missing input: wind direction". **No call order on screen** ("No phone list …", *to fix*). Prints the broadcast page by wijk (sheet 1 held up). | `/smog` + cache | screenshot of the held state; sheet 1 |
| 3b | **Refusal, then radio.** Paste "Wind to niner 0 degrees, 4 knots" into the panel: "Direction unclear … not used" (*message to build*; terminal line as fallback). Then the teammate's clip, labelled "read by a team member, not a real broadcast". | panel; audio file | read the line aloud; transcript slide |
| 3c | **Heard and ranked.** Transcript in about two seconds, ⌘V, a person confirms 260° / 4 kt. Badge "heard, 5 min". "List unchanged (1,357) · call order now weighted toward 260°"; the top 30 appears and the phone button turns on. "The list stays wide; only the order leans toward two sixty." Prokino "on the broadcast page for Charlois, in every state". Sheet 2 held up. | `/smog` + cache + print | sheet 2; screenshot of the heard state |
| 4 | **Proof: "we found our own bug".** "Over the episode, without a wind reading, about one call in six is right; with a radio reading an hour old, about two in five. Our first radio cone missed thirteen in a hundred of the site-hours the real weather reached. Aged to the end of the hour, it misses six in five thousand seven hundred." Sheet 2 goes to a juror. "It ranks places; it does not measure air." | slide 4 + paper | the sheet survives a projector failure |
| 5 | **Next step.** One laptop in the DCMR room, one stagnant-night drill this winter with these two sheets. Then a fresher source for the one number: with the exact wind, right calls reach 95%. The sentence, with "almost". | slide 5 | none needed |

**Why the heard step is not circular:** the radio gives 260°, the 06:50–07:00 UT mean. The page
triages 08:00–09:00 local, whose stored wind is 270°, and every score is against that hour.

**Q&A ready (not spoken unless asked):**

- "And at your own hour?" Five of the first thirty with the weighted order (none unweighted);
  chance is about 4.6 (30 × 208 / 1,357). A westerly that turned ten degrees, which is why the
  page stamps the age and asks again (`story-hour.json`).
- "Compared to the three-hour-old reading?" 23% → 42%, nearly double (Table 2; held figure
  **[pending]** the held-cone re-run).
- "Never misses?" 0.1% in this episode; at most about 5% by design (a p95 cone). The one miss is a
  120° turn in an hour, at 13:00 local on 24 Jan.
- "Isn't NOx ≥ 1 cherry-picked?" The level was fixed by a rule written before the sweep, and the
  direction is worth more at every higher level.
- "Does the weight shape matter?" Barely; weighting at all does (35% → 42%).
- "Where does 260° come from?" KNMI's 10-minute mean ending 07:00 UT; the broadcast at 0655 sits
  inside that window; a real ATIS uses its own averaging, which we did not check.
- Traffic NOx; Whisper is native, not in the browser; thirty calls are an assumption printed on
  the page; the hours are correlated (71 hours, about 4 days), so the intervals are block
  bootstraps.

### Pitch deck, slide text (to go into `src/slides/pitch/`)

Ledger-"yes" numbers only; the speaker notes are Ideator A's beats above.

1. **Problem.** "07:55 · Charlois · no Internet · DCMR: staffed, responsible, blind." Notes:
   beat 1. Sources: Draaiboek Smog 2024 §2.3; DCMR peer review 2024 (24/7).
2. **Insight.** "One missing number: the wind direction." "Worth most in **71 of 71** stagnant
   hours · about **3×**." Footer: "NOx ≥ 1 µg/m³ plume footprint, level fixed by a rule before the
   sweep; `voi-sweep.mjs`."
3. **Live demo.** Held (refuses; broadcast page) → refusal → radio → heard (confirmed, aged) →
   phone page. No number beyond the badges.
4. **Proof** (B's line, baseline named): "Missed: **13.4% → 0.1%** · Right calls: **18% without a
   wind reading → 42% with a radio reading an hour old**." Footer: "71 stagnant hours, Jan 2017,
   NOx ≥ 1 µg/m³; scored on each hour's own weather; `voi-sweep.mjs`, two runs; misses confirmed
   by `ensemble-check.js`." Built: 85 tests; served page all-localhost; the parser refuses "to
   niner 0". Limits: industrial sources only, lid floor 100 m, weighting and N assumed.
5. **Next step + sentence.** DCMR control room, one laptop, one drill this winter. "With the exact
   wind: 95%." The sentence, with "almost".
6. **Fallback: transcript.** "Airport radio, 07:55, read by a team member (not a real
   broadcast)" · "… Wind two six zero degrees, four knots …" · offline transcript → parser 260°,
   4 kt → operator confirms (text in `stage-checklist.md`).
7. **Backup: Table 2** (below, Proof), with "71 correlated hours, about 4 days".
8. **Credits.** "Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via
   PDOK, CC BY 4.0. Vereenvoudigd door Group 5." KNMI, ERA5, Luchtmeetnet, the register sites.

## Proof

What we can show today:

- **85 tests pass in 1.55–1.6 s** in `src/visualization` (engineer; both mentors re-ran `npm
  test`). svelte-check: 0 errors (engineer). `npm run test:slow`: 3 pass.
- **The cone fix, two scripts written apart:** the age-correct heard cone misses **6 of 5,703**
  stagnant site-hours; the round-3 cone missed **762**; at the 07:00-local hour **258 → 0**
  (`ensemble-check.js` + `ensemble-merge.js`, engineer; `voi-sweep.mjs`, B).
- **Right calls over the episode** (`voi-sweep.mjs`, app path, one definition: right calls ÷
  min(30, true list), pooled): silent 18% → heard 42%; oracle 95%.
- **The served `/smog` made 38 requests, all to 127.0.0.1**, with the tile-free map. Wi-Fi was
  not physically off.
- The parser refuses "to niner 0" (T re-ran `parseAtis`).
- The team found and retired its own numbers (self-scored claims in round 3, the 13.4% bug and
  the 16.9% sample in round 4) before the jury did.

**Table 2 (backup slide).** Right calls in the first 30, NOx ≥ 1, 71 stagnant hours, app path,
`voi-sweep.mjs --classes=shipped` (Ideator B). 90% intervals, 5,000 resamples.

| State | right / possible | pooled | 6-h block bootstrap | per hour, median (p10–p90) of 30 |
| --- | --- | --- | --- | --- |
| silent (uniform) | 349 / 1,926 | **18%** | 12–25% | 3 (0–14) |
| held 3 h | 434 / 1,926 | 23% **[pending the held-cone re-run, from hour 3]** | 15–30% | 5 (0–16) |
| **heard, 1 h old (tri30)** | 818 / 1,926 | **42%** | **33–52%** | 11 (0–29) |
| heard, no weights | 680 / 1,926 | 35% | 28–43% | 11 (0–20) |
| oracle (true direction and speed) | 1,828 / 1,926 | **95%** | 92–97% | 30 (11–30) |

**Numbers ledger.**

"Stage": **yes** = may go on a slide now; **backup** = backup slide or Q&A; **pending** = waiting
for a script; **no** = retired (see below). "Two scripts" = reproduced by a second script written
apart. "08:00" is the app's hour 08:00–09:00 local, Tue 24 Jan 2017. "Heard" in the episode = the
previous hour's wind, 15 min old, scored on the hour's own weather.

| Number | Meaning | Pollutant, hours | Script | Stage |
| --- | --- | --- | --- | --- |
| **71 of 71 hours, all 7 levels** | the direction is the most valuable first input | NOx 1/5/10/20, PM10 2/5/10; 71 h | `voi-sweep.mjs` | **yes** |
| **about 3×** (median 3.2×, 2.91–3.29) | expected list, silent ÷ direction known | NOx ≥ 1, 71 h | `voi-sweep.mjs --classes=shipped` (round 4) | **yes** |
| 1,357 → 424 | the 3× as expected list sizes | NOx ≥ 1, 71 h | same run | backup |
| 3.2× → 6.2× (NOx); 5.8× → 12.8× (PM10) | the value rises with the level | 71 h | `voi-sweep.mjs` (round 3) | backup |
| NOx ≥ 1 by rule; median true list 44 / 10 | the stage level, from a rule stated in advance | 71 h | `voi-sweep.mjs` | **yes** (as a rule line) |
| **18% → 42%** | right calls: silent ("without a wind reading") → heard tri30 ("a radio reading an hour old") | NOx ≥ 1, 71 h | `voi-sweep.mjs --classes=shipped`; 42% cross-checked as 43.4% by `ensemble-check.js` under another denominator; 18% single-source | **yes**, with the baseline named |
| "more than doubles" (point 2.34) | heard ÷ silent | NOx ≥ 1, 71 h | paired 6-h block bootstrap, to run (B) | **pending**: "more than" only if the lower bound ≥ 2, else "about doubles" |
| 23% → 42%, "nearly double" (point 1.88) | heard ÷ held 3 h | NOx ≥ 1, 71 h | same, after the held-cone fix | **pending**; Q&A only |
| **13.4% → 0.1%** (762 → 6 of 5,703) | true site-hours missed: round-3 cone → age-correct cone | NOx ≥ 1, 71 h | `voi-sweep.mjs` (`--heard-hour=0` and default) **and** `ensemble-check.js` | **yes**, two scripts |
| 258 → 0 | the 07:00-local hour, before → after | NOx ≥ 1, 07:00 local | slow test + `voi-sweep.mjs` | backup, two scripts |
| 6 of 10,751; 792 (7.4%) | the same on all 143 hours | NOx ≥ 1 | `ensemble-check.js` | backup |
| "at most about 5% by design" | the cone is a p95 | — | `cone-check.js` | **Q&A only** (J) |
| **95%** | right calls with the true direction and speed | NOx ≥ 1, 71 h | `voi-sweep.mjs` | **yes** (next-step slide, "exact wind known") |
| 35% | heard without weights (weighting keeps 42%) | NOx ≥ 1, 71 h | `voi-sweep.mjs` | backup |
| Table 2 intervals | block bootstrap, 6 h | 71 h | B's reader of the `voi-sweep` JSON | backup |
| 1,357 in every state; 0 of 208 missed | story hour list and misses | NOx ≥ 1, 08:00 | `story-hour.js` → `story-hour.json` (v2); B's `--no-write` run agrees | backup; "the list stays wide" may be said without the number |
| R1 5 of 30 (tri30), 0 (uniform); R0 0; chance ≈ 4.6 | right calls at the story hour | NOx ≥ 1, 08:00 | `story-hour.json` | **Q&A only** |
| 208 (88 / 106 / 12 / 2) | the 08:00 hour's true list by type | NOx ≥ 1, 08:00 | `story-hour.json` | backup |
| VOI 426 (held) / 562 (heard) of 1,357 | the VOI line on screen | NOx ≥ 1, 08:00 | `story-hour.json`, `voi.js` | on screen; not spoken |
| Prokino on the broadcast page, Charlois 64 sites, every state | where the persona is | NOx ≥ 1, 08:00 | `story-hour.json`; the broadcast sheet | **yes**, as "on the broadcast page for Charlois". No rank |
| ±90/110/120/140/160/170°; 94.6–98.1% on 2023 | the held cone, 10-year p95, out of sample | KNMI 344 2015–2024 | `blackout-store.js`, `cone-check.js` | **yes** (measured) |
| ±91.7° (5 min) / ±95° (15 min), 29 directions | the heard list cone | — | `ensemble.js`, tests | backup |
| 0 of 87,696 hours; C–F at the story hour | class bands never exclude our own class | KNMI 344 | `class-check.js` | backup |
| 38 requests, all localhost | served `/smog` | — | engineer's served run (round 4) | **yes**, said as "served, network-free"; not "Wi-Fi off" until a human does it |
| about 50 ms | held / heard step at the story hour | 08:00 | engineer, `performance.now()` | internal |
| 85 tests | engineering | — | `npm test` | **yes** |
| "to niner 0" → refused | a confident wrong wind, caught | — | `atis.test.js`; T's `parseAtis` run | **yes**, shown |
| about 2 s | clip to wind, network denied | synthetic voice, 0655 | `atis-clip.sh run` | pending the teammate's clip |
| N = 30 per caller | phone capacity | — | none | **yes**, labelled **[assumed: 3 min per call]** |
| 326 µg/m³ SO₂ | it happens here | SO₂, 21 Jan 2017 | Luchtmeetnet via the app README | yes, context only |
| p10 40 m, median 120 m, p90 372 m | ERA5 lid, low-wind winter nights | lid | `blackout-store.js` | backup, with the 100 m floor said |
| −1.4° sun; sunrise 08:34 local | the story hour is before sunrise | 08:00 | `sun-check.js` | backup |
| 288 of 288; 1,369 of 1,369 | climatology = VOI weights; every site has a wijk | — | `climatology-check.js`, `cbs-wijken.js` | backup |

**The only pending numbers:** the paired ratio (heard ÷ silent, heard ÷ held) and the held 23%,
both from one `voi-sweep.mjs` run after the held-cone fix.

**Retired numbers and claims (not to be used anywhere, with the reason):**

| Retired | Reason |
| --- | --- |
| "The right thirty"; 26 of 30; 80%; 69% | Self-scored (heard = true wind). Round 3. |
| R1 ≥ 27 and R1 − R0 ≥ 10 bars | Moot: right calls at 08:00 are not the climax. |
| "Nobody drops off the warning"; "a heard wind never dropped a site"; 0 of 10,778; "warns wider, never less" as a general rule | 6 of 5,703 were missed. Say "six in five thousand seven hundred" or "almost nobody". |
| **1,357 → 1,298**, and any line, visual or panel text where the list or map shrinks after the radio ("Heard wind: 1,357 → 1,357" included) | 1,298 came from the round-3 cone. The honest heard list is 1,357. |
| "The cone closes to forty degrees" | ±20° is where the weights peak; the list cone is about ±92–95°. |
| **31%** (heard uniform) | The app's 10° outer grid gives 35%. |
| **16.9%** (282 of 1,670) | A stride-6 sample of the round-3 cone; the full run gives 13.4%. |
| Every Prokino rank: #11, #37, #63, #476, #487, #506, #538, #552, #554, #691; "her nursery is on the sheet" | Ranks depend on small input changes in a flat part of the order; she is on the broadcast page, not the phone page. |
| "More than double" with no named baseline; "one in six" said as if it were the held state; any held → heard "more than double" | The stage shows held (23%); 42 / 23 = 1.8. |
| R1 = 5 of 30 as a stage number | Chance level (≈ 4.6). Q&A only. |
| "At most about 5% by design" as a spoken line | Invites a statistics debate. Q&A only. |
| Screenshot 5 (broadcast page) as app output | The Charlois highlight and the Prokino mark were drawn by hand. |
| 9.0 s / 5.6 s waits | Removed by the cache. |
| "Serve `build/`" with any static server; the checklist's 5:00 / 4:45 limit | Use `npm run preview` (Python 404s on `/smog`); the limit is 4:15. |
| 1,239, 1,279, 1,300, 1,301; the heard270 rows | Heard = truth, other grids. |
| PM10 stage rows (0 of 3,250, 39.6%, 422 / 227) | PM10 is not a stage pollutant. |
| 188 → 55 | Lid-floor artefact. |
| 14% / 32% (round-2 `voi.mjs`) | Replaced by `voi-sweep.mjs`. |
| Round-1 numbers (386 / 203; 1,340 → 97; 20 / 66 / 411; 87% / 97%; …) | Class C, uniform weights, old cones, scratch scripts. |
| The mean-concentration order; B's in-hour re-listen twist; the sub-hour truth sensitivity | Exploratory; not needed; story frozen. |

**Limits said out loud:**

- The model is industrial-only, and 6 to 400 times below the stations.
- Hourly timing correlation is r ≈ 0.
- Stack heights are assumed per sector.
- It is a steady-plume screening model with Pasquill–Gifford σy; a light-wind plume meanders
  wider, so our right-calls scoring is harsh on a 10° error (Q&A defence, not a rescue).
- Every lid is floored at 100 m, while ERA5 gives 40 m at the story hour.
- The heard reading is a KNMI 10-minute mean, not an ATIS 2-minute mean. We hold no ATIS
  recordings and no sub-hour wind.
- The weighting shape and N = 30 are assumed.
- Airport wind is not port wind.
- NOx ≥ 1 µg/m³ is a near-zero increment, chosen by a rule. It is the footprint, not a health
  level.
- The 71 hours are correlated (about 4 days), so intervals are block bootstraps.

## Next step

**Adopter: the DCMR control room**, which runs the province's smog protocol around the clock and
is reachable 24/7 **[sourced]**. With our page its work does not change; only its input does.
Pager and phone stay its outputs.

First action: keep the page and its stored data on one control-room laptop, and run one
stagnant-night drill this winter with the two sheets.

**The next source is a fresher direction.** The page already knows the one number it needs. With
the exact direction (class and lid still unknown) right calls reach 95%, against 42% for an
hour-old heard wind (`voi-sweep.mjs`). A port mast, or a person reading a wind sock on site, goes
in the same box as the radio. This also closes the airport-to-port gap.

Still missing:

- A contact at DCMR, or a sentence from DCMR itself.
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

**Round 4** (this version)

1. **The cone fix is done in the app and confirmed by two scripts:** 762 → 6 of 5,703 missed,
   258 → 0 at 07:00 local. The four pending ledger rows are resolved.
2. **The radio changes the order, not the list** (1,357 in every state). The visible change must
   be: no call order before a direction, the top 30 and the phone button after it, and "List
   unchanged (1,357) · call order now weighted toward 260°".
3. **The doubling's baseline is named:** 18% "without a wind reading" → 42% "with a radio reading
   an hour old" (J's option). The verb waits for T's paired ratio test. Held → heard is "nearly
   double", Q&A only.
4. **Sentence: "almost nobody drops off the warning"** (J rules; T's physics vetoes "nobody").
5. **Held cone gets the end-of-hour fix** (T must; J optional): working line, do it, re-run once.
6. **Silent `ensemble-check` run** (J: finish; T: not for the stage): stage numbers from
   `voi-sweep.mjs` only; the other run is a cross-check if time allows.
7. **Fold the residents timeline and the green truth-check line** in blackout mode.
8. **Refusal shown from a stored case before the clip:** panel paste with a clear message
   (T; working line), terminal line as fallback (J).
9. **`pbcopy` + ⌘V path; `npm run preview` + curl; limit 4:15; PDOK credit on the map and slide.**
10. **Retired:** 1,357 → 1,298, 31%, 16.9%, "nobody", "the cone closes", every Prokino rank, R1
    on stage, "5% by design" spoken, screenshot 5 as app output.
11. **Four human tasks with owner slots** at the top of this file.

## Open issues

**Human-only tasks:** the four at the top of this file. None is done; no owner is named.

**Agent tasks:**

| Issue | Owner |
| --- | --- |
| Held and silent states: no ranked list unless `canPhone`, J's line in its place | wind engineer (B pairs) |
| Replace "Heard wind: 1,357 → 1,357" with "List unchanged (1,357) · call order now weighted toward 260°" | wind engineer |
| Fold the residents timeline and the green truth-check line in blackout mode | wind engineer |
| Held cone `ageMin + 60`, with a test; regenerate `story-hour.json` | wind engineer |
| Refusal message for a parsed "to 90" with no direction | wind engineer |
| PDOK attribution on the `wijken` source (`offline-style.js`; none there today) | wind engineer |
| `story-hour.js` calls `callOrder` | wind engineer |
| New held and heard screenshots that show the change | wind engineer |
| One `voi-sweep.mjs` run after the held-cone fix, held from hour 3; paired block bootstrap of heard ÷ silent and heard ÷ held; one verdict on the verb; one line defining right calls | Ideator B |
| Silent baseline in `ensemble-check.js` (own denominator), if time allows | wind engineer |
| `pbcopy` in `atis-clip.sh run`; checklist limit 4:15; fourth owner slot (print) and a print-preview check | data scout |
| Three word edits in the script; Q&A 9 chance 4.6 | Ideator A |
| Pitch deck in `src/slides/pitch/` from the slide text above | documenter |
| DCMR contact; phones and pager in an outage; NCV | team (open; not for tonight) |
| Should the m4a in `data/blackout/` stay in the repo if it goes public? | team |

## Mentors' steering for the next round

Confidence: **Mentor J 0.33, Mentor T 0.30** (both up, from 0.27). Demo readiness: J 6 (his
ceiling without the human steps), T 5.

- **Mentor J:**
  - Strong engineering round; "we found our own bug" can go on stage with confidence.
  - Two jury problems: the wow moment has lost its picture (the screen shows no change at the
    radio and a ranking before it), and the doubling is measured from the wrong start.
  - Must fix: code matches the script in the held state; name the baseline; finish the silent
    baseline; the four human steps with names before 06:10 ("the fourth round I have asked";
    without them his confidence cannot pass about 0.4); the pitch deck; the PDOK credit;
    "almost nobody".
  - Expects a deck he can click through in round 5.
- **Mentor T:**
  - The physics is sound now; what remains is the spoken claims and the room.
  - Must fix: the baseline matches the stage and the ratio is tested (paired); "nobody" goes;
    the held-cone fix and one re-run; the panel stops printing 1,357 → 1,357; the four human
    steps; one paste from transcript to panel and a clear refusal message; the PDOK credit; one
    definition of right calls, stage numbers from `voi-sweep.mjs` only.
  - Above 0.5 needs a printed sheet in a juror's hand, a teammate's clip run with Wi-Fi off, and
    a stopwatch under 4:15.
  - Expects one script, one ledger, and one list of who does what by 06:10.

Per role: `rounds/round-4/log.md`, "Steering for round 5".
