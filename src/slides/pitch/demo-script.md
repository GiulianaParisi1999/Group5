# Demo script · Group 5 final pitch (five minutes, offline)

The click-by-click run of the live demo, with what to do when a step fails. The spoken lines are
in the speaker notes of `slides.md` (Ideator A's final script, round 7–8); this file is for the
**laptop driver [D]** and the **sheet holder [H]**. The full commands and the results table are in
`data/blackout/stage-checklist.md` (steps A, B, D, C).

Roles (write the names; blank until a person does): presenter ______ · laptop driver ______ (did
step B) · sheet holder ______ (did step D).

Honesty rules on stage:

- Say "This laptop has no Wi-Fi" only if a person did step B (one run with Wi-Fi physically off).
  Otherwise: "This page is served from this laptop's own address."
- Say "printed from this build" only after step D. Say a timing only after step C.
- No clip and no word "listen" without step A.

What was checked by the documenter (final step): `npm install` and `npx slidev build` in
`src/slides/pitch` passed online on the team laptop; the built `dist/index.html` references no
remote host. After both mentors' final fixes the documenter rebuilt it with `npx slidev build`
(06:21, built, no reinstall); a grep of `dist/` for URLs finds only library strings (w3.org,
github.com, sli.dev, vuejs.org, plantuml.com), whether any is fetched at run time not checked.
**Not checked:** the deck served with Wi-Fi off, `vite preview` serving this `dist/`,
a reload, the PDF export (`slidev export` needs `playwright-chromium`, a download, not installed),
any timing by a person.

## Before going on stage (online first, then offline)

**NAMES FIRST: four owner slots** (A, B, D, C in `concept.md` and `data/blackout/stage-checklist.md`)
and the three stage roles above: seven names. Then A → B → D → C before any run-through. None of
these steps is done at the time of writing.

1. **Online, once (B0).** `dist/` is already built: do not reinstall. Online: `npm run export`
   only, in `src/slides/pitch` (→ `slides-export.pdf`; needs `playwright-chromium`, a download
   **[assumed from Slidev docs]**); if a reinstall is unavoidable, `npm ci` (uses the lockfile).
   Open the PDF in Preview, check all 9 slides, copy it to a USB stick. In `src/visualization`:
   `npm run build`.
2. **Serve the app** (`src/visualization`): `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`.
   `curl -sI` the worker `.mjs`: must be `text/javascript`.
3. **Serve the deck** (repo root, B12):
   `src/visualization/node_modules/.bin/vite preview src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort`.
   Open `http://127.0.0.1:4174/#/1`. The deck has no `vite.config.*` and uses hash routing.
4. **Wi-Fi off**, visibly, only if step B was done by a person.
5. **Tab 1:** the deck on slide 1. **Tab 2:** `http://127.0.0.1:4173/smog`. In `/smog`: move the
   clock to 05:00 ("Inputs go silent at this hour"), then to the **08:00 hour** (cached, held 3 h).
   Browser zoom as written in step B (about 150%). **Stay on this hour.** Switch tabs once to test.
6. **Clipboard:** with step A, the teammate clip's transcript (`atis-clip.sh run` copied it); copy
   nothing else afterwards. Without step A: `pbcopy < data/blackout/atis-pitch-260.txt`.
7. **Paper:** sheet 1 (broadcast page by wijk, held state) and sheet 2 (phone page, heard state),
   both printed in step D. [H] holds them in that order.
8. **Step B11 (screenshots).** During step B, save both a **held** and a **heard** screenshot of
   `/smog` at stage zoom. Then copy them over `src/slides/pitch/public/placeholder-held.jpg` and
   `public/placeholder-heard.jpg` (they must be JPEGs; e.g. `sips -s format jpeg in.png --out
   public/placeholder-heard.jpg`, **[not checked]**), change the two slide-3 captions to drop
   "earlier build", and rebuild `dist/` (`npm run build` in `src/slides/pitch`). Or keep the
   earlier-build screenshots: their captions already say "screenshot, earlier build".
9. **Fallbacks ready:** the PDF open in Preview (zero-server fallback for the deck); slide 3 shows
   the two screenshots; backup slide 6 has the transcript.

## Click by click

Timings are **estimates, not timed** (machine read about 103 wpm; word counts at 103 wpm for the
beats changed in the final step; switch times **[assumed]** 10 s + 8 s); no person has timed this.
Total about **4:15 without cut 2** (about 4:23 with it). Before the final fixes the estimate was
4:48 with cut 2, and 4:48 − 8 s = 4:40 without it: over the 4:15 limit. Cutting the cone-miss
passage and the end of the closing sentence brought it to about 4:15, with no margin.

| Time | Screen | [D] does | [H] does | If it fails |
| --- | --- | --- | --- | --- |
| 0:00–0:33 | Slide 1 | Nothing until the last word, then → | — | Deck blank: open the PDF in Preview and go on. |
| 0:33–0:54 | Slide 2 | On "…about three times.": → to slide 3, then switch to tab 2 (**switch 1**) | — | Tab 2 blank or wrong hour: stay on slide 3; the presenter talks over the screenshots. |
| 0:54–1:32 | `/smog`, held (3a) | Nothing. Presenter points at and reads "No phone list: …" | On "by neighbourhood.": hold up **sheet 1** | Panel text missing: left screenshot on slide 3; still hold up sheet 1. |
| 1:32–2:03 | `/smog` (3b) | Click the transcript box. **Type** `Wind to niner 0 degrees, 4 knots` (never paste). Click **Read wind**. Panel: "Direction unclear (heard 'to 90'): not used. Type it or listen again." **Clear the box.** With step A: play the clip. | — | Typing slip gives "No direction in …": presenter says "The page says: not used." and goes on. Clip will not play: use the pasted text, say "the broadcast's text, prepared earlier". App down: backup slide 6. |
| 2:03–2:58 | `/smog`, heard (3c) | **⌘V**, **Read wind**, check 260° / 4 kt, **confirm**. Badge "heard, 5 min"; top 8 shows. Scroll once to **Print phone page**. Presenter reads "List unchanged (1,357) · call order now weighted toward 260°." | On "in every state.": hold up **sheet 2** | Paste gives a refusal: clear, type `Wind 260 degrees, 4 knots`, Read wind (say nothing about the radio having been transcribed here; `parseAtis` gives 260°, 4 kt for this string in node, checked by the documenter; in the browser, and the badge's age without a broadcast time, not checked). No heard state: right screenshot on slide 3; still hold up sheet 2. |
| 2:58–3:16 | → Slide 4 | Switch to tab 1 (**switch 2**), → to slide 4 | — | Already on the deck: just → to slide 4. |
| 3:16–3:43 | Slide 4 | On "…does not measure air.": → | Hand **sheet 2** to a juror | — |
| 3:43–4:15 | Slide 5 | Nothing. Cut 2 (the 95% line) is dropped by default; spoken only if step C (read with it) was at or under 4:15. Lap at "…reach the right places." | — | Over time: go straight to the sentence. |
| 4:15–5:00 | Slide 5 | Spare about 45 s to 5:00 (estimate) | — | — |

**Pre-agreed cuts** (decided from the step-C stopwatch, never on stage; seconds are word-count
estimates at about 103 wpm):

1. Step C over 4:15 → cut 2 not spoken (about −8 s).
2. Still over 4:15 without cut 2 → **cut 3**, slide 4: drop "with the three-hour-old reading, one
   in four;" (about −4 s); and **cut 4**, 3a: drop "It names what it misses most: the wind
   direction." (the VOI line is on screen; about −5 s).
3. **Hard rule:** still over 4:15 after cuts 2 to 4 → shorten slide 1 to its first and last
   sentences (about −22 s).

## After the pitch (Q&A)

- Backup slides: 6 transcript · 7 proof table with intervals · 8 credits · 9 blackout mode in five
  answers. Jump: press `G`, type the number, Enter (or the URL hash `#/7`).
- Prepared answers are in the speaker notes of slides 7 and 9 (including "Right according to
  what?", "Why the airport radio, not a wind vane on the roof?" and the cone misses, 13.4% → 0.1%)
  and in
  `.scratch/blackout-pitch/concept.md` ("Q&A ready").
- If a juror asks to see the page offline: the second tab is still on `/smog`, served from
  127.0.0.1.

## If everything fails

Present from the PDF (USB stick or Preview) and the two printed sheets. The demo becomes slide 3's
screenshots (captioned "screenshot, earlier build") and backup slide 6. Say "this is a recording of the page, not
the live page".
