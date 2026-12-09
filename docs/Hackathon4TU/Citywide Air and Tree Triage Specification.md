# Citywide air and tree triage: digital twin specification

Status: Scope decisions recorded · 9 December 2026. The citywide workflow is planned. Afrikaanderplein is the saved offline prototype.

Base: [Offline viewer PR #1](https://github.com/GiulianaParisi1999/Group5/pull/1) · [[Citywide Air and Tree Triage Implementation Plan]]

## Goal and scope

A municipal planner can browse **Rotterdam or Amsterdam** in an integrated **3DBAG Viewer**, select an area, and get an explained shortlist of planting sites based on heat and pollution evidence. A shade simulation and scenario comparison matrix help the planner compare added pedestrian shade and remaining field checks. The first release introduces planting and maintenance cost rows for future estimates.

- **Area selection:** choose or switch city in the viewer, then draw, redraw or load a GeoJSON Polygon or MultiPolygon without rebuilding the demo. Show the exact selection before **Analyse area**. Panning updates enabled [[Citywide Air and Tree Triage Weather Layers|weather layers]] while the analysis boundary and results stay fixed.
- **Citywide coverage:** stream 3DBAG building tiles as the user navigates. Fetch analysis data for the selected area and the surrounding context required for spacing and shade calculations. Show a clear limit if a selection is too large to analyse in one run.
- **Autonomous triage:** screen candidate stems, prioritize eligible sites using evidence of heat stress or elevated pollution, and show the reasons and field checks. The planner chooses where to inspect. Planting requires separate approval.
- **Reference demo:** the saved 500 × 500 m Afrikaanderplein dataset (`93700,434900,94200,435400` in RD New) remains the reproducible five-minute pitch example and offline fallback. Other areas use the online workflow; offline packages for them are follow-up work.

## Decisions and release milestones

1. **Rotterdam first:** draw a non-pilot area in the integrated 3DBAG Viewer and get a real, explained shortlist. The map must accept a new selection at runtime; the verification area is an example, not a preset boundary.
2. **Two-city release:** switch between Rotterdam and Amsterdam in the same viewer and verify the shared workflow on one non-pilot Rotterdam area and one Amsterdam area. Each city's run uses its own data and supports matching online 2D/3D site details and a tree CityJSON download. Apply the release checks below before claiming two-city support.
3. **Explainable automation:** use a deterministic, inspectable ranker. Trained ML is not required for the submission.

## What makes it a digital twin

- **Physical baseline:** Map the selected analysis boundary, 3DBAG buildings and existing municipal trees. Keep source identifiers and show when each dataset was captured or retrieved.
- **Connection to real observations:** In connected mode, **Refresh station observations** updates the KNMI readings and their observation times without changing the mapped baseline or planting scenarios. Call the readings live only after an authenticated refresh has been verified. The offline pilot uses a dated snapshot or its historical example.
- **What-if scenarios:** Compare baseline, 10 and 20 proposed trees where enough sites qualify. The 10-tree scenario is the first 10 of the same ranking used for the larger scenario. Show the actual number placed if the requested budget cannot be filled.

## What the planner sees

Choose **Rotterdam** or **Amsterdam**, select an area, and start **Analyse area**. Check the coverage and air evidence, inspect the ranked sites, then choose **Baseline**, **10 trees**, or **20 trees**. In 2D each tree is a clickable dot. In 3D switch between **Tree LoD0** (stem point) and **Tree LoD1** (trunk and crown), independently of building LoD. Both views show the same site IDs, selection reasons and field checks. Download the proposed trees as CityJSON.

Use a **Layers** panel to toggle buildings, roads, water, mapped green ground, existing trees, proposed trees and weather stations independently. **Wind** and **Cloud cover** have separate switches and follow the settled camera, including after an area is imported. Use one thematic fill at a time for heat evidence, annual modelled NO₂ or shade, with a legend and an off state. Show measured station data at the station's real location, even when it lies outside the selection. Report source, date or time, units and native resolution where applicable. A layer toggle changes visibility without changing the selected area, ranking or budget.

## Placement proposal

Start with the **10-site field shortlist** and keep 20 as the expansion scenario. Extend the existing ranker to keep proposed stems at least **6 m** from recorded present municipal stems, in addition to the current **≥6 m** spacing between proposed stems, **>2 m** clearance from mapped exclusions, and **4 m** illustrative crown radius. Use priority-weighted marginal crown area as the starting point for the citywide ranker. Retain the roadside ventilation flag and record the nearest mapped existing stem distance.

**Citywide ranking inputs:** Use a versioned rule shared by both cities. With both layers available, give heat twice the weight of annual modelled NO₂ (2:1) on fixed 0-1 scales (PET 30-55 °C, annual NO₂ 0-30 µg/m³; clamp out-of-range values to the nearest bound). Added shade is the benefit the first release can simulate. Higher background NO₂ can move an eligible site up when heat priority is similar. Increase each candidate's score by its additional marginal crown area under the weighted priority, and break ties by `site_id`. Show the values, scales, sources, and which signals affected each rank, alongside marginal crown area and field checks. Label low green cover as a heat-screening proxy if used; a weather station reading does not describe street-level heat. Annual modelled NO₂ has a native 1 km resolution: sites in the same cell receive the same pollution input. Retain the roadside ventilation check even in high-priority areas. Weather, shade results and costs do not change the ranking.

**Incomplete screening data:** If required data such as the present-tree inventory, plantable ground or mapped exclusions are missing, truncated or cannot be validated, explain the problem and keep independent evidence visible. Withhold the shortlist and its tree export. A verified empty inventory is a valid input; zero eligible sites after a completed screen is a separate outcome.

**Incomplete priority coverage:** If screening yields eligible sites, check usable heat and NO₂ coverage across them. If both layers cover every eligible site, use both. If only one layer does, show a **Heat-only** or **NO₂-only** shortlist and explain the gap. Apply the same signal to every eligible site in that run. If neither layer covers them all, keep the available evidence visible and withhold the shortlist and its export. Partial layers are never filled with zero or mixed site by site. The two-city release checks require a real run with both signals in each city.

### Read-only Afrikaanderplein trial

A read-only check on 9 December found **475 present municipal trees** in the pilot and **587** in the 30 m buffered extract. Two old candidates fell inside the new clearance. Applying it left 306 of 334 previously eligible candidates and produced this provisional shortlist:

| Priority | Candidate | Why inspect it |
|---|---|---|
| Highest screening rank | `RD-93890-435355` (rank 1) | Highest remaining screening score (0.923); 8.36 m from a mapped stem; roadside ventilation review required. |
| First stop for a field visit away from the mapped road flag | `RD-94000-435345` (rank 7) | First ranked site without the flag; 22.13 m from a mapped stem. |

The trial yielded **0 / 502 / 1,001 m²** of illustrated crown area, rounded to the nearest square metre and deduplicated among proposed trees. None of the 20 trial crowns intersected the 665 checked 3DBAG footprints. The municipal feed is a point inventory; canopy extent and coverage, utilities, soil, permissions, and ventilation still need checking. This trial did not use the proposed heat-and-pollution ranking or replace the saved demo.

## Impact estimate and follow-up

Added pedestrian shade is the first release's only quantified environmental change. Show baseline and scenario shadows on the same mapped pedestrian surfaces at one stated local date and time. Simulate the already-ranked layouts without reordering or moving their trees. Measure the scenario's shaded pedestrian area inside the selection, subtracting ground already shaded by the baseline and counting overlaps once. Include buildings and crowns outside the selection when their shadows reach it. Show the sun position, building geometry and crown assumptions. Include mapped existing crowns when reliable; otherwise label the result as a comparison against a buildings-only shadow baseline. Show **Unavailable** when required inputs are missing. A numeric result for at least one planting scenario in a real non-pilot area is required to verify the feature.

Show a **scenario comparison matrix** with columns for **Baseline**, **10 trees** and **20 trees**. Each scenario uses the same area, date, time and model assumptions.

| Row | What to show |
|---|---|
| Proposed stems | Requested and actual counts; link to the sites in each scenario. |
| Crown area | Illustrated added crown coverage (m²), separate from shade. |
| Pedestrian shade | Modelled shaded area (m²) and the added area versus baseline, or the reason the estimate is unavailable. |
| Planting cost | Introduce an incremental planting cost row. For layouts with proposed trees, show **Estimate unavailable** and note that estimates are planned. Baseline adds no new planting cost. |
| Maintenance | Introduce a maintenance cost row with the same planned state. Baseline adds no upkeep for proposed trees. |
| Field checks | Sites needing ventilation review and unresolved utilities, soil or permissions checks. |
| Other environmental changes | Changes in air temperature, NO₂, CO₂ and building energy are **Not modelled** until there is separate validated evidence. Show measured station observations, modelled background pollution and the published SimStadt case as separate evidence. |

Numeric costs are follow-up work and are not required to release. When estimates are added, use the actual proposed layouts, dated rates or quotes, and comparable assumptions. Show one-time planting costs in euros and upkeep in euros over a stated period, with the maintenance interval and what's included. If planting goes ahead, track sites that passed inspection, trees planted, survival and canopy growth.

## Approaches

| Approach | Trade-off |
|---|---|
| **Recommended: adapt or self-host the open-source 3DBAG Viewer for online use.** Stream city buildings and send the chosen boundary to the analysis service. | Supports area selection and overlays in the same viewer. Verify tile access, building IDs and GPL-3.0 distribution obligations. |
| Use the public hosted 3DBAG Viewer as a link. | Useful for reference; the public page does not send the user's area selection or camera state to the twin. |
| Keep the existing local SVG and Three.js viewer for saved areas. | Suitable for the pitch and offline review of an existing analysis. It does not need to hold either city's full building model. |

## Data contracts

- **Trees:** CityJSON 2.0 `SolitaryVegetationObject`, keyed by the CSV `site_id`, with a one-point `MultiPoint` at `lod: "0"` and painted trunk/crown `MultiSurface` at `lod: "1"`. RD New / NAP (`EPSG:7415`) and integer millimetre vertices. Use AHN4 DTM for stem-base elevation. Height **8.2 m** and crown diameter **8 m** are illustrative. The browser reuses the export geometry, placing stems on its flat map for display; the download preserves the AHN elevations.
- **Area:** Store the city, selected geometry and data versions with each analysis. Use WGS84 GeoJSON for map exchange and RD New (`EPSG:28992`) for distance and area calculations. Compute the result for the selected polygon, using neighbouring features where required for screening or shade.
- **Inventory:** Rotterdam uses present trees from its [Bomen service](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0). Amsterdam uses the city's [Bomen WFS](https://api.data.amsterdam.nl/v1/wfs/bomen/v2); a bounded public `app:stamgegevens` query returned a point, while `app:groeiplaatsboom` required access in the probe. Verify which records represent present stems and what reuse terms apply. Convert both feeds to a shared stem format with city, source, ID, coordinates and retrieval date. A missing or restricted inventory is not an empty inventory.
- **Weather and air:** Use the [KNMI EDR API](https://developer.dataplatform.knmi.nl/edr-api) for station observations and the separate [[Citywide Air and Tree Triage Weather Layers|forecast layers]] for wind and cloud cover. Show marker locations, distances, observation or forecast times, and units. Use [RIVM GCN](https://www.rivm.nl/publicaties/grootschalige-concentratiekaarten-nederland-rapportage-2026) for modelled annual NO₂; [Luchtmeetnet](https://api-docs.luchtmeetnet.nl/) is a separate source of measured station pollutant data where coverage allows. Keep the 36.0 °C Rotterdam archive reading tied to the saved pilot.

## Research and code to reuse

| Project | Reuse |
|---|---|
| Group 5 ranker (`src/rank_trees.py`) and viewer (`src/viewer/scene.js`) | Reuse deterministic eligibility, overlap-aware scoring, click picking, and the existing 3D ground and camera code. |
| [3DBAG Viewer](https://github.com/3DBAG/3dbag-viewer) and [3DBAG web services](https://docs.3dbag.nl/en/delivery/webservices/) | Use streamed 3D Tiles for city browsing. Use the building data API for a bounded analysis extract; a sample Amsterdam area returned building data. |
| [CityJSON Ninja](https://github.com/cityjson/ninja), [CityJSON Three.js loader](https://github.com/cityjson/cityjson-threejs-loader) and [Three.js](https://github.com/mrdoob/three.js) | Keep the current building pipeline. Use separate Three.js groups and per-tree picking for the proposed layer, avoiding coupling to building LoD. |
| [CityJSON vegetation specification](https://www.cityjson.org/specs/2.0.2/#solitaryvegetationobject), [cjval](https://github.com/cityjson/cjval), [PDOK AHN WCS](https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities) | Use the standard vegetation type and validate the exchange file. An AHN4 `dtm_05m` request returned a 1,000 × 1,000 GeoTIFF with ground elevations for all 20 trial placements, ranging from 0.55 to 6.32 m NAP. |
| [KNMI’s Python example](https://developer.dataplatform.knmi.nl/edr-api), [NL Weather’s `edr.py`](https://github.com/PaulVanSchayck/ha-nl-weather/blob/main/custom_components/nl_weather/KNMI/edr.py), [KNMI `covjson-pydantic`](https://github.com/KNMI/covjson-pydantic) | Adapt the location query and time-window pattern; use the CoverageJSON models and fixtures as parsing references. No Home Assistant dependency. The [current collection](https://english.knmidata.nl/latest/news/2025/07/03/edr-api-new-10-minute-in-situ-meteorological-observations-collection) wraps even single-station responses in a `CoverageCollection`. |
| [Leaflet](https://github.com/Leaflet/Leaflet) [Layers Control](https://leafletjs.com/examples/layers-control/) | Reuse the interaction pattern: independent overlay checkboxes and one thematic-fill selector. Keep the existing inline SVG for offline 2D. |

## Recorded scope decisions (Q13-Q17)

- **Heat evidence (Q13):** Use the [Climate Impact Atlas perceived-temperature map](https://www.arcgis.com/home/item.html?id=61e098fb10754714adf492f301a493c2), 2022 edition (2 m, RD New / EPSG:28992, GeoTIFF/WCS access). It represents modelled Physiological Equivalent Temperature (PET, °C) on a hot summer afternoon (12:00-18:00; reference meteorology 1 July 2015). Before each run, confirm usable coverage at every eligible site; apply the agreed single-layer rule when coverage is incomplete.
- **Priority scales and weights (Q14):** Use fixed 0-1 scales shared by both cities: PET 30-55 °C and annual modelled NO₂ 0-30 µg/m³ (values outside the range clamp to the nearest bound). Weight heat twice NO₂ (2:1). For each candidate, the weighted priority increases the score by its additional marginal crown area; break ties by `site_id`. Fixed bounds keep the same reading from changing priority when the boundary is redrawn.
- **Analysis limits (Q15):** Accept selections up to 25 ha, with a bounding box no larger than 1 km on each side and at most 500 coordinate positions across all polygon parts and holes. The whole selection must lie inside the chosen municipality. If a limit is exceeded, explain which limit failed and let the planner redraw or import a smaller area.
- **Pedestrian shade surface (Q16):** Measure shade on mapped ground-level BGT `voetpad` and `voetgangersgebied` surfaces (`relatieve_hoogteligging = 0`) inside the selected area. Exclude stairs, carriageways, cycle-only paths, and surfaces above or below ground level in this first measure.
- **Shade comparison time (Q17):** Compare Baseline, 10 trees, and 20 trees at **1 July 2025 16:00 CEST** (`2025-07-01T14:00:00Z`) in both cities. Use the same time, area, and assumptions for all three scenarios; report the sun position and shadow assumptions.

## Citywide acceptance criteria

| ID | The team can demonstrate |
|---|---|
| CITY-1 · Viewer and selection | Browse both municipalities in the integrated 3DBAG Viewer. Draw a non-pilot Rotterdam area and redraw it in the same session. Verify draw and GeoJSON import in both cities, including an imported MultiPolygon with a hole. The preview matches the area used for analysis. Invalid, out-of-bounds or oversized selections get a clear message. |
| CITY-2 · Reuse across cities | Run the same pipeline on one non-pilot Rotterdam area and one Amsterdam area, with usable heat and NO₂ for every eligible site in both examples. Each shows its own buildings, trees and dates; a delayed result for the previous city or selection cannot overwrite the current one. A truncated tree inventory withholds the shortlist and export while independent evidence stays visible. A verified empty inventory can be analysed. |
| CITY-3 · Evidence and layer controls | Show Climate Impact Atlas PET 2022 heat evidence, annual modelled NO₂ and relevant station observations with dates, units and spatial limits. Toggle context layers independently and verify the thematic fill can be turned off. Enable wind and cloud cover separately. Pan after importing an area; the forecasts follow the view without changing the polygon, budget or results, or starting a new analysis. Label stale or unavailable forecasts. Verify authenticated KNMI refresh before displaying a live label. |
| CITY-4 · Autonomous shortlist | Generate the same explained ranking on repeat runs. With otherwise equivalent feasible candidates, verify that heat has the greater influence for equal changes on the documented priority scales and that NO₂ can change the order at equal heat priority. Verify both labelled single-layer modes and that complementary partial coverage, with neither layer complete, produces no shortlist or export. Check stem placement, exclusions, spacing and actual counts when fewer than 10 or 20 qualify. |
| CITY-5 · Shade simulation | Show a numeric added pedestrian shade result for at least one planting scenario in a real non-pilot area at a stated local date/time, with a shadow map and assumptions. Confirm both budgets use the same ranked site IDs before and after simulation. In controlled checks, zero proposed trees adds zero shade, overlapping shadows count once, and missing required inputs produce an unavailable estimate. |
| CITY-6 · Offline demo | Reopen the archived Afrikaanderplein results offline, with source dates and the 2D fallback intact. |
| CITY-7 · Scenario comparison matrix | Compare the three scenarios for the same area and time. Confirm shade and crown area are separate and actual stem counts and field checks are visible. For layouts with proposed trees, both cost rows show **Estimate unavailable** and say estimates are planned. The baseline shows no new costs. Unmodelled environmental changes have no numeric prediction. |
| CITY-8 · Matching 2D, 3D and export | In both cities, select the same site in 2D and 3D and verify its ID, coordinates, rank, reasons and field checks agree. Toggle tree LoD independently from building LoD. Validate the tree-only CityJSON and confirm its stems and ranks match the sites it represents. |

## Afrikaanderplein regression criteria

These checks cover the archived demo and planned pilot upgrades. The archived shortlist and its displayed totals remain the snapshot used for the offline pitch.

| ID | The team can demonstrate |
|---|---|
| AC-1 · Baseline | Open the pilot in 2D and 3D. Inspect a real building by BAG ID in 3D. Both views show the source and capture or retrieval date of the building and municipal-tree snapshots. Switching the tree budget leaves baseline objects and source dates unchanged. |
| AC-2 · Autonomous triage | Run the pipeline on the saved inputs without selecting sites by hand. Repeating the run yields the same inspection list: ranks, site IDs, coordinates, reasons and field checks. A candidate at 5.99 m from a present tree is excluded, one at 6.00 m is allowed, and a present tree outside the map can constrain an inside site. Known exclusions retain the >2 m rule. Missing inventory is labelled unassessed; a truncated inventory fails validation. |
| AC-3 · Scenarios | On the pinned pitch dataset, 0, 10 and 20 show those numbers of proposed stems. The 10 are the first 10 of the 20. Both viewers agree on IDs, coordinates, flags, and rounded illustrated crown area. Overlap between proposed crowns is counted once. The figures from the research trial are comparison values for that snapshot only. |
| AC-4 · LoD and selection | Select a 2D dot or 3D point/shape and get the same site ID, reason and field checks. Hide its layer or reduce the budget and it can no longer be picked. Changing tree LoD leaves the selected building LoD unchanged. The tree download passes `cjval`, matches the CSV positions, and uses the sampled NAP stem elevations. |
| AC-5 · Evidence | Toggle the context layers independently. Switch between the 50 m low-green-cover fill and 1 km modelled annual NO₂ fill; each shows its own legend and units. Station pins, ambient CO₂ status and the published SimStadt reference keep their distinct labels and scope. Opening the reference does not reset map state. |
| AC-6 · KNMI | In connected mode, use a registered key to refresh Rotterdam Airport and Geulhaven observations. A newer reading updates the station without resetting camera, selection, visible layers or budget; opening the other view shows the same saved snapshot. If no reading is newer, keep its observation time. Display missing fields explicitly; label a reading older than 60 minutes as stale. An unauthorized, empty or failed refresh leaves the last valid snapshot and historical reference available. Until an authenticated smoke test passes, report the connected mode as unverified. |
| AC-7 · Offline | Disconnect the network and open both HTML files from disk. Complete the scenario walkthrough using a dated station snapshot or the historical archive example. Disable WebGL and reach the 2D briefing. Neither HTML contains the KNMI key or needs a network request. |
