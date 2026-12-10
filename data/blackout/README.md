# Blackout demo data

Small files for the blackout demo. Owner: data scout (blackout ideation, round 1, second pass).

| File | What | Source | Licence |
| --- | --- | --- | --- |
| `atis-sample.txt` | Script of a **synthetic** ATIS broadcast in the usual ICAO order | Written by the team. The wind (270°, 4 kt ≈ 2 m/s) is the measured KNMI 344 hour 07:00–08:00 UTC on 24 Jan 2017 from `data/plume/episode-2017-01.json`. **Visibility, cloud, temperature, dew point and QNH are illustrative and not measured.** Runway 24 and transition level 50 are plausible values, not checked. | Team work |
| `atis-sample-synthetic.m4a` | The script spoken by the macOS `say` voice "Daniel" (en_GB), 24.5 s, AAC 32 kbit/s, 106 kB. **Not a recording of the real ATIS.** | Generated offline on the team laptop | Apple system voice output; use in a non-commercial hackathon demo **[assumed fine, licence terms not checked]** |

## The offline chain, as run on the team laptop (2026-12-10)

```sh
ffmpeg -i data/blackout/atis-sample-synthetic.m4a -ar 16000 -ac 1 atis16.wav
whisper-cli -m ~/.cache/whisper/ggml-large-v3-turbo.bin -l en -nt -f atis16.wav \
  | node src/visualization/scripts/atis-parse.js
# → { "info": "kilo", "time": "0655", "dirDeg": 270, "speedKt": 4, "speedMs": 2.1, ... }
```

Transcript (whisper-cli, ggml-large-v3-turbo, 1.7 s wall time):

> This is Rotterdam Information Kilo. Time 0655. Runway in use 2-4. Transition level 5-0. Wind
> 270 degrees. 4 knots. Visibility 3000 meters. Mist. Overcast 300 feet. Temperature minus 2.
> Dewpoint minus 3. QNH 1040. Acknowledge Information Kilo on initial contact.

With a 300–3000 Hz band-pass and white noise added (mean level −26 dB), the wind line still
came out as "Wind 270 degrees. 4 knots" (other words degraded: "Runway in U24", "Viewpoint").

Not checked: transcription of a real ATIS recording, real VHF reception at a city office, any
run with the Wi-Fi switched off (the binaries are local and make no network call, but we did not
prove it with the network off). The model file is 1.6 GB and must be on the laptop beforehand.
