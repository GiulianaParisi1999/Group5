# 01: Blackout round, a steered ideation harness and the winning pitch

Status: in-progress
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

- [ ] The harness is in the repo and readable on its own: roles, the round protocol, the
      mentors' rubric and stopping rule (`src/harness/README.md`), and the workflow script that
      runs it (`src/harness/blackout-hackathon.workflow.js`).
- [ ] At least five rounds ran. Each round has the participants' work, both mentors' reviews
      with scores, confidence and guidance per participant, and the documenter's round log,
      under `.scratch/blackout-pitch/rounds/round-N/`.
- [ ] Each step of each round (participants, mentors, documentation) is its own commit on
      `blackout-pitch-01`; nothing pushed.
- [ ] The concept answers the blackout brief: what runs locally, what data is stored, what
      happens when sensors or services go silent, what is client-side, and who still gets
      helped.
- [ ] The wind engine changes keep `npm test` and `svelte-check` passing, with tests for what
      they add.
- [ ] Two Slidev decks: the ideation process (`src/slides/ideation/`) and the final pitch
      (`src/slides/pitch/`, five minutes: problem, insight, solution, proof, next step), and
      the pitch deck builds.
- [ ] The mentors' final confidence and remaining doubts are reported honestly.

## Comments
