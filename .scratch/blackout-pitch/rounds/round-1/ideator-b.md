# Round 1 · Ideator B (contrarian and edge)

There is no `concept.md` yet, so this round I attack the line the repository already tells: a
browser app for Rotterdam (`/smog` episode triage with source tracing and a 72-hour forecast mode,
`/plume` port-stack screening, `/windsim` street-level LBM wind and NOx). The blackout story it
implies is "it is a static site, so it runs offline". I read `src/harness/*`, the app README,
`docs/index.md`, and the code in `lib/plume/` (`gaussian.js`, `climate.js`, `episode.js`,
`forecast.js`, `trace.js`). I did not run the app, the tests or a build.

## 1. Critique: where the jury yawns

1. **"It runs offline because it is a static build."** Every team with a web app can say this
   tomorrow, and most will. It answers "where does the computation run", not "who still gets
   helped". The jury will hear it ten times. It is the floor, not an edge.

2. **The blackout hits our weakest input, not our strongest.** Checked in the code:
   - The forecast mode is `fetch` to `api.open-meteo.com` (`forecast.js`). In a blackout `/smog`
     falls back to replaying **January 2017**. A replay of 2017 helps nobody in a blackout in
     2026.
   - Our headline insight ("under the lid it is the low stacks that reach people, not the big
     emitters") depends on the **mixing height**, which comes from ERA5 / Open-Meteo, the input
     a blackout takes away first. Without it, `mixingHeight()` uses the per-class defaults in
     `gaussian.js`: E 400 m, F 200 m. The 2017 episode had lids down to 15 m (floored at 100 m).
     With a 200–400 m default lid, the 100–150 m refinery and power stacks may come back under
     the lid, and the "cut the low stacks" advice could flip. I have not run this case; it is
     the first thing the wind engineer or data scout should test. If it flips, our insight is
     not blackout-proof, and the jury's technical member will find that in one question.
   - Base map tiles (OpenFreeMap) and the 3D city (`tiles3d.js`, remote 3D Tiles) are remote.
     Offline, the plume overlay floats on a blank canvas. `/plume3d` is out of the demo.

3. **Distribution is the real blackout problem, and we have not touched it.** Computing a warning
   on a laptop at DCMR is easy. Getting it to a school head in Pernis or a care home in
   Hoogvliet with no Internet is the hard part. Our app has no output channel except a screen.

4. **Where is the AI?** We claimed AIR × AI. The plume model is Briggs/Pasquill Gaussian, the wind
   solver is lattice Boltzmann, the triage is ranking and thresholds. All good engineering, none
   of it AI. A juror from the AI track will ask, and "the agents helped us code it" is not an
   answer. This is our weakest rubric fit (Solution: "fits AIR × AI").

5. **Proof is fragile.** Our own README says: magnitudes 6 to 400 times lower than measured,
   hourly timing r ≈ 0, stacks assumed per sector, source-ranking Spearman ρ = 1.0 on four
   stations. Honest, and we must keep it honest, but "four stations ranked right" is a thin number
   to stand on. The pitch should lean on what the model is for (ranking whom to warn and whom to
   ask), not on concentrations.

6. **Too many routes.** Four impressive pages do not make a five-minute story. The LBM wind is
   the wow, the smog triage is the use, and they are not connected in the pitch yet.

**What another team does better.** From the brief's matrix (my reading of the slide text, could
be wrong), Team 10 has AIR × Data-driven Buildings & Cities, our nearest rival. The generic
blackout answer any team will give is "LoRa mesh of cheap sensors + offline PWA". It looks
concrete, but it needs hardware nobody has on stage. We should not compete there; we should win on
the part they will skip: what to decide when the data stops, and how the decision reaches people.

## 2. The edge

**"Our model was built before the Internet existed. It does not need it."**

That is literally true of our physics, and it is a line a juror can repeat:

- The Pasquill classes (1961) and the Turner rules (1964) were made to get stability from what a
  person can observe: wind, cloud, time of day. Our `pasquill(u10, radiation, cloud)` in
  `climate.js` already takes cloud in **octas** (what a human observer reports) and a radiation
  level that maps to "strong / moderate / slight sun". So a person at a window, or a sailor on a
  ship in the port, can feed the triage: Beaufort force for wind speed, a flag or a chimney for
  direction, octas for cloud.
- Concentration is linear in emissions, and `climate.js` already computes fields per
  direction × stability bin (216 bins, 1 g/s per stack). So **every answer the triage can give
  can be computed before the blackout** and stored as a small lookup table, or printed.

The edge is not "runs offline". It is **graceful degradation by design, with the uncertainty on
screen**: every input that goes silent drops to a stated fallback, and the warning gets more
cautious, never silent.

### Degradation ladder (blackout mechanics)

| Level | What is left | Wind and stability | Lid (mixing height) | Runs on | Output |
| --- | --- | --- | --- | --- | --- |
| 0 | Internet | Open-Meteo forecast, KNMI | forecast BLH | laptop, browser | screen |
| 1 | Local network, no Internet | a local anemometer on the LAN (assumption: DCMR, the port authority or a school roof has one we could read locally; not checked) | two thermometers, street and high-rise roof: roof warmer than street at night means an inversion, so a low lid (proxy, not a lid height) | laptop with the stored app | SMS tree, NL-Alert text, radio script |
| 2 | No instrument | a person: Beaufort force, direction from a flag or smoke, cloud in octas, day or night → Turner rules | stored climatology of the lid per stability class and month (data scout; ERA5, to be pre-stored), or run both a low and a default lid and warn the union | phone, the same static app or a tiny lookup page | SMS, calls, radio |
| 3 | No power for devices | the same observations | the same rule | **paper**: a printed "smog atlas", one page per weather state | posters, phone tree on landlines, radio |

Rule for silence: **a missing input never means "no warning"**. It means "assume the worse of the
plausible values and say so" (for the lid: low). Each answer carries a badge: *measured*,
*observed by a person*, *assumed*.

What stays true in a blackout and what I assume:

- Assumption: a global Internet blackout is not a power blackout and not a mobile-network outage.
  SMS and voice may keep working where the operator's core does not depend on the Internet;
  NL-Alert uses cell broadcast, not the Internet. Not checked how either behaves when the
  Internet is down; a mentor or the data scout should confirm or we say "assumed".
- Assumption: RTV Rijnmond is the regional calamity broadcaster. I believe so; not checked.
- The emitter registry, population squares, schools, day nurseries and care homes are already
  stored with the app (`data/plume/rotterdam.json`, about 0.5 MB). That is the pre-stored
  "who to protect" layer, and it does not go silent.

## 3. Alternatives and twists

### A. "Smog Atlas": the triage, precomputed and printable (twist on the current line)

Precompute the triage for every weather state the city can have: direction bins × stability
classes × two lid classes (low, default). For each state: which schools, nurseries and care homes
to warn first, and which facilities to ask to cut back. Ship it three ways:

1. in the app, as a lookup that answers in milliseconds on a phone (no worker, no GPU);
2. as a printed atlas (an A5 page per state, a wind-rose index on the cover);
3. as pre-written message texts per state, short enough for SMS or a cell-broadcast message,
   and a 20-second radio script.

Demo moment: airplane mode on, on stage. A team member reads Beaufort 2 from the south-west,
overcast, night. The phone shows the state, the six schools to call, the three facilities to ask.
Then the same page held up in print.

Open check: how many states, and how many pages. 36 directions × 6 classes × 2 lids = 432; too
many for paper. 12 sectors (30°) and only the stable, low-wind classes that matter for smog
(E, F, and D at low wind) would be about 12 × 3 × 2 = 72 pages, still a lot. Probably the atlas
covers only stagnant states, since that is when it matters. I have not computed it.

**Better than the current line?** Yes. It keeps all the physics we have, and it turns "runs
offline" into "works with no device at all". It costs little code: the per-bin fields exist.

### B. "Noses as sensors": complaint-driven source tracing (twist)

When the measurement network's data cannot be fetched, residents still smell things. DCMR (the
Rijnmond environmental agency) already takes odour complaints (my understanding; not checked how
they work today). A complaint is a point, a time and a description. `trace.js` already ranks the
facilities that could explain a reading at a point under the observed wind with a ±45° cone. Feed
it complaints instead of station readings: several complaints in an hour narrow the cone. Runs on
one laptop in the control room; complaints arrive by phone, SMS or radio.

**Better?** As the second half of the pitch, yes: it closes the loop (people → model → action),
and it is the "sensor goes silent" answer with a human replacement. Alone, no: it is reactive.
Weak spot: needs a smell-to-pollutant mapping we do not have; SO₂ and some VOCs smell, NOx little.

### C. Where the AI goes (needed, whatever line we take)

Options, most defensible first:

1. **On-device language model as the translator** of the triage into warnings: Dutch, English,
   and the main other languages of Rotterdam South, in plain words for parents and care staff,
   in SMS length and radio length. Runs on a laptop with a small open-weights model, no cloud.
   Honest framing: the physics decides, the AI phrases. Feasible by tomorrow only if someone
   already has a local model running (not checked). Fallback: the texts are generated beforehand
   per atlas state and stored, so even this degrades to paper.
2. **AI parsing of human observations**: a free-text or voice report ("windy from the sea,
   grey sky, smells like rotten eggs in Pernis") turned into Beaufort, direction, octas and a
   complaint point for A and B. Same local model.
3. A learned surrogate of the LBM street wind (instant on a phone). Good research story, not
   doable honestly by tomorrow. Drop for the pitch.

### D. "The port flares when the network fails" (rejected)

Hook: a global outage disrupts industrial control and monitoring, plants trip, flares light up,
emissions spike exactly when monitoring goes dark. Strong story, but I have no evidence for it,
and it invites a question we cannot answer. Do not use unless the data scout finds a documented
case.

### E. LoRa mesh of sensors at schools (rejected as the lead)

Every team will say it, we have no hardware, and it does not answer the lid problem. Mention at
most as "next step".

## 4. Recommendation

Keep the physics and the Rotterdam data; change the story from "a model on a screen" to
**"a smog warning that survives the Internet: it degrades from forecast to window to paper, and
always tells you whom to warn first."**

Concretely, for the next rounds:

1. **Lead with A (Smog Atlas)**, close with B (noses as sensors) as the loop back, and put the AI
   in C1 (local translator of the warning). One sentence: *"When the Internet goes down, our
   triage still tells Rotterdam which schools and care homes to warn first: from a forecast, from
   a person at a window, or from a printed page."*
2. **Test the lid fallback first** (wind engineer or data scout): rerun the January 2017 stagnant
   hours with the lid removed (class defaults) and with a "low lid" fallback, and see whether the
   "low stacks, not big emitters" finding survives. If it does not, the fallback must be "assume a
   low lid", and that becomes part of the story, not a hole in it.
3. **Make the demo map offline**: a local base map (for example a vector extract of Rotterdam
   stored with the app) or a plain outline layer from data we already have. Without it, the
   airplane-mode demo looks broken.
4. **Cut `/plume3d` and most of `/windsim` from the five minutes.** Keep one 10-second shot of the
   LBM wind as the wow, if it runs offline (it should: it is client-side; check the base map).
5. Every number on a slide comes from a run we did; the badges *measured / observed / assumed*
   appear in the demo itself.

## 5. Open questions for the mentors

1. Is "the model predates the Internet, so it does not need it" a strong enough insight for the
   jury, or does it sound like an excuse for not using AI?
2. Is the on-device language model (C1) enough AI for the AI theme, or will the jury want AI in
   the decision itself? If the latter, what is honest and doable by tomorrow?
3. How far may we assume SMS, voice and NL-Alert keep working in a "global Internet blackout"?
   Should the pitch show a paper-only path to be safe?
4. Is the printed atlas a wow or a gimmick on stage? Would a juror prefer the live phone in
   airplane mode, the paper, or both side by side?
5. Who is the adopter we name: DCMR (control room, complaints), GGD Rotterdam-Rijnmond
   (health warnings), the Veiligheidsregio (NL-Alert), or schools directly? One name, not four.
6. Mentor T: is the two-thermometer inversion proxy (street versus high-rise roof) sound enough to
   mention, or does it invite a physics question we cannot answer?

## What I did not check

- Did not run the app, tests or build; the lid-default effect on the 2017 finding is reasoned
  from the code, not computed.
- Did not verify how NL-Alert, SMS, RTV Rijnmond or DCMR complaint handling work during an
  Internet outage.
- Did not check whether any local weather station or tower thermometer is reachable without the
  Internet.
- The reading of the team matrix slide (Team 10 = AIR × Data-driven) is from flattened slide
  text and may be wrong.
