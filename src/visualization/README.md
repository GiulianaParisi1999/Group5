# Visualization: Rotterdam map and urban wind prototype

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

## Urban wind prototype (`/windsim`)

GPU wind particles over the Afrikaanderwijk (640 m × 640 m around the pilot area), with
toggles for pedestrian wind comfort, air temperature and a traffic plume from Paul
Krugerstraat. The wind comes from one of two sources, switched in the panel:

- **Live solver** (default): a coarse lattice-Boltzmann LES that runs on your GPU in the page
  and re-solves the flow when you turn the wind. Orange banner: *not validated*.
- **Precomputed (fake)**: the placeholder dataset below, standing in for offline PALM-4U,
  OpenLB or ENVI-met runs. Red banner: *placeholder physics*. Only this mode has temperature
  and concentration so far.

The site stays static either way: no backend.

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
has no turbulence; no buoyancy or temperature. Next steps: finer cells (2.5 m cubes are 4× the
cells and memory), a sponge layer at the outflow, and a comparison with a PALM-4U run of the
same area.

### NOx in the streets (live)

With **NOx in the streets** on, the live solver also carries two pollutants on the resolved
flow (ticket 03):

- **Port industry, blown in:** the regional screening model of `/plume` (industrial stacks
  only, neutral air, the same wind) gives the NOx arriving at each height. It's averaged
  along the sides the wind blows in through, and enters the tile there.
- **Traffic, Paul Krugerstraat:** a line source along the street in the lowest cell.
  Assumed: 10,000 vehicles a day (slider) and NOx 0.29 g per vehicle-km (about 95% light
  vehicles at 0.2 and 5% heavy at 2 g/km, city traffic). These are orders of magnitude, not a
  Rotterdam traffic count: the official Dutch factors are in TNO 2024 R11049 (SRM factors).

How: `src/lib/windsim/lbm.js` adds a D3Q7 advection–diffusion lattice for each pollutant, in
four more RGBA32F textures, stepped right after the flow. Diffusivity is 0.015 lattice units,
about 7.5 m²/s at 5 m/s, plus the LES eddy viscosity over a turbulent Schmidt number of 0.7.
Lower values give negative concentrations near the source. Buildings and ground don't let
pollution through; the upwind sides let the inflow in; the other sides and the top are zero
gradient. Traffic is solved at the reference speed and scaled by 1/U for the slider.
`src/lib/windsim/pollution.js` holds the inflow and the line source (tests in
`pollution.test.js`). The ground map is the lowest cell (0–5 m), read back once a second.
Particles in 3D are coloured by the NOx at their position; clean air fades.

Checks:

- **Mass balance:** `verify/regional-plume-03/mass-balance.js`, run in the browser. In an empty
  domain with a west wind and a line source across the width, the exact flux through planes
  downwind is 1.004–1.027 of the source. The first version lost 18%: for a wind from exactly
  270°, `cos` gives 1.8e-16, so both sides parallel to the wind counted as upwind and let clean
  air in.
- **Browser pane:** with a wind from 255° at 5 m/s the industry brings 4.0 µg/m³ to the upwind
  side. At 1.75 m the mean is 4.3 and the highest 8.1 µg/m³, by Paul Krugerstraat; traffic
  alone peaks at 4.1. From 225° (south-west) almost nothing arrives from the port, which lies
  to the west. 120 fps; the solver runs about 360 steps/s with the pollutants, against 950
  without.
- Not compared with a Luchtmeetnet station yet. The level is too low by design: no
  background, shipping or other streets.

### Precomputed placeholder field

> **Placeholder physics.** The wind, temperature and concentration in this mode come from a
> fake flow model (`scripts/windsim-fake.js`), not from a simulation. The page says so in a red
> banner while the dataset's manifest has `"synthetic": true`.

```bash
npm run dev            # writes the placeholder field first (≈ 15 s, once), then http://localhost:5173/windsim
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
layers, rotation, averaging, units). Copy the result into `static/windsim/<name>/` and point
`DATASET` in `src/routes/windsim/+page.svelte` at it.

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
- Still to come: NO₂ instead of NOx.

### Plumes in 3D (`/plume3d`)

The same model and controls as `/plume`, among the 3D city. It starts low over Pernis, looking
west towards the Botlek. Building choice:
- 3D Rotterdam LoD2, with optional trees: municipality only, which includes the port;
- 3DBAG: all of the Netherlands, so Schiedam and Vlaardingen too, with the approximate 43 m
  height shift;
- OpenStreetMap extrusions;
- none.

The 3D Tiles code is shared with the main map in `src/lib/city3d.js`. The plume particles are
moved above deck.gl's layers, so buildings hide only the particles behind them.

### Typical year

The **Typical year** switch shows the yearly mean: every hour of 2015–2024 at KNMI station 344
(Rotterdam Airport) gets its own steady plume, and the hours are averaged.

- **Stability per hour:** each hour gets a Pasquill class from the Turner rules (US EPA). By day
  it depends on wind speed and sunshine (KNMI global radiation); at night on wind speed and cloud
  cover. Overcast hours, and the 34 hours without cloud data, count as neutral. Over the ten
  years: neutral 74%, stable 11%, unstable 14%.
- **Bins:** hours are grouped into 10° direction × stability bins, 216 in all. Each bin keeps its
  share of the year and the harmonic mean of its wind speeds, since concentration scales with
  1/u. The 2,158 calm or variable hours are spread evenly over all directions.
- **Speed:** concentration is linear in each stack's emission, so a worker computes every
  stack's yearly field for 1 g/s once. That takes about 8 s, and the page stays at over 100 fps
  meanwhile. Changing the pollutant or sectors afterwards is a weighted sum, about 20 ms. The
  particles are hidden in this mode, as they can show only one wind.
- **Code:** `src/lib/plume/climate.js` and `climate-worker.js`; the climate is built in
  `scripts/plume-data.js` and stored in the dataset under `climate`. The test checks the yearly
  mean against a hand-worked two-wind year.

The wind rose uses 30° sectors, each exactly three 10° bins. The most common directions are 240°
(14.5% of hours) and 210° (14.3%): south-west, as expected for Rotterdam.

Checked in the browser pane: the yearly NOx contribution peaks at 11 µg/m³, and 454,165
residents get at least 1 µg/m³. The highest-ranked sites are in Rozenburg, between the Botlek
and Europoort. For SO₂ the yearly peak is 5.9 µg/m³, and 3.5 µg/m³ without the refineries.

Checked in the browser pane: with a 5 m/s south-west wind and neutral air, the highest NOx
contribution is 33 µg/m³, near the Pernis refineries. 489,330 residents get at least 1 µg/m³,
and the highest-ranked sites are schools in Pernis. With a north-east wind the plumes go out to
sea and that drops to 35,315.

## Smog episode triage (`/smog`)

A real stagnant-air episode over Rotterdam, hour by hour: the January 2017 winter smog
(20–25 January, 144 hours), replayed with the 2024 emissions of the regional dataset ("what if
this weather came back"). The page answers: who to warn first, and which sources to ask to cut
back during the stagnant hours.

```bash
npm run plume:episode   # KNMI, ERA5 (Open-Meteo) and Luchtmeetnet → data/plume/episode-2017-01.json
```

- **Weather per hour:** wind and Pasquill class from KNMI station 344, as for the typical year,
  and the mixing height from ERA5 (boundary-layer height over the city, via Open-Meteo). Mean
  wind 2.3 m/s, 15 calm hours, mean mixing height 169 m, down to 15 m on calm nights.
- **The lid** (`gaussian.js`, `met.mix`): the mixing height is taken as at least 100 m over the
  city (`URBAN_MIN_MIX`). A plume that rises above it does not reach the ground that hour; one
  below it is reflected at the ground and the lid until it is well mixed. Each hour's steady
  plume is followed for 6 hours of travel. Build-up from day to day is not modelled.
- **Finding:** under the lid it is the low stacks that reach people, not the big emitters. With
  NOx at 1 µg/m³, switching refining or power off in the stagnant hours avoids 0% of the
  person-hours (their 100–150 m stacks sit above the lid); storage and transport (15–40 m, 199 t
  NOx a year) avoids 24%. Stack heights are assumed per sector, so this rests on that assumption.
- **Action:** in stagnant hours (wind ≤ 2 m/s and lid ≤ 200 m, 72 of 144), cut a share of the
  chosen sectors' emissions. Default: half of metals, storage and transport, and other industry.
  For PM10 at 5 µg/m³ that avoids 49% of the person-hours and of the child-hours above the level.
- **Triage list:** sensitive sites ranked by hours above the level; a click goes to the first
  such hour.
- **Check against measurements:** episode means at the Luchtmeetnet stations against the model.
  For SO₂, the industrial tracer, the model ranks the four stations in the measured order
  (Spearman ρ = 1.0, only four stations): Geulhaven most, Hoogvliet least. Magnitudes are 6 to
  400 times lower than measured (background, ships and 2017 emissions are not in the model). Hourly timing at a point is not
  reproduced (r ≈ 0): one airport wind misses narrow plumes. Geulhaven measured 326 µg/m³ SO₂ at
  noon on 21 January as the lid lifted to 335 m; the model has the Pernis plume about 40° off.
- **Speed:** a worker computes the 144 hourly fields in about 1–3 s whenever the pollutant or
  the sectors change; level, share and hour then update at once.
- **Code:** `src/lib/plume/episode.js`, `episode-worker.js`, `SmogView.svelte`,
  `SmogControls.svelte`, `SmogTriage.svelte`; tests in `episode.test.js` and
  `gaussian.test.js`.
