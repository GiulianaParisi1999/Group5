# Round 4 · Log

Documenter. Commits: participants `55b8375`, mentors `58244bc`. Sources: the six files in this
folder and the five screenshots (I did not open the screenshots; I quote what their authors and
the mentors say about them). I ran no model, test, build or server. I checked six things myself,
read-only:

- `BlackoutPanel.svelte` line 219 prints "Heard wind: {silent} → {now} sites"; lines 221–225 print
  the green "Check against the replay's real inputs …" line with no blackout condition; lines
  227–234 draw the first 8 of the call order with no `canPhone` condition. This confirms both
  mentors' findings.
- `offline-style.js` has no `attribution` anywhere (grep). The PDOK credit is not on the map yet.
- `data/blackout/stage-checklist.md` has **three** owner slots (clip, Wi-Fi-off run, stopwatch),
  no slot for printing, and says "The limit is 5:00, so aim for 4:45" (line 64). The mentors want
  four tasks and 4:15.
- `data/blackout/atis-pitch-260.txt` now says "time zero six five five".
- `data/plume/story-hour.json` is 511,073 bytes (the engineer's "499 kB" is the same in KiB).
- `src/slides/pitch/` does not exist (only `src/slides/ideation/`).

I quote every other number from the file named next to it.

## What each participant did

| Who | Brought (short) | What the mentors found |
| --- | --- | --- |
| **Wind engineer** | **Age-correct heard cone in the app** (`heardHalfWidth = max(±20°, coneHalfWidth(ageMin + 60))`; 5° within ±45°, 10° beyond; ±91.7° at 5 min, ±95° at 15 min). **07:00-local test: 0 missed** (was 258). **One full run from the app's code path** (`ensemble-check.js`, 12 shards, `ensemble-merge.js`): heard prev misses **6 of 5,703 stagnant site-hours (0.1%)**, 6 of 10,751 on all 143 h; the round-3 cone in the same run **762 of 5,703 (13.4%)**. **16.9% explained** (every 6th hour) and retired. **Cache wired:** held and heard at the story hour in **about 50 ms** (were 9.0 s / 5.6 s). **True weather hidden** in the header ("Weather: not known to the room"), the truth column titled and folded. **VOI line on screen** ("… wind direction (last heard 5 min ago) … about 562 of 1,357"). **Two sheets** with print CSS; phone button disabled until a wind is heard or measured. Five screenshots. `npm test` **85 pass, 1.6 s**; svelte-check 0 errors; build exit 0; served page 38 requests, all to 127.0.0.1. **Reported the price himself:** heard list **1,357 = silent = held**; R1 at the story hour 5 of 30 (tri30), chance level (≈ 4.6). Found the **held cone has the same start-of-hour flaw** (0.2–0.4% missed) and left it for a decision. Silent baseline in `ensemble-check.js` stopped at 33 of 143 h. Screenshot 5's Charlois highlight and Prokino mark were **drawn by hand**, and he said so. | Both: outstanding engineering, the core rule holds again, two scripts agree to the site-hour. Both: the screen now contradicts the script. The held state shows a **ranked top 8** (J), and the panel prints **"Heard wind: 1,357 → 1,357"** (both). The green truth-check line (J) and the residents timeline (both) still leak the replay's weather. T: do the held-cone fix now; J: optional. |
| **Ideator B** | **One home for the shared code** (`voi.js` re-exports `angleBetween`, the shapes and `callOrder` from `ensemble.js`; 2 new tests). **`voi-sweep.mjs` re-run on the app path** (`--classes=shipped`, all 71 h) and once with the old cone (`--heard-hour=0`): **missed 13.4% → 0.1%** (762 → 6 of 5,703), **right calls silent 18% → heard tri30 42.5%**, heard uniform **35%** (not 31%: the app's 10° outer grid), oracle **95%**. **Table 2** (backup): silent 18%, held 3 h 23%, heard 42%, heard no weights 35%, oracle 95%, with hour and 6-h block bootstraps (heard 33–52%). Reconciled Prokino's rank (2.00 vs 2.06 m/s heard speed; no rank on stage). Wrote the 15-second **"we found our own bug"** beat. Flagged: the radio no longer shortens the list; held misses 35 in the first two hours are a script artefact. | J: excellent handover; the before/after is the proof slide. **Both: the stage comparison is wrong.** The stage shows **held** (23%), so 42% is **1.8×** from there, not "more than double". T: the ratio has **no paired interval**; "more than doubles" only if its lower bound is ≥ 2. T: one definition of right calls, min(30, true list); stage numbers from `voi-sweep.mjs` only. |
| **Data scout** | **Clip text re-timed to 0655**; parser still gives 260° / 4 kt. **`stage-checklist.md`**: one page for the person at the laptop, with commands and a results table. **Server chosen from source:** `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort` serves `.mjs` as `text/javascript` and answers `/smog` with the app shell; **Python's `http.server` returns 404 on `/smog`**. **PDOK wijken licence: CC BY 4.0**, with the credit line. Transcript-fallback text. Synthetic dry run at 0655: 2.0 s, network denied. **Clip: not recorded.** Note: a 0655 broadcast lies inside KNMI's 06:50–07:00 UT mean window. | Both: the checklist is what was asked; the server reading may have saved the demo. **Still undone: every human step.** T: add `pbcopy` to `atis-clip.sh run`, set the limit to 4:15, add a print-preview check. |
| **Ideator A** | **One script** on the new spine, five parts, 386 words, **4:09 at machine pace** (about 103 wpm), 3:34 at 130 wpm. **No human has read it.** Every spoken number tied to a ledger row. Q&A 1–10, including "and at your own hour?" and the KNMI window line, rewritten for the 07:55 clock. Asked three questions: "nobody" vs 6 of 5,703; stored vs live refusal; 13.4% vs 16.9%. | Both: the right shape, the first script J would put on stage. **Three word fixes:** name the baseline in beat 4; "almost nobody"; place the refusal before the clip. Then a human stopwatch. |

## Mentors' scores and confidence

Each item 0–10. Confidence is the chance the entry wins among eleven teams.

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
| **4** | **J** | **7** | **8** | **6** | **8** | **6** | **7** | **6** | **48** | **0.33** |
| **4** | **T** | **7** | **8** | **6** | **7** | **6** | **7** | **5** | **46** | **0.30** |

**Trend.**

- **Confidence** rose for both for the first time since round 2: J 0.27 → 0.33, T 0.27 → 0.30.
- **Rose:**
  - **Solution**: 5 → 6 for both (one sentence, one script, the mechanic in the app).
  - **Proof**: J 7 → 8 (two scripts, before/after, block bootstrap). T holds 7 (wrong baseline,
    no paired ratio, story hour at chance).
  - **Insight**: T 7 → 8, because the VOI line is now on screen.
  - **Demo readiness**: J 5 → 6 (his stated ceiling), T 4 → 5.
- **Flat:** problem 7, next step 6, blackout 7 for both.
- **Ceilings stated:** J's demo readiness stays at 6 and his confidence "cannot pass about 0.4"
  without the four human steps. T: above 0.5 needs a printed sheet in a juror's hand, a
  teammate's clip run with Wi-Fi off, and a stopwatch under 4:15.

## Decisions taken this round

Where both mentors agree, I record it as the team's working line. Where they differ, I say so
and give the working line I used in `concept.md`.

1. **The cone fix is accepted as done, from the app's code path, in two scripts** (both).
   `ensemble-check.js` and `voi-sweep.mjs`, written apart, agree on **762 → 6 of 5,703** and on
   **258 → 0** at the 07:00-local hour. The four pending ledger rows (18% → 42%, 13.4%, 6 of
   5,703, the story hour) are resolved.
2. **The radio changes the order, not the list** (both). At the story hour the list is 1,357 in
   every state. The visible before/after is: **no call order before** a direction, then the top
   30, the enabled phone button, and the VOI line's age changing.
   - Held state on screen: **no ranked list**; in its place "No phone list: without a direction
     the order is no better than the list. Print the broadcast page." (J).
   - Heard state: "Heard wind: 1,357 → 1,357" goes. T's replacement line: "List unchanged
     (1,357) · call order now weighted toward 260°". Both mentors accept a line that says the
     list did not shrink. **Working line:** J's text in the held state, T's in the heard state.
   - New held and heard screenshots that show the change.
3. **The doubling's baseline must be named** (both). **The mentors differ on how.**
   - Mentor J: say 18% **"without a wind reading"** against 42% **"with a heard wind an hour
     old"**, keeping "more than double"; or 23% → 42% from held, "nearly double".
   - Mentor T: the baseline should match the state shown (held, 23%), and "more than doubles"
     only if the **paired** block-bootstrap ratio's lower bound is ≥ 2.
   - **Working line:** beat 4 names the silent baseline in words (J's option a). The **verb is
     pending** T's paired ratio test. Point ratios from B's Table 2, my arithmetic: heard ÷
     silent = 818 / 349 = 2.34; heard ÷ held = 818 / 434 = 1.88. Held → heard is never called
     "more than double".
4. **The sentence takes "almost"** (J rules, T's physics vetoes "nobody"): "… more than doubles
   the calls that reach the right places, and **almost nobody** drops off the warning." The verb
   "more than doubles" in it carries the same condition as decision 3.
5. **"At most about 5% by design" is Q&A only** (J). Spoken: "six in five thousand seven
   hundred".
6. **The held cone gets the same end-of-hour fix** (T must-fix; J optional, "only if one
   engineer-hour is left"). **Working line: do it**, with a test, then regenerate
   `story-hour.json` and re-run `voi-sweep.mjs` once, with the held column starting at hour 3.
   This also produces the held figure the paired test needs.
7. **The silent baseline in `ensemble-check.js` — the mentors differ.**
   - J (must-fix 3): finish it (`ONLY='^silent'`, 12 shards) so the 18% has two scripts.
   - T (drop list): do not finish it for the stage; it uses another denominator (30 × hours).
   - **Working line:** stage numbers come from `voi-sweep.mjs` only, with one definition of right
     calls (min(30, true list)). The `ensemble-check` silent run is a cross-check in its own
     denominator, run if time allows. 18% is marked single-source on the ledger until then.
8. **Truth leaks fold in blackout mode** (both): the residents timeline (both) and the green
   "Check against the replay's real inputs" line (J).
9. **The refused "to niner 0" is shown from a stored case, not in the clip** (both). **Where it
   is shown differs:** J says a one-line terminal run before the clip; T says a live paste into
   the panel's box, with a clearer message ("Direction unclear (heard 'to 90'): not used. Type it
   or listen again."). **Working line:** the panel paste, because it is on the screen the jury
   watches, once the message is built; the terminal line is the fallback.
10. **One paste from transcript to panel** (T): `atis-clip.sh run` also copies the transcript with
    `pbcopy`; the stage line is "⌘V, Read wind, confirm"; rehearse it in the Wi-Fi-off run.
11. **Server:** `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, with a `curl -sI`
    MIME check. Python's server is fallback only (404 on `/smog`; open `/` and click through).
12. **Clock: 0655 clip, operator 07:55** is now in the clip text (scout). Mentor J did not object
    and his Q&A wording ("five minutes after the broadcast") was replaced by A's line for 07:55.
13. **Time limit: 4:15** (both). The checklist's "5:00, aim 4:45" is to be changed.
14. **PDOK attribution** (both): CC BY 4.0 line on the `wijken` source and on the credits slide.
15. **Retired this round:** 1,357 → 1,298; 31% uniform (now 35%, backup); 16.9%; "nobody drops"
    without "almost"; "the cone closes" (again); every Prokino rank (#476, #487, #506, #538,
    #552, #554, #691); R1 = 5 of 30 as a stage number (Q&A only); "more than double" without a
    named baseline, and any pairing of the held state with 18%; "one in six" as the baseline while
    the stage shows held without saying so; "at most about 5% by design" as a spoken line;
    screenshot 5 as app output; B's in-hour re-listen twist; the sub-hour truth sensitivity; more
    bootstrap work beyond T's paired test.
16. **Story frozen** (both): no new persona, channel, input, threshold, level or shape.
17. **Four human tasks, each with a named owner, before 06:10** (both): record the clip; one run
    with Wi-Fi physically off on `npm run preview` with the curl check; print both sheets and
    check the print preview; one human stopwatch read. J: "This is the fourth round I have
    asked."

## Steering for round 5

| Who | Do (in this order) | Stop | Expected |
| --- | --- | --- | --- |
| **Wind engineer** | (1) Held and silent states show **no ranked list** unless `canPhone`, with J's line in its place; replace "Heard wind: 1,357 → 1,357" with "List unchanged (1,357) · call order now weighted toward 260°"; fold the green truth-check line and the residents timeline in blackout mode. (2) Held cone `ageMin + 60` with a test; regenerate `story-hour.json`. (3) Refusal message for a parsed "to 90" with no direction. (4) PDOK attribution on the `wijken` source. (5) `story-hour.js` calls `callOrder`. (6) If time allows: finish the `ensemble-check` silent run (`ONLY='^silent'`, 12 shards), reported in its own denominator. (7) `npm test`, svelte-check, build; new held and heard screenshots | Physics, solver, new features, new inputs | Two screenshots where a juror sees what the radio changed; panel text matching the script word for word; 85+ tests green |
| **Ideator B** | After the held-cone fix: one `voi-sweep.mjs --classes=shipped` run, held column from hour 3. Paired 6-h block bootstrap of heard − silent, heard ÷ silent and heard ÷ held, plus a 3 h / 12 h sensitivity. One verdict: "more than doubles" / "about doubles" / "nearly doubles". One line defining right calls. The proof-slide text, exactly | Alternatives, critique sections, new runs | One table, one verdict |
| **Data scout** | `pbcopy` in `atis-clip.sh run`; checklist limit 4:15; a **fourth owner slot (print)** and a print-preview check (one sheet per page, stamp visible); put the checklist in front of the team and get names | Anything not on the checklist | The results table filled in by people, or each row "not done, owner X, at HH:MM" |
| **Ideator A** | Three word edits only: beat 4 names the baseline ("without a wind reading, about one in six; with a radio reading an hour old, about two in five"), verb from B's verdict; "almost nobody"; the refusal before the clip (panel paste, terminal fallback). Q&A 9: chance about 4.6, R1 5 (tri30), 0 (uniform). Then a human reads it once with a stopwatch | Script variants, word rulings | One script, one human time under 4:15, or "not yet, owner X" |
| **Documenter** | The pitch deck in `src/slides/pitch/` (five slides + transcript fallback + Table 2 backup + PDOK credit), from the slide text in `concept.md`; ledger kept with no live dead number | Long per-file summaries | A deck J can click through |

## Observations by the documenter (not decided)

- **Pitch deck not built this round.** Both mentors asked for `src/slides/pitch/` now. This
  documentation step was again limited to three files (log, `concept.md`, the ideation deck), and
  the harness README puts the pitch deck in the final phase. So the full slide text, with notes
  and sources, is in `concept.md` ("Pitch deck, slide text"), ready to copy. This is the second
  round the deck has slipped; J expects to click through it in round 5.
- **Owner slots.** The mentors list four human tasks; the checklist has three slots and no print
  slot. `concept.md` now lists all four at the top with blank owners. No agent can fill a name.
- **"Two scripts" is true for the misses, not yet for the 18%.** 762, 6 and 258 come from both
  scripts. 42% is 42.5% in `voi-sweep.mjs` and 43.4% in `ensemble-check.js`, under two
  denominators (T: not the same measure). 18% and 95% come from `voi-sweep.mjs` only. The ledger
  marks this.
- **The VOI numbers move with the state** (story hour, `story-hour.json`): silent → 357, held →
  426, heard → 562 expected sites if the direction were known. The heard figure is larger because
  the heard cone is narrower than the held one. Nobody has asked for this on stage; it is on the
  screen as the VOI line.
- **The held-cone fix may move Table 2's 23%** (and the 35 artefact misses go when the column
  starts at hour 3). The heard ÷ held ratio then changes too. Until B's run, 23% is pending.

## Not checked by the documenter

The app, any build or served page, the tests, svelte-check, `story-hour.js`, `voi-sweep.mjs`,
`ensemble-check.js`, the bootstrap reader, the screenshots' content, the PDOK licence page, the
Vite/sirv/mrmime source reading, and the synthetic clip run. The ratios 2.34 and 1.88 are my
division of B's Table 2 counts, not a script output and not an interval.
