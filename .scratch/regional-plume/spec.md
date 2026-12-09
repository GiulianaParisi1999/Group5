# Regional industrial plume and exposure screening

Status: in-progress

## Goal

Show how pollutants from Rotterdam's industry (energy, refining, chemicals, waste, steel and
bulk handling) drift with the wind from the port to the city, and who lives, learns or is
cared for where those plumes arrive.

## Scope

- A regional view, port to city (about 45 × 25 km), next to the street-level wind prototype
  in `src/visualization` (`/windsim`).
- Point sources: facility emissions with coordinates and sector, per pollutant.
- A Gaussian plume screening model in the browser: stack height, plume rise, wind speed and
  direction, stability class. Sector-coloured particles drift from each stack.
- Exposure: CBS 100 m squares (residents, under-15, over-65) and sensitive sites (schools,
  daycare, hospitals, care homes) with their modelled contribution.
- "This wind" and "typical year" (all directions, weighted by KNMI Rotterdam winds).

## Out of scope and boundaries

- The result is the contribution of the listed point sources only. Totals come from
  RIVM GCN and Luchtmeetnet, as the project spec says.
- It does not feed the planting ranking: the spec keeps modelled NO₂ changes
  "Not modelled" until there is validated evidence. The page labels it as screening.
- Not a permit-grade or health-impact assessment.
