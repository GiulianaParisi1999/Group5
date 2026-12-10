# Data streams that survive a global Internet blackout

Owner: data scout. Started in round 1 (2026-12-10). One row per stream. Statuses:
**have it** (in the repo now), **tomorrow** (can get it before the pitch), **later** (after the
hackathon; needs hardware, a contract or another organisation).

Labels used in the cells: **[checked]** = confirmed on a web source or in the repo this round;
**[assumed]** = our reasoning, not confirmed; **[unknown]** = we do not know and say so.

The design rule: nothing at run time needs the Internet. A web search was used only to check
facts during the hackathon.

**Round 1, second pass (harness re-run).** Mentors asked: stop widening, deepen the three streams
the demo uses (airport wind by voice, stored lid, stored wind statistics), name one adopter,
decide the map. New rows: A6, A7. Rewritten: B1, C1, section D. New: section E (adopter).

**Round 2.** Mentors: no new streams, no PMTiles; prove the offline chain. No row added. Changed:
A7 and C1 (the ATIS chain run with the network denied, timed, six more voices: one silent wrong
answer found), section D (the team cone is the 10-year low-wind **p95**; the 40/65 m lid proposal
is withdrawn: no-op under the 100 m floor), section E (the control room's own words and its
phone and pager path, assumed). New: section F (the offline demo checklist) and two small stored
files, `data/blackout/knmi344-2017-01.csv` and `data/blackout/atis-whisper-cases.json`.

**Round 4.** No rows added or changed (mentors: stop catalogue work). Clip time now 0655; stage steps for people are in `data/blackout/stage-checklist.md`; the wijk licence (CC BY 4.0) was checked on PDOK.

**Round 3.** Catalogue work stopped (Mentor J). No row added, no row changed. Three stored files
landed and belong to rows already here: A1 now also has a month × UTC-hour wind climatology
(direction 36 bins, speed on the app's ladder, direction × speed) in
`data/plume/blackout-store.json` `wind.climatology`; B-section stored map data
`data/blackout/cbs-wijken-2024.geojson` (CBS wijk outlines, 215 kB) and
`data/blackout/site-wijk.json` (wijk per site, 24 kB); C1 has the pitch script at 260°
(`data/blackout/atis-pitch-260.txt`) and a record-and-run tool (`scripts/atis-clip.sh`). Details
and sizes: `rounds/round-3/data-scout.md`.

## The three streams the demo uses

| Demo input | Stream | Live path in a blackout | Stored fallback | Status |
| --- | --- | --- | --- | --- |
| Wind | C1 ATIS voice → local Whisper → parser (`src/lib/plume/atis.js`) → a person confirms | VHF airband receiver at the control room | A6 persistence cone (10-year low-wind p95), A1 climatology | chain runs with the network denied to the process, 1.4–3.4 s per clip on this laptop (A7, section F); real reception later |
| Lid (mixing height) | none live | none (no blackout-proof source found) | A6 lid percentiles from ERA5 2015–2024 | have it (A6) |
| Sites, sources, people | A2, A3 | not live | stored | have it |

## A. Already stored in the app (works offline today)

| # | What | Who runs it | How it reaches us without Internet | Latency | What we store beforehand | Fallback when silent | Status |
|---|---|---|---|---|---|---|---|
| A1 | Wind climatology, Rotterdam Airport 2015–2024: 216 bins (10° × Pasquill class), frequency and harmonic-mean speed; 2.46% of hours calm or variable [checked in `data/plume/rotterdam.json`] | KNMI (station 344), binned by our `scripts/plume-data.js` | Shipped inside the static app (`static/plume/rotterdam.json`) | none (static) | Already stored | It *is* the fallback: sample plausible winds from it, weighted by frequency | have it |
| A2 | Industrial emissions 2024, 94 point sources, 6 pollutants, with assumed stack heights per sector [checked in repo] | Emissieregistratie (RIVM) | Shipped with the app | none; data is yearly | Already stored | Not a live stream; stays valid for the year | have it |
| A3 | Sensitive places: schools, childcare, care homes, hospitals; CBS 100 m population squares (19,890 squares, 1,369 sites) [checked in repo] | DUO, LRK, OSM, CBS via PDOK | Shipped with the app | none | Already stored | Not live | have it |
| A4 | Episode January 2017: 144 hours of KNMI weather + Luchtmeetnet NO2, SO2, PM10 at 11 Rijnmond stations [checked in repo] | KNMI, RIVM/DCMR (Luchtmeetnet), ERA5 via Open-Meteo | Shipped with the app | none | Already stored | Use as the replay/"drill" scenario in the demo | have it |
| A5 | Afrikaanderwijk building footprints for the wind solver [checked in repo, `data/windsim/`] | 3DBAG (TU Delft) | Shipped with the app | none | Already stored | Not live | have it |
| A6 | **Blackout store** `data/plume/blackout-store.json` (100 kB): (1) ERA5 mixing height p10/p50/p90 per month × UTC hour, 2015–2024; percentiles for all hours, low-wind hours (KNMI FH ≤ 2 m/s), low-wind nights, low-wind winter nights; (2) KNMI 344 wind-direction turn after 1–24 h, p50/p75/p90/p95, all hours and low-wind starts; (3) the full year 2023 hourly (direction, speed, mixing height) for testing fallbacks [checked: computed by `scripts/blackout-store.js` from the download cache] | KNMI (344), ECMWF/Copernicus ERA5 via Open-Meteo | File next to the app; build with `node scripts/blackout-store.js` (no network) | none (static) | Already stored | It gives the widths of the fallback cone and the bounds of the lid ensemble from data, not from a choice | have it (not yet copied into `static/`; wiring is the wind engineer's) |
| A7 | **ATIS sample**: `data/blackout/atis-sample-synthetic.m4a` (106 kB, synthetic voice, labelled) + script + parser (now `src/lib/plume/atis.js`, CLI `scripts/atis-parse.js`, 7 examples pass). Round 2: `data/blackout/atis-whisper-cases.json`, six more whisper transcripts (other voices and winds, radio band + noise) with the safe answer per case; one (Indian-English voice, "two niner zero … gusting two two") comes out as **90°, gust 2 kt: a confident wrong wind**. **Licence:** the macOS licence allows system voices only for personal, non-commercial projects and excludes public sharing [checked: Apple SLA wording via search; current macOS text not read], so the m4a is for team tests only; for the pitch a team member reads `atis-sample.txt` into the laptop mic | Team; wind from KNMI 344, 24 Jan 2017 07–08 UTC | File | none | Already stored | Demo stand-in for real reception, always labelled "synthetic" or "read by a team member" | have it (clip for tests); pitch clip: tomorrow (a teammate's voice, 1 min) |

## B. Pre-store before the blackout (one-off download now, then offline)

| # | What | Who runs it | How it reaches us without Internet | Latency | What we store beforehand | Fallback when silent | Status |
|---|---|---|---|---|---|---|---|
| B1 | Base map. **Decision for tomorrow: no tile map.** Draw only what is stored (CBS squares, sources, sites, stations, the plume) on a plain background, with a MapLibre style that has GeoJSON sources only and no text layers, so it needs no tiles, no glyphs, no sprite. PMTiles extract is the stretch: Protomaps basemap build, ODbL (OpenStreetMap) | OpenStreetMap / Protomaps | Same static folder as the app | none | For the stretch: one `.pmtiles` file for the model domain (about 48 × 20 km, lon 3.95–4.65, lat 51.82–52.00, from `rotterdam.json` grid), plus glyphs if labels are wanted. Size **[unknown]**: the only reference found is a Berlin extract of about 84 MB at full zoom (a tutorial, not checked); our domain is of similar area, so tens of MB **[assumed]**; capping at z13–14 roughly halves it per zoom level dropped **[from the same source, not checked]** | If the tile file fails to load, the stored layers still draw; the map is never blank | plain background: tomorrow (wind engineer, `MapLibreMap.svelte` / `PlumeMap.svelte` style); PMTiles: later (needs the `pmtiles` Go CLI from GitHub and the `pmtiles` npm protocol; not downloaded by us) |
| B2 | Forecast cache: last 72 h Open-Meteo forecast fetched before the blackout | Open-Meteo (DWD ICON, KNMI HARMONIE etc.) | Saved in the browser (IndexedDB/localStorage) or as a JSON next to the app | Ages from 0 h at blackout to useless at about 72 h | The last forecast and its issue time | Show its age; after the horizon, drop to A1 climatology + local observations | tomorrow (code: `src/lib/plume/forecast.js` fetches it today, does not store it) **[checked in repo]** |
| B3 | 3D city models (3D Rotterdam LoD2, 3DBAG) for the demo district | Gemeente Rotterdam, TU Delft | Copy of the tiles for one district served locally | none | Only the tiles the demo views; size **[unknown]** | `/plume3d` without 3D buildings, or skip that page in the demo | later (not needed for the pitch) |
| B4 | RAMN weather-station history (Davis stations at Platform Zero, Hofbogenpark, EUR campus, De Zweth, Westmaas): 1-min NetCDF, CC BY 4.0 [checked: 4TU.ResearchData] | TU Delft / Ruisdael Observatory | Downloaded now; live data in a blackout only if the station logger is read locally | historic; updated every 2–3 months online | Per-station wind climatology inside the city (not at the airport) | Gives how city-centre wind relates to the airport (ratio per direction), useful to correct A1 | later (download size and the station-to-airport relation not checked) |

## C. Live streams that do not need the Internet

| # | What | Who runs it | How it reaches us without Internet | Latency | What we store beforehand | Fallback when silent | Status |
|---|---|---|---|---|---|---|---|
| C1 | Airport weather by voice: ATIS "Rotterdam Information", 128.565 MHz, **H24** [checked: LVNL eAIP EHRD AD 2.18 as quoted in search results; the eAIP page itself returned HTTP 403 to us]. The airport is open 24 h with air traffic control day and night; a night regime limits traffic 23:00–07:00 [checked: airport FAQ]. So the 06:00–08:00 school-run window is covered. Phrase: "Wind 270 degrees, 4 knots", "wind calm", "wind variable 3 knots", "gusting 25 knots", "variable between 240 and 300 degrees" [ICAO practice; ATIS wind is a 2-min mean in degrees magnetic, **assumed**, variation at Rotterdam about 1–2° E **assumed**] | LVNL (ATC), KNMI sensors at Rotterdam The Hague Airport | VHF airband receiver (an RTL-SDR or a scanner) at the control room; `whisper-cli` 1.9.2 with `ggml-large-v3-turbo` (1.62 GB, on this laptop) transcribes; the parser reads the wind; a person confirms [checked round 2: clip → ffmpeg → whisper → parser → JSON with outbound network denied by `sandbox-exec`, 1.39–2.31 s wall time for the 24.5 s clip, 3 runs; Wi-Fi itself not switched off] | ATIS updated about every 30 min or on change **[assumed]** | Speech model (1.6 GB) and parser on the laptop; the 128.565 frequency | Last ATIS value with its age; then the persistence cone from A6 | pipeline: have it (synthetic clip); live reception: later. **Whether ATIS stays on air in a global outage is [assumed]**: it is local radio, but its data chain inside the airport was not checked |
| C2 | KNMI automatic weather station 344 itself (10-min wind) | KNMI | Today it goes to KNMI De Bilt over KNMI's network **[assumed]**; in a blackout only reachable on site, through the airport | 10 min | Nothing | As C1 | later (needs an agreement with KNMI or the airport) |
| C3 | Port hydro-meteo network: 44 sensors (wind speed, direction, visibility, tide), run with Rijkswaterstaat; DCMR is a listed user [checked: Port of Rotterdam / Maritime Executive] | Port of Rotterdam Authority + Rijkswaterstaat | Runs on the port's own IoT platform; whether that platform works without the public Internet is **[unknown]**. A city–port link (dedicated line, or a USB stick by courier) is the plausible path **[assumed]** | minutes if a link exists | Mast positions and heights (to place them in the model) | Mark mast as silent; use the remaining masts; no mast → A1/B2 | later (needs the port; ask the mentor if anyone knows the platform) |
| C4 | AIS from ships, VHF 161.975 / 162.025 MHz | Ships (mandatory transponders); receivers anyone can run | RTL-SDR + `AIS-catcher` or similar, decoded on a laptop; no Internet needed **[checked in general knowledge, not tested by us]** | seconds | Ship-type emission factors (to turn positions and speeds into a moving NOx source) | Ships disappear → use the yearly shipping share as a constant (we do not have that number yet) | later (live); a recorded sample for the demo is possible only if one exists offline |
| C5 | AIS meteo/hydro messages (Message 8, DAC 1, FI 31: wind, gust, visibility, water level) [checked: IALA/IMO SN.1/Circ.289 define it] | Shore stations, if they broadcast it | Same receiver as C4 | minutes | Nothing | As C3 | later; **whether Rijkswaterstaat or the port broadcasts FI 31 near Rotterdam is [unknown]** |
| C6 | Luchtmeetnet / DCMR air-quality stations (NO2, PM10, PM2.5, O3) in Rijnmond | RIVM and DCMR | Today they reach the public through `api.luchtmeetnet.nl` (Internet). The path from station to DCMR is **[unknown]** (possibly telemetry over mobile or leased lines). In a blackout: DCMR reads its own stations on its own network, or a technician reads the logger; the numbers reach the city office by phone, radio or courier **[assumed]** | 1 h (hourly values) if a link exists; hours by courier | Station locations (have, A4) and their typical levels per wind direction (can be derived from A4 for January 2017 only) | Show "no measurement" on the station; the model keeps running on emissions + wind; never invent a reading | later (needs DCMR) |
| C7 | Low-cost sensors on a local network: Sensor.Community-type PM sensors or our own boxes, sending to a local server; or LoRa/LoRaWAN with a gateway and a local network server (e.g. ChirpStack on a laptop) | Residents, schools, the city | Wi-Fi to a local server, or LoRa radio to a gateway in the building; The Things Network itself depends on the Internet, a private network server does not **[assumed, standard LoRaWAN architecture]** | 1–5 min | Calibration against the nearest Luchtmeetnet station (done before the blackout) | Sensor silent → grey it out; flag readings that jump; low-cost PM is uncertain in fog and high humidity **[known limitation, not measured by us]** | later (hardware); a replay of stored values could stand in for the demo, clearly labelled |
| C8 | Weather satellites: Meteosat via EUMETCast (DVB-S2 broadcast, Ku-band dish ~1 m class, PC, EUMETSAT licence token) [checked: EUMETSAT flyer and setup guide] | EUMETSAT | Satellite broadcast straight to a dish; no Internet. **Caveat:** the uplink sits at a ground station; whether it keeps running in a global outage is [unknown] | ~minutes for images | Nothing; licence and token before | Lose the cloud images; wind comes from C1/C3/B2/A1 | later (hardware, licence; a nice line in the pitch, not a demo) |
| C9 | Polar satellites by small antenna: Meteor-M 2-3 / 2-4 LRPT on 137 MHz, decodable with an RTL-SDR and SatDump **[assumed for the decoder]**. **NOAA-15/18/19 APT is gone**: decommissioned June–August 2025 [checked: NOAA NESDIS notices] | Roscosmos/Roshydromet (Meteor) | VHF antenna + SDR | a few passes a day | Nothing | Images only; they do not give surface wind directly | later; do not put NOAA APT in the pitch |
| C10 | Broadcast radio weather (FM/DAB+ news bulletins), Coast Guard VHF/NAVTEX marine forecasts | Broadcasters, Kustwacht | Ordinary radio | hours | Nothing | Human-read; an operator can type the forecast wind into the app | later; **frequencies and whether bulletins continue are [unknown]** |
| C11 | NL-Alert cell broadcast to reach residents | Rijksoverheid via mobile operators | Cell broadcast over the mobile network, not the Internet **[assumed: needs the mobile network itself to be up]** | minutes | Pre-written message templates per triage level | Sirens, local radio, door-to-door | later (an output channel, not a data input; belongs to ideator A's story) |

## D. What the app does when a stream goes silent (numbers for the wind engineer)

One ladder per input, always on screen with source and age. The widths now come from ten years of
data (A6), not from one episode.

**Wind.** KNMI 344, 2015–2024, turn of the wind direction after L hours, p90 (p95)
**[computed, A6; KNMI directions are in 10° steps, so p50 = 10° is the resolution]**:

| Hours since the last wind | 1 | 2 | 3 | 6 | 12 | 24 |
| --- | --- | --- | --- | --- | --- | --- |
| All hours (n ≈ 83,500) | 30° (50°) | 50° (70°) | 60° (80°) | 80° (110°) | 110° (140°) | 130° (160°) |
| Starting with wind ≤ 2 m/s (n ≈ 19,600–20,300) | 70° (90°) | 80° (110°) | 90° (120°) | 120° (140°) | 140° (160°) | 150° (170°) |
**Team cone (round 2, agreed with Mentor T):** half-width = the **low-wind p95**, 90/110/120/140/160°
at 1/2/3/6/12 h, past 12 h all directions. It is out of sample (ten years, not the 2017 episode it
is checked on). The episode-only p90 figures quoted in round 1 are withdrawn: they cannot be
reproduced. The wind engineer reads the table from `blackout-store.json` in code
(`ensemble.js`, round 2, working tree). Calm or variable: 2.46% of hours (1,553 calm, 605 variable).

**Lid.** ERA5 mixing height over Rotterdam, 2015–2024 **[computed, A6]**, metres:

| Hours | n | p5 | p10 | p25 | p50 | p75 | p90 | p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| All | 83,304 | 70 | 110 | 245 | 525 | 870 | 1,175 | 1,360 |
| Wind ≤ 2 m/s | 22,203 | 35 | 50 | 85 | 160 | 315 | 580 | 780 |
| Wind ≤ 2 m/s, night | 13,773 | 30 | 40 | 70 | 125 | 220 | 375 | 487 |
| Same, Dec–Feb | 2,747 | 30 | 40 | 65 | 120 | 220 | 372 | 480 |
| 2017 episode (144 h) | 144 | | 25 | | 130 | | 395 | max 615 |

Consequence, corrected in round 2: on a stagnant winter night ERA5 puts the lid under 100 m in
more than a quarter of hours (p25 = 65 m), but the model floors every lid at
`URBAN_MIN_MIX = 100 m` (`gaussian.js`), so 40 m and 65 m members are the same as 100 m. The
round-1 proposal (40/65 m members) is **withdrawn**. Say the floor instead: "ERA5 says 20–40 m at
the story hour; over a warm city we assume at least 100 m". Use the table for the top of the
ensemble only (p90 372 m, so a 400 m member covers it).

Caveat: ERA5 boundary-layer height is a reanalysis value at ~30 km grid, not a measurement; night
values are known to be uncertain **[general knowledge, not checked against a ceilometer here]**.
The cache has no ERA5 values for Jan–Jun 2024 (Open-Meteo returned nulls); the stats use the rest.

**Air quality.** Never interpolated; a silent station is "no data".

## E. Who acts on a smog warning in Rijnmond (the adopter)

**The control room (meldkamer) of DCMR Milieudienst Rijnmond** [checked: Provincie Zuid-Holland,
GS letter of 28 Jan 2025 and Draaiboek Smog 2024]:

- RIVM issues smog warnings and alarms (active public information is mandated to RIVM).
- The province's smog e-mail address is housed at the DCMR control room, staffed 24 h a day,
  including weekends. The control room carries out the Draaiboek Smog 2024, follows the
  situation by "regularly consulting the LML website", pages the province's duty official, and
  forwards the RIVM message to the regional GGDs, the other environmental services, and regional
  papers, radio and TV.
- PM10 thresholds in the 2024 draaiboek: moderate smog 70 µg/m³, severe 100 µg/m³.

**Insight for the pitch:** the whole regional smog chain starts with **an RIVM e-mail and a
website** (luchtmeetnet.nl). In a global Internet blackout the DCMR control room is staffed and
responsible but receives nothing. Our page is what that control room can still run. The pager
(semafoon) and the phone are its outputs; whether they work without the Internet is **[assumed]**.

Round 2, the control room's own words (Draaiboek Smog 2024, §2.3, read in the PDF text): the
meldkamer "volgt de situatie, raadpleegt regelmatig de site van het LML". On an RIVM smog press
message it alerts the province's duty department by **semafoon** (pager), tells Communication
**by telephone**, forwards the message by e-mail to the GGDs, the other environmental services and
a list of regional papers, radio and TV, and puts it on the DCMR website. Of these paths, pager
and telephone do not need the public Internet **[assumed: national paging and telephony run on
operators' own networks; not checked for DCMR]**; e-mail and the website do. A national backup
for crisis bodies exists, the Noodcommunicatievoorziening (NCV, KPN), which lasts at least 4 h on
copper and 8 h on fibre [checked: Veiligheidsregio Groningen letter, 2025]; **whether DCMR is an
NCV participant is [unknown]**: no participant list found.

## Sources checked this round

- EUMETSAT, EUMETCast flyer 2025 and DVB-S2 setup guide: https://www-cdn.eumetsat.int/files/2025-09/EUMETCast%20Flyer%202025.pdf , https://www-cdn.eumetsat.int/files/2020-04/pdf_eumetcast_dvbs2_setup_guide.pdf
- NOAA NESDIS, POES data suspension and decommissioning: https://www.nesdis.noaa.gov/news/suspension-of-poes-data-users-after-june-16-2025-and-decommissioning , https://ospo.noaa.gov/data/messages/2025/08/MSG_20250820_1410.html
- Port of Rotterdam hydro-meteo: https://www.portofrotterdam.com/en/operational-information/hydrometeo-data , https://maritime-executive.com/article/port-of-rotterdam-implements-internet-of-things-platform
- RAMN on 4TU.ResearchData: https://data.4tu.nl/datasets/f17c67b1-7636-461c-9eb2-87f6d0370d9f/1
- IALA, AIS meteorological and hydrographic data (FI 31): https://www.iala.int/asm/meteorological-hydrographic-data/
- LVNL eAIP EHRD (ATIS 128.565 MHz): https://eaip.lvnl.nl/web/2025-04-03-AIRAC/html/eAIP/EH-AD-2.EHRD-en-GB.html
- Provincie Zuid-Holland, GS letter on the Draaiboek Smog 2024 (28 Jan 2025): https://www.zuid-holland.nl/publish/besluitenattachments/draaiboek-smog-2024/gs-brief-aan-ps-draaiboek-smog-2024-dos-2024-0001096.pdf
- Provincie Zuid-Holland, Draaiboek Smog 2024 (sections 2.1–2.3): https://www.zuid-holland.nl/publish/besluitenattachments/draaiboek-smog-2024/draaiboek-smog-2024.pdf
- Rotterdam The Hague Airport, FAQ (open 24 h, night regime 23:00–07:00): https://www.rotterdamthehagueairport.nl/en/veelgestelde-vragen/general/
- PMTiles extract sizes (Berlin example): https://pyviz-tutorial.readthedocs.io/en/latest/protomaps/extract.html ; CLI: https://docs.protomaps.com/pmtiles/cli
- Rotterdam sunrise and noon altitude, January 2017 (almanac check for `scripts/sun-check.js`): https://www.timeanddate.com/sun/netherlands/rotterdam?month=1&year=2017
- Apple macOS licence, system voices clause (older versions, via search): https://www.apple.com/legal/sla/docs/macOS1012TouchID.pdf
- Veiligheidsregio Groningen, continuity of communication infrastructure (NCV 4 h / 8 h): https://veiligheidsregiogroningen.nl/app/uploads/2025/11/13.4.-Continuiteit-communicatie-infrastructuur-.pdf

## F. Offline demo checklist (round 2)

What must be on the laptop before the Internet goes, measured on this laptop on 2026-12-10.
"Network denied" means `sandbox-exec` with outbound IP traffic denied to the process; the Wi-Fi
was not switched off (that would also cut the agents off).

| # | Item | Path | Size | Checked |
| --- | --- | --- | --- | --- |
| 1 | Built app (static) | `src/visualization/build/` | 25 MB, 146 files | `npm run build` (prebuild + vite) ran **with network denied**, exit 0, 5.0 s, on a copy of the working tree in the scratchpad (round-2 changes in progress included). Prebuild without `--fetch` only copies saved data, so it needs no network |
| 2 | Saved data the prebuild copies | `data/plume/rotterdam.json` (528 kB), `episode-2017-01.json` (24 kB), `osm-care.json`, `data/windsim/` | < 10 MB | read in the scripts: no fetch without `--fetch` |
| 3 | Node and the build tools (only to rebuild) | node v26.13.1, `src/visualization/node_modules/` | 333 MB | present |
| 4 | A static server for `build/` | e.g. `python3 -m http.server` (Python 3.12.7 present) or `npx vite preview` | — | **not run by me** (no servers this round) |
| 5 | Speech model | `~/.cache/whisper/ggml-large-v3-turbo.bin` | 1,624,555,275 B (1.6 GB), sha256 `1fc70f77…e2bc69` | used offline |
| 6 | Speech binary | `/opt/homebrew/bin/whisper-cli` → `whisper.cpp 1.9.2` + `libggml` (Homebrew) | 8.5 MB (+ ggml libs) | used offline |
| 7 | Audio conversion | `/opt/homebrew/bin/ffmpeg` | 51 MB | used offline |
| 8 | The clip | `data/blackout/atis-sample-synthetic.m4a` (tests only) or a teammate's recording (pitch) | 106 kB | chain 1.39–2.31 s, network denied |
| 9 | Parser | `src/lib/plume/atis.js`, CLI `scripts/atis-parse.js` | small | `--test` 7/7 |
| 10 | Printed call sheet | paper | — | not made yet (Ideator A) |

**What still needs the Internet in the built app** (strings found in `build/`): `tiles.openfreemap.org`
(the base style in `MapLibreMap.svelte`, `PlumeMap.svelte`, `WindMap.svelte`: the map goes blank
offline until the GeoJSON-only style lands); `api.open-meteo.com` (the 72 h forecast mode on
/smog: must fail quietly and fall back); `unpkg.com`, `www.gstatic.com`,
`raw.githubusercontent.com` (loaders.gl and Draco decoder CDNs), `api.cesium.com`,
`3dbag.fsn1.your-objectstorage.com`, `www.3drotterdam.nl` (the 3D page). Skip /plume3d in the
blackout demo. Other URLs in the build are links in text (sources, licences), not fetched.

The command chain for the clip, as run:

```sh
ffmpeg -loglevel error -y -i data/blackout/atis-sample-synthetic.m4a -ar 16000 -ac 1 atis16.wav
whisper-cli -m ~/.cache/whisper/ggml-large-v3-turbo.bin -l en -nt -np -f atis16.wav \
  | node src/visualization/scripts/atis-parse.js
```

