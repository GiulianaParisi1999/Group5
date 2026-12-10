# Rotterdam wind, industrial pollution, and urban triage: specification

Updated 9 December 2026 to reconcile the `/grill-me` architecture decisions with `2nd idea brainstorming__.docx.pdf` (*Street air in Rotterdam: where industrial pollutants go*, *Autonomous Triage for a Climate-Stressed Built Environment*).

Related pages: [[Rotterdam Wind and Pollution Triage Implementation Plan]] · [[Rotterdam Wind and Pollution Triage APIs and Datasets]] · [[Rotterdam Wind and Pollution Triage Overview]] · [[Rotterdam Wind and Pollution Triage Weather Layers]] · [[4TU Hackathon]]

## Scope and MVP boundary

| Dimension | MVP pilot scope (in scope) | Roadmap scope (out of scope for MVP) |
| --- | --- | --- |
| Geography and sources | One Rotterdam pilot corridor near an industrial zone with 1 to 3 active industries (for example Waalhaven or Pernis edge), built on 3DBAG and OpenStreetMap/PDOK BGT. | Whole-city real-time coverage across all Rijnmond emitters. |
| Physics and chemistry | Inert-tracer dispersion (`NO2` or `PM2.5` without photochemistry), 3D mass-consistent wind voxel solver, street-canyon `H/W` and wind-angle effects, plus explicit `±` uncertainty bands. | Full turbulent CFD/LES (`DALES` or `OpenFOAM`) runs and coupled `NO2`/`O3` atmospheric chemistry. |
| Cooling estimation | Summer cold spots computed purely from urban form (openness, orientation, density) and wind speed/direction with `± °C` intervals. | ML cold-spot models trained on multi-season satellite land surface temperature (LST) and full radiant heat layers. |
| Legal boundary | Triage overlays ranking upwind companies (`Investigation Recommended`), non-binding siting advisories, and preventive citizen guidance. | Legally binding statutory compliance enforcement or automated municipal fines. |

## Users and applications

A teammate maintains the interactive **3DBAG Rotterdam map**. This repository builds the shared 3-block analytical engine and **Python FastAPI** service for two front-end views.

| Audience | Application view | What they do |
| --- | --- | --- |
| Gemeente Rotterdam inspectors | Municipality app (existing industries) | View per-industry and combined plumes separating industrial increment above background with `±` uncertainty intervals, compare streets against 13 RIVM-DCMR basic stations, and prioritize upwind emitters weighted by sensitive population. |
| Zoning officers and investors | Municipality app (new industries) | Pick a candidate site and assumed emission profile, compare alternatives ranked by population exposure and exceedances, and inspect avoid zones around schools, care homes, hospitals, and 3D wind corridors (`Can Build`, `Restricted`, `Cannot Build`). |
| Residents, children, elderly, and pregnant outdoor workers | Citizen app | Compare the lowest-exposure street route against the shortest origin-to-destination route (with street-level explanations per sensitivity profile), view summer cold spots cooler from wind and geometry, and check three-tier outdoor exposure zones (`Low`, `Caution for Sensitive Groups`, `Avoid Outdoor Work`). |

## Shared 3-block engine and AI boundary

| Block | Inputs | Outputs and rules | AI vs. deterministic role |
| --- | --- | --- | --- |
| Block 1: Pollutant dispersion | 1 to 3 industrial emitters, 3DBAG `H/W` and street orientation, KNMI/HARMONIE wind, RIVM GCN background, 13 RIVM-DCMR stations. | Inert-tracer street concentrations splitting **industrial increment above background** from total concentration, paired with explicit `±` uncertainty intervals (reflecting sensor error, assumed emissions, wind uncertainty, and simplified physics). | AI calibrates simplified dispersion against station measurements; 3D voxel mass conservation and `H/W` equations remain deterministic. |
| Block 2: Summer cold spots | 3DBAG building openness, height/density, street orientation, and wind field (no industrial emissions). | Street and plaza cooling zones showing estimated cooling (`± °C` interval) relative to enclosed stagnant streets. | MVP uses deterministic geometry + wind rules; roadmap uses ML trained against satellite LST. |
| Block 3: Priority by population | PDOK BAG v2 and OpenStreetMap tags (schools, hospitals, care homes, housing) plus user sensitivity profiles (children, elderly, pregnant workers, respiratory/cardiovascular). | Population-weighted impact scores and 3-tier advisories (`Low`, `Caution for Sensitive Groups`, `Avoid Outdoor Work`). | Deterministic only, using declared and user-adjustable weights with no hidden ML scoring. |

Two additional AI intervention points sit on top of the engine in the application layer: multi-objective siting optimization across candidate factory parcels and lowest-exposure street route optimization. Base maps (`3DBAG`), EU/Dutch thresholds, priority weights, and final human decisions stay strictly non-AI.

## Blackout mode (no Internet)

When live connectivity fails or Wi-Fi is switched off during a demonstration, the platform continues operating on a pre-saved pilot snapshot (`3DBAG` geometry, OpenStreetMap street graph, 1 to 3 industrial profiles, historical Rotterdam wind rose, and recent station history). In Blackout mode, the API flags degraded freshness (`data X hours old`), automatically widens uncertainty bands (`±`), disables live telemetry adjustments, and continues serving wind-rose plume scenarios, deterministic siting checks, routing, and geometry/wind-based cold spots.

## Acceptance criteria

| ID | Verification check |
| --- | --- |
| `ROT-1` · FastAPI and 3DBAG handshake | The FastAPI service accepts a Rotterdam GeoJSON polygon/bbox and timestamp from the teammate's 3DBAG map, rejects invalid or oversized requests cleanly, and returns valid GeoJSON in RD New or WGS84 as specified. |
| `ROT-2` · Live wind and 3D circulation | Changing the input wind direction (for example from southwest to north) updates the 3D `(u, v, w)` vector field, canyon stagnation zones, and downstream plume orientation deterministically, with `∇·u` mass conservation verified in unit tests. |
| `ROT-3` · Industrial alert and upwind trace | Exceedances from Luchtmeetnet/Samen Meten fixtures or modelled plumes trigger alerts against Dutch (`40 / 40 / 25 µg/m³`) and EU 2030 (`20 / 20 / 10 µg/m³`) limits, ranking upwind EEA IEPR facilities in plume alignment order as inspection triggers rather than automated fines. |
| `ROT-4` · Factory siting check | Placing a synthetic factory upwind of a BAG v2 / OSM school, care home, hospital, or residential cluster returns `Cannot Build` with the affected receptors listed, and multi-site comparisons rank candidates consistently by exposure and exceedances. |
| `ROT-5` · Heatmap and vulnerable exposure | Exposure advisories combine downwind plumes, live readings, and 2 m PET heat into `Low`, `Caution for Sensitive Groups`, and `Avoid Outdoor Work` zones for children, elderly, pregnant workers, and respiratory groups with data timestamps attached. |
| `ROT-6` · Validation and provenance | Every API response includes source names, retrieval/forecast timestamps, units, native resolutions, and spatial hold-out accuracy metrics (`MAPE %`, `NRMSE %`, `Spearman ρ`) evaluated against the 13 RIVM-DCMR stations. |
| `ROT-7` · Uncertainty intervals and increment split | Concentration, compliance, and cold-spot responses report separate `background_ug_m3`, `industrial_increment_ug_m3`, `total_ug_m3`, and explicit `±` uncertainty intervals (`confidence_interval`), alongside declared population priority weights. |
| `ROT-8` · Citizen routing and summer cold spots | Route requests return both the lowest-exposure route and shortest baseline route with per-segment geometry/plume reasons for the selected sensitivity profile; cold-spot queries return wind-and-geometry cooling zones (`± °C`) independent of industrial inputs. |
| `ROT-9` · Blackout mode degradation | Switching off external network access serves cached pilot 3DBAG, OSM street, wind-rose, and station snapshots automatically, sets `blackout_mode: true` with a `data X hours old` age value, and widens `±` uncertainty intervals visibly in responses. |
