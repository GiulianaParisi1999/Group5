# Rotterdam wind, industrial pollution, and urban triage: implementation plan

Updated 9 December 2026 to align the `/grill-me` implementation plan with `2nd idea brainstorming__.docx.pdf` (*Street air in Rotterdam: where industrial pollutants go*).

System boundary: A teammate operates the interactive **3DBAG Rotterdam map**. This repository builds the **local Python FastAPI REST API** (`src/`) and shared 3-block analytical engine powering both the Municipality view (existing-industry compliance and new factory siting) and the Citizen view (lowest-exposure street routing, geometry-based summer cold spots, and vulnerable-group advisories). The older Afrikaanderplein tree-ranking demo (`rank_trees.py`, `viewer.html`, `data/pilot/`) stays retired, while the new industrial-wind platform provides a dedicated **Blackout mode** fallback bundle when Internet access is lost.

Related pages: [[Rotterdam Wind and Pollution Triage Specification]] · [[Rotterdam Wind and Pollution Triage APIs and Datasets]] · [[Rotterdam Wind and Pollution Triage Overview]] · [[Rotterdam Wind and Pollution Triage Weather Layers]] · [[Rotterdam Wind and Pollution Triage Pollution Sources]] · [[4TU Hackathon]]

## Locked-in design decisions

| Component | Agreed design |
| --- | --- |
| Integration pattern | Local Python **FastAPI** service (`127.0.0.1`) serving GeoJSON and JSON responses to the teammate's 3DBAG Rotterdam map and the embedded simulation UI. |
| Pilot boundary and tracers | MVP focuses on a Rotterdam industrial-residential pilot corridor with 1 to 3 industries using an **inert tracer** (`NO2` or `PM2.5`, no photochemistry). Whole-city real-time streaming, full LES/CFD, and NO2/O3 chemistry belong to the roadmap. |
| 3D wind and canyon engine | Fast **3D Python diagnostic mass-consistent solver** (`NumPy` and `SciPy`) on a 3D voxel grid built from 3DBAG heights (`H/W` ratio, orientation) and AHN4 terrain, driven by **KNMI EDR** (`06344`, `06343`), **Open-Meteo HARMONIE** (+24 h), or historical wind-rose snapshots. |
| Uncertainty and increment split | Every concentration and cold-spot estimate reports separate **industrial increment above background**, total concentration, and an explicit `±` uncertainty interval adjusted by station calibration (13 RIVM-DCMR stations) and data age. |
| Summer cold spots | Geometry and wind-only cooling estimator (`Block 2`) using building openness, street orientation, density, and airflow with no industrial inputs (`± °C` interval in MVP; ML + satellite LST on roadmap). |
| Declared priority weights | Non-AI `Block 3` scoring using visible, adjustable weights across children, elderly people, schools, hospitals, care homes, and pregnant outdoor workers (`PDOK BAG v2` + `OSM`). |
| Municipality compliance and siting | Flags exceedances against Dutch (`40 / 40 / 25 µg/m³`) and EU 2030 (`20 / 20 / 10 µg/m³`) limits as `Investigation Recommended`, ranks multi-site candidate factories (`Can Build`, `Restricted`, `Cannot Build`), and highlights avoid zones around sensitive receptors. |
| Citizen routing and exposure | Optimizes lowest-exposure walk/cycle routes on `OSM` streets compared side by side against the shortest route (with street-level explanations), alongside three-tier advisories (`Low`, `Caution for Sensitive Groups`, `Avoid Outdoor Work`). |
| Blackout mode | Pre-saved local pilot bundle (3DBAG, OSM streets, 1 to 3 emitters, wind rose, and station history). Offline requests set `blackout_mode: true`, show `data X hours old`, and widen uncertainty bounds automatically. |

## FastAPI endpoint contract

| Endpoint | Input | Response payload |
| --- | --- | --- |
| `POST /api/wind-plume` | `bbox` or `polygon` (GeoJSON), `timestamp` (live or `+1..24h`), optional `tracer` (`NO2` / `PM2.5`), `height_m` | 3D wind vectors `(u, v, w)`, `H/W` canyon stagnation zones, separated `background` + `industrial_increment` + `total` plumes with `±` intervals, weather age, and `blackout_mode` flag |
| `GET /api/compliance/alerts` | `bbox` or pilot corridor, `limit_standard` (`dutch` or `eu_2030`), `priority_weights`, `timestamp` | Population-weighted exceedance polygons with `±` bounds, 13 RIVM-DCMR `Luchtmeetnet` / `Samen Meten` station comparisons, and upwind `EEA IEPR` facilities marked `Investigation Recommended` |
| `POST /api/siting/check` | One or more candidate factory `polygons` (GeoJSON), `building_height_m`, `emission_profile` | Multi-site ranking plus `Can Build` / `Restricted` / `Cannot Build` verdict, rule breakdown, impacted `BAG v2` / `OSM` avoid zones (schools, care homes, hospitals), and wind-corridor impact |
| `GET /api/exposure/advisory` | `bbox` or `point`, `timestamp`, `profile` (`general`, `child`, `elderly`, `pregnant`, `respiratory`) | Three-tier zone GeoJSON (`Low`, `Caution`, `Avoid Outdoor Work`) with `±` bounds, plain-language guidance, and `data X hours old` provenance |
| `POST /api/route/optimize` | `origin`, `destination`, `timestamp`, `profile` (`general`, `child`, `elderly`, `pregnant`) | Lowest-exposure route vs. shortest baseline GeoJSON, cumulative dose comparison (`±` interval), and street-level plume/geometry explanations |
| `GET /api/cold-spots` | `bbox` or `point`, `timestamp` (wind speed/direction, no industry inputs) | Urban-form and wind cooling zones showing estimated `°C cooler ± interval` and street openness/orientation metrics |

## Module layout in `src/`

| Module | Responsibility | Status |
| --- | --- | --- |
| `src/windsim/live_data.py` | Fetch live 3DBAG/BGT/BAG v2 buildings and receptors, Open-Meteo HARMONIE wind, KNMI EDR/observations, Luchtmeetnet (13 RIVM-DCMR stations), RIVM GCN background, and pilot EEA IEPR/Emissieregistratie emitters, with offline snapshot fallback | Active (extend with OSM & Blackout age tracking) |
| `src/windsim/solver.py` | Build 3D building/terrain voxel grids (`EPSG:28992`), enforce divergence-free wind (`∇·u = 0`), compute canyon `H/W` trapping, and advect inert-tracer (`NO2` / `PM2.5`) plumes above background | Active (add `±` uncertainty & geometry cold spots) |
| `src/windsim/checkers.py` | Evaluate compliance thresholds (`Dutch` vs `EU 2030`) with upwind `Investigation Recommended` ranking, multi-rule factory siting checks, and 3-tier vulnerable exposure advisories | Active (add priority weights, multi-site rank, & routing) |
| `src/api/app.py` | FastAPI service exposing the REST/GeoJSON endpoints with CORS enabled for the 3DBAG Rotterdam map and local UI | Active (`wind-plume`, `compliance/alerts`, `siting/check`, `exposure/advisory`; add `route/optimize` & `cold-spots`) |
| `src/visualization/` | Interactive SvelteKit/MapLibre WebGL2 wind and plume interface backed by `src/lib/windsim/api.js`, `WindMap.svelte`, and `WindPanel.svelte` | Active (add Municipality/Citizen toggle, `±` UI & Blackout banner) |
| `src/tests/test_windsim_api.py` | Physics-conservation, API contract, threshold boundary, siting rejection, and Blackout fallback pytest suite | Active |

## Implementation tasks

### Task 1: Pilot data fetchers, priority weights, and Blackout snapshot store

- [ ] Lock one Rotterdam industrial-residential pilot corridor (1 to 3 active `EEA IEPR` / `Emissieregistratie` facilities) with `3DBAG` buildings, `OSM` walkable street graph, `PDOK BGT`/`BAG v2` sensitive uses, `AHN4` terrain, and Ruisdael 13 `RIVM-DCMR` station baselines.
- [ ] Configure declared, user-adjustable priority weights across children, elderly people, schools, hospitals, care homes, and pregnant outdoor workers.
- [ ] Package the local **Blackout mode** fallback bundle (`3DBAG`, `OSM` graph, 1 to 3 emitters, wind rose, recent station history) with automatic `data X hours old` tracking and pytest failure-mode tests.

### Task 2: 3D wind solver, uncertainty intervals, and geometry cold spots

- [ ] Compute canyon `H/W` ratios and street wind angles alongside the divergence-free (`∇·u = 0`) 3D voxel wind solver (`NumPy`/`SciPy`) and inert-tracer (`NO2` / `PM2.5`) advection.
- [ ] Separate **industrial increment above background** (`RIVM GCN`) from total concentration, integrate optional station calibration, and propagate `±` uncertainty bands across online and Blackout states.
- [ ] Implement the wind-and-geometry **summer cold spots** module (`GET /api/cold-spots`, no industrial inputs) returning estimated `°C cooler ± interval`, plus spatial hold-out checks (`MAPE %`, `NRMSE %`, `Spearman ρ`).

### Task 3: Municipality compliance/siting and Citizen exposure/routing

- [ ] Extend `compliance` to apply declared population priority weights, compare street predictions against the 13 RIVM-DCMR stations, and report `±` bounds on `Investigation Recommended` alerts.
- [ ] Extend `siting` to compare multiple candidate industrial sites ranked by population exposure and threshold exceedances while flagging avoid zones around schools, care homes, and hospitals.
- [ ] Implement `POST /api/route/optimize` comparing the lowest-exposure street route against the shortest origin-to-destination route per sensitivity profile (`child`, `elderly`, `pregnant`, `general`) with segment explanations.

### Task 4: FastAPI endpoints and 3DBAG map integration

- [ ] Expose all six endpoints (`wind-plume`, `compliance/alerts`, `siting/check`, `exposure/advisory`, `route/optimize`, `cold-spots`) with explicit `blackout_mode`, `data_age_hours`, and `confidence_interval` schemas.
- [ ] Verify end-to-end across two opposite wind directions on the pilot corridor and run a live Wi-Fi-off Blackout demonstration showing widened uncertainty bounds and age warnings.

## Scientific and legal boundaries

| Boundary | Rule |
| --- | --- |
| Investigation vs. fines | Modelled plumes and citizen sensors prioritize facilities for **Gemeente field inspection**; statutory fines require calibrated official monitoring and legal procedure. |
| Health advisories | Pregnant-worker, child, elderly, and respiratory guidance is preventive environmental exposure advice tied to Dutch and EU thresholds, not individual medical advice. |
| Solver and chemistry scope | The interactive 3D engine models inert-tracer dispersion and mass-consistent wind for scenario comparison; full CFD/LES (`DALES` / `OpenFOAM`) and coupled `NO2`/`O3` chemistry belong on the post-MVP roadmap. |
