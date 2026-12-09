# 01: Regional plume prototype with exposure layer

Status: in-progress
Assignee: Ozgun Balaban (with Claude)

## What

A first version of the regional view: real point sources, a Gaussian plume for one wind,
sector-coloured particles, concentration overlay, and exposure of residents and sensitive
sites.

## Acceptance criteria

- [ ] A data script builds a regional dataset: point sources (location, sector, pollutant
      emissions in kg/year, stack height where known), CBS 100 m squares, sensitive sites.
      Each source and licence is recorded in the manifest and README.
- [ ] The plume model's centreline concentration matches a hand calculation of the Gaussian
      plume formula for one stack within 1%.
- [ ] The page shows particles from each stack coloured by sector, drifting with the
      direction and speed controls.
- [ ] A concentration overlay per pollutant, total or per sector.
- [ ] An exposure summary: residents, children and over-65s above a chosen level, and the
      sensitive sites ranked by modelled contribution.
- [ ] The page labels the result as a screening model of point sources only.

## Comments
