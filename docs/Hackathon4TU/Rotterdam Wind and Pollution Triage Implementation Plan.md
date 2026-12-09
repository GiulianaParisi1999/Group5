# Rotterdam wind, industrial pollution, and urban triage: implementation plan

Updated 9 December 2026 to reflect all `/grill-me` architecture decisions.

**System boundary:** A teammate already operates the interactive **3DBAG Rotterdam map**. This repository builds the **local Python FastAPI REST API** (`src/`) that takes GeoJSON selections and timestamps from that map, runs live-weather-driven 3D wind and pollution simulations, couples them with heatmaps, and returns overlays and decisions. The earlier offline Afrikaanderplein tree-ranking demo (`rank_trees.py`, `viewer.html`, `data/pilot/`) is retired and replaced by this backend.

**Related pages:** [[Rotterdam Wind and Pollution Triage Specification]] · [[Rotterdam Wind and Pollution Triage APIs and Datasets]] · [[Rotterdam Wind and Pollution Triage Overview]] · [[Rotterdam Wind and Pollution Triage Weather Layers]] · [[Rotterdam Wind and Pollution Triage Pollution Sources]]

## Locked-in design decisions

| Component | Agreed design |
| --- | --- |
| Integration pattern | Local Python **FastAPI** service (`127.0.0.1`) serving GeoJSON and JSON responses to the teammate's 3DBAG Rotterdam map. |
| 3D wind engine | Fast **3D Python diagnostic mass-consistent solver** (`NumPy` and `SciPy`) on a 3D voxel grid built from 3DBAG heights and AHN4 terrain, driven directly by live **KNMI EDR** (`06344`, `06343`) and **Open-Meteo HARMONIE** (+24 h) wind inputs, optionally calibrated against precomputed `QES-Winds` (`UtahEFD/QES-Public`) or `City4CFD` + OpenFOAM sectors. |
| Compliance checker | Trigger alerts when live **Luchtmeetnet** / **Samen Meten** readings or simulated downwind plumes breach Dutch (`40 / 40 / 25 µg/m³`) or EU 2030 (`20 / 20 / 10 µg/m³`) limits, then rank upwind **EEA IEPR / Emissieregistratie** facilities by directional plume alignment and emission share as `Investigation Recommended`. |
| Factory siting checker | Multi-rule check returning `Can Build`, `Restricted`, or `Cannot Build` by testing downwind plumes over prevailing winds against **PDOK BAG v2** sensitive/residential buildings, cumulative pollution limits, BGT land-use compatibility, and 3D wind-corridor blockages. |
| Public exposure advisory | Three-tier live and +24 h exposure zones (`Low`, `Caution for Sensitive Groups`, `Avoid Outdoor Work`) combining simulated downwind $\text{NO}_2$/$\text{PM}_{2.5}$/$\text{PM}_{10}$ plumes, station readings, and **2 m Climate Impact Atlas PET** heat stress, with explicit workplace guidance for pregnant workers, children, and respiratory/cardiovascular risk groups. |

## FastAPI endpoint contract

| Endpoint | Input | Response payload |
| --- | --- | --- |
| `POST /api/wind-plume` | `bbox` or `polygon` (GeoJSON), `timestamp` (live or `+1..24h`), optional `height_m` | 3D wind vectors `(u, v, w)`, low-ventilation canyon zones, simulated $\text{NO}_2$/$\text{PM}$ plumes, coupled 2 m PET heat overlay, and weather metadata |
| `GET /api/compliance/alerts` | `bbox` or district code, `limit_standard` (`dutch` or `eu_2030`), `timestamp` | Exceedance polygons, live `Luchtmeetnet` / `Samen Meten` station readings, and ranked upwind `EEA IEPR` facilities marked `Investigation Recommended` |
| `POST /api/siting/check` | Proposed factory `polygon` (GeoJSON), `building_height_m`, `emission_profile` | `Can Build` / `Restricted` / `Cannot Build` verdict, rule-by-rule breakdown, impacted BAG v2 sensitive buildings, and wind-corridor impact |
| `GET /api/exposure/advisory` | `bbox` or `point`, `timestamp`, `group` (`general`, `pregnant`, `respiratory`) | Three-tier zone GeoJSON (`Low`, `Caution`, `Avoid Outdoor Work`) plus plain-language exposure guidance and data timestamps |

## Planned module layout in `src/`

| Module | Responsibility |
| --- | --- |
| `src/ingestion/industrial.py` | Load and normalize EEA IEPR / Emissieregistratie facilities in `EPSG:28992` |
| `src/ingestion/receptors.py` | Fetch PDOK BGT surfaces, 3DBAG heights, AHN4 terrain, and PDOK BAG v2 sensitive uses (`gebruiksdoel`) |
| `src/ingestion/weather.py` | Fetch live KNMI EDR (`06344`, `06343`) and Open-Meteo HARMONIE +24 h wind forecasts with timeout/stale caching |
| `src/ingestion/air_quality.py` | Fetch live Luchtmeetnet (Rotterdam), RIVM Samen Meten sensors, and RIVM GCN 1 km background grids |
| `src/wind/voxel_solver.py` | Build 3D building/terrain voxel grid (`EPSG:28992`/`7415`), enforce mass conservation (`NumPy`/`SciPy`), and output `(u, v, w)` vectors and stagnation zones |
| `src/wind/plume.py` | Advect industrial emissions along the 3D wind field and couple wind stagnation with 2 m Climate Impact Atlas PET heat stress |
| `src/checkers/compliance.py` | Check threshold breaches (`Dutch` vs `EU 2030`) and score upwind industrial emitters for Gemeente inspection |
| `src/checkers/siting.py` | Evaluate proposed factory footprints against downwind BAG v2 receptors, cumulative loads, BGT zones, and wind corridors |
| `src/checkers/exposure.py` | Compute three-tier public and vulnerable-group exposure advisories (`Low`, `Caution`, `Avoid Outdoor Work`) |
| `src/api/app.py` | FastAPI server exposing the four endpoints with CORS enabled for the teammate's 3DBAG Rotterdam map |
| `src/tests/` | Unit, physics-conservation, API contract, and spatial validation (`MAPE %`, `NRMSE %`, `Spearman ρ`) pytest suite |

## Implementation tasks

### Task 1: Replace legacy pipeline and scaffold FastAPI + data fetchers

- [ ] Retire obsolete pilot/tree-ranking scripts and update `src/requirements.txt` (`fastapi`, `uvicorn`, `numpy`, `scipy`, `geopandas`, `shapely`, `rasterio`, `httpx`, `pytest`).
- [ ] Implement `src/ingestion/industrial.py` (EEA IEPR / Emissieregistratie Rotterdam emitters) and `src/ingestion/receptors.py` (3DBAG heights, BGT surfaces, AHN4 DTM/DSM, BAG v2 `gebruiksdoel`).
- [ ] Implement `src/ingestion/weather.py` (KNMI EDR + Open-Meteo HARMONIE) and `src/ingestion/air_quality.py` (Luchtmeetnet + Samen Meten + RIVM GCN), preserving timestamps, missing-data states, and stale flags (>60 min).
- [ ] Write pytest fixture tests covering wrong CRS rejection, partial API failures, stale weather handling, and empty/missing sensor reads.

### Task 2: 3D diagnostic wind solver and plume/heat coupling

- [ ] Implement `src/wind/voxel_solver.py`: convert 3DBAG building geometries and AHN terrain inside the queried bounding box into a 3D voxel mask, apply an atmospheric boundary-layer inflow profile from KNMI/HARMONIE wind speed and direction, and solve a fast divergence-free (`∇·u = 0`) projection via `SciPy` sparse/FFT Poisson solver with building wake/canyon attenuation.
- [ ] Implement `src/wind/plume.py`: compute downwind concentration increments ($\text{NO}_2$, $\text{PM}_{2.5}$, $\text{PM}_{10}$) from upwind industrial sources over the 3D wind field and couple wind-stagnation zones with the 2 m PET heatmap.
- [ ] Validate wind-corridor attenuation against synthetic canyon fixtures (zero divergence, wake slowdown behind taller blocks) and run spatial hold-out checks (`MAPE %`, `NRMSE %`, `Spearman ρ`) comparing modelled concentrations against Rotterdam Luchtmeetnet / Samen Meten stations.

### Task 3: Compliance alerts, factory siting, and exposure advisories

- [ ] Implement `src/checkers/compliance.py`: evaluate station observations and modelled plumes against Dutch and EU 2030 limits, rank upwind `EEA IEPR` facilities by directional plume alignment and emission share, and output `Investigation Recommended` alerts.
- [ ] Implement `src/checkers/siting.py`: accept a proposed factory GeoJSON polygon, height, and emission class; check downwind BAG v2 sensitive receptors under the Rotterdam wind rose, cumulative concentration thresholds, BGT zoning compatibility, and 3D wind-corridor blockage to return `Can Build`, `Restricted`, or `Cannot Build`.
- [ ] Implement `src/checkers/exposure.py`: map current and +24 h three-tier zones (`Low`, `Caution for Sensitive Groups`, `Avoid Outdoor Work`) for general public, pregnant workers, and respiratory/cardiovascular groups.
- [ ] Write regression tests for threshold boundary conditions, upwind attribution ranking, factory siting rejection triggers, and exposure tier transitions.

### Task 4: FastAPI integration and end-to-end verification with the 3DBAG map

- [ ] Implement `src/api/app.py` with Pydantic request/response schemas, GeoJSON validation, bounded area limits (`<= 25 ha` or configured district cap for 3D voxel speed), and CORS configuration for the teammate's 3DBAG frontend.
- [ ] Run end-to-end tests against sampled Rotterdam industrial corridors (e.g., Waalhaven/Maashaven/Pernis edge) across two distinct wind directions to confirm plumes, upwind company alerts, factory verdicts, and pregnant-worker advisories shift consistently with the wind vector.
- [ ] Document startup (`uvicorn src.api.app:app`) and sample `curl`/GeoJSON payloads in `README.md`.

## Scientific and legal boundaries

- **Investigation vs. fines:** Modelled plumes and citizen sensors rank upwind facilities for **Gemeente field inspection**; legal fines require calibrated official monitoring and statutory enforcement.
- **Health advisories:** Pregnant-worker and sensitive-group recommendations are preventive environmental exposure guidance aligned with Dutch and EU limits, not individual medical advice.
- **Solver scope:** The fast Python 3D diagnostic solver captures building blockage, mass conservation, and screening plumes for interactive response; it is not a full turbulent LES/RANS CFD certification tool.
