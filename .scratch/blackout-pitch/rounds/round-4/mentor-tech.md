# Round 4 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
participant files, the stage checklist, and these parts of the code: `BlackoutPanel.svelte` (the
result, the VOI line, `canPhone`, the ATIS box, the print buttons) and `atis.js`. I also looked
at the heard-step screenshot.

What I ran myself:

- `npm test` in `src/visualization`: **85 pass, 0 fail, 1.55 s.**
- `parseAtis` on three strings:
  - "Wind to niner 0 degrees, 4 knots" gives `dirDeg: null`. The panel then shows "No wind found
    in the text". **The refusal can be shown live** by pasting that string into the box.
  - "Wind 260 degrees. 4 knots" gives 260 / 4 kt / 0655.
  - "wind two six zero degrees four knots" gives 260 / 4.

What I did not run: `svelte-check`, the build, a served page, `test:slow`, `story-hour.js`,
`voi-sweep.mjs` and `ensemble-check.js`. I take their tables as reported. Where the two scripts
overlap, they agree exactly: 762 / 5,703, 6 / 5,703, 258 at 07:00 local and 1,357 at the story
hour.

## What the round got right

- **The core rule holds again, and two scripts confirm it.**
  - The list cone is aged to the end of the triaged hour (±91.7° at 5 min, ±95° at 15 min).
  - The two scripts were written apart. They agree on the before figure (762 / 5,703 = 13.4%),
    the after figure (6 / 5,703 = 0.1%) and the 07:00-local test hour (258 missed before, 0 after).
  - The 16.9% is explained: it was a stride-6 sample.
  - The Prokino rank split is explained: 2.00 vs 2.06 m/s heard speed.
  - This is the strongest proof work so far.
- **Every must-fix that agents could do is built.** The true weather is hidden, the replay-truth
  column is labelled, the cache is wired (about 50 ms instead of 9.0 s and 5.6 s), the VOI line is
  on screen, both sheets exist with print CSS, and the phone button stays disabled without a
  direction. The insight is now on the page, not only on a slide.
- **The team reported the price itself.** With the honest cone the radio no longer shortens the
  list at the story hour (1,357 → 1,357), and R1 = 5 of 30 is chance level (about 4.6). Both the
  engineer and B said so unprompted.
- **One home for the shared code.** `voi.js` re-exports `ensemble.js`, and a test checks the
  equality.
- **The server question was answered from source.** The scout read the source and found the
  Python 404 on `/smog`, a real stage failure mode.

## What is wrong or missing (in order of risk to tomorrow)

### 1. The proof sentence compares a state the stage does not show, and "more than double" is untested as a ratio

- **The script's baseline is not the stage's state.** Beat 4 says the right calls go from "about
  one in six" (silent, 18%) to "about two in five" (heard, 42%). But beat 3a on stage is the
  **held 3 h** state. B's Table 2 puts held at **23%**, and 42 / 23 = 1.8, which is not "more than
  double". A technical juror who watched held → heard will hear a comparison that skips the state
  shown.
- **The doubling has no paired test.** The two block intervals are 12–25% (silent) and 33–52%
  (heard). That does not test the ratio. The hours are shared, so the comparison has to be paired.
- **Fix:**
  - B computes a paired 6-hour block bootstrap of heard ÷ silent and heard ÷ held, from the same
    JSON, after the held-cone fix (item 4).
  - The spoken verb follows the numbers. If the lower bound of the ratio is ≥ 2, say "more than
    doubles". If not, say "about doubles", or for held "nearly doubles".
  - Ideator A says the baseline that matches the screen. Either "with the three-hour-old reading,
    about one in four; with the radio, about two in five", or the stage starts in silent mode.
  - One baseline, said once.

### 2. "Nobody drops off the warning" is false next to "six in five thousand seven hundred"

- Physics answers A's open question 1: 6 of 5,703 is not nobody, and the design bound is about 5%.
- The sentence must not say "nobody". Mentor J owns the words. Physics allows "almost nobody",
  or a clause with no claim about misses.
- A juror who hears "six" in beat 4 and "nobody" forty seconds later will trust neither.

### 3. The radio step's visible change is a non-event, and the panel says so

- The panel prints **"Heard wind: 1,357 → 1,357 sites."**
- The map is the same purple field before and after. In the screenshot the envelope fills the
  domain: 1,357 of 1,369 sites.
- On stage, the only visible change is the call order and the phone button switching on.
- **Fix (engineer):**
  - When the counts are equal, replace the shrink line with "List unchanged (1,357): the reading
    is an hour old by 09:00. Call order now weighted toward 260°."
  - Make the phone-page button's enabling visible. Today it only goes from disabled to enabled.
  - The script already says "the list stays wide … only the order leans". The screen must say the
    same, not "1,357 → 1,357".
- **Physics note for Q&A:** at NOx ≥ 1 µg/m³ (port increment) the silent and held lists hold 99%
  of all sites. Say it plainly if asked: "with no wind, the honest warning is the whole city;
  that is why the direction is worth 3×." That is the insight, not a weakness, if it is said first.

### 4. The held cone has the same start-of-hour flaw

- The held cone misses 0.2–0.4% of site-hours. The fix is one line (`ageMin + 60`), the same fix
  as the heard cone.
- Do it now:
  - "Warns wider, never less" has to hold in every state the stage shows.
  - Item 1 needs a held number from the current code anyway.
  - At the story hour the held list is already 1,357, so the cache content barely moves. Still
    regenerate it, and the planKey test guards a stale cache.
- Then: B re-runs `voi-sweep.mjs` once, and the engineer re-runs `story-hour.js` once.
- B's Table 2 also says held missed 35 site-hours in its source, all in the first two hours where
  no 3-h-old reading exists. Start the held column at hour 3, as B proposes.

### 5. The human chain is still entirely untested, and the round ran out of agent work

Nothing below can be done by an agent. Each needs a named owner before 06:10:

- **The clip**: not recorded.
- **Wi-Fi physically off with `npm run preview`**: not run. MIME and fallback were read from
  source only.
- **Printing**: neither sheet has been printed, and the print dialog has never been opened. The
  screenshots of the sheets have print styles pasted in by hand, and the Charlois highlight and
  Prokino mark were drawn by hand too. **Do not show screenshot 5 as app output.**
- **Stopwatch**: no human has read the script. A machine voice read it in 4:09, with 6 s of
  margin to 4:15.
- **The time limit is inconsistent.** The checklist says "limit 5:00, aim 4:45"; Ideator A and
  Mentor J say 4:15. Use one limit: 4:15.

### 6. The transcript-to-panel step is manual and unrehearsed

- `atis-clip.sh run` prints the transcript in the terminal. The panel needs it pasted into the
  textarea, then "Read wind", then "I heard this: use it". On stage that is a copy, a window
  switch, a paste and two clicks, under stress.
- **Fix:**
  - Make `atis-clip.sh run` also put the transcript on the clipboard (`pbcopy`, offline, already
    on macOS).
  - Add a stage line: "⌘V, Read wind, confirm".
  - Rehearse it once in the Wi-Fi-off run.
  - The refused case can be shown live: paste "Wind to niner 0 degrees, 4 knots" first, and the
    panel shows "No wind found". It should say why. Change the message for a null direction with a
    parsed "to 90" to: "Direction unclear (heard 'to 90'): not used. Type it or listen again."
    That is ten minutes of work and makes A's beat true on screen.

### 7. Smaller leaks and debts

- **Truth leak.** The residents timeline in the left panel is drawn from the replay's real
  weather. Fold it in blackout mode, as the engineer proposed.
- **Attribution.** The PDOK wijken are CC BY 4.0 and the map carries no attribution. Add the
  scout's line as `attribution` on the `wijken` source (`offline-style.js`). This is a licence
  obligation, and it costs two minutes.
- **Two denominators for "right calls".**
  - The engineer uses 30 × hours, and the weighted figure only on hours with a direction
    (1,680).
  - B uses min(30, true list) (1,926).
  - 43.4% and 42.5% look like the same number but are not the same measure. The engineer's partial
    silent figure (8.2% on 17 stagnant hours) is not comparable with B's 18% either.
  - **Stage numbers come from `voi-sweep.mjs` only.** The ledger states its definition once.
    Do not finish the `ensemble-check` silent run for the stage.
- **One sort in `story-hour.js`.** It still sorts inline. Make it call `callOrder`, so the cached
  phone page and the episode figure come from one function (two lines).

## Answers to the participants' questions

- **A1** ("nobody" vs 6 of 5,703): physics says "nobody" is false. Mentor J picks the word; see
  item 2.
- **A2** (refused case): show it live by pasting the stored misheard line into the same box, with
  the clearer message from item 6. A misheard clip is not needed and would add a failure mode.
- **A3** (13.4% vs 16.9%): 13.4% is the reconciled full-run figure, from two scripts. The bug
  story stands on it. 16.9% is retired.
- **B2** (block length): 6 h is defensible for a 4-day stagnant episode with persistent wind.
  Report 3 h and 12 h once as a sensitivity in the backup. The slide carries the point value and
  "71 correlated hours, about 4 days".
- **B3** (daytime p95): keep the light-wind table. The one miss is a 120° turn, outside the p95
  by design. That is exactly what "at most about 5% by design" means. Footnote it. Do not widen
  the cone for the stage.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Unchanged and sourced. Staffing and the broadcast channel are still assumed. Traffic NOx is not modelled, and the line for it is ready. |
| Insight | 8 | Up one. Direction first in 71 of 71 hours, about 3×, now **on screen** as "Most valuable missing input", computed live from the members' bitsets. |
| Solution | 6 | Up one. Built and honest: list cone aged to the end of the hour, weighted order, two sheets, phone page gated on a direction. Against: the radio changes only the order, and the panel's "1,357 → 1,357" makes that look like nothing. The closing sentence still says "nobody drops". |
| Proof | 7 | Two independent scripts agree to the site-hour (762, 6, 258), every reconciliation is closed, and there are 85 fast tests. Held at 7, because the spoken comparison (silent 18% → heard 42%) does not match the held state shown, the doubling has no paired interval, and the story hour is chance level. |
| Next step | 6 | The 95% oracle gives a measured case for a fresher direction source, plus the DCMR drill. Adoption is still assumed. |
| Blackout resilience | 7 | Localhost-only build, cached hour, offline ATIS chain, stored climatology and wijken, no truth on screen except the timeline. Still not shown: Wi-Fi physically off on the stage laptop, and a human clip. |
| Demo readiness | 5 | Up one. The screens exist and there are no waits. But nothing has been printed, the clip is not recorded, there has been no Wi-Fi-off run and no stopwatch, the transcript-to-panel step is a manual paste, and the panel advertises a non-change. |

**Confidence that this entry wins among eleven: 0.30.** It is up a little, for real engineering:
the core rule restored and proven twice, and the insight on screen. It is held down because
everything that makes a demo land in the room is still undone, and those steps need people. The
radio climax is now a reorder, not a visible change. The proof sentence also carries two claims
a dispersion person would catch: "more than double" against the wrong baseline, and "nobody". Getting
above 0.5 needs a printed sheet in a juror's hand, a teammate's clip that runs with Wi-Fi off,
and a stopwatch under 4:15.

## Verdict

A strong engineering round. The heard cone is honest, two independently written scripts
reproduce each other's numbers to the site-hour, the cache removes the waits, and "most valuable
missing input: wind direction" is on the page. The team also reported its own price: the radio
no longer shortens the list. The physics is now sound. What remains is the spoken claims and the
room:

- the proof's baseline must match the state shown, and its ratio must be tested;
- "nobody" must go;
- the panel must stop printing 1,357 → 1,357;
- the four human steps (clip, Wi-Fi off, print, stopwatch) must get owners and be done.

No more analysis is needed except one `voi-sweep` re-run after the held-cone fix.

## Must fix (in order)

1. **Baseline and ratio of the proof.**
   - B: a paired 6-hour block bootstrap of heard ÷ silent and heard ÷ held, from one
     `voi-sweep.mjs` run after the held-cone fix.
   - A: the spoken baseline matches the stage state, and the verb follows the ratio's lower bound
     ("more than doubles" only if it is ≥ 2).
2. **Remove "nobody drops off the warning"**, or make it "almost nobody". Mentor J picks the
   wording; physics vetoes "nobody".
3. **Held cone `ageMin + 60`** (same fix as the heard cone), then regenerate `story-hour.json` and
   re-run `voi-sweep.mjs` once. Start the held column at hour 3.
4. **Replace "Heard wind: 1,357 → 1,357"** with "List unchanged (1,357) · call order now weighted
   toward 260°". Fold the residents timeline in blackout mode.
5. **The four human steps, each with a named owner, before 06:10:**
   - record the clip;
   - Wi-Fi physically off with `npm run preview`, plus the curl MIME check;
   - print both sheets from the build (and check the print preview shows one sheet, not the page);
   - a stopwatch read.
   Align the limit to 4:15 in the checklist.
6. **Transcript to panel in one paste.** `pbcopy` in `atis-clip.sh run`, a rehearsed ⌘V path, and a
   clearer refusal message for a parsed "to 90" with no direction.
7. **Map attribution** for the PDOK wijken (CC BY 4.0) on the `wijken` source and the credits
   slide.
8. **One definition of "right calls"** in the ledger (B's, min(30, true list)). Stage numbers come
   from `voi-sweep.mjs` only.

## Drop

- "Nobody drops off the warning" and any "never" about misses.
- "Heard wind: 1,357 → 1,357" on screen, and any visual or line implying the list shrinks after the
  radio, including 1,357 → 1,298.
- "More than double" until the paired ratio supports it. Also drop "one in six" as the baseline
  while the stage shows the held state.
- 31% uniform (now 35%), 16.9%, every Prokino rank.
- Screenshot 5 as evidence of app output: the highlight was drawn by hand.
- Finishing the `ensemble-check` silent baseline for the stage: it uses another denominator, and
  the stage number is B's.
- The sub-hour truth sensitivity: it is not needed now.
- Any new analysis, level, shape, persona or channel.

## Guidance per participant

- **Ideator A:**
  - Fix the proof beat's baseline to match the stage (held → heard, or show silent first).
  - Take the verb from B's paired ratio, and take Mentor J's ruling on "nobody".
  - Update the ledger: the four "pending" rows are resolved. 18% → 42%, 13.4% and 6 / 5,703 now
    come from the app path in two scripts. Q&A 9's chance level is 4.6, not 4.8.
  - Beat 3c: plan the refused case as a live paste of the misheard line before the real one.
  - Stop: script variants. The script stays frozen apart from these words.
  - Expect to see: one script with a ledger in which every row says "yes", and a human stopwatch
    time, or an explicit "not yet, owner X".
- **Ideator B:**
  - After the held-cone fix, run `voi-sweep.mjs --classes=shipped` once.
  - Report heard, held and silent pooled values, with paired 6-h block-bootstrap intervals for
    heard − silent, heard ÷ silent and heard ÷ held, plus a 3 h / 12 h block sensitivity.
  - Start the held column at hour 3.
  - Write the ledger's definition of "right calls" in one line.
  - Stop: new alternatives and critique sections.
  - Expect to see: one table, one verdict on "doubles / nearly doubles", and nothing else.
- **Data scout:**
  - Add `pbcopy` of the transcript to `atis-clip.sh run` (offline, built in).
  - Set the checklist limit to 4:15.
  - Add a line for checking the print preview (one sheet per page, the stamp visible).
  - Put owner names in the checklist the moment the team gives them.
  - Stop: anything that is not on the checklist.
  - Expect to see: the results table filled in by people, or each blank row marked "not done, owner".
- **Wind engineer:**
  - Held cone `ageMin + 60`, with a test, and regenerate `story-hour.json`.
  - Replace the shrink line with "List unchanged · order weighted toward 260°" when the counts
    are equal.
  - Fold the residents timeline in blackout mode.
  - Add a clear refusal message for a parsed direction-less "to 90".
  - Add the PDOK attribution on the `wijken` source.
  - Make `story-hour.js` call `callOrder`.
  - Re-run `npm test`, svelte-check and the build, and take one new screenshot of the heard state.
  - Stop: new features. Do not touch the solver.
  - Expect to see: the same 85+ tests green, and the panel text matching the script word for word.
- **Documenter:**
  - Put the four human tasks with owner slots at the top of `concept.md`.
  - Mark retired: "1,357 → 1,298", "31%", "16.9%", "nobody drops", "the cone closes".
  - Mark resolved: the four pending ledger rows, as app-path figures from two scripts.
  - Note the open ratio test (item 1) as the only pending number.
  - Record that screenshot 5's highlight is hand-drawn.
  - Expect to see: a `concept.md` with one script, one ledger and one list of who does what by 06:10.
