# Index

## Mission or project

**Rotterdam Wind, Industrial Pollution, and Urban Triage** is a backend decision-support service for Gemeente Rotterdam, zoning officers, and residents. It connects as a local Python FastAPI REST API to the team's interactive 3DBAG Rotterdam map, combining live KNMI and HARMONIE wind inputs, a 3D diagnostic wind and plume engine, industrial emitter registries, air-quality sensors, and heatmaps to trigger compliance investigations, check where new factories can or cannot build, and guide vulnerable groups toward cleaner zones.

## Pages

- [4TU Hackathon project context](Hackathon4TU/4TU%20Hackathon.md): project overview, research notes, MATLAB/CFD physics, and architecture decisions shared with the local Obsidian vault.
- [Specification](Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20Specification.md): scope, system boundary, FastAPI contracts, decision rules, and acceptance criteria.
- [Implementation plan](Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20Implementation%20Plan.md): Python FastAPI modules, 3D wind solver, checkers, and verification tasks.
- [Software overview and diagrams](Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20Overview.md): functional blocks, data flow, and FastAPI integration with the 3DBAG Rotterdam map.
- [APIs and datasets](Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20APIs%20and%20Datasets.md): active Rotterdam data sources, removed APIs, and scientific data contracts.
- [Weather layers](Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20Weather%20Layers.md): live KNMI and Open-Meteo HARMONIE wind/cloud inputs driving the 3D wind engine.
- [Pollution sources and mitigations](Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20Pollution%20Sources.md): urban pollutant types, Rotterdam sources, Dutch vs. EU 2030 thresholds, mitigations, and diagrams.
- [Early research ideas](Hackathon4TU/Hackathon%204TU.md): archive of early hackathon exploration notes.
<!-- One line per page, added by promote: [[Page name]]: what it holds. -->
