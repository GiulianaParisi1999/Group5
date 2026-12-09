# Rotterdam wind, industrial pollution, and urban triage: specification

Updated 9 December 2026 after the team's pivot from tree-planting triage to **wind-driven industrial pollution, Gemeente Rotterdam compliance alerts, new factory siting, wind circulation simulation, and public exposure guidance**.

Related pages: [[Rotterdam Wind and Pollution Triage Implementation Plan]] · [[Rotterdam Wind and Pollution Triage APIs and Datasets]] · [[Rotterdam Wind and Pollution Triage Overview]] · [[Rotterdam Wind and Pollution Triage Weather Layers]]

## Goal and users

A teammate maintains the interactive **3DBAG Rotterdam map**. This repository builds the **Python FastAPI analytical engine** behind it for three audiences in Rotterdam:

1. **Gemeente Rotterdam inspectors:** See where live stations or wind-blown industrial plumes exceed Dutch or EU 2030 limits and which upwind industrial facilities should be investigated first.
2. **Zoning officers and industrial investors:** Draw a proposed factory footprint, enter its height and emission class, and receive an auditable `Can Build`, `Restricted`, or `Cannot Build` check based on prevailing wind plumes, sensitive buildings, and urban wind circulation.
3. **Residents and outdoor workers (including pregnant workers):** View current and +24 h air and heat exposure zones to choose cleaner areas and avoid high-risk outdoor work when wind carries pollution into populated blocks.

## Core capabilities

1. **Live-weather-driven 3D wind simulation:** Ingest live KNMI EDR observations (Rotterdam Airport `06344` and port station Geulhaven `06343`) and Open-Meteo KNMI HARMONIE +24 h hourly forecasts into a 3D diagnostic mass-consistent voxel solver built from 3DBAG LoD2.2 buildings and AHN4 terrain.
2. **Downwind pollution plumes and coupled heatmap:** Advect registered industrial releases (`EEA IEPR` and `Emissieregistratie`) over the 3D wind field on top of 1 km RIVM GCN background grids, and pair stagnation/low-ventilation zones with the 2 m Climate Impact Atlas PET heatmap.
3. **Compliance and investigation checker:** Flag zones exceeding Dutch annual limits (`40 / 40 / 25 µg/m³` for $\text{NO}_2$ / $\text{PM}_{10}$ / $\text{PM}_{2.5}$) or incoming EU 2030 limits (`20 / 20 / 10 µg/m³`) and hourly station spikes, and rank upwind facilities as `Investigation Recommended`.
4. **New factory siting checker:** Reject proposals (`Cannot Build`) when prevailing downwind plumes push cumulative pollution above limits over PDOK BAG v2 residential, school, childcare, or healthcare buildings, when BGT land use conflicts, or when the new building mass blocks a primary 3D wind corridor.
5. **Public and vulnerable-group exposure advisories:** Classify city zones into three exposure tiers (`Low`, `Caution for Sensitive Groups`, `Avoid Outdoor Work`) for the general public, pregnant workers, children, and respiratory/cardiovascular risk groups.

## Acceptance criteria

| ID | Verification check |
| --- | --- |
| `ROT-1` · FastAPI and 3DBAG handshake | The FastAPI service accepts a Rotterdam GeoJSON polygon/bbox and timestamp from the teammate's 3DBAG map, rejects invalid or oversized requests cleanly, and returns valid GeoJSON in RD New or WGS84 as specified. |
| `ROT-2` · Live wind and 3D circulation | Changing the input wind direction (for example from southwest to north) updates the 3D `(u, v, w)` vector field, canyon stagnation zones, and downstream plume orientation deterministically, with `∇·u` mass conservation verified in unit tests. |
| `ROT-3` · Industrial alert and upwind trace | Exceedances from Luchtmeetnet/Samen Meten fixtures or modelled plumes trigger alerts and rank upwind EEA IEPR facilities in plume alignment order, clearly labelled as inspection triggers rather than automated fines. |
| `ROT-4` · Factory siting check | Placing a synthetic factory upwind of a BAG v2 school/residential cluster returns `Cannot Build` with the affected receptors listed; relocating it downwind or lowering emissions within thresholds changes the verdict deterministically. |
| `ROT-5` · Heatmap and vulnerable exposure | Exposure advisories combine downwind plumes, live readings, and 2 m PET heat into `Low`, `Caution`, and `Avoid Outdoor Work` zones, explicitly stating exposure-guidance scope and data timestamps. |
| `ROT-6` · Validation and provenance | Every API response includes source names, retrieval/forecast timestamps, units, native resolutions, and spatial hold-out accuracy metrics (`MAPE %`, `NRMSE %`, `Spearman ρ`) when evaluated against Luchtmeetnet / Samen Meten stations. |
