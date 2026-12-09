# Citywide Air and Tree Triage: APIs and datasets

Status: Working reference, 9 December 2026. This page covers the saved Afrikaanderplein pilot and the agreed citywide scope. An **agreed** source is named in the citywide specification. It is not proof that the integration is finished or verified.

Related pages: [[Citywide Air and Tree Triage Specification]] · [[Citywide Air and Tree Triage Implementation Plan]] · [[Citywide Air and Tree Triage Weather Layers]] · [[Citywide Air and Tree Triage Overview]]

## How to read the status

| Status | Meaning |
|---|---|
| **In use** | Used by the saved pilot, its generated files, or a recorded trial. |
| **Agreed** | Part of the citywide specification. Implementation, access, or verification may still be pending. |
| **Optional** | A fallback or later addition. Not required for the first citywide release. |
| **Reference only** | Used as evidence or comparison. Not loaded as a live input. |
| **Open** | No source or decision has been agreed yet. |

## Source register

| Source | What it provides | Status | Access, scope and caveats |
|---|---|---|---|
| **PDOK BGT OGC API** | Buildings, roads, water, green ground and other surface classes. | **In use** | [API](https://api.pdok.nl/kadaster/bgt/ogc/v1). Pilot snapshot retrieved 8 December 2026, 22:09 UTC. Uses `pand`, `begroeidterreindeel`, `wegdeel`, `waterdeel`, `ondersteunendwegdeel`, `ondersteunendwaterdeel` and `onbegroeidterreindeel`. BGT is CC0 1.0. The ranker uses BGT exclusions and plantable ground. |
| **3DBAG Data API** | 3D building geometry at LoD0, LoD1.2, LoD1.3 and LoD2.2, semantic surfaces and selected BAG attributes. | **In use** (pilot extract) and **agreed** (citywide) | [Collection](https://api.3dbag.nl/collections/pand), [items endpoint](https://api.3dbag.nl/collections/pand/items). The pilot extract has 665 buildings and uses EPSG:7415 / NAP. 3DBAG data is CC BY 4.0. The citywide viewer will stream 3D Tiles. |
| **PDOK CBS Wijk- en Buurtkaart 2025** | Neighbourhood boundary used as a containment check. | **In use** (pilot check) | [API](https://api.pdok.nl/cbs/wijken-en-buurten-2025/ogc/v1). Pilot query uses `buurtnaam = 'Afrikaanderwijk'` and `gemeentecode = 'GM0599'`. The 500 × 500 m study square is a project boundary inside CBS neighbourhood `BU05991086`, not the whole neighbourhood. CC BY 4.0. |
| **RIVM GCN NO₂ 2025** | Modelled annual mean NO₂ background. | **In use** (pilot) | [Download](https://data.rivm.nl/data/gcn/conc_NO2_2025.zip), release 1.0, production 2602, published 13 March 2026. Annual mean in µg/m³, RD New, native 1 km cells. Public domain according to the [catalogue](https://data.overheid.nl/en/dataset/64ecb0cb-486a-45b7-94c0-ea89ac50c80f). The pilot range across four intersecting cells is 20.27–24.15 µg/m³. This is modelled background, not roadside concentration or a legal compliance assessment. |
| **KNMI hourly observations** | Station temperature and wind for the saved pilot. | **In use** (pilot) | [Station 344 archive](https://cdn.knmi.nl/knmi/map/page/klimatologie/gegevens/uurgegevens/uurgeg_344_2021-2030.zip). Rotterdam Airport, 1 July 2025, 16:00 CEST: 36.0 °C at 1.5 m and wind from 170° at 4.0 m/s. A point observation, not a neighbourhood temperature surface. KNMI data is CC0 unless otherwise stated. |
| **KNMI EDR API** | Near-real-time station temperature, wind speed, wind direction and observation time for the connected citywide mode. | **Agreed, unverified** | [API documentation](https://developer.dataplatform.knmi.nl/edr-api). Planned collection: `10-minute-in-situ-meteorological-observations`. Stations: `0-20000-0-06344` (Rotterdam Airport) and `0-20000-0-06343` (Geulhaven). Parameters: `ta`, `ff`, `dd`. Requires a registered key in the `Authorization` header. A request without credentials returned HTTP 401. An authenticated smoke test is still needed. Store the key in the environment only. |
| **Rotterdam Bomen ArcGIS REST** | Present municipal tree stems and status for clearance checks. | **In use** (read-only trial) and **agreed** (citywide) | [Service](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0). Query `/0/query` with `where=AANWEZIGHEID = 'Aanwezig'` and an RD New envelope. The read-only trial on 9 December found 475 present stems inside the pilot and 587 in the 30 m buffered extract. Check reuse terms before publishing a point extract. A missing or restricted inventory is not an empty inventory. |
| **Amsterdam Bomen WFS** | Present municipal tree stems for the Amsterdam adapter. | **Agreed, probe only** | [WFS](https://api.data.amsterdam.nl/v1/wfs/bomen/v2). A bounded public `app:stamgegevens` query returned a point. `app:groeiplaatsboom` required access in the probe. Confirm which records represent present stems, the reuse terms, and the shared stem format before release. |
| **AHN WCS via PDOK** | Ground elevation for stem placement and tree export. | **Agreed, sample verified** | [WCS capabilities](https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities). Use AHN4 `dtm_05m`. A pilot request returned a 1,000 × 1,000 GeoTIFF. Stem elevations for the 20 trial placements ranged from 0.55 to 6.32 m NAP. AHN is CC0 1.0. The tree export uses EPSG:7415. |
| **Open-Meteo forecast API** | Hourly 10 m wind speed, wind direction and cloud cover for the planned map layers. | **Agreed, request verified** | [API](https://api.open-meteo.com/v1/forecast) with `models=knmi_harmonie_arome_netherlands`. The Dutch HARMONIE model uses a 2 km grid. The public request returned hourly values at the pilot centre and a second location. Free use is for non-commercial purposes, with CC BY 4.0 data and attribution. Forecasts do not change the ranking. |
| **3DBAG web services and 3D Tiles** | Citywide building streaming for the integrated 3DBAG Viewer. | **Agreed, planned** | [3DBAG delivery documentation](https://docs.3dbag.nl/en/delivery/webservices/). Use 3D Tiles for browsing and the building data API for a bounded analysis extract. The viewer and `vimoc` code are GPL-3.0. 3DBAG data attribution is separate (CC BY 4.0). |
| **Luchtmeetnet API** | Measured station pollutant data where coverage allows. | **Optional** | [API documentation](https://api-docs.luchtmeetnet.nl/). Keep it separate from RIVM modelled background. It is not required for the first release. |
| **4TU heat vulnerability dataset** | Modelled urban heat-island maximum and sky-view factor at 5 m. | **Optional, not used** | [DOI](https://doi.org/10.4121/0159bc0e-3ab9-42b6-8b12-ad3b2294face.v1). Selected summer 2023 conditions, coverage stated for 99 municipalities, reported validation RMSE 1.29 K. Archive is about 4.5 GB and has not been downloaded. Licence is CC BY-SA 4.0. The citywide heat layer remains an open decision. |
| **DigiTwins4PEDs Rotterdam dataset** | Prepared CityGML, weather, simulation outputs and 3D Tiles for Rotterdam. | **Reference only** | [DOI](https://doi.org/10.4121/47929d5e-1443-4843-aa0a-12aea4f708a1.v1). About 1.46 GB, CC BY 4.0. The landing page and README were verified. The archive was not downloaded or tested. The pilot uses 3DBAG and BGT instead. |
| **SimStadt reference case** | Published building-energy comparison for a separate planting layout. | **Reference only** | [Rahmawati et al. (2026), Tables 6–7](https://doi.org/10.5194/isprs-archives-XLIX-B4-2026-513-2026). The intervention adds 1,405 trees in a neighbourhood-wide model. Cooling 6,207 → 6,019 MWh/year, heating 29,857 → 30,053 MWh/year. These figures do not describe the pilot's 10 or 20 trees. |
| **Planting and maintenance rates** | Cost and upkeep estimates for the scenario matrix. | **Open** | No source or cost period has been agreed. Use dated local rates or quotes, state what is included, and use the same period across scenarios. A missing estimate is not zero. |

## Saved pilot files

The offline demo runs from these files in `data/pilot/`. It needs no network and no API key.

| File | Source and version | Role | Caveat |
|---|---|---|---|
| `buildings.city.json.gz` | 3DBAG, retrieved 8 December 2026 | 665 buildings with LoD0, LoD1.2, LoD1.3 and LoD2.2, semantic surfaces and selected BAG attributes | EPSG:7415 / NAP. The viewer's ground is a flat map for orientation. Tree crowns and heights are illustrative. |
| `pilot.gpkg` | BGT, CBS and RIVM inputs, prepared 8 December 2026 | Display layers, exclusions, 50 m heat cells and clipped NO₂ cells | EPSG:28992. The ranker uses BGT map classes and a 30 m acquisition margin for background exclusions. |
| `no2.tif` | RIVM GCN NO₂ 2025, release 1.0 | Native 1 km grid subset, unchanged in values and alignment | Do not resample it to 5 m and claim new information. |
| `pilot-boundary.geojson` | Project boundary | 500 × 500 m study square, bounds `93700,434900,94200,435400` in RD New | Inside CBS neighbourhood `BU05991086`, not the whole neighbourhood. |
| `evidence.json` | Compiled display values | The 36.0 °C station reading, RIVM NO₂ range and SimStadt summary | Each value keeps its own source, scope and units. |
| `scenario.md` | Rahmawati et al. (2026) | Published SimStadt reference results | A separate planting layout, not a new simulation of these trees. |
| `proposed_trees.csv` | Ranker output | 20 ranked sites with `x_rd`, `y_rd`, crown area and nearest stem distance | Deterministic. Crowns are illustrative, not measured canopy. |
| `briefing.html` and `viewer.html` | Generated from the files above | Offline 2D briefing and 3D viewer | No network request and no embedded KNMI key. |
| `baseline.png` and `proposal.png` | Screenshots of the saved demo | Baseline and 20-tree views for the pitch | Archive snapshots, not live outputs. |

## Agreed data contracts

### Area and geometry

- Exchange areas as WGS84 GeoJSON so the browser can draw and import them.
- Compute distances and areas in RD New (`EPSG:28992`).
- Store the city, selected geometry and data versions with each analysis.
- Use EPSG:7415 for the tree CityJSON export, with AHN ground elevations in metres NAP.
- A selection that is invalid, outside the city, or too large must return a clear message. Do not analyse a truncated boundary.

### Existing trees

- Use one shared stem record: city, source, ID, coordinates and retrieval date.
- Rotterdam and Amsterdam each need their own adapter. Their source schemas and present-stem semantics differ.
- A missing or restricted inventory is not an empty inventory. Withhold the shortlist and tree export when required screening data are incomplete.
- Apply at least 6 m clearance from recorded present stems. A trial candidate at 5.99 m is excluded; one at 6.00 m is allowed.
- Keep the roadside ventilation flag even when a site ranks highly.

### Proposed tree export

- Use CityJSON 2.0 `SolitaryVegetationObject`, keyed by the CSV `site_id`.
- LoD0 is a one-point `MultiPoint` at the stem base.
- LoD1 is a painted trunk and crown `MultiSurface`.
- Use integer millimetre vertices in EPSG:7415.
- Sample stem-base elevation from AHN4 DTM. Do not turn a missing elevation into zero NAP.
- Current illustrative dimensions: 8.2 m height and 8 m crown diameter. Record them as assumptions, not measurements.
- Validate the export with `cjval` before publishing it.

### Evidence layers

- **Heat evidence:** the pilot uses 50 m low green cover, `1 - mapped green area / mapped land area`, excluding water. It is a relative screening input, not a temperature, shade or canopy map. The citywide heat dataset is still an open decision.
- **Annual NO₂:** RIVM GCN at its native 1 km cells. It can influence area priority, but it cannot distinguish sites within one cell or show that added trees will improve air quality.
- **Station weather:** KNMI EDR readings are point observations. Label the station, observation time and units. Treat a reading older than 60 minutes as stale.
- **Wind and cloud:** Open-Meteo HARMONIE at 2 km. These are context layers and do not change the ranking.
- **SimStadt:** a published comparison for a separate layout. Keep it separate from the recommendation map and from outdoor temperature claims.

### Costs

- No cost source is agreed yet.
- Record the rate date, maintenance interval, cost period and what the estimate includes.
- Use the same period across baseline, 10-tree and 20-tree scenarios.
- Show **Estimate unavailable** when comparable data are missing. Never show zero for missing data.

## What feeds the ranking

| Input | Hard constraint | Priority score | Display | Note |
|---|---|---|---|---|
| BGT plantable ground, roads, water and buildings | Yes | No | Yes | Exclusions use a >2 m clearance from mapped surfaces. |
| Municipal tree inventory | Yes | No | Yes | At least 6 m from present stems and between proposed stems. |
| Low green cover at 50 m | No | Yes | Yes | Pilot heat-screening proxy. Citywide heat input is open. |
| RIVM GCN annual NO₂ | No | Yes | Yes | 1 km background; area priority only. |
| Marginal crown area | No | Yes | Yes | Overlapping crowns are counted once. |
| 3DBAG buildings | No | No | Yes | 3D context and shade geometry. The pilot ranker uses BGT exclusions. |
| AHN4 DTM | No | No | Yes | Stem-base elevation for the tree export. |
| KNMI station observations | No | No | Yes | Context only. Weather does not change the order. |
| Open-Meteo wind and cloud | No | No | Yes | Context only. |
| Planting and maintenance rates | No | Open | Yes | Scenario matrix only until the team decides otherwise. |
| SimStadt reference | No | No | Yes | Separate published evidence. |
| 4TU heat vulnerability | No | Optional | Optional | Not downloaded or adopted. |

Ranking is deterministic. Repeating a run on the same boundary and data versions returns the same list. The 10-tree scenario uses the first 10 sites of the 20-tree list.

## Open items and explicit exclusions

### Open items

- Choose the citywide heat dataset and its coverage rules.
- Decide how heat and NO₂ weights combine, and record the weights before comparing cities.
- Verify Rotterdam and Amsterdam tree reuse terms and present-stem semantics.
- Complete an authenticated KNMI EDR smoke test.
- Confirm Luchtmeetnet coverage if measured pollutants are added.
- Decide whether the 4TU heat dataset is suitable despite its size and date limits.
- Agree planting and maintenance cost sources, dates and periods.
- Fix the default date and time for the shade simulation.
- Verify the proposed-tree CityJSON on a real non-pilot area.

### Not supported or not agreed

- Ambient CO₂ concentration. It is not measured or modelled in the pilot.
- Street-level pollution or dispersion modelling. No CFD or atmospheric dispersion model is part of the release.
- A guaranteed temperature drop, pollution removal or CO₂ reduction per tree.
- Live sensor assimilation. KNMI refresh replaces a dated snapshot; it is not a continuous sensor feed.
- BAG-Plus coverage for Rotterdam. It is not assumed.
- Trained machine learning. The current design uses a deterministic, inspectable ranker.
- Treating satellite surface temperature as air temperature.
- Treating the 1 km RIVM grid as site-level evidence.

## Licences and attribution

| Source | Licence | Attribution or condition |
|---|---|---|
| BGT | CC0 1.0 | Kadaster / PDOK. |
| CBS Wijk- en Buurtkaart 2025 | CC BY 4.0 | CBS / PDOK. |
| 3DBAG data | CC BY 4.0 | 3DBAG by TU Delft and 3DGI. |
| 3DBAG Viewer and `vimoc` code | GPL-3.0 | Check distribution obligations before adapting or self-hosting. |
| RIVM GCN | Public domain per catalogue | RIVM GCN 2025, release 1.0. |
| KNMI observations | CC0 unless otherwise stated | KNMI station 344; KNMI does not endorse this work. |
| AHN | CC0 1.0 | Rijkswaterstaat / PDOK. |
| Open-Meteo | CC BY 4.0 | Free tier is for non-commercial use; show attribution. |
| Rotterdam Bomen | To verify | Confirm reuse terms before publishing an extract. |
| Amsterdam Bomen WFS | To verify | Confirm reuse terms and access conditions. |
| 4TU heat vulnerability | CC BY-SA 4.0 | Not downloaded; paper licence may differ. |
| DigiTwins4PEDs Rotterdam | CC BY 4.0 | Reference dataset; archive not downloaded. |
| SimStadt reference | Cite the paper | Rahmawati et al. (2026), Tables 6–7. |
| CityJSON Ninja and Three.js | Included in viewer Help | Software licences are recorded in the viewer. |

## Source links used by the pilot

- BGT rebuild instructions and collection list: [data/pilot/sources.md](../../data/pilot/sources.md)
- SimStadt reference table: [data/pilot/scenario.md](../../data/pilot/scenario.md)
- Pilot evidence summary: [data/pilot/evidence.json](../../data/pilot/evidence.json)
- Citywide scope and acceptance criteria: [[Citywide Air and Tree Triage Specification]]
- Weather layer design: [[Citywide Air and Tree Triage Weather Layers]]
