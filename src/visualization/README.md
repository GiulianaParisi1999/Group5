# Visualization: Rotterdam map and urban wind prototype

## Data modes and current application

The app opens on **Regional plumes** (`/plume`). **Saved datasets** and **Live APIs** are independent of the local GPU/model computation control. The choice persists between maps and browser visits.

- **Saved datasets** uses the checked-in 2024 Emissieregistratie inventory, CBS population and sensitive sites. It makes no weather or chemical provider requests. The local wind view uses the existing Afrikaanderwijk 3DBAG sample and explicitly illustrative wind, temperature and NO₂ fields. The optional local checkers require FastAPI even in saved mode; their geometry, station and emission fixtures are labelled in API provenance. Basemap tiles still need Internet access.
- **Live APIs** adds real Open-Meteo HARMONIE forecast wind and Luchtmeetnet hourly NO₂, PM₂.₅ and PM₁₀ observations at four selected Rijnmond stations. Wind is requested in **m/s**. Each chemical keeps its own observation timestamp; missing values stay empty, and readings older than three hours show as stale. Stations appear as green map markers. Measurements remain separate from the modelled plume and its 2024 emission inventory. Local emission profiles and heat scenarios remain illustrative.
- **Refresh** bypasses the five-minute observation cache. A failed provider produces a visible partial/unavailable state, never invented live readings. Switch explicitly to Saved datasets to keep exploring when the backend or providers are unavailable.

Start the backend from the repository root:

```powershell
uv run --no-project --with fastapi --with httpx --with numpy --with scipy --with shapely --with uvicorn python -m uvicorn src.api.app:app --host 127.0.0.1 --port 8000
```

Then start the frontend from `src/visualization`:

```powershell
npm.cmd ci
npm.cmd run dev
```

The Vite proxy defaults to port 8000. Set `WINDSIM_API_URL` before starting Vite to use a different backend. For a static production build, set `VITE_API_BASE_URL` to the backend origin before `npm.cmd run build`; otherwise it defaults to `http://127.0.0.1:8000`. Keep `KNMI_EDR_API_KEY`, if used, only in the backend environment. HARMONIE and Luchtmeetnet work without that key.

`GET /api/data/context?district=waalhaven&mode=live&refresh=true` returns source status, weather, chemical observations and provider errors. All checker routes accept `mode=dataset|live`; the factory POST accepts `mode` in JSON. Binary datasets use `/api/windsim-data/{mode}/{district}/` so relative geometry and grid requests cannot mix source modes. Live factory checks report unavailable receptor data explicitly, without blocking the wind view.

Provider contracts: [Open-Meteo weather units](https://open-meteo.com/en/docs), [Luchtmeetnet station measurements](https://api-docs.luchtmeetnet.nl/). These inputs support screening; instantaneous model values and hourly observations do not establish annual legal compliance.

The remaining sections describe the original city viewer and GPU solver internals.

A SvelteKit + MapLibre GL web map of Rotterdam, set up like the flood-twin-lab viewer
(Svelte 5 runes, `#lib/*` imports, static build, MapLibre worker fix). 3D city models are
drawn by deck.gl inside the map.

| Layer | Source | Default |
|---|---|---|
| 3D Rotterdam buildings (LoD2) | Gemeente Rotterdam, [Rotterdam in 3D](https://www.rotterdam.nl/werken-leren/3d/), public domain | on |
| 3D Rotterdam trees | same; each tree carries species, crown and trunk diameter (Oct 2023) | on |
| 3DBAG buildings (LoD2.2) | [3DBAG](https://3dbag.nl) v20250903, TU Delft, CC BY 4.0 | off |
| OpenStreetMap buildings | basemap footprints extruded by OSM height | off |
| Afrikaanderplein pilot area | RD New `93700,434900,94200,435400` | on |

Basemap: OpenFreeMap Positron (OpenStreetMap, no API key). Camera presets: Rotterdam,
Centrum, Afrikaanderplein.

The application opens at `/plume`: the full regional wind-driven industrial pollutant
view from `regional-plume-01`, using the saved `data/plume/rotterdam.json` dataset.
It is not restricted to the backend's district presets and does not require FastAPI.
The 3D city map is at `/city`. The former `/windsim` route redirects to `/plume`,
where moving particles show wind direction alongside industrial dispersion and exposure.
Enable **Warm and cool airflow** on `/plume` to see moving particles colored by air temperature. Use **Pause particles** to pause both particle layers.
Live APIs uses HARMONIE 2 m temperatures and 10 m wind from the same forecast hour
across the study area. Saved datasets uses an illustrative temperature gradient.
Colors show differences from the median temperature of all available samples.
The building-scale solver and district API are retained as development tools.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in build/
```

## 3D Tiles workarounds (deck.gl 9.4, loaders.gl 4.5)

- `src/lib/rotterdam-tile3d-layer.js`: draws 3D Rotterdam's composite tiles (`.cmpt`), places
  its instanced trees, fetches the shared tree models from next to the tiles, and moves models
  by a tileset's `zOffset`. 3DBAG's heights are above the ellipsoid, so it moves down ≈ 43 m
  (approximate); 3D Rotterdam's ground is already at 0.
- `src/lib/glb-meshopt.js`: decompresses 3DBAG's meshopt GLBs before loading; loaders.gl
  returns broken triangle indices for them.
- 3D Rotterdam's LoD2 buildings load with `maximumScreenSpaceError: 2` (default 8): the
  simplified levels 14 and 15 look shattered, so full-detail tiles load from district zoom on.
  At city-wide zoom the coarse levels still show.
- 3D Rotterdam's *textured* LoD2 set isn't used: its tiles contain a Cesium-only vector part
  (`vctr`) that loaders.gl can't parse.
- deck.gl draws inside MapLibre's canvas (`interleaved: true`), so the 3D models move with the
  basemap in the same frame and share its depth. deck.gl 9.4 reads `map.transform.height`, which
  MapLibre 6 dropped; `shimTransform` in `MapLibreMap.svelte` puts it back.

## Adding things

A layer: an entry in `src/lib/layers.svelte.js`, then draw and toggle it in
`src/lib/MapLibreMap.svelte`. A 3D Tiles source: `src/lib/tiles3d.js`. A camera preset:
`src/lib/places.js`.

## Earlier district wind prototype

GPU wind particles over the Afrikaanderwijk (640 m × 640 m around the pilot area), with
toggles for pedestrian wind comfort, air temperature and a traffic plume from Paul
Krugerstraat. The wind comes from one of two sources, switched in the panel:

- **Live solver** (default): a coarse lattice-Boltzmann LES that runs on your GPU in the page
  and re-solves the flow when you turn the wind. Orange banner: *not validated*.
- **Precomputed (fake)**: the placeholder dataset below, standing in for offline PALM-4U,
  OpenLB or ENVI-met runs. Red banner: *placeholder physics*. Only this mode has temperature
  and concentration so far.

The saved regional map and GPU view can run on a static host. Live data and local decision checkers require the FastAPI backend described above.

### Live solver

`src/lib/windsim/lbm.js`: D3Q19 lattice Boltzmann with BGK collision and a Smagorinsky eddy
viscosity (C_s = 0.17), in WebGL2 fragment shaders. Lattice Boltzmann needs cubic cells, so the
solver regroups the dataset's 2.5 m layers into 5 m cubes: 128 × 128 × 12 cells over the same
640 m × 640 m × 60 m, with the building mask resampled. The pedestrian level is the lowest
cell (0–5 m). The 19
populations per cell sit in five RGBA32F 3D textures; one time step draws all 24 layers, each
fragment pulling its populations from its neighbours and relaxing them. A last pass writes the
velocity in m/s and the mask into the RGBA16F texture the particles read.

Boundaries: buildings and ground are bounce-back walls; whatever enters from outside (sides
and top) is the undisturbed power-law inflow profile (exponent 0.3). The inflow is 0.05
lattice units at 10 m; with the flow taken as Reynolds-independent, the result is scaled to the
speed slider. Turning the direction lets the running flow adapt (about 5–10 s to settle).
The panel shows steps per second and whether the pedestrian-level mean speed has settled
(at least two flow-throughs and < 0.5% change per second). The page gives the solver as many steps per frame as keep about
60 fps, and at most 3 once it has settled.

Checked in the Claude browser pane on an M4 Pro: about 1,400 steps/s while settling and 360/s
once settled, at 100–120 fps (400k particles: about 100 fps); a restart settles in about 5 s.
With a 5 m/s south-west wind the mean speed in the lowest cell is 0.63 m/s (about 20% of open
terrain at 1.75 m) with peaks of 3.3 m/s, and above the roofs the wind stays within 1.4× the
inflow. Not compared with measurements or another model.

Caveats (why the banner says *not validated*): 5 m cells resolve blocks and streets, not the
flow along walls, and the lowest cell spans 0–5 m, so "pedestrian level" is that cell's mean;
buildings are staircased to 5 m in height; no wall functions or surface roughness; the inflow
has no turbulence; no buoyancy, temperature or pollutant transport yet (the plume particles
are coloured by age). Next steps: a passive scalar for the plume, finer cells (2.5 m cubes are
4× the cells and memory), a sponge layer at the outflow, and a comparison with a PALM-4U run of
the same area.

### Precomputed placeholder field

> **Placeholder physics.** The wind, temperature and concentration in this mode come from a
> fake flow model (`scripts/windsim-fake.js`), not from a simulation. The page says so in a red
> banner while the dataset's manifest has `"synthetic": true`.

```bash
npm run windsim:fake   # generates the earlier district prototype dataset
npm run windsim:fake -- --force   # write it again, e.g. after changing the script
```

The placeholder field goes to `static/windsim/afrikaanderwijk-fake/` (gitignored, ≈ 21 MB).
Buildings come from the 3DBAG WFS (LoD1.2 footprints, height = 70th-percentile roof minus
ground); if that fails, from `data/windsim/afrikaanderwijk-buildings.geojson`.

What the fake model does: a power-law inflow (exponent 0.3), slowed in made-up wakes behind
buildings, made divergence-free per horizontal layer with a pressure projection, plus a
rule-of-thumb up- and downdraft on windward faces. Temperature: hourly base plus up to 2 °C
where it's sheltered and 1.5 °C where it's built up. Concentration: a steady 2D
advection-diffusion plume at 1.75 m from the street, scaled to 15–75 µg/m³.

Controls and what they do to the data:

- **Direction**: 8 precomputed cases (every 45°). In between, the page mixes the two nearest
  cases' wind vectors, which is an approximation.
- **Speed**: scales the wind linearly from the cases' 5 m/s at 10 m. That holds roughly for
  neutral flow at high Reynolds numbers, not for buoyant (heat-driven) flow. The plume's
  excess concentration is divided by the same factor (a line source dilutes as 1/U).
- **Time**: steps through the output times of the time-varying variables (T, c); the wind is
  steady per case. Play also advances the time every 6 s.
- **Particles**: 5k–400k wind particles; the plume adds a third as many.
- **Wind comfort**: Lawson LDDC classes (sitting < 4, standing 4–6, strolling 6–8, business
  walking 8–10, uncomfortable > 10 m/s) applied to the one wind on screen. A real comfort
  assessment uses the annual exceedance (5% of hours) over all directions with a local wind
  climate (KNMI station Rotterdam), which needs all cases and a wind rose.

How it draws: `src/lib/windsim/particles.js` is a MapLibre custom layer in raw WebGL2. Each
wind case is a 3D float texture (u, v, w, building mask). A transform-feedback pass moves all
particles on the GPU every frame (second-order Runge-Kutta plus a small random walk) and
respawns those that age out, leave the grid or hit a building; a second pass draws each as a
streak along its velocity (at most 12 m long). Overlays are 128 × 128 images, one pixel per
cell. In the Claude browser pane on an M4 Pro it held 120 fps with 533k particles.

### Wind simulation data format (`windsim-grid`, version 1)

A dataset is a folder with a `manifest.json`, a building mask and one binary file per
variable, case and time step. Readers and writers: `src/lib/windsim/format.js` (browser,
generator) and `src/windsim/convert_to_windsim.py` (converter).

```
afrikaanderwijk-fake/
  manifest.json
  mask.bin                 uint8 [nz][ny][nx], 1 inside a building
  buildings.geojson        optional: the footprints used, with `h` in m above ground
  d000/u_0000.bin          one folder per case (inflow condition)
  d000/v_0000.bin
  d000/w_0000.bin
  d000/T_0000.bin … T_0003.bin
  d000/c_0000.bin … c_0003.bin
  d045/…
```

Grid: x east, y north, z up, in metres from the south-west corner `origin` (lon, lat). Cell
(i, j, k) is centred at ((i + ½)·dx, (j + ½)·dy, (k + ½)·dz) above ground; layers are uniform.
Local metres ↔ lon/lat is an equirectangular projection about the origin. Values are
little-endian with x varying fastest: `index = i + nx·(j + ny·k)`; a 2D slice is [ny][nx].

Manifest fields:

| Field | Meaning |
|---|---|
| `format`, `version` | `"windsim-grid"`, `1` |
| `synthetic` | `true` for placeholder values; the viewer shows the warning banner |
| `title`, `notes` | free text; `notes` says how the data was made |
| `origin` | `{ lon, lat }` of the grid's south-west corner |
| `grid` | `{ nx, ny, nz, dx, dy, dz }` in cells and metres |
| `times` | `[{ t, label }]`: seconds since the start, and a display label |
| `cases` | `[{ id, direction_deg, reference_speed, reference_height }]`, one per run; direction is where the wind comes from, clockwise from north |
| `variables` | per name: `unit`, `dims` (`"zyx"` 3D or `"yx"` a slice at `height` m), `dtype` (`int16`, `uint16`, `uint8`, `float32`), `scale` and `offset` (value = stored · scale + offset), `steady` (one file per case, `_0000`, valid at every time) |
| `path` | file template, `"{case}/{var}_{t}.bin"`, `{t}` a 4-digit time index |
| `mask` | `{ file, dtype: "uint8", dims: "zyx" }` |
| `buildings` | optional GeoJSON file name |
| `sources` | optional `[{ type: "line", name, coordinates: [[lon, lat], …] }]` emission sources |

Variables the viewer uses: `u`, `v`, `w` (m/s, 3D, steady) and optionally `T` (°C) and `c`
(µg/m³) as slices at 1.75 m. Stored as `int16` with scale 0.002 m/s for wind, 0.01 °C and
0.01 µg/m³, so one 128 × 128 × 24 case is 2.4 MB.

Real output: `python src/windsim/convert_to_windsim.py palm OUT RUN.nc --case d225 --direction 225 --ref-speed 5`
(or `openlb`), once per inflow direction into the same folder. The writer works
(`… selftest`); the PALM-4U and OpenLB readers are stubs with TODO lists (unstaggering, uniform
layers, rotation, averaging, units). The retained `src/lib/windsim/WindMap.svelte`
component reads this format when supplied with a dataset URL.

If the data outgrow static files, a server (for example Rust with axum) can serve the same
URLs, slicing on request, without changing the viewer.

## Industrial plumes, screening (`/plume`)

> **Screening model of industrial point sources only.** One steady wind, flat terrain, no
> chemistry (NOx as emitted), assumed stack heights. Traffic, shipping and background are not in
> it, so it is not the air quality anyone breathes, and it does not feed the planting ranking
> (see `.scratch/regional-plume/spec.md`). The page says so in an orange banner.

Where the port's stacks blow, and who lives, learns or is cared for there. The 94 facilities in
the Rotterdam port and city that report air emissions for 2024 are coloured by sector. Their
plumes drift as particles with the wind, direction, speed and atmosphere you set. A
ground-level concentration overlay (200 m cells over 48 × 20 km) is computed in the browser in
about 50 ms. The panel then counts residents, children and over-65s, schools, day nurseries,
hospitals and care homes above a chosen level, and lists the sites with the highest contribution.

- `src/lib/plume/gaussian.js`: the plume model. It uses Briggs urban σy and σz (McElroy–Pooler),
  Briggs plume rise and a power-law wind profile for six stability classes (A–F). Concentration
  reflects at the ground, and is mixed evenly once the plume fills the mixing layer. Tests:
  `npm test`; the centreline value is checked against a hand calculation.
- `src/lib/plume/PlumeParticles.js`: stateless GPU particles. Each particle's position comes from
  the same σ curves, so the particle cloud has the model's spread.
- `src/lib/plume/exposure.js`: samples the field at CBS squares and sites.

**Data** (`npm run plume:data` downloads it, about 2 minutes; `predev`/`prebuild` only copy the saved
`data/plume/rotterdam.json`):

| What | Source | Licence |
|---|---|---|
| Facilities, emissions per pollutant (2024) | [Emissieregistratie](https://www.emissieregistratie.nl): facility points from its GeoServer, emissions from its API | free reuse, "Bron: Emissieregistratie" |
| Residents, under 15, 65+ on 100 m squares (2024) | CBS vierkantstatistieken via PDOK OGC API | CC BY 4.0 |
| Schools (primary, secondary) | DUO, geocoded with PDOK Locatieserver | CC BY 4.0 |
| Day nurseries (KDV) | Landelijk Register Kinderopvang, by BAG id | CC0 |
| Hospitals, care homes | OpenStreetMap, via `scripts/plume-osm.py` (pyosmium, Geofabrik extract) | ODbL |

**Stacks are assumed.** The registers give each facility one location and its yearly
emissions, not stack heights or flue gas heat. `scripts/plume-sectors.js` sets a stack per sector
(power plants 150 m with hot flue gas, tank storage 15 m and cold). It also applies one rule: a
facility emitting more than 20 t NOx a year burns fuel, so it gets at least a 40 m warm stack.
This applies to Alco Energy and ADM, whose activity codes are fuel wholesale and food.
Stack height changes the nearby peak several times over, so real stack data from permits is the
first thing to add.

**Gaps:**
- CBS suppresses small counts, so residents per age group are undercounts.
- OSM lists only some care homes (63).
- Everything outside the dashed area is left out, even where the particles carry on, for
  example towards The Hague.
- Still to come: a "typical year" view weighted by KNMI hourly winds (station 344, ready to
  download), and NO₂ instead of NOx.

Checked in the browser pane: with a 5 m/s south-west wind and neutral air, the highest NOx
contribution is 33 µg/m³, near the Pernis refineries. 489,330 residents get at least 1 µg/m³,
and the highest-ranked sites are schools in Pernis. With a north-east wind the plumes go out to
sea and that drops to 35,315.
