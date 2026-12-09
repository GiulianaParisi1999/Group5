# 01: Real wind and chemical APIs, saved datasets, and UI refresh

Status: in-progress
Assignee: Codex
Branch: codex/data-modes-ui

## Intent

Implement the [approved design and criteria](../spec.md) and [implementation plan](../plan.md). User approved real wind and chemical readings and a calm, professional map interface. User requested local branch review before any push.

## Acceptance criteria

- [x] Saved data never calls live providers. HTTP-boundary checks cover context, geometry, checkers and factory requests.
- [x] Real wind and NO₂, PM₂.₅ and PM₁₀ observations retain correct units, source and per-component timestamps. Live provider parsing and real API/browser checks passed.
- [x] Source modes are isolated in API/cache keys and frontend asset URLs. Old requests cannot overwrite new source results.
- [x] Partial and unavailable providers show explicit states; fixtures do not appear as live readings.
- [x] Both map views expose persistent modes independently of computation; emissions keep their reporting year.
- [x] Calm light panels, labelled controls, focus styling, reduced-motion initialization and responsive layouts are implemented. Browser screenshots checked at 375, 768, 1024 and 1440 pixels; no horizontal page overflow.
- [x] Python checks, JavaScript checks, production build and fresh review pass.

## Comments

**Checks:** Regression tests at the provider/HTTP boundary and frontend API client, full existing Python suite, JavaScript suite, production build, real provider responses, source switching, map markers, chemical selection and responsive browser inspection.

**Verify:** Full Python suite: 51 passed before the final coverage regression was added. Final affected backend suite: 17 passed, including the additional whole-station regression and all 6 existing wind/API tests. JavaScript: 11 passed. Production build: passed. Logs under `verify/data-modes-ui/` (ignored). Browser verified real HARMONIE wind and all three chemical components, corrected station names and coordinates, mode persistence, saved local geometry and mobile overflow. Fresh review found source-switch and late-error races plus missing-station coverage; all fixed and rechecked with no remaining important findings. Diff whitespace check passed. Existing bundle-size and Starlette deprecation warnings remain. Physical model validation and a keyboard-only walkthrough were not performed. Verdict: ready for user review.

**Outcome:** Implementation remains local on the separate branch. No push or pull request, per the user's explicit review-first instruction. Leave this ticket open until the user completes review and authorizes integration.
