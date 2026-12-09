# Rotterdam wind and pollution triage: pollution sources and mitigations

Urban air quality and heat triage in Rotterdam covers local combustion pollutants, regional aerosols, and street-level thermal stress. Under [[Rotterdam Wind and Pollution Triage Specification]], ambient $\text{CO}_2$ concentration is treated separately from local health-relevant pollutants and is not inferred from tree counts.

## Types of pollution

| Category | Examples | Mechanism and scope |
| --- | --- | --- |
| Primary air pollutants | $\text{PM}_{2.5}$, $\text{PM}_{10}$, black carbon, $\text{NO}_x$ ($\text{NO}_2$), $\text{SO}_2$, $\text{CO}$, $\text{NH}_3$, VOCs | Emitted directly from exhaust pipes, chimneys, ships, construction gear, brake and tire wear, and agriculture |
| Secondary air pollutants | Ground-level $\text{O}_3$, secondary $\text{PM}_{2.5}$ | Formed in the atmosphere when $\text{NO}_x$, VOCs, $\text{SO}_2$, and $\text{NH}_3$ react under sunlight |
| Greenhouse gases | $\text{CO}_2$, $\text{CH}_4$, $\text{N}_2\text{O}$ | Drive global radiative forcing rather than acute street-level toxicity |
| Thermal pollution | Urban heat island excess heat | Asphalt, masonry, and waste heat raise local air and surface temperatures |
| Noise, water, and soil | Traffic and port noise, road runoff, legacy soils | Road and industrial sources affect acoustic comfort, stormwater quality, and planting soil suitability |

## Most common urban pollutants and Rotterdam sources

| Pollutant | Form | Rotterdam and regional sources | Health effects |
| --- | --- | --- | --- |
| $\text{PM}_{2.5}$ and $\text{PM}_{10}$ | Fine and coarse particles ($\le 2.5$ and $\le 10\ \mu\text{m}$) | Regional and cross-border background (more than 85% of mass), wood and solid-fuel heating, vehicle exhaust, brake and tire wear, port industry, and agricultural $\text{NH}_3$ | Enters deep lungs and bloodstream; raises risk of heart disease, stroke, asthma, COPD, and dementia |
| $\text{NO}_2$ | Reactive combustion gas | Road traffic (about one-third of local urban breathing exposure), inland and maritime shipping, and Rijnmond port industry | Inflames airways, triggers or worsens asthma, and slows lung growth in children |
| Ground-level $\text{O}_3$ | Secondary photochemical gas | Regional $\text{NO}_x$ and VOCs reacting in summer sunlight and heatwaves | Irritates airways, damages lung tissue, and drives summer mortality peaks |
| $\text{CO}$ and $\text{SO}_2$ | Combustion gases | Incomplete combustion ($\text{CO}$), older heating, and marine or industrial fuels ($\text{SO}_2$, now low in the Netherlands) | Reduces oxygen delivery ($\text{CO}$); causes bronchoconstriction and acid aerosols ($\text{SO}_2$) |

## Regulatory thresholds and Afrikaanderwijk baseline

Annual-mean limits come from `Specs.md`, and the Afrikaanderwijk baseline comes from the 2025 RIVM GCN 1 km grid in `data/pilot/sources.md`.

| Pollutant | Current Dutch annual limit ($\mu\text{g/m}^3$) | EU 2030 annual limit ($\mu\text{g/m}^3$) | Afrikaanderwijk 2025 background ($\mu\text{g/m}^3$) |
| --- | --- | --- | --- |
| $\text{NO}_2$ | 40 | 20 | 20.27 to 24.15 |
| $\text{PM}_{10}$ | 40 | 20 | Not clipped in pilot bundle |
| $\text{PM}_{2.5}$ | 25 | 10 | Not clipped in pilot bundle |

## Mitigations

| Lever | Rotterdam measures | Where it works best | Limits and side effects |
| --- | --- | --- | --- |
| Transport source control | Rotterdam zero-emission logistics zone (*Stadslogistiek*), environmental zones (*milieuzones*), electric fleets, cycling, and transit | Citywide and along traffic corridors | Cuts $\text{NO}_x$ and exhaust soot directly, though tire and road wear continue to emit coarse $\text{PM}$ |
| Port and construction control | Shore power (*walstroom*) for docked ships and electric construction gear (*Schoon en Emissieloos Bouwen*) | Harbour edges and active building sites | Lowers $\text{NO}_x$ and diesel particles near ports and worksites |
| Heating and agriculture | Heat pumps and district heating replacing wood and coal stoves; industrial BAT and $\text{NH}_3$ reductions | Residential neighbourhoods and regional airshed | Reduces winter $\text{PM}_{2.5}$ spikes and secondary aerosol formation |
| Urban form and separation | Keep wind corridors open and place schools, childcare, and clinics away from major roads | New layouts and street redesigns | Reduces human exposure and preserves canyon purging without cutting total emissions |
| Open-plaza tree planting | Shade trees on squares and parks such as Afrikaanderplein | Wide, well-ventilated spaces | Strongly reduces radiant heat ($T_{mrt}$ and PET) and modestly intercepts regional $\text{PM}_{2.5}$ |
| Roadside tree planting | High trunk clearance, moderate crown porosity ($LAD$), and spaced placement | Traffic streets where shade is needed | Dense continuous canopies slow canyon wind and trap $\text{NO}_2$ and soot at breathing height |

## Pollution pathways and mitigation diagram

```mermaid
flowchart LR
    subgraph Sources["Urban and regional sources"]
        T["Road traffic (exhaust, brake, tire)"]
        P["Port, shipping, and industry"]
        H["Residential heating (wood and gas)"]
        A["Regional agriculture (NH3)"]
    end

    subgraph Air["Common air pollutants"]
        NO2["NO2 (local hotspots)"]
        PM["PM2.5 and PM10 (particles and secondary aerosols)"]
        O3["Ground-level O3 (summer sunlight)"]
    end

    subgraph Mitigations["Mitigation levers"]
        M1["Source control: zero-emission zones, shore power, heat pumps"]
        M2["Urban form: open wind corridors and sensitive-use buffers"]
        M3["Smart greening: open-plaza shade and spaced high-clearance trees"]
    end

    T --> NO2 & PM
    P --> NO2 & PM
    H --> PM
    A --> PM
    NO2 -->|"+ VOCs + UV"| O3

    M1 -.->|"Cuts emissions directly"| Sources
    M2 -.->|"Prevents trapping and exposure"| Air
    M3 -.->|"Cools heat; avoids canyon trap"| Air
```

## Mitigation impact comparison

| Action | Local $\text{NO}_2$ | Local $\text{PM}_{2.5}$ | Street heat (PET) |
| --- | --- | --- | --- |
| Zero-emission zone and shore power | Strong reduction | Moderate reduction | Neutral |
| Clean heating and wood-stove phase-out | Minor reduction | Strong reduction | Neutral |
| Open-plaza trees (Afrikaanderplein) | Neutral | Minor reduction | Strong cooling |
| Dense trees in narrow traffic streets | Increases via trapping | Mixed (trapping vs. deposition) | Moderate shade cooling |
| Spaced, high-clearance roadside trees | Low trapping risk | Minor reduction | Moderate shade cooling |
