# 4TU Hackathon: wind, industrial pollution, and urban triage

Working notes for **Rotterdam Wind, Industrial Pollution, and Urban Triage**, updated on 9 December 2026 after the `/grill-me` architecture review. A teammate provides the interactive **3DBAG Rotterdam map**; this repository implements the **Python FastAPI backend**, 3D diagnostic wind and plume engine, and compliance, siting, and exposure checkers.

## Project context and decisions

Start with [[Rotterdam Wind and Pollution Triage Specification|the specification]], [[Rotterdam Wind and Pollution Triage Implementation Plan|implementation plan]], [[Rotterdam Wind and Pollution Triage Overview|software overview]], and [[Rotterdam Wind and Pollution Triage APIs and Datasets|active APIs and datasets]].

| Topic | Agreed decision |
| --- | --- |
| System split | Teammate owns the interactive 3DBAG Rotterdam map; this repo drops the old offline Afrikaanderplein tree-ranking demo (`rank_trees.py`, `viewer.html`) and builds a local Python **FastAPI** REST API (`src/`). |
| 3D wind engine | Fast **3D Python diagnostic mass-consistent solver** (`NumPy`/`SciPy`) on a 3D voxel grid from 3DBAG and AHN4, driven by live **KNMI EDR** (`06344`, `06343`) and **Open-Meteo HARMONIE** (+24 h) wind inputs, optionally calibrated against `QES-Winds` (`UtahEFD/QES-Public`) or `City4CFD` + OpenFOAM. |
| Gemeente compliance alerts | Trigger alerts when live **Luchtmeetnet** / **Samen Meten** readings or simulated downwind plumes breach Dutch (`40 / 40 / 25 µg/m³`) or EU 2030 (`20 / 20 / 10 µg/m³`) limits, ranking upwind **EEA IEPR / Emissieregistratie** facilities as `Investigation Recommended`. |
| New factory siting | Multi-rule zoning check (`Can Build`, `Restricted`, or `Cannot Build`) testing prevailing downwind plumes against **PDOK BAG v2** sensitive buildings, cumulative concentration limits, BGT land use, and 3D wind-corridor blockages. |
| Vulnerable-group exposure | Three-tier live and +24 h zones (`Low`, `Caution for Sensitive Groups`, `Avoid Outdoor Work`) combining simulated plumes, station readings, and **2 m PET** heat stress for pregnant workers, children, and respiratory/cardiovascular groups. |

This project folder is shared between the repository and the local Obsidian vault.

## Navigation

[[Rotterdam Wind and Pollution Triage Specification|Specification]] · [[Rotterdam Wind and Pollution Triage Implementation Plan|Implementation plan]] · [[Rotterdam Wind and Pollution Triage Overview|Software diagram]] · [[Rotterdam Wind and Pollution Triage APIs and Datasets|APIs & datasets]] · [[Rotterdam Wind and Pollution Triage Pollution Sources|Pollution sources & mitigations]] · [[Rotterdam Wind and Pollution Triage Weather Layers|Wind & cloud layers]]

---

## 1. Retired Prototype Note (Archived Context)

The earlier 500 × 500 m Afrikaanderplein offline demo (`data/pilot/viewer.html`, `briefing.html`, `src/rank_trees.py`) has been superseded by the teammate's interactive 3DBAG Rotterdam map and the new FastAPI backend. Notes below in Sections 2 to 4 retain the verified spatial APIs, validation metrics, and physical tree/airflow background gathered during research.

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

[[Rotterdam Wind and Pollution Triage Pollution Sources]] holds the full breakdown and diagrams.

| Topic | Summary for Rotterdam and Afrikaanderwijk |
| --- | --- |
| Main pollutants | $\text{NO}_2$ (road traffic, shipping, Rijnmond port industry), $\text{PM}_{2.5}$ and $\text{PM}_{10}$ (more than 85% regional mass including $\text{NH}_3$ aerosols, plus wood heating and vehicle wear), summer $\text{O}_3$, and $\text{CO}$ / $\text{SO}_2$ |
| Threshold pressure | RIVM GCN 2025 annual $\text{NO}_2$ in Afrikaanderwijk (`20.27` to `24.15 µg/m³`) meets the Dutch `40 µg/m³` limit but sits at or above the EU 2030 `20 µg/m³` limit |
| Core mitigations | Rotterdam zero-emission logistics (*Stadslogistiek*), port shore power (*walstroom*), electric construction, heat pumps, open canyon ventilation, and spaced high-clearance trees |

---

## 5. Vetted Wind, Plume, and FastAPI Engineering Stack

Avoid installing or running build scripts from unvetted 0-star repositories (`preinstall`/`postinstall`/`setup.py` risks). The adapted backend and teammate map rely on audited packages and institutional solvers:

| Role | Vetted repo / package | Licence & backing | Role in Rotterdam architecture |
| --- | --- | --- | --- |
| FastAPI REST backend | `fastapi`, `uvicorn`, `numpy`, `scipy`, `geopandas`, `shapely`, `rasterio`, `httpx` | MIT / BSD / Apache | Serves GeoJSON/JSON wind fields, plumes, compliance alerts, factory siting verdicts, and exposure zones to the teammate's 3DBAG map. |
| 3D wind calibration (optional offline) | [`UtahEFD/QES-Public`](https://github.com/UtahEFD/QES-Public) (*QES-Winds*) or [`tudelft3d/City4CFD`](https://github.com/tudelft3d/City4CFD) + [`OpenFOAM-BuildingPhysics/urbanMicroclimateFoam`](https://github.com/OpenFOAM-BuildingPhysics/urbanMicroclimateFoam) | GPL-3.0 / AGPL-3.0 (Univ. of Utah, TU Delft) | Calibrates and benchmarks the fast Python 3D diagnostic voxel solver against 3D urban building wakes. |
| Browser wind visualization | [`mapbox/webgl-wind`](https://github.com/mapbox/webgl-wind) (and moving 3D arrows) | ISC, ~1.1k+ stars | Renders animated wind streamlines from the FastAPI `(u, v)` grid inside the teammate's 3DBAG map. |
| Thermal / PET validation | [`natcap/invest`](https://github.com/natcap/invest) (`urban_cooling_model`) and `pythermalcomfort` | Apache-2.0 / MIT | Optional heat-stress calibration alongside Climate Impact Atlas 2 m PET. |

See [[Rotterdam Wind and Pollution Triage Implementation Plan]] for the FastAPI endpoint contracts (`POST /api/wind-plume`, `GET /api/compliance/alerts`, `POST /api/siting/check`, `GET /api/exposure/advisory`) and the four build tasks.
