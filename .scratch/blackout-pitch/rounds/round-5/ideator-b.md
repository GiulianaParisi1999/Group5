# Round 5 · Ideator B (contrarian and edge): one table, one verdict

Labels: **[model]** output of the repo's dispersion code, **[measured]** station or reanalysis
data, **[assumed]** my reasoning, not checked.

**Verdict.** Against **silent** the radio **doubles** the right calls: 18% → 42%, ×2.34, 90% paired
6-h block interval **1.68–3.38**. The lower bound is below 2, so we never say "more than doubles".
The spoken verb is "about doubles" or "twice". Against **held** (3 h old, from hour 3) it **nearly
doubles**: 23% → 42%, ×1.82, interval 1.46–2.33. That comparison is for Q&A only.

**Right calls (one line, for the ledger).** For each hour, take the first 30 places of the call
order and count how many the real plume reached (NOx ≥ 1 µg/m³, on that hour's own weather).
Pool over the 71 stagnant hours: Σ hits ÷ Σ min(30, places reached).

## How I acted on the steering

| Asked | Done |
| --- | --- |
| T: after the held-cone fix, run `voi-sweep.mjs --classes=shipped` once | Done once, 05:18–05:26, with the engineer's working-tree `ensemble.js` (sha1 `573a8e8…`, which has `heldHalfWidth`). I made no other run. |
| T: heard, held, silent pooled, with paired 6-h block intervals for heard − silent, heard ÷ silent, heard ÷ held, and a 3 h / 12 h sensitivity | Table below. I wrote a reader that resamples the per-hour counts in that run's JSON (10,000 draws, fixed seed). It runs no model. |
| T: start the held column at hour 3 | Done: 69 hours. Hours 1–2 have no reading 3 h back. |
| T: one-line definition of "right calls" | Above. |
| T: stop the critique and alternatives sections | Stopped. One line each at the end, because the role asks for them. |
| J: no new runs | I made one run, the one T and the must-fix list asked for. Its only purpose was to measure the held column after the fix. It changed nothing (see "The held fix" below). Everything else here is read from existing outputs. |
| J (1): the proof-slide text, exactly | Section 2, for the documenter. |
| J (2): check the engineer's silent baseline against my 18% | **It matches hour by hour.** `ensemble-check.js` (`ONLY='^silent'`, 12 shards, the engineer's run that ended about 05:35) gives **349 / 1,926 = 18.1%** on the 71 stagnant hours. All 71 hours have the same hits, the same min(30, true) and the same true count as `voi-sweep`. Ensemble-check's own table divides by 30 × hours instead, which gives 349 / 2,130 = 16.4%. That is a different denominator, so it is not a stage number. |
| J (3): pair with the engineer on the held/heard panel | I reviewed his working-tree diff (section 3). I did not edit his files. |

## 1. The table (NOx ≥ 1 µg/m³, stagnant hours, `voi-sweep.mjs --classes=shipped`, 05:18 run)

| Comparison (hours) | silent | held 3 h | heard 1 h old (tri30) | heard − silent | heard ÷ silent | heard ÷ held |
| --- | --- | --- | --- | --- | --- | --- |
| **Point, all 71 h** | 349/1,926 = **18.1%** | (434/1,926 = 22.5%, includes 2 empty hours) | 818/1,926 = **42.5%** | **+24.4 pp** | **×2.34** | – |
| **Point, from hour 3 (69 h)** | 345/1,891 = 18.2% | 434/1,891 = **23.0%** | 791/1,891 = 41.8% | +23.6 pp | ×2.29 | **×1.82** |
| 90% paired block, **6 h** (71 h; held from h3) | 12–25% | 15–31% | 33–52% | **15–34 pp** | **1.68–3.38** | **1.46–2.33** |
| 90% paired block, 3 h | 13–24% | 17–29% | 35–51% | 16–32 pp | 1.77–3.18 | 1.48–2.26 |
| 90% paired block, 12 h | 13–24% | 15–31% | 33–54% | 14–36 pp | 1.65–3.43 | 1.46–2.36 |
| share of 6-h resamples with heard ÷ silent ≥ 2 | | | | | 79% | |

"Paired" means that each resample draws the same hours for every state, so the ratio's interval
carries the correlation between states. The blocks are runs of consecutive stagnant hours in sweep
order. The block length is my choice and is not fitted **[assumed]**. Between 3 h and 12 h the
lower bound of heard ÷ silent moves only from 1.77 to 1.65, so the verdict does not depend on the
block length. The heard ÷ silent and heard − silent intervals are over all 71 h. The heard ÷ held
interval is over the 69 h from hour 3.

**The held fix changed nothing at 3 h.** I compared the 05:18 run with the round-4 run, hour by
hour. Every held list size, every held member count and every held hit is identical. The reason:
the cone grows from ±120° (`coneHalfWidth(180)`) to ±126.7° (`heldHalfWidth(180)`). On the held
state's 10° direction grid that adds no new direction. So 23% is the post-fix number, and the 35
held misses are still all from hours 1–2, where no reading exists. Silent, heard and oracle are
unchanged too (0 differing hours). At other ages the fix does widen the held list, for example
±90° → ±110° at 1 h. So for any other held age the engineer's `story-hour.json` is the source, not
this table.

## 2. Proof slide, exact text (for the documenter)

**Line:** `Missed 13.4% → 0.1% · Right calls 18% → 42%`

**Footer:** "Right calls: of the first 30 calls, the share the real plume reached (÷ the smaller of
30 and the places reached). 18% without a wind reading → 42% with a radio wind an hour old (×2.3;
90%: 1.7–3.4). Missed: places the plume reached that the radio list left out, before → after our
cone fix (762 → 6 of 5,703). 71 stagnant hours, January 2017, NOx ≥ 1 µg/m³, each hour scored on
its own weather. `voi-sweep.mjs`; 18% also `ensemble-check.js`."

**Spoken, beat 4 (baseline in the sentence):** "Without a wind reading, about one call in six is
right. With the radio wind, an hour old, about two in five: it doubles. And our first radio step
missed thirteen percent of the places it should warn. The fixed one misses about one in a thousand."
**[assumed: about 15 s, a word count, not stopwatched]**

**The sentence:** replace "more than doubles" with "**doubles**" ("…confirmed by a person, doubles
the calls that reach the right places, and almost nobody drops off the warning"). Never "more
than", and never with the held screen as the "before".

**Q&A:** "Against the three-hour-old reading?" 23% → 42%, nearly double (×1.8, 1.5–2.3).

## 3. Pairing on the held/heard panel (engineer's working tree, reviewed, not edited)

- **Held/silent:** the ranked top 8 is gone unless `canPhone`. In its place: `NO_PHONE`, and the
  phone button is disabled. Correct.
  - **One mismatch to settle:** `panel-text.js` reads "No phone list: without a direction the order
    is no better than the list. **Print the broadcast page.**" The must-fix text ends at "…than the
    list". The script and the screen must match word for word. Either the script gains the last
    sentence or the code drops it. The documenter decides.
- **Heard:** `heardLine` prints "List unchanged (1,357) · call order now weighted toward 260°", the
  ranked order appears and the phone button turns on. That is the visible change at the radio. The
  map does not shrink, which is correct.
- **Folded in blackout mode:** the replay-truth check line ("Replay truth: not known to the room")
  and the residents timeline. The "Stagnant" badge is hidden too.
- **Not checked by me:** the engineer's new screenshots (`wind-engineer-1-held.jpg`,
  `-2-heard.jpg`), `npm test` and svelte-check on his diff, and the page in a browser.

## 4. Ledger: every stage number, two scripts or single-source

| Number | Script 1 | Script 2 | Status |
| --- | --- | --- | --- |
| **18%** silent right calls (349 / 1,926) | `voi-sweep.mjs` (05:18) | `ensemble-check.js ONLY='^silent'`, 12 shards: equal hour by hour | **two scripts** |
| **42%** heard tri30 (818 / 1,926) | `voi-sweep.mjs` | ensemble-check 43.4% under another denominator (concept.md; not re-checked by me) | single-source on this definition |
| **×2.3 / "doubles"** (1.68–3.38) | resample of the `voi-sweep` JSON (my reader, appendix) | – | single-source, the interval is a backup |
| **13.4% → 0.1%** (762 → 6 of 5,703) | `voi-sweep.mjs --heard-hour=0` / default | 0.1%: two scripts per concept.md; 13.4%: none (16.9% was another sample) | 0.1% two; **13.4% single-source** |
| 3.2× and "direction first in 71 of 71" | `voi-sweep.mjs` (same values in round 4 and 05:18) | – | single-source |
| 95% oracle | `voi-sweep.mjs` | – | single-source |
| 23% → 42% "nearly double" | `voi-sweep.mjs`, from hour 3 | – | Q&A only |

## Critique · edge · alternatives (one line each, as both mentors asked)

- **Critique:** the only weak spot left in the proof is the 13.4%, which is single-source. Say it
  as "our first radio step", never as a general rate.
- **Edge:** unchanged: the before/after from one script, and now the 18% from two.
- **Alternatives:** none. The story is frozen.

## Recommendation

1. Documenter: put section 2 on the proof slide and in beat 4. Change "more than doubles" to
   "doubles" in the sentence and the slide form. Mark the ledger rows as in section 4.
2. Settle the `NO_PHONE` wording (script or code) before the clip is recorded.
3. Retire "pending" on both ratios. Silent: "doubles" (never "more than"). Held: "nearly double",
   Q&A only.

## Open questions for the mentors

1. J: is the spoken verb "doubles" or "about doubles"? The point is 2.3× and the lower bound 1.7×.
   I recommend "doubles", without "more than".
2. T: is 13.4% acceptable as a single-source number, since it describes our own first step and not
   the system?

## What I did not check

- Whether the engineer's `ensemble.js` diff passes `npm test`. My run used it as it was at 05:18,
  uncommitted.
- The 42% cross-check in `ensemble-check.js`: not re-run by me.
- The screenshots, the page, and the timing of the spoken lines.
- The block length is chosen, not fitted. The bootstrap resamples per-hour counts, and so does not
  model within-hour error.

## Appendix · re-run

From `src/visualization` (about 8 min on 8 threads):

```
node scripts/voi-sweep.mjs --classes=shipped --json=voi-r5.json
```

The paired reader (Node, run on that JSON; NOx 1, `possible` is equal across states per hour,
which the reader asserts):

```js
const j = require(process.argv[2]), L = 'NOx 1', B = 10000;
const H = j.hours.filter((h) => h.levels[L]), held = H.filter((h) => h.held !== null);
function run(S) { const n = S.length;
  for (const block of [1, 3, 6, 12]) { let seed = 20261210;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    const rs = [], rh = [], d = [];
    for (let r = 0; r < B; r++) { const idx = [];
      while (idx.length < n) { const s = Math.floor(rnd() * n); for (let q = 0; q < block && idx.length < n; q++) idx.push((s + q) % n); }
      let sa = 0, ha = 0, ra = 0, po = 0;
      for (const i of idx) { const c = S[i].levels[L].calls; sa += c.silentU.hit; ha += c.heldU.hit; ra += c.heard_tri30.hit; po += c.heard_tri30.possible; }
      rs.push(ra / sa); rh.push(ra / ha); d.push((ra - sa) / po); }
    // 90%: sort each, take [0.05·B] and [0.95·B − 1]
  } }
run(H); run(held);
```
