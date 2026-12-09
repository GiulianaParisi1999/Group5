# Afrikaanderplein Digital Twin Specification

Status: Historical pilot draft. Use the [current citywide specification](../../docs/Hackathon4TU/Citywide%20Air%20and%20Tree%20Triage%20Specification.md) for scope and requirements. The figures below document the original Afrikaanderplein research trial.

Base: [Offline viewer PR #1](https://github.com/GiulianaParisi1999/Group5/pull/1) · [Implementation plan](plan.md)

## Goal and scope

A municipal planner should be able to inspect what exists around Afrikaanderplein, see when station evidence was observed, and decide which proposed tree sites to investigate first. The five-minute jury demo covers one 500 × 500 m pilot (`93700,434900,94200,435400` in RD New) and assumes three teammates and 8–10 hours.

- **Required for v1:** dated building and tree inventories, connected KNMI refresh, a dated offline fallback, deterministic tree recommendations, 0/10/20-tree scenarios, selectable layers, and a tree-only CityJSON download.
- **Decision support:** ranking is a transparent heuristic. Sites are candidates for field inspection; the application does not grant planting approval.
- **Outside v1:** continuous monitoring, control of physical assets, citywide coverage, and new estimates of cooling, air quality, carbon, or energy demand. Keep the published SimStadt case visible as a separately labelled reference.
- **3DBAG Viewer integration — TBD:** the 3DBAG building dataset is required. Linking to, embedding or adapting the separately hosted official viewer is an optional follow-up documented in the implementation plan.

## What makes it a digital twin

- **Physical baseline:** Map the real pilot boundary, 3DBAG buildings and existing municipal trees. Keep their source identifiers and show when each baseline dataset was captured or retrieved.
- **Connection to real observations:** In connected mode, **Refresh station observations** pulls KNMI data and updates the station readings and observation timestamps in place. The update is one-way from KNMI and does not change the mapped baseline or planting scenarios. Both views can still run offline from a dated snapshot.
- **What-if scenarios:** Compare the same baseline with 0, 10, or 20 proposed trees. Use the same ranked site IDs and geometry in both views and show the change in illustrated crown area and the sites that account for it. Current weather provides context; it does not change the site ranking or predict the effects of planting.

## What the planner sees

Open the 500 × 500 m Afrikaanderplein pilot for a five-minute pitch. Show how a KNMI refresh updates an actual station reading, then choose **Baseline**, **10 trees**, or **20 trees**. In 2D, each proposed tree is a clickable dot at its stem location. In 3D, switch between stem markers (**Tree LoD0**) and simple green crowns on brown trunks (**Tree LoD1**), independently of the 3DBAG building LoD. The same site ID opens the same ranking reason and field checks in both views. Download the proposed trees as a separate CityJSON file.

Toggle **Buildings**, **Roads**, **Water**, **Mapped green ground**, **Existing municipal trees**, **Proposed trees**, and **KNMI stations**. Choose **None**, **Low green cover (50 m)**, or **Annual modelled NO₂ (1 km)** as the thematic fill. The other layers remain independently selectable. The 3D viewer opens in the existing buildings-only **Objects** view; return to **Planting sites** or **Layers & evidence** to resume the map with its previous settings. KNMI station pins appear in a small north-up locator with the pilot outline, using their actual locations outside the pilot.

## Placement proposal

Start with the **10-site field shortlist** and keep 20 as the expansion scenario. Extend the existing ranker to keep proposed stems at least **6 m** from recorded present municipal stems, in addition to the current **≥6 m** spacing between proposed stems, **>2 m** clearance from mapped exclusions, and **4 m** illustrative crown radius. Keep ranking by priority-weighted marginal crown area. Retain the roadside ventilation flag and record the nearest mapped existing stem distance.

A read-only check on 9 December found **475 present municipal trees** in the pilot and **587** in the 30 m buffered extract. Two old candidates fell inside the new clearance. Applying it left 306 of 334 previously eligible candidates and produced this provisional shortlist:

| Priority | Candidate | Why inspect it |
|---|---|---|
| Highest screening rank | `RD-93890-435355` (rank 1) | Highest remaining screening score (0.923); 8.36 m from a mapped stem; roadside ventilation review required. |
| First stop for a field visit away from the mapped road flag | `RD-94000-435345` (rank 7) | First ranked site without the flag; 22.13 m from a mapped stem. |

The trial yielded **0 / 502 / 1,001 m²** of illustrated crown area, rounded to the nearest square metre and deduplicated among proposed trees. None of the 20 trial crowns intersected the 665 checked 3DBAG footprints. The municipal feed is a point inventory; canopy extent and coverage, utilities, soil, permissions, and ventilation still need checking. Weather does not change the ranking.

## Approaches

| Approach | Trade-off |
|---|---|
| **Recommended: extend the existing SVG and Three.js views with an on-demand refresh through a small local server.** Save the latest successful observation for offline use and keep the July 2025 archive example. | Demonstrates the live link in the pitch. Refresh needs internet and an EDR key; switching scenarios and viewing the saved observations work offline. |
| Refresh the snapshot only before rebuilding both views. | Lowest setup cost and a useful fallback. A presenter cannot demonstrate the connection updating observations in place. |
| Replace the maps with Leaflet or another geospatial engine. | Useful for a future browseable citywide map. It would duplicate the current 3D and offline behaviour for this pilot. |

## Data contracts

- **Trees:** CityJSON 2.0 `SolitaryVegetationObject`, keyed by the CSV `site_id`, with a one-point `MultiPoint` at `lod: "0"` and painted trunk/crown `MultiSurface` at `lod: "1"`. RD New / NAP (`EPSG:7415`) and integer millimetre vertices. Use AHN4 DTM for stem-base elevation. Height **8.2 m** and crown diameter **8 m** are illustrative. The browser reuses the export geometry, placing stems on its flat map for display; the download preserves the AHN elevations.
- **Inventory:** Use trees marked `Aanwezig` from the Municipality of Rotterdam [Bomen service](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0). Keep points inside the 30 m buffer for screening; clip only the display. The [public data catalogue](https://data.overheid.nl/dataset/6098-bomen-rotterdam) marks Bomen Rotterdam public domain and lists older WMS URLs. Confirm reuse terms for the REST distribution before publishing its raw extract. The crown field lacks verified measurement conventions; do not turn it into canopy polygons.
- **Weather:** Query Rotterdam Airport (`0-20000-0-06344`) and Rotterdam Geulhaven (`0-20000-0-06343`) through the authenticated [KNMI EDR API](https://developer.dataplatform.knmi.nl/edr-api). Display station identity, observation time in Rotterdam local time, air temperature (`ta`, °C), wind speed (`ff`, m/s) and direction (`dd`, degrees from). Expect different field availability at each station. Label the snapshot and its age; present missing values explicitly and retain the independent 36.0 °C July 2025 archive record.
- **Evidence:** Maintain separate meanings for station weather, mapped green cover, annual modelled NO₂, ambient CO₂ and the published SimStadt energy result. A station pin or wind reading is point context. The SimStadt values apply to a separate planting layout.

## Research and code to reuse

| Project | Reuse |
|---|---|
| [Group 5 ranker](../../src/rank_trees.py) and [viewer](../../src/viewer/scene.js) | Reuse deterministic eligibility, overlap-aware scoring, click picking, and the existing 3D ground and camera code. |
| [CityJSON Ninja](https://github.com/cityjson/ninja), [CityJSON Three.js loader](https://github.com/cityjson/cityjson-threejs-loader) and [Three.js](https://github.com/mrdoob/three.js) | Keep the current building pipeline. Use separate Three.js groups and per-tree picking for the proposed layer, avoiding coupling to building LoD. |
| [CityJSON vegetation specification](https://www.cityjson.org/specs/2.0.2/#solitaryvegetationobject), [cjval](https://github.com/cityjson/cjval), [PDOK AHN WCS](https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities) | Use the standard vegetation type and validate the exchange file. An AHN4 `dtm_05m` request returned a 1,000 × 1,000 GeoTIFF with ground elevations for all 20 trial placements, ranging from 0.55 to 6.32 m NAP. |
| [KNMI’s Python example](https://developer.dataplatform.knmi.nl/edr-api), [NL Weather’s `edr.py`](https://github.com/PaulVanSchayck/ha-nl-weather/blob/main/custom_components/nl_weather/KNMI/edr.py), [KNMI `covjson-pydantic`](https://github.com/KNMI/covjson-pydantic) | Adapt the location query and time-window pattern; use the CoverageJSON models and fixtures as parsing references. No Home Assistant dependency. The [current collection](https://english.knmidata.nl/latest/news/2025/07/03/edr-api-new-10-minute-in-situ-meteorological-observations-collection) wraps even single-station responses in a `CoverageCollection`. |
| [Leaflet](https://github.com/Leaflet/Leaflet) [Layers Control](https://leafletjs.com/examples/layers-control/) | Reuse the interaction pattern: independent overlay checkboxes and one thematic-fill selector. Keep the existing inline SVG for offline 2D. |

## Acceptance criteria

| ID | The team can demonstrate |
|---|---|
| AC-1 · Baseline | Open the pilot in 2D and 3D. Inspect a real building by BAG ID in 3D. Both views show the source and capture or retrieval date of the building and municipal-tree snapshots. Switching the tree budget leaves baseline objects and source dates unchanged. |
| AC-2 · Placement | Rebuild from the same inputs and get the same ranks and site IDs. A candidate at 5.99 m from a present tree is excluded, one at 6.00 m is allowed, and a present tree outside the display boundary can still constrain an inside site. Known exclusions retain the >2 m rule. Missing inventory is labelled unassessed; a truncated inventory must fail validation. |
| AC-3 · Scenarios | On the pinned pitch dataset, 0, 10 and 20 show those numbers of proposed stems. The 10 are the first 10 of the 20. Both viewers agree on IDs, coordinates, flags, and rounded illustrated crown area. Overlap between proposed crowns is counted once. The figures from the research trial are comparison values for that snapshot only. |
| AC-4 · LoD and selection | Select a 2D dot or 3D point/shape and get the same site ID, reason and field checks. Hide its layer or reduce the budget and it can no longer be picked. Changing tree LoD leaves the selected building LoD unchanged. The tree download passes `cjval`, matches the CSV positions, and uses the sampled NAP stem elevations. |
| AC-5 · Evidence | Toggle the context layers independently. Switch between the 50 m low-green-cover fill and 1 km modelled annual NO₂ fill; each shows its own legend and units. Station pins, ambient CO₂ status and the published SimStadt reference keep their distinct labels and scope. Opening the reference does not reset map state. |
| AC-6 · KNMI | In connected mode, use a registered key to refresh Rotterdam Airport and Geulhaven observations. A newer reading updates the station without resetting camera, selection, visible layers or budget; opening the other view shows the same saved snapshot. If no reading is newer, keep its observation time. Display missing fields explicitly; label a reading older than 60 minutes as stale. An unauthorized, empty or failed refresh leaves the last valid snapshot and historical reference available. Until an authenticated smoke test passes, report the connected mode as unverified. |
| AC-7 · Offline | Disconnect the network and open both HTML files from disk. Complete the scenario walkthrough using a dated station snapshot or the historical archive example. Disable WebGL and reach the 2D briefing. Neither HTML contains the KNMI key or needs a network request. |
