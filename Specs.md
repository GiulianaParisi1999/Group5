# Specs: Autonomous Air and Heat Triage

Status: Original Afrikaanderplein pilot specification. The [current citywide specification](docs/Hackathon4TU/Citywide%20Air%20and%20Tree%20Triage%20Specification.md) covers Rotterdam and Amsterdam and supersedes the pilot-only product scope.

The [implementation plan](.scratch/air-heat-triage/plan.md) records the first-build decisions. The pilot uses Afrikaanderwijk, an offline browser briefing, KNMI station weather, RIVM annual background NO₂, and a published SimStadt comparison with its own planting scenario. The prototype screens locations for field inspection; ambient CO₂ and a neighbourhood air-temperature field are not measured.

## 1. Agreed brief

- **Topic:** autonomous triage of the climate-stressed built environment.
- **Domain:** Air and AI.
- **Primary user:** a municipal planner choosing neighbourhood greening interventions.
- **Study area:** one neighbourhood in Rotterdam, Netherlands.
- **Goal:** evaluate air-temperature and pollution evidence, then suggest tree-placement measures that could mitigate climate stress.
- **Delivery:** a hackathon proof of concept for a five-minute jury pitch.
- **Capacity:** three teammates, limited programming experience, 8–10 hours.
- **Simulation software:** SimStadt.

The original idea combines satellite imagery, LiDAR, building data, weather, and environmental evidence. The proof of concept should reuse prepared data wherever possible rather than build every data-processing step from scratch.

## 2. Important distinction: CO2 versus local air pollution

The requested focus includes “CO2 pollution.” These are different modelling problems:

| Quantity | Meaning | What this prototype can credibly show |
| --- | --- | --- |
| CO2 concentration, ppm | Carbon dioxide present in ambient air | Only with suitable observations or a validated atmospheric model; not available in the verified starting datasets |
| CO2 emissions, kg/year | Carbon released by activities such as energy use or transport | Optional scenario estimate if activity data and documented emission factors exist |
| Tree carbon uptake, kg CO2/year | Carbon accumulated by growing trees | Optional literature-based estimate with species, size, growth and survival assumptions |
| NO2, PM2.5, PM10, µg/m³ | Local pollutants relevant to exposure and health | A separate observed/modelled baseline layer, subject to coverage |
| Air temperature, °C | Ambient air temperature | Weather observations or suitable model outputs, with their spatial limitations |
| Urban heat-island intensity, K | Urban–rural air-temperature difference | An optional existing modelled layer; not absolute air temperature |
| Cooling demand, kWh/year | Building energy needed for cooling under model assumptions | A SimStadt scenario output; not outdoor air temperature |

**Scientific boundary:** do not convert tree count into a neighbourhood CO2 concentration reduction. Carbon uptake does not directly establish a local ppm change. Likewise, do not claim that a reduction in building cooling demand proves a reduction in outdoor air temperature.

**Proposed scope decision for the team:** demonstrate heat/shade triage and tree recommendations as the core. Keep CO2 as a separate optional carbon-accounting card. Include local air-quality evidence if a suitable layer is available. If ambient CO2 concentration is mandatory, obtaining suitable measurements becomes a gating requirement.

## 3. Approaches and recommendation

| Approach | Advantages | Trade-offs |
| --- | --- | --- |
| Explainable screening with a SimStadt scenario comparison | Feasible for a short hackathon; transparent recommendations; uses supplied teaching material | Does not establish precise street-level cooling or pollution removal |
| Full coupled microclimate and dispersion simulation | Could investigate outdoor temperature and ventilation effects more directly | Too much setup, specialist knowledge and validation for the stated time |
| Train a prediction model from scratch | Could support future data-driven estimation | Requires suitable labelled observations; correlation alone cannot predict tree-intervention effects |

**Recommended, not yet approved:** explainable screening plus one existing or successfully executed SimStadt comparison. Prefer a working, well-labelled map over an ambitious but unverified simulation.

## 4. Minimum demo

1. Open a map of one Rotterdam neighbourhood.
2. Display buildings, existing greenery and available heat evidence.
3. Toggle a separate pollution layer if coverage is confirmed.
4. Select a tree budget, such as 10 or 20 trees.
5. Rank candidate locations outside known excluded surfaces.
6. Explain why each location was selected and what information is missing.
7. Compare baseline and proposed scenarios using only supported metrics.
8. Export or capture the recommendation map and its assumptions.

Suggested visible outputs:

- Baseline heat/exposure map with source, date, units and resolution.
- Existing canopy and proposed tree locations.
- A ranked recommendation table.
- A baseline/proposal comparison, clearly distinguishing simulated outputs from screening scores.
- A short uncertainty and feasibility panel.

Do not merge everything into an unexplained “pollution index.” A custom priority score must be labelled as a prototype decision score, not an official air-quality index.

## 5. Study-area selection

**Proposed first choice:** a small part of Afrikaanderwijk or Feijenoord, subject to actual file coverage and data accessibility.

Reasons:

- The supplied presentations discuss Rotterdam tree and shading scenarios.
- The linked project dataset lists neighbourhood models, weather, results and visualization assets.
- Reusing a compatible model reduces conversion work.

Choose the final boundary only after opening the relevant files. Use the smallest area that tells a clear story; do not download or process all Rotterdam or the Netherlands.

## 6. Data plan

| Source | Intended role | Caveat / priority |
| --- | --- | --- |
| DigiTwins4PEDs Rotterdam dataset | Prepared CityGML, weather, simulation results and visualization assets | First source to inspect; metadata and README verified, archive not downloaded |
| BAG | Building identifiers, use, construction year and registry information | Do not assume complete occupancy or vulnerability information |
| 3DBAG | Building geometry, heights and urban form | Derived from BAG and AHN; acquisition dates may differ |
| BGT | Roads, water, green areas and other surface types | Useful for candidate screening; does not establish legal or engineering feasibility |
| AHN LiDAR / DSM / DTM | Heights, canopy and terrain | Optional if prepared trees and geometry already suffice |
| KNMI hourly observations | Temperature, wind and weather context | Station observations are not street-level urban measurements |
| KNMI future weather / supplied scenario files | Future-climate scenario if compatible data exist | A scenario is not a forecast of the exact demo day |
| RIVM GCN | Regional background NO2 and particulate concentrations | 1 km grid; unsuitable for claiming tree-level concentration detail |
| CIMLK | Potential roadside concentration evidence | Exact download schema and local coverage still need testing |
| 4TU heat-vulnerability dataset | Modelled UHI intensity and sky-view factor | Optional; large archive and date/coverage limitations |
| Satellite imagery | Visual context, vegetation or surface-temperature evidence | Optional; surface temperature is not air temperature |
| BAG-Plus | Additional building attributes where available | Supplied presentation describes open availability in Amsterdam; do not assume Rotterdam coverage |

### Practical fusion rules

- Record source version, observation date, licence, units, native resolution and missing values.
- Use an appropriate projected coordinate system for metric distances, such as RD New / EPSG:28992 after checking source metadata.
- Transform to longitude/latitude for web display where required.
- Check vertical references before comparing terrain and building heights.
- Preserve BAG identifiers when available.
- Do not imply that resampling a 1 km pollution layer to 5 m creates new information.
- Do not add a road increment to a concentration product that already includes that increment.
- Keep unavailable data distinct from zero.
- Call this multi-source geospatial fusion; do not claim live sensor assimilation unless actual measurements are integrated.

## 7. SimStadt integration

SimStadt is the intended simulation tool, not a substitute for an atmospheric dispersion model.

### Feasible experiment

- Select one compatible neighbourhood building model.
- Establish a baseline with documented weather and building-physics assumptions.
- Compare against a supported shading/tree scenario, if the installed workflow permits it.
- Report the resulting building cooling demand, and heating trade-offs where available.
- Keep these energy results separate from outdoor heat and pollution layers.

### First-hour compatibility check

1. Confirm SimStadt is installed and can open a supplied example.
2. Confirm Java, INSEL and required shading components for the selected workflow.
3. Check CityGML geometry, function-code mappings and the required physics/usage libraries.
4. Verify that supplied weather files load.
5. Run the smallest baseline before attempting any modified tree scenario.
6. Confirm what tree/shading representations the installed version actually supports.

The third presentation discusses library and function-code compatibility limitations. The linked dataset README lists Dutch physics/usage libraries, but this does not prove they work with the team's installation without testing.

### Fallback

If a baseline cannot run within the first hour, use published/precomputed results with explicit attribution. Label them “reference simulation,” not a new simulation of the proposed layout.

If scenario modification is unsupported, retain the recommendation map as a screening prototype. Never imply that unrelated precomputed results validate newly generated tree locations.

## 8. Recommendation logic and the AI claim

### Transparent baseline

For each candidate location, evaluate:

- Heat exposure or the selected heat-risk proxy.
- Additional shade potential near pedestrian space or relevant buildings.
- Lack of existing canopy.
- Nearby building-use context.
- Known planting feasibility.
- Possible ventilation conflict in enclosed streets.

Use a documented weighted score, followed by a budget-constrained selection. Explain weights as team assumptions, not established physical constants.

Apply diminishing returns: overlapping canopy or shade must not be counted repeatedly as independent benefit. Use a fixed seed if randomness is introduced.

### Hard exclusions

- Buildings.
- Water.
- Carriageways and other known non-plantable surfaces.
- Locations failing the explicitly chosen tree-spacing or clearance rule.

### Flags rather than false certainty

- Underground utilities unknown.
- Ownership or planting permission unknown.
- Soil volume and water availability unknown.
- Species suitability and maintenance requirements unassessed.
- Street-canyon ventilation risk.

The autonomous part is the repeatable sequence: assess evidence, generate candidates, rank interventions, explain choices and flag uncertainty. Final planting decisions remain with a person.

**AI positioning:** a weighted score alone should be described as heuristic decision support. If an AI method is required by the jury, confirm the requirement before choosing an extension. An optional LLM can explain structured results, but must not calculate environmental effects or invent supporting evidence.

## 9. Environmental safeguards and regulations

Trees offer shade and can support cooling and carbon storage. They can also obstruct ventilation, need water, introduce species-related issues and change winter solar gains.

RIVM warns that vegetation in traffic streets can reduce dispersion enough to outweigh pollutant capture. Therefore “more trees = cleaner air” is not a safe universal rule.

Verified annual-mean comparison values:

| Pollutant | Current Dutch limit, µg/m³ | EU limit from 2030, µg/m³ |
| --- | --- | --- |
| NO2 | 40 | 20 |
| PM10 | 40 | 20 |
| PM2.5 | 25 | 10 |

These are not instantaneous alarm thresholds. Separate daily/hourly provisions and legal conditions apply. Check the applicable version and averaging period before displaying a compliance comparison. WHO health guidelines are not statutory Dutch limits.

The prototype is not a legal compliance assessment, engineering planting plan, medical risk model or validated prediction of pollution removal.

## 10. Suggested tools

Start with tools the team can operate:

- **QGIS:** inspect, clip and join spatial layers; create the first map.
- **SimStadt:** run the chosen supported energy scenario.
- **Python only where needed:** GeoPandas, Shapely, Rasterio, pandas and NumPy.
- **Optional lightweight interface:** Streamlit with PyDeck, only if a teammate can maintain it.
- **Storage:** clipped GeoPackage/GeoParquet and CSV rather than a new server setup.

Use 3DCityDB/PostGIS if a working organiser-provided environment exists or the selected workflow requires it. Do not spend most of the hackathon installing infrastructure.

No custom frontend, database server or model training is required for the minimum proof of concept.

## 11. Proposed 8–10 hour workflow

| Time | Deliverable / decision |
| --- | --- |
| Hour 0–1 | Open one neighbourhood, verify input coverage and run the SimStadt baseline compatibility check |
| Hour 1–3 | Produce a baseline map with buildings, greenery, weather context and available heat/pollution evidence |
| Hour 3–5 | Generate/filter candidate locations and produce a ranked planting proposal |
| Hour 5–7 | Add the supported SimStadt comparison or explicitly labelled reference results |
| Hour 7–8 | Verify claims, exclusions, units, provenance and repeatability; rehearse the pitch |
| Hours 8–10, if available | Improve explanation/visuals, fix issues and prepare an offline backup |

### Team split

- **Teammate 1 — data and mapping:** QGIS, clipping, source metadata and map exports.
- **Teammate 2 — simulation and checks:** SimStadt, baseline/proposal compatibility, results and caveats.
- **Teammate 3 — recommendations and story:** candidate ranking, explanations, demo integration and pitch.

Agree on one shared boundary and exchange simple, documented files early. Have a complete static-map fallback before polishing an interactive interface.

## 12. Proposed acceptance criteria

- [ ] One Rotterdam neighbourhood boundary is fixed and recorded.
- [ ] Every displayed environmental layer has a source, date, units and native resolution.
- [ ] Air temperature, UHI, surface temperature and cooling demand are labelled as different quantities.
- [ ] CO2 concentration is not claimed without supporting observations/model validation.
- [ ] A user can inspect baseline evidence and proposed tree locations.
- [ ] Proposed trees do not intersect known excluded surfaces.
- [ ] Selected locations respect a recorded minimum spacing rule.
- [ ] Identical inputs/settings reproduce the same recommendations.
- [ ] Overlapping benefit is not counted twice.
- [ ] Each recommendation has an explanation and a feasibility/uncertainty flag.
- [ ] New SimStadt outputs are reproducible, or reference outputs are clearly labelled and attributed.
- [ ] Any regulatory comparison matches pollutant, units and averaging period.
- [ ] Missing data are visible and never silently replaced with zero.
- [ ] A five-minute demonstration works, with screenshots or a recorded/static fallback.

These are draft checks, not approved implementation tickets.

## 13. Research findings and remaining questions

### Findings

1. CityGML provides a semantic model and encodings; it is not the environmental simulation algorithm.
2. The supplied Rotterdam material already investigates tree/shading scenarios, reducing the need to invent a demonstration case.
3. Building cooling benefits can come with heating penalties; report both when available.
4. Satellite and LiDAR data describe surfaces, vegetation and geometry, not local CO2 concentrations.
5. Station wind and regional pollution layers do not resolve street-canyon conditions.
6. Planting recommendations need feasibility flags even when spatial exclusions pass.

### Research priorities

1. Which candidate neighbourhood has immediately usable files?
2. Can the installed SimStadt workflow represent the intended tree/shading intervention?
3. What heat metric can actually be supported by available data?
4. Is CO2 intended as ambient concentration, emissions or tree carbon uptake?
5. Are local pollutant layers available for the selected boundary and period?
6. Which tree dimensions, spacing and maturity assumptions are defensible?
7. What independent evidence can check the chosen model or screening method?
8. Does the jury require trained ML, or accept explainable optimisation/decision support?

### Stretch goals only

- Building shadow analysis for a fixed date/time.
- Multiple tree budgets.
- Species and maturity scenarios.
- Optional carbon accounting with cited factors.
- Future-climate weather comparison.
- Live weather or sensor ingestion.

### Explicitly out of scope

- Citywide or nationwide processing.
- A new CFD or atmospheric dispersion model.
- Training a deep-learning model from scratch.
- Guaranteed °C, ppm or µg/m³ reduction per planted tree.
- Construction-ready feasibility or regulatory certification.

## 14. Five-minute pitch

| Duration | Message |
| --- | --- |
| 0:00–0:40 | Problem: planners must triage heat and air stress with limited greening budgets |
| 0:40–1:20 | Evidence: show the neighbourhood and explain the fused data layers |
| 1:20–2:40 | Demo: select a budget, generate recommendations and inspect one explanation |
| 2:40–3:40 | Comparison: show supported shade/energy/scenario results and trade-offs |
| 3:40–4:20 | Honesty: distinguish observations, simulations, scores and unknowns |
| 4:20–5:00 | Value: explain repeatable prioritisation and the path to field validation |

Suggested closing claim: “We help planners decide where to investigate and plant first, with traceable evidence and explicit uncertainty.”

## 15. Sources and verified access

### Supplied presentations

- `reference/20261208_Part_1_CityGML_Intro.pdf`: CityGML modules, vegetation, semantics and encodings; especially slides 14, 22 and 30.
- `reference/20261208_Part_2_3DCityDB_QGIS.pdf`: 3DCityDB, PostGIS and QGIS workflow; especially slides 4, 12 and 20.
- `reference/20261208_Part_3_OpenData&3DCMv2.pdf`: BAG/BAG-Plus/3DBAG, weather, SimStadt requirements and Rotterdam tree/shading scenarios; especially slides 11–17, 27–43, 50–60 and 72.
- Presentation licence: CC BY-NC-SA 4.0. Attribute and follow its conditions if reusing presentation material. Dataset licences are separate.

### Rotterdam starting dataset

- DOI: https://doi.org/10.4121/47929d5e-1443-4843-aa0a-12aea4f708a1.v1
- Title: Data supporting DigiTwins4PEDs - Rotterdam case study.
- Licence: CC BY 4.0.
- Archive: approximately 1.46 GB.
- Landing page and README verified; archive not downloaded or tested.
- README lists ten neighbourhood CityGML inputs, simulation outputs, Dutch libraries, weather files and 3D Tiles for buildings/trees/terrain.

### Optional heat dataset

- DOI: https://doi.org/10.4121/0159bc0e-3ab9-42b6-8b12-ad3b2294face.v1
- Title: High-Resolution Datasets for Heat Vulnerability Assessment in High-Density Urban Areas of the Netherlands.
- Modelled UHI maximum and sky-view factor at 5 m, with stated coverage of 99 municipalities.
- Selected summer 2023 conditions, not a live or continuous daily map.
- Reported validation RMSE: 1.29 K; a 5 m grid does not establish 5 m predictive accuracy.
- Paper recommends clipping 100 m from sky-view-factor dataset boundaries.
- Licence: CC BY-SA 4.0; accompanying paper licence differs.
- Archive: approximately 4.5 GB; metadata verified, rasters not downloaded/tested.
- Metadata has date/list inconsistencies; confirm actual municipality coverage.
- Paper: https://doi.org/10.1016/j.dib.2025.111525

### Official spatial, weather and air sources

- BAG: https://www.kadaster.nl/zakelijk/registraties/basisregistraties/bag
- BGT: https://www.kadaster.nl/zakelijk/registraties/basisregistraties/bgt
- 3DBAG sources: https://docs.3dbag.nl/en/overview/sources/
- 3DBAG downloads: https://3dbag.nl/en/download
- 3DBAG attribution: https://docs.3dbag.nl/en/copyright/
- AHN: https://www.pdok.nl/introductie/-/article/actueel-hoogtebestand-nederland-ahn
- KNMI hourly data: https://www.knmi.nl/nederland-nu/klimatologie/uurgegevens
- KNMI script access: https://www.knmi.nl/kennis-en-datacentrum/achtergrond/data-ophalen-vanuit-een-script
- RIVM background maps: https://www.rivm.nl/gcn-gdn-kaarten/concentratiekaarten/downloaden
- RIVM applicability/uncertainty: https://www.rivm.nl/gcn-gdn-kaarten/toepasbaarheid-en-onzekerheden
- CIMLK: https://www.cimlk.nl/
- Dutch air-quality limits: https://iplo.nl/thema/lucht/lucht-omgevingswaarden/
- EU adoption of revised standards: https://www.consilium.europa.eu/en/press/press-releases/2024/10/14/air-quality-council-gives-final-green-light-to-strengthen-standards-in-the-eu/
- RIVM vegetation/air-quality report (2011; not a site-specific prediction): https://www.rivm.nl/bibliotheek/rapporten/680705019.pdf

## 16. Repository workflow

- This file is the requested draft scope and findings document.
- Code belongs in `src/`; data in `data/`, with large files handled through Git LFS.
- The configured tracker is local Markdown under `.scratch/`; Linear connectivity alone does not change it.
- After team approval, `/scope` can turn this brief into small end-to-end tickets with acceptance criteria and genuine blocking dependencies.
- Implement one ticket per branch, verify its criteria, then close it through the repository workflow.
- Promote lasting decisions and results into the `docs/` knowledge base through `/promote`.
- No implementation, dataset download or ticket publication is authorised by this draft alone.
