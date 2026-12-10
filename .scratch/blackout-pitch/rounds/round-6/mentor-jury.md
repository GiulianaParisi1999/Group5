# Round 6 · Mentor J (jury and pitch)

I read the four round-6 files, the rewritten `data/blackout/stage-checklist.md`, the diff of
`BlackoutPanel.svelte` / `panel-text.js`, the top of `concept.md` (still the round-5 version) and
my round-5 review. Clock at review: 05:56.

What I checked myself:

- `npm test` in `src/visualization`: **91 pass, 0 fail** (1.6 s).
- `parseAtis` + `refusal` on `Wind to niner 0 degrees, 4 knots` (node): exactly "Direction
  unclear (heard 'to 90'): not used. Type it or listen again." The scout's claim holds.
- The heard-state VOI branch (`{#if voi && blackout.heard}`) prints no count. My round-5
  must-fix 3 is done in code. **Not seen in a browser**, by me or anyone.
- `src/slides/pitch/` **still does not exist** (only `ideation/`). Fourth round. The documenter
  runs after this review, so this round is its last real chance before the final step.

Not checked: `test:slow` (taken as reported), a build, Wi-Fi off, the print dialog, the 150% zoom,
any human timing.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Unchanged and good. Still a fictional operator in a real role; nobody at DCMR has confirmed the workflow. |
| Insight | 8 | Unchanged. 71 of 71 hours, about 3×, on screen. The beat is now shorter (18.5 s) and sharper without "What is the room missing?". |
| Solution | 7 | Unchanged. "The AI refuses twice before it helps" is the repeatable line, and the screen no longer contradicts it at the payoff (no 426 → 562). Why not 8: the visible change is still small panel text; the two ▶ POINT + READ cues are the right workaround, not a fix. |
| Proof | 8 | Unchanged, now clean: no pending ledger row, 13.4% from two scripts, "one in four" confirmed, verb by rule. B's backup slide is exactly what a sceptical juror needs. Why not 9: no number is on a slide yet, because there are no slides. |
| Next step | 6 | Unchanged. A drill this winter, then a fresher source. No named contact or adopter. |
| Blackout resilience | 7 | Unchanged. Sound in code, still only told: no person has switched the Wi-Fi off, the clip does not exist, nothing printed. |
| Demo readiness | 6 | Unchanged at my ceiling. Every agent item is now done and frozen. Every human item is not: no owner names, no clip, no Wi-Fi-off run, no print, no stopwatch, and no deck. Machine read about 4:20 plus about 12 s of read-aloud lines: over the 4:15 limit at machine pace. |

**Confidence that this entry wins among eleven teams: 0.37** (from 0.36). This round did what I
asked, and the story, screen and numbers now agree with each other. But my reasons for the cap
are unchanged: a jury scores what it sees, and there is still nothing to see except a working
page. No deck, no clip, no printed sheet, no proven blackout run, no human timing. With the deck
built and steps A–D done, I would put it at about 0.5–0.55. I do not see a path above about 0.6
without a real adopter voice (one DCMR or GGD person saying "we would drill this").

## Verdict

The cleanest round so far, and the last one in which agents can still move the score. The
script is final, the stage has roles and cues, the checklist is one page a tired person can
follow, the panel no longer undercuts the payoff, and the code is frozen with green tests. There
is nothing left to argue about in the story. **The entire remaining gap is the deck (agent) and
four human steps (people).** If the deck does not exist after this documenter step, the team
walks on stage tomorrow with a script and no slides, and the proof, the strongest part, is
spoken but never shown.

My rulings, so nobody asks again:

1. **B's Q2 (January 2017):** keep the 2023 sentence; it answers "is it overfitted?". Cut the
   rest: *"It is the stagnant episode we have hour by hour. One episode, so we show an interval,
   not a point. The wind cone comes from ten years of KNMI and holds on 2023."* (about 35 words).
2. **Take A's first cut now**, not after the stopwatch: drop "one caller, ninety minutes" from
   3c (the phone page still prints it). At machine pace the script is over 4:15 with the two
   read-aloud lines; a human will likely be faster, but nobody has measured it. The second cut
   (95% in beat 5) stays conditional: it is the next-step hook.
3. **One typed string, everywhere.** A's script says `wind to niner 0 degrees 4 knots`, the
   checklist says `Wind to niner 0 degrees, 4 knots`. Both refuse with the same text, but the
   driver should rehearse one string. Use the checklist's (it is the one I ran).
4. **Q&A 12 stands** as A wrote it; it matches the new panel wording ("a fresher wind
   direction").

## Must fix

1. **Build the pitch deck in `src/slides/pitch/`** (documenter, this round): five slides
   (problem, insight, demo with screenshot fallback, proof with "×2.3", next step + sentence with
   "about doubles"), plus transcript fallback, B's backup table, credits (PDOK line), A's final
   script in speaker notes. Parsed or built without errors, or say plainly that it is not.
2. **Name the four owners** (A clip, B Wi-Fi-off, D print, C stopwatch) and the three stage roles.
   A person must write the names; agents must keep reporting the slots as blank until then.
3. **Do steps A → B → D → C**, tonight or first thing tomorrow, before any run-through. Without
   B, "Wi-Fi is off" is not said on stage.
4. **Take the heard screenshot at about 150% zoom** during step B (the VOI line without a count),
   for the demo-fallback slide. The current fallback screenshots (round 5) still show the old VOI
   line in the heard state.
5. **Rewrite the top of `concept.md` to the round-6 state** (VOI fix landed, code frozen, script
   final, Q&A 12, B's three proof answers).

## Drop

- Any further code change to `src/visualization` unless a rehearsal finds a bug.
- Any new number, run, interval, beat, persona or channel.
- "one caller, ninety minutes" from the spoken 3c line.
- The round-5 heard screenshot as the demo fallback once the 150% one exists (it shows the old
  VOI count).
- "Wi-Fi is off" on stage without step B; "printed from this build" without step D.
- Critique and alternatives from Ideator B: the story is frozen.

## Guidance per participant (next round, likely the last before the final pitch)

**Ideator A.** The script is done; stop editing it except for the two rulings (cut 1 taken, one
typed string). Do one thing: write the five slides' **on-screen text** as the documenter should
put it, one block per slide, at most about 15 words each, matching the script beat by beat, and
mark which slide the presenter is on at each line of the script. Expect: one table, slide
number → on-screen words → spoken beat. No new numbers.

**Ideator B.** You delivered exactly what I asked. Next round: check the deck, not the story.
Read `src/slides/pitch/` once it exists and list every number on every slide against the
ledger, row by row: matches, or the exact mismatch. Expect: a short table and nothing else. If
the deck does not exist, say so in one line and stop.

**Data scout.** The checklist is right; do not touch it again except to add one row to step B:
"take the heard screenshot at the stage zoom, save it as `data/blackout/heard-150.png` (or
similar), for the documenter". Then stop. If any person has done a step, copy their results into
the table verbatim; never fill it in yourself. Expect: one added line, and the results table
either filled by a person or still honestly "not done, owner ______".

**Wind engineer.** Code frozen: good. Do not change `src/visualization`. If the deck needs it,
give the documenter the two exact panel strings shown at 3a and 3c and the heard-state VOI
string, as they render now, so the demo slide can quote them. Otherwise: nothing. Expect: at
most five lines in your round file.

**Documenter.** **This is your round.** Build `src/slides/pitch/` now (must-fix 1), with A's
script in the speaker notes, B's backup slide and footer string, the scout's transcript fallback
and PDOK credit, J's slide-form sentence on slide 5. Use the round-5 screenshots as a placeholder
fallback, labelled "to be replaced by the 150% run". Then rewrite the top of `concept.md` to the
round-6 state with the owner slots still blank. Try `slidev build` (or at least a parse); if you
cannot, say why. Expect: a deck I can click through in the next review. Without it I will not
move the score.
