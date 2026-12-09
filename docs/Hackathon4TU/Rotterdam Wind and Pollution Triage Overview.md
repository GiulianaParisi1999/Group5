# Rotterdam wind, industrial pollution, and urban triage: software overview

This repository provides the **Python FastAPI analytical backend** connected to the teammate's interactive **3DBAG Rotterdam map**. It computes 3D urban wind circulation, wind-blown industrial pollution plumes, coupled heat stress, Gemeente compliance alerts, new factory siting verdicts, and public exposure advisories.

[[Rotterdam Wind and Pollution Triage Specification|Specification and acceptance criteria]] · [[Rotterdam Wind and Pollution Triage Implementation Plan|Implementation plan]] · [[Rotterdam Wind and Pollution Triage APIs and Datasets|APIs and datasets]]

## System architecture diagram

```mermaid
flowchart TD
    map["Teammate 3DBAG Rotterdam Map (Frontend)"] -->|"GeoJSON area / factory parcel + timestamp"| api["Python FastAPI Service (src/api/app.py)"]

    subgraph Ingestion["Live and static data ingestion"]
        weather["KNMI EDR (06344, 06343) + HARMONIE +24h"]
        air["Luchtmeetnet + Samen Meten + RIVM GCN"]
        ind["EEA IEPR + Emissieregistratie emitters"]
        geo["3DBAG + PDOK BGT + AHN4 + BAG v2 (gebruiksdoel) + 2 m PET"]
    end

    Ingestion --> wind["3D Voxel Wind & Plume Engine (NumPy/SciPy)"]
    wind -->|"3D (u,v,w), plumes & coupled PET heat"| api

    wind --> comp["Compliance Checker (Alerts & Upwind Ranking)"]
    air --> comp
    ind --> comp

    wind --> site["Factory Siting Checker (Can Build / Cannot Build)"]
    geo --> site

    wind --> exp["Exposure Advisory (General / Pregnant / Sensitive)"]
    geo --> exp

    comp -->|"Investigation triggers"| api
    site -->|"Siting verdict & reasons"| api
    exp -->|"3-tier exposure zones"| api
    api -->|"GeoJSON & JSON overlays"| map
```

## Module responsibilities

| Module | What it does | What it returns |
| --- | --- | --- |
| Data ingestion | Pulls 3DBAG/BGT/AHN/BAG v2 geometry, EEA IEPR industrial emitters, RIVM GCN grids, Luchtmeetnet/Samen Meten readings, and KNMI/HARMONIE wind. | Validated `EPSG:28992` / `EPSG:7415` inputs with source timestamps and missing-data flags. |
| 3D wind and plume engine | Projects live or forecast wind across a 3D building/terrain voxel grid (`∇·u = 0`) and advects industrial emissions alongside the 2 m PET heatmap. | 3D wind vectors `(u, v, w)`, stagnation zones, and concentration plumes. |
| Compliance checker | Checks Dutch (`40 / 40 / 25 µg/m³`) and EU 2030 (`20 / 20 / 10 µg/m³`) limits on live stations and simulated plumes, then traces exceedances upwind. | `Investigation Recommended` alerts ranking upwind industrial facilities for Gemeente inspection. |
| Factory siting checker | Tests a proposed factory parcel against downwind BAG v2 sensitive uses under Rotterdam's wind rose, cumulative loads, BGT zoning, and wind corridors. | `Can Build`, `Restricted`, or `Cannot Build` verdict with impacted receptors and rule explanations. |
| Exposure advisory | Combines simulated downwind plumes, live readings, and 2 m PET heat into hourly and +24 h risk zones. | `Low`, `Caution for Sensitive Groups`, and `Avoid Outdoor Work` overlays (including pregnant-worker guidance). |
