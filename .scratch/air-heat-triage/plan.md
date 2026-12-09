# Rotterdam Air and Heat Triage Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Use the repository's `/scope`, `/implement`, `/verify` and `/close` workflow for approved tickets. Steps use checkbox (`- [ ]`) syntax for tracking.

**Status:** Prototype execution. The Afrikaanderwijk pilot and published energy comparison are sourced. A new SimStadt run and native QGIS project are follow-ups.

**Goal:** In a five-minute demo, show a Rotterdam planner how the same neighbourhood evidence leads to a ranked list of sites to investigate under a 10- or 20-tree budget.

**Architecture:** Prepare a clipped GeoPackage from official vector data, run one offline Python command to rank planting candidates, and export a self-contained offline briefing for the jury. The same GeoPackage and ranked CSV can be opened in QGIS. Show the published SimStadt building-energy comparison alongside the map, with a clear label identifying the scenario it actually represents.

**Tech stack:** QGIS, GeoPackage, Python 3.12 with GeoPandas, Shapely and pytest, CSV, SimStadt.

**Spec:** [Specs.md](../../Specs.md). It holds the brief, sources and scientific boundaries; this plan makes provisional choices for the first build.

## Global Constraints

- One neighbourhood in Rotterdam, Netherlands. Three teammates, limited programming experience, 8–10 hours, five-minute jury pitch.
- Preserve source version, date, licence, units, native resolution and missing data. Use RD New (`EPSG:28992`) for metre-based analysis.
- Keep station air temperature, local heat-screening evidence, modelled NO₂, carbon accounting and SimStadt energy results distinct.
- Do not infer local CO₂ concentrations or pollution reductions. Do not treat annual NO₂ as an hourly reading or downscale it to street-level concentrations.
- Use SimStadt for building energy. Cite precomputed results as a reference if a team run fails; do not attach reference benefits to newly ranked trees.
- Keep the working map local. Use a single generated HTML file for the offline presentation because QGIS is not installed on the draft machine. No spatial server, live feeds or model training. Handle large files via Git LFS under `data/` if shared in Git.

## Decisions for the first draft

| Decision | Proposed implementation |
| --- | --- |
| Pilot | A roughly 500 m × 500 m study window wholly within Afrikaanderwijk, containing a traffic street and some green space. Switch to Feijenoord if it has usable layers first. Save the actual boundary and neighbourhood name. |
| Outdoor heat | Show one warm summer hour from the KNMI Rotterdam station archive with the station, timestamp, air temperature and wind. On the map, use a 50 m **low-green-cover screening layer**, defined as `1 − mapped green land share` over land excluding water. Label it 0–1, with higher meaning less mapped green cover. This is a rough heat-prioritisation input; it is not measured temperature or a canopy inventory. |
| Pollution | Use the latest usable RIVM GCN **historical annual-mean NO₂** for the pilot at its native 1 km support. If the area falls in one cell, show a single colour/value rather than forcing a gradient. Show major roads for context. Leave industry and source attribution out unless a usable, cited layer is already available. If GCN is missing, show “NO₂ data unavailable” beside the road layer. |
| CO₂ | Show “Ambient CO₂ not measured”; explain potential long-term carbon uptake qualitatively. If the jury requires measured/validated ambient CO₂ or a street-level air-temperature map, confirm a suitable dataset before promising either. |
| Intervention | Rank sites within mapped open green ground or manually reviewed verges; compare baseline (0 proposed trees) with up to 10 or 20 proposed trees. Use open-ground screening and one illustrative mature crown size. A near-road flag calls for a ventilation review; it does not change NO₂ or predict street-canyon flow. |
| Jury's AI angle | Show the system generating a repeatable, constraint-aware ranking and explaining why it selected a site. Describe it as heuristic decision support. If trained ML is mandatory, raise that before implementation. |

## Review Focus

1. A nearly empty green layer or absent NO₂ produces an explicit coverage label, never a substituted concentration or a spatial temperature estimate (Task 1).
2. Geometry files in the wrong CRS are rejected before applying a metre-based rule (Task 2).
3. Candidates on excluded ground or within the clearance are removed even if they rank highly (Task 2).
4. Tied scores, overlapping crowns and fewer feasible sites than the budget yield a repeatable result with no double counting or filler sites (Task 2).
5. A reference simulation from another area, date or planting layout is identified as a separate case, and the complete demo can run without network access (Tasks 3 and 4).

## Files and handoffs

| Path | Responsibility |
| --- | --- |
| `data/pilot/pilot.gpkg` | Clipped pilot geometry and screened candidates, in `EPSG:28992`. |
| `data/pilot/sources.md` | Provenance, boundary, weather record, NO₂ availability, plantable-ground assumptions and canopy coverage. |
| `data/pilot/no2.tif` | Optional native-resolution NO₂ raster; preserve cells and values through clipping. |
| `data/pilot/briefing.html` | Self-contained jury demo with layers and two budget views. A native `triage.qgz` is a follow-up; the data import into QGIS independently. |
| `src/rank_trees.py` and `src/requirements.txt` | Offline ranking command and its Python dependencies. |
| `src/tests/test_rank_trees.py` | Small geometry fixtures and tests for ranking regressions. |
| `data/pilot/proposed_trees.csv` | Ranked sites with RD coordinates, incremental crown area and explanations. |
| `data/pilot/scenario.md` | SimStadt output or cited reference result with its origin and assumptions. |

Agree on these paths and inputs at kickoff. Keep raw archives and transient verification outputs outside the pilot bundle.

## Task 1: Open the baseline map and hand off candidate sites

**Owner:** data and mapping teammate. **Blocked by:** none. **Files:** `data/pilot/pilot.gpkg`, `sources.md`, `triage.qgz`, optional `no2.tif`.

**Produces:** one GeoPackage with polygon layers `boundary`, `buildings`, `green_ground`, `roads`, `exclusions` and `heat_cells`; point layer `candidates`; optional polygon layer `canopy`. `roads` holds available carriageway polygons, with major routes distinguished where their class is known. `exclusions` includes buildings, water and carriageways plus other known non-plantable ground. Preserve building IDs where available. `heat_cells` has a numeric `heat_priority` field. `candidates` has unique text `site_id`, numeric `heat_priority` in `[0, 1]`, and integer `near_sensitive` and `near_road` flags (`0` or `1`). For `near_sensitive`, a `0` means “no mapped match,” not that there are no sensitive uses.

- [ ] **Define the outcome check.** Open a project from a local copy with the internet disconnected: the boundary, buildings and green ground align; the baseline view distinguishes map proxy, station weather and air evidence; missing coverage is labelled.
- [ ] **Fix the pilot.** Inspect the two neighbourhoods in QGIS. Use a readily available 4TU extract or clipped 3DBAG buildings and BGT surfaces. Pull building and exclusion features from at least 30 m beyond the pilot before deriving proximity and clearance; keep display layers clipped. If BGT export stalls, digitise conservative open-ground polygons against a cited source in a smaller pilot and record the coverage; only rank sites where known exclusions were checked.
- [ ] **Make the heat input.** Build a 50 m square grid clipped to the pilot. For each cell whose land area is fully within the land-cover source or manually reviewed extent, divide the unioned mapped green-land area by land area (water excluded) and subtract from 1. Leave water-only and partially covered cells blank. Use the warmest July 2025 observation between 12:00 and 18:00 local time with temperature and wind data at the Rotterdam KNMI station; break ties by choosing the earliest observation. Record date, timezone, °C, wind direction and speed. If no qualifying observation loads, label weather unavailable. The annual NO₂ and the summer hour do not describe the same averaging period.
- [ ] **Make candidate points.** Use QGIS **Create grid** with point grid type and 5 m spacing, then retain points in open green ground that are at least 4 m inside the study window and in scored cells. Assign each point one cell score; for a point on a shared edge, use the cell with the lower grid ID. Use stable IDs from RD grid coordinates. Set `near_road=1` within 30 m of a mapped carriageway and `near_sensitive=1` within 50 m of a mapped school, childcare or healthcare building where use data exist. These distance rules are demo assumptions. If use data are absent, set flags for no mapped match and note that limitation.
- [ ] **Add air-quality context.** Use the RIVM annual NO₂ raster or show the unavailable state. Where available, record the year, µg/m³ and 1 km resolution. Check the original pixel value for one location against the displayed value. Do not apply a legal compliance badge.
- [ ] **Check the handoff.** Open the saved relative-path project offline; inspect one green cell, one predominantly paved cell and an edge candidate. Verify layer names, field types, CRS, complete source notes and the expected blank/no-data behaviour. Save a baseline image for the backup demo.

**Done when:** one real neighbourhood can be inspected with a legible heat-priority layer and candidate inputs. An absent station observation or pollution layer is reported as a gap, not claimed as a completed measurement feature.

## Task 2: Rank planting sites and show two budgets

**Owner:** recommendation and story teammate. **Blocked by:** Task 1 for real-data integration; unit tests and the ranker can start against the agreed schema immediately.

**Files:** `src/rank_trees.py`, `src/requirements.txt`, `src/tests/test_rank_trees.py`, `data/pilot/proposed_trees.csv`; update `data/pilot/triage.qgz` after Task 1 hands it off.

**Interfaces:** `eligible_sites(candidates: GeoDataFrame, green_ground: GeoDataFrame, exclusions: GeoDataFrame) -> list[Site]`; `rank_sites(sites: list[Site], existing_canopy: BaseGeometry | None, limit: int = 20) -> list[Placement]`. `Site` holds `site_id: str`, `point: Point`, `heat_priority: float`, `near_sensitive: bool`, `near_road: bool`. `Placement` holds `site: Site` and `marginal_crown_m2: float`; rank is its 1-based position in the returned list.

- [ ] **Write the regression tests.** Use small metre-based fixtures; no downloaded data needed.

  | Test | Fixture and assertion |
  | --- | --- |
  | `test_reject_non_metric_inputs` | Change the candidate CRS to `EPSG:4326` with the other inputs in `EPSG:28992`; assert `eligible_sites` raises `ValueError` before using distances. |
  | `test_exclude_unsafe_candidates` | Green polygon `box(0, 0, 30, 30)`; exclusion `box(10, 10, 15, 15)`. Points `(12,12)`, `(9,12)` and `(35,20)` fail; `(5,5)` survives. |
  | `test_ties_are_stable_and_coverage_is_unique` | Equal-priority sites A `(0,0)` and B `(7,0)`, in reversed input order. Assert order A then B in both permutations. Assert B adds less area than A, and the sum of incremental areas equals the union of their 4 m buffers within `1e-6` m². |
  | `test_limits_do_not_fill_with_infeasible_sites` | A `(0,0)` and B `(5,0)` with equal priorities: budget 20 returns only A under the 6 m spacing rule, budget 0 returns an empty list. With A's entire 4 m buffer as existing canopy and no other sites, assert no placements. |
  | `test_priority_and_budget_prefix` | Two far-apart sites with identical new crown area; a higher `heat_priority` wins. A run with limit 1 returns the first site from a run with limit 20. |

- [ ] **Verify red.** From the repository root, install `src/requirements.txt` in the team's virtual environment and run `python -m pytest src/tests/test_rank_trees.py -q`. Before the implementation, tests should fail because the ranker is missing.
- [ ] **Implement eligibility and ranking.** Require `EPSG:28992` on every spatial input, including canopy if supplied through the CLI. Accept only stems in the interior of mapped green ground and more than 2 m from the exclusions. Repeatedly select the site with the highest `incremental_crown_area_m2 × (1 + heat_priority + 0.25 × near_sensitive)`; break ties by `site_id`. Compute incremental area as the 4 m crown buffer minus existing mapped canopy (if present) and previously selected crown buffers. Remove sites less than 6 m from a selected stem; stop at the limit or when no site adds positive area. The clearance is for screening stem locations; it does not certify crown clearance or constructability.
- [ ] **Export results.** Run `python src/rank_trees.py --input data/pilot/pilot.gpkg --output data/pilot/proposed_trees.csv`. Write UTF-8 CSV with `rank,site_id,x_rd,y_rd,heat_priority,near_sensitive,near_road,marginal_crown_m2,reason,site_checks`. Always write headers, even for zero placements. Give the heat/nearby-use reason; flag roadside sites for ventilation review. For every site, mark utilities, soil and planting permissions as unverified. If `canopy` is absent, label areas in the demo as **Proposed crown coverage; existing canopy not assessed**.
- [ ] **Verify green and integrate.** Run `python -m pytest src/tests/test_rank_trees.py -q` and expect all tests to pass. Run the CLI twice and verify identical CSVs. Load the output via QGIS Delimited Text with X/Y in RD New; use all rows for the 20-tree view and `rank <= 10` (numeric field) for the 10-tree view. Show actual counts if fewer sites qualify. Check one popup/table row and one known exclusion. If no sites qualify, show the reason and tighten the pilot coverage or use a reviewed alternative site set; do not relax exclusions silently.

**Done when:** the same real inputs reproduce the same ranked output and a planner can switch between baseline, up to 10 and up to 20 trees. Total illustrated crown area is the sum of the incremental rows in that view; it is not simulated shade area or a °C reduction.

## Task 3: Verify a SimStadt comparison or select the cited fallback

**Owner:** simulation and checks teammate. **Blocked by:** none for the one-hour spike; Task 1 for claiming that the energy scenario covers the map area. **File:** `data/pilot/scenario.md`.

**Produces:** one result card with scenario origin (`team run` or `published reference`), neighbourhood/extent, weather case, intervention, period, source, baseline and intervention cooling demand in matching units, heating if available, and a short interpretation.

- [ ] **Define the comparison check.** Both values refer to the same period, units, model extent and weather case, with a clear description of what changed. The card states whether the simulated planting is the map proposal or a separate layout.
- [ ] **Try the supplied baseline.** Use the smallest accessible 4TU CityGML example and the supplied compatible weather and libraries. Check the required Java, INSEL and shading tools for the chosen workflow. Save the version, configuration and baseline table if the workflow runs.
- [ ] **Branch by the hour-one result.** If the baseline works and the workflow accepts a reproducible tree/shading input, run a paired scenario with other inputs held fixed. Otherwise use the Rotterdam tree-planting comparison in slide 58 of Part 3 or the corresponding 4TU output. Verify the neighbourhood, climate scenario and units against the table before transcribing. A team-run example with a different tree layout still needs a separate-layout label.
- [ ] **Cross-check and hand off.** Have a teammate match the numbers to the exported table or slide and verify any percentage change uses the baseline as denominator. Put the result in `scenario.md`; show heating trade-offs alongside cooling where reported. Use the wording **Reference simulation; separate planting layout** for published results. Save a local copy of the visual.

**Done when:** the team can show an attributable buildings comparison even if local simulation setup fails. Neither result claims to quantify changes in outdoor temperature, NO₂ or CO₂.

## Task 4: Run the jury demo end to end

**Owner:** recommendation and story teammate with the team. **Blocked by:** Tasks 1–3. **Output:** working QGIS project and timestamped screenshots/PDF for offline fallback.

- [ ] **Verify the offline story.** Open the bundle on the pitch machine without internet. Check relative paths, units, source legends, scenario labels and map views for 0, 10 and 20 trees. Open the backup independently of the QGIS project.
- [ ] **Rehearse within five minutes.** Show the neighbourhood evidence, switch budgets, explain one recommendation, then compare the SimStadt cases. State exactly where the evidence is unavailable and what would require field measurement or further modelling.
- [ ] **Record verification and close approved tickets.** Attach checks to their tickets via `/verify`, use `/close` for the PR workflow, and promote durable decisions via `/promote` when ready.

## Timeboxes and delivery cut line

| Elapsed | Data and mapping | Simulation and checks | Recommendations and story |
| --- | --- | --- | --- |
| 0–1 h | Open pilot geometry and two usable land surfaces; confirm boundary | Start SimStadt baseline; identify published fallback | Agree layer schema and acceptance checks; create geometry fixtures |
| 1–3 h | Export candidates and baseline map; add KNMI and NO₂ if accessible | Run a paired case or document reference result | Implement and test deterministic ranking from fixtures |
| 3–5 h | Hand over real data and check ranker inputs | Check source, units and scenario assumptions | Run ranker on pilot; integrate the 0/10/20 views |
| 5–7 h | Finish legends and offline maps | Verify simulation claims and evidence labels | Assemble and rehearse the demo |
| 7–8 h | Test on pitch machine | Cross-check the numbers and limits | Final rehearsal and backup |
| 8–10 h if available | Add one sourced layer only if useful | Improve a supported comparison | Polish the story |

**Hour-one decision:** keep the first pilot with buildings, known exclusions and some reviewable open ground; the map must not wait on a large archive. If reliable inputs cannot be opened, get an organiser-provided extract or present clearly labelled illustrative locations and state that real-site screening was not demonstrated. At hour five, freeze features and produce the offline fallback. Defer satellite processing, full 3D rendering, industry attribution, climate projections, multiple species and live APIs.

**Draft implementation decision:** proceed with KNMI station weather plus the low-green-cover map, NO₂ as background exposure, and ambient CO₂ explicitly unmeasured. Use the attributed SimStadt reference before spending more time on setup. The pilot tracks one end-to-end [offline demo ticket](issues/01-offline-jury-draft.md).
