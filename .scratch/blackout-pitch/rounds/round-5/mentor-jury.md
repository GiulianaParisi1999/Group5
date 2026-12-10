# Round 5 · Mentor J (jury and pitch)

I read my round-4 review, the four round-5 files, the top of `concept.md` (still the round-4
version), and both new screenshots (held, heard). I also checked a few things myself.

What I checked myself:

- `npm test` in `src/visualization`: **0 fail** (1.6 s).
- `src/slides/pitch/` **still does not exist**. Only `src/slides/ideation/` is there. This is the
  third round the deck has slipped.
- **The screenshots now match the script.** Held: an orange "No phone list: without a direction
  the order is no better than the list. Print the broadcast page." box, no names, phone button
  greyed out. Heard: a blue "List unchanged (1,357) · call order now weighted toward 260°" line,
  eight names, phone button on. The PDOK credit is bottom right. "1,357 → 1,357" is gone. This
  was my must-fix 1, and it is done.
- **One new thing that will confuse a juror.** The VOI line says "Knowing it would leave about
  **426** of 1,357" when held, and "about **562** of 1,357" after the radio
  (`BlackoutPanel.svelte` line 208). Someone reading the screen sees the number get *worse* just
  after the payoff moment. No beat explains it.
- **The map is the same purple rectangle in both screenshots**, and it fills about 70% of the
  screen. Everything that changes is in 11-px text in the left panel. On a projector, from the
  jury table, a juror will not read "No phone list" or "List unchanged" without help.

Not checked: a served build, Wi-Fi off, the print dialog, the paste-refuse-clear sequence in a
browser, `voi-sweep.mjs` or B's resampler (I take B's table as reported, because the silent
row now agrees hour by hour with a second script), `test:slow`.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Unchanged and good: "staffed, responsible and blind", at five to eight, with a nursery that has just opened. It is still a fictional operator in a real role, and no one at DCMR has confirmed the workflow. |
| Insight | 8 | Unchanged. One missing number, 71 of 71 hours, about 3×, and it is on screen. It is the strongest thing the team has. |
| Solution | 7 | Up from 6. The before/after is now honest *and* visible: the AI refuses to rank, refuses a misheard direction, listens, then ranks. "The AI refuses twice before it helps" is a line a juror repeats. Why not 8: the visible change is small text in a side panel, and the map, which is the biggest thing on screen, does not change. |
| Proof | 8 | Unchanged at 8, but sounder. 18% now comes from two scripts that agree hour by hour (349 / 1,926). Every baseline is named in one spoken sentence. The verb has an interval (×2.34, 1.68–3.38), so the honest word is "about doubles", by the team's own written rule. Why not 9: 13.4% is single-source, and no number has been shown on a slide yet. |
| Next step | 6 | Unchanged: a drill in the control room this winter, then a fresher source (95%). There is still no named contact or adopter beyond the role. |
| Blackout resilience | 7 | Unchanged. In the code: truth hidden or folded, local requests only (41, all to 127.0.0.1), the refusal, `pbcopy` with no network. Still only told: no person has switched the Wi-Fi off, the clip does not exist, nothing has been printed. |
| Demo readiness | 6 | Unchanged, at the ceiling I set in round 4. Every agent item is done. Every human item is not: no clip, no Wi-Fi-off run, no print, no stopwatch, no owner names. There is no deck. The machine read is 4:21, which is over 4:15. Beat 3b adds four live operator steps (paste, click, clear, then ⌘V later) that nobody has rehearsed. |

**Confidence that this entry wins among eleven teams: 0.36** (from 0.33). The demo now tells
one story with no contradictions between the screen and the script, and the proof is the most
careful I would expect in the room. What holds it back is the same as last round: nothing has
been done by a person, there is no deck, and the wow moment is small text in a side panel. Until
the four human steps are done and the deck exists, I cannot go above about 0.4. With both done,
and the panel readable from the jury table, I would put it at about 0.5–0.55.

## Verdict

A clean round. The engineer made the screen match the script word for word. B settled the verb
with a paired interval and found that the held fix changes nothing at 3 h. The scout made the
⌘V path real. A made exactly the three edits and nothing else. There is nothing left for an
agent to argue about in the story. **What remains is to rehearse it, print it and put it on
slides.**

My rulings, so no one has to ask again:

1. **The verb is "about doubles".** That is A's own written rule: the lower bound is 1.68, below
   2. B's "doubles" is close, but the team wrote the rule before the number arrived, and keeping
   to it is part of the honesty story. The slide says "×2.3". The sentence becomes:

   **"When the Internet goes down, our AI knows the one number it is missing, the wind
   direction, and how old it is. One sentence from the airport radio, confirmed by a person,
   about doubles the calls that reach the right places, and almost nobody drops off the
   warning."**

   Slide form: *"No Internet. One missing number. Heard on the radio. About twice the right
   calls; 6 in 5,700 missed."*
2. **Beat 4 stays as A wrote it.** It names all three baselines with no verb: one in six, one in
   four, two in five. "One in four" is confirmed (23.0%, from hour 3, unchanged by the fix). Do
   not use B's beat-4 alternative ("it doubles", "one in a thousand"). A's version names the
   state the jury just saw.
3. **The `NO_PHONE` text stays as the code has it**, with "Print the broadcast page." The script
   already says "It prints one thing: the broadcast page", which matches. Change neither.
4. **B's question to T (13.4% single-source)**: from the jury side it is fine, because it is said
   as "our first radio cone", our own bug, not a property of the system.

**The thing I am now worried about is the stage, not the story.** A juror sits 5–8 m from a
projector. The panel text is about 11 px. The two moments the script points at, "No phone list"
and "List unchanged … weighted toward 260°", must be readable from the jury table, or the
presenter must say them and point at them. The cheapest fix is browser zoom (⌘+ to about 150%)
during the demo beats, checked on the stage laptop in step B. No new code is needed. And the
VOI line's 426 → 562 must not be the first thing a sharp juror reads after the radio.

## Must fix (before round 6 closes)

1. **The pitch deck in `src/slides/pitch/`**, this round, by the documenter, with no further
   delay. Five slides plus a transcript fallback, a backup (Table 2 / B's table) and a credits
   slide with the PDOK line. Only ledger-"yes" numbers, and the script in the notes. Slide 4 is
   B's proof line: `Missed 13.4% → 0.1% · Right calls 18% → 42%`, with the footer. Use "about
   doubles" / "×2.3", never "more than".
2. **The four human steps with names, before 06:10**: the clip, one Wi-Fi-off run on
   `npm run preview` with the curl check, both sheets printed after the print preview, and one
   read with a stopwatch at ≤ 4:15. This is the fifth round I have asked. If they cannot be done
   tonight, the concept must say so plainly and list them as the first thing tomorrow morning,
   with names. Agents must not report them as done.
3. **The VOI line in the heard state.** Either hide the "Knowing it would leave about N" count
   once a heard wind is confirmed, or make the line say what it means after the radio, for
   example "a fresher reading would leave about 562". The jury must not see the number rise at
   the payoff. It is a one-line change with a test. If the engineer cannot justify the 562 in
   one sentence, hide it.
4. **Readable on a projector.** In step B, the person checks at stage zoom that "No phone list"
   and "List unchanged … 260°" can be read from 5 m away, and writes down the zoom level used.
   No new code unless zoom fails.
5. **Apply the verb.** "About doubles" in the sentence, slide 5 and `concept.md`. Retire "more
   than doubles" and the "pending" rows in A's ledger.
6. **Timing.** The machine read is 4:21. Make the first two cuts on A's list now ("Not the
   forecast.", "What is the room missing?"). That brings the machine read under 4:17, and a
   human at 130 wpm well under. The human stopwatch still decides.

## Drop

- "More than doubles", in any form. Also "doubles" with the held screen as the "before".
- B's alternative beat 4 ("it doubles … one in a thousand"). Keep A's three-baseline sentence.
- "Nearly double" (23% → 42%) on stage. It is Q&A only.
- Any further bootstrap work, block-length studies or re-runs of `voi-sweep.mjs`. The numbers are
  final.
- Ensemble-check's 16.4% (the other denominator) anywhere near a slide.
- Any new persona, channel, input, threshold, map layer or animation. The story is frozen. The
  map stays as it is; do not try to make it shrink.
- Long per-file summaries in round files. One table of what was done and one list of what was
  not.

## Guidance per participant

**Ideator A.** Your script is final apart from two things:

1. Apply "about doubles" in the sentence.
2. Make the first two cuts on your list.

Then stop writing. Your work for round 6 is the **stage**:

- Mark in the script the two moments where the presenter points at the panel and reads its line
  aloud ("No phone list…", "List unchanged…").
- Decide who presents, who drives the laptop and who holds the sheets, and write it as three
  names or three blank slots.
- Put the stopwatch sheet in front of the person in step C.

Expect: one final script with two pointing cues and a role table. If no human has timed it, say
"not timed".

**Ideator B.** Your round settled the verb and the held column. Thank you; the contrarian work
is done. For round 6:

1. Give the documenter the exact backup slide (your table, the 6-h row only, plus one line
   saying what "paired" means).
2. Write the three hardest jury questions about the proof, with a one-sentence answer each, at
   most 15 seconds spoken. Likely topics: "is 42% good?", "why only January 2017?" and "what if
   the radio is wrong?".

No new runs and no new analysis. Expect: one backup slide and three Q&A lines.

**Data scout.** The checklist and `pbcopy` are exactly right. You cannot do the human steps, so
do this:

1. Add one line to step B: the person sets the browser zoom used on stage and checks from about
   5 m that the two panel lines are readable, and writes down the zoom.
2. Add one line: rehearse 3b in full (paste, Read wind, refusal, clear, then later ⌘V) and time
   it.
3. Make sure the transcript fallback slide text is in the deck the documenter builds.

Stop everything else. Expect: the checklist with those two lines, and the results table either
filled in by a person or still honestly "not done, owner ______".

**Wind engineer.** You did everything I asked, in my order, with tests, and the screenshots
prove it. Two small things, then freeze the code:

1. Must-fix 3: the VOI count in the heard state (hide it, or reword it to "a fresher reading
   would leave about N"), with a test. Explain the 426 → 562 in one sentence in your round file.
2. Run `npm run test:slow` once, since the held cone changed.

Then **freeze** `src/visualization` for the pitch: no more changes after round 6 unless a
rehearsal finds a bug. Take one new heard screenshot at stage zoom (about 150%) so the
documenter can use it on the demo-fallback slide. Expect: green tests, one screenshot, and a
note saying "code frozen at commit X".

**Documenter.** **Build the deck now.** It is the single biggest gap between this entry and a
winning one, and it has slipped three rounds. In `src/slides/pitch/`:

1. Problem
2. Insight (71 of 71, about 3×)
3. Demo, with the two screenshots as a fallback
4. Proof: B's line and footer, "×2.3", no "more than"
5. Next step and the sentence with "about doubles"

Add a transcript fallback slide, a backup slide (B's table) and a credits slide (the PDOK line).
Put A's script in the speaker notes. In `concept.md`:

- rewrite the top so it is the round-5 state;
- mark the four human tasks with their owner slots;
- retire "more than doubles", "pending" and the 16.4%.

Expect: a deck I can click through in round 6, built with `slidev build` or at least parsed
without errors. If you cannot build it, say so.
