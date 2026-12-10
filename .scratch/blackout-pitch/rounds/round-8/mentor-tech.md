# Round 8 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
round-8 files, the checklist diff (HEAD~1 → HEAD, 2 lines), the round-7 log and the deck status
lines in `concept.md`.

What I ran myself (06:10, the gate):

- `npm test` in `src/visualization`: **91 pass, 0 fail, 1.6 s** (matches the engineer).
- `ls src/slides`: only `ideation/`. **`src/slides/pitch/` still does not exist** (sixth round).
- `ls data/blackout`: no `heard-150.png`, no results file. No human step done.
- `src/visualization/node_modules/.bin/vite --version`: `vite/8.4.2`; `vite preview --help` lists
  `[root]`, `--outDir` and `--strictPort`. The scout's B12 command is syntactically real.

Not run by me: svelte-check, any build, any served page, Slidev build or export, the B12 command.

## Check of the scout's B12 command

`vite preview src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort` (repo root).

- `--outDir` is resolved against the `[root]` argument, so it serves `src/slides/pitch/dist`
  **[assumed from Vite's config resolution, not run]**.
- Vite looks for a `vite.config.*` in that root. A plain Slidev deck has none; if the documenter
  adds one that imports Slidev plugins that are not installed in `src/visualization`, preview
  fails. **Rule for the documenter: no `vite.config.*` in `src/slides/pitch/`.**
- Vite preview's default SPA fallback sends `index.html` for unknown paths, so a reload should
  survive even without hash routing **[assumed, not run]**. Keep `routerMode: hash` anyway: it
  also makes the exported `dist/` work from any other server.
- It needs no Python and no network. This closes my round-7 must fix 2 on paper.

## Scores

| Item | R7 | R8 | Why |
| --- | --- | --- | --- |
| Problem | 7 | 7 | Unchanged. |
| Insight | 8 | 8 | Unchanged. |
| Solution | 7 | 7 | Unchanged, correctly. |
| Proof | 8 | 8 | Numbers trace to the ledger (checked in round 7); nothing new to check. |
| Next step | 6 | 6 | Still no named DCMR contact or date. |
| Blackout | 7 | 7 | B12 no longer depends on a possible Python installer stub; still never run with Wi-Fi off. |
| Demo readiness | 5 | 5 | Deck absent, 0 of 4 human steps, no owners, no human timing. |

**Confidence: 0.32.** Down 0.01 again for the clock, not for the work: the participants did
exactly what was asked, but at the gate there is still no deck, no Wi-Fi-off run and no timed
rehearsal, and the next step is the final one with no review round after it.

## Verdict

A correct, minimal round. A confirmed the slide table in `concept.md` matches his table with J's
two rulings. B checked for the deck and stopped in one line. The scout made the two edits I asked
for (Vite on 127.0.0.1:4174 instead of `python3`; the PDF opened in Preview in B0) and rightly
left "never reload" and the `package.json` alignment until the deck exists. The engineer froze
and re-ran the checks; I reproduced 91/0.

Nothing a juror will see changed. The deck has slipped six times because the documentation step
is not allowed to build it; it now lands in the final step with no review after it. Every
remaining risk is in that step and in the people's morning (A → B → D → C).

## Must fix (in order of risk)

1. **Build `src/slides/pitch/` in the final step**, from `concept.md` "Pitch deck":
   `fonts.provider: none`, `routerMode: hash`, exact pinned `@slidev/cli` and theme, scripts
   `build` (→ `dist/`) and `export` (→ `slides-export.pdf`), **no `vite.config.*`**, no remote
   assets, slide-3 screenshots labelled "placeholder". If packages cannot be installed, still
   write the source files and say plainly that it was never built.
2. **B0 online must actually produce the PDF** (needs `playwright-chromium`, a download). Without
   it, there is no zero-server fallback and the deck depends on one server process.
3. **Seven names, then A → B → D → C** before any run-through. Until B is done the stage line is
   "served from this laptop's own address"; until C is done, cut 2 is the stopwatch's call.

## Drop

- Any change to `src/visualization`, the script, Q&A or numbers.
- Further participant rounds that only report "no deck" (this one was the last useful one).
- "Never reload a slide URL", once the built deck shows `routerMode: hash`.

## Guidance per participant

**Ideator A.** Done. Only if a deck exists in a later step: compare its slides 1–5 with the
`concept.md` table, word for word, one line per mismatch or "none". Otherwise no file.

**Ideator B.** Done. Only if a deck exists: every number on slides and notes against the ledger,
one line per slide. Otherwise no file.

**Data scout.** Done for now. Once the deck exists: delete "never reload a slide URL" if its
headmatter has `routerMode: hash`; align B0's script names with its `package.json`; if it has a
`vite.config.*`, flag that B12 may break. Copy people's results verbatim. Nothing else.

**Wind engineer.** Frozen. Act only on a step-B defect a person reports with exact text, with a
test. Expect no file.

**Documenter.** The final step's one deliverable is the deck as in must fix 1. Try
`npm install && npm run build` in `src/slides/pitch/` if allowed; report the exact result or the
exact reason it was not run. Do not write "built", "exported" or "works offline" for anything not
run. Resolve the 3b fallback wording as "the broadcast's text, prepared earlier" (it is the
script, not a model output). Keep the blanks for names and results blank.
