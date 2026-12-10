# Round 6 · Log

Documenter. Commits: participants `d7e4776`, mentors `885be3c`. Sources: the six files in this
folder and `data/blackout/stage-checklist.md`. I ran no model, test, build, server or Slidev. I
checked five things myself, read-only:

- `BlackoutPanel.svelte` lines 206–210: `{#if voi && blackout.heard}` prints "Most valuable
  missing input: **{voiHeardName(voi.name)}** ({windAge})." with no count; `{:else if voi}` keeps
  the held/silent line with "Knowing it would leave about …".
- `panel-text.js`: `voiHeardName = (name) => \`a fresher ${name}\``.
- `stage-checklist.md` B8 uses `Wind to niner 0 degrees, 4 knots` and the exact refusal text;
  B10 says "top 8 shows" and asks the person to write the heard VOI line; the results table is 7
  rows, all "not done, owner ______". It has **no step for the pitch deck** (Mentor T's new
  must-fix).
- `src/slides/` holds only `ideation/`. **`src/slides/pitch/` does not exist.**
- `slidev` is not on the PATH; `src/slides/ideation` has no `node_modules`.

## What each participant did

| Who | Did | What the mentors found |
| --- | --- | --- |
| **Wind engineer** | **Heard-state VOI count hidden.** After a heard wind is confirmed the line reads "Most valuable missing input: a fresher wind direction (last heard 5 min ago)."; "Knowing it would leave about N" stays only in held and silent. One new test. **91 pass, 0 fail**; svelte-check 0 errors, 9 warnings; **`test:slow` 3 of 3, 184 s.** One sentence on 426 → 562: the two counts average over different weather sets (held: 25 directions within ±127° of 310°, 5 speeds; heard: 29 directions within ±92° of 260°, 7 speeds); which difference dominates was not measured. **`src/visualization` frozen** at this round's participants' commit. Not done: the 150% heard screenshot (no server allowed; it moves to step B). | Both re-ran `npm test`: 91 pass. J: the fix is in code, **not seen in a browser** by anyone. T: one fragility, the heard line prints "a fresher {voi.name}" whatever input wins; it is the direction at the story hour only, so never drive the demo to another hour. |
| **Ideator A** | **Script final, not timed by a human.** Beat 2 re-measured offline (23.8 → 18.5 s) after the two cuts; "about doubles" in beat 5; beat 3b **typed**; "top 8 appears; the phone page holds 30"; two **▶ POINT + READ** cues (3a "No phone list …", 3c "List unchanged …"); 3a's first line conditional on step B. **Role table** (presenter, laptop driver, sheet holder; blank). **Stopwatch sheet** for step C. Ledger: every row "yes", held 23.0% denominator corrected to 1,891. **Q&A 12** ("why still the direction after the radio"). Machine read about 4:20, plausibly 4:30 with the read-aloud lines. | J: cleanest round; take the first cut now; one typed string (the checklist's, with the comma). T: same cut as a default now; add a "switch slides ↔ app" row to the stopwatch sheet. |
| **Ideator B** | No runs. **Backup slide** text (6-h row, one line on "paired", footer). **Three proof answers** (≤ 15 s by word count): "Is 42% good?", "Why only January 2017?", "What if the radio is wrong?". Five-line handover: 13.4% is two scripts, footer string, verb rule, held "one in four" yes, never 16.4% or ×1.82 on a slide. | J: exactly what was asked; keep the 2023 sentence in Q2, cut the rest. T: "holds on 2023" is about the wind cone's coverage (94.6–98.1%), never right calls; cut Q2 to two sentences. |
| **Data scout** | Checklist rewritten to **one page** (73 lines): B8 exact string and refusal (checked by node at 05:44), full `NO_PHONE` (B7), "top 8 shows; Print phone page reachable by scroll" (B10), clipboard order, stage zoom and the 5 m check, 3b timed. Results table honest: 7 rows "not done, owner ______". Transcript fallback slide text and PDOK credit handed to the documenter. **FLAG:** no human step done, no owner named. | Both: right. T: the slides are a new blackout dependency the checklist never tests; add a B0 step (install, build or PDF-export the deck online; open it with Wi-Fi off and switch to `/smog` once). |

**Human steps: 0 of 4 done, no owner named** (A clip, B Wi-Fi-off run, D print, C stopwatch), for
the fourth round running.

## Mentors' scores and confidence

| Round | Mentor | Problem | Insight | Solution | Proof | Next step | Blackout | Demo | Sum | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1, first pass | J | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 28 | 0.12 |
| 1, first pass | T | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 28 | 0.12 |
| 1, second pass | J | 7 | 6 | 5 | 6 | 6 | 5 | 4 | 39 | 0.20 |
| 1, second pass | T | 6 | 5 | 5 | 6 | 5 | 5 | 3 | 35 | 0.20 |
| 2 | J | 7 | 7 | 5 | 7 | 6 | 6 | 4 | 42 | 0.25 |
| 2 | T | 7 | 6 | 6 | 7 | 5 | 6 | 4 | 41 | 0.27 |
| 3 | J | 7 | 8 | 5 | 7 | 6 | 7 | 5 | 45 | 0.27 |
| 3 | T | 7 | 7 | 5 | 7 | 6 | 7 | 4 | 43 | 0.27 |
| 4 | J | 7 | 8 | 6 | 8 | 6 | 7 | 6 | 48 | 0.33 |
| 4 | T | 7 | 8 | 6 | 7 | 6 | 7 | 5 | 46 | 0.30 |
| 5 | J | 7 | 8 | 7 | 8 | 6 | 7 | 6 | 49 | 0.36 |
| 5 | T | 7 | 8 | 7 | 8 | 6 | 7 | 5 | 48 | 0.33 |
| **6** | **J** | **7** | **8** | **7** | **8** | **6** | **7** | **6** | **49** | **0.37** |
| **6** | **T** | **7** | **8** | **7** | **8** | **6** | **7** | **5** | **48** | **0.34** |

**Trend.**

- **Every score is flat** for both mentors for the first time. Confidence +0.01 each (J 0.36 →
  0.37, T 0.33 → 0.34).
- Both say the agent work is done and verified: the story, the screen and the numbers agree, the
  ledger has no pending row, the code is frozen with green tests.
- **What holds the score down is not software:** no pitch deck (fourth round), no human step
  done, no owner named, no human timing.
- **Ceilings.** J: about 0.5–0.55 with the deck built and steps A–D done; not above about 0.6
  without a real adopter voice (one DCMR or GGD person). T: "the gap between 0.34 and 0.6 is
  about two hours of human work".

## Decisions taken this round

Where both mentors agree, it is the team's line. Where they differ, I say so and give the
working line used in `concept.md`.

1. **Heard VOI count hidden, with a test** (engineer; closes the round-5 disagreement). The heard
   line reads "a fresher wind direction (last heard 5 min ago)". The held screen keeps "about 426
   of 1,357"; nothing on the heard screen is paired with it.
2. **`src/visualization` is frozen** (both) at `d7e4776`. Change only if a rehearsal finds a
   defect, and then only with a test (T).
3. **The demo stays on the story hour** (T): the heard VOI wording is right only where the best
   input is the direction, which A checked for 08:00 in `story-hour.json`.
4. **First cut taken now** (both): "one caller, ninety minutes" leaves the spoken 3c line (the
   phone page still prints the assumption). The second cut (the 95% sentence in beat 5) stays
   the stopwatch's call (both).
5. **One typed misheard string everywhere** (J): `Wind to niner 0 degrees, 4 knots`, the
   checklist's version. T confirmed both variants refuse with the same text; the driver
   rehearses one.
6. **Q&A 2 ("Why only January 2017?") — the mentors differ in detail.** J: keep the 2023 sentence,
   cut the rest ("…The wind cone comes from ten years of KNMI and holds on 2023."). T: two
   sentences; if 2023 is mentioned, only as "the wind cone was checked on 2023", never as the
   result holding. **Working line:** J's cut with T's wording: *"It is the stagnant episode we
   have hour by hour. One episode, so we show an interval, not a point. The wind cone comes from
   ten years of KNMI and was checked on 2023."*
7. **Q&A 12 stands** as A wrote it (J); it matches the new panel wording.
8. **B's backup slide, footer and three proof answers** go into the deck and the Q&A as written
   (J), with decision 6 applied to Q2.
9. **Stage roles and cues adopted:** presenter, laptop driver (the person who did step B), sheet
   holder (the person who did step D); two ▶ POINT + READ cues. **Names stay blank** until a
   person writes them (J).
10. **Human steps in the order A → B → D → C, owners first** (both). Without B, the line is "served
    from this laptop's own address", never "Wi-Fi is off"; without D, never "printed from this
    build".
11. **The 150% heard screenshot is taken in step B** (J, engineer). The round-5 screenshots stay
    only as placeholders labelled "to be replaced by the 150% run"; the round-5 heard screenshot
    shows the old VOI count.
12. **The pitch deck must be offline-safe** (T, new): `fonts.provider: none`, no remote assets, a
    **pinned** `@slidev/cli` version (not `latest`), `build` and `export` scripts; built to static
    or exported to PDF online; opened with Wi-Fi off in step B together with `/smog`; a PDF on the
    laptop and on a USB stick; **never presented from `slidev dev`**.
13. **Pitch deck in `src/slides/pitch/`** (both, must-fix, fourth round). **Not built in this
    step** (see observations).
14. **Retired / dropped:** any further change to `src/visualization` without a rehearsal defect;
    any new number, run, interval, beat, persona, channel or Q&A item; "one caller, ninety
    minutes" spoken; the round-5 heard screenshot as the fallback once the 150% one exists; "holds
    on 2023" as a claim about right calls; the tail of B's Q2; B's critique and alternatives
    (story frozen); presenting from `slidev dev` or with an unpinned `latest`.

## Steering for round 7

| Who | Do | Stop | Expected |
| --- | --- | --- | --- |
| **Ideator A** | Apply the two rulings only (cut 1 taken; the comma string). J: one table, slide number → on-screen words (≤ about 15 per slide) → spoken beat, and mark which slide the presenter is on at each line. T: add a row "switch slides ↔ app, seconds" to the stopwatch sheet | New lines, cues, numbers or Q&A | A script identical except for the cut; the slide-text table; names only if a person gives them |
| **Ideator B** | J: once `src/slides/pitch/` exists, list every number on every slide against the ledger, row by row (match, or the exact mismatch). If no deck: say so in one line and stop. T: Q2 per decision 6 | Runs, critique, alternatives | A short table, or one line, or no file |
| **Data scout** | T: add **B0** (online: `npm install`, then build the pitch deck to static or export it to PDF), and in B with Wi-Fi off open the deck, switch to `/smog` and back once, record the seconds; one results row; the PDF location (laptop and USB). J: one row in step B, "take the heard screenshot at the stage zoom, save as `data/blackout/heard-150.png` (or similar)". Copy any person's results verbatim | Any other checklist change; filling results yourself | The same one page plus about five lines |
| **Wind engineer** | Frozen. J: if the deck needs them, give the exact panel strings at 3a, 3c and the heard VOI line as they render (at most five lines). T: act only if step B finds a defect, with the exact text and a test | Any change to `src/visualization` | No file, or "no change", or five lines |
| **Documenter / final step** | **Build `src/slides/pitch/`** offline-safe (decision 12) from "Pitch deck, slide text" in `concept.md`; speaker notes = A's final script; try `slidev build` or a parse and report honestly; note whether anyone opened it with Wi-Fi off (it will say no until step B) | — | A deck J can click through |
| **Team (people)** | Write the names: four step owners and three stage roles. Then A → B → D → C before any run-through, with B0 for the deck | — | The results table filled in by people |

## Observations by the documenter (not decided)

- **The pitch deck slipped a fourth round.** Both mentors made it this step's must-fix, and J
  will not raise his score without a deck he can click through. This documentation step was
  again limited to three outputs (this log, `concept.md`, the ideation deck), and the harness
  README puts the pitch deck in the final phase. I did not create `src/slides/pitch/` and I did
  not run `slidev build` on anything; Slidev is not installed here and this step forbids
  installing packages. What I did: `concept.md` now holds the full slide text, the exact backup
  slide, the transcript fallback, the credits, the speaker-notes mapping and T's offline rules
  (headmatter, pin, build/export, no `slidev dev`), ready to copy. **Nobody has opened any pitch
  deck with Wi-Fi off, because none exists.**
- **The ideation deck's `package.json` still pins `latest`** (as this step's instructions
  require). T's pinning rule is for the pitch deck, which is the one shown on stage; the
  ideation deck is not part of the pitch.
- **No human step is done and no name is written**, in `concept.md`, the checklist or A's role
  table. I report them as blank.
- **Timing is still over 4:15 at machine pace.** A: about 4:20, plausibly 4:30 with the two
  read-aloud lines (their seconds estimated). Cut 1 removes about 2 s (A's estimate). At about 130
  wpm A estimates about 3:45 **[assumed]**. No human has timed it.
- **The heard VOI line has not been seen rendered** by anyone (no server allowed for agents); the
  test checks the template, not a browser. Step B checks it (B10).

## Not checked by the documenter

The app, any build or served page, `npm test`, `test:slow`, svelte-check, the refusal strings in
node or a browser, `story-hour.json`, the timings, the checklist commands, any Slidev build.
Every number above is quoted from the file named.
