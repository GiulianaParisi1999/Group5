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
remote host. **Not checked:** the deck served with Wi-Fi off, `vite preview` serving this `dist/`,
a reload, the PDF export (`slidev export` needs `playwright-chromium`, a download, not installed),
any timing by a person.

## Before going on stage (online first, then offline)

1. **Online, once (B0).** In `src/slides/pitch`: `npm install && npm run build` (→ `dist/`), then
   `npm run export` (→ `slides-export.pdf`; installs or asks for `playwright-chromium` online
   **[assumed from Slidev docs]**). Open the PDF in Preview, check all 9 slides, copy it to a USB
   stick. In `src/visualization`: `npm run build`.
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
8. **Fallbacks ready:** the PDF open in Preview (zero-server fallback for the deck); slide 3 shows
   the two placeholder screenshots; backup slide 6 has the transcript.

## Click by click

Timings are estimates (machine read about 103 wpm, switch times **[assumed]**); no person has
timed this.

| Time | Screen | [D] does | [H] does | If it fails |
| --- | --- | --- | --- | --- |
| 0:00–0:33 | Slide 1 | Nothing until the last word, then → | — | Deck blank: open the PDF in Preview and go on. |
| 0:33–0:54 | Slide 2 | On "…about three times.": → to slide 3, then switch to tab 2 (**switch 1**) | — | Tab 2 blank or wrong hour: stay on slide 3; the presenter talks over the screenshots. |
| 0:54–1:32 | `/smog`, held (3a) | Nothing. Presenter points at and reads "No phone list: …" | On "by neighbourhood.": hold up **sheet 1** | Panel text missing: left screenshot on slide 3; still hold up sheet 1. |
| 1:32–2:03 | `/smog` (3b) | Click the transcript box. **Type** `Wind to niner 0 degrees, 4 knots` (never paste). Click **Read wind**. Panel: "Direction unclear (heard 'to 90'): not used. Type it or listen again." **Clear the box.** With step A: play the clip. | — | Typing slip gives "No direction in …": presenter says "The page says: not used." and goes on. Clip will not play: use the pasted text, say "the broadcast's text, prepared earlier". App down: backup slide 6. |
| 2:03–2:58 | `/smog`, heard (3c) | **⌘V**, **Read wind**, check 260° / 4 kt, **confirm**. Badge "heard, 5 min"; top 8 shows. Scroll once to **Print phone page**. Presenter reads "List unchanged (1,357) · call order now weighted toward 260°." | On "in every state.": hold up **sheet 2** | Paste gives a refusal: clear, type `Wind 260 degrees, 4 knots`, Read wind (say nothing about the radio having been transcribed here; `parseAtis` gives 260°, 4 kt for this string in node, checked by the documenter; in the browser, and the badge's age without a broadcast time, not checked). No heard state: right screenshot on slide 3; still hold up sheet 2. |
| 2:58–3:16 | → Slide 4 | Switch to tab 1 (**switch 2**), → to slide 4 | — | Already on the deck: just → to slide 4. |
| 3:16–4:03 | Slide 4 | On "…does not measure air.": → | Hand **sheet 2** to a juror | — |
| 4:03–4:48 | Slide 5 | Nothing. Cut 2 (the 95% line) only if step C was at or under 4:15. | — | Over time: drop cut 2, go straight to the sentence. |
| 4:48–5:00 | Slide 5 | Spare 12 s | — | — |

## After the pitch (Q&A)

- Backup slides: 6 transcript · 7 proof table with intervals · 8 credits · 9 blackout mode in five
  answers. Jump: press `G`, type the number, Enter (or the URL hash `#/7`).
- Prepared answers are in the speaker notes of slides 7 and 9 and in
  `.scratch/blackout-pitch/concept.md` ("Q&A ready").
- If a juror asks to see the page offline: the second tab is still on `/smog`, served from
  127.0.0.1.

## If everything fails

Present from the PDF (USB stick or Preview) and the two printed sheets. The demo becomes slide 3's
screenshots (labelled placeholders) and backup slide 6. Say "this is a recording of the page, not
the live page".
