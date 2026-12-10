# Round 3 · Log

Documenter. Commits: participants `ef81ae0`, mentors `07d719e`. Sources: the six files in this
folder and the two screenshots. I ran no model, test, build or server. I checked four things
myself, read-only:

- `data/plume/story-hour.json` exists (35 kB). Its cases give list 1,357 (silent), 1,357 (held),
  **1,298 (heard 260°)** and 1,300 (heard270, circular). Missed 0 in each. True list 208 (88
  schools, 106 day nurseries, 12 care homes, 2 hospitals). Prokino (site 713) is in the true list.
- `SmogControls.svelte` lines 82–86 print the replay's direction, lid and class with no blackout
  condition. This confirms both mentors' "true wind on screen" finding.
- No `.svelte` file reads `story-hour`, and no file under `src/visualization/src` has
  `@media print`. This confirms "cache not wired" and "no print".
- `data/blackout/` holds `cbs-wijken-2024.geojson` (220,305 bytes), `site-wijk.json` and
  `atis-pitch-260.txt`. No teammate recording is there.

I quote every other number from the file named next to it.

## What each participant did

| Who | Brought (short) | What the mentors found |
| --- | --- | --- |
| **Wind engineer** | **Tile-free map on `/smog`** (`offline-style.js`): background plus CBS wijk outlines, no tiles, glyphs or sprite. **Served dry run** of `build/` on 127.0.0.1: **51 requests, all to localhost**. The first try had a blank map, because the server sent MapLibre's `.mjs` worker as `octet-stream`. Timings: held step **9.0 s**, heard step **5.6 s**. Two screenshots. **Parser fix**: the scout's 6 cases are now tests, and "to niner 0" gives null. **Class bands** by solar elevation: 0 misses on 87,696 KNMI hours, C–F at the story hour. **Weighted votes** (uniform, tri30, tri45, **assumed**). **`story-hour.js`** → `data/plume/story-hour.json`. Slow tests split off: `npm test` **81 pass in 1.9 s**. **Two bad results, reported as such:** (a) story hour, heard 260° vs true 270°: **3 of 30 right (uniform), 5 of 30 (weighted)**, Prokino **#552–#554**; (b) episode, every 6th hour, heard = the previous hour: the ±20° cone **misses 16.9%** of true NOx site-hours. | Both re-ran `npm test`: 81/0 in 1.3–1.4 s. Wi-Fi was never physically off. The cache is not wired into the page. No print, no VOI line. **The panel header still shows the true 270°, class E and lid** next to the "unknown" badges (heard screenshot). |
| **Ideator B** | **`voi-sweep.mjs`** and **`lib/plume/voi.js`** (6 tests). Non-self-scored: heard = the previous hour's wind, scored on the hour's own weather, 71 stagnant hours. **Direction first in 71 of 71 hours at all seven levels.** Its value rises with the level: NOx 3.20× → 6.15×, PM10 5.79× → 12.77×. **Stage level fixed by a rule written before the sweep** (highest level whose median true list fills 30 calls): **NOx ≥ 1**. Story hour: **3 (uniform) / 5 (any shape) of 30**. Episode right calls: **silent 18% → heard 42–43%** (bootstrap 35–50%); oracle 95%. The ±20° heard cone misses **762 of 5,703 = 13.4%**, worst at 07:00 local (258 sites). **Mechanic:** widen the list (age-correct cone, `--age=60`: **6 of 5,703 = 0.1%**) and weight the order (42% kept; uniform falls to 31%). | Both: the most valuable work of the round. It runs in a script, not yet in the app. Two numbers exist for one thing: 13.4% (B, 71 h) vs 16.9% (engineer, stride 6), and Prokino #506 (B) vs #552–#554 (engineer). |
| **Data scout** | **Direction × speed climatology** by month × UTC hour in `blackout-store.json` (+138 kB, now 235 kB). It matches `voi.mjs` in **288 of 288** cells. **CBS wijk outlines**, 211 wijken, 215 kB, and **`site-wijk.json`** (1,369 of 1,369 sites in a wijk; Prokino → WK059915 Charlois). **KNMI DD = the mean of the last 10 minutes of the hour**, from KNMI's own header, so HH 7's 260° is 06:50–07:00 UT. **Clip tooling** `atis-clip.sh` (record, then run with the network denied). Four synthetic dry runs gave 260° / 4 kt in 1.35–1.45 s. **No teammate recording exists.** DCMR is reachable 24/7 (2024 peer review). Staffing per shift was not found. | Both: delivered what was asked, and rightly did not open the microphone without a person present. The clip is a human task. Catalogue work stops. |
| **Ideator A** | Script rewritten around right calls: 260° / 4 kt at 07:45, "the page refuses, then ranks", **two sheets** as the demo moment. Q&A lines 1–8. Timed by a machine voice at about 103 wpm: **4:13**, or 4:09 with the replacement beats. **Not a human stopwatch.** She ran `story-hour.js` herself and found it **fails her own bars** (R1 ≥ 27, R1 − R0 ≥ 10). She proposed a replacement beat 3d and a new ending: "…asks for it, and never pretends to know more than it heard." | Both: honest. Beat 4 ("never dropped a site … more than ten thousand site-hours") and 3d ("cone closes to forty degrees") are now false and must go. J: one script from now on, no more alternatives and bars. |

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
| **3** | **J** | **7** | **8** | **5** | **7** | **6** | **7** | **5** | **45** | **0.27** |
| **3** | **T** | **7** | **7** | **5** | **7** | **6** | **7** | **4** | **43** | **0.27** |

**Trend.**

- **Confidence** is flat for T (0.27) and up 0.02 for J (0.25 → 0.27).
- **Rose:**
  - **Insight**: J 8, T 7, from the 71/71 hours, the rising factor and the rule-chosen level.
  - **Blackout**: 7 for both, from the tile-free map and the localhost-only requests.
  - **Next step**: T 6, from the oracle gap (42% → 95%).
- **Fell:** T's **solution** score, 6 → 5. The climax and the sentence died.
- **Demo readiness** is J 5 (up, for the offline map only) and T 4 (still stuck).
- **J's ceiling:** demo readiness cannot pass 6 without the three human tasks.

## Decisions taken this round

Where both mentors agree, I record it as the team's working line. Where they differ, I say so.

1. **The climax at the story hour is dropped.** With 260° heard and the 270° hour as truth, the
   phone page gets 3–5 of 30 right, which is chance level (about 4.8, Mentor T). **"The right
   thirty", 26 of 30 and 80% are retired** as self-scored.
2. **New spine (both):** an AI that knows **which number it is missing, how old its copy is, and
   when to refuse to rank.**
   - Silent: it refuses and prints the broadcast page.
   - Heard: a person confirms, and it ranks, stamped with the reading's age.
   - Proof is over the episode: right calls **18% → 42%**, and **nobody dropped** after the cone fix.

   The wow moment is the **live offline radio chain with Wi-Fi visibly off** (Mentor J).
3. **Mechanic: widen the list, weight the order** (both; T answers B's Q2 with yes). The list is
   the union over the heard reading's cone **aged to the end of the triaged hour**,
   `coneHalfWidth(ageMin + 60)`, about ±90–95°. The order is votes weighted toward the heard
   value; any shape will do, and tri30 is the default. The weighting is needed: without it the
   wide cone gives 31% right calls.
   - **Test:** the 07:00-local hour (truth 260°, heard 310°) misses 0 at NOx ≥ 1.
   - **Claim after the fix:** "0.1% in this episode, at most about 5% by design". Never "never".
4. **"A heard wind never dropped a site", "0 of 10,778" and "warns wider, never less" as a
   general rule are retired** until the cone fix is in the app and checked. The ±20° cone missed
   13.4% (B) or 16.9% (engineer).
5. **Insight frozen:**
   - The direction is the most valuable first input in **71 of 71 hours at every swept level**.
   - It is worth **about 3×** at NOx ≥ 1, and more at higher levels.
   - NOx ≥ 1 is the stage level, **by a rule stated before the sweep**.
   - NOx 5/10/20 and PM10 are not stage levels.
6. **Sentence:** Mentor J's round-3 sentence (see `concept.md`). "Nobody drops off the warning"
   may stand only if the app's own check gives ≤ 0.1%. Otherwise say "6 in 5,703".
7. **Hour and persona kept** (both). Prokino is **"on the broadcast page for Charlois, in every
   state"**. No rank for her is ever spoken, and "her nursery is on the sheet" is retired.
8. **Phone page after the radio is kept** (J, answering A's Q5). It is stamped with the reading's
   age and "N = 30 per caller (assumed)". On stage, quote the weighted figure with "weighting
   assumed".
   - Silent state: the broadcast page only.
   - "A page that ranked anyway would have had 0 of 30" is allowed if it is labelled "not
     printed, scored afterwards".
9. **Hide the replay truth in blackout mode** (both, must fix). The header's wind, class and lid
   go. The right-hand column is hidden or labelled "replay truth: not known to the room".
10. **The list cone on screen goes ±120° → about ±95°, not to "forty degrees"** (T). The ±20° is
    where the weights peak, not what the page warns on. "The cone closes to forty degrees" is
    retired.
11. **Clip clock — the mentors differ.**
    - Mentor T: move the clip to **time 0655, operator at 07:55**. KNMI's 260° is the
      06:50–07:00 UT mean, so a 0645 broadcast cannot contain it.
    - Mentor J did not rule on it. His Q&A line for Ideator A keeps 07:45 and calls the 260° "the
      07:50–08:00 mean, five minutes after the broadcast".
    - **Working line: 0655 / 07:55**, because the clip is not recorded yet and the change costs
      one word. Mentor J to confirm in round 4.
12. **One home for shared code** (T): `voi.js` imports `angleBetween`, the weight shapes and
    `callOrder` from `ensemble.js`. The stage then cites one rank and one R.
13. **"Re-listen before each batch of calls"** is accepted as an **[assumed]** operating rule
    (both). No number goes on a 15-minute-old reading: we hold no sub-hour wind.
14. **Class B around midday on 22 and 24 Jan is expected** (T); no re-class is needed. **ATIS
    cloud is not parsed.**
15. **Story freeze** (both): no new persona, channel, input, threshold, twist or story hour. J
    says after round 4; T says this round. The data scout's catalogue work stops.
16. **Next-step line** (T, J): the page already knows the one number it needs. The next step is
    a fresher source of it, such as a port mast. The oracle is 95%, against 42% for an hour-old
    heard wind.
17. **Human-only tasks, raised tonight** (both). No agent can do these:
    - record the clip;
    - one run with Wi-Fi physically off on the stage laptop, with the real server serving `.mjs`
      as JavaScript;
    - one human stopwatch read of the final script.

## Steering for round 4

| Who | Do (in this order) | Stop | Expected |
| --- | --- | --- | --- |
| **Wind engineer** | (1) Age-correct heard cone for the list, order weighted toward the heard value, 10° grid outside ±45°, the 07:00-local test. Re-run **all 71 h** of `ensemble-check.js` 'heard prev' and `story-hour.js` from the app's code path. Regenerate the cache. (2) Hide the header's wind, class and lid in blackout mode; label or hide the replay-truth column. (3) Wire `story-hour.json` into `/smog` (no 9.0 s / 5.6 s waits). (4) "Most valuable missing input: wind direction (last heard N min ago)" via `voi.js`, cache allowed if labelled. (5) Print CSS, a button enabled only after a heard or measured wind, the silent broadcast page by wijk (`site-wijk.json`), the phone page with the age and N. (6) One screenshot per demo state (silent, radio, heard, ranked). (7) One home for the shared code, with Ideator B. | New physics, new inputs, cloud parsing | Four screenshots; one table the slides copy; `npm test` fast and green |
| **Ideator B** | Pair with the engineer until the app's cone fix reproduces your `--age=60` row (0.1% misses, 42% weighted). Reconcile 13.4% vs 16.9% and #506 vs #554 (or retire one). Write the "we found our own bug" proof paragraph with its numbers and one script | New sweeps, levels, shapes, alternatives; the mean-concentration order | The stage numbers in one table: one script, one run each |
| **Data scout** | A two-minute checklist for the person at the laptop: record the clip at 0655 / 07:55 if J agrees, run it offline, Wi-Fi off, serve `build/` with the chosen server (check `.mjs`), open `/smog`, stopwatch. Make sure the team raises it before the final. A transcript-fallback slide | Catalogue rows | The clip's length and offline time, or an honest "not recorded" |
| **Ideator A** | **One** script on the new spine: silent and refusing → heard, confirmed, aged → episode proof (ledger numbers only) → DCMR drill → the sentence. Prokino "on the broadcast page for Charlois". Delete beat 4's "never dropped … ten thousand site-hours" and 3d's "forty degrees". Add the Q&A lines "and at your own hour?" (five of thirty, the first five) and the KNMI 10-minute line | Alternative scripts, bars, slots | One script and one time table, under 4:15 on a **human** stopwatch, or a clear note that no human has read it |
| **Documenter** | Keep the ledger with no dead number in use. Turn the five-slide skeleton into `src/slides/pitch/` with ledger-"yes" numbers only, each linked to its script | Long per-file summaries | A pitch, not a plan, for round 5 |

## Observations by the documenter (not decided)

- **Pitch-deck skeleton location.** Mentor T asked for it in `src/slides/pitch/` this round. This
  documentation step was limited to three files (log, `concept.md`, the ideation deck). So the
  skeleton is in `concept.md` ("Pitch deck skeleton") and moves to `src/slides/pitch/` next round.
- **Prokino's rank has four values in the files:** #506 (B, tri30), #476–#552 (B's prose), #552
  uniform and #554 tri30 (engineer, `story-hour.json`), and #554 in T's review. All are far off
  the 30-call page, and no rank is said on stage, so this only matters for the single-source
  rule.
- **The visible change on the map shrinks.** After the cone fix, the list cone goes from ±120° to
  about ±95°, and the list stays near its silent size (B: heard median 1,343 of 1,357 over the
  episode). The demo's visible change is then the badge, the age, the refusal turning into a
  phone page, and the eastward fan of the weights. It is not a closing cone. Ideator A's beat 3a
  ("two hundred and forty degrees wide") still holds for the silent step.
- **Cone age with the 0655 clip.** The broadcast is then about 5 min old at the start of the hour,
  so the list cone uses about 65 min (`coneHalfWidth(5 + 60)`). B's `--age=60` row is the nearest
  run. The re-run should state which age it used.

## Not checked by the documenter

The app, any build or served page, the tests, svelte-check, `story-hour.js` (I only read its
JSON), `voi-sweep.mjs`, `ensemble-check.js`, `class-check.js`, `climatology-check.js`, the
sandbox runs, the PDOK download, the DCMR peer-review PDF, and the contents of the two
screenshots beyond what the mentors describe.
