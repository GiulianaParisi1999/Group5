# Stage checklist: the four human steps (one page)

**For the person at the stage laptop. An agent cannot do these steps.** Do them before 06:10
tonight, or at the latest before the final run-through, and do them again on stage morning.
Write each result in the table at the bottom. Data scout, blackout round 4; round 5 added
step D (print), the ⌘V path and the 4:15 limit.

Owners (the team fills in names): A clip reader ______ · B Wi-Fi-off run ______ · D print ______ · C stopwatch ______

Order: A, then B (it needs the clip's transcript), then D (from the same build), then C last.

## A. Record the 260° clip (3 minutes, needs a teammate's voice and consent)

1. The reader agrees that their voice may be played on stage. On screen the clip is labelled
   "read by a team member, not a real broadcast".
2. From the repository root: `sh src/visualization/scripts/atis-clip.sh record 40`.
   - The first time, macOS asks to let the terminal use the microphone. **The person clicks
     Allow.**
   - The script prints the text (`data/blackout/atis-pitch-260.txt`). Read it calmly, in about
     25 s, and stop talking before 40 s.
   - Text: "This is Rotterdam Information Juliett, time zero six five five … Wind two six zero
     degrees, four knots …"
3. Run `sh src/visualization/scripts/atis-clip.sh run`.
   - Pass: the wind block shows `"dirDeg": 260`, `"speedKt": 4`, `"time": "0655"`.
   - Pass: the control line says `failed, as it should`.
   - Pass: the last line says `transcript copied to the clipboard`. The transcript is now on the
     clipboard for step B (⌘V). Do not copy anything else before step B, or run `run` again.
   - If the direction is wrong or `null`, record again, slower.
4. Clip length: `ffprobe -v error -show_entries format=duration -of csv=p=0 data/blackout/atis-pitch-260-teammate.m4a`.
   The offline time is the line `wall time, audio to wind` in `…-teammate.run.txt`.
5. Keep all four files next to the clip: `.m4a`, `.transcript.txt`, `.wind.json` and `.run.txt`.

## B. One run with Wi-Fi physically off, with the real server (10 minutes)

1. **While still online:** `cd src/visualization && npm run build`.
2. **Wi-Fi off:** switch it off in the menu bar and unplug any cable. Check both:
   - `networksetup -getairportpower en0` → `Off`;
   - `curl -m 5 -sI https://example.com` → fails.
3. **Serve** (from `src/visualization`):
   `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`
   - Why this server: SvelteKit's preview serves the built client files with `sirv`. `sirv`
     takes its types from `mrmime` 2.0.1, which maps `mjs` to `text/javascript`. Unknown paths
     such as `/smog` get the app shell. Both were read in `node_modules` (round 4); the server
     was not started.
   - It serves `.svelte-kit/output/client`, which the same build writes. `build/` holds a copy
     of the same files.
4. **Check the .mjs MIME type** in a second terminal, still in `src/visualization`:
   `curl -sI http://127.0.0.1:4173/_app/immutable/assets/$(ls .svelte-kit/output/client/_app/immutable/assets | grep maplibre-gl-worker) | grep -i content-type`
   → `text/javascript`. Also `curl -s -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4173/smog` → `200`.
5. Open `http://127.0.0.1:4173/smog`. The map must show the wijk outlines; a blank map means
   the MIME type is wrong. Then:
   - Choose **Replay January 2017**, pollutant NOx, level 1.
   - Move the clock to 05:00 and click **⏻ Inputs go silent at this hour**.
   - Move the clock to **Tue 24 Jan 08:00** and time how long the page takes.
   - **Held state, check:** no true wind, class or lid; the residents timeline and the green
     truth-check line are folded; **no ranked list**, and in its place "No phone list: without a
     direction the order is no better than the list". (These are the wind engineer's round-5
     fixes; if any one is missing, write which in the results table.)
   - **⌘V path:** click the transcript box, press **⌘V** (the clip's transcript from step A),
     click **Read wind** (260 / 4), then **I heard this: use it**, and time it from ⌘V.
   - **Heard state, check:** "List unchanged (1,357) · call order now weighted toward 260°";
     the top 30 appears and the phone button turns on. Not "1,357 → 1,357".
   - **Misheard line** (Q&A or demo): paste `wind to 90 knots` by hand and click **Read wind**.
     It must refuse with a clear message, not rank (wind engineer's fix; write what it says).
6. **Fallback server**, only if `npm run preview` fails:
   `python3 -m http.server 4173 --bind 127.0.0.1 --directory build`.
   - Python maps `.mjs` to `text/javascript`. Checked with `mimetypes` on this laptop: anaconda
     3.12.7 and `/usr/bin/python3`.
   - It has **no fallback page**, so `/smog` loaded directly or reloaded gives a 404 (read in
     `http/server.py`). Open `http://127.0.0.1:4173/`, click **Smog episode**, and never reload.

## D. Print both sheets (10 minutes, from the step B build)

1. In the held state, click **Print broadcast page (by wijk)** (sheet 1). The phone button is
   greyed out here, as it should be.
2. In the heard state, click **Print phone page** (sheet 2).
3. **Print preview first, for each sheet:** exactly one sheet per page (no second page with one
   line on it), and the stamp line visible (the hour, NOx ≥ 1 µg/m³, the wind and its
   age, "class and lid unknown"). If either
   fails, do not print; write what failed in the results table.
4. Print both on paper. Bring them to the stage.

## C. Stopwatch (6 minutes, last)

Read the final script once, aloud, start to end, with the slides. Play the clip where it
belongs and click through the demo. Write down the time. **The limit is 4:15** (the team's
limit, inside the organisers' 5:00).

## If the clip will not play on stage: the transcript slide

> **Airport radio, 07:55, read by a team member (not a real broadcast)**
> "… Wind two six zero degrees, four knots …"
> Offline transcript: *Wind 260 degrees. 4 knots.* → parser: 260°, 4 kt → operator confirms.

Put the transcript from `atis-pitch-260-teammate.transcript.txt` on the slide. Until the clip
exists, use the synthetic one and label it "synthetic voice, team test". Do not play the
synthetic audio: the macOS voice licence does not allow it.

## Map attribution (put it on the map and on the credits slide)

"Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5."

## Results (a person fills this in)

Status checked by the data scout at 05:07 (agent, round 5). No person has done any step yet and
the team has named no owner. Replace each line with the result and your name.

| Step | Result |
| --- | --- |
| A clip length (s) / offline time (s) / wind read / clipboard line | not done, owner ______, at 05:07 |
| B Wi-Fi off confirmed (`Off` + curl fails) | not done, owner ______, at 05:07 |
| B Content-Type of the worker `.mjs` / `/smog` status | not done, owner ______, at 05:07 |
| B map drawn / held state as listed (no true weather, no ranked list, J's line) | not done, owner ______, at 05:07 |
| B held wait (s) / ⌘V-to-heard (s) / heard line / "to 90" refusal text | not done, owner ______, at 05:07 |
| D print preview: one sheet per page, stamp visible (sheet 1 / sheet 2) / printed | not done, owner ______, at 05:07 |
| C full script time (m:s), limit 4:15 | not done, owner ______, at 05:07 |
