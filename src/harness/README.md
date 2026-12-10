# Blackout round harness

A steered ideation harness for Group 5 (AIR × AI) for the last round of the 4TU hackathon, after
the organisers' new condition: the solution must keep working in a global Internet blackout
(`blackout-condition.md`). Seven agents play a hackathon team and its mentors, round after round,
until the mentors are close to certain the entry wins. Ticket:
`.scratch/blackout-pitch/issues/01-ideation-harness.md`.

The script that runs it is `blackout-hackathon.workflow.js` (a Claude Code workflow: plain
JavaScript with `agent()`, `parallel()`, `phase()` and `log()`).

## Roles

| Agent | Role | Owns |
| --- | --- | --- |
| **Ideator A**, users and impact | Who is helped and how, in the city and during the blackout; the story and the demo moment. | `rounds/round-N/ideator-a.md` |
| **Ideator B**, contrarian and edge | Attacks the current concept, looks for what makes it beat ten other teams, brings alternatives. | `rounds/round-N/ideator-b.md` |
| **Data scout** | Data streams that survive a blackout: local weather stations, sensors, radio, satellite direct broadcast, what to store beforehand, what to do when a stream goes silent. | `rounds/round-N/data-scout.md`, `data-streams.md` |
| **Wind engineer** | Improves the wind simulation engine in the app (`src/visualization/src/lib/windsim`, `lib/plume`): offline, client-side, honest under missing data. Keeps the tests green and adds tests. | code, `rounds/round-N/wind-engineer.md` |
| **Documenter** | Documents each round, keeps the current concept and the Slidev deck of the ideation process; at the end writes the pitch deck. | `rounds/round-N/log.md`, `concept.md`, `src/slides/` |
| **Mentor J**, jury and pitch | Former jury chair: judges like the jury, on the brief's pitch structure, wow, clarity, fit with AIR × AI. | `rounds/round-N/mentor-jury.md` |
| **Mentor T**, technical | Physics, data honesty, feasibility by the deadline, demo risk, whether the blackout story really works. | `rounds/round-N/mentor-tech.md` |

Paths under `rounds/` and `concept.md` are in `.scratch/blackout-pitch/`.

## A round

```mermaid
flowchart LR
  subgraph R["Round N"]
    direction LR
    P["Participants in parallel<br/>Ideator A · Ideator B<br/>Data scout · Wind engineer"] --> C1(["commit"])
    C1 --> M["Mentors in parallel<br/>Jury · Technical<br/>scores, confidence,<br/>guidance per participant"]
    M --> C2(["commit"])
    C2 --> D["Documenter<br/>round log, concept.md,<br/>ideation slides"]
    D --> C3(["commit"])
  end
  C3 --> Q{"round ≥ 5 and both<br/>mentors ≥ 0.9?"}
  Q -- no --> R
  Q -- yes, or round 7 --> F["Final: pitch deck<br/>→ mentors review<br/>→ one fix pass → commit"]
```

1. **Participants** (in parallel) read the brief, the blackout condition, `concept.md` and the
   mentors' last guidance for their role, do their work, and write their round file.
2. **Commit** the participants' step.
3. **Mentors** (in parallel, independently) read everything from the round, score it on the
   rubric, give a confidence that the entry wins, list what must be fixed and what to drop, and
   give each participant concrete guidance for the next round.
4. **Commit** the mentors' step.
5. **Documenter** writes the round log, rewrites `concept.md` (the single current version of the
   idea, with the decisions taken and the mentors' steering) and adds the round to the ideation
   deck.
6. **Commit** the documentation step.

The guidance each mentor gives a participant is passed into that participant's prompt in the
next round, so the steering is explicit and on record.

## Rubric (both mentors, each 0–10)

From the brief's pitch structure, the new condition and what makes a demo land:

- **Problem**: real, specific, felt in Rotterdam; who suffers.
- **Insight**: something the jury did not know, backed by our data.
- **Solution**: clear, fits AIR × AI, one sentence a juror can repeat.
- **Proof**: a working demo and a number, honest about limits.
- **Next step**: who adopts it, what happens after the hackathon.
- **Blackout resilience**: what runs locally, what is stored, what happens when sensors or
  services go silent, what is client-side, who still gets helped; shown, not only told.
- **Demo readiness**: can the team show it tomorrow, offline, in five minutes, without risk.

Each mentor also gives a **confidence** from 0 to 1: the chance this entry wins among eleven
teams.

## Stopping rule

At least five rounds. After round five, stop as soon as both mentors give a confidence of at
least 0.9; otherwise stop after round seven and report the remaining doubts as they are.

**Overnight run (the run in use).** With a `gate` in the arguments, an agent reads the clock and
the plan's usage limits before every round after the first. Rounds go on, past seven and past a
confidence of 0.9, while it is before 06:10, the weekly limit is at most 60% used (at least 40%
left) and the 5-hour window is under 90% used; then the final pitch is written, by about 07:00.
Arguments: `{ minRounds: 5, maxRounds: 7, hardMax: 30, stopOnConfidence: false, gate: { until:
'06:10', weeklyMaxUsed: 60, fiveHourMax: 90 } }`.

## Rules for every agent

- Work in this repository, on branch `blackout-pitch-01`. Never push, pull, rebase, switch
  branches or touch other branches.
- Only the commit steps commit; agents do not commit themselves.
- Be honest: no invented data, no claims the code cannot back. Mark assumptions.
- Code changes keep `npm test` and `npx svelte-check` passing in `src/visualization`.

## Outputs

- `.scratch/blackout-pitch/rounds/round-N/`: every agent's work per round.
- `.scratch/blackout-pitch/concept.md`: the current concept.
- `.scratch/blackout-pitch/data-streams.md`: the data scout's catalogue.
- `src/slides/ideation/`: Slidev deck of the ideation process.
- `src/slides/pitch/`: Slidev deck of the final pitch, separate from the process deck.
