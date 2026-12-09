# Citywide air and tree triage: implementation plan

> **For agentic workers:** Use `superpowers:executing-plans` for inline execution or `superpowers:subagent-driven-development` if delegation is requested. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Citywide implementation is planned. The saved Afrikaanderplein demo is available now; its detailed checklist below includes planned upgrades.

**Goal:** Let a planner choose an area in the integrated 3DBAG Viewer, get an explained tree shortlist based on heat and pollution evidence, and compare simulated shade and field checks across scenarios. Introduce planting and maintenance cost rows for future estimates.

**Architecture:** Stream city buildings in the online 3DBAG Viewer. The analysis service takes the chosen polygon, loads the relevant data, and runs shared screening, ranking and scenario comparison. It returns layers and results keyed to that selection. Keep the existing 2D/3D files as the offline Afrikaanderplein fallback.

**Tech stack:** Upstream 3DBAG Viewer (Vue/MapLibre/Three.js), 3DBAG 3D Tiles, GeoJSON, Python 3.12 with GeoPandas, Shapely and Rasterio, CityJSON 2.0. Keep the existing Three.js/SVG build for offline use. Use `pytest`, Chromium and `cjval` for checks.

**Project note:** [[4TU Hackathon]]

**Pilot documentation:** On the [offline viewer branch](https://github.com/GiulianaParisi1999/Group5/pull/1), `README.md` explains how to open the saved demo and `data/pilot/sources.md` records its inputs. Pilot paths below refer to that checkout until the PR merges.

**Spec:** [[Citywide Air and Tree Triage Specification]]

**Plain-language guide:** [[Citywide Air and Tree Triage Overview|Software diagram, functions and build order]].

## Citywide build order

The first online milestone is a real shortlist for a user-drawn, non-pilot Rotterdam area. Prove dynamic selection, input preparation and ranking together before adding the Amsterdam adapter. The [[Citywide Air and Tree Triage Specification#Citywide acceptance criteria|citywide acceptance criteria]] define the two-city release.

- [ ] **Integrate the viewer and boundary controls (CITY-1).** Use an adapted or self-hosted 3DBAG Viewer. Start with Rotterdam, then add Amsterdam as a city choice in the same viewer. Support draw, redraw and GeoJSON import at runtime. Enforce analysis limits (max 25 ha, max 1 km bounding-box side, max 500 coordinate positions; whole selection inside chosen municipality). Check the previewed boundary and a picked BAG ID, and reject invalid/oversized/out-of-bounds selections with a reason.
- [ ] **Prepare inputs for the selected area (CITY-2).** Use one area request and municipal adapters for Rotterdam Bomen and Amsterdam `app:stamgegevens`. Verify access, reuse terms, present-stem semantics and completeness. Test incomplete and verified-empty inventories, stale responses when switching selections, and screening context beyond the polygon.
- [ ] **Generate the shortlist (CITY-4).** Reuse the pilot clearance and overlap rules. Apply the recorded priority scales and 2:1 heat-to-NO₂ weight (`PET 30-55 °C`, `NO₂ 0-30 µg/m³`, clamp to bounds), increasing score by marginal crown area and breaking ties by `site_id`. Verify repeatability, both single-layer modes, and the withheld state. Confirm geometry/spacing, explanations, and actual counts when the 10- or 20-tree scenario cannot be filled.
- [ ] **Show the evidence and layer controls (CITY-3).** Show Climate Impact Atlas PET 2022 (2 m) and RIVM annual NO₂ backgrounds with relevant KNMI and, where available, Luchtmeetnet station data. Implement the [[Citywide Air and Tree Triage Weather Layers|weather overlay plan]] with independent wind and cloud switches. Test camera-following forecasts after import and preserve the selected area, shortlist and budget.
- [ ] **Simulate added shade (CITY-5).** Compare shadows for the fixed ranked layouts on mapped ground-level BGT `voetpad`/`voetgangersgebied` surfaces at 1 July 2025 16:00 CEST. Check simple geometry, zero proposed trees, overlapping shadows, and missing inputs. Verify a numeric result on a real non-pilot area, with sun position, assumptions, and baseline type visible.
- [ ] **Compare scenarios (CITY-7).** Add the Baseline/10/20 matrix using the shade result and the actual stems. Include planting and maintenance rows with their unavailable state and keep other environmental changes labelled unmodelled. Add rate sourcing and estimate calculations later.
- [ ] **Verify both cities and the exchange (CITY-2, CITY-8).** Run the full flow on a new area in each city with both priority layers covering every eligible site. Check the same site details in 2D and 3D, separate building and tree LoD controls, and CityJSON validation and coordinate parity.
- [ ] **Keep the saved demo (CITY-6).** Recheck archived Afrikaanderplein from disk with no network, including the 2D fallback. Use this snapshot for the five-minute pitch.

## Afrikaanderplein reference scope

- The reference dataset covers 500 × 500 m. Preserve its 3DBAG snapshot and building LoDs; analysis uses EPSG:28992 and the 3D export uses EPSG:7415.
- Generate experimental shortlists and HTML in a separate location so the archived pitch inputs and outputs remain reproducible.
- Budgets are 0, 10 and 20, as prefixes of one deterministic rank order. Keep >2 m exclusion clearance, ≥6 m spacing to other proposed and known present stems, and a 4 m illustrative crown radius.
- Keep both HTML views self-contained and directly launchable from disk. For connected mode use a loopback service and `KNMI_EDR_API_KEY` from the environment. Building and opening the offline HTML files require neither the key nor the network.
- Station data are point observations. Do not equate 50 m green cover to temperature, infer changes in NO₂ or ambient CO₂, or apply the SimStadt case results to these trees.
- Start from `main` once [PR #1](https://github.com/GiulianaParisi1999/Group5/pull/1) is merged. If work starts earlier, use its `city-viewer-01` head as the dependency and keep the follow-up review separate.

**Reference demo staffing (8–10 hour window):** One teammate takes the inventory and export (Tasks 1–2, about three hours); a second takes the UI using a small CityJSON fixture first (Task 3, about four hours); the third takes KNMI refresh and verification (Task 4, about three hours). Integrate the weather UI after the layer controls land and reserve the last two hours for the offline rehearsal and fixes. Citywide phases extend beyond this pitch estimate.

## Planned pilot upgrades and acceptance

| Deliverable | Dependency | Evidence to record |
|---|---|---|
| Task 1 · Run autonomous triage | Existing pilot GeoPackage and municipal Bomen service | AC-2: clearance boundary tests and a repeatable, explained shortlist generated from pinned data without hand-picking sites. Confirm REST reuse terms before publishing the point extract. |
| Task 2 · Export tree CityJSON | Task 1 CSV and pinned AHN terrain; begin with a fixture | AC-4: `cjval` result plus a coordinate and elevation comparison against CSV and AHN. |
| Task 3 · Render scenarios and layers | Tasks 1–2 for real data; begin with small fixtures | AC-1, AC-3, AC-4 and AC-5: baseline provenance, budget totals, selection and layer checks from both views. |
| Task 4 · Refresh station observations | Start API fixture and key setup immediately; integrate after Task 3 | AC-6: authenticated refresh and cached, stale and failed refresh cases. Record fixture success separately if the registered key is unavailable. |
| Pitch handoff | Tasks 1–4 | AC-7: offline walkthrough and WebGL-disabled fallback. Run the connected walkthrough alongside it when authenticated access is available. |

## Review focus

Two issues were reproduced on the offline viewer branch: opening the [SimStadt reference](https://github.com/GiulianaParisi1999/Group5/blob/8913140573541a9b1ea471a4300fa0a48a859129/src/viewer/index.html#L77) and returning resets the budget and evidence layer (AC-5), and the [saved-page rebuild](https://github.com/GiulianaParisi1999/Group5/blob/8913140573541a9b1ea471a4300fa0a48a859129/src/fetch_cityjson.py#L101) can succeed when the last supplied page still advertises a successor.

1. A municipal tree just inside the 6 m clearance excludes a candidate; a tree at exactly 6 m or marked absent does not (Task 1).
2. A tree beyond the display boundary can still exclude a proposed stem; missing, truncated or mismatched inventory must never be treated as an empty census (Task 1).
3. Missing AHN elevations must not turn into zero NAP; invalid coordinates, duplicate site IDs and stale model/CSV pairs must fail with the site ID (Task 2).
4. A hidden tree, building or thematic cell must never catch a click or leave stale details after a budget or layer change (Task 3).
5. A station with wind but no temperature still displays; an older timestamp, malformed response or failed refresh cannot appear current or overwrite the last good snapshot. A successful refresh preserves the presenter’s map state (Task 4).

## Task 1 — Screen against present municipal trees

**Files:** `src/fetch_existing_trees.py`, `src/rank_trees.py`, `src/tests/test_rank_trees.py`, `src/tests/test_fetch_existing_trees.py`, `data/pilot/existing_trees.gpkg`, `data/pilot/proposed_trees.csv`, `data/pilot/sources.md`.

**Interface:** `read_existing_stems(path: Path) -> GeoDataFrame` reads `existing_trees.gpkg`, layer `existing_stems` (EPSG:28992 points, unique municipal `tree_id`). Add an optional `existing_stems: GeoDataFrame | None = None` argument to `eligible_sites` and optional `--existing-stems` to the ranker. Add a trailing `nearest_existing_stem_m` CSV column, blank if no inventory was used. Continue to accept older CSVs in both viewers.

- [ ] Write `test_existing_stem_clearance`: a candidate at 5.99 m is excluded; one at 6.00 m is allowed even if the existing stem lies outside the pilot. Write `test_download_rejects_partial_or_wrong_crs_inventory`: expected record count differs, transfer limit is reached, or CRS is not RD New; assert the output is not replaced. Include a record marked `Niet aanwezig` and assert it is excluded from screening.
- [ ] Run `python -m pytest -q src/tests/test_rank_trees.py src/tests/test_fetch_existing_trees.py` and confirm the new cases fail before the change.
- [ ] Add the municipal snapshot command, using `/0/query` with `where=AANWEZIGHEID = 'Aanwezig'`, RD New envelope `93670,434870,94230,435430`, source IDs, and point geometries. Compare the returned unique ID set with a matching `returnIdsOnly` query; fetch missing pages/batches or fail before replacing output. Record retrieval time, source URL, filter and count. Confirm publication terms against the catalogue and service.
- [ ] Apply `>= STEM_SPACING_M` against the full inventory before ranking. Keep `rank_sites` and existing optional actual-canopy logic. Surface the nearest-stem distance and existing field checks. Leave an explicit “Existing municipal trees not assessed” status when the old path is used.
- [ ] Re-run the targeted tests and compare the generated CSV with the [[Citywide Air and Tree Triage Specification#Read-only Afrikaanderplein trial|read-only trial]]. Check the original ranks 1 and 2 are absent with the research snapshot, all chosen stems comply and the 10 is the prefix of 20. Compare the crowns with the checked 3DBAG footprints and report any overlap. Keep the archived pitch snapshot available.
- [ ] Commit `feat: screen proposed sites against Rotterdam tree inventory`.

## Task 2 — Export the trees at LoD0 and LoD1

**Files:** `src/export_trees.py`, `src/tests/test_export_trees.py`, `data/pilot/proposed_trees.city.json`, `data/pilot/sources.md`.

**Interface:** `build_tree_cityjson(recommendations: Path, terrain: Path) -> dict`. CLI: `python -m src.export_trees --sites … --terrain … --output …`. Same `site_id` and `rank` as the CSV. `attributes` include `rank`, `height`, `crownDiameter`, `marginal_crown_m2`, and `status: "proposed"`. LoD0 contains one stem-base vertex index. LoD1 contains triangular faces with per-face bark or leaf material. The transformed XY anchor is RD New, with the AHN stem-base Z in metres NAP.

- [ ] Write `test_tree_export_matches_csv_and_terrain` using a tiny EPSG:28992 raster: assert the transformed anchor, 8.2 m height, 8 m diameter, two LoD values, material assignments, and valid boundary indices. Add cases for negative but valid NAP elevation, raster NoData/outside extent, repeated site IDs/ranks, header-only CSV, and wrong raster CRS.
- [ ] Run `python -m pytest -q src/tests/test_export_trees.py`; confirm the new tests fail.
- [ ] Implement export using an octagonal tapered trunk (0.55 m bottom radius, 0.34 m top radius, 4.5 m high) and a faceted crown (4 m widest radius at 5.2 m, tip at 8.2 m above the base). Use a fixed integer-millimetre transform and deterministic face/vertex order. Internally triangulate caps and oriented faces; keep two material indexes. Fail before replacing the output for invalid input or missing terrain. Validate the authoritative AHN4 tile/clip for the *updated* site list; build from a pinned AHN4 DTM source clip and record the service, edition, resolution, coordinate systems and checksum for regeneration.
- [ ] Run the tests and `cjval data/pilot/proposed_trees.city.json`. Inspect the transformed coordinates and actual stem-base elevations at every published site.
- [ ] Commit `feat: export proposed trees as two-level CityJSON vegetation`.

## Task 3 — Show selectable dots, shapes and map layers

**Files:** `src/render_demo.py`, `src/briefing.html`, `src/render_viewer.py`, `src/viewer/index.html`, `src/viewer/viewer.js`, `src/viewer/scene.js`, `src/viewer/viewer.css`, `src/tests/test_render_demo.py`, `src/tests/test_render_viewer.py`, generated `data/pilot/briefing.html` and `data/pilot/viewer.html`.

**Interfaces:** Both generators accept optional `--existing-stems`; 3D accepts optional `--trees`. `pilot_payload` exposes `ground.existing_stems` (scene-centred XY) and the tree export. When supplied, verify CityJSON IDs, ranks and transformed anchor XY match the CSV before embedding. Keep existing CLI behaviour when optional arguments are absent. Update the Three.js API to `setLayers(visibility, thematicLayer)` and `setTreeLod("0" | "1")`; keep building `setLod` independent.

- [ ] Extend the renderer fixtures to assert SVG dots use the CSV anchor, the two HTML files reflect the same IDs and nearest-stem distances, and model/CSV mismatches fail before a page is written. Define Chromium checks for clicking a dot or 3D shape, toggling its layer off, changing LoD and lowering the budget, with expected inspector behaviour.
- [ ] Run `python -m pytest -q src/tests/test_render_demo.py src/tests/test_render_viewer.py` and run the new UI checks against the existing viewer to confirm the missing behaviour.
- [ ] Give 2D trees an SVG stem dot and keyboard/click selection tied to the existing details list. Replace the 3D proposal geometry from the hardcoded shapes when CityJSON is supplied: use the LoD0 point as the anchor and reuse the LoD1 faces/materials. Relative tree height is measured from the actual stem-base vertex, then placed at the flat display ground so trees do not float. Display this distinction in Help and keep the building model intact. Embed the tree file for a separate offline download.
- [ ] Add matching layer labels, legends and controls. Keep the two fills mutually exclusive so the annual NO₂ shading and green-cover shading stay legible. Preserve the layer choices when switching 3D map panels and retain the Objects preset. Draw context and evidence below the selectable markers in 2D; use visible layers only for Three.js raycasts. Render the existing trees in a separate style. Keep inactive or missing layers out of the hit list. Show the SimStadt summary and provenance inside the Evidence panel or a dialog so opening the reference keeps the map state. Read the text from the existing evidence and source files.
- [ ] Show the source and available capture or retrieval date for the building and municipal tree snapshots in both views. Label proposals separately and show the selected scenario's change in illustrated crown area relative to the 0-tree baseline. Verify the baseline asset counts and source dates stay the same when switching scenarios.
- [ ] Re-run the renderer and browser checks, including desktop, 390 px, WebGL-disabled fallback and testing from `file://` with no network. Verify 0/10/20 tree counts, same positions, independent LoD switches and separate fill legends. Build with `npm.cmd --prefix src/viewer ci` and `npm.cmd --prefix src/viewer run build`.
- [ ] Commit `feat: add tree detail and interactive pilot map layers`.

## Task 4 — Connect KNMI and update the twin in place

**Files:** `src/fetch_weather.py`, `src/serve_twin.py`, `src/tests/test_fetch_weather.py`, `src/tests/test_serve_twin.py`, both renderer pipelines and UI files, `data/pilot/evidence.json` only if a structured archive entry is needed, `data/pilot/sources.md`, `README.md`. Store `weather.latest.json` under the gitignored `verify/` directory as a local build input, with no private fields.

**Interface:** `parse_observations(payload: dict, stations: dict, *, fetched_at: datetime) -> dict`. Output: `source`, `fetched_at_utc`, `stations`, each row containing `id`, `name`, `longitude`, `latitude`, `observed_at_utc`, `temperature_c`, `wind_speed_m_s`, `wind_from_deg`. Timestamp and measurement fields may be null for unavailable observations. CLI: `python -m src.fetch_weather --output …` reads `KNMI_EDR_API_KEY`. Both renderers take an optional `--weather`; archive evidence remains separate.

- [ ] Write `test_selects_latest_values_from_one_timestamp_by_wigos` against a sampled CoverageJSON-shaped fixture: station order reversed, timestamps unsorted, newer all-null row, Geulhaven with wind only, and valid zero values. Check that returned values share a timestamp per station and filter by station ID. Add cases for empty responses, invalid range length/units, invalid or future dates, missing key, 401/403/429, timeouts, preservation of a previously saved snapshot, and observations older than 60 minutes.
- [ ] Run `python -m pytest -q src/tests/test_fetch_weather.py` and confirm the new cases fail.
- [ ] With a registered key, confirm both WIGOS IDs, names and coordinates against the official `/locations` metadata. Query `/locations/0-20000-0-06344,0-20000-0-06343` from `10-minute-in-situ-meteorological-observations` with an explicit UTC one-hour interval and `parameter-name=ta,ff,dd`. Send the key in `Authorization`; use a bounded timeout. Read each coverage by `eumetnet:locationId`, align its `t` axis with range values, and use the latest timestamp with any valid measurement for that station. Treat missing values as unavailable and special wind direction values as calm/variable only where metadata defines them. Refuse an all-empty refresh; if only one station updates, retain the previous observation for the other station. Replace the snapshot atomically after validation; failures report a concise reason without exposing credentials.
- [ ] Embed station observations in both outputs. Label the current build’s data **KNMI snapshot**, with an observation time in `Europe/Amsterdam`; show **Stale snapshot** when the observation is more than 60 minutes old at viewing time. Show **Recent observations unavailable** when there is no usable snapshot. Keep the independently dated historical heat example visible. Add a shared SVG-style locator containing the station coordinates and the transformed pilot outline. Compute station distances in RD New; select a station pin or keyboard control to show that station’s data. Station selection must never create a temperature field or change a tree score.
- [ ] Write loopback service and browser checks using two fixtures with consecutive observation times. Assert `GET /api/weather` returns the saved snapshot without calling KNMI; `POST /api/weather/refresh` returns the next validated snapshot. Assert concurrent refreshes share one upstream request and failures retain the previous data. In the browser, refresh from the 10-tree scenario and assert that the timestamp advances while the selected tree, budget, camera and layer visibility stay in place. Confirm the 2D view can read the shared snapshot.
- [ ] Run `python -m pytest -q src/tests/test_serve_twin.py` and the connected browser checks against the current build; confirm the missing endpoints and refresh control cause the expected failures.
- [ ] Implement `python -m src.serve_twin --pilot data/pilot --weather …`. Bind to `127.0.0.1`, serve the two generated HTML views from that origin, and use the same validated refresh function as the CLI. `GET /api/weather` reads the last valid snapshot; same-origin `POST /api/weather/refresh` refreshes and returns it. On a service error retain the previous snapshot and return an error status. Update only the station UI after **Refresh station observations**. Show when the service last checked; if KNMI has no newer observation, keep the observation timestamp and say “No newer reading.” The file-open views use the embedded snapshot without making requests.
- [ ] Run the service, fixture and browser checks. Record one authenticated smoke test if a key is available. The research request without credentials returned HTTP 401; production access remains to be verified. In offline Chromium, verify saved, stale and archive-only states. Confirm neither view includes credentials or needs external scripts.
- [ ] Commit `feat: synchronize digital twin weather with KNMI`.

## Pitch handoff

- [ ] On the pinned inputs, run `uv run --offline --python 3.12 --no-project --with-requirements src/requirements.txt --with rasterio python -m pytest -q -p no:cacheprovider`, rebuild both HTML files and check `git diff --check`. Compare generated files across repeat builds with the same input timestamps.
- [ ] Rehearse the connected pitch: generate the shortlist from the prepared data, explain one candidate and its field checks, compare 0/10/20 trees, then show the latest weather observation. Repeat from disk with networking disabled using the dated snapshot. Confirm the published SimStadt comparison is reachable offline without losing map state.
- [ ] Document the connected launch, offline fallback, and field shortlist in `README.md`.

## 3DBAG Viewer integration

**Status:** Required for citywide use. The recommended route is to adapt or self-host the upstream viewer. Validate the integration before choosing where to host it.

Use the [official 3DBAG Viewer](https://3dbag.nl/en/viewer?basemap=standaard&lod=lod22&rdx=84755.49116775503&rdy=446599.4480742301&ox=-862.4646669912406&oy=1089.3210024844363&oz=-713.092099342611) for an online building and basemap view of the pilot. The supplied link opens outside the study area. An [Afrikaanderplein LoD2.2 starting link](https://3dbag.nl/en/viewer?basemap=standaard&lod=lod22&rdx=93950&rdy=435150&ox=-400&oy=350&oz=-350) targets the pilot centre; confirm the camera framing in a browser before adopting it.

| Option | What it delivers |
|---|---|
| **Recommended: adapt or self-host the upstream viewer** | Stream city buildings, send the selected polygon to the analysis service, and show existing trees, recommendations, air evidence and shade in the same view. Validate one BAG feature and one proposed tree in both cities. |
| **Public viewer link or separate embedded view** | Useful for checking official building data. The citywide workflow would still need a supported way to share area selections and render the twin's own overlays. |

**Reuse points:** The [upstream repository](https://github.com/3DBAG/3dbag-viewer) uses Vue and a [MapLibre/Three.js layer](https://github.com/3DBAG/3dbag-viewer/blob/2c9accb3f3fcac7b6e5f0bd930a222cc0bccc0e8/docs/ThreeViewer.md) backed by [`vimoc`](https://github.com/3DGI/vimoc). The viewer documents RD New camera targets, `object-picked` metadata and a build-time manifest for LoD1.2, LoD1.3 and LoD2.2 3D Tiles. The manifest configures building datasets and startup views; prototype a custom layer for the twin's planting objects. The viewer and `vimoc` repositories are GPL-3.0; check obligations before distributing adapted code. 3DBAG data attribution is separate (CC BY 4.0).

**Decision checks:** Verify the pilot link and a selected-building link in desktop and mobile browsers. For a deeper integration, match the picked feature to a BAG ID in the existing twin; align a proposed stem in RD New/NAP with the online geographic map and reconcile height references before enabling terrain. Confirm the connected view preserves 0/10/20 tree budgets and KNMI refresh, and that both existing offline HTML views still work with networking disabled. Record which option the team chooses and which online services it needs.

## Area-based wind and cloud layers

[[Citywide Air and Tree Triage Weather Layers|Wind and cloud layer design]]. Add separate controls for regional wind arrows and a cloud-cover percentage. Enabled layers follow the camera; the analysed polygon stays fixed. Actual cloud motion needs timestamped satellite imagery and remains follow-up work.
