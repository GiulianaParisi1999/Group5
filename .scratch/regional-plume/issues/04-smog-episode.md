# 04: Smog episode triage for Rotterdam

Status: in-progress
Assignee: Ozgun Balaban (with Claude)
Blocked by: 01, 02

## What

Play a real stagnant-air episode over Rotterdam hour by hour, and triage who to protect. The
episode is the January 2017 winter smog (KNMI station 344: mean wind about 1.4 m/s over 48 h;
Luchtmeetnet NO₂ up to about 150 µg/m³ at Statenweg), replayed with today's (2024) industrial
emissions: "what if this weather came back this week".

The scope is the city-wide regional model, in a new page `/smog`. The Afrikaanderwijk street-level view is
no longer the focus.

## Acceptance criteria

- [x] A data script builds the episode: hourly KNMI wind and stability, ERA5 mixing height
      (via Open-Meteo), and Luchtmeetnet hourly NO₂, SO₂ and PM10 with station locations. Each
      source and licence is recorded in the file.
- [x] The plume model takes the hour's mixing height (the lid that traps the smog) instead of
      the per-class default; a test shows a lower lid gives a higher ground-level concentration
      once the plume is well mixed.
- [x] The page (`/smog`) has an episode mode: a timeline of the episode hours that drives the map,
      particles and exposure, with play/pause.
- [x] A triage list: sensitive sites ranked by hours above the chosen level over the episode,
      and people, children and over-65s above the level per hour.
- [x] An action and its impact: curtail chosen sectors by a chosen share during the stagnant
      hours; the page shows person-hours and child-hours above the level before and after.
- [x] Modelled SO₂ at the SO₂ stations is compared with measured SO₂ over the episode (timing,
      correlation), labelled as a check of timing, not magnitude (2024 emissions, 2017 weather,
      background not modelled).
- [x] The page still labels the result as a screening model of point sources only.

## Comments

**Checks** (Claude, 10 December 2026)

- Data: `npm run plume:episode` builds 144 hours from 2017-01-20 00:00 UTC (mean wind 2.3 m/s,
  15 calm, mean mixing height 169 m) and 11 stations (NO₂ 10, SO₂ 4, PM10 10 series).
- Tests: 23 pass (`npm test`), including hand-worked lid cases (C = Q/(√(2π)·u·σy·L): 124.67
  µg/m³ under 100 m, half under 200 m), penetration above the lid, the urban floor, travel
  reach, the hour summary and the rank correlation. `svelte-check`: 0 errors.
- Browser pane, `/smog`, PM10 at 5 µg/m³, half of metals, storage and transport, and other
  industry cut in stagnant hours: person-hours 3.4 M → 1.7 M (49% avoided), child-hours 501 k →
  256 k (49%), sensitive-site hours 3,082 → 1,552 (50%). 981 of 1,369 sites are above the level
  at least once. Clicking a site jumps to its first hour; the map follows the hour, and switches
  to the action.
- Against measurements: hourly r ≈ 0 at every station (not a forecast at a point). SO₂ episode
  means rank the four SO₂ stations in the measured order (Spearman ρ = 1.0, n = 4). Labelled on the page as a check of where,
  not when.
- Not done: no comparison of magnitudes (2024 emissions, 2017 weather, background left out);
  stack heights are still assumed per sector, which decides above or below the lid.

**Verify** (Claude, 10 December 2026; working tree on `regional-plume-03` at 5b3b54a, before the
issue's commit)

- Data script: `verify/regional-plume-04/dataset.txt`: format, 144 consecutive hours, value
  ranges, 11 stations inside the grid, 4 SO₂ series, 3 sources with licence, served copy equals
  saved. **Pass** after a fix: a PM10 reading of −3.25 µg/m³ (Schiedamsevest) failed the range
  check, so the script now drops negative readings.
- Lid in the model: `npm test`, 23 pass (`verify/regional-plume-04/tests.txt`). Against the old
  `gaussian.js` the 4 lid tests fail (`red-without-lid.txt`). **Pass**.
- Episode mode, triage list, action: `smog-pm10-default.jpg`: the clock at Sun 22 Jan 00:00
  (stagnant, lid 100 m), the timeline with stagnant hours shaded and before/after bars, the
  triage list (Jozef first, 17 h), and 49% of person-hours avoided. **Pass**.
- SO₂ check: `smog-so2-check.jpg`, `so2-ranking.txt`: the page shows measured against modelled
  episode means and hourly r; the shipped model ranks the four SO₂ stations in the measured order
  (Spearman ρ = 1.0). **Pass**. The README and this ticket said 0.8, from a discarded test run with
  direction meander; both corrected.
- Screening label: banner and panel notes visible in both screenshots. **Pass**.
- Build: `npm run build` writes `build/plume/episode-2017-01.json`; `svelte-check` 0 errors.

Standards: the diff belongs to this ticket, except the issue-03 work it shares the branch and
three files with (`PlumeMap.svelte`, `README.md`, `+layout.svelte`), committed separately.
Departures from the harness: the ticket was not claimed on `main` first and has no branch of its
own (it rides on `regional-plume-03`, as the user chose); tests were written after the code, not
red first, and the seams were not agreed beforehand.

Not checked: magnitudes against measurements, other browsers, phone widths.

Verdict: **ready to merge**, with the departures above.
