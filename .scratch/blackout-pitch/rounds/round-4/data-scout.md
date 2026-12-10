# Round 4 · data scout

> **FLAG: three tasks need a person before 06:10. No agent can do them.**
>
> 1. **Record the 260° clip** (3 min). A teammate reads the text, consents to its use, and
>    clicks Allow on the macOS microphone prompt.
> 2. **One run with Wi-Fi physically off** on the stage laptop, with `npm run preview` (10 min).
>    Check the `.mjs` Content-Type with `curl`.
> 3. **One stopwatch read** of the final script (6 min).
>
> Everything is on one page: `data/blackout/stage-checklist.md`, with exact commands and a
> results table. **The team must name an owner for each task tonight.**
>
> **Clip: not recorded.** I have no clip length and no offline time for a teammate's voice.

No catalogue rows were added or changed. `data-streams.md` only gets a two-line round-4 pointer.

## What the mentors asked, and what I did

| Asked | By | Done? | Where |
| --- | --- | --- | --- |
| Clip time to 0655 | T, must-fix | **Yes.** Text, script header and README changed; parser checked | `data/blackout/atis-pitch-260.txt`, `atis-clip.sh` lines 2–3 |
| A one-page stage checklist covering: the clip (`atis-clip.sh`, 3 min, consent), Wi-Fi physically off, the exact server command, opening `/smog` at the story hour, and the stopwatch | J, T | **Yes** | `data/blackout/stage-checklist.md` |
| Confirm from source, without starting a server, that it serves `.mjs` as `text/javascript` | T | **Yes, from source** (§2). It found a stage risk with Python | §2 |
| Transcript fallback slide | J | **Yes**: text in the checklist | checklist, "If the clip will not play" |
| PDOK licence for the wijken; attribution line for the map | T | **Yes**: CC BY 4.0 confirmed; line written. Not yet in the map's code: that file is the wind engineer's | §3 |
| Clip length and offline time, or an honest "not recorded" | J | **Not recorded** (person needed). Synthetic dry run below, for the team only | §1 |
| Make sure the team asks a person | J, must-fix | **Flagged** at the top of this file and in the checklist, with blank owner slots. I cannot ask a person myself | — |
| No catalogue rows | J, T | **Kept** | — |

## 1. Clip at 0655

- `atis-pitch-260.txt` now says "time zero six five five". Nothing else changed: Juliett, 260°,
  4 kt, and the illustrative rest.
- `atis-parse.js` on the text gives `time "0655"`, `dirDeg 260`, `speedKt 4`.
- **Synthetic dry run (team test, not the clip):**
  - Voice: macOS "Daniel", band-passed 300–3000 Hz, 24.7 s.
  - Chain: `atis-clip.sh run`, with the network denied (the control curl failed, as it should).
  - Whisper heard "Time 0655 … Wind 260 degrees. 4 knots". The parser gave 260° / 4 kt /
    0655.
  - **Wall time 2.0 s.**
  - The audio stays in my scratchpad. Not kept, not for the stage (Apple voice licence).
- So a teammate's 40-s recording leaves about 15 s of margin. The clip will likely be about 25 s
  **[assumed, from the synthetic voice's length]**.
- **Honest note on the clock:** KNMI's DD 260° is the mean over 06:50–07:00 UT.
  - A 0655 ATIS still falls inside that 10-minute window, not after it. Only 0700 or later
    would strictly contain the whole mean.
  - 0655 is the mentors' decision, and the story is frozen, so I did not change it again.
  - In Q&A, say: "the reading is the KNMI 10-minute mean ending 07:00 UT; the ATIS time is
    illustrative."

## 2. Which server, and does it serve `.mjs` as JavaScript? (read from source, no server started)

The app is an SPA: `adapter({ fallback: 'index.html' })`, `ssr = false`, and nothing is
prerendered. `build/` has no `smog` file, so **the server must answer `/smog` with the app
shell**, not only get the MIME type right.

| Server | `.mjs` type | `/smog` loaded directly | Verdict |
| --- | --- | --- | --- |
| **`npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`** (Vite 8.4.2 + SvelteKit 3.5.2 preview) | **`text/javascript`**. Kit's preview serves `.svelte-kit/output/client` through `sirv` 3.0.2 (`preview/index.js` line 86). `sirv` sets the type with `lookup` from `mrmime` 2.0.1 (`sirv/build.mjs` line 106). `mrmime` maps `"mjs": "text/javascript"` | **Works (from the code).** Unmatched paths fall through to the server's render of the shell (preview `index.js`, "SSR" middleware) | **Use this.** Already installed; no new download |
| `python3 -m http.server 4173 --bind 127.0.0.1 --directory build` | `text/javascript`. `mimetypes.guess_type('x.mjs')` on this laptop: anaconda 3.12.7 and `/usr/bin/python3` | **404.** `SimpleHTTPRequestHandler` has no fallback page (`send_head`) | Fallback only: open `/`, click "Smog episode", never reload |
| Wind engineer's 30-line Node server (round 3) | sent `application/octet-stream` until he fixed it | had a fallback | Not on disk (it was in his scratchpad) |

- The worker file is in the preview output:
  `.svelte-kit/output/client/_app/immutable/assets/maplibre-gl-worker.BIfDCW5g.mjs`.
- The static data is there too: `plume/story-hour.json` and `plume/wijken.geojson`.
- The checklist has a `curl -sI` line for the person to confirm the header live, with Wi-Fi off.
- Not checked:
  - whether `vite preview` makes any network call at start (I know of none);
  - homebrew's `python3`;
  - a running server of any kind.

## 3. PDOK licence and attribution

- **Licence:** the PDOK OGC API landing page for "CBS Wijken en Buurten 2024" (fetched round 4)
  states **CC BY 4.0**. It links the Dutch deed at creativecommons.org and adds that the
  gemeentegrens comes from Kadaster's BRK and the land–water line from Bestand Bodemgebruik 2017.
- The `wijken` collection page itself carries no licence text. I did not open the
  nationaalgeoregister metadata record.
- **Line** (CC BY needs credit and a note of changes; we simplified):
  "Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY
  4.0. Vereenvoudigd door Group 5."
- **For the wind engineer:** add the line as `attribution` on the `wijken` source in
  `offline-style.js` line 27. MapLibre's attribution control then shows it. Today the source has
  none. I did not touch that file. It also goes on the credits slide (documenter).

## For the others

- **Documenter:**
  - Put the three human tasks, with owner slots, at the top of `concept.md`.
  - The server line is `npm run preview -- --host 127.0.0.1 --port 4173 --strictPort`, not
    "serve `build/`".
  - The transcript slide text is in the checklist.
- **Wind engineer:**
  - Attribution on the `wijken` source.
  - If you change the preview port or base path, tell me and I will update the checklist.
- **Ideator A:**
  - Beat 3b's clip says "time zero six five five". The operator hears it at 07:55.

## Files I wrote

- `data/blackout/atis-pitch-260.txt` (0645 → 0655)
- `src/visualization/scripts/atis-clip.sh` (header comment only)
- `data/blackout/stage-checklist.md` (new, about 5 kB)
- `data/blackout/README.md` (two rows updated, one added)
- `.scratch/blackout-pitch/data-streams.md` (round-4 pointer, no rows)
- this file

## What I did not check

- Any recording by a person; Wi-Fi off; a running server; the stopwatch time.
- The print button and the hidden true weather (both are other roles' must-fixes this round).
  The checklist asks the person to check them.
- Real ATIS or VHF, unchanged.
- The full `npm test`: I changed no app code.
- The nationaalgeoregister metadata for the wijken.

Sources: [PDOK CBS Wijken en Buurten 2024 OGC API](https://api.pdok.nl/cbs/wijken-en-buurten-2024/ogc/v1?f=json), [wijken collection](https://api.pdok.nl/cbs/wijken-en-buurten-2024/ogc/v1/collections/wijken?f=json); `node_modules/@sveltejs/kit/src/exports/vite/preview/index.js`, `node_modules/sirv/build.mjs`, `node_modules/mrmime`; Python `mimetypes.py` and `http/server.py`.
