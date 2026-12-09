# Afrikaanderwijk pilot data

The study square covers part of Afrikaanderwijk, Rotterdam, including Afrikaanderplein. Its exact RD New bounds (EPSG:28992) are `93700,434900,94200,435400` (west, south, east, north; metres). It is 500 × 500 m and lies inside CBS neighbourhood `BU05991086`.

## Geometry and heat screening

- **Buildings and ground surfaces:** Kadaster/PDOK [BGT OGC API](https://api.pdok.nl/kadaster/bgt/ogc/v1?f=json), retrieved 8 December 2026 at 22:09 UTC, CC0 1.0. The pilot retains the `bag_pnd` identifier on these topographic building footprints. The ranker does not use BAG use classes, BAG-Plus, 3DBAG heights or an existing tree inventory.
- **3D display:** 3DBAG by the TU Delft 3D Geoinformation group and 3DGI ([API collection](https://api.3dbag.nl/collections/pand), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), retrieved 8 December 2026. `buildings.city.json.gz` combines the API pages for the pilot, re-encodes vertices on a shared millimetre grid, and retains geometry (LoD0, LoD1.2, LoD1.3 and LoD2.2), semantic surfaces and selected BAG attributes. The export contains 665 buildings and their parts. Buildings intersecting the square are shown whole. Heights are in NAP (EPSG:7415); the viewer’s ground is a flat map for orientation. The ranking continues to use BGT exclusions. Tree crowns and heights in the 3D view are illustrative.
- **Neighbourhood check:** [CBS Wijk- en Buurtkaart 2025 via PDOK](https://api.pdok.nl/cbs/wijken-en-buurten-2025/ogc/v1?f=json), retrieved 8 December 2026 at 22:08 UTC, CC BY 4.0. The study square is derived for this project; it is not the whole CBS neighbourhood.
- **Low green cover:** 50 m cells, `1 − mapped green-land area / mapped land area`, excluding water. Ground-level vegetation and mapped green verges count as green. Cells with more than 0.1 m² of unmapped land are left blank; the tolerance is for vector seams. 60 of 100 cells scored. This is a relative screening input, not a temperature, shade or canopy map.
- **Candidate ground:** mapped grass/herbaceous land and explicitly green verges, sampled at 5 m. Ranker excludes stems within 2 m of mapped buildings, water or mapped road surfaces, including paths and parking. It enforces 6 m stem spacing. Background exclusions use a 30 m acquisition margin. These are observed map classes and prototype screening assumptions; field review is still required.
- **Road flag:** proximity to mapped carriageway within 30 m flags a ventilation review, without predicting its effect. No traffic intensity or canyon flow is inferred. Sensitive-use data were unavailable and did not influence ranking. Underground utilities, soil, existing canopy and planting permission were not assessed.

## Weather, pollution and simulation

- [KNMI Rotterdam Airport, station 344](https://cdn.knmi.nl/knmi/map/page/klimatologie/gegevens/uurgegevens/uurgeg_344_2021-2030.zip), 1 July 2025 at 16:00 CEST (14:00 UTC): T at 1.5 m = 36.0 °C, 10-minute mean wind from 170° at 4.0 m/s. This was the earliest warmest qualifying KNMI observation for July, searched from 12:00 to 18:00 local time. [Source: KNMI, CC0 unless otherwise stated](https://www.knmi.nl/over-het-knmi/copyright). KNMI was not involved in this work and does not necessarily endorse it. A station observation has no neighbourhood grid resolution.
- [RIVM GCN NO₂ 2025](https://data.rivm.nl/data/gcn/conc_NO2_2025.zip), release 1.0, 13 March 2026 (production 2602), annual mean in µg/m³, RD New, 1 km native cells. The [official catalogue marks the dataset public domain](https://data.overheid.nl/en/dataset/64ecb0cb-486a-45b7-94c0-ea89ac50c80f). `no2.tif` is the native-cell subset unchanged in values and grid alignment. `no2_cells` in the GeoPackage clips footprints to the pilot for display and rounds values to the source centesimal precision. The panel reports the four intersecting cells' range, 20.27–24.15 µg/m³. This is modelled background with measurement calibration, distinct from roadside concentrations, the weather hour or a legal compliance assessment.
- [SimStadt reference](scenario.md): separate team-independent planting layout and climate data. Ambient CO₂ was not measured or modelled.

## Rebuild from source extracts (optional)

The browser demo and QGIS imports do not need any downloads. To regenerate the pilot from public sources, place the following inputs in a local snapshot folder:

1. Request `https://api.pdok.nl/kadaster/bgt/ogc/v1/collections/{collection}/items` for each of `pand`, `begroeidterreindeel`, `wegdeel`, `waterdeel`, `ondersteunendwegdeel`, `ondersteunendwaterdeel`, `onbegroeidterreindeel`. Use parameters `bbox=93670,434870,94230,435430`, `bbox-crs=http://www.opengis.net/def/crs/EPSG/0/28992`, `filter=eind_registratie IS NULL`, `f=json`, `limit=1000`. Save as `bgt-{collection}.geojson`. The December snapshot had no next pages; merge any additional pages on a later refresh.
2. Save the [CBS Afrikaanderwijk feature](https://api.pdok.nl/cbs/wijken-en-buurten-2025/ogc/v1/collections/buurten/items?f=json&filter=buurtnaam+%3D+%27Afrikaanderwijk%27+AND+gemeentecode+%3D+%27GM0599%27&limit=10) as `cbs-afrikaanderwijk-2025.geojson`. Use the included `pilot-boundary.geojson` in the snapshot folder.
3. Extract `conc_NO2_2025.asc` from the linked RIVM ZIP. The distinction between GCN background and the separate `rwc` road contribution is important; use the `conc` file only.
4. With `uv` available, run:

   ```powershell
   uv run --python 3.12 --no-project --with geopandas --with rasterio python src/prepare_pilot.py --pdok PATH_TO_SNAPSHOT --no2-grid PATH_TO_ASC --output data/pilot/pilot.gpkg
   ```

Refresh `evidence.json` with the resulting evidence and provenance before regenerating the briefing. See [README](../../README.md) for the ranker and renderer commands.

The separate 3DBAG extract can be refreshed directly from the API:

```powershell
python src/fetch_cityjson.py --boundary data/pilot/pilot-boundary.geojson --output data/pilot/buildings.city.json.gz
```

The 3D interface follows [slide 29 of Hugo Ledoux’s presentation](https://speakerdeck.com/hugoledoux/2026-12-08). It embeds `cityjson-threejs-loader` 0.4.0 from the [CityJSON Ninja project](https://github.com/cityjson/ninja), Three.js 0.165.0, and Earcut; the software licences are included in the viewer’s Help dialog.
