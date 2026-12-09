# Live APIs and saved datasets implementation plan

**Goal:** Add explicit data modes and trustworthy real wind and chemical readings to both maps.
**Architecture:** Shared persistent Svelte data mode, a reusable source/status panel, and FastAPI source adapters. Keep data choice independent of wind computation. Source-aware caches prevent cross-mode reuse.
**Tech stack:** Existing Svelte 5, MapLibre, Python FastAPI, httpx, pytest, Node test runner.
**Spec:** [Design and acceptance criteria](spec.md), approved in chat on 9 December 2026, including real chemical measurements.

## Constraints and review focus

No live provider access in saved mode. No synthetic measurements presented as live. Distinguish inventory year, observation time, retrieval time and model results. Guard source switches against late requests. Preserve existing map and solver controls. Missing chemical values stay missing. Saved analytical data does not make map tiles offline.

## Tasks

- [x] Add failing provider and endpoint tests for saved-mode isolation, real chemical values, wind units, partial failure, and source-specific URLs.
- [x] Implement source adapters and `/api/data/context`; propagate source mode through simulation, geometry and checker endpoints. Fix upstream wind units and station filtering. Run backend tests.
- [x] Implement persistent source selection and reusable source panel with reload/error/partial states, pollutant readings, timestamps and inventory context. Integrate both map routes and separate solver choice. Run JavaScript tests.
- [x] Refresh app shell and panels with light opaque surfaces, restrained green accent, clearer hierarchy, mobile collapse, visible focus and reduced motion. Build and inspect at required sizes.
- [x] Review diff, run complete relevant suites, document setup and verification, commit changes on the feature branch.

## Checks

Provider tests patch HTTP transport at the external boundary, while real parsing and API routes run. Saved endpoint checks reject all outgoing HTTP. URL tests verify client mode propagation. Browser checks switch modes, inspect observations and failures, and confirm responsive layout.

## Verification outcome

See [ticket 01](issues/01-modes-and-interface.md) for checks and limitations. User requested no push before review. Work remains local.
