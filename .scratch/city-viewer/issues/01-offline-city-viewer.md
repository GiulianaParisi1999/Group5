# Afrikaanderwijk offline city viewer

Status: in-progress
Assignee: OpenCode
Branch: `city-viewer-01`

The pitch needs the CityJSON Ninja view from Hugo Ledoux’s presentation, with the actual buildings around Afrikaanderplein and the team’s proposed planting sites. Keep the compact object browser, blue 3D viewport, semantic roofs and walls, and click-to-inspect interaction from the supplied reference.

- [ ] The 500 × 500 m scene loads offline, uses attributed 3DBAG buildings, and offers the source levels of detail.
- [ ] Orbit, pan, zoom, reset, search, building selection, and surface inspection work in the viewer.
- [ ] Baseline, 10-tree, and 20-tree scenarios use the ranked CSV, showing the same positions, reasons, and totals as the 2D briefing.
- [ ] Low green cover and annual NO₂ can be displayed separately. The station observation, ambient CO₂, and SimStadt reference retain their stated scope.
- [ ] The 2D briefing remains available, including when WebGL cannot start.

## Comments

**Checks**

- Test page transforms and geometry indexes with a two-page fixture. Check the pilot extent, LoDs, whole-building footprints, attribution and offline download against the 3DBAG snapshot.
- Exercise camera controls, BAG search, expansion of building parts, and building and surface selection in Chromium. Inspect captures against the supplied Ninja reference.
- Compare ranks, coordinates, reasons and crown-area totals with `proposed_trees.csv` and the 2D briefing. Pick a plotted site and verify that reducing the budget hides out-of-budget sites.
- Compare the evidence layers with the GeoPackage, inspect each layer independently, and verify the evidence cards against the pilot evidence and the published SimStadt case.
- Open the generated file directly from disk with the network disabled. Check a 390 px viewport, WebGL startup failure, loss of the renderer after load, and the offline link in each direction.

**Verify** — `6cf08fc`

1. **Offline model and LoDs: pass.** The 500 × 500 m extract contains 665 buildings and 665 parts in EPSG:7415. All 665 footprints intersect the pilot; the 28 that cross its boundary are shown whole. An isolated copy of the HTML loaded with no sibling files, rendered distinct views for all four LoDs and **All**, and downloaded CityJSON matching the checked-in snapshot. Attribution is visible in the viewport and Help.
2. **Navigation and inspection: pass.** Chromium checks covered orbit, pan, zoom, reset, search by part ID and roof type, expansion, keyboard selection and focus, and roof and wall picking. The Objects captures show the blue viewport, red semantic roofs, yellow selection and floating inspector.
3. **Planting scenarios: pass.** All 20 coordinates, reasons and field checks matched the ranked CSV and the 2D briefing. Baseline, 10 and 20 trees showed 0, 502 and 1,004 m² of illustrated crown area. The 10 sites were the first 10 of the larger scenario; changing the budget removed hidden markers from selection.
4. **Evidence: pass.** The 50 m low-green-cover grid and four native 1 km NO₂ cells (20.27–24.15 µg/m³) displayed independently and exposed their values on click. The cards distinguished the KNMI station hour, modelled annual NO₂, unmeasured ambient CO₂, and the published SimStadt cooling result for a separate layout.
5. **2D fallback: pass.** The offline Chromium run passed on desktop and a 390 px mobile viewport, including WebGL disabled, WebGL context loss, and navigation between the viewer and briefing. The 320 px capture also showed the controls and Objects panel without horizontal clipping.

Standards and builds: 35 Python tests passed. The clean npm install and build, the saved 3DBAG pages, and the tree ranker reproduced their delivered artifacts byte for byte. The regenerated 2D briefing matched after normalising line endings. `npm audit` reported zero vulnerabilities; `git diff --check` passed. Browser captures and the local check script are in `verify/city-viewer-01/`.

Unverified: a native QGIS project, a fresh SimStadt run and browsers other than Chromium.

Verdict: **ready to merge** after pull request review.
