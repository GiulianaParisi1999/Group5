# 01: Shelter in place in a smoke plume, with a queryable knowledge graph

Status: done
Assignee: Ozgun Balaban (with Claude)

## What

Base case: the Lichtstraat fire in Eindhoven (former Philips Lighting Application Center), Saturday
13 May 2023, reported about 18:30. Two NL-Alerts (about 19:00 and 20:05) said: close windows and
doors, switch off ventilation. The alerts went to the centre, then west (Strijp-S, Hurk, Hanevoet,
Veldhoven). That evening the measured wind at Eindhoven airport turned from north-east to south,
west and north-west.

The prototype (`/shelter`) answers, for every building in the area: did smoke reach it, did the
alert reach it, how much smoke got inside given its age, and from when it should air out. It
compares the alerts as sent with per-building advice. A knowledge graph (Oxigraph, in the browser,
offline) links the buildings, neighbourhoods, sensitive sites, the event, guidance and the model's
answer, and is queried with SPARQL.

## Acceptance criteria

- [x] Dataset script for the base case from open data (BAG, CBS buurten, KNMI 370, ERA5 lid, DUO,
      LRK); saved in `data/shelter/`, served from `static/shelter/`.
- [x] Model: outdoor plume every 5 minutes with the measured wind; one-zone indoor air per
      building with an air change rate by building era; alerts as sent vs per-building advice;
      tests.
- [x] Knowledge graph built in the browser from the data and the model's answer; ready-made
      questions; free SPARQL; buildings in answers outlined on the map.
- [x] `/shelter` page: time slider and play, three views (outside, inside as sent, inside with
      advice), alert areas over time, sensitive sites, a building's three curves.
- [x] Works without a network once served (no tiles, no fonts, no remote APIs at run time).

## Comments

**Verify** · 2026-12-10 · branch `shelter-01`

| Criterion | Check | Result |
| --- | --- | --- |
| Dataset | `node scripts/shelter-data.js --fetch` | 67,930 buildings, 104 buurten, 120 sites, 36 weather hours; 6.7 MB (1.8 MB gzipped) |
| Model | `node --test src/lib/shelter/*.test.js` | 5/5 pass; a full run of both scenarios takes about 0.5 s |
| Graph | 6 ready-made queries | 597,559 triples, loaded in 1.6–1.7 s in a worker; each query under 70 ms |
| Page | Browser at 1600×950: 19:45 outdoor, 00:00 inside as sent, a building picked from a query result | Smoke goes WSW at 19:45 (matching the second alert's area) and SE at midnight (not alerted); fly-to, outline and curves work |
| Offline | Read the code: no remote fetch at run time except the news links | pass; not run with Wi-Fi off |

Headline numbers (model against model, assumed smoke strength 150 g/s PM2.5): 139,209 people had
smoke outside their home at ≥ 25 µg/m³; 73,912 of them were never in an alert area; per-building
advice cuts the indoor dose by 44%.

**Not checked:** Wi-Fi-off run, production build of the worker and WASM, accuracy against
measurements (none were published).
