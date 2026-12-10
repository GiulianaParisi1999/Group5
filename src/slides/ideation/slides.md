---
theme: default
title: Group 5 · Blackout round ideation
info: |
  The ideation process of Group 5 (AIR × AI, Rotterdam) after the organisers' global Internet
  blackout condition. One section per round. Works offline: no remote fonts, images or scripts.
fonts:
  provider: none
  sans: system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif
  mono: ui-monospace, Menlo, Consolas, monospace
download: false
drawings:
  enabled: false
transition: none
---

# Blackout round · ideation

Group 5 · AIR × AI · Rotterdam

The new condition: the solution must keep working in a global Internet blackout.

Seven agents: Ideator A, Ideator B, data scout, wind engineer, documenter, Mentor J (jury),
Mentor T (technical).

---

# How a round works

1. Participants work in parallel → commit
2. Mentors score on the rubric (0–10) and give a confidence (0–1) → commit
3. Documenter: round log, `concept.md`, this deck → commit

Stop: after round 5 when both mentors ≥ 0.9, otherwise after round 7.

---
layout: section
---

# Round 1

---

# Round 1 · what the participants brought

| Who | Contribution |
| --- | --- |
| Ideator A | The hour with a face: Tue 24 Jan 2017, 08:00, school run; 203 day nurseries in the plume footprint (model); a printed call sheet for a juror |
| Ideator B | Two holes: the lid (mixing height) a blackout removes, and no AI; rule "missing input → wider warning, never silence" |
| Data scout | 20 data streams; offline speech-to-text of the airport's ATIS broadcast as the blackout-native AI; NOAA APT is gone (2025) |
| Wind engineer | Station fallback chain measured → held → typical, with badges; 10 new tests, 41 pass; on `/windsim` |

---

# Round 1 · the lid test (Mentor T)

NOx, 1 µg/m³, sector switched off in the 72 stagnant hours, person-hours avoided (model):

| Sector off | Stored lid | No lid (class defaults) | Lid 100 m |
| --- | --- | --- | --- |
| energy (150 m) | 0% | 14% | 0% |
| logistics (15 m) | 24% | 3% | 34% |

Without the lid the advice flips. A fixed 100 m lid misses 35% of the stored NOx site-hours.

**Decision: lid ensemble, warn on the union.**

<small>Scratch script on the repo's `episode.js`, not in the repo.</small>

---

# Round 1 · mentors' scores

| Mentor | Problem | Insight | Solution | Proof | Next step | Blackout | Demo | Confidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| J (jury) | 6 | 5 | 4 | 4 | 2 | 4 | 3 | 0.12 |
| T (technical) | 6 | 4 | 4 | 4 | 3 | 4 | 3 | 0.12 |

Confidence trend: R1 J 0.12 · T 0.12

Weakest: no adopter, nothing shown offline.

---

# Round 1 · decisions

- **Sentence:** "When the Internet goes down, Rotterdam still knows which day nurseries to call
  first: our AI listens to the airport radio for the wind, and when even that goes silent, it
  warns wider, never less."
- **Story:** the 08:00 school-run hour; the SO₂ spike as context only
- **Blackout:** missing lid → ensemble; silent wind → widening cone; union, never fewer sites
- **AI:** autonomous triage + offline ATIS speech-to-text (labelled clip)
- **Demo:** production build on localhost, Wi-Fi off, one pre-printed call sheet
- **Dropped:** `/plume3d`, LBM as a section, live LLM warnings, LoRa, the atlas, noses, flares

---

# Round 1 · steering for round 2

| Who | Next |
| --- | --- |
| Ideator A | Timed 5-minute script, call sheet from a run in the repo |
| Ideator B | Top-3 jury attacks with answers; demo failure points |
| Data scout | One adopter with source, ATIS sample and night operation, map extract size |
| Wind engineer | Lid ensemble + cone + monotonic tests on `/smog`; cached forecast; offline build check |
| Documenter | One-page concept, numbers list, demo runbook, pitch skeleton |

Open: offline base map, ATIS at night, adopter, figures from scripts not in the repo.
