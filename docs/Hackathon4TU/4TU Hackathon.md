# 4TU Hackathon — Air, Heat, and Urban Tree Modeling

Working notes for **Citywide Air and Tree Triage**, the Rotterdam and Amsterdam digital twin. The saved Afrikaanderplein demo and its sources are in [offline viewer PR #1](https://github.com/GiulianaParisi1999/Group5/pull/1).

## Project context and evidence

Start with the [[Citywide Air and Tree Triage Specification|current specification]] for requirements and the [[Citywide Air and Tree Triage Implementation Plan|implementation plan]] for proposed work. Use the repository code, saved data and test results to establish what is already working.

| Status | What we can say |
|---|---|
| Offline prototype | On the viewer branch, `data/pilot/viewer.html` and `data/pilot/briefing.html` are the saved offline Afrikaanderplein demo. The 3DBAG extract contains 665 buildings and 665 building parts. The saved shortlist has 20 sites, starting with `RD-93720-435145`. |
| Research checks | The municipal-tree screening trial produced a revised shortlist and different crown-area totals. These are trial figures, separate from the checked-in CSV. Bounded Amsterdam and weather API requests returned sample data; those checks do not establish full coverage or a working citywide pipeline. |
| Planned | Integrated city browsing and runtime area selection, heat and pollution ranking, wind and cloud controls, station refresh, and tree CityJSON export. The scenario matrix compares modelled shade and field checks and introduces rows for future planting and maintenance estimates. |
| Environmental evidence | KNMI readings are observations, forecast wind/cloud are model outputs, and annual NO₂ is modelled background. Illustrated crown area is a geometric metric. The published SimStadt result describes another planting layout. |

This project folder is shared between the repository and the local Obsidian vault. Edit either view of a note; both paths point to the same Markdown file.

## Implementation plan

**Goal: autonomous air and tree-planting triage for Rotterdam and Amsterdam.** The planner selects an area in the integrated 3DBAG Viewer, sees why heat and pollution gave sites priority, then compares shade and field checks before deciding where to inspect first.

Afrikaanderplein is the saved demo dataset. The first online milestone uses a new area in Rotterdam; the two-city release also verifies the workflow in Amsterdam.

[[Citywide Air and Tree Triage Overview#Software diagrams|Software diagrams: functional blocks, data flow and system overview]]

[[Citywide Air and Tree Triage Specification|Citywide specification]] · [[Citywide Air and Tree Triage Implementation Plan|Implementation checklist]]

[[Citywide Air and Tree Triage Implementation Plan#3DBAG Viewer integration|3DBAG Viewer integration]] is part of the citywide design. The existing offline briefing remains the fallback for the saved demo.

[[Citywide Air and Tree Triage Weather Layers|Wind and cloud controls that follow the camera]].

> [!note]- View the plan here
> ![[Citywide Air and Tree Triage Implementation Plan]]

---

## 1. Current Pilot Baseline (Afrikaanderwijk)

- **Extent:** 500 × 500 m around Afrikaanderplein (`EPSG:28992`: `93700,434900,94200,435400`).
- **Current inputs (`src/prepare_pilot.py`, `src/rank_trees.py`):**
  - `heat_cells`: 50 m low-green-cover proxy (`1 − mapped green land / mapped land`, water excluded; 60 of 100 cells scored).
  - `no2_cells`: RIVM GCN 2025 modelled annual-mean background NO₂ at native 1 km resolution (`20.27–24.15 µg/m³`).
  - Weather: single KNMI station observation (Rotterdam Airport #344, 1 July 2025 16:00 CEST, `36.0 °C`, wind `170°` at `4.0 m/s`).
  - `buildings`: BGT footprints (`bag_pnd`) for ranking + 3DBAG (`EPSG:7415`, 665 buildings and 665 building parts across LoD0, LoD1.2, LoD1.3 and LoD2.2) in the 3D viewer.
  - Known gaps: `canopy` absent (existing canopy not assessed), `near_sensitive = 0` (sensitive buildings unmapped), `near_road` is a binary 30 m carriageway flag without traffic or canyon geometry, and ambient CO₂ is unmeasured.

---

## 2. Improving Spatial Resolution & Connecting APIs/Datasets

To bring spatial resolution down from `1 km` / `50 m` to `0.5–10 m` (building, tree, and street-canyon scale) and enrich the UI (`data/pilot/viewer.html`, `data/pilot/briefing.html`):

| Target gap | Source / API | Resolution & format | Endpoint / access |
| --- | --- | --- | --- |
| **Existing municipal tree stems** | Municipality of Rotterdam **Stadsbeheer Bomen** (`EPSG:28992`) | Individual tree points + attributes (JSON, GeoJSON, PBF, WFS) | `https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer` (`/0/query?f=geojson`), `FeatureServer`, and WFS `.../Bomen/MapServer/WFSServer?request=getCapabilities&service=WFS` |
| **Canopy height & cover** | **PDOK AHN** (DTM/DSM) + **RIVM Bomenkaart / Groenkaart** | AHN: **0.5 m** (`DSM − DTM` height model); Bomenkaart: **10 m** (trees $\ge 2.5\text{ m}$) | AHN WCS: `https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&request=GetCapabilities`; Bomenkaart GeoTIFFs via RIVMdata / Atlas Natuurlijk Kapitaal |
| **Street-level heat stress** | **Klimaateffectatlas** (`Gevoelstemperatuur` PET, UHI) + **4TU Heat Vulnerability** | Klimaateffectatlas PET: **1–2 m** summer afternoon °C (CC BY 4.0); 4TU: **5 m** UHI max & Sky View Factor (RMSE `1.29 K`, CC BY-SA 4.0) | ArcGIS Online / Esri Levende Atlas REST, WMS, or GeoPackage/GeoTIFF download at `klimaateffectatlas.nl`; 4TU DOI `10.4121/0159bc0e-3ab9-42b6-8b12-ad3b2294face.v1` |
| **Local air quality** | **Luchtmeetnet Open API** + **RIVM Samen Meten** + **CIMLK** | Official stations (hourly NO₂, PM10, PM2.5), citizen sensors (OGC SensorThings v1.0), road receptor points | `https://api.luchtmeetnet.nl/open_api/measurements?plaats=Rotterdam&component=NO2`; `https://api-samenmeten.rivm.nl/v1.0/Things`; bulk receptor exports at `cimlk.nl` (*Downloaden*) |
| **Sensitive building uses** (`near_sensitive`) | **PDOK BAG OGC API v2** | Building / unit level (`gebruiksdoel`: school, healthcare, childcare) | `https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject/items` and `/collections/pand/items` (links via `bag_pnd`) |
| **Traffic intensity** | **NDW Open Data** | Road-segment traffic intensity & speeds | `opendata.ndw.nu` / Dexter |
| **Urban weather & surface temp** | **KNMI Data Platform / WOW-NL** + **Landsat 8/9 TIRS** | Hyperlocal station/crowdsourced temperature; **30 m** satellite LST | `dataplatform.knmi.nl`, `wow.knmi.nl` (`wow.meteo.be` protocols), Copernicus Data Space Ecosystem STAC API |

### Simulation & UI Upgrade Options

- **Microclimate raster modeling (`solweig` / `umep-solweig` on PyPI, QGIS UMEP):** Computes 0.5–2 m **Mean Radiant Temperature ($T_{mrt}$)**, shadow masks, **PET**, and **UTCI** from building DSM + AHN DTM + Canopy DSM + KNMI weather. Allows running *before vs. after* adding the 10 or 20 proposed 4 m crowns.
- **Thermal comfort indices (`pythermalcomfort` on PyPI):** Vectorized Python `pet_steady` and `utci` calculations.
- **Browser 3D shadow simulation (Three.js):** Add a time-of-day solar slider (e.g., 12:00–18:00 on 1 July) with Three.js shadow maps in `src/viewer/scene.js` using the existing 3DBAG LoD2.2 mesh and proposed tree markers.
- **Additional UI layers:** Existing Rotterdam `Bomen` vs. proposed crowns (visualizing zero overlap), 1–2 m PET / $\Delta T_{mrt}$ heatmap, BAG `gebruiksdoel` sensitive-use highlights + 50 m rings, Luchtmeetnet / Samen Meten / WOW-NL sensor pins, street-canyon `H/W` ratio + NDW traffic corridors, and a validation confidence summary.

---

## 3. Testing & Validating Data-Driven Decisions (Percentage Metrics)

Validate **environmental estimates** and **budgeted site ranking** separately so screening proxies are never confused with physical measurements:

1. **Environmental Layer Accuracy (Predicted vs. Independent Ground Truth)**
   - **Spatial Block Cross-Validation (`BlockCV` / station holdout):** Standard random $k$-fold CV overestimates accuracy due to spatial autocorrelation; hold out spatial blocks or monitoring stations (e.g., Luchtmeetnet / Samen Meten sensors for NO₂; Klimaateffectatlas 1–2 m PET or Landsat LST for heat).
   - **Metrics:**
     - **MAPE / sMAPE (%):** $\frac{100\%}{n} \sum \frac{|y_i - \hat{y}_i|}{|y_i|}$ for concentration or temperature error in %.
     - **NRMSE (%):** $\text{RMSE} / (\max(y) - \min(y)) \times 100\%$ (or divided by mean).
     - **Spearman rank correlation ($\rho$):** Checks whether the screening priority orders locations the same way as high-resolution PET/UHI observations.
2. **Decision / Ranking Accuracy (Tree-Placement Quality)**
   - **Top-$K$ heat-priority check ($K = 10, 20$):** Share of ranked sites in top-decile heat-stress zones from an independent reference layer. Check existing-stem spacing against `Bomen` and crown overlap separately where reliable canopy mapping exists.
   - **Baseline Uplift (%):** % improvement in effective cooling/shaded area (e.g., $\Delta T_{mrt}$ or PET-weighted area) compared against (a) random eligible sites across $N$ seeds and (b) naive greedy ranking without spacing/canopy deduplication.
   - **Monte Carlo Rank Stability (%):** Perturb score weights (`heat_priority`, `near_sensitive`) by $\pm 20\%$ across 1,000 runs and measure Top-10 / Top-20 Jaccard overlap %.
   - **Field feasibility (%):** Share of inspected suggestions that pass the existing-tree, soil, utility, permission and ventilation checks.

---

## 4. MATLAB & Physics Models: How Trees Affect Pollution, Airflow, Temperature, and Shade

### 4.1 MATLAB Models & Tooling

- **Urban Tethys-Chloris (UT&C)** (`NaikaMeili/UTC_ModelCode` on GitHub / Zenodo):
  - A mechanistic urban ecohydrological model written primarily in **MATLAB**.
  - Couples an urban canyon geometry (walls, streets, roofs) with explicit biophysical representations of **urban trees, ground vegetation, and green roofs** (plus **UT&C-BEM** for indoor building cooling/dehumidification energy).
  - Solves coupled surface energy and water balances to compute **2 m air temperature**, humidity, surface temperatures, and root-zone soil moisture; captures radiation obstruction / Sky View Factor shading and photosynthesis-coupled stomatal transpiration.
- **Custom MATLAB Street-Canyon Solvers & Workflows:**
  - **MATLAB PDE Toolbox / custom finite-difference or finite-volume scripts:** Prototype 2D/3D coupled porous-medium drag + advection-diffusion-deposition and surface energy-balance equations across canyon aspect ratios ($H/W$).
  - **CFDTool (MATLAB toolbox):** Runs OpenFOAM-backed fluid dynamics and heat transfer inside MATLAB.
  - **Surrogate modeling & optimization:** Use Statistics/ML Toolboxes (e.g., Gaussian Process Regression) trained on ENVI-met or OpenFOAM runs, paired with Optimization Toolbox (`fmincon`, `particleswarm`) to optimize tree spacing and Leaf Area Index (LAI).
  - **Post-processing high-fidelity CFD:** Standard 3D coupled runs use **OpenFOAM** (`urbanMicroclimateFoam`), **ANSYS Fluent**, or **MUNICH / Code_Saturne** with porous tree zones, exporting fields to MATLAB for pedestrian-level exposure and validation statistics.

### 4.2 How Trees Influence Air Pollution (Dispersion vs. Deposition)

Inside a street canyon, incoming wind over roofs normally drives a recirculation vortex that dilutes and purges vehicle emissions. Trees alter pollutant concentrations ($\text{NO}_x$, $\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{CO}$) through two competing mechanisms:

1. **Aerodynamic Drag & Flow Obstruction (Dispersion Penalty):**
   - In RANS ($k-\epsilon$) CFD models, tree crowns act as a porous medium exerting an aerodynamic drag momentum sink:
     $$F_{u_i} = -\rho\, C_d\, LAD\, |\mathbf{u}|\, u_i$$
     where $\rho$ is air density ($\text{kg/m}^3$), $C_d$ is the vegetation drag coefficient ($\approx 0.2\text{--}0.3$), $LAD$ is Leaf Area Density ($\text{m}^2/\text{m}^3$), and $\mathbf{u}$ is local air velocity.
   - Dense canopies dampen in-canyon wind velocity and turbulent kinetic energy (TKE), weaken the purging vortex, and can trap ground-level traffic emissions in the pedestrian breathing zone or deflect plumes toward sidewalks and building facades.
2. **Dry Deposition (Removal Sink):**
   - Leaf surfaces remove particles via impaction, interception, and sedimentation (plus minor stomatal uptake of gases), modelled as a sink $S_{dep}$ in the convection-diffusion transport equation:
     $$\frac{\partial (\bar{u}_i \bar{C})}{\partial x_i} = \frac{\partial}{\partial x_i}\left[\left(D + \frac{\nu_t}{\sigma_c}\right)\frac{\partial \bar{C}}{\partial x_i}\right] + S_C - S_{dep}$$
     where $\bar{C}$ is mean concentration, $\nu_t$ is turbulent eddy viscosity, $\sigma_c$ is the turbulent Schmidt number ($0.7\text{--}0.9$), and $S_C$ is the traffic line-source emission.

- **Risk to check:** In narrow, traffic-heavy street canyons, reduced ventilation can outweigh deposition benefits. See [RIVM's vegetation review](https://www.rivm.nl/publicaties/effect-van-vegetatie-op-luchtkwaliteit-update-2011).
- **Design mitigations:** High trunk clearance (keeping the under-canopy pedestrian corridor open), low-to-moderate crown porosity ($LAD$), intermittent tree spacing rather than a continuous canopy lid, asymmetric placement (windward vs. leeward depending on prevailing wind), or elevated/rooftop vegetation that enhances vertical mixing without choking street airflow.

### 4.3 How Trees Influence Airflow & Street Cooling (Shade + Evapotranspiration + Wind)

1. **Radiative Shading (Primary Daytime Cooling Effect):**
   - Tree crowns intercept direct shortwave solar radiation ($K^\downarrow$) and alter longwave radiative exchange ($L^\downarrow$) and Sky View Factor (SVF).
   - Blocking sunlight keeps asphalt, paving, and facades cooler ($T_s$), reducing sensible heat storage and emission into canyon air while sharply lowering **Mean Radiant Temperature ($T_{mrt}$)** and human thermal stress indices (**PET**, **UTCI**).
2. **Evapotranspiration / Latent Cooling ($LE$):**
   - Leaf net radiation is partitioned between sensible heat and latent heat via transpiration:
     $$R_{n,\text{leaf}} = H_{\text{leaf}} + LE_{\text{leaf}}$$
   - Controlled by vapor pressure deficit (VPD), photosynthetically active radiation (PAR), soil moisture, stomatal resistance ($r_s$), and aerodynamic resistance ($r_a$), transpiration converts sensible heat into water vapor, creating a localized cooling sink below and downwind of the crown.
   - *Limitation:* In deep, poorly ventilated canyons, stagnant air combined with higher humidity from transpiration can partially offset comfort gains unless airflow purges the humid air mass.
3. **Airflow & Ventilation Trade-off:**
   - Because crown drag ($F_{u_i}$) slows street-level wind speeds, dense continuous canopies can reduce convective cooling of warm surfaces and trap heat beneath the canopy at night.
   - Optimal street cooling pairs **overhead solar shading** with **clear under-canopy airflow paths** aligned with canyon geometry ($H/W$) and prevailing winds.

### 4.4 Urban pollution sources and mitigations

[[Citywide Air and Tree Triage Pollution Sources]] holds the full breakdown and diagrams.

| Topic | Summary for Rotterdam and Afrikaanderwijk |
| --- | --- |
| Main pollutants | $\text{NO}_2$ (road traffic, shipping, Rijnmond port industry), $\text{PM}_{2.5}$ and $\text{PM}_{10}$ (more than 85% regional mass including $\text{NH}_3$ aerosols, plus wood heating and vehicle wear), summer $\text{O}_3$, and $\text{CO}$ / $\text{SO}_2$ |
| Threshold pressure | RIVM GCN 2025 annual $\text{NO}_2$ in Afrikaanderwijk (`20.27` to `24.15 µg/m³`) meets the Dutch `40 µg/m³` limit but sits at or above the EU 2030 `20 µg/m³` limit |
| Core mitigations | Rotterdam zero-emission logistics (*Stadslogistiek*), port shore power (*walstroom*), electric construction, heat pumps, open canyon ventilation, and spaced high-clearance trees |

---

## 5. Interactive Green-Area Builder & Simulator Implementation Plan

Research idea for a later version: let a planner add or remove trees and draw green patches in the browser. The items below are experiments to evaluate. In particular, a roadside air-quality change requires a separate validated model.

### 5.1 Supply-Chain Safety & Vetted Stack

Avoid installing or running build scripts from unvetted 0-star repositories (`preinstall`/`postinstall`/`setup.py` risks). Use widely audited, permissively licensed packages plus existing repo primitives:

| Role | Vetted repo / package | Stars & licence | Integration role |
| --- | --- | --- | --- |
| **3D Constructor (zero new deps)** | Existing `three@0.165.0` in `src/viewer/scene.js` | `npm audit`: 0 vulnerabilities | Reuse `Raycaster`, `ShapeUtils.triangulateShape`, and `addTrees()` (`SphereGeometry` + `CylinderGeometry`) on the `z = GROUND_Z` plane. |
| **Sun & Shadow Engine** | [`mourner/suncalc`](https://github.com/mourner/suncalc) (`suncalc` on npm) | ~3.5k+ stars, BSD-2-Clause, 0 deps | ~300 lines of readable solar-position math driving Three.js `DirectionalLight` shadows over 3DBAG LoD2.2 buildings and placed trees. |
| **2D Polygon Editor (optional)** | [`JamesLMilner/terra-draw`](https://github.com/JamesLMilner/terra-draw) (`terra-draw` on npm) | ~1.1k+ stars, MIT, 0 deps | Standard polygon/circle/point editor for MapLibre/Leaflet if pairing a 2D map builder in `briefing.html`. |
| **Python Cooling Simulator** | [`natcap/invest`](https://github.com/natcap/invest) (`natcap.invest.urban_cooling_model`, workflow in [`martibosch/lausanne-heat-islands`](https://github.com/martibosch/lausanne-heat-islands)) | ~262+ stars, Apache-2.0 | Fast spatial Heat Mitigation Index and air-temperature cooling from shade, albedo, and evapotranspiration on a 500 × 500 m neighbourhood. |
| **High-Res $T_{mrt}$ / PET (optional)** | [`UMEP-dev/UMEP`](https://github.com/UMEP-dev/UMEP) / `umep-solweig` | ~106 stars, GPL-3.0 | Offline 1 m Mean Radiant Temperature ($T_{mrt}$) & PET validation (note GPL-3.0 copyleft). |
| **Combined architecture reference** | [`CityScope/CS_cityscopeJS`](https://github.com/CityScope/CS_cityscopeJS) + [`CityScope/CS_Urban_Indicators`](https://github.com/CityScope/CS_Urban_Indicators) | ~24+ stars, GPL-3.0 (MIT Media Lab) | Pattern for coupling interactive spatial editing with indicator recomputation. |

### 5.2 Three-Step Implementation Plan

1. **Step 1 — 3D Constructor in `src/viewer/` (zero new deps):**
   - Add a **Builder** tab/mode in `src/viewer/index.html` and `src/viewer/viewer.js`: `Inspect`, `Plant Tree`, `Draw Green Patch`, `Erase`, and `Export Scenario (GeoJSON/CSV)`.
   - In `src/viewer/scene.js`, raycast pointer clicks onto `z = GROUND_Z`, validate against `ground.buildings`, `ground.roads`, `ground.water`, and `6 m` stem spacing (matching `src/rank_trees.py`), and triangulate user-drawn green polygons via `ShapeUtils.triangulateShape`.
2. **Step 2 — Real-Time Browser Simulator:**
   - Install `suncalc` pinned and audited (`npm.cmd --prefix src/viewer install suncalc --save-exact` + `npm.cmd --prefix src/viewer audit`).
   - Enable Three.js shadow maps (`DirectionalLight` positioned via `SunCalc.getPosition(date, 51.90, 4.49)`) with an hour slider (e.g., `1 July 2025, 08:00–20:00`) over 3DBAG LoD2.2 buildings and placed trees.
   - Live Impact Panel in `viewer.js`: recompute touched 50 m `heat_cells` (`1 − green_share`), non-overlapping `4 m` crown area (`m²`), and the time-dependent street-canyon dispersion-vs-deposition response ($\Delta C_{\text{tree}}(t)$) for roadside vs. open-park placements.
3. **Step 3 — Offline Python Scenario Simulation & Verification:**
   - Add `src/simulate_scenario.py` to ingest exported builder GeoJSON, update `green_ground` / `canopy` in a working copy of `pilot.gpkg`, and run `natcap.invest.urban_cooling_model` (Apache-2.0) alongside `src/rank_trees.py`.
   - Rebuild the self-contained offline viewer (`npm.cmd --prefix src/viewer run build` + `python -m src.render_viewer ...`), keep `data/pilot/viewer.html` offline-safe, and verify with `pytest` (`src/tests/`) + `npm audit`.
