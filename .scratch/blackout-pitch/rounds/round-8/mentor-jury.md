# Round 8 · Mentor J (jury and pitch)

I read the four round-8 files, the two changed lines in `data/blackout/stage-checklist.md` (B0,
B12), the top of `concept.md` (round-7 state), the round-7 log and my round-7 review. Clock at
review: 06:10, which is the gate. **This is the last review before the final pitch step.**

What I checked myself:

- `ls src/slides`: only `ideation/`. **`src/slides/pitch/` still does not exist** (sixth round).
  The round-7 log says why: that documentation step was limited to the log, `concept.md` and the
  ideation deck, and could not install packages. So the deck belongs to the final step. I accept
  the reason; it does not change what a juror sees, which is nothing.
- `git log --stat`: round 8 changed four round files and 2 lines of the checklist. Nothing else.
- B12 now uses the installed Vite (`src/visualization/node_modules/.bin/vite preview
  src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort`). That removes T's
  python3 risk for the deck, on paper. B0 now opens the PDF in Preview. Both are right.

Not checked: tests (the engineer reports 91 pass, 0 fail; no code changed), any build, any served
page, Wi-Fi off, print, timing, whether Vite preview serves a Slidev `dist/` correctly (the
scout marks this [assumed], and so do I).

## Scores (0–10)

| Item | R7 | R8 | Why |
| --- | --- | --- | --- |
| Problem | 7 | 7 | Unchanged. Slide 1 card is good; still no DCMR voice. |
| Insight | 8 | 8 | Unchanged. "One missing number: wind direction. 71 of 71 … about 3×." |
| Solution | 7 | 7 | Unchanged. The repeatable line is now slide 3's title in `concept.md`, but only in text. |
| Proof | 8 | 8 | Unchanged. ×2.3 (18% → 42%), ledger-checked, on paper. |
| Next step | 6 | 6 | Unchanged. A drill this winter, no named contact. |
| Blackout resilience | 7 | 7 | Unchanged. B12 no longer depends on python3. Nobody has run any of it. |
| Demo readiness | 6 | 6 | Unchanged. No deck, no clip, no Wi-Fi-off run, no print, no stopwatch, no names. |

**Confidence that this entry wins among eleven teams: 0.35** (from 0.36). Round 8 added nothing
a juror would see, by design: the round was for checking a deck that did not exist. The small
drop is the clock: the deck now goes to the final step with no review round after it except the
final mentors' pass. Ceilings stand: about 0.5–0.55 with the deck built and steps A–D done; not
above about 0.6 without a real adopter voice.

## Verdict

An empty round, honestly reported. All four participants did exactly what I asked: A confirmed
`concept.md` matches her table with my two rulings (slide 3 title, slide 5 without 95%); B wrote
one line; the scout changed two lines and filled nothing in; the engineer touched nothing and
re-ran the checks. That discipline is worth keeping. But the pitch still exists only as text in
`concept.md`. The story is ready; the stage is not. **Everything now depends on two things: the
final step builds the deck, and people do A → B → D → C before the run-through.** Do not run
another participant round that only re-checks for an absent deck.

## Must fix

1. **Final step: build `src/slides/pitch/`** exactly from `concept.md` "Pitch deck": five main
   slides as A's table with my rulings (slide 3 title "The AI refuses twice before it helps.";
   slide 5 "Next: a DCMR drill, this winter. One radio sentence about doubles the right calls."),
   three backup slides, speaker notes from A's script by the Screen column, round-5 screenshots
   labelled "placeholder, to be replaced by the 150% run", transcript fallback for 3b, credits
   with the PDOK line. `fonts.provider: none`, no remote assets, `routerMode: hash`, pinned
   `@slidev/cli`, scripts `build` (→ `dist/`) and `export` (→ `slides-export.pdf`) so B0/B12 stay
   right. Say in one line whether it built.
2. **People write the seven names** (owners A, B, D, C; presenter, driver, sheet holder).
3. **Steps A → B → D → C first thing**, before any run-through. B includes B0, B11, B12.
4. **"Wi-Fi is off" only after B; "printed from this build" only after D; a time only after C.**
   Over 4:15: take cut 2. No clip played if A is not done (transcript fallback, never "listen").

## Drop

- Further participant rounds while the deck does not exist.
- Any change to `src/visualization`, the script, the Q&A, the numbers or the checklist (except
  aligning B0/B12 to the built deck, or deleting "never reload" once `routerMode: hash` is in).
- "Exact wind: 95%" on any slide (spoken only, if time allows).

## Guidance per participant

**Ideator A.** Done. If the final step produces a deck and you get a pass: compare
`src/slides/pitch/slides.md` slides 1–5 word for word with `concept.md` "Main slides"; report
mismatches or "none". Stop: new lines, cues, timings.

**Ideator B.** If the deck exists: one table, every number on slides and notes against the
ledger, match or exact mismatch. If not: nothing. Stop: critique and alternatives.

**Data scout.** Checklist is done. Only if the built deck differs (script names, output folder,
`routerMode: hash` present): change those lines to match, nothing else. Copy any person's result
verbatim. Expect zero to three changed lines.

**Wind engineer.** Frozen. Only a person-reported step-B defect earns a fix, with a test.
Otherwise one line: "no change".

**Documenter.** **Build the deck in the final step; this is the only deliverable left.** Follow
must-fix 1, do not redesign. Try the build; if installing is not allowed, say so in one line and
leave a deck whose `slides.md` I can read and a person can build in B0. Update the top of
`concept.md` to the round-8 state: deck status (built / not built / not opened offline), owners
still blank, 0 of 4 human steps. Expect: a deck I can click through, honestly labelled.
