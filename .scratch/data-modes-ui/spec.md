# Live APIs and saved datasets

Status: implemented, awaiting local user review

## Intent

Let planners and the hackathon team use fresh weather and air-station data, or run repeatable scenarios using the existing local datasets. Keep the regional map and experimental local wind view usable and make their data sources explicit.

## Design and approach

Reuse the existing SvelteKit maps and Python FastAPI service. A shared, persistent data-source choice offers **Saved datasets** and **Live APIs**. Saved datasets is the default and does not request live weather, air stations, or geometry providers. Live APIs requests fresh inputs through the backend, reports source timestamps and partial/unavailable responses, and never silently labels fixture data as live. Emissions inventories and population remain saved datasets with their reporting year, even when weather is live. GPU versus backend computation remains an independent control.

Alternatives: a second application would duplicate the maps and model logic; an automatic fallback alone would conceal which inputs were actually used. Explicit source selection within the existing application provides a repeatable demonstration and a traceable live workflow.

The interface uses a calm, professional, map-first layout for a planner working at a daylight office desk and for a projected demonstration. Light opaque panels, restrained ink and green accents, clear section hierarchy, native source controls, visible loading/error states, and a collapsible mobile panel leave the map available. Keep keyboard focus, readable contrast, labelled controls and reduced-motion support.

## Acceptance criteria and checks

- [x] Saved mode makes no external provider calls; backend tests fail on any attempted HTTP call.
- [x] Live mode uses real weather/station responses, with units, timestamps and explicit failure/partial status; mocked provider and request-contract tests cover success and failure.
- [x] Source modes do not share cached simulation/geometry results; tests cover source isolation.
- [x] Regional and local views expose the source choice separately from simulation controls; switching modes clears stale results and ignores outdated requests.
- [x] Saved industrial inventories keep their reporting year and modelled results remain labelled as screening estimates.
- [x] UI works at 375, 768, 1024 and 1440 pixels; inspect browser screenshots and check focus and mode changes.
- [x] Existing JavaScript/Python tests and the production frontend build pass.

## Scope limits

No new CFD engine, emissions registry crawler, or claim that live weather makes modelled concentration a measurement. Basemap tiles still require a network connection. Existing local fixture/synthetic inputs must retain their labels.
