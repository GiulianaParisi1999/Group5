# Rotterdam CO₂ and NO₂ viewer

A 3D browser view of the CO₂ and nitrogen oxides (NOₓ, reported as NO₂) that industry in the Rotterdam port and city reports each year, 1990 to 2024. Pick a facility and a year, set the wind, and the facility's plume is drawn as a 3D gas cloud over satellite imagery and 3DBAG buildings.

The interface and the volumetric renderer are adapted from [istanbul-methane](https://github.com/asturksever/istanbul-methane) (MIT; see [NOTICE.md](NOTICE.md)).

## Run it

```bash
python -m http.server 8010 --directory src/co2-viewer     # then open http://localhost:8010
```

No build step. CesiumJS loads from jsDelivr, the imagery from Esri and the buildings from 3DBAG, so the page needs internet access.

## What is measured and what is modelled

| On screen | Where it comes from |
| --- | --- |
| Yearly CO₂ or NOₓ per facility (toggle in the panel), the list, the chart, the dot sizes | Reported to the [Emissieregistratie](https://www.emissieregistratie.nl) (Dutch PRTR); "Bron: Emissieregistratie" |
| Facility location and activity | Emissieregistratie |
| Plume footprint, height and motion | **Modelled.** A Gaussian plume from the reported yearly total, the wind set in the panel, and an assumed stack with Briggs plume rise |
| Stack height and buoyancy | **Assumed** per sector, the same table as the regional plume view on `regional-plume-01` (`scripts/plume-sectors.js`) |

The plume shows where a facility's CO₂ goes in the chosen wind. It is not a measured concentration in ppm. NOₓ is the register's "Stikstofoxiden (als NO2)": NO and NO₂ together, expressed as NO₂ mass, not ambient NO₂. Carbon Mapper, which the Istanbul app uses, has no CO₂ plume detections over Rotterdam: the nearest are at Eemshaven and Ghent.

## Update the data

```bash
python src/co2-viewer/tools/fetch_co2.py          # downloads to .cache/co2/, then writes the files below
python src/co2-viewer/tools/fetch_co2.py --fresh  # ignore the cache
```

It writes `data/co2/rotterdam-co2.json` (the dataset) and `src/co2-viewer/co2.js` (the same data for the page). Standard-library Python, no key.

## Controls

Drag to orbit, scroll to zoom, click a dot to pick a facility. The wind dial points where the wind blows to; the slider sets where it comes from. Keys: `g` switch CO₂ / NO₂, arrows pan, `c` re-centre, `j`/`k` next or previous facility, `,`/`.` year, `[`/`]` speed, `o` orbit, `r` replay, `h` panel.

URL parameters: `gas` (`co2`, `no2`), `f` facility id, `y` year, `wd` wind from (degrees), `ws` wind speed (m/s), `look` (`ember`, `turbo`, `natural`), `buildings=0` without 3D buildings, `stats=1` frame rate.
