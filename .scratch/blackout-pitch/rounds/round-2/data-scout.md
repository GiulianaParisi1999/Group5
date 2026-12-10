# Round 2 · data scout

No new streams, no PMTiles (both mentors). This round I tested the offline chain end to end,
sourced the DCMR line, settled the voice licence, checked the sun for the stability fix and wrote
the offline checklist. Catalogue: `.scratch/blackout-pitch/data-streams.md` (round-2 note at the
top; A7, C1, D and E changed; new section F, the checklist).

**How "offline" was tested.** I did not switch the Wi-Fi off: that would also cut off the
agents running this round. I ran each step under `sandbox-exec` with all outbound IP traffic
denied to that process. A control `curl https://example.com` under the same profile failed
("Could not connect"). This is a fair stand-in for the laptop being cut off. It is not the
Wi-Fi-off dry run the team must still do on the pitch laptop.

## 1. The DCMR sentence, in their own terms (Mentor J 1, Mentor T 3)

Read in the Draaiboek Smog 2024 of the Provincie Zuid-Holland (PDF text, §2.3):

> **Today:** the DCMR control room "volgt de situatie, raadpleegt regelmatig de site van het LML"
> and, when the RIVM smog press message arrives, it pages the province by semafoon, tells its
> Communication department by phone and e-mails the message on to the GGDs, the other
> environmental services and regional papers, radio and TV.

**With our page:** two of its inputs need the Internet (the RIVM e-mail and the LML website), and
both are gone in a blackout. Our page stands in for them: it shows where the smog could go and
which places to call. The control room's two outputs that don't need the Internet stay as they
are, the pager and the phone. Its work does not change; only its input does.

**Phone path without the Internet:** the pager and phone are the draaiboek's own non-e-mail paths.
That they work in a global Internet outage is **[assumed]**: national paging and telephony run
on operators' own networks, but I did not check this for DCMR. The national backup for crisis
bodies, the Noodcommunicatievoorziening (NCV, KPN), lasts at least 4 h on copper and 8 h on fibre
(Veiligheidsregio Groningen letter, 2025). **Whether DCMR takes part in the NCV is [unknown]**: I
found no list of participants. For Q&A: "the draaiboek already uses pager and phone. Whether
DCMR is on the government's emergency network, we did not find out."

## 2. ATIS chain end to end, network denied, timed (Mentor J 2)

The chain: clip → `ffmpeg` (16 kHz mono) → `whisper-cli` 1.9.2 + `ggml-large-v3-turbo` →
parser → JSON. Run under `sandbox-exec` with the network denied, 3 runs on
`atis-sample-synthetic.m4a` (24.5 s):

| Run | Wall time | Output |
| --- | --- | --- |
| 1 (cold) | 2.31 s | `dirDeg 270, speedKt 4, speedMs 2.1`, heard "wind 270 degrees 4 knots" |
| 2 | 1.39 s | same |
| 3 | 1.39 s | same |

**New finding: a confident wrong wind.** I made six more clips with other voices and winds,
radio-band filtered (300–3000 Hz) with white noise added, and ran them through the same chain
with the network denied (1.3–3.4 s each). Results are in `data/blackout/atis-whisper-cases.json`.
Five come out right or safely empty: calm, variable, "variable between 210 and 270", 160°/3 kt,
and the Flemish voice ("three on zero" → no direction). The Indian-English voice
"two niner zero … gusting two two" came out as "Wind **to niner 0** degrees 12 knots, gusting
**to 2** knots". The parser returned **90°, gust 2 kt**: wrong by 160° and stated with
confidence. Two fixes for the wind engineer (the parser is now in `src/lib/plume/atis.js`, his
file):

1. Accept a direction only as **exactly three digits** ending in 0 and at most 360. Otherwise
   return null.
2. Accept a gust only if it is **above** the mean speed. Otherwise return null.

The JSON's `safe` field gives the expected answer for each of the six cases, so they can become
tests as they stand. This is also the honest answer to "why does a person confirm?". It was a
synthetic voice, but it is a real failure.

## 3. Voice licence (Mentor J 3)

**Settled: we may not use the Apple clip in the pitch.** The macOS licence (wording found in
Apple's SLA PDFs for older versions; I did not read the current text) allows system voices only
for the user's own **personal, non-commercial** projects. It excludes public sharing,
including non-profit use. A pitch to a jury is public.

- No open text-to-speech voice is on this laptop: no espeak-ng, piper or Coqui. Installing one
  means a download, which needs the user's OK, so I did not install one.
- **The clip we may use:** a teammate reads `data/blackout/atis-sample.txt` into the laptop
  microphone (one minute, no licence question), labelled on screen "read by a team member, not
  a real broadcast". Then run it once through the chain above and keep the transcript.
- The m4a stays in `data/blackout/` for team tests only (README updated). It is already
  committed on this branch. If the repo is or becomes public, the team should decide whether to
  remove it.

## 4. Sun on 24 Jan 2017, for the stability fix (Mentor T 1)

I wrote `src/visualization/scripts/sun-check.js` (new, no network). It uses NOAA's general solar
position formulas, a different algorithm from the wind engineer's `sun.js`, so the two check
each other. The station position comes from the KNMI file header: 51.962° N, 4.447° E. This
confirms the value `sun.js` marks "not looked up".

- **Sunrise 07:34 UT (08:34 local)**, solar noon 11:54 UT at 18.6°. The almanac
  (timeanddate.com, Rotterdam, city coordinates) gives sunrise 08:33 local and noon at 19.0°.
  That agrees within a minute and 0.4°.
- Per KNMI slot (HH runs from HH-1 to HH UT, as the KNMI header says):

| KNMI slot | UT | sun mid-slot | sun.js | DD | FH m/s | Q J/cm² | N |
| --- | --- | --- | --- | --- | --- | --- | --- |
| HH 7 | 06–07 | −9.8° | −9.7° | 260 | 2.0 | 0 | 8 |
| **HH 8 (story hour, 08:00 local)** | 07–08 | **−1.4°** | −1.3° | 270 | 2.0 | 2 | 6 |
| HH 9 | 08–09 | 6.0° | 6.2° | 0 (calm) | 1.0 | 22 | 0 |
| HH 10 | 09–10 | 12.0° | 12.3° | 270 | 1.0 | 57 | 0 |
| HH 11 | 10–11 | 16.3° | 16.6° | 350 | 1.0 | 85 | 0 |

So at the story hour the sun is still below the horizon at mid-hour. The radiation > 0 rule
fired on 2 J/cm². Under a 15° rule, night or neutral classes hold until about 10:10 UT. `sun.js`
agrees with the independent formula within 0.3°.

- **Cached KNMI rows for the wind engineer:** `data/blackout/knmi344-2017-01.csv` (9 kB, the
  whole of January 2017, KNMI's own header, values unchanged). The download cache
  (`src/visualization/.cache/`) is git-ignored. With this file, the class fix can be redone on
  any laptop without the network.

## 5. Offline build and demo checklist (Mentor T 2; team must-fix, build part)

Full table: catalogue section F. Key facts:

- **`npm run build` works with the network denied:** exit 0 in 5.0 s, `build/` = 25 MB in 146
  files. I ran it on a copy of the working tree in my scratchpad, not in the repo's `build/`, so
  I did not collide with the wind engineer. The copy included his round-2 edits in progress.
  Without `--fetch`, the prebuild scripts only copy saved data from `data/`. The fear that
  prebuild fetches does not apply as long as `data/plume/*.json` is present.
- **On disk for the demo:** the whisper model `~/.cache/whisper/ggml-large-v3-turbo.bin`
  (1.62 GB, sha256 starting `1fc70f77`); `whisper-cli` (Homebrew whisper.cpp 1.9.2, 8.5 MB plus
  ggml libraries); ffmpeg (51 MB); the clip (106 kB); node v26 and `node_modules` (333 MB, only
  to rebuild).
- **Hosts the built app still calls:** `tiles.openfreemap.org` (all three map components),
  `api.open-meteo.com` (72 h forecast mode on /smog), and the loaders.gl/Draco CDNs plus
  Cesium/3DBAG (the 3D page only). The map goes blank offline until the GeoJSON-only style lands.
  The forecast mode must fail quietly. Leave /plume3d out of the demo.
- **Not done by me:** serving `build/` on localhost and pressing the blackout button (the round
  rules say no servers; that dry run stays with the wind engineer); a screenshot; Wi-Fi actually
  off.

## 6. Lid low end and cone (Mentor J 4, Mentor T corrections)

- **40/65 m lids: withdrawn.** `gaussian.js` floors every lid at `URBAN_MIN_MIX = 100 m`, so
  those members equal the 100 m member. I did not run `ensemble-check.js` for them: under the
  floor the result is identical by construction. The line for Q&A: "ERA5 says 20–40 m at the
  story hour. Over a warm city we assume at least 100 m, and we say so."
- **Cone:** the team cone is the 10-year low-wind **p95**, 90/110/120/140/160° at 1/2/3/6/12 h,
  straight from `blackout-store.json`. The wind engineer's working tree already reads it from the
  store (`ensemble.js`), so I did not write a second copy. The p90 40/60/90° figures are struck
  from my round-1 file and are not in the catalogue.

## For the others

- **Wind engineer:** two parser fixes plus six test cases (§2); `knmi344-2017-01.csv` and the
  sun table (§4); the offline build result and the list of remaining hosts (§5).
- **Ideator A / documenter:** the DCMR sentence (§1); the pitch clip is a teammate's voice, not
  Apple's (§3); demo line: "two seconds from the radio's voice to a wind, and a person confirms it".
- **Ideator B:** Q&A answer to "what if the speech model mishears?": "we tried other voices. One
  turned 290° into 90°. That is why the parser refuses anything that is not three digits, and a
  person confirms."

## Files I wrote

- `.scratch/blackout-pitch/data-streams.md` (updated), this file.
- `.scratch/blackout-pitch/rounds/round-1/data-scout.md`: struck the stale p90 figures and the
  40/65 m proposal with a correction note.
- `src/visualization/scripts/sun-check.js` (new, no network, outside `src/`, so it does not
  affect `npm test` or svelte-check).
- `data/blackout/knmi344-2017-01.csv` (9 kB, KNMI open data), `data/blackout/atis-whisper-cases.json`
  (3 kB, team work), `data/blackout/README.md` (licence correction, new files).

## What I did not check

- A run with the Wi-Fi itself off; serving the build; the blackout button; a screenshot.
- The current macOS licence text (only older SLA versions via search).
- Whether DCMR's pager and phone work in an Internet outage, and whether DCMR is in the NCV.
- `npm test` and `ensemble-check.js` this round (the wind engineer's working tree was changing);
  `atis-parse.js --test` still passes 7/7 against his moved parser.
- Real ATIS audio and real VHF reception (unchanged since round 1).
