# 02: Typical-year plume view from KNMI winds

Status: in-progress
Assignee: Ozgun Balaban (with Claude)
Blocked by: 01

## What

Besides "this wind", show the average over a typical year: the plume map weighted by how often
each wind direction, speed and stability occurs at KNMI station 344 (Rotterdam), 2015–2024.
Exposure over a year means more than exposure to one chosen wind.

## Acceptance criteria

- [x] A script turns KNMI hourly wind (DD, FH) into a wind climate: frequency per direction
      sector and speed class (calm and variable hours handled and counted), saved with its
      source, years and licence.
- [x] The annual mean of a single stack equals the frequency-weighted sum of its per-wind
      fields, checked in a test against a hand-worked two-wind case.
- [x] The page has a "This wind / Typical year" switch; the typical-year map and exposure
      summary update when sectors or the pollutant change, without freezing the page.
- [x] The typical-year wind rose is shown, and its prevailing direction matches the KNMI data
      (south-west for Rotterdam).
- [x] The page states how stability is assigned per hour and that the result is still a
      screening estimate of point sources only.

## Comments

**Checks** (Claude, branch regional-plume-02)

- Wind climate: `scripts/plume-data.js` reads KNMI 344, 2015–2024: 87,696 hours, of which
  2,158 are calm or variable and spread evenly; 216 bins. The source, years and licence are in
  the dataset's `climate` and `attribution`. Test: `climate.test.js`, which counts hours, spreads
  calms and checks the harmonic mean speed.
- Yearly mean: test against a hand-worked two-wind year (3/4 west, 1/4 east, one 100 m stack):
  0.4592 and 0.1531 µg/m³ per g/s at 2 km east and west. It fails when the frequency weight is
  removed.
- Switch: checked in the browser. The year is ready in 7.5 s, at 112 fps with the longest frame
  15 ms. Pollutant change 12 ms, sector toggle 20 ms.
- Wind rose: most often 240° (14.5%) then 210° (14.3%), south-west, matching KNMI.
- Labels: the panel states the Pasquill rules and that the result is still a screening of point
  sources only.
