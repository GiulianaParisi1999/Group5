# Stage checklist: four human steps (one page)

**For the person at the stage laptop. An agent cannot do these.** Do them before 06:10; if not
done tonight, they are the **first task tomorrow**, before the run-through. Fill in the table
at the bottom. Without step B, nobody says "Wi-Fi is off" on stage.

Owners: A clip ______ · B Wi-Fi-off run ______ · D print ______ · C stopwatch ______
Order: **A → B → D → C.** Between A3 and B5, copy nothing (the clipboard holds the transcript).

## A. Record the 260° clip (3 min; the reader agrees their voice is played, labelled "read by a team member, not a real broadcast")

1. Repo root: `sh src/visualization/scripts/atis-clip.sh record 40`. macOS asks for the
   microphone: **the person clicks Allow**. Read the printed text calmly in about 25 s.
2. `sh src/visualization/scripts/atis-clip.sh run`. Pass: `"dirDeg": 260`, `"speedKt": 4`,
   `failed, as it should`, and the last line `transcript copied to the clipboard`.
   Wrong or `null` direction: record again, slower.
3. Clip length: `ffprobe -v error -show_entries format=duration -of csv=p=0 data/blackout/atis-pitch-260-teammate.m4a`.
   Offline time: line `wall time, audio to wind` in `…-teammate.run.txt`.

## B. One run with Wi-Fi physically off (12 min)

0. **B0, online, deck:** repo root, `(cd src/slides/pitch && npm install && npm run build)` (static, `dist/`), then
   `(cd src/slides/pitch && npm run export)` (PDF; default name `slides-export.pdf`). Copy the PDF to a USB stick. PDF fallback:
   laptop `src/slides/pitch/slides-export.pdf` · USB ______. `open -a Preview src/slides/pitch/slides-export.pdf`: opens, every slide there? yes/no. Never present from `slidev dev`.
1. Online: `cd src/visualization && npm run build`.
2. Wi-Fi off, cable out. `networksetup -getairportpower en0` → `Off`; `curl -m 5 -sI https://example.com` → fails.
3. `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`
   (fallback only if it fails: `python3 -m http.server 4173 --bind 127.0.0.1 --directory build`,
   open `/`, click **Smog episode**, never reload).
4. Second terminal, in `src/visualization`:
   `curl -sI http://127.0.0.1:4173/_app/immutable/assets/$(ls .svelte-kit/output/client/_app/immutable/assets | grep maplibre-gl-worker) | grep -i content-type` → `text/javascript`;
   `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4173/smog` → `200`.
5. **Stage zoom.** Open `http://127.0.0.1:4173/smog`, set browser zoom to about **150%**
   (⌘+), write the zoom down. Map shows wijk outlines (blank map = MIME wrong).
6. **Replay January 2017**, NOx, level 1; clock 05:00, **⏻ Inputs go silent at this hour**;
   clock **Tue 24 Jan 08:00**; time the wait.
7. **Held, check:** no true wind, class or lid; no ranked list; in its place exactly
   "No phone list: without a direction the order is no better than the list. Print the broadcast page."
   **Walk about 5 m away: can you read it?** Write yes/no.
8. **Beat 3b, start stopwatch.** Click the transcript box and **type** (do not paste)
   `Wind to niner 0 degrees, 4 knots` → **Read wind** → expect exactly
   "Direction unclear (heard 'to 90'): not used. Type it or listen again."
   **Clear the box.** Stop stopwatch: that is the 3b time.
9. **Beat 3c.** **⌘V** (the real transcript from A) → **Read wind** (260 / 4) →
   **I heard this: use it**. Time from ⌘V to the heard state.
10. **Heard, check:** "List unchanged (1,357) · call order now weighted toward 260°" (not
    "1,357 → 1,357"); **top 8 shows** (the phone page holds 30); the line "Most valuable missing
    input" does **not** say "Knowing it would leave about 562" (wind engineer's fix; write what it
    says); **Print phone page is reachable by scrolling**. From about 5 m: can you read the
    "List unchanged … 260°" line? Write yes/no.
11. **Heard screenshot at the stage zoom** (⌘⇧4, the panel): save as `data/blackout/heard-150.png` for the documenter.
12. **Deck, Wi-Fi still off:** `src/visualization/node_modules/.bin/vite preview src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort`,
    (repo root) open `http://127.0.0.1:4174/`, never reload a slide URL; switch to `/smog` and back once (⌘-Tab or tabs); time it. Deck blank? Open the PDF.

## D. Print both sheets (10 min, same build)

Held: **Print broadcast page (by wijk)** (phone button greyed out, as it should be). Heard:
**Print phone page**. In the print preview: one sheet per page, stamp line visible (hour,
NOx ≥ 1 µg/m³, wind and its age, "class and lid unknown"). If either fails, do not print;
write what failed. Print both; bring them to the stage.

## C. Stopwatch (6 min, last)

Read the final script aloud once with the slides, clip and demo (3b typed, 3c ⌘V). **Limit 4:15.**

## Results (a person fills this in, or copy their words verbatim; agent status at round 7, 06:02: nothing done, no owner named)

| Step | Result |
| --- | --- |
| A clip length (s) / offline time (s) / 260 / 4 / clipboard line | not done, owner ______ |
| B `Off` + curl fails / worker Content-Type / `/smog` 200 / map drawn | not done, owner ______ |
| B zoom used (%) / "No phone list" readable at 5 m / "List unchanged … 260°" readable at 5 m | not done, owner ______ |
| B held wait (s) / 3b time (s) / refusal text as expected / ⌘V-to-heard (s) | not done, owner ______ |
| B top 8 shows / VOI line text in heard state / Print phone page reachable by scroll | not done, owner ______ |
| B0 deck built / PDF exported / on USB · B12 deck opens offline / deck ↔ `/smog` and back (s) / heard-150.png saved | not done, owner ______ |
| D preview one sheet per page + stamp (sheet 1 / sheet 2) / printed | not done, owner ______ |
| C full script time (m:s), limit 4:15 | not done, owner ______ |

Clip will not play? Use the transcript slide (text in `.scratch/blackout-pitch/rounds/round-6/data-scout.md`).
Map credit: "Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5."
