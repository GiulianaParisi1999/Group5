# 05: Source tracing from a station spike

Status: done
Assignee: Ozgun Balaban (with Claude)
Blocked by: 04

## What

On the smog episode page (`/smog`), start from what a station measured and work back to the
facilities that could explain it: pick a station and an hour, and get the upwind facilities
ranked by how much they could add there. The airport wind can be tens of degrees off locally in
light winds (the Geulhaven spike of 21 January 2017 needs about 40°), so each facility is tried
over a cone of wind directions around the observed one, and the page says how far off the wind
would have to be.

This is an inspection trigger, as the spec's `ROT-3` says: it ranks whom to ask, it does not
assign blame or amounts.

## Acceptance criteria

- [x] For a station and an hour, every facility gets its highest modelled contribution at the
      station over winds within ±45° of the observed direction (calm hours: any direction), with
      the offset that gives it, its distance and its bearing from the station.
- [x] Tests: a facility straight upwind ranks first with offset 0; one 40° off is found with
      offset 40 inside the cone and not with a 30° cone; one downwind is never found; a plume
      above the lid adds nothing.
- [x] The page lets you pick a station (from the measurement table) and shows: the measured
      value that hour, the station's episode median as background, the excess, and the ranked
      facilities. A button goes to the station's highest measured hour.
- [x] The map draws the upwind cone from the station and marks the ranked facilities.
- [x] Geulhaven, Sat 21 Jan 13:00 (SO₂ 326 µg/m³): Shell Pernis ranks first. Recorded with a
      screenshot.
- [x] The page labels the result as an inspection trigger from a screening model, not an
      attribution.

## Comments

**Verify** (Claude, 10 December 2026; working tree on `regional-plume-03` at 6771b29, uncommitted)

- Ranking over the cone, offset, distance, bearing: `trace.test.js`, 5 tests, part of `npm test`
  (28 pass). **Pass**.
- Tests named in the criteria (upwind first at offset 0, 40° off found at +40 and only at the
  cone's edge with a 30° cone, downwind never found, calm hours try every direction, above the
  lid adds nothing). **Pass**. While writing them, two ties were wrong at first: two sources at
  equal distance gave the same value, so ties now go to the smaller turn of the wind.
- Station picker, measured, median, excess, highest-hour button: clicked in the browser for
  Geulhaven (SO₂) and Statenweg (NO₂). **Pass**.
- Upwind cone and ringed sources on the map: `verify/regional-plume-05/geulhaven-trace.jpg`, the
  pink cone points east-south-east from Geulhaven with Shell Pernis ringed as 1. **Pass**.
- Geulhaven, Sat 21 Jan 13:00, SO₂ 326 µg/m³ (median 8): Shell Nederland Raffinaderij ranks
  first, 1.9 km at 122°, up to 35 µg/m³ if the wind were 40° clockwise, 42 times the next. That
  is about 11% of the excess: the yearly-average emission cannot explain a burst. **Pass**.
- Counter-case, Statenweg (traffic), Mon 23 Jan 07:00, NO₂ 149: the first facility explains
  about 1%, and the page says to look at traffic, ships or background. **Pass**.
- Label: "Inspection trigger, not attribution" under every trace. **Pass**.
- `svelte-check` 0 errors. Also fixed: the station labels asked for MapLibre's default font,
  which the basemap does not serve (the console 404s); they now use Noto Sans.

Standards: the diff belongs to this ticket, apart from the font fix in `PlumeMap.svelte` (issue
04's labels). Same departures as 04: no claim on `main`, shared branch, tests after the code.

Not checked: other stations' spikes one by one, other browsers, phone widths.

Verdict: **ready to merge**, with the departures above.
