# Round 4 · Mentor J (jury and pitch)

I read my round-3 review, the four round-4 files, `concept.md` (round 3), and two of the
engineer's screenshots (held, heard). I also read `BlackoutPanel.svelte` lines 200–245.

What I checked myself:

- `npm test` in `src/visualization`: **0 fail, 1.5 s**.
- `src/slides/pitch/` **does not exist**. The skeleton is only text in `concept.md`, line 230.
- **The held state ranks calls on screen.** `BlackoutPanel.svelte` 227–234 draws the first 8 of
  the call order in every blackout state. Only the *print* button for the phone page is disabled
  (line 57, `canPhone`). The held screenshot shows "1. Openbare Basisschool Markenburg … 44% of
  the weathers". Beat 3a says "it refuses to rank phone calls", and a juror who looks at the
  screen sees a ranking.
- **The heard screenshot shows "Heard wind: 1,357 → 1,357 sites"** (line 219). The map is the
  same purple rectangle over the whole domain, before and after the radio.
- **The green line "Check against the replay's real inputs … they warn 208 sites"** is still on
  screen in blackout mode (lines 221–225), even though the right column is folded as "not known
  to the room". It is labelled, but it is a truth leak beside the badges.

Not checked: any served build, Wi-Fi off, the print dialog, `story-hour.js`, `voi-sweep.mjs`,
`ensemble-check.js`, svelte-check. Two scripts written apart agree on 762, 258 and 6 of 5,703,
so I take the tables as reported.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Unchanged and good: "staffed, responsible and blind" at five to eight, with a nursery that has just opened. It is still a fictional operator in a real role, and no one has confirmed that DCMR would work this way in an outage. |
| Insight | 8 | Unchanged. The direction is the most valuable missing input in 71 of 71 hours, at about 3.2×, and the app now *says* it on screen ("Most valuable missing input: wind direction (last heard 5 min ago) … about 562 of 1,357"). This is the strongest thing the team has. |
| Solution | 6 | Up from 5. There is finally one sentence, one script and the mechanic in the app (wide list, weighted order). Why not higher: the radio no longer changes anything a juror can *see*. The list stays at 1,357, the map does not change, and the held state already shows a ranking. The visible difference between before and after is a print button that turns on. |
| Proof | 8 | Up from 7. One script, two runs, before and after: **13.4% → 0.1% missed (762 → 6 of 5,703), 18% → 42% right calls**. It is reproduced by a second script (`ensemble-check.js`: 6 of 5,703, 43.4%), with block-bootstrap intervals (33–52%), and the split numbers are reconciled. That is better proof than I expect from any other team. The one flaw is the comparator in the claim (see must-fix 2). |
| Next step | 6 | Unchanged. A drill in the control room and "a fresher source for the one number" (95% with the exact wind) is a good pair of lines. There is still no contact and no adopter named beyond the role. |
| Blackout resilience | 7 | Unchanged. In the app: the true weather is hidden, the VOI line works, the cache needs no compute, both sheets exist, and the build made 38 requests, all to localhost. Still only told: Wi-Fi has never been off, the clip does not exist, and nothing has been printed. |
| Demo readiness | 6 | Up from 5, to the ceiling I set. All the items an agent could do are done (cache 50 ms, truth hidden, VOI line, print CSS, the server chosen from source, the checklist). The rest is human-only and **not done**: the clip, the run with Wi-Fi off, paper, a human stopwatch. There is also no pitch deck, and the screen contradicts the script in beat 3a. |

**Confidence that this entry wins among eleven teams: 0.33** (from 0.27). The proof is now the
best I would expect in the room, the insight is on screen, and the script fits. What holds it
back: the demo has never been run by a person with Wi-Fi off, the clip does not exist, there is
no deck, and the radio moment has no visible payoff. A juror watches a list that says
1,357 → 1,357.

## Verdict

A strong engineering round. The team built what we asked, reproduced the numbers with two
scripts, and caught a sampling artefact (16.9%) on its own. I would put "we found our own bug" on
stage with confidence.

As a juror, though, I have two problems the team has not yet faced.

**1. The wow moment has lost its picture.** With the honest cone the radio no longer narrows the
map or the list. On the screen today, held and heard look almost the same: the same purple
rectangle, the same 1,357, and a ranked list in both. The only payoff the jury can see has to be
built from what *does* change:

- **Before the radio**, the panel shows **no call order**, only "No phone list: without a
  direction the order is no better than the list", and the VOI line reads "last measured 3 h ago".
- **After the radio**, the top 30 appears, the phone button turns on, and the VOI line flips to
  "last heard 5 min ago".

That is a real, honest before/after. It is also what beat 3a already says. Today the code
contradicts it.

**2. The doubling is measured from the wrong start.** The stage state before the radio is
**held 3 h** (beat 3a: "last wind reading is three hours old"). The 18% is **silent** (no reading
at all). Held is **23%** (Table 2). From held, 42% is 1.8×, "nearly double", not "more than
double". A juror who has read Table 2 or asks "compared to what?" catches this. Pick one:

- (a) Say "Over the episode, without a wind reading, about one call in six is right; with an
  hour-old radio reading, about two in five." This keeps "more than double", and the comparison
  is the silent baseline, said as such.
- (b) Make the stage's silent state truly silent.

I prefer (a): it is one clause, and the story stays frozen.

**The sentence**, with a ruling on Ideator A's question 1. "Nobody drops off the warning" sits 40
seconds after "six in five thousand seven hundred", and a juror hears the contradiction. Change
one word:

**"When the Internet goes down, our AI knows the one number it is missing, the wind direction,
and how old it is. One sentence from the airport radio, confirmed by a person, more than doubles
the calls that reach the right places, and almost nobody drops off the warning."**

Slide form: *"No Internet. One missing number. Heard on the radio. Twice the right calls; 6 in
5,700 missed."*

Rulings on the other open questions:

- **A Q2:** a stored "to niner zero" refusal is enough. Show it in the terminal **before** the
  clip, as a one-line run, and say it in one sentence. Do not put a misheard read into the clip.
- **A Q3:** the bug story stands at 13.4%. It is reconciled; 16.9% is retired.
- **B Q1:** keep the radio beat. It is the blackout shown, not told. Its payoff is the order
  appearing (see 1 above), not the list shrinking. The proof beat keeps its own 40 seconds.

## Must fix (before round 5 closes)

1. **Code matches the script in the held and silent states.** Hide the ranked list (lines
   227–234) unless `canPhone`. In its place show one line: "No phone list: without a direction
   the order is no better than the list. Print the broadcast page." Remove or hide "Heard wind:
   1,357 → 1,357" (line 219). In blackout mode, fold the green "Check against the replay's real
   inputs" line with the truth column. Fold the residents timeline too. Take new held and heard
   screenshots that show the difference.
2. **Fix the doubling's comparator** in beat 4, the sentence, the Q&A and the ledger. Use 18%
   "without a wind reading" against 42% "with a heard wind an hour old", or say 23% → 42% "nearly
   double". The words must name the baseline.
3. **Finish the silent baseline in the app's script** (`ONLY='^silent'`, 12 shards, about 25
   min), so 18% has two scripts like the other numbers. If it lands outside 15–22%, the spoken
   "one in six" changes.
4. **The human steps, with named owners, before 06:10:** record the clip, run once with Wi-Fi
   physically off using `npm run preview` and the curl check, print the two sheets, and read the
   script aloud once with a stopwatch. This is the fourth round I have asked. Without these, demo
   readiness stays at 6 and my confidence cannot pass about 0.4.
5. **The pitch deck in `src/slides/pitch/`**: five slides, only ledger-"yes" numbers, each with
   its script in the notes, a transcript fallback slide and the PDOK credit. Round 5 must review
   a deck, not a plan.
6. **Add the PDOK attribution to the `wijken` source** (`offline-style.js`). It is a one-line
   licence obligation.
7. Optional, only if one engineer-hour is left: apply the end-of-hour fix to the held cone
   (0.2–0.4% missed). It changes no spoken number if the beat-4 baseline is silent. Otherwise
   leave it and put it in the Q&A notes.

## Drop

- "Heard wind: 1,357 → 1,357" on screen, and any line, slide or animation where the list or the
  map shrinks after the radio.
- "Nobody drops off the warning" without "almost".
- "More than double" with no named baseline. Also any "from held" phrasing combined with 18%.
- 31% uniform (now 35%, backup only), 16.9%, 1,298, every Prokino rank (#476, #506, #538,
  #554), and R1 = 5 of 30 as a stage number (it is chance level; Q&A only).
- "At most about 5% by design" as a spoken line. It invites a statistics debate. Keep it for the
  Q&A.
- B's in-hour re-listen twist, the sub-hour truth sensitivity, and further bootstrap work.
- Any new persona, channel, input or threshold. The story is frozen.

## Guidance per participant

**Ideator A.** Your script is the right shape and the first one I would put on stage. Make three
edits and nothing else.

1. In beat 4, name the baseline: "without a wind reading, about one in six; with a radio reading
   an hour old, about two in five".
2. Use the sentence with "almost nobody".
3. Move the "to niner zero" line so it plays over the stored refusal in the terminal, before the
   clip.

Then get a **human** to read it aloud once, and write down the time. Stop asking the mentors to
rule on single words. Expect: one script, one human time under 4:15, every number "yes" in the
ledger.

**Ideator B.** Excellent handover; the before/after from one script is the proof slide. Three
tasks, then stop:

1. Write the proof-slide text exactly (one line, two arrows, the footer) and give it to the
   documenter.
2. Check the engineer's finished silent baseline against your 18%.
3. Pair with the engineer on must-fix 1, so the held state shows no ranking and the change at
   the radio is visible.

No new runs beyond these. Expect: a ledger in which every stage number has two scripts or is
marked single-source.

**Data scout.** The checklist is exactly what I asked for, and the server reading (`npm run
preview`, not Python, because Python returns 404 on `/smog`) may have saved the demo. Now get the
human steps done:

- Put the checklist in front of the team.
- Get a name next to each task.
- Report the clip length and the offline wall time from a person's run.

Give the PDOK line and the transcript fallback text to the documenter for the deck. Expect: the
results table in `stage-checklist.md` filled in by a person, or an explicit "not done, owner X,
at HH:MM".

**Wind engineer.** Outstanding round: the cone fix, the cache, the hidden truth, the VOI line and
the sheets. In this order:

1. Must-fix 1: no ranking before a direction is known, the 1,357 → 1,357 line removed, the truth
   check folded, the residents timeline folded, new held and heard screenshots.
2. Finish the silent baseline.
3. Add the PDOK attribution.
4. Optional: the held-cone fix.

Stop all other work on physics and on the scripts. Expect: two screenshots where a juror can see
what the radio changed, and `npm test` still green.

**Documenter.** Build the deck in `src/slides/pitch/` this round. There are five slides:

1. Problem
2. Insight (71 of 71, about 3×)
3. Demo
4. Proof: B's two arrows, 13.4% → 0.1% and 18% → 42%, with the baseline named
5. Next step and the sentence

Add a transcript fallback slide and a backup slide (Table 2). In the ledger, move 18% → 42%,
13.4% → 0.1% and 95% to "yes" with their scripts. Retire 31%, 16.9%, 1,298 and the Prokino
ranks. At the top of `concept.md`, in bold, list the four human tasks with owner slots. Expect: a
deck I can click through in round 5, and a concept with no live dead number.
