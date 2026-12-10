# Round 1 · Wind engineer

**One improvement this round:** the wind engine can now be driven by a local station feed that
runs fully offline, with a fallback chain for when the station goes silent: *measured*, then
*held* (the last reading), then *typical* (the stored KNMI climatology). The source is always on
screen, so a held or typical wind is never shown as a measured one.

## What I changed

| File | What |
| --- | --- |
| `src/visualization/src/lib/windsim/station.js` (new) | Pure, network-free module. `resolveWind({ readings, now, climate })` returns the wind to use plus `source` (`station` / `last-known` / `climatology`), age, time silent, a badge label and a sentence for the screen. `validReading` (rejects non-finite, negative, > 60 m/s, direction outside 0–360°; calm readings allowed without a direction). `climatologyWind(bins)`: most common 30° sector of the stored typical year, its harmonic-mean speed (as `climate.js` does) and its most common stability class. Calm readings borrow the direction of the newest directed reading within the hold limit. |
| `src/visualization/src/lib/windsim/station.test.js` (new) | 10 tests, see below. |
| `src/visualization/src/lib/windsim/StationFeed.svelte` (new) | Panel control "Wind from the station (offline replay)": badge (green ● measured, amber ◐ held, red ○ typical), the note, a replay clock (10-min steps), "Run clock", "Station goes silent" / "Station back". Writes direction and speed into the same state the live LBM solver, particles and NOx inflow already read. |
| `src/visualization/src/lib/windsim/WindPanel.svelte` | Includes `StationFeed`; the direction and speed sliders are disabled while the station drives the wind. |

No changes to `lbm.js`, `pollution.js`, `particles.js`, `WindMap.svelte` or the plume model: the
solver already re-solves on a direction change, so the chain plugs in at the input.

## Why

The blackout condition asks "what do you do when sensors or services go silent". Before this,
the street-level wind came from two sliders; nothing in the app knew where a wind came from or
how old it was. Now there is one honest answer, in code, with a fixed rule:

- **Measured** if the newest valid reading is at most **75 min** old (an hourly station may be
  a quarter of an hour late).
- **Held** up to **3 h** after the last reading.
- **Typical** after that: **240° (WSW), 3.6 m/s, class D**, the most common 30° sector of KNMI
  344 Rotterdam 2015–2024, already stored in `static/plume/rotterdam.json` (`climate.bins`).
  It covers only **14.5% of hours** (the 210° sector has 14.3%), and the screen says so.

Data used, all already in the repo, nothing invented:

- The feed is a **replay** of the real hourly KNMI 344 readings of 20–25 January 2017 from
  `static/plume/episode-2017-01.json` (144 hours, 15 of them calm).
- The typical wind is the stored 2015–2024 KNMI 344 climatology (87,696 hours).

**Assumptions (marked in the code):**

- The 3 h hold limit rests on one episode only. I measured persistence in the 2017 episode
  (calm hours left out): direction change after 1 h median 10° (p90 40°), after 3 h median 20°
  (p90 60°), after 6 h median 20° (p90 90°), after 24 h median 60° (p90 150°); speed change after
  3 h median 1 m/s (p90 2 m/s). A stagnant winter episode is more persistent than average
  weather, so 3 h may be generous. Not checked against a full year.
- 75 min fresh limit: chosen for an hourly feed, not measured.
- An hourly reading is taken as available from its time stamp on.
- Readings and held values without a stability class get D (74% of hours at KNMI 344). The LBM
  solver is neutral anyway; the class only matters if the chain is later wired into `/plume`.
- The "station" in the demo is a replay; a real local station (a mast on the network, a
  serial/LoRa logger) is not connected. The chain does not care where readings come from.

## How I checked it

`npm test` in `src/visualization`: **41 pass, 0 fail** (31 before + 10 new). New tests in
`station.test.js`:

- `validReading: speed in range, direction in range unless calm, a time`
- `climatology: the most common 30° sector, harmonic-mean speed, its most common class`
  (hand-worked: 0.6 / (0.4/6 + 0.2/2) = 3.6 m/s)
- `chain step 1: a fresh reading is used as measured`
- `chain step 2: past the fresh limit the last reading is held, and says so`
- `chain step 3: past the hold limit, or with no readings, the typical wind`
- `the limits are inclusive: exactly 75 min is measured, exactly 180 min is held` (and +1 min
  falls to the next step)
- `invalid and future readings are skipped: a broken newest reading falls back to the one before`
- `a calm reading borrows the direction of the newest directed one, else the typical one`
- `formatAge: minutes, hours, days`
- `the stored KNMI 344 climatology (2015–2024) gives a south-westerly typical wind` (reads the
  real `rotterdam.json`: 240°, share between 14% and 15%)

`npx svelte-check --threshold error`: **0 errors** (9 warnings, none in the files I touched).

In the browser (the team's already-running dev server, `/windsim`; I did not start one): turned
on the station, cut the feed at Sat 21 Jan 13:00 and moved the replay clock:

| Clock after the cut | Badge | Wind into the solver |
| --- | --- | --- |
| 0 min | ● Measured · 0 min old | 80°, 3.0 m/s |
| 1 h 30 min | ◐ Held · silent 1 h 30 min | 80°, 3.0 m/s |
| 3 h | ◐ Held · silent 3 h | 80°, 3.0 m/s |
| 4 h | ○ Typical wind | 240°, 3.6 m/s |

The direction slider followed (80 → 240) and the live solver started re-solving. No console
errors.

**Not checked:** the page with the network actually off (the base map is still OpenFreeMap,
which is another role's fix); a production build (`npm run build`); how the panel looks on a
small screen; the 3 h limit against a full year of data; any real local station.

## What it means for the demo

A 30-second blackout moment on `/windsim`, offline-safe on our side: tick "Wind from the
station", say "this is the Rotterdam station feeding the street-level solver", press **Station
goes silent**, press **Run clock**. The badge turns amber ("held, silent 1 h 30 min"), then red
("typical wind, 14% of hours, not today's"), and the wind field over the Afrikaanderwijk swings
from the easterly smog wind to the typical south-westerly. The honest line for the jury: *when
the sensor dies, we don't pretend; we tell you how old the wind is and what we fall back to.*

The red step is also the opening for the next round: a typical wind that is right only 14% of
the time is a weak answer on its own.

## What I would do next

1. **Ensemble instead of one typical wind** (strongest follow-up): when held or typical, run the
   regional plume (`gaussian.js`, cheap) for several plausible winds (held value ± the measured
   persistence spread for its age; or the top sectors of the climatology weighted by frequency)
   and show a band: "these schools are inside the plume in X of N plausible winds". Uses the
   persistence numbers above as the spread, so it is grounded in our data.
2. Wire the same chain into `/plume` and `/smog` so the regional model, not only the street
   solver, says where its wind comes from (the forecast mode breaks offline today).
3. Check the hold limit against a full year of KNMI 344 hours (needs the data stored before the
   blackout; the data scout's catalogue) and make the climatology fallback seasonal and
   time-of-day aware if the stored data allow it.
4. Solver check against a known case (empty-domain log/power profile or a cube in a channel),
   to start taking the "not validated" banner seriously.
