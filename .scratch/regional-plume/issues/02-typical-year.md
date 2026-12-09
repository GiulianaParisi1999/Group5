# 02: Typical-year plume view from KNMI winds

Status: in-progress
Assignee: Ozgun Balaban (with Claude)
Blocked by: 01

## What

Besides "this wind", show the average over a typical year: the plume map weighted by how often
each wind direction, speed and stability occurs at KNMI station 344 (Rotterdam), 2015–2024.
Exposure over a year means more than exposure to one chosen wind.

## Acceptance criteria

- [ ] A script turns KNMI hourly wind (DD, FH) into a wind climate: frequency per direction
      sector and speed class (calm and variable hours handled and counted), saved with its
      source, years and licence.
- [ ] The annual mean of a single stack equals the frequency-weighted sum of its per-wind
      fields, checked in a test against a hand-worked two-wind case.
- [ ] The page has a "This wind / Typical year" switch; the typical-year map and exposure
      summary update when sectors or the pollutant change, without freezing the page.
- [ ] The typical-year wind rose is shown, and its prevailing direction matches the KNMI data
      (south-west for Rotterdam).
- [ ] The page states how stability is assigned per hour and that the result is still a
      screening estimate of point sources only.

## Comments
