# Round 1 — data scout

Catalogue: `.scratch/blackout-pitch/data-streams.md` (20 streams in three tables: stored now,
pre-store, live without Internet; plus a section on the silence ladder). No `concept.md` existed yet, so I worked from
the brief, the blackout condition and the app as it is.

## What I found

1. **The app already carries more offline data than the blackout note suggests.**
   `static/plume/rotterdam.json` holds a 10-year KNMI wind climatology for Rotterdam Airport
   (2015–2024, 87,696 hours, 216 direction × stability bins), the 94 industrial sources, the
   sensitive sites and the CBS population squares. The January 2017 episode file holds 144 hours
   of weather and measured NO2/SO2/PM10 at 11 Rijnmond stations. All of this works offline today.
   What breaks is the base map, the forecast mode and the 3D tiles (as the blackout note says).

2. **The strongest live wind source without the Internet is the airport's own voice broadcast.**
   ATIS "Rotterdam Information" on 128.565 MHz, H24 (LVNL eAIP; older listings give 110.4 MHz,
   treat those as outdated). A €30-class software radio plus an offline speech-to-text model on a
   laptop turns "wind 230 degrees 8 knots" into a number the model can use. This is also an
   honest **AI** element that only exists *because* of the blackout. Assumed, not checked: that
   ATIS stays on air in a global Internet outage (it is a local aviation service).

3. **The port has 44 hydro-meteo sensors** (wind, visibility, tide) run with Rijkswaterstaat,
   with DCMR named as a user. Whether that IoT platform works without the public Internet is
   unknown. It is the best "next step" partner, not a demo item.

4. **Air quality is the weakest link.** Luchtmeetnet reaches us only through
   `api.luchtmeetnet.nl`. How DCMR's stations report to DCMR is unknown to me. In the blackout
   the honest design is: the model keeps running on emissions + wind, stations are drawn as
   "no data", and DCMR can phone or radio in hourly values that an operator types in.

5. **Facts that kill tempting pitch lines:**
   - NOAA-15/18/19 APT is gone (decommissioned June–August 2025, NOAA notices). Do not say
     "a cheap antenna gets NOAA images". Meteor-M LRPT on 137 MHz still exists.
   - EUMETCast (Meteosat by DVB-S2 dish) needs a ~1 m dish, a PC and a EUMETSAT licence
     token, and its uplink sits on the ground: it is resilient to *our* Internet loss, not
     guaranteed in a *global* one. A pitch line at most.
   - The Things Network needs the Internet; LoRa only helps with a private network server.

## Proposal for the concept (for the ideators and the documenter)

**A silence ladder, shown on screen**, per input: live → last known value (with age) → forecast
cache (with age) → **climatology ensemble** ("in 8 of 10 plausible winds this school is in the
plume") → never an invented reading. The ensemble needs no new data: it samples the 216 bins
already in the app. This turns "the sensors went silent" from a failure into the demo moment.

For the demo tomorrow, ranked by risk:

1. Pre-store the base map as one PMTiles file + local fonts (removes the blank map; biggest
   demo risk). Size for Rotterdam not checked.
2. Cache the last Open-Meteo forecast in the browser with its issue time (code exists in
   `src/lib/plume/forecast.js`; it only fetches today).
3. Climatology ensemble when the wind is silent (data in hand).
4. An "ATIS input": an operator types or pastes the wind, and (stretch) a recorded ATIS clip
   is transcribed offline. We have no real recording; if we use a synthetic clip, say so.

## Numbers I computed (from the repo, not invented)

- Calm or variable hours: 2,158 of 87,696 = 2.46%.
- Wind from 180°–270°: 45.9% of non-calm hours; most frequent bin 190° (5.6%), harmonic-mean
  speed 4.0 m/s. Harmonic means are lower than arithmetic means by construction.

## What I did not check

- PMTiles size for Rotterdam; whether MapLibre in this app version accepts the `pmtiles://`
  protocol without a plugin.
- Whether ATIS, the port's IoT platform, DCMR's station telemetry or NL-Alert keep running in a
  global Internet outage.
- Whether anyone broadcasts AIS FI 31 meteo messages near Rotterdam.
- RTL-SDR prices and AIS/ATIS reception quality in Rotterdam; nothing was tested on hardware.
- RAMN station data (TU Delft, CC BY 4.0) could correct the airport wind for the city centre;
  not downloaded.

## Files

- Wrote `.scratch/blackout-pitch/data-streams.md` and this file. No script or cached data file
  added this round: the useful offline data (climatology, episode) is already in the repo.
- Not committed by me: the harness commit step commits this round, as the user asked for a
  commit per step and no push.
