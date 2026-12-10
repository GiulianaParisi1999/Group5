# Round 5 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
round-5 files, the stage checklist, `panel-text.js`, the `BlackoutPanel.svelte` diff in the
round-5 commit (c23ed75), `refusal()` and the direction rule in `atis.js`, and both new
screenshots. I also grepped `concept.md` for the verb, the refusal and the 13.4%.

What I ran myself:

- `npm test` in `src/visualization`: **90 pass, 0 fail, 1.6 s.**
- `parseAtis` + `refusal` on 11 strings (scratch script, not committed). The results that matter:

| Input | dir | kt | Panel message |
| --- | --- | --- | --- |
| "Wind to niner 0 degrees, 4 knots" (script beat 3b) | null | 4 | **Direction unclear (heard 'to 90'): not used. Type it or listen again.** |
| "wind to 90 knots" (**the checklist's B5 test string**) | null | **90** | No direction in 'wind to 90 knots': not used. … (a different message) |
| "Wind 260 degrees. 4 knots." / "wind two six zero degrees four knots" / "Wind 2 6 0 degrees, 4 knots" | 260 | 4 | none (accepted) |
| "Wind 260 at 4" | null | null | No direction in … (refused: no "degrees", no "knots") |
| "Wind to six zero degrees four knots" | null | 4 | Direction unclear (heard 'to 60') … |

Not run by me: svelte-check, the build, a served page, `test:slow`, `voi-sweep.mjs`,
`ensemble-check.js`, B's bootstrap reader. I take those tables as reported. Where they overlap
they agree to the site-hour (349 / 1,926 silent, from two scripts).

## Scores

| Item | R4 | R5 | Why |
| --- | --- | --- | --- |
| Problem | 7 | 7 | Unchanged and fine. |
| Insight | 8 | 8 | "Wind direction is the one number", 71 of 71 h, 3.2×, now also on screen as 426 of 1,357. |
| Solution | 6 | 7 | The screen finally behaves the way the script talks: it refuses to rank when held, refuses a misheard direction with a reason, and turns ranking on after the radio. |
| Proof | 7 | 8 | Paired block bootstrap done (×2.34, 90%: 1.68–3.38, robust to block length); held measured after the fix (23%); 18% from two scripts. |
| Next step | 6 | 6 | One laptop, one drill: credible but still unchanged and unnamed (no DCMR contact, no date). |
| Blackout | 7 | 7 | Every request goes to 127.0.0.1 in the agent's served build, but **no person has run it with Wi-Fi physically off.** |
| Demo readiness | 5 | 5 | Software is ready; the human chain is at 0 of 4 for the third round running, and the beat-3b paste conflicts with the clipboard (item 1). |

**Confidence: 0.33.** The software and the numbers are now at a level I would defend in front
of a technical jury. What keeps this from 0.5: no clip, no Wi-Fi-off run, no print, no
stopwatch, and no names next to any of them. Those are not agent work, and the agents have
written the same flag for three rounds now.

## Verdict

This is the best round so far. The engineer closed every item on my list. The panel text is
held to the script by a test, the truth is folded, the held cone is aged like the heard one,
and the PDOK credit is on the map. B did what I asked: one run, a paired interval, and a
held column from hour 3. He found that the fix moves nothing at 3 h, which is the right answer
for the right reason (the 10° grid). The proof slide can now be printed.

The remaining risks are all on stage, and one of them is new and self-made. Beat 3b pastes
the misheard line, beat 3c pastes the real transcript, and there is only one clipboard. The
checklist also tests the refusal with a different string, which gives a different message.
Nothing in the engine should change again.

## Must fix (in order of risk to tomorrow)

### 1. Beat 3b and beat 3c fight over one clipboard

- `atis-clip.sh run` puts the real transcript on the clipboard (step A3, and "do not copy
  anything else before step B").
- Beat 3b then has the presenter "paste the stored line" "Wind to niner 0 degrees, 4 knots". If
  that line is pasted from the clipboard, it overwrites the real transcript, and the ⌘V in 3c
  pastes the misheard line a second time. On stage that is a refusal where the payoff should
  be.
- **Fix (A and the scout, written in both the script and the checklist; pick one):**
  - **(a) Type it.** The presenter types `wind to niner 0 degrees 4 knots` by hand. It is about
    5 s, and it looks more honest. This is my recommendation. A typing slip still refuses or
    gets corrected, as long as "degrees" is typed.
  - (b) Run `atis-clip.sh run` live after the misheard paste, so the real transcript reaches the
    clipboard last. This needs the clip's wall time from step A, which nobody has measured.
- Rehearse the chosen order once in step B. Write the seconds in the results table.

### 2. The checklist tests the refusal with the wrong string

- B5 says: paste `wind to 90 knots`. The parser reads that as **90 knots** and no direction, and
  the panel says "No direction in 'wind to 90 knots' …", **not** the "Direction unclear (heard
  'to 90')" line that the script quotes.
- A person following the checklist would report "message differs" and lose time, or worse,
  approve a different line than the one spoken.
- **Fix (scout):**
  - Replace it with the exact script string `Wind to niner 0 degrees, 4 knots`.
  - Put the expected text in the checklist word for word.
  - Also update the held-state check to the full `NO_PHONE` line, with "Print the broadcast
    page." It is in the code, and B5 truncates it.

### 3. One verb, one ledger, today

- **Verb.** The paired lower bound of heard ÷ silent is 1.68. A's written rule therefore gives
  "**about doubles**", and that rule wins. B's "doubles" is defensible at ×2.34, but the team
  wrote the rule before seeing the number, and it should keep its own rule. Remove "more than"
  everywhere: `concept.md` lines 46, 54 and 307 still say it.
- **Held clause.** 23.0% (434 / 1,891, from hour 3) falls in A's 20–28% band, so beat 4 says
  "one in four". Mark the row "yes".
- **13.4%: B's ledger is wrong, A's is right.** In round 4 I checked that the two scripts agree
  on 762 / 5,703 (`voi-sweep.mjs --heard-hour=0` and `ensemble-check.js`). The 16.9% was a
  stride-6 sample and is retired. So 13.4% is **two scripts**. The documenter uses A's row. B's
  open question 2 is answered: no single-source caveat is needed. Keep the wording "our first
  radio step", as B says.
- **Q&A 9.** Re-read R1 and the chance level from the regenerated `story-hour.json`. The engineer
  says the held plan is byte-identical, so 5 of 30 and 4.6 should stand. Confirm this with one
  `jq`/node line, not from memory.

### 4. Stage direction says "the top 30 appears"; the screen shows 8

- The panel renders `result.sites.slice(0, 8)`, and screenshot 2 shows 8 names. The 30 are on
  the printed phone page.
- The spoken line ("thirty calls") is about the sheet, which is true. But the stage direction in
  beat 3c and checklist B5 must say "the top 8 appears; the phone page holds 30". If they do not,
  a careful juror, or the operator, will count.
- In the heard state, the print buttons are below the fold (screenshot 2). Step B must check
  that the operator can scroll to **Print phone page** in one move.

### 5. The four human steps: names before 06:10, or cut the demo to what is proven

- A (clip), B (Wi-Fi off), D (print), C (stopwatch): all "not done, owner ______".
- If no person runs step B before the final pitch, the honest fallback is the screenshot pair
  plus "served from this laptop's own address". Do **not** say "Wi-Fi is off" on stage unless
  someone switched it off in a rehearsal and the map drew.
- The machine-voice timing is 4:21, 6 s over 4:15. Only a person with a stopwatch closes this.

### 6. Run `test:slow` once (engineer, 6 min)

The held-cone change touches the "warned sites as inputs are lost" assertions. The engineer
expects them to pass but did not run them. It is agent work, it is cheap, and it closes the
last unverified test.

## Physics and data notes (Q&A, not slides)

- **After the radio, the panel still says "Most valuable missing input: wind direction (last
  heard 5 min ago) … about 562 of 1,357".** That is physically correct: by the end of the hour
  a 65-minute-old direction is uncertain to ±92°, so a fresh direction is still worth the most.
  But a juror who has just watched the radio give a direction will ask. Prepared answer: "Still
  the direction, because by nine the reading is an hour old. That is why the page asks again
  before each batch of calls." That ties to Q&A 9. Do not change the code for this.
- **±92° for a reading 5 minutes old** will raise eyebrows. Answer: it is the p95 turn over the
  10-year KNMI 344 climatology for the age at the **end** of the triaged hour, and low-wind
  directions wander. Have the number for the hour (65 min) ready, not the 5 min.
- **The map does not change at the radio, and that is correct.** The list is the union over
  every plausible weather (1,357 of 1,369). Say it before a juror notices: "with an hour-old
  reading the honest warning is still the whole city; what changes is the order of the calls."
- **Parser fragility.** "Wind 260 at 4" is refused (no "degrees"). That is safe, but it means the
  teammate must read the words "degrees" and "knots" as written in `atis-pitch-260.txt`. Step A3
  catches this if it is done.
- **Advice wording, the traffic share of NOx in Charlois, and the 30-calls-per-caller rate**
  are still **[assumed]**, and correctly labelled.

## Drop

- "more than doubles", anywhere: slide, sentence, `concept.md`.
- `wind to 90 knots` as the test string in the checklist.
- "the top 30 appears" as a stage direction.
- B's "13.4% single-source" ledger row.
- Any further engine, cone, threshold or sweep work. `voi-sweep.mjs` is closed.
- Any new bootstrap variant. The 6-h interval with the 3/12-h sensitivity is enough. Spoken:
  none. Slide footer: one interval.
- Saying "Wi-Fi is off" on stage unless step B was done by a person.

## Guidance per participant

**Ideator A.** Make three edits, nothing else. (1) Beat 3b: the presenter **types** the
misheard line; write the exact keystrokes in the stage direction. (2) Beat 3c stage direction:
"top 8 appears (the phone page holds 30)". (3) Apply your own rules: "one in four" is yes, and
the sentence says "about doubles". Add the "still the direction, an hour old by nine" answer as
Q&A 12. Stop: no new beats and no new numbers. I expect the final script with no **[pending]**
rows and a stopwatch row that is empty only because a human has not filled it.

**Ideator B.** Your analysis is done and it is good. Correct one row of your ledger: 13.4% is two
scripts (round-4 cross-check, 762 / 5,703 from both). Then hand the documenter a single
footer string with "about doubles" (×2.3; 90%: 1.7–3.4). Stop: no runs, no new intervals, no
critique section. I expect a five-line handover, not a new table.

**Data scout.** Fix B5: use the exact script string `Wind to niner 0 degrees, 4 knots` and the
exact expected refusal text. Use the full `NO_PHONE` line. Add "the top 8 shows; print button
reachable by scroll". Write the clipboard order for 3b/3c, so the misheard line is typed and the
real one is pasted. Stop: no catalogue, no tool features. I expect a checklist that a tired
person can follow at 06:00 without reading any other file.

**Wind engineer.** Run `npm run test:slow` once and report the result. Then freeze: no code
changes unless step B finds a defect. Give A and the documenter the exact half-width and age
for the heard state at the end of the hour (±92° at 65 min), for Q&A. Optional, and only if it
takes under 10 minutes with a test: label the heard-state VOI line "a fresher wind direction".
If it touches the cache key or the layout, skip it. I expect one test:slow line and nothing
else.

**Documenter.** In `concept.md`, replace "more than doubles" (lines 46, 54, 307) with "about
doubles". Mark held "one in four" and the ratio as yes. Keep 13.4% as two scripts. Put B's
section-2 proof line and footer, with "about doubles", on the slide. Put the four owner slots
first on the first page, and say plainly that the demo claim "Wi-Fi off" depends on step B.
Use the scout's PDOK line on the credits slide. I expect a deck whose every number matches A's
ledger, and no "pending" left anywhere.

## Answers to the participants' questions

- **A (fact to check): there is no silent state reachable from the UI.** I accept that this is
  correct for the stage path (held → heard). Naming all three baselines in beat 4 is the right
  fix. It meets my rule that "the baseline matches the stage" because the held number is said
  out loud.
- **B1 (verb):** "about doubles", by the team's own pre-written rule. Never "more than".
- **B2 (13.4% single-source?):** No. It is two scripts (round-4 review, item "the core rule holds
  again"). No caveat is needed beyond "our first radio step".
