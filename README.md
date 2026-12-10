# Rotterdam Wind & Air Workspace

**4TU Hackathon · Group 05**

An interactive map of Rotterdam and its port that shows where industrial pollution goes with the wind, who lives and spends time in its path, and which factories report emissions above EU thresholds. It is a screening tool for municipal planners, zoning officers and residents: it helps decide where to look closer, not what the air quality is.

Everything is on **one map**. Each topic is a layer you can show together with the others, or on its own to see one thing at a time.

## What you can see

| Layer | What it shows | Measured or modelled |
| --- | --- | --- |
| **Industrial plumes** | Where reported stack emissions (NOx, PM10 and others) spread in a chosen wind, with the residents, schools, day nurseries, hospitals and care homes in the plume. Public places such as Het Park, Weena and Kunsthal are labelled with their modelled value. | **Modelled**: a Gaussian plume screening model on the reported 2024 emissions |
| **Wind & temperature** | Animated wind trails and the temperature difference across the area | HARMONIE forecast (live) or an illustrative saved field |
| **CO₂ / NO₂ emissions** | Yearly CO₂ and NOx per facility, 1990 to 2024, as circles sized by the tonnes reported | **Reported** to the Emissieregistratie (Dutch PRTR) |
| **Industrial areas** | Industrial land in red, and the outline of Rotterdam with the 2 km band around it | OpenStreetMap, CBS districts |
| **Factories** | Factories and plants as pins by sector, with search | Emissieregistratie and OpenStreetMap |
| **Evaluation of pollutants** | Factories whose CO₂ or NOx release is over, or near, the EU reporting threshold, marked with a danger icon | Reported values against E-PRTR Annex II thresholds |
| **3D city** | Buildings and trees in 3D | 3D Rotterdam, 3DBAG |

With **Live APIs** switched on, the map also shows hourly NO₂, PM₂.₅ and PM₁₀ from Luchtmeetnet stations and starts the plume from the current forecast wind. **Saved datasets** keep every scenario repeatable without any live request.

### How to use it

- Turn layers on and off with their switches. **Only** shows that layer alone.
- Open a layer's arrow for its own settings: wind direction and speed, pollutant, sectors, gas and year, building sets.
- **Zoom to** jumps to Rijnmond, Waalhaven & Pernis, Spaanse Polder, IJsselmonde & Rivium, or the city centre in 3D.
- The address bar keeps your selection (for example `/?layers=emissions,factories`), so a view can be shared as a link.
- **Open the 3D plume viewer**, linked from the CO₂ / NO₂ layer, shows one facility's modelled plume as a 3D cloud over the city.

## Run it

You need [Node.js](https://nodejs.org) 20.19 or later, and internet access for the basemap tiles.

```powershell
cd src/visualization
npm ci
npm run dev
```

Then open <http://localhost:5173>. With **Saved datasets**, this is all you need.

### Live data (optional)

**Live APIs** needs the Python backend. From the repository root, with Python 3.12 and [uv](https://docs.astral.sh/uv/):

```powershell
uv run --no-project --with fastapi --with httpx --with numpy --with scipy --with shapely --with uvicorn python -m uvicorn src.api.app:app --host 127.0.0.1 --port 8000
```

The website's development server forwards `/api` requests to port 8000. To use another address, set `WINDSIM_API_URL` before `npm run dev`. The backend also offers checks for compliance alerts (`/api/compliance/alerts`), factory siting (`/api/siting/check`) and exposure advice (`/api/exposure/advisory`). See [src/visualization/README.md](src/visualization/README.md) for details.

### Build and test

```powershell
cd src/visualization
npm test          # unit tests
npm run build     # static site in build/
```

Python tests: `uv run --no-project --with-requirements src/requirements.txt pytest src/tests`.

## Data sources

| Data | Source | Licence or terms |
| --- | --- | --- |
| Industrial emissions per facility | [Emissieregistratie](https://www.emissieregistratie.nl) (Dutch PRTR) | Open data |
| EU reporting thresholds | [E-PRTR Regulation (EC) 166/2006](https://eur-lex.europa.eu/eli/reg/2006/166/oj), Annex II | EU law |
| Population (100 m squares) | CBS | Open data |
| Schools, day nurseries, hospitals, care homes, industrial land | OpenStreetMap | ODbL |
| Wind and temperature forecast | KNMI HARMONIE via [Open-Meteo](https://open-meteo.com) | CC BY 4.0 |
| Air-quality observations | [Luchtmeetnet](https://www.luchtmeetnet.nl) | Open data |
| 3D buildings and trees | [3D Rotterdam](https://www.rotterdam.nl/werken-leren/3d/), Gemeente Rotterdam | Public domain |
| 3D buildings (LoD2.2) | [3DBAG](https://3dbag.nl), TU Delft | CC BY 4.0 |
| Basemap | [OpenFreeMap](https://openfreemap.org), OpenStreetMap | ODbL |

## Limits

- The plume is a **screening model** of reported industrial stacks only: one steady wind, flat terrain, no chemistry, and stack heights assumed per sector. Traffic, shipping and background pollution are not included. It is not the air anyone breathes, and not a health assessment.
- EU thresholds here are **reporting thresholds** in tonnes per year, not permit limits. A factory above one is a significant emitter, not necessarily in breach of its permit.
- Station readings are hourly measurements. They stay separate from the modelled plume, and neither establishes legal compliance with annual limits.
- CBS hides small population counts and OpenStreetMap lists only some care homes, so exposure counts are low estimates.

## Repository

| Folder | Contents |
| --- | --- |
| [src/visualization/](src/visualization/) | The website: SvelteKit, MapLibre GL, deck.gl. Each map layer is in `src/lib/workspace/`. |
| [src/api/](src/api/), [src/windsim/](src/windsim/) | Python FastAPI backend: live data, wind solver, compliance, siting and exposure checks |
| [src/co2-viewer/](src/co2-viewer/) | The standalone 3D CO₂ / NO₂ plume viewer (CesiumJS) |
| [data/](data/) | Saved datasets: emissions, factories, plume inputs, the Afrikaanderplein pilot |
| [docs/](docs/) | Project knowledge base (an Obsidian vault). Start at [docs/index.md](docs/index.md). |

The [specification](docs/Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20Specification.md), [implementation plan](docs/Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20Implementation%20Plan.md) and [data sources](docs/Hackathon4TU/Rotterdam%20Wind%20and%20Pollution%20Triage%20APIs%20and%20Datasets.md) are in `docs/`.

### Earlier prototype

The project started from an offline tree-planting pilot for the 500 × 500 m Afrikaanderwijk area: an [offline 3D viewer](data/pilot/viewer.html) and a [2D briefing](data/pilot/briefing.html) that rank planting sites by added crown area and low surrounding green cover. Its sources and scenario are in [data/pilot/](data/pilot/), and the original brief is in [Specs.md](Specs.md).

## Working on this repository

People and coding agents work here together. [AGENTS.md](AGENTS.md) says where code, data, knowledge and tasks go. Tasks are Markdown files in `.scratch/`, and the agent skills are in `.agents/skills/`, from [agent-harness](https://github.com/luca-bettermann/agent-harness).

## License

MIT, see [LICENSE](LICENSE). The 3D CO₂ / NO₂ viewer adapts code from [istanbul-methane](https://github.com/asturksever/istanbul-methane) (MIT, see [its notice](src/co2-viewer/NOTICE.md)). Wind rendering uses [WeatherLayers GL](https://github.com/weatherlayers/weatherlayers-gl) (MPL-2.0).
