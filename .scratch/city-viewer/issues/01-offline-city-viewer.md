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
