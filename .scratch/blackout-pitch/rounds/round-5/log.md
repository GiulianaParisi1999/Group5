# Round 5 · Log

Documenter. Commits: participants `c23ed75`, mentors `54cf307`. Sources: the six files in this
folder. I did not open the two screenshots; I quote what the engineer and both mentors say about
them. I ran no model, test, build or server. I checked five things myself, read-only:

- `panel-text.js` holds `NO_PHONE` = "No phone list: without a direction the order is no better
  than the list. Print the broadcast page." and `heardLine()`, which gives "List unchanged
  (1,357) · call order now weighted toward 260°" when the counts are equal.
- `BlackoutPanel.svelte` line 229 renders the `NO_PHONE` line `{#if !canPhone}`; line 235 draws
  `result.sites.slice(0, 8)`, so the panel shows **8** names, not 30 (Mentor T's point). Line
  208 is the VOI line, "Knowing it would leave about …".
- `offline-style.js` sets `WIJKEN_ATTRIBUTION` (the PDOK line) as `attribution` on the `wijken`
  source.
- `atis.js` line 110: "Direction unclear (heard '…'): not used. Type it or listen again."
- `data/blackout/stage-checklist.md` line 63 still says paste `wind to 90 knots`, and line 62
  says "the top 30 appears". Both are on Mentor T's drop list.
- `src/slides/pitch/` still does not exist.

## What each participant did

| Who | Did | What the mentors found |
| --- | --- | --- |
| **Wind engineer** | Panel matches the script: no ranked list unless `canPhone` (`NO_PHONE` in its place); "List unchanged (1,357) · call order now weighted toward 260°"; truth-check line and residents timeline folded, "Stagnant" badge hidden in blackout mode; live refusal "Direction unclear (heard 'to 90') …"; PDOK credit on the map. Held cone aged to the end of the hour (`heldHalfWidth`), with a test; at 3 h it adds no direction on the 10° grid, so the story hour is byte-identical (±120° → ±126.7° printed only). `story-hour.js` calls `callOrder`. Silent `ensemble-check` run finished: **349 / 1,926 = 18.1%**, equal to B's `voi-sweep` hour by hour. **90 tests pass**, svelte-check 0 errors, build exit 0; 41 requests, all to 127.0.0.1. Two screenshots. Not run: `test:slow`. | Both: every item closed. T re-ran `npm test`: 90 pass. J: the map is the same purple area in both states; the change is 11-px text. J: the VOI count goes **426 → 562** at the payoff, unexplained. |
| **Ideator B** | One `voi-sweep.mjs` run after the held fix. Paired 6-h block bootstrap: heard ÷ silent **×2.34, 90% 1.68–3.38** (3 h: 1.77–3.18; 12 h: 1.65–3.43); heard ÷ held (from hour 3) **×1.82, 1.46–2.33**; held from hour 3 **23.0% (434 / 1,891)**. The held fix changed nothing at 3 h. Proof-slide line and footer. Confirmed the 18% against the engineer's run. Recommended the verb "doubles". | Both: the verb is **"about doubles"**, by A's pre-written rule (lower bound 1.68 < 2). T: B's ledger row "13.4% single-source" is wrong; it is two scripts. J: B's alternative beat 4 is dropped. |
| **Data scout** | `pbcopy` in `atis-clip.sh run` (`ATIS_NOCOPY=1` skips it), tested on the synthetic sample. Checklist: four owner slots (A clip, B Wi-Fi off, D print, C stopwatch), limit 4:15, a print-preview step D, a results table with every row "not done, owner ______, at 05:07". PDOK line and transcript-fallback text handed over. | Both: right. T: the checklist tests the refusal with `wind to 90 knots`, which gives a different message and parses 90 kt; and beat 3b's paste and beat 3c's ⌘V share one clipboard. |
| **Ideator A** | Three edits only: beat 4 names three baselines (one in six, one in four, two in five) with no verb; "almost nobody"; the refusal moved before the clip as beat 3b. Machine read **4:21**, 6 s over 4:15. Two ledger rows left pending for B. | J: final apart from the verb and the first two cuts. T: type the misheard line; "top 8 appears"; Q&A 12. |

**Human steps: 0 of 4 done, no owner named** (clip, Wi-Fi-off run, print, stopwatch).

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
| **5** | **J** | **7** | **8** | **7** | **8** | **6** | **7** | **6** | **49** | **0.36** |
| **5** | **T** | **7** | **8** | **7** | **8** | **6** | **7** | **5** | **48** | **0.33** |

**Trend.**

- Confidence up again for both: J 0.33 → 0.36, T 0.30 → 0.33.
- **Solution** 6 → 7 for both: the screen now refuses, refuses a misheard read, then ranks.
- **Proof**: T 7 → 8 (paired interval, held measured, 18% from two scripts). J holds 8.
- **Flat**: problem 7, insight 8, next step 6, blackout 7; demo readiness J 6, T 5.
- **Ceilings, unchanged:** J below about 0.4 until a person runs the demo offline and the deck
  exists; about 0.5–0.55 with both and a readable panel. T: above 0.5 needs the human chain.
  Demo readiness is held down by the human steps, not by software.

## Decisions taken this round

Where both mentors agree, it is the team's line. Where they differ, I say so and give the
working line used in `concept.md`.

1. **Verb: "about doubles"** (both; A's own rule, lower bound 1.68 < 2). Slide: "×2.3".
   "More than doubles" is retired everywhere, and so is B's "doubles".
2. **Beat 4 stays as A wrote it**: three baselines, no verb (J). "One in four" is **yes** (23.0%,
   434 / 1,891, in A's 20–28% band). B's alternative beat 4 is dropped.
3. **Ledger:** 18% is two scripts (engineer + B). **13.4% is two scripts** (T, from his round-4
   check; B's "single-source" row is corrected). 42% is `voi-sweep.mjs` on this definition (the
   43.4% cross-check uses another denominator). The ratio ×2.34 (1.68–3.38) is yes as "×2.3" and
   "about doubles". Held → heard ×1.82 (1.46–2.33), "nearly double", is Q&A only. No row is
   pending.
4. **`NO_PHONE` text stays as the code has it**, with "Print the broadcast page." (J). Neither
   the script nor the code changes.
5. **Beat 3b: the presenter types the misheard line** (T, item 1). The real transcript stays on
   the clipboard for beat 3c's ⌘V. J did not rule on this; working line: type
   `Wind to niner 0 degrees, 4 knots`, the string T tested.
6. **Checklist B5** uses that exact string and the exact refusal text, and the full `NO_PHONE`
   line (T). `wind to 90 knots` is dropped.
7. **Stage direction: "the top 8 appears; the phone page holds 30"** (T). Step B checks that
   **Print phone page** can be reached by scrolling.
8. **The VOI count in the heard state — the mentors differ.**
   - J (must-fix 3): hide "Knowing it would leave about N" once a heard wind is confirmed, or
     reword it ("a fresher reading would leave about N"), with a test.
   - T: the 562 is physically correct (a 65-min-old direction is uncertain to ±92°); do not
     change the code for it; an optional "a fresher wind direction" label only if it takes under
     10 minutes with a test and does not touch the cache key or layout. Prepared Q&A answer.
   - **Working line:** reword the heard-state line to say "a fresher reading", with a test (both
     accept a label change); hide it only if the engineer cannot justify 562 in one sentence. T's
     answer goes into Q&A.
9. **Timing:** make A's first two cuts now ("Not the forecast.", "What is the room missing?")
   (J). Not re-measured. Typing the misheard line adds about 5 s (T's estimate). The human
   stopwatch decides.
10. **Projector:** in step B, stage zoom about 150%, check from about 5 m that "No phone list"
    and "List unchanged … 260°" can be read, and write down the zoom (J). No new code unless that
    fails.
11. **"Wi-Fi is off" is not said on stage unless a person did step B** (T). Fallback: the
    screenshots and "served from this laptop's own address".
12. **Engine frozen** (both). The engineer runs `npm run test:slow` once. Nothing else changes
    unless a rehearsal finds a defect (T) or after round 6 (J).
13. **Pitch deck in `src/slides/pitch/`** (both, must-fix). **Not built in this step** (see
    observations). The complete slide text and notes are in `concept.md`.
14. **Retired:** "more than doubles"; B's "doubles"; "doubles" with held as the "before"; B's beat
    4; "nearly double" on stage; ensemble-check's 16.4% near a slide; `wind to 90 knots`; "the top
    30 appears"; B's 13.4% single-source row; any further bootstrap, block-length or sweep run;
    any new persona, channel, input, threshold, map layer or animation; making the map shrink.

## Steering for round 6

| Who | Do | Stop | Expected |
| --- | --- | --- | --- |
| **Wind engineer** | Heard-state VOI line reworded ("a fresher reading would leave about N") or hidden, with a test; one sentence on 426 → 562. `npm run test:slow` once. One heard screenshot at stage zoom (about 150%). Give A the half-width and age at the end of the hour (±92° at 65 min). Then freeze, and name the commit | Any engine, cone, threshold, layout or cache-key change | Green tests, one screenshot, "code frozen at commit X" |
| **Ideator A** | "About doubles" in the sentence; the two cuts; beat 3b typed, keystrokes written; beat 3c "top 8 appears (phone page holds 30)"; two pointing cues ("No phone list …", "List unchanged …"); Q&A 12 ("still the direction, an hour old by nine"); a role table: presenter, laptop driver, sheet holder (names or blank slots) | New beats, numbers or variants | Final script, no pending rows; "not timed" if no human timed it |
| **Ideator B** | Backup slide: the 6-h row only, plus one line on what "paired" means; the three hardest proof questions with ≤ 15 s answers ("is 42% good?", "why only January 2017?", "what if the radio is wrong?"); fix the 13.4% ledger row | Runs, intervals, critique sections | One backup slide, three Q&A lines |
| **Data scout** | B5: the exact string `Wind to niner 0 degrees, 4 knots` and the exact refusal text; the full `NO_PHONE` line; "top 8 shows; print button reachable by scroll"; the clipboard order (misheard typed, real pasted); stage zoom and the 5 m readability check; rehearse 3b in full and time it | Catalogue, tool features | A checklist a tired person can follow at 06:00 alone; results "not done, owner ______" until a person fills them |
| **Documenter** | Build `src/slides/pitch/` from the slide text in `concept.md` as soon as a step allows it; keep the ledger with no pending row | Long per-file summaries | A deck J can click through, built or parsed, or an honest "could not build" |
| **Team (people)** | Names in four slots and the four steps before 06:10: A clip, B Wi-Fi-off run (with zoom and the 3b rehearsal), D print, C stopwatch ≤ 4:15. If not tonight: first task tomorrow, with names | — | The results table filled in by people |

## Observations by the documenter (not decided)

- **The pitch deck slipped a third round.** Both mentors made it a must-fix for this step. This
  documentation step was again limited to three files (this log, `concept.md`, the ideation
  deck), and the harness README puts the pitch deck in the final phase. I did not create
  `src/slides/pitch/`. Every slide, its notes and its sources are in `concept.md`, "Pitch deck,
  slide text", with the round-5 rulings applied, ready to copy. The team or the final step must
  build it; I did not run `slidev build` on anything.
- **No human step is done, and no agent can do one.** Owner slots are blank in the checklist and
  in `concept.md`. If they are not done tonight, they are the first task tomorrow morning; the
  names are still blank.
- **The 426 → 562 rise is not explained by any participant.** T says a fresh direction is still
  worth most after the radio; nobody has said in one sentence why the expected list is larger in
  the heard state. Open for the engineer.
- **The typed misheard string without the comma** (`wind to niner 0 degrees 4 knots`, T's
  keystrokes) was not run by T; his table ran the string with the comma. The script and the
  checklist should use the string he ran.
- **Timing after the cuts is not measured.** A's machine total was 4:21; the two cuts are about
  4 s (A's estimate), the typing adds about 5 s (T's estimate).

## Not checked by the documenter

The app, any build or served page, the tests, `test:slow`, svelte-check, the screenshots, the
refusal in a browser, `voi-sweep.mjs`, `ensemble-check.js`, B's resampler, `pbcopy`, the print
preview, the zoom readability, the timing. Every number above is quoted from the file named.
