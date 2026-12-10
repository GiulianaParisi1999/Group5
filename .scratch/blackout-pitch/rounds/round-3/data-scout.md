# Round 3 · data scout

I stopped the catalogue work and made the files the mentors asked for. The catalogue only gets a
short pointer note at the top (`data-streams.md`, "Round 3"): no rows added or changed. Every
script here ran under `sandbox-exec` with all outbound IP traffic denied to the process. A
control `curl https://example.com` under the same profile failed (exit 7). The one step that used
the Internet was a single PDOK download of the wijk outlines, done before the "blackout". It is
listed in §2.

## What the mentors asked, and what I did

| Asked | By | Done? | File, size |
| --- | --- | --- | --- |
| Direction climatology by month × UTC hour (12 × 24 × 36), plus direction × speed, into `blackout-store.json` | T (1), J | **Yes**, and checked against `voi.mjs`: 288 of 288 cells match | `data/plume/blackout-store.json` `wind.climatology`: +138 kB (the store grew from 100 kB to 235 kB) |
| CBS wijk outlines and names, simplified, offline, with size | T (2), J | **Yes**, plus a site → wijk index for the broadcast page | `data/blackout/cbs-wijken-2024.geojson` 215 kB; `data/blackout/site-wijk.json` 24 kB |
| Teammate records the 260°/4 kt clip, run through the chain offline, transcript kept | T (3), J | **Partly.** The script, a one-command recording tool and four network-denied dry runs (synthetic voices) are done. **No teammate recording exists.** I am an agent and have no voice we may use. I also did not record from the laptop microphone without someone there to say yes. | `data/blackout/atis-pitch-260.txt`; `src/visualization/scripts/atis-clip.sh`; `data/blackout/atis-pitch-260-synthetic-runs.json` 2.8 kB |
| Is KNMI hourly DD the mean of the last 10 minutes? | T (4) | **Yes, from KNMI's own header** | quoted below |
| One line on DCMR staffing per shift | J | **Not found.** N stays assumed | source below |

## 1. Wind climatology in the store

`src/visualization/scripts/blackout-store.js` now also writes `wind.climatology`. It is built from
the download cache (KNMI 344, 2015–2024, 87,672 hours, every row with DD and FH present):

- `n[m][h]`, `calm[m][h]`, `variable[m][h]`: hour counts per month (0–11) and UTC hour (0–23).
- `dir[m][h][36]`: hour counts per 10° bin, where bin i holds DD = 10·i and bin 0 is 360°. KNMI
  reports DD in 10° steps, so the bins are exact. Calm and variable hours are counted apart.
- `speed[m][h][5]`: FH snapped to the app's `UNKNOWN_SPEEDS` ladder [0.5, 1, 2, 4, 6] m/s, with
  the same snap as `voi.mjs`.
- `dirSpeed[m][h][36 × 5]`: the joint counts (Mentor J's "direction × speed").
- Hour convention, written into the file: UTC hour h is the KNMI slot HH = h + 1. The app's
  "Tue 24 Jan 08:00" (the 07–08 UT slot) is therefore `[0][7]`.

The store holds counts, not shares. That way the panel can pool UTC hour ± 1 exactly as
`voi.mjs` does. **Check:** `node scripts/climatology-check.js` pools the store and recomputes
`voi.mjs`'s `climateFor()` rule for rule from the cache: **288 of 288 cells match exactly**
(1.1 s). So the panel can weight the same way as the slide, offline, without the git-ignored
cache. Sizes inside the store: dir 24 kB, speed 5 kB, dirSpeed 105 kB, counts 2.5 kB. If the
bundle size matters, the wind engineer can import `dir` + `speed` (29 kB) and skip the joint.

Story-hour weights (January, UTC 06–08 pooled, 930 hours, 917 with a direction): 250° 4.4%,
**260° 3.7%**, **270° 4.0%**, 280° 3.4% of directed hours. Speeds on the ladder: 3 / 95 / 227 / 260 /
345 hours.

All other store fields come out identical after the regeneration (compared key by key with the
copy from before; `generated` is the same date). The regeneration took 0.3 s with the network
denied. `ensemble.test.js` ran with the new store: the three cone tests that read the store
pass. One test fails, "classes possible by sun band". That test belongs to the wind engineer's
class-band work, which he is in the middle of; it does not read the store. I did not run the full
`npm test` or svelte-check: the engineer's tree was changing.

## 2. CBS wijk outlines and names

- **Source:** CBS Wijk- en Buurtkaart 2024, collection `wijken`, from the PDOK OGC API over the
  plume bbox (3.95–4.65 E, 51.82–52.00 N). One request, 211 wijken in 24 gemeenten, 11.7 MB raw,
  fetched 2026-12-10 03:30. This is the only Internet step of the round, and it is a
  before-the-blackout step. The raw file is not in the repo; the URL is in the script header.
- **`scripts/cbs-wijken.js <raw.json>`** (offline, 1.0 s, network denied) applies
  Douglas–Peucker at 20 m per ring in local metres, rounds to 5 decimals and drops parts under
  1 ha. That takes 247,835 vertices down to 9,631, and the file down to **215 kB**. At 10 m it
  would be 300 kB; at 30 m, 180 kB. Properties: code, name, gemeente, water (3 water-only
  wijken), inhabitants. Plain GeoJSON in lon/lat, so it can be a source in a tile-free MapLibre
  style, with no glyphs and no sprite.
- **`data/blackout/site-wijk.json`** (24 kB) gives the wijk code for each of the 1,369 sites, in
  `rotterdam.json` order. It is tested against the unsimplified outlines, and **1,369 of 1,369**
  sites fall in a wijk. It comes with a code → "wijk (gemeente)" table, so the broadcast page can
  group warned sites by wijk with no lookup at run time. Check: Prokino Charlois KDV (site 713) →
  WK059915 Charlois. That agrees with Ideator A's PDOK reverse geocode from round 2.
- Picture: `data-scout-wijken.png` in this folder (matplotlib, Charlois filled). CBS's Charlois
  has a second small part west of the main one. I did not check why.
- Limits: each polygon is simplified on its own, so neighbours can show slivers of up to about
  20 m. That is fine for outlines and names, not for area sums. Wijken that only touch the bbox
  are kept whole. Licence CC BY 4.0, CBS/Kadaster: the licence as PDOK states it for this
  dataset, which I did not re-read this round. Not yet copied to `static/`; the map is the wind
  engineer's.

## 3. The 260° pitch clip

- **Script:** `data/blackout/atis-pitch-260.txt`, the round-2 script with time 0645 and wind
  "two six zero degrees, four knots". Sources and assumptions:
  - The 260° and 4 kt come from KNMI slot HH 7 (06–07 UT): DD 260, FH 2.0 m/s ≈ 3.9 kt.
  - The information letter "Juliett" and "0645" as the ATIS time are **[assumed]**. A real ATIS
    usually takes the half-hourly METAR time; not checked for EHRD.
  - The other elements are illustrative, as in round 2.
- **Tool:** `src/visualization/scripts/atis-clip.sh`.
  - `record [s]` uses ffmpeg avfoundation on the default microphone and writes
    `data/blackout/atis-pitch-260-teammate.m4a`. macOS asks once for microphone permission.
  - `run [audio]` runs ffmpeg → whisper-cli → `atis-parse.js`, each step under `sandbox-exec`
    with the network denied. It includes the control curl, writes `.transcript.txt`,
    `.wind.json` and `.run.txt` next to the audio, and times the whole chain.
- **Dry runs (team tests only, not the clip):** four macOS voices (Daniel, Rishi, Karen, Moira),
  band-passed to 300–3000 Hz with white noise added, through `run` with the network denied. All
  four gave **260°, 4 kt, time 0645**, in 1.35–1.45 s wall time (a clean Daniel run took 2.39 s
  cold). The transcripts are in `atis-pitch-260-synthetic-runs.json`. The audio is not kept
  (Apple licence: personal, non-commercial). "Two six zero" never came out as "to 60". I also
  checked that, with the working-tree `atis.js` (the wind engineer's round-3 edit, uncommitted
  when I ran it), "to niner 0" and "to 60" both give `dirDeg: null`.
- **What a human must do (about 3 minutes):** from the repo root, run
  `sh src/visualization/scripts/atis-clip.sh record 40`, read the text aloud, then
  `sh src/visualization/scripts/atis-clip.sh run`. Keep the four output files. The
  `.transcript.txt` is the fallback if audio playback fails on stage. Label on screen: "read by a
  team member, not a real broadcast". **Owner: a team member, not an agent.** Until it is done,
  the team has no clip we may play.

## 4. KNMI DD definition (Mentor T 4)

Confirmed from KNMI's own header in `data/blackout/knmi344-2017-01.csv`: DD is the "Mean wind
direction (in degrees) during the 10-minute period preceding the time of observation". In Dutch:
"gemiddeld over de laatste 10 minuten van het afgelopen uur". FH, by contrast, is the hourly mean
wind speed. So HH 7 DD = 260° is the mean over 06:50–07:00 UT (07:50–08:00 local). Mentor T's
memory was right. One honest consequence for the story: the clip's 260° at "0645" is a value
measured 5–15 minutes after the clip's stated time. It is the nearest value we hold, not the
exact 07:45 wind. Say "the 07:45 broadcast, wind from the 06–07 UT KNMI slot" in Q&A if asked.

## 5. DCMR staffing per shift (Mentor J)

Not found. The closest source is DCMR's 2024 peer review (Visitatierapport DCMR Milieudienst
Rijnmond 2024, p. 13 of the PDF). It says DCMR has a regional meldkamer and carries out its
"meldkamertaken (24/7 bereikbaarheid)". A search summary also points to a council report (Ridderkerk)
saying the meldkamer logs complaints day and night; I did not open that report myself. No number of staff per shift. **N = 30 per
caller stays [assumed].** Stage line: "DCMR's control room is reachable 24/7 (DCMR peer review
2024); how many people sit there per shift we did not find."

## For the others

- **Wind engineer:**
  - `import` `wind.climatology` from the store for the panel's direction and speed weights. Pool
    UTC hour ± 1 to match `voi.mjs`; `scripts/climatology-check.js` exports `pooled()` as a
    reference.
  - `cbs-wijken-2024.geojson` is ready as a GeoJSON source for the tile-free style. The broadcast
    page can use `site-wijk.json`.
  - Your class-band test currently fails in your tree (seen in passing).
- **Ideator A / documenter:**
  - The clip still needs a human voice: 3 minutes, steps in §3.
  - Wijk names for the broadcast page are stored.
  - The DCMR line is in §5.
  - The 260° wind is the 06:50–07:00 UT mean (§4).
- **Ideator B:** the store's weights equal `voi.mjs`'s cache weights in every cell. The slide and
  the panel can now cite one file.

## Files I wrote

- `src/visualization/scripts/blackout-store.js` (climatology added) → `data/plume/blackout-store.json` (regenerated, 235 kB)
- `src/visualization/scripts/climatology-check.js` (new)
- `src/visualization/scripts/cbs-wijken.js` (new) → `data/blackout/cbs-wijken-2024.geojson` (215 kB), `data/blackout/site-wijk.json` (24 kB)
- `src/visualization/scripts/atis-clip.sh` (new), `data/blackout/atis-pitch-260.txt`, `data/blackout/atis-pitch-260-synthetic-runs.json`
- `data/blackout/README.md` (five rows), `.scratch/blackout-pitch/data-streams.md` (round-3 note only)
- this file and `data-scout-wijken.png` (167 kB)

## What I did not check

- A teammate recording (none exists). `atis-clip.sh record` is untested: I did not open the
  microphone.
- Real ATIS audio and real VHF reception (unchanged).
- The Wi-Fi-off served build and the tile-free map (the wind engineer's job; I wrote no app code).
- The full `npm test` and svelte-check this round.
- The current licence text on PDOK for the wijk map.
- Why CBS's Charlois has two parts.
- Whether "0645" is a time EHRD's ATIS would actually broadcast.
- DCMR staffing per shift.

Sources: [Visitatierapport DCMR 2024](https://omgevingsdienst.nl/wp-content/uploads/2024/10/Visitatierapport-DCMR-Milieudienst-Rijnmond-2024.pdf), [Ridderkerk eindrapportage (search result)](https://raad.ridderkerk.nl/Documenten/Bijlage-4-Eindrapportage-Ridderkerk-1.pdf), [PDOK CBS wijken en buurten 2024 OGC API](https://api.pdok.nl/cbs/wijken-en-buurten-2024/ogc/v1/collections/wijken), KNMI header in `data/blackout/knmi344-2017-01.csv`.
