# Round 6 · Wind engineer

**This round's one improvement: in the heard state the VOI line no longer gives a count.** After a
heard wind is confirmed, the line reads **"Most valuable missing input: a fresher wind direction
(last heard 5 min ago)."** The words "Knowing it would leave about N" now appear only in the held
and silent states. So the juror never sees "about 426" turn into "about 562" at the payoff. There
is one test for it. `npm run test:slow` passes (3 of 3). After this change **src/visualization is
frozen**: no further engine, cone, threshold or panel work from me.

## Mentor steering and what I did

| Steering | Done? |
| --- | --- |
| J + T + must-fix: hide or reword the heard-state VOI count, with a test | **Done.** Both: the count is hidden, and the input is reworded as "a fresher wind direction" (T's label). One `<p class="voi">` per state, in the same style. No cache, plan or layout change. |
| J: explain 426 → 562 in one sentence | **Done**, below |
| J + T + must-fix: run `npm run test:slow` once | **Done: 3 pass, 0 fail, 3 min 5 s** |
| T: give A and the documenter the heard cone's half-width and age | **Done**, below |
| J: one heard screenshot at about 150% zoom | **Not done.** My rules forbid starting a server (preview included). This belongs to step B. Whoever does the Wi-Fi-off run on `npm run preview` should take it at 150% zoom. |
| J: freeze src/visualization and record the commit | **Frozen from me.** I cannot commit. The frozen tree is HEAD `8ca856b` plus this round's 3 files. The freeze commit is the one the commit step makes after this round. |
| Drop list: no engine, cone, threshold, sweep or bootstrap work | Kept. No physics file was touched. |

**426 → 562 in one sentence:** the two counts average over different sets of weathers. 426 is
the held plan's average list per direction: 25 directions within ±127° of 310°, 5 speeds. 562 is
the heard plan's: 29 directions within ±92° of 260°, 7 speeds (0.5–4.1 m/s). So each heard
direction holds more weathers and points the plume at another part of the city. A heard wind
does not make the list worse. *(I read both plans' sets off `story-hour.json`. I did not measure
which of the two causes dominates.)*

**For A and the documenter (Q&A):** the heard cone is **±92° (91.7°) at 65 min**: a 5-min-old
broadcast, aged to the end of the hour. It covers 29 directions. The held cone at 3 h is ±127°
(126.7°, 25 directions). Both numbers come from `story-hour.json`.

## What I changed (all in src/visualization/src/lib/plume)

- `panel-text.js`: new `voiHeardName(name)` → "a fresher wind direction".
- `BlackoutPanel.svelte`: `{#if voi && blackout.heard}` shows the line without a count. `{:else if voi}` keeps the old line.
- `panel-text.test.js`: +1 test.

## How I checked it

- `npm test`: **91 pass, 0 fail** (was 90). New: `panel (round 6): the VOI count is hidden once a
  heard wind is confirmed, and reworded`. It checks the wording. It checks that "Knowing it would
  leave about" sits only in the not-heard branch, and that the heard branch reads no `voi.after`,
  `voi.now` or `expected`.
- `npx svelte-check --threshold error`: **0 errors**, 9 warnings (the same 9 as before).
- `npm run test:slow`: **3 pass, 0 fail, 184 s.** The held-cone change from round 5 is confirmed.
  The "inputs lost" line is still 422 → 422 → 458 → 1347. In the story hour the heard list is 1,357 (4,872 weathers), with no true NOx site missed. In the 07:00 hour, 0 sites are missed with the age-correct cone and 258 with the round-3 cone.
- **Not checked:** the new line in a browser (no server allowed); a build; projector readability at
  150%; the Wi-Fi-off run. `data/blackout/stage-checklist.md` shows as modified in the tree. It is
  not my file, and I did not touch it.

## What it means for the demo

At beat 3c the screen shows "List unchanged (1,357) · call order now weighted toward 260°", the
top 8, and a VOI line with no number. The only number left to compare is the list count, which
stays the same. The held screen (beat 3a) still shows "about 426 of 1,357". That is fine, as it is not
paired with anything on the heard screen.

## What I would do next

Nothing in the code: it is frozen. For step B (a person on `npm run preview`, Wi-Fi off): take the
heard screenshot at about 150% zoom. Check that the VOI line reads "a fresher wind direction" with
no number.
