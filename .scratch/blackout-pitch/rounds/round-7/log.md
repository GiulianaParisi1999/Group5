# Round 7 · Log

Documenter. Commits: participants `cfb65fd`, mentors `4455839`. Sources: the six files in this
folder and `data/blackout/stage-checklist.md`. Clock at writing: 06:05. I ran no test, build,
server or Slidev. I checked four things myself:

- `ls src/slides`: only `ideation/`. **`src/slides/pitch/` does not exist.**
- `data/blackout/`: no `heard-150.png`, no teammate clip, no person's result.
- **The 3b fallback file.** `data/blackout/README.md` says `atis-pitch-260.txt` is the **pitch
  script** (the words a teammate reads), not a speech-model output. I ran the app's parser on it in
  node (`parseAtis`, `src/lib/plume/atis.js`, read only): 260°, 4 kt, time 0655, "wind 260 degrees
  4 knots", no refusal. So pasting it works, but J's spoken line "the radio transcript, made offline
  on this laptop earlier" would not be true of it (see observations).
- `atis-pitch-260-synthetic-runs.json`: the four offline synthetic-voice runs (round 3) all give
  260°/4 kt, and all four heard the time as "0645", not "0655".

## What each participant did

| Who | Did | What the mentors found |
| --- | --- | --- |
| **Ideator A** | Script final; two rulings applied: **cut 1 taken**, beat 3b types **`Wind to niner 0 degrees, 4 knots`** (the checklist's string). **Slide table** (J): five slides of 10–16 words, every number a ledger "yes", every script line mapped to S1–S5 or APP. **Switch row** on the stopwatch sheet (T), two boxes, not estimated. Names blank. Not timed by a human. | J: what was asked; slide 5 is 17 words by his count, not 16; two rulings (drop 95% from slide 5; the repeatable line as slide 3's title). T: traced every slide number to a ledger "yes"; the old slide-5 text in `concept.md` ("twice") must go. |
| **Ideator B** | Checked for the deck: absent, stopped in one line. **Q2 in two sentences**, 2023 only about the wind cone. | Both: right. T: Q2 is now physically correct. |
| **Data scout** | Checklist +7 lines (80): **B0** online deck build and PDF export (`npm run build` → `dist/`, `npm run export` → `slides-export.pdf`), PDF to USB; **B11** `data/blackout/heard-150.png`; **B12** with Wi-Fi off, serve `dist/` on 127.0.0.1:4174 with `python3 -m http.server`, switch deck ↔ `/smog`, time it; one results row. **FLAG:** 0 of 4 human steps, no owner. | J: right; filled nothing in. T: B12's `python3` can be an installer stub that needs the network on a Mac without Command Line Tools; check in B0 or serve with Vite preview; export needs `playwright-chromium`; with hash routing, drop "never reload". |
| **Wind engineer** | **No change**; `src/visualization` frozen. 91 pass / 0 fail; svelte-check 0 errors, 9 warnings. Quoted the 3a `NO_PHONE`, the 3c line and the heard VOI line from source. | T re-ran `npm test` at 06:03: 91 pass. J: strings match A's ▶ lines. |

**Human steps: 0 of 4 done, no owner named** (A clip, B Wi-Fi-off run with B0/B11/B12, D print,
C stopwatch), for the fifth round running.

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
| **7** | **J** | **7** | **8** | **7** | **8** | **6** | **7** | **6** | **49** | **0.36** |
| **7** | **T** | **7** | **8** | **7** | **8** | **6** | **7** | **5** | **48** | **0.33** |

**Trend.**

- **Every score flat for the second round running.** Confidence **−0.01 each** (J 0.37 → 0.36,
  T 0.34 → 0.33): the first fall in the run.
- Both say the participants did exactly what was asked; the fall is the clock: the deck slipped
  again, no review round is left for it, and the human steps are still 0 of 4.
- **Ceilings unchanged.** J: about 0.5–0.55 with the deck and steps A–D; not above about 0.6
  without a real DCMR or GGD voice. Both mentors are far from the 0.9 stopping rule.

## Decisions taken this round

Where both mentors agree, it is the team's line. Where only one spoke, it is noted.

1. **Cut 1 taken; one typed string** (A, both mentors).
2. **A's slide table adopted** (both), with J's rulings:
   - **Slide 5** without "Exact wind: 95%": "Next: a DCMR drill, this winter. One radio sentence
     about doubles the right calls." The 95% is spoken only (cut 2) and on the backup slide (J).
   - **Slide 3's title is the repeatable line**: "The AI refuses twice before it helps.",
     replacing "Live, offline:" (J).
   - **Slide 4 as A wrote it** (J); "about one in six" for 18% stays spoken, never "exactly" (T).
3. **The old slide-5 text** ("About twice the right calls; 6 in 5,700 missed") is retired (T):
   "twice" breaks the "about doubles" rule. Replaced in `concept.md`.
4. **No clip without step A** (J): 3b pastes the committed `atis-pitch-260.txt` and never says
   "listen". The spoken wording is open (observations).
5. **Deck setup** (both): `fonts.provider: none`, **`routerMode: hash`** (T), exact pinned
   `@slidev/cli` and theme versions, `build` → `dist/`, `export` → `slides-export.pdf` (the names
   the scout's B0/B12 assume), no remote assets, slide-3 screenshots labelled "placeholder, to be
   replaced by the 150% run". Never `slidev dev`.
6. **Checklist B0, B11, B12 adopted** (both). T adds: check `python3 --version` online in B0 or
   serve `dist/` with Vite preview; export and open the PDF online (needs `playwright-chromium`);
   drop "never reload a slide URL" once hash routing is in.
7. **Q2 in two sentences** (B, T).
8. **Order of the morning** (both): a person writes seven names (owners A, B, D, C; presenter,
   driver, sheet holder), then A → B → D → C before any run-through. "Wi-Fi is off" only after B,
   "printed from this build" only after D, a time only after C; over 4:15 → cut 2.
9. **Pitch deck not built in this step** (fifth slip; see observations). Its full spec is in
   `concept.md`, "Pitch deck".
10. **Dropped:** any change to `src/visualization`, the script, Q&A or numbers; the 95% and
    "Live, offline:" on slides; the "twice" slide form; a clip or "listen" without step A; ×1.82
    on stage; participant rounds that only restate the frozen story.

## Steering for the next step

The clock (06:05) is at the gate (06:10), so the next step is most likely the final pitch step.
If another round runs, J and T limit it to checking the deck or copying a person's results.

| Who | Do | Stop | Expected |
| --- | --- | --- | --- |
| **Final step / documenter** | **Build `src/slides/pitch/`** from `concept.md` "Pitch deck": five slides with J's rulings, the three backup slides, notes split by the Screen column, `routerMode: hash`, `fonts.provider: none`, exact pins, `build`/`export`, placeholders labelled. Try the build; if not possible, say why in one line. Resolve the 3b fallback wording | Redesign; new numbers or lines | A deck J can click through, honestly labelled as not built or opened offline |
| **Ideator A** | Only if a round runs: read the deck against your table and the two rulings; report mismatches | New lines, timings, cues | "none" or a list |
| **Ideator B** | Only if the deck exists: every number on slides and notes against the ledger | Critique, alternatives | A short table, or nothing |
| **Data scout** | Align B0/B12 with the deck's real `package.json`; T's `python3` check or Vite command; "PDF opens in Preview"; drop "never reload" once hash routing is in; copy people's results verbatim | Any other checklist change | Zero to four changed lines |
| **Wind engineer** | Frozen. Act only on a step-B defect reported by a person, with a test | Any other change | "no change" |
| **Team (people)** | Write the seven names; A → B → D → C first thing tomorrow, before any run-through | — | The results table filled in by people |

## Observations by the documenter (not decided)

- **The pitch deck slipped a fifth round.** Both mentors made it this step's one deliverable. This
  documentation step was limited to three outputs (this log, `concept.md`, the ideation deck) and
  forbade installing packages, and the harness README puts the pitch deck in the final phase. I
  did not create `src/slides/pitch/`, and nothing was built, exported or opened, online or offline.
  `concept.md` now carries a copy-ready spec with T's `routerMode: hash`, the pin rule and J's two
  rulings applied.
- **The 3b fallback wording does not match the file.** J's line, "the radio transcript, made
  offline on this laptop earlier", would describe a speech-model output. `atis-pitch-260.txt` is the
  script the teammate is meant to read. The only offline transcripts are the four synthetic-voice
  runs (round 3, team laptop, possibly not the stage laptop), and they read the time as "0645".
  **Working line in `concept.md` (mine, not a mentor's):** paste `atis-pitch-260.txt` and say
  "the broadcast's text, prepared earlier". The final step or the mentors should decide.
- **The 95% in the backup table.** J says the 95% "stays in the backup table", but B's round-6
  table has no 95% row. I added one line under it in the spec ("With the exact wind: 95%
  (92–97%)", ledger row "95%"). It is marked as my addition.
- **Slide 5 word count:** J counted A's slide 5 as 17 words and the ruled version as 13; I count 14 for the ruled version ("Next: a DCMR drill, this winter. One radio sentence about doubles the right calls."). Either way it is under about 15.
- **The ideation deck's `package.json` still says `latest`**, as this step requires. T's pinning
  rule is for the pitch deck.
- **No human step is done and no name is written** in `concept.md`, the checklist or A's role
  table. I report them as blank.

## Not checked by the documenter

The app, any build or served page, `npm test`, svelte-check, any Slidev build or export, the
checklist commands, `python3` on the stage laptop, the timings, any word count other than slide 5 (counted by hand).
I ran `parseAtis` on one file in node and read the files named. Every other number is quoted from
the file named.
