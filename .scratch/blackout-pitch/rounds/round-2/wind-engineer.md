# Round 2 · Wind engineer

**One improvement this round:** the blackout ensemble on `/smog` now runs on corrected physics
and takes the radio. Three pieces, each finished and tested:

1. **Stability at low sun fixed** (Mentor T 1, must-fix "Fix pasquill()"). The episode classes
   and the typical-year climate were regenerated offline from the download cache.
2. **One cone, out of sample** (Mentor T 2, must-fix "Use one cone"). The cone is now the
   10-year light-wind p95 from `blackout-store.json`, a test recomputes it from that file, and it
   is checked on 2023 with 2023 left out of the table.
3. **A heard wind on the blackout panel** (Mentor T 3, Mentor J 2, must-fix "wind entry
   field"). You paste the ATIS transcript and the browser parses it. A person checks the numbers
   and presses "I heard this: use it". The cone then collapses to the reading's own uncertainty
   and the list re-runs. I checked it in the browser: after 3 h of silence the list goes from
   1,350 to 1,239 sites in 1.6 s, and all 422 sites the true hour warns stay on it.

All numbers below come from scripts and tests in the repo (`scripts/ensemble-check.js`,
`scripts/cone-check.js`, `npm test`). I did not use any scratch script for a number in this file,
except the per-type story-hour counts, which I mark.

## What I changed (files)

| File | What |
| --- | --- |
| `src/lib/plume/sun.js` (new) | `solarElevation` moved here from `ensemble.js` (which still re-exports it); `hourElevation(t)`, the sun at the middle of an hour at KNMI 344. |
| `src/lib/plume/climate.js` | `LOW_SUN = 15`. `pasquill(u10, radiation, cloud, elevation)` gives the night classes when the sun is below 15°, whatever the radiation. Without `elevation`, the old rule still applies (radiation > 0 is day). `buildClimate` passes the hour's sun when the rows carry a time. |
| `src/lib/plume/forecast.js` | The forecast path passes the sun too (in the middle of the hour before Open-Meteo's time stamp). |
| `scripts/plume-episode.js` | Passes the sun. New `--reclass`: offline, recomputes only the class column of the saved episode from `.cache/plume/knmi-344-2017-01.json`. |
| `scripts/plume-data.js` | The climate rows carry their time. New `--reclimate`: offline, recomputes only `climate` in `rotterdam.json` from the 10-year KNMI cache. |
| `data/plume/episode-2017-01.json`, `data/plume/rotterdam.json` | Regenerated with the two commands above; `fetch` was blocked during both runs (below). In `rotterdam.json` only `climate` changed (checked key by key). |
| `src/lib/plume/ensemble.js` | `PERSISTENCE` = 10-year light-wind p95 (90/110/120/140/160/170° at 1/2/3/6/12/24 h). `persistenceFromStore(store, q)`. `possibleClasses` allows the night classes while the sun is below 15° (so in midwinter all six classes all day). The heard wind: `HEARD_HALF = 20°`, `HEARD_SPEED = 1 m/s`, `HEARD_STEP = 5°`, `heardHalfWidth`, `heardSpeeds`, and `wind.heard` in the knowledge. |
| `src/lib/plume/atis.js` (new) | The ATIS parser, moved out of `scripts/atis-parse.js` so that the browser can import it (the script referred to `process` at load time). The logic is unchanged. **`scripts/atis-parse.js` is the data scout's file:** I changed only its imports, so it now imports from `atis.js`. Its 7 examples still pass (`node scripts/atis-parse.js --test`). |
| `src/lib/plume/BlackoutPanel.svelte` | "Heard a wind on the radio? (ATIS)": a transcript box, "Read wind", direction and knots fields (pre-filled and editable), and "I heard this: use it". There is also a "◉ heard" badge, the line "Heard wind: 1,350 → 1,239 sites", and messages for calm, variable or no wind heard. |
| `src/lib/plume/SmogView.svelte`, `src/routes/smog/+page.svelte` | `ps.heard` = `{ hour, direction, kt, text }`. From that hour on, it replaces the station's last reading. The class and lid stay unknown. |
| `scripts/ensemble-check.js` | Uses the shipped cone (`OLD=1` adds the round-1 in-sample cone). New case: "heard on the ATIS, lid + class lost", where the hour's own wind is rounded as the ATIS would say it (`HEARD_OLD=1` adds the wind heard 1 h ago, which is slow). |
| `scripts/cone-check.js` (new) | Leaves 2023 out of the table, recomputes the p95 from the other nine years and scores both cones on 2023. |
| Tests | `climate.test.js` +2, `ensemble.test.js` rewritten for the cone and classes, +3 heard tests, `atis.test.js` (new, 3), `forecast.test.js` +1. |

I changed nothing in `lib/windsim`, nothing in `gaussian.js`, `episode.js` or `trace.js`, and no
map component.

## 1. Stability at low sun

**Rule.** The night classes (E/F by cloud and wind, D if overcast) apply until the sun at mid-hour
is 15° up. Above that, the old radiation columns apply. I took 15° because Turner's "slight
insolation" starts there, and Mentor T asked for it. **[assumed, a choice between published
rules; from memory, not looked up]** Turner's own method gives day classes from one hour after
sunrise (C–D in a light wind). The US EPA solar-radiation/ΔT method gives D below 175 W/m². Our
rule gives E/F instead. In a blackout the ensemble keeps both readings: `possibleClasses` allows
the day classes from sunrise and the night classes up to 15°. So the union does not depend on
which rule is right.

**Baseline check.** Before the change, the old rule reproduced all 144 stored classes from the
cache (0 mismatches). The difference below is therefore the rule, not the data.

**What changed in the episode:** 14 of 144 hours, all at sunrise or sunset:

| Hour (UTC) | Before → after | Hour | Before → after |
| --- | --- | --- | --- |
| 20 Jan 07, 08, 09 | C → F | 23 Jan 07 | C → F |
| 21 Jan 14, 15 | C → E | 23 Jan 09 | C → D |
| 22 Jan 07, 08, 09 | B → F | **24 Jan 07 (story hour)** | **C → E** |
| 24 Jan 08, 09 | B → F | 24 Jan 16 | D → E |

The story hour (Tue 24 Jan, 08:00 local, sun at about −1°, 2 m/s, ERA5 lid 40 m) is now E. That
fits a 30–40 m lid. One leftover I see: 24 Jan 10:00Z is still B at 16.6° sun under a 35 m ERA5
lid. That follows from the 15° line and I did not tune it away.

**Typical-year climate (`/plume`)**, share of hours per class, 2015–2024 (87,696 hours):

| | A | B | C | D | E | F |
| --- | --- | --- | --- | --- | --- | --- |
| before | 0.08% | 4.19% | 9.91% | 74.42% | 5.79% | 5.62% |
| after | 0.08% | 3.12% | 6.20% | 75.02% | 8.23% | 7.36% |

**Story-hour counts, before → after** (single weather 270°, 2 m/s, lid 40 m → urban floor 100 m,
only the class changes; site types by a scratch script, the totals also by the test
`real data … each input lost` and by the page):

| | Before (class C) | After (class E) |
| --- | --- | --- |
| PM10 ≥ 5 µg/m³ | **386** (153 schools, **203** day nurseries, 26 care homes, 4 hospitals) | **422** (167 schools, **227** day nurseries, 23 care homes, 5 hospitals) |
| NOx ≥ 1 µg/m³ | 169 (76, 87, 4, 2) | **208** (88 schools, 106 day nurseries, 12 care homes, 2 hospitals) |

**Please replace 386/203 everywhere with 422/227 (PM10), or with 208/106 if the team chooses NOx.**
I did not recompute Ideator A's 20/66/411 or Ideator B's VOI table; those are their scripts. They
must be re-run on the new episode file, because the class of the story hour changed.

## 2. The cone from ten years, checked on 2023

`PERSISTENCE` is now the p95 of the direction turn after 1–24 h for hours starting with a light
wind (≤ 2 m/s), KNMI 344, 2015–2024: **±90° (1 h), 110° (2 h), 120° (3 h), 140° (6 h), 160°
(12 h), 170° (24 h)**, with about 20,000 pairs per lag. The test `cone: the 10-year light-wind
p95 … recomputed from the stored blackout store` checks the table against
`blackout-store.json`. **This is the only cone. The 40/60/90° figures and my round-1 episode
cone (80/90/110/120°) are retired;** please remove them from `concept.md` and the slides.

`node scripts/cone-check.js` (2023 left out of the table):

| Lag | p95 without 2023 | Pairs 2023 | Share of 2023 light-wind turns inside the cone |
| --- | --- | --- | --- |
| 1 h | ±90° | 1,772 | 95.8% |
| 2 h | ±110° | 1,764 | 95.1% |
| 3 h | ±120° | 1,775 | 94.8% |
| 6 h | ±140° | 1,808 | 94.6% |
| 12 h | ±160° | 1,838 | 96.2% |
| 24 h | ±170° | 1,805 | 98.1% |

Leaving 2023 out gives the same table, so the cone is stable. On a year it never saw it holds
94.6–98.1%, i.e. about its nominal 95%. A test (`cone: out of sample on 2023 …`) scores it on the
2023 series stored in the repo and requires at least 93% at 1, 3 and 6 h. That test is not fully
independent, because 2023 is one of the ten years; the script is.

## 3. The heard wind

**What it does.** A heard wind is treated as a fresh reading with its own uncertainty: ±20° on a
5° grid (9 directions) and ±1 m/s (3 speeds). As the broadcast ages, the cone widens like a held
reading, never narrower than ±20°. The class and lid stay unknown, because the ATIS gives
neither. **[assumed]** ±20° covers the 10° rounding (±5°), the magnetic variation (about 2°, not
corrected; general knowledge, not checked) and the 2-minute mean against the hour. I have not
measured it against ATIS recordings; we have none.

**Whole episode** (`ensemble-check.js`, PM10 ≥ 5, truth = the hour's stored wind, class and lid;
"heard" = that wind as the ATIS would say it, class and lid lost):

| Case | Weathers per hour | Union / true list | Missed | Top-K call order holds |
| --- | --- | --- | --- | --- |
| Lid + class lost, wind exact | 103 | 5.5× | 0 | 84.5% |
| **Heard on the ATIS, lid + class lost** | 682 | **11.0×** | **0 of 3,250** | **39.6%** |
| Wind silent 1 h (cone ±90°), class and lid known | 91 | 25.6× | 0 | 20.3% |
| Wind silent 3 h (±120°) | 115 | 33.7× | 3 (0.1%) | 18.8% |
| Wind silent 6 h (±140°) | 131 | 39.5× | 0 | 19.2% |

The same for **NOx ≥ 1 µg/m³** (the pollutant the team leans to):

| Case | Weathers per hour | Union / true list | Missed | Top-K call order holds |
| --- | --- | --- | --- | --- |
| Lid + class lost, wind exact | 103 | 4.4× | 2 (0.0%) | 84.9% |
| **Heard on the ATIS, lid + class lost** | 682 | **8.4×** | **0 of 10,778** | **68.7%** |
| Wind silent 1 h (±90°) | 91 | 10.9× | 20 (0.2%) | 42.8% |
| Wind silent 3 h (±120°) | 115 | 13.5× | 40 (0.4%) | 35.9% |
| Wind silent 6 h (±140°) | 131 | 16.0× | 17 (0.2%) | 34.4% |

**What this says, honestly:**

- The heard wind **never dropped a site the true hour warns**: 0 of 3,250 PM10 site-hours over
  the episode, and 0 of 422 (PM10) and 0 of 208 (NOx) in the story hour (test, below). Mentor J's
  test is in, on real data.
- It **halves the list** compared with a silent wind (PM10: 11× instead of 26–40× the true
  list), and it **doubles the call order** (39.6% instead of 19–20%). For **NOx** the gain is
  larger: **68.7%** instead of 34–43%, and 0 missed, where the silent wind missed 0.2–0.4%.
- **It does not make the PM10 call order good.** 39.6% is far from the 84.5% we get when the
  wind is exactly known. For NOx, 68.7% is usable as "the first sites to call" if it is said
  with its number, but it is below the 85% of the exact wind. In the story hour the union barely shrinks: 1,350 → 1,239 (PM10). The reason is
  direction: at 5 µg/m³, turning the story-hour wind by 10° alone takes the list from 413 to 978
  sites (scratch check, single class E, lid 40 m). The port's sources fan out over the city, so
  ±20° covers most of it. The class set at sunrise (all six) adds the rest.
- So the pitch line must stay as the mentors wrote it. With a silent wind we say who could be
  downwind and which input narrows it. With a heard wind the list stops growing and shrinks a
  little, and every truly warned site stays on it. **"Who to call first" under a heard wind is not
  supported for PM10 (40%).** For NOx, "about two in three of the first calls are right" (68.7%)
  is defensible if it is said with that number. The strong claim (84–88%) holds only when the
  wind is exact and only the lid and class are lost. This is one more reason to choose NOx.

## How I checked it

**Tests:** `npm test` in `src/visualization`: **64 pass, 0 fail** (final run, after every change;
round 1 ended at 53). `npx svelte-check --threshold error`: **0 errors**
(9 warnings, the same 9 as before, none in files I touched).

New or changed tests:

- `climate.test.js`
  - `Pasquill at low sun: night classes until the sun is 15° up; the story hour is stable, not C`:
    the story hour is C under the old rule and E under the new one; 09:00Z at 12° is F, not B; the
    edge at 15°; a high sun and overcast are unchanged.
  - `the climate uses the hour's sun when the rows carry a time`
- `ensemble.test.js`
  - `cone: the 10-year light-wind p95 of KNMI 344, recomputed from the stored blackout store`
  - `cone: the 10-year cone is at least as wide as the old in-sample cone …`
  - `cone: out of sample on 2023 …`
  - `classes possible: …` (June noon A–D, 21 Dec noon all six, 21 Jan noon A–D)
  - `the stored 2017 episode after the low-sun fix: no unstable class (A–C) with the sun below 15°`
    (and the story hour is E with a 40 m lid)
  - `heard wind: ±20° on a 5° grid and ±1 m/s when fresh, widening with age …`
  - `heard wind: a fresh reading never drops a site that a wind within its own uncertainty warns
    (synthetic stack, off-grid winds)`: 40 winds that fall between the grid points (251°, 252.5°,
    … 289°; 1.1–2.9 m/s) on a ring of 144 sites. Every site any of them warns is in the heard list.
  - `real data, Tue 24 Jan 2017 08:00: the ATIS wind heard 3 h into the blackout keeps every site
    the true hour warns, and the list shrinks`: it parses the demo's whisper transcript and
    finds 270°/4 kt, the stored wind of the hour. Output:
    **PM10: true 422, heard 1,239 (top-422 holds 23%), held 3 h 1,350; NOx: true 208, heard 1,301
    (top-208 holds 31%)**. This test takes about 1–2 min, which makes `npm test` slower.
- `atis.test.js` (new): the parser examples, the demo clip, and the magnetic variation.
- `forecast.test.js`: `a forecast hour at low sun keeps the night class`.

**Whole-episode check, before → after** (`ensemble-check.js`). The "before" rows were re-run
this round with the old classes and the old cone, and they reproduce round 1 exactly. Two NOx
"before" rows (silent 3 h and 6 h) are taken from round 1; I stopped that run to free the CPU.
Both the classes and the cone changed between the two columns. I did not run them apart.

| Pollutant, input lost | Union before → after | Missed before → after | Top-K before → after |
| --- | --- | --- | --- |
| PM10 lid | 15,865 → 16,777 | 0 → 0 | 88.4% → 87.6% |
| PM10 lid + class | 17,616 → 18,033 | 0 → 0 | 84.3% → 84.5% |
| PM10 wind 1 h (±80° → ±90°) | 75,537 → 82,800 | 32 (1.0%) → **0** | 22.5% → 20.3% |
| PM10 wind 3 h (±110° → ±120°) | 98,538 → 108,437 | 45 (1.5%) → **3 (0.1%)** | 19.0% → 18.8% |
| PM10 wind 6 h (±120° → ±140°) | 104,996 → 126,446 | 86 (2.8%) → **0** | 19.6% → 19.2% |
| NOx lid | 43,991 → 43,828 | 20 (0.2%) → 12 (0.1%) | 85.9% → 86.1% |
| NOx lid + class | 47,302 → 47,752 | 6 (0.1%) → 2 (0.0%) | 85.0% → 84.9% |
| NOx wind 1 h | 106,826 → 117,191 | 39 (0.4%) → 20 (0.2%) | 44.8% → 42.8% |
| NOx wind 3 h | 132,516 → 144,311 | 125 (1.2%) → 40 (0.4%) | 37.2% → 35.9% |
| NOx wind 6 h | 140,780 → 169,901 | 84 (0.8%) → 17 (0.2%) | 37.0% → 34.4% |

True PM10 site-hours went from 3,082 to 3,250 (NOx 10,388 → 10,778), because stable classes give
more ground-level hits from low sources. **The wider, out-of-sample cone closes almost all of the
PM10 misses (2.8% → 0–0.1%) at the price of a union 10–20% larger.** "Warns wider, never less"
with the qualifier is now "keeps 99.9–100% of the PM10 site-hours and 99.6–99.8% for NOx when
the wind is lost".

**Offline (partial dry run, not the full one).** I ran the class regeneration
(`--reclass`, `--reclimate`) and the whole `npm run build` (prebuild + vite) with `fetch`
replaced by a function that throws (`node --import nofetch.mjs`). **Both succeeded:** prebuild
uses no network on this laptop, because the cache and the placeholder are present, and the build
took 2 min 52 s (while two checks were running). `windsim-fake.js` would fetch 3DBAG if its field
were out of date; here it was up to date. **Not done:** serving `build/` with Wi-Fi off, the
browser steps offline, and the screenshot. The built page still loads `tiles.openfreemap.org`
(found in three built chunks), so offline the base map will be blank.

**In the browser** (the team's dev server already running on localhost:5173, Claude browser
pane; I started no server): `/smog`, PM10 5 µg/m³, clock at Tue 24 Jan 05:00, "Inputs go silent",
clock to 08:00. The panel showed: held 310° NW, 3.0 m/s, 3 h old → ±120° (25 directions), class
A–F, lid unknown, **4,500 weathers, 1,350 of 1,369 sites, the 422 true sites all in**. I pasted
the demo transcript, pressed "Read wind" (270°, 4 kt pre-filled) and then "I heard this: use it".
After **1.6 s**: "◉ heard Wind 270° W, 4 kt (2.1 m/s) … → ±20° (9 directions), 1.1, 2.1,
3.1 m/s", **972 weathers, 1,239 sites, "Heard wind: 1,350 → 1,239 sites", 422 of 422 true sites
in the list**. The top of the call order changed from Hoek van Holland schools (15% of the
weathers) to Charlois/Zuid sites (Het Tweespan, Kwetternest, 38–40%). No console errors. I
pressed "Inputs back" afterwards.

## What it means for the demo

- **The radio moment works in the browser, and it is honest.** You paste the transcript, read
  it, a person confirms, and in under 2 s the badge turns blue, the cone collapses from ±120° to
  ±20°, the list shrinks, and the check line still says "all 422 are in the list". The demo can
  run in the order the mentors asked for: the list shrinks as the radio speaks.
- **But it shrinks less than a juror expects:** 1,350 → 1,239. Do not script "the list collapses
  to the true 422". Say "the radio turns the cone from 240° to 40° wide; the list stops growing,
  and the sites most weathers reach move to the top". The visible change is mostly the call-order
  top and the cone text, not the count.
- **New stage numbers: 422 / 227 day nurseries (PM10) or 208 / 106 (NOx).** 386/203 came from a
  wrong class (C at a January sunrise). If a juror asks "what class at 08:00?", the answer is now
  "E, a stable surface layer, like the 40 m ERA5 lid".
- **One cone (±90/110/120/140° at 1/2/3/6 h)**, out of sample, 95% on 2023.
- **Map:** still OpenFreeMap. The offline map, vote-share colouring, the cached demo hour and the
  real Wi-Fi-off run are not done this round (see next).

## What I would do next

1. **The full offline dry run, with a tile-free style** (Mentor J 1, Mentor T 4–5): a MapLibre
   style from our own GeoJSON (domain, CBS squares, sources, sites), no glyphs, sprite or tiles.
   Then serve `build/` on localhost with Wi-Fi off, time the demo steps and take a screenshot.
   Prebuild and build already work with the network blocked (above).
2. **Vote-share colouring and a weighted call order under a heard wind.** Weight the members by
   how likely they are (direction distance from the heard value, classes by the hour's
   climatology), then measure the Top-K against today's 39.6% (PM10) and 68.7% (NOx). This is where the heard wind could
   become "who to call first".
3. **Narrow the class from the ATIS too.** At night or at low sun the Pasquill class follows from
   the wind and the cloud cover, and the ATIS speaks the cloud (FEW/SCT/BKN/OVC, CAVOK). That
   takes the class set at sunrise from six to one or two, and it will shrink the list visibly.
4. **Cache the demo hour** (Mentor T 6): the silent and heard envelopes for 24 Jan 08:00, so the
   stage does not depend on 4,500 weathers in 5 s on an unknown laptop.
5. **Speed of the heard case away from fresh:** a wind heard 1 h ago is about 5,000 weathers
   (±90° on the 5° grid). It is fine in the browser, but too slow for the whole-episode check.
