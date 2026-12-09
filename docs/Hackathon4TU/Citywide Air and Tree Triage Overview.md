# Citywide air and tree triage: software overview

In the planned online workflow, browse Rotterdam or Amsterdam in the integrated 3DBAG Viewer and draw or import an area. The twin uses heat and pollution evidence to rank planting sites and compares modelled shade and field checks across scenarios. The matrix introduces planting and maintenance cost rows for later estimates. Afrikaanderplein is the saved example for the five-minute demo and offline use.

[[Citywide Air and Tree Triage Specification|What the citywide version must do]] · [[Citywide Air and Tree Triage Implementation Plan|How to build and test it]]

## Software diagrams

### Functional blocks

Read this as a breakdown of responsibilities. The branches show what the application does.

```mermaid
flowchart LR
    app["Tree-planting decision support"]
    app --- baseline["Select and assess an area"]
    baseline --- basemap["Draw or load an area in 3DBAG Viewer"]
    baseline --- evidence["Show heat, pollution, weather and existing trees"]
    app --- triage["Run autonomous triage"]
    triage --- screen["Find priority areas and rule out unsuitable mapped sites"]
    triage --- shortlist["Rank remaining sites and explain why"]
    app --- review["Support field decisions"]
    review --- compare["Compare added shade across scenarios"]
    review --- handoff["Show site checks and provide a tree model download"]

    classDef root fill:#dcecff,stroke:#42668b,color:#153353
    classDef core fill:#e3f2e7,stroke:#458365,color:#173b28
    class app root
    class triage,screen,shortlist core
```

### Data flow

Heat and pollution evidence helps rank sites after screening for mapped exclusions and existing stems. Station weather and forecasts appear as evidence layers. The comparison matrix brings together the shade simulation and field checks, with rows for future cost estimates.

```mermaid
flowchart TD
    area["Selected city and area"] --> prepare["Validate and prepare data for the area"]
    geo["Buildings, land cover and municipal trees"] --> prepare
    priority["Heat evidence and RIVM annual NO₂"] --> prepare
    prepare --> baseline[("Dated analysis inputs")]
    baseline -->|"Feasibility and priority inputs"| triage["Screen and rank sites"]
    triage --> shortlist[("Ranked site list")]
    shortlist --> export["Build proposed tree CityJSON"]
    ahn["AHN ground heights"] --> export
    export -->|"Tree geometry"| views["Integrated 3DBAG Viewer and briefing"]
    shortlist -->|"Ranks, reasons and field checks"| views
    baseline -->|"Existing conditions and source dates"| views
    baseline --> shade["Compare baseline and scenario shadows"]
    shortlist --> shade
    shade --> matrix["Baseline, 10-tree and 20-tree comparison"]
    shortlist --> matrix
    matrix --> views
    knmi["KNMI observations"] --> refresh["Validate weather on refresh"]
    refresh --> snapshot[("Last valid weather snapshot")]
    snapshot -->|"Dated station readings"| views

    classDef stored fill:#e8eef5,stroke:#617789,color:#172e42
    classDef core fill:#e3f2e7,stroke:#458365,color:#173b28
    classDef weather fill:#fff1d2,stroke:#a47120,color:#4b310d
    class baseline,shortlist stored
    class triage,export,shade,matrix core
    class knmi,refresh,snapshot weather
```

### High-level system overview

The online viewer streams city buildings as the planner navigates. The analysis service works on the selected polygon. The forecast layers follow the camera when enabled. The archived Afrikaanderplein briefing and 3D view still open offline.

```mermaid
flowchart TD
    planner["Municipal planner"] --> viewer["Integrated 3DBAG Viewer"]
    tiles["3DBAG city building tiles"] --> viewer
    viewer -->|"Selected analysis area"| service["Area analysis service"]
    mapped["National map and municipal tree sources"] --> service
    evidence["Heat, air quality and station observations"] --> service
    service --> results["Evidence, ranked sites and scenario comparison"]
    results --> viewer
    results --> field["Planner checks sites before planting"]
    viewer -->|"Settled camera when enabled"| forecast["Wind and cloud-cover forecast"]
    forecast --> viewer
    archive["Archived Afrikaanderplein data"] --> offline["Offline pilot: 2D and 3D"]

    classDef core fill:#e3f2e7,stroke:#458365,color:#173b28
    classDef display fill:#dcecff,stroke:#42668b,color:#153353
    class service,results core
    class viewer,offline display
```

## What each part does

| Software function | What it does | What comes out |
|---|---|---|
| Prepare the baseline | Load the buildings, land cover and municipal trees for the selected area. Keep source IDs and dates. Use nearby trees outside the selection when checking spacing. | A dated map of existing conditions. |
| Find and screen sites | Use mapped plantable ground. Remove sites too close to mapped exclusions or within 6 m of existing mapped stems. Withhold the shortlist when required screening inputs are incomplete. | Eligible candidates, or a reason screening could not run. |
| Rank and explain sites | Give heat more weight than pollution when both are usable. Explain when the shortlist relies on a single layer. Space proposed stems at least 6 m apart, count overlapping crowns once, and flag roadside ventilation. | An ordered inspection list with coordinates, reasons and remaining field checks. |
| Build tree models | Sample AHN ground height for each proposed stem. Export a point (LoD0) and a simple trunk and crown (LoD1) under the same site ID. | A downloadable CityJSON file. |
| Show and compare scenarios | Draw the same sites in 2D and 3D. Compare shade for the fixed shortlist at a stated date and time. Include planting and maintenance rows marked **Estimate unavailable** until estimates are added. | A shadow map, site details and a baseline/10/20 comparison matrix. |
| Assess conditions and control layers | Show heat and annual modelled NO₂ for the selection and nearby observations where available. Let the user toggle wind and cloud cover as the view moves. | Dated layers with their source, spatial scale and availability. |

Running triage on the same area and inputs gives the same list. The 10-tree scenario uses the first 10 sites in the 20-tree list. Annual modelled NO₂ can inform priority at its native scale. The 2 km forecast provides weather context, and the shade simulation estimates changes to shade only.

## What improvement would look like

| When | What to check |
|---|---|
| At the demo | Follow one archived recommendation from its ranking reason to its field checks. The saved demo shows illustrated crown area; the [[Citywide Air and Tree Triage Specification#Read-only Afrikaanderplein trial|municipal inventory trial]] is a separate result. The citywide workflow adds a shade simulation and scenario comparison for the selected area. |
| Before planting | Visit the sites in rank order. Record which pass utility, soil, permission and ventilation checks, and why any fail. Use that result to judge whether the shortlist helps target field visits. |
| After planting | If the municipality proceeds, track trees planted, survival and canopy growth. Measure shade or local thermal conditions separately if the team wants to claim a cooling effect. |

[RIVM's vegetation review](https://www.rivm.nl/publicaties/effect-van-vegetatie-op-luchtkwaliteit-update-2011) explains why trees can reduce ventilation on traffic streets. A roadside flag asks for a site check. The published SimStadt case covers a separate planting layout.

## Build it in this order

1. In the integrated 3DBAG Viewer, draw a non-pilot Rotterdam area and generate a shortlist. Change the selection in the same session to check that it works at runtime.
2. Add Amsterdam to the same viewer and verify its inventory and shortlist on a new area. Check heat, pollution and weather controls in both cities.
3. Match tree IDs in 2D, 3D and CityJSON. Verify the shade simulation on a real non-pilot area and show the comparison matrix with the planned cost rows.
4. Rehearse with the saved Afrikaanderplein dataset so the pitch can run from disk even if the network is unavailable.

## Research that affects the design

| Question | What the source gives us | How to use it |
|---|---|---|
| What does the building model know? | [3DBAG](https://docs.3dbag.nl/en/schema/concepts/) documents building detail and surface types such as roofs and walls. The pilot extract has no measured window-to-wall ratios. [SimStadt](https://simstadt.hft-stuttgart.de/related-softwares/building-physics-library/) documents building-type assumptions for window ratios. | Use 3DBAG for building geometry. In a separate energy study, record whether a window ratio came from a survey, a BIM file or an assumption. |
| What do we know about existing trees and heights? | [Rotterdam's Bomen service](https://diensten.rotterdam.nl/arcgis/rest/services/SB_Infra/Bomen/MapServer/0) supplies mapped stems. [AHN](https://www.pdok.nl/introductie/-/article/actueel-hoogtebestand-nederland-ahn) supplies ground heights. | Use stems to check spacing and AHN to place the models. The inventory does not establish full canopy cover. Confirm reuse terms for the REST extract before publishing it. |
| What does the weather API tell us? | [KNMI EDR](https://developer.dataplatform.knmi.nl/edr-api) has a near-real-time collection from weather stations and requires a registered key. | Use wind speed and direction at the stations as context. Local wind conditions or a planting tolerance for a specific street would require a site assessment or validated model. |
| What are the starting points for maintenance and BIM? | [Rotterdam's tree guidance](https://www.rotterdam.nl/bomen) describes tree care. [buildingSMART IFC](https://technical.buildingsmart.org/standards/ifc/) is a BIM exchange standard. | Get comparable local quotes for planting and maintenance before adding costs or contractor options. Keep CityJSON for the area model. Add IFC only when a specific exchange is needed; confirm the relevant NEN and municipal requirements for that use. |

## Ideas for a later version

- **Edit a planting plan.** Let users add, move or remove trees and draw green patches in a separate scenario. Reuse the spacing checks, then preview shade for one date and time. See [[4TU Hackathon#5. Interactive Green-Area Builder & Simulator Implementation Plan|the builder notes]].
- **Study thermal comfort beyond shade.** [SOLWEIG](https://umep-docs.readthedocs.io/en/latest/processor/Outdoor%20Thermal%20Comfort%20SOLWEIG.html) models mean radiant temperature using surface geometry and weather inputs. A MATLAB street-airflow study and a SimStadt energy run also need their own inputs and validation.
- **Estimate planting and upkeep costs.** Source comparable local rates or quotes for the matrix. Later, explore species-specific maintenance, lifecycle costs and contractor options. See [[Hackathon 4TU]].
- **Cross-check an individual building.** A link to the public 3DBAG Viewer can complement the [[Citywide Air and Tree Triage Implementation Plan#3DBAG Viewer integration|integrated citywide viewer]].
- **Add satellite cloud motion.** Explore a separate timestamped imagery layer after the forecast wind and cloud-cover controls. See [[Citywide Air and Tree Triage Weather Layers]].
