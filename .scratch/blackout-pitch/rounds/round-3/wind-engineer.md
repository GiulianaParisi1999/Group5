# Round 3 · Wind engineer

**This round's one improvement: the demo hour is now real and honest end to end.** The map
needs no network. The parser no longer mishears 290° as 90°. The classes follow the sun's
elevation. The story is scored with the heard 260° against the true 270°, and the cached hour,
the app and a test all give the same numbers. I followed Mentor T's order (1 to 6) and Mentor J's
items 1 to 4. I did not do item 5 ("most valuable missing input") or item 6 (print CSS and the
button). Both are listed under "Next".

**Two bad results, and I report them as they are.** (a) Over the episode, a wind heard in the
previous hour **misses 16.9% of the true NOx site-hours** (section 5). The ±20° heard cone is too
narrow for a reading that is 15–75 min old by the end of the hour. "Never drops" holds at the story
hour, not as a rule. (b) The climax: Silent at 08:00:
0 of 30 calls are right. Heard 260° (15 min old) against the true 270°: **3 of 30 (uniform),
5 of 30 (weighted)**. Prokino Charlois KDV ranks **#552–#554**. The "26 of 30" from round 2 was
self-scored: the heard wind was the true wind, with climate class and lid weights. With a
10° error in the heard wind it does not survive. Details in section 4.

All numbers come from repo scripts and tests. Every case below states its scripts.

## What I changed (files, all in `src/visualization` unless marked)

| File | What |
| --- | --- |
| `src/lib/plume/offline-style.js` (new) | A MapLibre style with **no tiles, glyphs or sprite**. It draws a background plus the CBS wijk outlines (data scout's `data/blackout/cbs-wijken-2024.geojson`, 211 wijken, 220 kB) as inline GeoJSON, with land and water filled apart. There are no labels, because labels need glyphs. `networkUrls(style)` lists every URL a style would fetch. |
| `src/lib/plume/offline-style.test.js` (new, 2 tests) | The style fetches nothing and has no symbol layer. The wijken are polygons, and Charlois is on the map. |
| `src/lib/plume/PlumeMap.svelte` | New `style` prop. The default is OpenFreeMap, still used on `/plume` and `/plume3d`. |
| `src/routes/smog/+page.svelte`, `SmogView.svelte` | `/smog` loads `plume/wijken.geojson` with the dataset and passes the offline style. If the file is missing, it falls back to a plain background. `ps.heard.at` records when the wind was heard. |
| `scripts/plume-data.js` | The no-network copy step also copies the wijken and `story-hour.json` into `static/plume/`. (`static/plume/` is git-ignored, so the tracked copies live in `data/`.) |
| `src/lib/plume/atis.js` | A direction is accepted only as **exactly three digits ending in 0, 010–360**. A range ("between … and …") follows the same rule. A gust is accepted only if it is **above the mean speed**. New `validDirection`. |
| `src/lib/plume/atis.test.js` | **The scout's six whisper cases are now tests, read from `data/blackout/atis-whisper-cases.json`.** I added a test that "to niner 0" is never read as 90°, plus edge cases (90, 275, 370, 000, 1600; gust 22 vs 12 vs 2). The magnetic-variation test now uses 360 and 350, because 358 is no longer a valid ATIS direction. |
| `src/lib/plume/ensemble.js` | **`classesForElevation`**: night D–F; **0–15° C–F**; 15–35° B–D; 35° and up A–D. `possibleClasses` is now the union of these over the hour, sampled every 10 min. **Weighted votes**: `WEIGHT_SHAPES` (uniform, tri30, tri45, all **assumed**), `memberWeights`, `angleBetween`, `callOrder`. `envelope` takes `weights` and also returns `score`. `envelopeInWorker` splits the weights across workers and merges the scores. |
| `src/lib/plume/ensemble-worker.js` | Passes the weights and transfers the scores. |
| `src/lib/plume/BlackoutPanel.svelte` | Under a heard wind, the call order uses the weighted share (tri30) and says on screen "a triangle falling to 0 at 30°: **assumed**, not measured". The heard time comes from the transcript ("time 0645" is UTC), so at the 08:00 hour the heard wind is **15 min old**. Before, it was always 0 or a whole number of hours. |
| `scripts/class-check.js` (new) | Checks the class bands against `pasquill` over the 10 years of KNMI 344. |
| `scripts/story-hour.js` (new) | The cached demo hour. It writes **`data/plume/story-hour.json`** (tracked, 35 kB) and `static/plume/story-hour.json`. |
| `scripts/ensemble-check.js` | New case **"heard prev: the previous hour heard 15 min ago"**. New columns: Top-30 right, uniform and weighted. One pass now gives both orders. `STRIDE=n` checks every n-th hour. |
| `src/lib/plume/ensemble.slow-test.js` (new), `package.json` | The two real-data tests (19 s and 53 s) moved to **`npm run test:slow`**. **`npm test` now takes 1.9 s instead of 77 s.** The 58 s self-scoring test (heard 270° = truth) is gone. The slow file now has the honest one: heard 260° at 07:45, scored on the 270° hour. |
| `src/lib/plume/ensemble.test.js` | New class-band tests, the story-hour class test, the weighted-votes test, and a fast check of the cached hour. |

I did not touch the solver (`lbm.js`, `gaussian.js`) and added no new inputs. ATIS cloud is not
parsed, because both mentors said stop.

## 1. Tile-free map and the served offline dry run (must fix 1, asked for the fourth time)

**How I ran it.** `npm run build` ran with `fetch` replaced by a function that throws
(`node --import nofetch.mjs`). It took 23 s and exited 0, and prebuild used no network. I then
served `build/` from a 30-line static Node server on **127.0.0.1:4173**. The server was in my
scratchpad, ran only for the dry run, and is stopped now. I opened `/smog` in the Claude browser
pane and ran the demo steps by script, with timings from `performance.now()` in the page.

**What I could not do: I did not switch Wi-Fi off.** That is a system setting on the user's
laptop, and turning it off would also cut this session. Instead I checked the page's resource
log: **51 requests, every one to `127.0.0.1:4173`**, no other host (`performance.getEntriesByType('resource')`
and the browser's network log). A run with Wi-Fi physically off is still owed, and it needs a
person at the laptop. Before the change, the page fetched `tiles.openfreemap.org` for tiles,
glyphs and sprite.

**Dry-run table** (NOx ≥ 1 µg/m³, laptop otherwise idle, 1440 × 900):

| Step | Seconds | What failed / note |
| --- | --- | --- |
| Page load (`/smog`, HTML to load event) | 0.03 | — |
| Map canvas ready (offline style, wijken drawn) | 0.10 | **First attempt failed:** my server sent MapLibre's worker (`maplibre-gl-worker…mjs`) as `application/octet-stream`. The browser refused it and the map stayed blank. Fixed by serving `.mjs` as `text/javascript`. **Stage lesson: serve with a server that knows `.mjs`.** I have not checked `npx vite preview` or `python3 -m http.server` for this (Python 3 recent versions map `.mjs`, from memory, not checked). |
| Pollutant NOx, level 1: episode fields (worker) | 2.4 | — |
| Clock 05:00 → "Inputs go silent" | 0.10 | 6 weathers (wind and class still measured) |
| Clock to 08:00 (held 3 h, ±120°, classes C–F, 3,000 weathers) | **9.0** | Long for a stage, but `story-hour.json` has the result cached (not yet wired into the page, see Next) |
| Paste the 260° clip, "Read wind" | < 0.2 | Reads "wind 260 degrees 4 knots", fills 260 / 4 |
| "I heard this: use it" → heard list | **5.6** | 1,512 weathers. Badge "◉ heard … 15 min old → ±23° (9 directions)" |

The page showed, held 3 h: **1,357 of 1,369 sites**, the check line "they warn 208 sites; all are
in the blackout list". After hearing: **"Heard wind: 1,357 → 1,298 sites"**, still all 208 in.
The first 8 of the weighted call order are exactly the first 8 in `story-hour.json` (tri30).
**This is the same number from three places: page, cache, slow test.**

Screenshots (offline style, wijk outlines, the envelope over the city):
- `wind-engineer-offline-1-held.jpg`: 08:00, held 3 h, 3,000 weathers, the whole domain purple.
- `wind-engineer-offline-2-heard.jpg`: after the heard 260°. The envelope narrows to an
  eastward fan from the port, and the badge is blue.

**Not done:** the phone page with its right-call count (Mentor J's screenshot item 3), print CSS,
and the button. The page does not yet show "right calls"; only the cache has them.

## 2. Parser (must fix 2)

Before: the shipped parser failed 1 of the scout's 6 cases (Aman, en_IN). It read **90°** and a
**2 kt gust** from "wind to niner 0 degrees 12 knots, gusting to 2 knots". I checked this by
running the HEAD version on the six cases. After the fix: **6 of 6** return the `safe` answer,
including `dirDeg: null` and `gustKt: null` for that case, and `null` for "three on zero"
(Flemish voice). The pitch clip `data/blackout/atis-pitch-260.txt` parses to **260°, 4 kt,
time 0645**. `node scripts/atis-parse.js --test` still passes its 7 examples.

## 3. Classes by sun band (must fix 3)

`node scripts/class-check.js`, 87,696 hours of KNMI 344 (2015–2024, the download cache):

| Rule | Hours whose `pasquill` class is not allowed | Classes per hour (mean) |
| --- | --- | --- |
| Round 2 ("sun up and below 15°" → A–F) | 0 | 4.05 |
| **Round 3, bands** | **0** | **3.50** |

- **January allows class A in 0 hours.** It allows B in 1,143 January hours, the ones around noon
  when the sun gets above 15°.
- **The story hour (07–08 UTC, 24 Jan): A–F before, C–F now.** The test asserts no A or B.
- The bands are narrower and still never exclude the class our own `pasquill` gives on ten
  years of data. **[assumed]** The 15–35° band allows no A because a clear sky gives about
  1000·sin(e) W/m², under the 600 W/m² "strong" column below about 37°. That is a textbook rule
  of thumb, not fitted, but the 0-miss result holds whatever the reason.
- Mentor T asked me to re-run `ensemble-check.js` (miss rate) and the story hour in `voi.mjs`.
  The story hour is in `story-hour.js` (below). `voi.mjs` is Ideator B's script and imports
  `possibleClasses`, so it picks up the bands on its next run. I did not run it. The whole-episode
  miss rate is in section 5.

## 4. The cached demo hour (must fixes "story clock", "story-hour.js", "honest heard step")

`node scripts/story-hour.js` (NOx ≥ 1, the 08:00–09:00 local hour = 07:00 UTC, stored 270°,
2 m/s, class E, lid 40 m; class and lid unknown in every case; 185 s):

| Case | Weathers | List (S) | True sites missed | Right of first 30: uniform / tri30 / tri45 | Prokino Charlois KDV rank: uniform / tri30 / tri45 |
| --- | --- | --- | --- | --- | --- |
| silent (no wind at all) | 4,320 | **1,357** | 0 of 208 | **0 / 0 / 0** | #724 (all) |
| held (310°, 3 m/s, 3 h old, ±120°) | 3,000 | **1,357** | 0 of 208 | 1 / 0 / 0 | #713 / #336 / #262 |
| **heard 260°, 4 kt at 06:45 UTC (15 min old, ±22.5°)** | 1,512 | **1,298** | **0 of 208** | **3 / 5 / 5** | **#552 / #554 / #554** |
| *heard270, circular, reconciliation only* | 648 | 1,300 | 0 of 208 | 5 / 12 / 9 | #68 / #52 / #50 |

True list: **208** (88 schools, 106 day nurseries, 12 care homes, 2 hospitals). **Prokino Charlois
KDV is in the true list.** By chance, about 30 × 208 / 1,298 ≈ 4.8 of a random 30 would be right.

**What it means, honestly:**
- **S0 → S1 = 1,357 → 1,298.** The list barely moves (−4%). All 208 true sites stay on it in every
  case, now **with the heard wind not equal to the true wind**. That is the non-circular version of
  the "nothing dropped" claim.
- **Right calls: 0 → 3 (uniform) or 5 (weighted) of 30, about the rate of a random pick.** The
  weighted order gets the **first 5 calls right** (Bij de Hand, Het Waterschip, De Plataan, two
  De Klaver sites, all on Heijplaat), then none of the next 25. **"26 of 30" is retired.** It
  came from heard = truth plus climate class and lid weights. Even my own circular row gives only
  5–12 of 30 with uniform class and lid.
- **Prokino is not on the phone page** (#552). Do not say "her nursery is on the sheet" for the
  phone page. She is on the **list** (all 1,298), which is the broadcast footprint.
- **Why:** a 10° error at 2 m/s moves the NOx plume off Charlois. Round 2's scratch check found
  that 10° alone moves the PM10 list from 413 to 978 sites. The weights then concentrate on 260°,
  the wrong 10°.
- **Reconciliation of the old numbers.** **1,301** (round-2 test: heard 270°, ±1 m/s, 5° grid,
  classes A–F) is now **1,300** with classes C–F. **1,279** is `voi.mjs` (10° grid, heard 270°).
  **1,239** was PM10 in the browser. All three are heard = truth and should be **retired**. The
  stage numbers are **1,357 → 1,298 (NOx)** from `data/plume/story-hour.json`.

## 5. Whole episode, previous hour heard 15 min ago (must fix "honest heard step")

`STRIDE=6 ONLY='heard' node scripts/ensemble-check.js NOx 1` (every 6th hour, 24 hours, to fit
the round; heard = the hour's own wind vs heard = the previous hour's wind, 15 min old):

| Case (NOx ≥ 1, class and lid lost) | Hours | Weathers per hour | True site-hours | Union | Missed | Top-K holds | Top-30 right, uniform | Top-30 right, weighted (tri30) | Time |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| heard = the hour's own wind, fresh (*circular*) | 24 | 500 | 1,697 | 14,070 (8.3×) | 0 | 67.4% | 517 of 720 (72%) | 540 of 660 (82%) | 270 s |
| **heard = the previous hour's wind, 15 min old (honest)** | 23 | 1,381 | 1,670 | 16,052 (9.6×) | **282 (16.9%), all in stagnant hours** | 48.6% | **382 of 690 (55%)** | **344 of 600 (57%)** | 590 s |

(The weighted column counts only hours with a direction, so calm hours are left out; that is
why its denominator is smaller.)

**This is the most important result of the round: the heard wind breaks "never drops" over the
episode.** A wind heard 15 min before the hour, from the previous hour, misses **282 of 1,670 true
site-hours (16.9%)**, every one of them in a stagnant hour. The story hour happens to be safe
(0 of 208), but the rule is not. The reason: `heardHalfWidth(15 min)` = max(±20°, the 15-min
cone ±22.5°) treats the broadcast as a reading of the hour itself. The hour's mean runs from 15
to 75 min after the broadcast, and a light wind can turn up to 90° in an hour (p95, the 10-year
table). The fix is to age the heard wind **to the end of the hour it is used for** (75 min →
about ±95°). That restores the guarantee, and it costs list length and speed. I did not make that
change this round, because it changes every story number above. It is my first next step.

On the weighted call order across the episode: with an honest heard wind the first 30 are about
55–57% right, against 72–82% when the heard wind is the truth. **Weighting adds little (+2
points) once the heard wind is not the truth,** and at the story hour it is close to random. The
weight shape (tri30 vs tri45) moved the story hour by 0 of 30.

## How I checked it

- **`npm test`: 81 pass, 0 fail, 1.9 s** (round 2: 64 pass, 77 s). New tests: 8 in `atis.test.js`
  (6 whisper cases, the "niner 0" test, the validDirection/gust test), 2 in
  `offline-style.test.js`, and 4 in `ensemble.test.js` (`classes possible by sun band…`,
  `the story hour … allows no A or B`, `weighted heard votes…`, `the cached demo hour…`).
- **`npm run test:slow`: 2 pass** (72 s). Output: "warned sites as inputs are lost …: 422 → 422 →
  458 → 1347" (PM10) and "NOx ≥ 1, 08:00: true 208, heard 260° (15 min) 1298, 1512 weathers".
- **`npx svelte-check --threshold error`: 0 errors** (9 warnings, the same as before), final run.
  A middle run had 7 errors, all in another role's new `src/lib/plume/voi.test.js`. Its owner
  fixed them during the round, and I did not touch that file.
- `node scripts/class-check.js`, `node scripts/atis-parse.js --test`, `node scripts/story-hour.js`
  as above; build with `fetch` blocked, exit 0.

## What it means for the demo

1. **Offline is now shown, not told:** the map draws from our own wijk outlines, with no tile
   server. A person still has to do one Wi-Fi-off run on the stage laptop with the server we will
   use, and check that it serves `.mjs` correctly.
2. **Do not claim the heard wind never drops a site in general.** It dropped 16.9% of the
   site-hours over the episode (section 5) until the cone fix lands.
3. **The climax cannot be "right calls" at 08:00 with the 260° clip.** At 3–5 of 30 the radio does
   not make the phone page good at this hour. What survives honestly: **nothing true is dropped
   (208 of 208, heard ≠ truth), the cone goes from ±120° to ±23°, the list stops growing, and the
   first 5 weighted calls are right.** I would pitch the radio as "keeps the warning complete and
   tells you which way the plume goes", not "fixes the phone page".
4. **Wait time on stage:** 9 s for the held step, 5.6 s for the heard step on this laptop. Wire in
   the cache or narrate over the bar.

## What I would do next

0. **Fix the heard cone first (must, it breaks the core rule):** age the heard wind to the end of
   the hour it is used for. Use a 10° grid when the cone is wider than ±45°, to keep the weathers
   down. Re-run `ensemble-check.js` 'heard prev' (target 0 missed) and `story-hour.js`. The S1,
   right-call and rank numbers will change. Until then, **"nothing dropped with a heard wind"
   may be said only for the story hour.**
1. **Wire `story-hour.json` into `/smog`** so the held and heard steps appear at once when the clock
   is on the story hour. Show the right-call count and Prokino's line from the cache, and make the
   phone-page screenshot.
2. **"Most valuable missing input: wind direction"** in the panel (Mentor J 5), computed from
   per-member hits in the worker. I did not start it.
3. **Print CSS and the button** that is enabled only after a heard or measured wind (Mentor J 6).
4. A decision for the team, not physics: with heard 260° scored on the 270° hour, the right-call
   story fails. Either the threshold sweep (Ideator B) finds a level where it holds, chosen by a
   stated rule, or the climax moves to "complete warning, direction known".
