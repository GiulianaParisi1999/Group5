# Blackout demo data

Small files for the blackout demo. Owner: data scout (blackout ideation, round 1, second pass).

| File | What | Source | Licence |
| --- | --- | --- | --- |
| `atis-sample.txt` | Script of a **synthetic** ATIS broadcast in the usual ICAO order | Written by the team. The wind (270°, 4 kt ≈ 2 m/s) is the measured KNMI 344 hour 07:00–08:00 UTC on 24 Jan 2017 from `data/plume/episode-2017-01.json`. **Visibility, cloud, temperature, dew point and QNH are illustrative and not measured.** Runway 24 and transition level 50 are plausible values, not checked. | Team work |
| `atis-sample-synthetic.m4a` | The script spoken by the macOS `say` voice "Daniel" (en_GB), 24.5 s, AAC 32 kbit/s, 106 kB. **Not a recording of the real ATIS.** | Generated offline on the team laptop | Apple system voice output. **Round 2:** the macOS licence lets system voices be used only for personal, non-commercial projects and excludes public sharing (wording of Apple's SLA, older versions, seen via search; the current macOS text not read). So: **team tests only, do not play it in the pitch or publish it.** For the pitch, a team member reads `atis-sample.txt` (label: "read by a team member, not a real broadcast") |
| `knmi344-2017-01.csv` | KNMI station 344 hourly rows for January 2017 (DD, FH, Q, N), unchanged, with KNMI's header (station 4.447° E, 51.962° N; slot HH runs from HH-1 to HH UT). 9 kB. For the stability (low-sun) fix and `scripts/sun-check.js`, so they work without the git-ignored download cache | Copied offline from `src/visualization/.cache/plume/knmi-344-2017-01.json` (KNMI hourly data service) | KNMI open data **[licence as published by KNMI; not re-checked this round]** |
| `atis-whisper-cases.json` | Six whisper transcripts of ATIS-style clips (other voices and winds, 300–3000 Hz band + white noise), each with what a never-guessing parser should return. Audio not kept. Case 4 is a confident wrong wind today (90° for "two niner zero") | Generated offline on the team laptop, round 2, network denied to the process | Team work; the transcripts contain no Apple audio |
| `atis-pitch-260.txt` | **Pitch script, round 3; time changed to 0655 (07:55 local) in round 4.** Same synthetic ATIS as `atis-sample.txt`, but time 0655 and wind 260°, 4 kt: the KNMI 344 slot HH 7 (06–07 UT) on 24 Jan 2017 had DD 260, FH 2.0 m/s ≈ 3.9 kt. Information letter "Juliett" and the time format are **[assumed]**; visibility, cloud, temperatures and QNH are illustrative, not measured | Team work | Team work |
| `atis-pitch-260-synthetic-runs.json` | Four dry runs of the 260° script through `src/visualization/scripts/atis-clip.sh run` with the network denied (radio band + noise): all four give 260°/4 kt in 1.35–1.45 s. **Synthetic Apple voices, audio not kept, team tests only. Not the pitch clip** | Generated offline on the team laptop, round 3 | Team work (transcripts only) |
| `atis-pitch-260-teammate.m4a` + `.transcript.txt`, `.wind.json`, `.run.txt` | **Not made yet.** The pitch clip: a teammate runs `sh src/visualization/scripts/atis-clip.sh record`, then `... run`. Label on stage: "read by a team member, not a real broadcast" | A team member's voice | Team work, with the reader's consent |
| `cbs-wijken-2024.geojson` | 211 CBS wijk outlines and names touching the plume bbox (3.95–4.65 E, 51.82–52.00 N), simplified (Douglas–Peucker 20 m, 5 decimals, parts < 1 ha dropped): 247,835 → 9,631 vertices, 215 kB. Properties: code, name, gemeente, water, inhabitants. For a tile-free map and the broadcast page. Neighbours may show slivers up to ~20 m | CBS Wijk- en Buurtkaart 2024 via PDOK OGC API, fetched 2026-12-10; made by `src/visualization/scripts/cbs-wijken.js` (offline, from the downloaded file) | CC BY 4.0 (checked round 4 on the PDOK API landing page for "CBS Wijken en Buurten 2024"; it also says the municipal boundary comes from Kadaster's BRK). Attribution: "Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5." |
| `site-wijk.json` | For each of the 1,369 sites in `data/plume/rotterdam.json` (same order) the CBS wijk code, tested against the unsimplified outlines; 1,369 of 1,369 in a wijk; names table. 24 kB. Prokino Charlois KDV (site 713) → WK059915 Charlois | Same as above | Same as above |
| `stage-checklist.md` | One-page checklist for the four human steps (clip, Wi-Fi-off run with `npm run preview` and the ⌘V path, print with preview check, stopwatch at 4:15), the transcript fallback slide and the map attribution line, with a results table to fill in | Data scout, rounds 4–5 | Team work |

## The offline chain, as run on the team laptop (2026-12-10)

```sh
ffmpeg -i data/blackout/atis-sample-synthetic.m4a -ar 16000 -ac 1 atis16.wav
whisper-cli -m ~/.cache/whisper/ggml-large-v3-turbo.bin -l en -nt -np -f atis16.wav \
  | node src/visualization/scripts/atis-parse.js
# → { "info": "kilo", "time": "0655", "dirDeg": 270, "speedKt": 4, "speedMs": 2.1, ... }
```

Transcript (whisper-cli, ggml-large-v3-turbo, 1.7 s wall time):

> This is Rotterdam Information Kilo. Time 0655. Runway in use 2-4. Transition level 5-0. Wind
> 270 degrees. 4 knots. Visibility 3000 meters. Mist. Overcast 300 feet. Temperature minus 2.
> Dewpoint minus 3. QNH 1040. Acknowledge Information Kilo on initial contact.

With a 300–3000 Hz band-pass and white noise added (mean level −26 dB), the wind line still
came out as "Wind 270 degrees. 4 knots" (other words degraded: "Runway in U24", "Viewpoint").

Round 2: the same chain ran with outbound network denied to the process (`sandbox-exec`), three
runs, 1.39–2.31 s wall time, same JSON. Not checked: transcription of a real ATIS recording, real
VHF reception at a city office, a run with the Wi-Fi itself switched off (the binaries are local and make no network call, but we did not
prove it with the network off). The model file is 1.6 GB and must be on the laptop beforehand.
