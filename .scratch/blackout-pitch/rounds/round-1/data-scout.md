# Round 1 (second pass) · data scout

The harness re-ran round 1 after the overnight gate was added. The first version of this file
(the 20-stream catalogue and the silence ladder) is in commit `39541a2`; the mentors reviewed it.
This pass follows their steering: stop widening, deepen what the demo uses, name one adopter,
decide the map. Catalogue: `.scratch/blackout-pitch/data-streams.md` (new rows A6, A7; rewritten
B1, C1, section D; new section E).

## 1. Adopter, with source: the DCMR control room

Checked in the Provincie Zuid-Holland's Draaiboek Smog 2024 and the GS letter of 28 Jan 2025:
RIVM issues smog warnings; the province's smog e-mail address sits at the **DCMR meldkamer**,
staffed 24/7. That control room runs the draaiboek, follows the situation by consulting the LML
website, pages the province's duty official and forwards the RIVM message to the GGDs, the other
environmental services and regional media.

**Insight for the pitch (new, from the source):** the regional smog chain starts with an **RIVM
e-mail and a website**. In a global blackout the control room is staffed and responsible but
gets no input. Our page is what it can still run. So the adopter line is: "the DCMR control
room, which already runs the province's smog protocol 24/7". GGD is a recipient, not the owner.

## 2. ATIS: night operation, phrase format, a sample, and the chain working offline

- **Night:** ATIS "Rotterdam Information" 128.565 MHz is listed **H24** in the LVNL eAIP (AD
  2.18, seen in search results; the eAIP page gave us HTTP 403). The airport is open 24 h with ATC
  day and night; a night regime limits traffic 23:00–07:00 (airport FAQ). The 06:00–08:00
  window is covered.
- **Sample:** `data/blackout/atis-sample-synthetic.m4a` (24.5 s, 106 kB), **synthetic voice**
  (macOS `say`, "Daniel"), labelled as such. The wind in it (270°, 4 kt) is the measured KNMI
  344 hour 07–08 UTC on 24 Jan 2017, our story hour. Visibility, cloud, temperature and QNH in
  it are illustrative, not measured (said in `data/blackout/README.md`).
- **Chain, run on this laptop:** `whisper-cli` + `ggml-large-v3-turbo` (already on the laptop,
  1.6 GB) transcribed the clip correctly in 1.7 s; with radio-band filtering and noise added the
  wind line still came out right. `src/visualization/scripts/atis-parse.js` (new, no network,
  7 examples pass with `--test`) turns the text into `{dirDeg: 270, speedKt: 4, speedMs: 2.1}`.
  It handles spoken digits ("two seven zero"), "calm", "variable", gusts and "variable between".
  It never guesses: no wind phrase → nulls → the page falls down its ladder.
- **Honest limits:** not a real ATIS recording; no real VHF reception tested; not run with Wi-Fi
  off (the binaries are local). ATIS wind is in degrees magnetic **[assumed]**, about 1–2° off
  true **[assumed]**, below the model's 10° bins. Whisper runs natively, not in the browser: the
  demo needs the text handed to the page (paste, or a small local step). In-browser Web Speech in
  Chrome would need Google's servers, so it is not an option **[known behaviour, not tested]**.

## 3. Stored lid range and the full-year series: `data/plume/blackout-store.json` (100 kB)

Built by `src/visualization/scripts/blackout-store.js` (new) from the download cache already on
the laptop (`.cache/plume/`: KNMI 344 hourly 2015–2024 and ERA5 mixing height 2015–2024). No
network. Contents: lid percentiles per month × hour and per condition, wind-turn quantiles after
1–24 h, and the full year 2023 hourly (direction, speed, mixing height) so fallbacks can be tested
on 8,760 hours instead of 144. Source and licence are in the file (KNMI open data; ERA5 via
Open-Meteo, CC BY 4.0).

Two findings that change the design:

1. **The lid ensemble misses the low end.** On low-wind winter nights the ERA5 mixing height
   has p10 40 m, p25 65 m, median 120 m, p90 372 m (n = 2,747). The current ensemble starts at
   100 m. Proposal: **40, 65, 120, 220, 370 m** (the p10…p90 of that row). **Withdrawn in
   round 2:** 40 and 65 m are no-ops under the 100 m urban floor (`URBAN_MIN_MIX`) in `gaussian.js`. Whether a 40 m lid
   changes the low-stack vs. tall-stack ranking: not run by me; that is the test that matters.
2. **In light wind, the wind turns much more than the 2017 episode showed.** Ten years, starting
   at ≤ 2 m/s, p90 turn: 70° after 1 h, 90° after 3 h, 120° after 6 h, 140° after 12 h (an
   episode-only comparison figure stood here; withdrawn in round 2 because it cannot be
   reproduced). Proposal for the cone: half-width = this p90 for the age; past 12 h, all
   directions. **Superseded in round 2:** the team cone is the 10-year low-wind **p95**
   (90/110/120/140/160° at 1/2/3/6/12 h). This makes the "warn wider, never less" rule wider, and backed by 20,000 cases.

Caveat: ERA5 mixing height is a reanalysis estimate on a ~30 km grid, not a measurement. The cache
has no ERA5 values for Jan–Jun 2024 (nulls from Open-Meteo), so the full-year series is 2023.

## 4. Map decision

**Tomorrow: no tile map.** A MapLibre style with only our GeoJSON layers (CBS squares, sources,
sites, stations, plume) and no text layers needs no tiles, glyphs or sprite, so it cannot go
blank offline. PMTiles (Protomaps build, ODbL) stays a stretch: size for our 48 × 20 km domain
not measured; the only reference found is a Berlin extract of about 84 MB (a tutorial, not
checked), so tens of MB **[assumed]**. It also needs the `pmtiles` CLI from GitHub, which I did
not download.

## For the others

- **Wind engineer:** read `data/plume/blackout-store.json` (`lid.overall.lowWindNightWinter`,
  `wind.persistence.lowWindStart`, `seriesYear`) for the lid ensemble, the cone width and a
  full-year test. Copying it into `static/plume/` is yours to decide.
- **Ideator A / documenter:** adopter = DCMR control room (source above); the "smog chain starts
  with an e-mail" line; the 08:00 clip wind is 270° 4 kt from the stored hour.
- **Ideator B:** jury attack "your AI is just a parser": answer: the AI is the offline speech
  model listening to the radio; the parser only reads its words, and a person confirms.

## Files I wrote

- `.scratch/blackout-pitch/data-streams.md` (updated), this file.
- `src/visualization/scripts/blackout-store.js`, `src/visualization/scripts/atis-parse.js` (new).
- `data/plume/blackout-store.json` (100 kB), `data/blackout/atis-sample.txt`,
  `data/blackout/atis-sample-synthetic.m4a` (106 kB), `data/blackout/README.md` (source, licence).

## What I did not check

- The eAIP page itself (403); real ATIS audio; VHF reception at a city office; the Apple voice
  licence for demo use; magnetic variation at EHRD.
- Whether the DCMR control room's own systems (phone, pager) work without the Internet.
- PMTiles size; any effect of the new lid range on the model's ranking; `npm test` and
  `svelte-check` (my scripts sit in `scripts/`, outside the `src` that svelte-check includes).
