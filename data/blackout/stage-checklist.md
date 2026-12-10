# Stage checklist: the three human steps (one page)

**For the person at the stage laptop. An agent cannot do these steps.** Do them before 06:10
tonight, or at the latest before the final run-through, and do them again on stage morning.
Write each result in the table at the bottom. Data scout, blackout round 4.

Owners (the team fills in names): A clip reader ______ · B Wi-Fi-off run ______ · C stopwatch ______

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
   - Check that **no true wind, class or lid is visible** (a team must-fix this round).
   - Paste the clip's transcript, click **Read wind** (260 / 4), then **I heard this: use it**,
     and time it.
   - Print both sheets if the print button is built.
6. **Fallback server**, only if `npm run preview` fails:
   `python3 -m http.server 4173 --bind 127.0.0.1 --directory build`.
   - Python maps `.mjs` to `text/javascript`. Checked with `mimetypes` on this laptop: anaconda
     3.12.7 and `/usr/bin/python3`.
   - It has **no fallback page**, so `/smog` loaded directly or reloaded gives a 404 (read in
     `http/server.py`). Open `http://127.0.0.1:4173/`, click **Smog episode**, and never reload.

## C. Stopwatch (6 minutes)

Read the final script once, aloud, start to end. Play the clip where it belongs and click
through the demo. Write down the time. The limit is 5:00, so aim for 4:45.

## If the clip will not play on stage: the transcript slide

> **Airport radio, 07:55, read by a team member (not a real broadcast)**
> "… Wind two six zero degrees, four knots …"
> Offline transcript: *Wind 260 degrees. 4 knots.* → parser: 260°, 4 kt → operator confirms.

Put the transcript from `atis-pitch-260-teammate.transcript.txt` on the slide. Until the clip
exists, use the synthetic one and label it "synthetic voice, team test". Do not play the
synthetic audio: the macOS voice licence does not allow it.

## Map attribution (put it on the map and on the credits slide)

"Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5."

## Results (fill in)

| Step | Result |
| --- | --- |
| A clip length (s) / offline time (s) / wind read | not recorded yet |
| B Wi-Fi off confirmed (`Off` + curl fails) | not done yet |
| B Content-Type of the worker `.mjs` / `/smog` status | not done yet |
| B map drawn / no true weather on screen | not done yet |
| B held wait (s) / heard wait (s) | not done yet |
| C full script time (m:s) | not done yet |
