# Round 4 · Ideator B (contrarian and edge): handover

Labels: **[model]** output of the repo's dispersion code, **[measured]** station, register or
reanalysis data, **[assumed]** my reasoning, not checked.

**The short version.** I did no new analysis line, as both mentors asked. I did three things.

1. I made one home for the shared code: `voi.js` now imports `angleBetween`, the weight shapes and
   the ranking from `ensemble.js`.
2. Once the wind engineer's age-correct list cone was in `ensemble.js` (04:14), I re-ran
   `voi-sweep.mjs` on the app's own `plausibleWeather` path: no `--age` override, classes from the
   shipped `possibleClasses()`, all 71 hours.
3. I ran the same script once more with the old cone (`--heard-hour=0`), so the before/after pair
   comes from one script.

The result **confirms 0.1% misses and 42% right calls (weighted). It corrects "31% uniform" to
35%.** It also reconciles 13.4% vs 16.9% and #506 vs #554. One new fact needs a decision: **at
the story hour the radio no longer shortens the list (1,357 → 1,357).**

## How I acted on the steering

| Asked | Done |
| --- | --- |
| J: stop analysing, hand over | No new sweep, level, shape or alternative. Only the two runs Mentor T asked for (the app path, plus the same script with the old cone for the before/after line). |
| T: re-run voi-sweep on the app's `plausibleWeather` path over all 71 h, after the cone fix | Done at 04:16–04:22, ensemble.js sha1 `bf6d5ee…`, `--classes=shipped`, heard age 15 min, no `--age` override. Table 1. |
| J: reproduce the `--age=60` row (0.1% misses, 42% weighted) | **Reproduced:** 6 of 5,703 site-hours (0.1%), in 1 hour; tri30 42.5%. |
| T: confirm or correct 31% uniform | **Corrected to 35%** (680 of 1,926). Reason below. |
| T: one backup-slide table (silent / held / heard / oracle) with bootstrap, and a note that the hours are correlated | Table 2, with an hour bootstrap and a 6-hour block bootstrap (the block one is the honest interval). |
| J, T: resolve the voi.js / ensemble.js duplication | Done in `voi.js` (mine). Section 3. |
| J: the 15-second "we found our own bug" proof beat, with its numbers and script | Section 4. |
| J: one ledger table of stage numbers, each from one script and one run | Section 5. |
| Must-fix: reconcile 13.4% vs 16.9%, and Prokino #506 vs #554 | Section 2. |
| T (optional): sub-hour truth sensitivity | **Not done.** No time left after the two 6-minute runs, and it is backup-only. The rule, written down in case someone does run it: truth = the union over six 10-minute plumes with the direction interpolated linearly from the previous hour's DD to this hour's DD. Score right calls against that union. Never a stage number. |

## 1. Table 1 · App path, 71 stagnant hours, NOx ≥ 1 µg/m³ (one script, two runs)

Command (from `src/visualization`):
`node scripts/voi-sweep.mjs --classes=shipped` (the app) and the same with `--heard-hour=0` (the
round-3 cone, rebuilt in the current code for the "before" column). The heard wind is the
previous hour's stored wind, 15 min old, scored against the hour's own wind, class and lid.

| | before: ±20° heard cone (round 3) | **after: list cone = p95 at age to the end of the hour (app now)** |
| --- | --- | --- |
| true site-hours missed by the heard list | **762 of 5,703 = 13.4%**, in 14 h | **6 of 5,703 = 0.1%**, in 1 h |
| worst hour | 07:00 local 24 Jan (truth 260°, heard 310°): 258 missed | 13:00 local 24 Jan (truth 140°, heard 20°, a 120° turn): 6 missed |
| 07:00-local hour (the test case) | 258 missed | **0 missed** |
| heard list size, median (p10–p90) | 692 (467–1,357) | **1,326 (1,040–1,357)** |
| right calls, heard tri30 (the app's DEFAULT_SHAPE) | 42.7% | **42.5%** |
| right calls, heard uniform (no weights) | 42.4% | **35.3%** |
| right calls, silent uniform | 18.1% | 18.1% |

**Why uniform is 35%, not 31%.** My round-3 `--age=60` run used a ±90° cone on a 5° grid all the way
out. The engineer's app uses 5° within ±45° and 10° beyond (`heardDirections`, `HEARD_FINE`). The
far members are fewer, so they dilute an unweighted vote less. The weighted figure does not move
(42%), because the far members carry little or no weight. So **31% is retired, 35% replaces it.**
The point it makes holds: under an honest cone, weighting is what keeps 42%.

The 6 misses that remain are a turn of 120° in an hour, outside the 10-year p95 of ±95°. That is
the "at most about 5% by design" case, met once in 71 hours.

## 2. Reconciliations

- **13.4% vs 16.9%.** One full 71-hour run of `voi-sweep.mjs` with the old cone gives
  **762 / 5,703 = 13.4%**. The 16.9% (282 / 1,670) was `ensemble-check.js` 'heard prev' on every
  6th hour only. That sample has 1,670 true site-hours, not 5,703, and it happens to catch more of
  the 14 missing hours. **Keep 13.4% (full run). Retire 16.9%.** I did not re-run
  `ensemble-check.js` myself. The engineer changed it this round, and his full-hour figure should
  match 13.4% if it uses the same heard rule (previous hour, 15 min, shipped classes).
- **Prokino #506 vs #554.** The ranking code is now one function, so the split is in the inputs,
  not in the code:
  - `voi-sweep.mjs` hears the episode's stored 2 m/s and gives #506 with the old cone.
  - `story-hour.js` hears the clip's 4 kt = 2.06 m/s and gives #552–#554 with the old cone.
  - The speeds differ, so the member sets differ. In the 450–550 range the order is flat
    (thousands of sites with nearly equal shares), and small set changes move a rank by about 50.
  - After the fix: `voi-sweep` #476 (tri30), `story-hour.js` #538 (tri30, heard 0655 = 5 min,
    ±91.7°).

  **Recommendation: no rank on stage (as already decided). The ledger cites `story-hour.json`
  only.** Say "on the broadcast page for Charlois".

## 3. One home for the shared code (done, `src/lib/plume/voi.js`)

- `export { angleBetween } from './ensemble.js'`: one function.
- `HEARD_WEIGHTS = WEIGHT_SHAPES` (uniform, tri30, tri45). My extra tri20 and gauss10 are deleted:
  they never moved the result by more than a point, and the mentors dropped shape sweeps.
- `voi.js callOrder(hits, words, sites, w, peak)` now only turns bitsets into `{ votes, score,
  peak }` and calls **`ensemble.js callOrder(env, true)`**. The sort is the app's (score, then
  peak, then index). Sites with no weighted vote are left out, as before. In the app they stay on
  the list, ranked after. That cannot change the first 30, or any rank of a site with a weighted
  vote.
- `voi.test.js`: 7 tests pass. Two are new: one checks that the shapes and the angle are the app's
  own objects, and one checks that the bitset order equals `ensemble.js callOrder` on the same
  votes. `ensemble.test.js` passes too (26 together). svelte-check: 0 errors.
- `voi-sweep.mjs`: new `--heard-hour=0` flag, used only to rebuild the old cone for the before/after
  line. By default the script follows the app.
- **Still duplicated (the engineer's file, not mine):** `story-hour.js` sorts inline with the same
  comparator (score, peak, index) instead of calling `callOrder`. The results are equal by
  construction, but one call would make it true by code. Suggested for the engineer, two lines.

## 4. The 15-second proof beat: "we found our own bug"

**Numbers (all from `voi-sweep.mjs`, the two runs above, NOx ≥ 1, 71 stagnant hours):** 13.4% →
0.1% missed; 18% → 42% right calls.

**Script (about 45 words, about 15 s at a calm pace [assumed, not stopwatched]):**

> "At two in the morning we tested our own radio step honestly, with an hour-old wind. It
> dropped thirteen percent of the places the real plume reached. So the list now widens by how
> far the wind turned in ten years. Misses: 0.1 percent. And the calls still go from 18 to 42
> percent right."

**Slide (one line, two arrows):** `Missed: 13.4% → 0.1%  ·  Right calls: 18% → 42%` with the footer
"71 stagnant hours, Jan 2017, NOx ≥ 1 µg/m³ plume footprint; heard wind 1 h old; scored on the
hour's own weather; `voi-sweep.mjs`". The 0.1% is said with "at most about 5% by design".

Why it earns a place: no other team will show a bug in its own claim with a before/after from
the same script. It answers Mentor T's question ("is your heard wind self-scored?") before a
juror asks it. **[assumed: the jury values this. It is my judgement, not checked.]**

## 5. Ledger: stage numbers, each from one script and one run

| Number | Script, run | Stage |
| --- | --- | --- |
| direction is the best first input in **71 of 71** hours | `voi-sweep.mjs --classes=shipped` (04:16) | yes |
| **3.2×** (median; 2.91–3.29), silent 1,357 → E[dir] 424 | same run | yes ("about 3×") |
| right calls **18% → 42%** (silent U → heard tri30) | same run | **yes** (proof beat) |
| missed **13.4% → 0.1%** (762 → 6 of 5,703) | same script, `--heard-hour=0` and default | **yes** (proof beat) |
| heard uniform **35%** (weighting is what keeps 42%) | default run | backup |
| oracle **95%** (true direction and speed) | default run | yes (next-step slide) |
| story hour: list **1,357** silent, **1,357** heard, missed **0 of 208**, right calls tri30 **5** of 30, uniform 0 | `story-hour.js` (engineer's, the app path, clip 0655): I ran it with `--no-write`; the cached JSON must come from his write | backup; the cache is the source |

## 6. Critique (short, because the story is frozen)

1. **The radio no longer shortens the list at the story hour.** With the honest cone, heard 260° at
   08:00 gives 1,357 sites, the same as silent. Over the episode, the median is 1,326 of 1,357.
   Any slide, animation or line that shows the list shrinking after the radio (1,357 → 1,298) is
   now false. **What the radio changes is the order, not the list.** On stage: the broadcast page
   stays the same, and the phone page appears.
2. **At the story hour the phone page has 5 of 30 right** (and 0 of 30 without weights). The
   doubling is an episode claim (18 → 42%), never an hour claim. If a juror asks "and at your
   hour?", the answer is 5 of 30 against 0 silent, and the episode answer is the honest one.
3. **The heard state is slow.** `story-hour.js` took 445 s for 5 cases. The heard state is now
   4,872 weathers (it was 1,512). Live in the browser, the heard step will take much longer than
   the 5.6 s measured in round 3 **[assumed: I did not time the page]**. Wiring `story-hour.json`
   into `/smog` is now a must, not a nicety.
4. **Held misses 35** in Table 2's source are all from the episode's first 2 scored hours (01:00Z and
   02:00Z on 20 Jan), where no reading 3 h back exists (the script builds an empty held set). That is a script artefact, not a
   cone failure. Footnote it, or start the held column at hour 3.

**Where the jury would yawn:** a list that does not change. **The edge that beats ten teams:** the
proof beat in section 4. We are the team that caught its own number and shows the fix with one
script.

## 7. Alternatives (asked for by the role, held back by the mentors)

One twist, considered and **not** recommended: show the radio's value as the *list shrinking* by
using a fresher, in-hour reading (re-listen at 08:30 and re-triage the second half hour with a
±90°-at-30-min cone). It is not better. It adds a step and a number we cannot measure (no
sub-hour wind), and the story is frozen. **The current line plus the proof beat is better.**

## 8. Recommendation

1. Adopt the proof beat (section 4) and the five ledger numbers in section 5. Nothing else from me
   goes on a slide.
2. Retire: "31% uniform" (now 35%), 16.9%, 1,357 → 1,298 (the heard list is 1,357), and every
   Prokino rank.
3. Engineer: regenerate `story-hour.json` with `story-hour.js` (it writes; I ran `--no-write`
   only), and use `callOrder` in it. The panel should show the list unchanged and the phone page
   appearing.
4. Documenter: change the 18% → 42% and 0.1% rows in the ledger from "pending the cone fix" to
   "yes", source `voi-sweep.mjs` (app path, 04:16).

## Open questions for the mentors

1. J: with the list unchanged at the story hour, is the radio step still a beat, or should the
   proof beat (13.4 → 0.1, 18 → 42) take its stage time?
2. T: block bootstrap (6 h) gives 33–52% for the heard 42%. Is a 6-hour block the right length
   for this episode's autocorrelation, or should the slide carry only the point value plus "71
   correlated hours"?
3. T: the 120° turn at 13:00 local (the only miss) is a daytime hour (class C). Should the cone
   use the all-hours p95 by day, or keep the light-wind table?

## What I did not check

- `npm test` in full (only `voi.test.js` and `ensemble.test.js`, 26 pass) and svelte-check (0 errors,
  9 warnings not from my files). No build, no app, no page timing.
- `ensemble-check.js` after the engineer's change: not run by me.
- The bootstrap resamples hours. The 6-hour block bootstrap is my choice of block length, not
  fitted.
- The 15-second length of the script is a word count, not a stopwatch.
- The sub-hour truth sensitivity: not run.

## Table 2 · Backup slide: right calls in the first 30, NOx ≥ 1, 71 stagnant hours, app path

Pooled = right calls ÷ min(30, true list) summed over hours. 90% intervals over 5,000 resamples.
**The hours are correlated** (a stagnant episode, 4 days), so the block interval is the honest one.

| State | right / possible | pooled | 90% hour bootstrap | 90% 6-hour block bootstrap | per hour, median (p10–p90) of 30 |
| --- | --- | --- | --- | --- | --- |
| silent (uniform) | 349 / 1,926 | **18%** | 15–22% | 12–25% | 3 (0–14) |
| held 3 h | 434 / 1,926 | 23% | 18–27% | 15–30% | 5 (0–16) |
| **heard, 1 h old (tri30)** | 818 / 1,926 | **42%** | 36–50% | **33–52%** | 11 (0–29) |
| heard, no weights | 680 / 1,926 | 35% | 30–42% | 28–43% | 11 (0–20) |
| oracle (true direction and speed) | 1,828 / 1,926 | **95%** | 93–97% | 92–97% | 30 (11–30) |

Source: `voi-sweep.mjs --classes=shipped --json=…`. The intervals come from a throw-away reader of
that JSON (it only resamples the per-hour counts), seed fixed. N = 30 per caller **[assumed]**.

## Re-run

From `src/visualization`, with `.cache/plume/` present, about 6 min each on 12 threads:

```
node scripts/voi-sweep.mjs --classes=shipped                    # the app path (after)
node scripts/voi-sweep.mjs --classes=shipped --heard-hour=0     # the round-3 cone (before)
node scripts/story-hour.js NOx 1 --no-write                     # the story hour, ~7.5 min now
node --test src/lib/plume/voi.test.js src/lib/plume/ensemble.test.js
```
