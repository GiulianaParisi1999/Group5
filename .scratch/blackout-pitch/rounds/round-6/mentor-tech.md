# Round 6 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
round-6 files and the rewritten `data/blackout/stage-checklist.md`. I also read the code diff
8ca856b → d7e4776 (`BlackoutPanel.svelte`, `panel-text.js`, `panel-text.test.js`), grepped
`concept.md` for the verb, "pending", "top 30" and the old test string, and looked at
`src/slides/`.

What I ran myself (05:5x):

- `npm test` in `src/visualization`: **91 pass, 0 fail, 1.6 s.**
- `parseAtis` + `refusal` on the 3b line and on six typing slips (scratch script, not committed):

| Typed in 3b | Panel message |
| --- | --- |
| `Wind to niner 0 degrees, 4 knots` (checklist B8) | Direction unclear (heard 'to 90'): not used. … |
| `wind to niner 0 degrees 4 knots` (script 3b) | same, word for word |
| `Wind to nine 0 …` / `… niner zero …` / `… 4 knts` | same |
| `wind niner 0 degrees 4 knots` ("to" dropped) | Direction unclear (heard '90') … (still refused) |
| `Wind ro niner 0 …` / `Wind too niner 0 …` | Direction unclear (heard 'ro 90' / 'too 90') … |
| `wind to niner 0 degres 4 knots` | No direction in '…': not used. … (still refused, other wording) |
| `Wind 260 degrees. 4 knots.` (3c) | accepted, 260 / 4 |

So the typed misheard line is robust: every slip I tried still refuses. A two-digit direction
is never accepted. Not run by me: svelte-check, `test:slow`, a build, a served page. I take the
engineer's numbers for those (0 errors, 9 warnings; 3 of 3 in 184 s).

## Scores

| Item | R5 | R6 | Why |
| --- | --- | --- | --- |
| Problem | 7 | 7 | Unchanged and fine. |
| Insight | 8 | 8 | Unchanged: 71 of 71 h, 3.2×. |
| Solution | 7 | 7 | The heard screen now has no number that contradicts the held screen. Good, but small. |
| Proof | 8 | 8 | The ledger is clean: no pending row, 13.4% from two scripts, "about doubles" by the team's own rule, Q&A 9 re-read from the file. |
| Next step | 6 | 6 | Still "one laptop, one drill", no named contact and no date. |
| Blackout | 7 | 7 | Still not run by a person with Wi-Fi off. And the slides are a new, unchecked online dependency (must fix 1). |
| Demo readiness | 5 | 5 | The script, the checklist and the code agree for the first time. But the human chain is still 0 of 4 for the fourth round, and the deck does not exist yet. |

**Confidence: 0.34.** This round did what I asked, with precision. But none of it changes
what a juror will see, because nobody has yet run it on the stage laptop with Wi-Fi off. The
gap between 0.34 and 0.6 is about two hours of human work, and the agents cannot do it.

## Verdict

This is a clean closing round. The engineer took the 426 → 562 trap off the heard screen with
a test and froze the code. `test:slow` passes, so the held-cone change is verified. The scout
turned the checklist into one page that a tired person can follow. B8 now uses the script's
exact string, and I confirmed the expected text myself. A's script now matches the panel strings
word for word, types the misheard line so the clipboard holds the real transcript, says "top 8",
and has no pending ledger row. B handed over exactly five lines.

What is left is not in the code. First, the four human steps are still unowned. Second, a new
one I should have flagged earlier: the pitch slides are themselves a blackout dependency, and
nothing in the checklist tests them offline. Slidev is not installed (no `node_modules` in
`src/slides/ideation`), the package pins `@slidev/cli: latest` (an npm fetch), and
`src/slides/pitch/` does not exist at 05:56. If the deck is only `slidev dev`, it needs a
server and an install. A blackout pitch that cannot open its own slides with Wi-Fi off would be
the worst possible failure.

## Must fix (in order of risk to tomorrow)

### 1. The slides must open with Wi-Fi off (new)

- **Documenter:** write the pitch deck the same way as the ideation deck (`fonts.provider: none`,
  no remote images or scripts). Pin `@slidev/cli` to a version, not `latest`.
- **Checklist step B (scout):** add two lines before Wi-Fi goes off. Run `npm install`, then
  build the deck to static, or export it to PDF. Then, with Wi-Fi off, open the deck and
  `/smog` side by side, and switch between them once (⌘-Tab or browser tabs).
- **Fallback:** a PDF of the five slides in Preview. It needs no server, so put it on the
  laptop and on a USB stick.
- **Rule:** never present the deck from `slidev dev`. The dev server pulls modules lazily and
  can stall on a cold start.

### 2. The four human steps: owners first, then A → B → D → C

- All results rows say "not done, owner ______".
- Without step B, the honest line is "served from this laptop's own address", and A's script
  already says this. Keep that conditional.
- Without step C, the pitch length is a machine estimate of about 4:20 to 4:30 against a limit
  of 4:15. At a human pace of about 130 wpm it is probably fine **[assumed]**, but nobody knows.
- Fill in the four names before anyone starts work tomorrow.

### 3. One timing decision now, not on stage

A's machine read is about 4:20 before the two read-aloud lines are counted, and plausibly
4:30 with them. Take the first cut ("one caller, ninety minutes", about 2 s) now, as a
default. It is on the printed sheet anyway. Keep the second cut (the 95% sentence) as the
stopwatch's call.

### 4. The heard VOI line, one small fragility (Q&A only, no code)

`{#if voi && blackout.heard}` prints `a fresher {voi.name} ({windAge})` whatever input the VOI
picks. In the story hour the best input is the direction (A checked this in `story-hour.json`).
So on stage it reads "a fresher wind direction (last heard 5 min ago)". Other hours could pick
a different input. The engineer has frozen the code, so do not fix it. Just never drive the
demo to another hour.

## Physics and data notes (for Q&A)

- **Heard cone ±92° at 65 min, 29 directions. Held ±127° at 3 h, 25 directions.** The 426 → 562
  explanation is honest: the two plans cover different weather sets, and nobody measured which
  difference dominates. If a juror asks, say exactly that, and do not invent a cause.
- **B's Q2 "January 2017 only": cut it to two sentences.** "Holds on 2023" refers to the
  cone's coverage out of sample (94.6–98.1%), not to right calls. If the 2023 sentence is
  spoken, a sharp juror will hear "the result holds on 2023". Keep it only as "the wind cone was
  checked on 2023".
- **"Two sixty, four knots" vs KNMI 2.0 m/s:** 4 kt is 2.06 m/s, so the two agree. The KNMI
  hourly value is the measured truth for that hour, and the ATIS clip is staged. The label
  "read by a team member, not a real broadcast" must stay on screen.
- **Advice wording, traffic's share of NOx in Charlois, and 30 calls per caller** are still
  **[assumed]**, and correctly labelled.

## Drop

- Any code change in `src/visualization`, including fixes to warnings. It is frozen at this
  round's commit.
- Any new number, run, bootstrap or Q&A item.
- "holds on 2023" as a spoken claim about right calls.
- Presenting from `slidev dev`.
- Saying "Wi-Fi is off" on stage unless a person did step B.

## Guidance per participant

**Ideator A.** The script is done. Make one change: take the first cut ("one caller, ninety
minutes") as the default, because the estimate is over 4:15 before the read-aloud lines. Add to
the stopwatch sheet one row: "switch slides ↔ app, seconds", because nobody has counted that
switch. Stop: no new lines, cues or Q&A. I expect a script that is identical except for the
cut, and the names, if a human gives them.

**Ideator B.** Your work is finished. Take my reading of Q2: two sentences, and if 2023 is
mentioned, it is only "the wind cone was checked on 2023". Nothing else. I expect no file, or a
three-line file.

**Data scout.** Add step B0 to the checklist: online, install and build or PDF-export the pitch
deck. In B, with Wi-Fi off, open the deck, switch to `/smog` and back once, and record the
seconds. Add one results row for it. Also add the PDF fallback location. Stop: everything
else. I expect the same one page plus about four lines.

**Wind engineer.** You are frozen. Do nothing unless step B finds a defect. If a person runs
step B and the heard VOI line or the top 8 differ from the checklist, report it with the exact
text, and fix it only with a test. I expect no file, or "no change".

**Documenter.** Write `src/slides/pitch/` offline-safe from the first line: `fonts.provider:
none`, no remote assets, a pinned Slidev version, and a `build`/`export` script. Five slides,
plus the backup slide (B section 1), the transcript fallback slide and the PDOK credit (scout
round 6). Every number must come from A's ledger. Put the four owner slots and the line "say
'Wi-Fi is off' only after step B" at the top of `concept.md`. I expect a deck that `slidev build`
turns into static files, and a note that says whether anyone opened it with Wi-Fi off. That
note will say no until step B is done.

## Answers to the participants' questions

- **B (Q2, keep the 2023 sentence?):** Cut it to two sentences. If it is kept, rephrase it as
  "the wind cone was checked on 2023". The right-call numbers are January 2017 only.
- **A (three names):** It is the team's choice. But the laptop driver should be the person
  who did step B, as you wrote.
