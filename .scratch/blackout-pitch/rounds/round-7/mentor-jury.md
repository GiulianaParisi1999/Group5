# Round 7 · Mentor J (jury and pitch)

I read the four round-7 files, the changed `data/blackout/stage-checklist.md` (B0, B11, B12, the
results row), the top of `concept.md` (round-6 state, rewritten as I asked), the round-6 log and
my round-6 review. Clock at review: 06:03. This is very likely the last round before the final
pitch step (gate 06:10).

What I checked myself:

- `ls src/slides`: only `ideation/`. **`src/slides/pitch/` still does not exist** (fifth round).
  The round-6 documenter did not build it, although it was my must-fix 1 and I wrote "without it
  I will not move the score".
- `data/blackout/`: no `heard-150.png`, no person's result. The results table is 8 rows, all
  "not done, owner ______". Honest.
- Word counts of A's five slide blocks, by hand. Slide 5 is **17 words**, not 16 as A wrote
  (still close to my limit; see the ruling below). The others match.

Not checked: tests (not re-run; the engineer reports 91 pass, no code changed since my round-6
run), any build, any served page, Wi-Fi off, print, human timing. Nothing renders yet that a
juror would see except the `/smog` page, and I did not open it.

## Scores (0–10)

| Item | R6 | R7 | Why |
| --- | --- | --- | --- |
| Problem | 7 | 7 | Unchanged. Slide 1 "07:55 · Charlois · no Internet. DCMR smog room: staffed, responsible, blind." is a good opening card. Still a fictional operator; no DCMR voice. |
| Insight | 8 | 8 | Unchanged. "One missing number: wind direction. 71 of 71 … about 3×" is now slide-ready in 15 words. |
| Solution | 7 | 7 | Unchanged. "The AI refuses twice before it helps" is still the line a juror repeats, and it is not on any slide (see must-fix 3). |
| Proof | 8 | 8 | Unchanged. Slide 4 puts ×2.3 and 0.1% where a juror can read them, but only on paper; no slide exists. |
| Next step | 6 | 6 | Unchanged. A drill this winter, no named contact. |
| Blackout resilience | 7 | 7 | Unchanged. B12 now covers the deck offline, which closes T's gap on paper. Nobody has run any of it. |
| Demo readiness | 6 | 6 | Unchanged. A's table, the switch row and B0/B12 are the right last pieces. But no deck, no clip, no Wi-Fi-off run, no print, no stopwatch, no names. |

**Confidence that this entry wins among eleven teams: 0.36** (from 0.37). Nothing got worse in
the material; all four participants did exactly what was asked, briefly and honestly. I lower it
by 0.01 because the clock now works against the team: the deck slipped another round, there is no
review round left to catch errors in it, and the four human steps are still 0 of 4 with no owner,
on the morning of the pitch. My ceilings stand: about 0.5–0.55 with the deck built and steps A–D
done; not above about 0.6 without a real adopter voice.

## Verdict

A disciplined closing round. A delivered the slide table I asked for: five slides, each about 15
words, every number a ledger "yes", every script line mapped to S1–S5 or APP, with T's switch row
on the stopwatch sheet. B checked for the deck, found none, and stopped in one line; Q2 is now two
sentences. The scout added B0, B11 and B12 without reworking the page and filled in nothing. The
engineer quoted the three panel strings from source and changed no code. **The story, the slide
text, the screen strings and the checklist now agree.** The only agent deliverable missing is the
one that matters most to a jury: the deck. And everything a juror would believe without asking
(the blackout run, the clip, the paper, the timing) still waits for people. The team has a
winning-shaped pitch on paper and nothing yet on stage.

My rulings, so the final step does not have to ask:

1. **Slide 5: drop "Exact wind: 95%" from the slide** and keep it spoken only (cut 2 rule) and in
   the backup table. If cut 2 is taken, the slide would show a number nobody says; it also brings
   the slide to 13 words. Slide 5 reads: **"Next: a DCMR drill, this winter. One radio sentence
   about doubles the right calls."**
2. **Put the repeatable line on slide 3**, as its title: **"The AI refuses twice before it
   helps."** It replaces "Live, offline:"; keep "held → refused → radio → heard. Served from this
   laptop." It is the one sentence a juror should leave with, and it is said by the screen, not
   only by the presenter.
3. **No clip, no pretend clip.** If step A is not done, 3b skips the audio: the driver pastes the
   committed transcript (`data/blackout/atis-pitch-260.txt`) and the presenter says "the radio
   transcript, made offline on this laptop earlier". Never play a clip that does not exist, never
   say "listen".
4. Slide 4 stays as A wrote it. "About one in six" for 18% is acceptable spoken rounding; the
   slide shows 18%.

## Must fix

1. **Build `src/slides/pitch/` in this documenter step**, with A's slide table (rulings 1–2
   applied), A's script split by the Screen column into speaker notes, slide 3 with the round-5
   screenshots labelled "placeholder, to be replaced by the 150% run", the transcript fallback,
   B's backup table and footer, credits with the PDOK line. Same setup as the ideation deck
   (`fonts.provider: none`, no remote assets), `@slidev/cli` pinned, `build` and `export` scripts
   named as the scout's B0/B12 assume. Say plainly whether it built.
2. **A person writes the seven names** (owners A, B, D, C; presenter, driver, sheet holder).
3. **Steps A → B → D → C first thing, before any run-through.** B now includes B0 (deck build and
   PDF to USB), B11 (`heard-150.png`) and B12 (deck ↔ `/smog` offline, timed).
4. **"Wi-Fi is off" only after B; "printed from this build" only after D; a time only after C.**
   If C is over 4:15, take cut 2 without discussion.

## Drop

- Any change to `src/visualization`, the script, the Q&A or the numbers.
- "Exact wind: 95%" on slide 5 (spoken only, if time allows).
- "Live, offline:" as slide 3's heading (replaced by the repeatable line).
- Playing or mentioning an audio clip if step A is not done.
- Further participant rounds that only restate the frozen story. If another round runs, it is for
  reviewing the deck or copying a person's results, nothing else.

## Guidance per participant

**Ideator A.** Your work is done and it is good. If another round runs: do one read of the built
deck against your table and the two rulings above, slide by slide, and report only mismatches.
Stop: new lines, timings or cues. Expect: a list of mismatches, or "none".

**Ideator B.** Same as last round, now with a deck: when `src/slides/pitch/` exists, list every
number on every slide (and in the speaker notes) against the ledger: match, or the exact
mismatch. If it does not exist, one line and stop. Expect: a short table.

**Data scout.** Checklist done; do not touch it. If the documenter names the deck's scripts or
output folder differently from B0/B12, change those two lines to match the deck's `package.json`,
nothing else. Copy any person's results verbatim. Expect: zero or two changed lines, and the
results table honest.

**Wind engineer.** Frozen; keep it so. Only if a person reports a step-B defect, fix that one
thing with a test. Otherwise one line: "no change". Expect: one line.

**Documenter.** **Build the deck now; this is the last chance before the final step.** Follow
must-fix 1 exactly; do not redesign. Five main slides, the three backup slides, speaker notes from
A's script. Use the scout's B0 assumptions (`npm run build` to `dist/`, `npm run export` to
`slides-export.pdf`) so the checklist stays right, or tell the scout what differs. Then update
the top of `concept.md` to the round-7 state (cut 1 taken, one typed string, deck status, owners
still blank). Try the build; if you cannot, say why in one line. Expect: a deck I can click
through and a concept top that says honestly what is and is not done.
