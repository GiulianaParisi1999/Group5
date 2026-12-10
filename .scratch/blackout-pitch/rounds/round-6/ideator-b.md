# Round 6 · Ideator B: backup slide, three Q&A lines, handover

No runs, no analysis, no new numbers. Every number below is already ledger-"yes" in
`concept.md` (round 5 table, 05:18 `voi-sweep.mjs` run).

## How I acted on the steering

| Asked | Done |
| --- | --- |
| J: the exact backup slide (6-h row, one line on "paired") | Section 1. |
| J: three hardest proof questions, answers ≤ 15 s | Section 2. Word counts, not stopwatched **[assumed: about 2.5 words/s]**. |
| T: correct the 13.4% ledger row | Section 3: two scripts (762 / 5,703 in `voi-sweep.mjs` and `ensemble-check.js`, round 4). My round-5 "single-source" row is retired. |
| T: one footer string with "about doubles (×2.3; 90%: 1.7–3.4)" | Section 3, line 2. |
| Both: stop runs, intervals, critique | Stopped. Critique, edge and alternatives: none this round; the story is frozen. |

## 1. Backup slide (exact text, for the documenter)

**Title:** Right calls in the first 30, with intervals

| | without a wind reading | 3-h-old reading | radio wind, 1 h old | radio ÷ none |
| --- | --- | --- | --- | --- |
| point | 18% (349 / 1,926) | 23% (434 / 1,891) | 42% (818 / 1,926) | ×2.3 |
| 90%, 6-h blocks | 12–25% | 15–31% | 33–52% | 1.7–3.4 |

**Line under the table:** "Paired: every resample draws the same hours for all three columns,
so the ratio's interval keeps their link. 10,000 resamples of 6-hour blocks; 3 h and 12 h give a
lower bound of 1.77 and 1.65."

**Footer:** "71 stagnant hours, January 2017 · NOx ≥ 1 µg/m³ · 3-h column from hour 3 (69 h) ·
`voi-sweep.mjs`; 18% also `ensemble-check.js`."

No ×1.82 column on the slide (held ÷ heard stays a spoken Q&A answer, per J).

## 2. The three hardest proof questions (≤ 15 s each)

1. **"Is 42% good?"**
   "It is not the ceiling. Without a reading, one call in six is right; with the radio, two in
   five; with the exact wind, ninety-five percent. The gap to ninety-five is what a fresher
   reading buys." (≈ 38 words, ≈ 15 s)

2. **"Why only January 2017?"**
   "It is the stagnant episode we have hour by hour, with weather and measurements. One episode,
   about four days, so we show an interval, not a point. The wind cone itself comes from ten years
   of KNMI and holds on 2023. The drill is the next test." (≈ 48 words; trim to the first two
   sentences if the clock is short)

3. **"What if the radio is wrong?"**
   "Two guards. A misheard direction is refused, you saw it. A heard one is never trusted
   exactly: it is aged, about ninety degrees each side, and only reorders the calls. The warning
   list does not shrink." (≈ 38 words, ≈ 15 s)

Sources: 95% oracle, 18% and 42% in the ledger; "holds on 2023" is the 94.6–98.1% out-of-sample
row (backup); ±92° heard cone and the refusal are in Proof. Nothing new.

## 3. Five-line handover (T)

1. **Ledger row:** `13.4% → 0.1% (762 → 6 of 5,703) · two scripts: voi-sweep.mjs and ensemble-check.js (round-4 cross-check)` — replaces my "13.4% single-source".
2. **Footer string:** "Right calls in the first 30: 18% without a wind reading → 42% with a radio wind an hour old, about doubles (×2.3; 90%: 1.7–3.4). 71 stagnant hours, January 2017, NOx ≥ 1 µg/m³."
3. **Verb:** "about doubles" spoken and in slide 5; "×2.3" on slide 4; never "more than", never held as the "before".
4. **Held "one in four"** (23.0%, 434 / 1,891): ledger yes; "nearly double" (×1.8) Q&A only.
5. **Not on any slide:** ensemble-check's 16.4% (÷ 30 × hours) and ×1.82 in the table.

## Recommendation

Documenter: put section 1 on the backup slide and section 2 in the Q&A list; apply section 3
to the ledger and slide 4. I have nothing to add to the concept.

## Open questions for the mentors

1. J: Q2 runs about 18 s in full. Keep the 2023 sentence (it answers "is it overfitted?") or cut
   to two sentences?

## What I did not check

- The spoken times: word counts only, not a stopwatch.
- Whether `concept.md` lines 54 and 307 still say "more than doubles": by my grep "more than doubles" survives only as history and rules (lines 63, 74, 294, 329), and line 54 says
  "about doubles"; I did not edit `concept.md` (not my file).
- That the pitch deck in `src/slides/pitch/` exists yet: the folder holds only `ideation` when I
  looked.
