# Data streams that survive a global Internet blackout

Owner: data scout. Started in round 1 (2026-12-10). One row per stream. Statuses:
**have it** (in the repo now), **tomorrow** (can get it before the pitch), **later** (after the
hackathon; needs hardware, a contract or another organisation).

Labels used in the cells: **[checked]** = confirmed on a web source or in the repo this round;
**[assumed]** = our reasoning, not confirmed; **[unknown]** = we do not know and say so.

The design rule: nothing at run time needs the Internet. A web search was used only to check
facts during the hackathon.

## A. Already stored in the app (works offline today)

| # | What | Who runs it | How it reaches us without Internet | Latency | What we store beforehand | Fallback when silent | Status |
|---|---|---|---|---|---|---|---|
| A1 | Wind climatology, Rotterdam Airport 2015–2024: 216 bins (10° × Pasquill class), frequency and harmonic-mean speed; 2.46% of hours calm or variable [checked in `data/plume/rotterdam.json`] | KNMI (station 344), binned by our `scripts/plume-data.js` | Shipped inside the static app (`static/plume/rotterdam.json`) | none (static) | Already stored | It *is* the fallback: sample plausible winds from it, weighted by frequency | have it |
| A2 | Industrial emissions 2024, 94 point sources, 6 pollutants, with assumed stack heights per sector [checked in repo] | Emissieregistratie (RIVM) | Shipped with the app | none; data is yearly | Already stored | Not a live stream; stays valid for the year | have it |
| A3 | Sensitive places: schools, childcare, care homes, hospitals; CBS 100 m population squares (19,890 squares, 1,369 sites) [checked in repo] | DUO, LRK, OSM, CBS via PDOK | Shipped with the app | none | Already stored | Not live | have it |
| A4 | Episode January 2017: 144 hours of KNMI weather + Luchtmeetnet NO2, SO2, PM10 at 11 Rijnmond stations [checked in repo] | KNMI, RIVM/DCMR (Luchtmeetnet), ERA5 via Open-Meteo | Shipped with the app | none | Already stored | Use as the replay/"drill" scenario in the demo | have it |
| A5 | Afrikaanderwijk building footprints for the wind solver [checked in repo, `data/windsim/`] | 3DBAG (TU Delft) | Shipped with the app | none | Already stored | Not live | have it |

## B. Pre-store before the blackout (one-off download now, then offline)

| # | What | Who runs it | How it reaches us without Internet | Latency | What we store beforehand | Fallback when silent | Status |
|---|---|---|---|---|---|---|---|
| B1 | Base map as one file (PMTiles extract of Rotterdam) plus local glyphs and sprite | OpenStreetMap / Protomaps or OpenMapTiles builds | Served from the same static folder as the app | none | One `.pmtiles` file for the Rotterdam bbox; size **[unknown]**, guess tens of MB at z≤15 **[assumed]**; fonts and style JSON | Without it the map is blank: the app should fall back to a plain vector outline (coastline, rivers, CBS squares already stored) | tomorrow (wind engineer / whoever owns `MapLibreMap.svelte`; needs `pmtiles` protocol in MapLibre) |
| B2 | Forecast cache: last 72 h Open-Meteo forecast fetched before the blackout | Open-Meteo (DWD ICON, KNMI HARMONIE etc.) | Saved in the browser (IndexedDB/localStorage) or as a JSON next to the app | Ages from 0 h at blackout to useless at about 72 h | The last forecast and its issue time | Show its age; after the horizon, drop to A1 climatology + local observations | tomorrow (code: `src/lib/plume/forecast.js` fetches it today, does not store it) **[checked in repo]** |
| B3 | 3D city models (3D Rotterdam LoD2, 3DBAG) for the demo district | Gemeente Rotterdam, TU Delft | Copy of the tiles for one district served locally | none | Only the tiles the demo views; size **[unknown]** | `/plume3d` without 3D buildings, or skip that page in the demo | later (not needed for the pitch) |
| B4 | RAMN weather-station history (Davis stations at Platform Zero, Hofbogenpark, EUR campus, De Zweth, Westmaas): 1-min NetCDF, CC BY 4.0 [checked: 4TU.ResearchData] | TU Delft / Ruisdael Observatory | Downloaded now; live data in a blackout only if the station logger is read locally | historic; updated every 2–3 months online | Per-station wind climatology inside the city (not at the airport) | Gives how city-centre wind relates to the airport (ratio per direction), useful to correct A1 | later (download size and the station-to-airport relation not checked) |

## C. Live streams that do not need the Internet

| # | What | Who runs it | How it reaches us without Internet | Latency | What we store beforehand | Fallback when silent | Status |
|---|---|---|---|---|---|---|---|
| C1 | Airport weather by voice: ATIS "Rotterdam Information", 128.565 MHz, H24 [checked: LVNL eAIP via search; older listings say 110.4 MHz, treat as outdated] | LVNL / KNMI at Rotterdam The Hague Airport | VHF airband radio; an RTL-SDR dongle (about €30–40 **[assumed]**) or any airband scanner at a city office; speech-to-text runs locally (e.g. a Whisper model on a laptop) → wind direction and speed | ATIS is updated about every 30 min or on change **[assumed, usual practice]** | Nothing; a small offline speech model and a parser for "wind 230 degrees 8 knots" | Last value with age on screen; after 2 h drop to forecast cache (B2) or climatology (A1) | tomorrow as a demo (record or simulate one ATIS message offline and parse it); real reception later. **Whether the airport keeps ATIS on air in a blackout is [assumed]: it is a local aviation safety service, not Internet-based** |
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

## D. What the app does when a stream goes silent (proposal for the wind engineer)

One ladder, applied per input, always shown on screen with the source and its age:

1. **Live** (C1, C3, C6, C7): use it. Show "live, 4 min old".
2. **Last known value** while it is fresh: wind up to about 1–2 h, air quality up to about 1 h
   **[assumed thresholds; to be argued, not measured]**. Show the age in amber.
3. **Forecast cache** (B2) while within its horizon. Show "forecast issued <time>, <age>".
4. **Climatology ensemble** (A1): draw N winds from the 216 bins weighted by frequency, or
   restricted to the bins near the last known direction; run the plume for each and show the
   spread ("in 8 of 10 plausible winds this school is in the plume"). Show it in red as
   "no live wind: plausible winds from 2015–2024".
5. Never invent a measurement: a silent air-quality station is drawn as "no data", not
   interpolated.

The stored climatology says the wind at the airport blows from 180°–270° (south to west) in
45.9% of the non-calm hours, with the most frequent 10° bin at 190° (5.6%) **[computed from A1;
the speeds stored are harmonic means per bin, so they are lower than arithmetic means]**.

## Sources checked this round

- EUMETSAT, EUMETCast flyer 2025 and DVB-S2 setup guide: https://www-cdn.eumetsat.int/files/2025-09/EUMETCast%20Flyer%202025.pdf , https://www-cdn.eumetsat.int/files/2020-04/pdf_eumetcast_dvbs2_setup_guide.pdf
- NOAA NESDIS, POES data suspension and decommissioning: https://www.nesdis.noaa.gov/news/suspension-of-poes-data-users-after-june-16-2025-and-decommissioning , https://ospo.noaa.gov/data/messages/2025/08/MSG_20250820_1410.html
- Port of Rotterdam hydro-meteo: https://www.portofrotterdam.com/en/operational-information/hydrometeo-data , https://maritime-executive.com/article/port-of-rotterdam-implements-internet-of-things-platform
- RAMN on 4TU.ResearchData: https://data.4tu.nl/datasets/f17c67b1-7636-461c-9eb2-87f6d0370d9f/1
- IALA, AIS meteorological and hydrographic data (FI 31): https://www.iala.int/asm/meteorological-hydrographic-data/
- LVNL eAIP EHRD (ATIS 128.565 MHz): https://eaip.lvnl.nl/web/2025-04-03-AIRAC/html/eAIP/EH-AD-2.EHRD-en-GB.html
