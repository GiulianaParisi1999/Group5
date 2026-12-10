# 01: Blackout round, a steered ideation harness and the winning pitch

Status: done
Assignee: Ozgun Balaban (with Claude)

## What

The organisers added a condition for the final pitch: the solution must keep working in a global
Internet blackout (`src/harness/blackout-condition.md`). A harness of agents works the idea over
at least five rounds:

- 5 participants: two ideators, a data scout (data streams that survive the blackout, like local
  weather stations), a wind engineer (improves the wind simulation engine), a documenter
  (documents each step, keeps a Slidev deck of the process);
- 2 mentors, who review every round critically, score it like the jury would and steer each
  participant.

The rounds stop when both mentors are close to certain the entry wins (confidence ≥ 0.9, after
at least five rounds) or after seven rounds. Then the documenter writes the final pitch as a
separate Slidev deck, the mentors review it, and it is fixed once.

Work stays local: every step is committed on `blackout-pitch-01`, nothing is pushed.

## Acceptance criteria

- [x] The harness is in the repo and readable on its own: roles, the round protocol, the
      mentors' rubric and stopping rule (`src/harness/README.md`), and the workflow script that
      runs it (`src/harness/blackout-hackathon.workflow.js`).
- [x] At least five rounds ran. Each round has the participants' work, both mentors' reviews
      with scores, confidence and guidance per participant, and the documenter's round log,
      under `.scratch/blackout-pitch/rounds/round-N/`.
- [x] Each step of each round (participants, mentors, documentation) is its own commit on
      `blackout-pitch-01`; nothing pushed.
- [x] The concept answers the blackout brief: what runs locally, what data is stored, what
      happens when sensors or services go silent, what is client-side, and who still gets
      helped.
- [x] The wind engine changes keep `npm test` and `svelte-check` passing, with tests for what
      they add.
- [x] Two Slidev decks: the ideation process (`src/slides/ideation/`) and the final pitch
      (`src/slides/pitch/`, five minutes: problem, insight, solution, proof, next step), and
      the pitch deck builds.
- [x] The mentors' final confidence and remaining doubts are reported honestly.

## Comments

### Verify · 2026-12-10 06:30 · commit d03ab2f

| Criterion | Check | Result |
| --- | --- | --- |
| Harness readable on its own | Read `src/harness/README.md` and the workflow script | pass. The stopping rule was changed for the overnight run: a time and usage gate (no new round after 06:10, weekly ≤ 60% used), not "confidence ≥ 0.9 or 7 rounds". The README describes it. |
| ≥ 5 rounds with full outputs | `ls .scratch/blackout-pitch/rounds/` | pass: 8 rounds plus `final/`. Each round has 4 participant files, 2 mentor reviews (scores, confidence, guidance per participant) and `log.md`. |
| One commit per step, nothing pushed | `git log b7ba2fc..HEAD`; no push was made | pass: 24 round commits and 3 pitch commits. Round 1 is committed twice (`39541a2`–`c9defdc` and `8af0332`–`772ed03`), because the resume served nothing from cache and re-ran round 1. |
| Concept answers the blackout brief | `concept.md` § Blackout mode | pass: rows cover what runs locally, the stored data, silent sensors and services, what is client-side, and who is helped. One cell is out of date: it still says "the pitch deck does not exist" (written in round 8). |
| Wind-engine changes keep tests green | `npm test`; `npx svelte-check --threshold error` | pass: 91/91 tests; 0 errors, 9 warnings |
| Two decks; the pitch deck builds | `npx slidev build` in `src/slides/pitch/` and `src/slides/ideation/` | pass: both exit 0. The ideation deck needed `npm install` first; its lockfile is committed with this entry. |
| Final confidence reported honestly | `rounds/final/mentor-*.md` | pass. Jury 0.38 (about 0.5 with the fixes and the human steps); tech 0.30. Trend over rounds 1–8: 0.20 → 0.37 peak (round 6) → 0.35. |

**Standards:** the work stayed within the allowed paths (`.scratch/blackout-pitch`, `src/harness`, `src/slides`, `src/visualization`, `data`). Repo style was not re-read across the whole diff.

**Not checked:**
- the decks were not opened in a browser;
- the pitch was not run with Wi-Fi off;
- no PDF export.

The four human steps (A: clip, B: Wi-Fi-off run, D: prints, C: stopwatch) are 0 of 4 done and have no owners.

**Stash:** `stash@{0}` holds the partial round 2 from the stopped first run. It is kept, not applied.

**Verdict:** ready to merge as a local branch. Not pushed.
