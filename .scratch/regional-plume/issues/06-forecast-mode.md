# 06: Forecast mode, the next three days

Status: done
Assignee: Ozgun Balaban (with Claude)
Blocked by: 04

## What

The smog page replays January 2017. The same triage run on the weather forecast turns it into an
early warning: which hours of the next three days are stagnant, which sites would be above the
level, and what the curtailment would avoid, before it happens.

The page gets a switch: **Replay January 2017** or **Forecast, next 72 hours**. The forecast is
fetched in the browser from Open-Meteo (no key, CC BY 4.0): wind at 10 m, direction, shortwave
radiation and cloud cover (giving the Pasquill class the same way as the KNMI data) and the
boundary-layer height as the lid. It holds no measurements, so the check against measurements
and the measured value in a trace are not shown.

## Acceptance criteria

- [x] `forecastEpisode` turns an Open-Meteo answer into the episode format the page uses:
      hours with time, direction, wind (at least 0.5 m/s), Pasquill class, lid and a calm flag
      (wind below 1 m/s), the replay's stations, no measurements, and Open-Meteo credited.
      Tested on a hand-made answer, including cloud in % to octas and a missing lid.
- [x] The switch on `/smog` loads the forecast and runs the whole page on it: map, timeline,
      triage list, action and its impact, tracing.
- [x] A headline in forecast mode: the number of stagnant hours ahead and when the first one
      starts, or that none are forecast.
- [x] In forecast mode the measurement table is replaced by a line saying there are no
      measurements yet; the trace shows no measured value.
- [x] If the forecast cannot be fetched, the page says so and the replay still works.
- [x] Checked in the browser with today's forecast; screenshot saved.

## Comments

**Verify** (Claude, 10 December 2026; working tree on `regional-plume-03` at 6771b29, uncommitted)

- `forecastEpisode`: `forecast.test.js`, 3 tests (calm clear night gives F and a stagnant hour,
  overcast 100% gives 8 octas and D, a missing lid keeps the last, strong sun gives B, empty
  answer refused, the request fields); `npm test` 31 pass. **Pass**.
- Switch runs the whole page on the forecast, headline, no measurement table, trace without a
  measured value: in the browser with the forecast fetched Thu 10 Dec 00:34 (local).
  `verify/regional-plume-06/forecast-stagnant-hour.jpg`. **Pass**.
- Forecast failure: the Open-Meteo request answered 503 in the page; it shows "The forecast
  could not be fetched (503). The replay still works", and switching back loads the replay.
  **Pass**.
- `svelte-check` 0 errors.

What it showed: 2 stagnant hours ahead (the first Sat 12 Dec 03:00 local, wind 1.8 m/s from
287°, lid 155 m, class F), and more PM10 exposure above 5 µg/m³ in these 72 hours (2.7m
person-hours) than in the 144 replayed hours of January 2017 (2.4m). Checked why: every forecast
hour has a westerly wind (port → city) against 29% of the 2017 hours, which were mostly easterly
(city → sea). The 5 µg/m³ level is a screening threshold, not a health limit.

Standards: the diff belongs to this ticket. Same departures as 04 and 05 (no claim on `main`,
shared branch, tests after the code).

Not checked: the forecast against what then happens (it can only be checked afterwards),
other browsers, phone widths.

Verdict: **ready to merge**, with the departures above.
