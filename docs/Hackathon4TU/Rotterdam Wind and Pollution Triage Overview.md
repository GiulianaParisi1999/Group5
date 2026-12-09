# Rotterdam wind, industrial pollution, and urban triage: software overview

This repository provides the **Python FastAPI analytical backend** connected to the teammate's interactive **3DBAG Rotterdam map**. Both the Municipality view and the Citizen view run on a shared 3-block analytical engine covering inert-tracer dispersion (with explicit `±` uncertainty intervals and industrial increment separation), geometry-based summer cold spots, and declared population priority weights, with local Blackout fallback when offline.

[[Rotterdam Wind and Pollution Triage Specification|Specification and acceptance criteria]] · [[Rotterdam Wind and Pollution Triage Implementation Plan|Implementation plan]] · [[Rotterdam Wind and Pollution Triage APIs and Datasets|APIs and datasets]] · [[4TU Hackathon|Main project brief]]

## System architecture diagram

```mermaid
flowchart TD
    map["Teammate 3DBAG Rotterdam Map (Municipality & Citizen Views)"] -->|"GeoJSON area / parcel / route + timestamp"| api["Python FastAPI Service (src/api/app.py)"]

    subgraph Ingestion["Live ingestion and Blackout snapshot fallback"]
        weather["KNMI EDR (06344, 06343) + HARMONIE +24h + Wind Rose"]
        air["13 RIVM-DCMR Luchtmeetnet + Samen Meten + RIVM GCN"]
        ind["1 to 3 Pilot Industries (EEA IEPR / Emissieregistratie)"]
        geo["3DBAG H/W + OSM Streets + PDOK BGT + AHN4 + BAG v2 + PET/LST"]
    end

    Ingestion --> block1["Block 1: Dispersion + H/W Canyon + Station Calibration (± interval)"]
    geo --> block2["Block 2: Geometry & Wind Summer Cold Spots (no industries)"]
    weather --> block2
    geo --> block3["Block 3: Declared Priority Weights (Child, Elderly, Schools, Pregnant)"]

    block1 --> api
    block2 --> api

    block1 --> comp["Municipality: Compliance & Upwind Attribution"]
    block3 --> comp

    block1 --> site["Municipality: Multi-Site Factory Checker & Avoid Zones"]
    block3 --> site

    block1 --> exp["Citizen: Exposure Zones, Cold Spots & Route Optimizer"]
    block2 --> exp
    block3 --> exp

    comp -->|"Increment + total ± interval"| api
    site -->|"Siting rank, verdict & avoid zones"| api
    exp -->|"Lowest-exposure vs shortest route + cold spots"| api
    api -->|"GeoJSON, uncertainty & age metadata"| map
```

## Module responsibilities

| Module | What it does | What it returns | AI role |
| --- | --- | --- | --- |
| Data ingestion and Blackout store | Pulls live 3DBAG, OSM streets, BGT/AHN/BAG v2 geometry, 1 to 3 pilot industrial emitters, 13 RIVM-DCMR stations, RIVM GCN grids, and KNMI/HARMONIE wind, falling back to pre-saved local snapshots offline. | Validated `EPSG:28992` / `EPSG:7415` inputs with source timestamps, `blackout_mode`, and `data X hours old` metadata. | None |
| Block 1: Dispersion and calibration | Projects live or wind-rose airflow across 3D `H/W` building voxels (`∇·u = 0`), advects inert-tracer plumes (`NO2` or `PM2.5`), and calibrates simplified outputs against station readings. | `(u, v, w)` vectors, canyon stagnation zones, industrial increment above background, total load, and `±` intervals. | ML station calibration only |
| Block 2: Summer cold spots | Evaluates building openness, orientation, density, and local wind speed without any industrial emitters. | Street and plaza cooling zones (`± °C` cooler) and coupled ventilation context. | MVP deterministic; ML + satellite LST on roadmap |
| Block 3: Priority by population | Applies user-adjustable, declared weights across children, elderly people, schools, hospitals, care homes, and pregnant outdoor workers. | Spatial sensitivity weights used by municipal exceedances and citizen triage layers. | None (strictly declared weights) |
| Municipality compliance and siting | Compares increments and totals against Dutch (`40 / 40 / 25 µg/m³`) and EU 2030 (`20 / 20 / 10 µg/m³`) limits, traces exceedances upwind, and searches candidate factory parcels against avoid zones. | `Investigation Recommended` company rankings and `Can Build` / `Restricted` / `Cannot Build` multi-site rankings. | Multi-objective siting optimization |
| Citizen routing and advisories | Builds a routable OSM street graph weighted by `NO2`/`PM2.5` exposure and heat, and classifies 3-tier exposure zones (`Low`, `Caution`, `Avoid Outdoor Work`). | Lowest-exposure route vs. shortest baseline with street-level explanations, cold spots, and profile-specific advisories. | Route optimization |
