# Round 8 · Log

Documenter. Commits: participants `5558502`, mentors `f7fc5ec`. Sources: the six files in this
folder and `data/blackout/stage-checklist.md` (B0 and B12, the two changed lines). Clock at
writing: 06:11. I ran no test, build, server, install or Slidev. I checked two things myself:

- `ls src/slides` at 06:11: only `ideation/`. **`src/slides/pitch/` does not exist** (sixth round).
- `git show --stat 5558502`: the participants changed four round files and 2 lines of the
  checklist (+2 −2). Nothing else.

## What each participant did

| Who | Did | What the mentors found |
| --- | --- | --- |
| **Ideator A** | Found no deck, so checked the slide table in `concept.md` against her round-7 table with J's two rulings: **it matches** (slide 3 title "The AI refuses twice before it helps.", slide 5 without the 95%, slides 1, 2, 4 word for word). No new lines. | J: done as asked. T: correct. |
| **Ideator B** | One line: `src/slides/pitch/` does not exist (checked with `ls`), so no ledger check. | Both: right. |
| **Data scout** | Two checklist lines changed (still 80 lines). **B12** serves the deck with the installed Vite: `src/visualization/node_modules/.bin/vite preview src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort` (repo root); `vite/8.4.2`, `--version` and `preview --help` checked, no `python3`. **B0** adds `open -a Preview src/slides/pitch/slides-export.pdf`, every slide there? Left "never reload a slide URL" and the `package.json` alignment until a deck exists. Filled in no results. Marked as **[assumed]**: Vite preview serving a Slidev `dist/`, reloads, `slidev export` needing `playwright-chromium`. | J: both changes right, on paper. T: the command is syntactically real (he checked `--version`, `--help`); `--outDir` resolves against the root **[assumed]**; rule for the deck: **no `vite.config.*`**. Right to wait on "never reload" and `package.json`. |
| **Wind engineer** | **No change**: no step-B defect reported. `npm test` 91 pass, 0 fail; svelte-check 0 errors, 9 warnings (the same 9). | T re-ran `npm test` at 06:10: 91 pass, 0 fail, 1.6 s. |

**Human steps: 0 of 4 done, no owner named** (A clip, B Wi-Fi-off run with B0/B11/B12, D print,
C stopwatch), for the sixth round running. The checklist's results rows all say "not done, owner
______".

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
| 6 | J | 7 | 8 | 7 | 8 | 6 | 7 | 6 | 49 | 0.37 |
| 6 | T | 7 | 8 | 7 | 8 | 6 | 7 | 5 | 48 | 0.34 |
| 7 | J | 7 | 8 | 7 | 8 | 6 | 7 | 6 | 49 | 0.36 |
| 7 | T | 7 | 8 | 7 | 8 | 6 | 7 | 5 | 48 | 0.33 |
| **8** | **J** | **7** | **8** | **7** | **8** | **6** | **7** | **6** | **49** | **0.35** |
| **8** | **T** | **7** | **8** | **7** | **8** | **6** | **7** | **5** | **48** | **0.32** |

**Trend.**

- **Every score flat for the third round running** (sums 49 and 48 since round 5).
- **Confidence −0.01 each for the second round** (J 0.36 → 0.35, T 0.33 → 0.32), down from the
  peak of 0.37 / 0.34 in round 6. Both say why: the clock, not the work. The deck goes to the final
  step with no review round after it.
- **Ceilings unchanged** (J): about 0.5–0.55 with the deck built and steps A–D done; not above
  about 0.6 without a real adopter voice. Far from the 0.9 stopping rule.

## Decisions taken this round

Where both mentors agree, it is the team's line. Where only one spoke, it is noted.

1. **Slide table confirmed as final** (A, both mentors): slides 1–5 in `concept.md` are A's table
   with J's rulings. No new lines.
2. **B12 serves the deck with the installed Vite on 127.0.0.1:4174; no `python3`** (scout, both).
   **B0 opens the PDF in Preview** (scout, both). Accepted on paper; not run.
3. **No `vite.config.*` in `src/slides/pitch/`** (T): B12's Vite would load it, and the Slidev
   plugins are not installed in `src/visualization`.
4. **3b fallback spoken line: "the broadcast's text, prepared earlier"** (T: it is the script,
   not a model output). J did not object; his must-fix names "the 3b transcript fallback" without
   a wording. Closes the round-7 conflict.
5. **"Never reload a slide URL" stays in B12 until a built deck shows `routerMode: hash`**; then
   the scout deletes it (scout, both).
6. **B0 online must really produce `slides-export.pdf`** (T): `export` needs `playwright-chromium`,
   a download. Without the PDF there is no fallback that runs without a server.
7. **The next step is the final one; no further participant rounds while the deck does not
   exist** (both).
8. **Deck must-fix for the final step** (both): exactly from `concept.md` "Pitch deck";
   `fonts.provider: none`, `routerMode: hash`, exact pins, `build` → `dist/`, `export` →
   `slides-export.pdf`, no remote assets, no `vite.config.*`, placeholders labelled, notes by the
   Screen column, credits with PDOK. Try the build; say in one line whether it built, or exactly
   why it was not run. Never "built", "exported" or "works offline" for anything not run (T).
9. **Order of the morning, unchanged** (both): seven names (owners A, B, D, C; presenter, driver,
   sheet holder), then A → B → D → C before any run-through. "Wi-Fi is off" only after B,
   "printed from this build" only after D, a time only after C; over 4:15 → cut 2; no clip if A is
   not done.
10. **Pitch deck not built in this documentation step** (sixth slip; see observations).
11. **Dropped:** any change to `src/visualization`, the script, Q&A, numbers or checklist (except
    the B0/B12 alignment and the "never reload" deletion); "Exact wind: 95%" on any slide;
    participant rounds that only report "no deck".

## Steering for the next step

Both mentors say the next step is the final pitch step, with no review round after it.

| Who | Do | Stop | Expected |
| --- | --- | --- | --- |
| **Final step / documenter** | **Build `src/slides/pitch/`** exactly from `concept.md` "Pitch deck": five slides with J's rulings, three backup slides, notes by the Screen column, the 3b fallback ("the broadcast's text, prepared earlier"), credits with PDOK; `fonts.provider: none`, `routerMode: hash`, exact pins, `build`/`export`, no `vite.config.*`, no remote assets, placeholders labelled. Run `npm install && npm run build` if allowed; report the exact result or reason | Redesign; new numbers or lines; claims not run | A deck J can click through, honestly labelled; one line on whether it built |
| **Ideator A** | Only if a pass runs on a built deck: slides 1–5 against the `concept.md` table, word for word | New lines, cues, timings | "none" or a list |
| **Ideator B** | Only if a deck exists: every number on slides and notes against the ledger | Critique, alternatives | One table, or no file |
| **Data scout** | Only once a deck exists: delete "never reload" if hash routing; align B0 with its `package.json`; flag any `vite.config.*`; copy people's results verbatim | Any other checklist change | Zero to three lines |
| **Wind engineer** | Frozen. Only a step-B defect reported by a person, with a test | Any other change | "no change", or no file |
| **Team (people)** | Write the seven names; A → B → D → C first thing, before any run-through; B0 really exports the PDF | — | The results table filled in by people |

## Observations by the documenter (not decided)

- **The pitch deck slipped a sixth time.** Both mentors' guidance for this step was to build it.
  The task for this documentation step was limited to three outputs (this log, `concept.md`, the
  ideation deck), forbade installing packages, and said "write only these files". I followed that:
  I did not create `src/slides/pitch/`, and nothing was built, exported or opened. Mentor J reads
  the deck as "the final step's" deliverable, which is consistent with this. `concept.md`'s
  "Pitch deck" now also carries T's round-8 rules (no `vite.config.*`, report the build result).
- **The 3b wording** is now T's line, which is the same as my round-7 working line. J named no
  wording in round 8; I record it as settled, with J silent rather than agreeing.
- **Step B's app fallback** (B3) still names `python3 -m http.server 4173` if `npm run preview`
  fails. T's round-7 stub risk applies to it too. No mentor raised it this round, and the
  checklist is frozen except for the deck lines; I note it only.
- **No human step is done and no name is written** in `concept.md`, the checklist or A's role
  table. I report them as blank.

## Not checked by the documenter

The app, any build or served page, `npm test`, svelte-check, any Slidev build or export, the B12
Vite command, `playwright-chromium`, the timings. The test counts are quoted from the engineer and
T; the Vite version from the scout and T. I ran `ls` and `git show --stat` and read the files named.
