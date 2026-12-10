# Rotterdam wind, industrial pollution, and urban triage: APIs and datasets

Updated 9 December 2026 after the `/grill-me` architecture review. This register lists only the active datasets and APIs used by the Rotterdam Python FastAPI backend and the teammate's interactive 3DBAG Rotterdam map.

Related pages: [[Rotterdam Wind and Pollution Triage Specification]] · [[Rotterdam Wind and Pollution Triage Implementation Plan]] · [[Rotterdam Wind and Pollution Triage Weather Layers]] · [[Rotterdam Wind and Pollution Triage Pollution Sources]] · [[4TU Hackathon]]

## Status definitions

| Status | Meaning |
| --- | --- |
| Active | Required by the FastAPI backend for ingestion, 3D wind simulation, or decision checks. |
| Planned | Agreed for integration in the current Rotterdam build; verification pending. |
| Optional | Enrichment or calibration source not required for the initial end-to-end API response. |

## Active and planned sources

| Source | Provided data | Status | Access, scope, and caveats |
| --- | --- | --- | --- |
| 3DBAG Data API and 3D Tiles | 3D building geometry (LoD0, LoD1.2, LoD1.3, LoD2.2), roof heights (`b3_h_dak_max`), and BAG IDs (`EPSG:7415`). | Active | [Collection](https://api.3dbag.nl/collections/pand) and [3D Tiles docs](https://docs.3dbag.nl/en/delivery/webservices/). CC BY 4.0. Teammate renders the interactive Rotterdam 3DBAG map; the backend uses building heights for 3D wind blockage and canyon ventilation. |
| PDOK BGT OGC API | Ground-level buildings, roads, water, and open surfaces (`EPSG:28992`). | Active | [API](https://api.pdok.nl/kadaster/bgt/ogc/v1). CC0 1.0. Defines surface roughness, road corridors, and non-industrial land constraints for factory siting. |
| PDOK BAG OGC API v2 | Building-unit uses (`gebruiksdoel`: residential, school, childcare, healthcare) linked via `bag_pnd`. | Planned | [Verblijfsobjecten](https://api.pdok.nl/kadaster/bag/ogc/v2/collections/verblijfsobject/items) and [Panden](https://api.pdok.nl/kadaster/bag/ogc/v2/collections/pand/items). Identifies sensitive receptors for factory-siting rejection and vulnerable-group exposure maps. |
| AHN WCS via PDOK | 0.5 m DTM (`dtm_05m`) and DSM (`dsm_05m`) elevation grids (`EPSG:7415`). | Planned | [WCS capabilities](https://service.pdok.nl/rws/ahn/wcs/v1_0?SERVICE=WCS&VERSION=2.0.1&REQUEST=GetCapabilities). CC0 1.0. Supplies terrain elevation and obstacle height context for the 3D wind voxel grid. |
| PDOK CBS Wijk- en Buurtkaart 2025 | Rotterdam district and neighbourhood polygons (`GM0599`). | Active | [API](https://api.pdok.nl/cbs/wijken-en-buurten-2025/ogc/v1). CC BY 4.0. Aggregates alerts, heatmaps, and public exposure zones by neighbourhood. |
| KNMI EDR API and hourly archive | Measured 10-minute and hourly wind speed (`ff`), wind direction (`dd`), and temperature (`ta`) at Rotterdam Airport (`0-20000-0-06344`) and Geulhaven (`0-20000-0-06343`). | Active (archive) / Planned (EDR) | [EDR docs](https://developer.dataplatform.knmi.nl/edr-api) and [Station 344 archive](https://cdn.knmi.nl/knmi/map/page/klimatologie/gegevens/uurgegevens/uurgeg_344_2021-2030.zip). CC0. Requires `KNMI_EDR_API_KEY` in the backend environment. Geulhaven sits inside the port industrial belt. |
| Open-Meteo KNMI HARMONIE API | Hourly 2 km wind prediction (10 m speed and direction) and cloud cover (`knmi_harmonie_arome_netherlands`). | Planned | [API](https://api.open-meteo.com/v1/forecast). CC BY 4.0 (free tier non-commercial). Feeds +24 h wind speed and direction into the 3D wind and plume engine. |
| European Industrial Emissions Portal (EEA IEPR / E-PRTR) | Registered industrial complex coordinates and annual releases ($\text{NO}_x$, $\text{SO}_2$, $\text{PM}_{10}$, VOCs) for Rijnmond and Rotterdam (*e-MJV*). | Planned | [Portal](https://industry.eea.europa.eu/) (WFS/REST and CSV/SQL downloads). Primary registry for mapping emitters and ranking upwind companies during exceedance alerts. |
| Emissieregistratie (Dutch PRTR) | Spatially gridded Dutch emissions and company reports (*Bedrijfsrapporten*) for industry/energy (ENINA), shipping, and road transport. | Planned | [Portal](https://www.emissieregistratie.nl) (*Data > Data export*). Provides sector emission weights across industrial and harbour zones. |
| Luchtmeetnet Open API (13 RIVM-DCMR stations) | Official hourly measured $\text{NO}_2$, $\text{PM}_{10}$, $\text{PM}_{2.5}$, and $\text{O}_3$ across Rotterdam's 13 RIVM-DCMR basic stations (Ruisdael network). | Active / Planned | [API](https://api.luchtmeetnet.nl/open_api) (public, no auth; e.g. `/measurements?plaats=Rotterdam&component=NO2`). Anchors station calibration, compliance triggers, and historical Blackout station snapshots. |
| OpenStreetMap (Overpass / GeoJSON export) | Routable pedestrian/cycle street network, street names, and fallback school/hospital/care-home POIs. | Planned | [Overpass API](https://overpass-api.de/) / local pilot snapshot. ODbL. Supplies the street graph for citizen lowest-exposure route optimization and cross-checks BAG v2 sensitive tags. |
| Blackout local pilot snapshot | Pre-saved local package containing pilot 3DBAG buildings, OSM street graph, 1 to 3 industrial profiles, historical wind rose, and recent station readings. | Active (fallback) | Stored locally inside `data/` or backend cache so cutting Wi-Fi keeps the demo functional with explicit `data X hours old` stamps and widened `±` bounds. |
| RIVM Samen Meten (SensorThings API v1.0) | Local citizen-science and municipal sensor readings ($\text{NO}_2$, $\text{PM}_{2.5}$, $\text{PM}_{10}$). | Planned | [API](https://api-samenmeten.rivm.nl/v1.0/Things) (public, no auth). Fills gaps between official DCMR stations; labelled as indicative uncalibrated readings. |
| RIVM GCN Grids (2025) | Modelled annual background grids (`1 km`, RD New) for $\text{NO}_2$, $\text{PM}_{2.5}$, $\text{PM}_{10}$, $\text{O}_3$, and $\text{NH}_3$. | Active ($\text{NO}_2$) / Planned ($\text{PM}$, $\text{O}_3$) | [GCN downloads](https://data.rivm.nl/data/gcn/). Public domain. Supplies regional background levels before adding simulated industrial plumes. |
| Climate Impact Atlas PET (2022), 4TU Heat, and Satellite LST | 2 m Perceived Temperature (PET, summer afternoon °C), 5 m UHI/SVF, and Landsat/Copernicus 30 m land surface temperature (LST). | Planned (PET) / Roadmap (LST ML) | [PET map](https://www.arcgis.com/home/item.html?id=61e098fb10754714adf492f301a493c2) (2 m, CC BY 4.0) and [4TU DOI](https://doi.org/10.4121/0159bc0e-3ab9-42b6-8b12-ad3b2294face.v1) (5 m, RMSE 1.29 K, CC BY-SA 4.0). MVP derives summer cold spots from geometry + wind; satellite LST supports the roadmap ML calibration step. |
| NDW Open Data | Minute-level road traffic volumes and speeds (`DATEX II`) plus environmental-zone GeoJSON. | Optional | [Portal](https://opendata.ndw.nu/) (no auth). Separates motorway traffic corridors from industrial-plume attribution. |
| Rotterdam `Hoogbouwvisie 2019` WFS | High-rise zoning envelopes, sunspots, and planning areas. | Optional | [WFS](https://www.gis.rotterdam.nl/gisweb2/GAIA_Hoogbouwvisie2019/wfs?Service=WFS&Request=GetCapabilities) (CC0 1.0). Context for future high-rise wind-corridor blockages. |
| Port of Rotterdam Developer Portal | Port-call and terminal vessel activity for harbour timing context. | Optional | [Portal](https://portal.api.portofrotterdam.com/) (guest account and key). Optional maritime context for port emission spikes. |

## Removed sources (dropped after scope switch)

| Removed source | Reason removed |
| --- | --- |
| Rotterdam `SB_Infra/Bomen` ArcGIS REST | Municipal tree-planting inventory; replaced by industrial emitter, receptor, and wind datasets. |
| Amsterdam `Bomen WFS` and Amsterdam citywide adapters | Project targets Gemeente Rotterdam only. |
| `SimStadt` reference simulation and `DigiTwins4PEDs` archive | Building-energy tree-planting case; replaced by 3D wind and industrial plume modelling. |
| Rotterdam `ondergrondse-containers` WFS | Subsurface clearance for digging tree pits; not needed for industrial siting or wind zoning. |
| Tree planting and maintenance cost rates | Tree upkeep costing is out of scope. |
| Saved Afrikaanderplein offline HTML bundle (`data/pilot/viewer.html`, `briefing.html`) | Replaced by the teammate's interactive 3DBAG Rotterdam map connected to the new FastAPI backend. |

## Data contracts and scientific baselines

| Contract / baseline | Rule or reference | Project role |
| --- | --- | --- |
| Coordinate systems | Run spatial buffers, 3D voxel wind grids, and plume intersections in RD New (`EPSG:28992`) with NAP heights (`EPSG:7415`); exchange with the frontend in WGS84 GeoJSON or RD New. | Consistent geometry between 3DBAG, OSM/BGT, and fast backend arrays. |
| Layer separation and uncertainty | Distinguish RIVM GCN background from modelled **industrial increment**, report explicit `±` intervals (Kermarrec, 2025), and tag source, timestamp, units, resolution, and `data X hours old` in Blackout mode. | Prevents false precision and separates local factory blame from regional air. |
| Dispersion and urban climate benchmarks | OSPM street-canyon `H/W` ratio sensitivity (GMD 2015), Ruisdael 13 RIVM-DCMR stations, EGU23 (`EGU23-13290`), ICUC12 DALES 100 m Rotterdam (`ICUC12-678`), and RSC 2025 (`d4ea00157e`). | Grounds fast interactive screening in Rotterdam canyon physics and highlights speed gains vs. 100 m LES runs. |
| Threshold standards and legal scope | Dual Dutch (`40 / 40 / 25 µg/m³`) and EU Directive 2024/2881 (`20 / 20 / 10 µg/m³` by 2030, plus Umweltbundesamt comparisons). Alerts trigger **Gemeente investigation**; advisories are non-medical guidance. | Clear legal and scientific scope without automated fines or photochemistry claims. |
