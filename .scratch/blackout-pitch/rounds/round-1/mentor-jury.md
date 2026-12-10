# Round 1 · Mentor J (jury and pitch)

I read the harness README, the brief, the blackout condition, the four round-1 files, the data
scout's catalogue and the wind engineer's diff (commit 39541a2). There is no `concept.md` yet.
What I checked myself: `npm test` in `src/visualization` gives 41 pass, 0 fail; `gaussian.js`
has the lid defaults E 400 m and F 200 m when `met.mix` is missing (line 40–41, 98), as Ideator B
says; nothing in `src/lib` uses `localStorage` or IndexedDB, so no forecast is cached; all three
maps (`MapLibreMap.svelte`, `PlumeMap.svelte`, `WindMap.svelte`) load their style from
`tiles.openfreemap.org`. What I did not check: the app with the network off, a production
build, any of the figures Ideator A computed (I take them as reported, from a script that is not
in the repo), the station panel in a browser.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 6 | Real and local: a measured 326 µg/m³ SO₂ at Geulhaven, a school-run hour, named site classes. But the "who suffers" is still a modelled count with a fictional manager, and the blackout problem (warnings stop reaching people) is stated by A and B, not yet owned by the team. |
| Insight | 5 | "Under the lid the low stacks reach people, not the big ones" is a real jury-surprise line. It is not yet blackout-proof: without a stored lid the code uses 200–400 m and nobody has run whether the finding survives. Until then it is a liability in Q&A. |
| Solution | 4 | Three different one-sentences this round (A: USB stick and call list; B: degrade from forecast to window to paper; scout: silence ladder). AIR × AI fit is weak: physics plus ranking. No team decision yet. |
| Proof | 4 | Good honest numbers exist (401,080 residents, 203 nurseries at 08:00 Tue 24 Jan; 41 tests). But the model is 6–400× below measured levels, the curtailment percentages were not re-run, and nothing has been shown working offline. |
| Next step | 2 | No adopter named. DCMR, GGD, Veiligheidsregio, schools are all floated. A juror wants one name and one first action. |
| Blackout resilience | 4 | One real piece of code (wind station fallback with badges) and a strong design idea (a missing input makes the warning wider, never silent). But it was built on `/windsim`, not on `/smog` where the story lives; the map is blank offline; the forecast is not cached; nothing has been shown with Wi-Fi off. |
| Demo readiness | 3 | Today an airplane-mode demo would show a blank map and a 2017 replay. No print path, no offline base layer, no rehearsed five-minute run. |

**Confidence that this entry wins among eleven teams: 0.12.** The raw material is better than
most teams will have (real Rotterdam data, a client-side model, a surprising finding, an honest
team), but the entry has no single story, no shown blackout moment and no AI answer yet.

## Verdict

A strong round of thinking and a weak round of convergence. Ideator A found the hour with a face
(08:00, school run, after a stagnant night) and the paper-in-the-juror's-hand moment, which is
the best wow idea so far. Ideator B found the two holes that would sink us in Q&A: the lid that
a blackout removes, and "where is the AI". The data scout found the one AI element that exists
*because* of the blackout (offline speech-to-text of the airport's ATIS voice broadcast) and
killed a tempting false line (NOAA APT is gone). The wind engineer shipped clean, tested code,
but on the wrong page for the pitch, and with a fallback (the most common wind, 240°) that is
the least cautious choice in a smog episode: the 2017 smog wind was easterly, so falling back to
a south-westerly moves the plume away from the people we are warning. That contradicts B's rule
"less information never hides a site". Next round must pick one story, wire the ladder into
`/smog`, and show the demo with the network off.

The sentence I want a juror to repeat, as a proposal for the team to test:
**"When the Internet goes down, Rotterdam still knows which day nurseries to call first: our AI
listens to the airport radio for the wind, and when even that goes silent, it warns wider,
never less."**

## Must fix (before round 2 closes)

1. **Decide one story and one sentence.** Recommendation: A's hour and persona as the spine, B's
   rule "missing input → wider warning, never silence" as the blackout mechanic, the scout's ATIS
   speech-to-text as the AI. Documenter writes it into `concept.md` as the decision.
2. **Run the lid test.** The January 2017 stagnant hours with (a) the stored lid, (b) no lid
   (class defaults), (c) a "low lid" fallback. Report whether "low stacks, not the big ones"
   survives. If it flips under (b), the rule is "missing lid → assume low" and we say so.
3. **Fix the fallback direction rule.** In a warning system the fallback for a silent wind is
   not the most common wind; it is the union of plausible winds (held value ± measured
   persistence spread, then the climatology ensemble), and a site warned under the held wind
   stays warned. Show it as "X of N plausible winds".
4. **Put the ladder on `/smog`,** the page of the story: cached forecast with its age, then held
   or typed wind, then ensemble, each with the measured / held / typed / assumed badge.
5. **Offline base layer.** Either a PMTiles extract or a plain outline from data we hold. A blank
   map on stage after "turn Wi-Fi off" kills the wow.
6. **Answer "where is the AI" in one sentence** that is honest. My view below.
7. **Name one adopter** and the first thing they do with it on Monday.

## Drop

- `/plume3d` and the 3D tiles from the pitch (remote, not blackout-safe, not the story).
- The LBM street wind as a pitch section; keep at most one 10-second shot, and only if it runs
  offline with a base layer.
- An LLM that writes warning texts live during the emergency. If language AI appears, texts are
  generated beforehand per state and checked by a person.
- LoRa mesh, EUMETCast, Meteor LRPT, AIS ships as demo items: next-step lines at most.
- "It runs offline because it is a static build" as the blackout answer: every team will say it.
- "Noses as sensors" (B's option B) for this pitch: no smell-to-pollutant mapping, reactive,
  eats time.
- Any use of concentrations as health levels. Present the triage as a ranking (who first),
  never as what people breathed.
- The 432- or 72-page printed atlas. One printed call sheet for one hour is the prop.

## Answers to the ideators' open questions (my view as juror)

- **Where is the AI?** The brief's title is "Autonomous Triage": our triage is that, and we should
  say the word. The visible AI should be one thing only, and blackout-native: an offline speech
  model on the laptop turns the airport's ATIS voice ("wind 230 degrees 8 knots") into model
  input. That is AI that exists because the Internet is gone, and it is checkable. Use a recorded
  or synthetic clip and say which.
- **Which hour:** the modelled PM10 08:00 Tue 24 Jan as the story, the measured 326 µg/m³ SO₂ as
  the "it happens here" proof. Agree with A.
- **Printed sheet on stage:** yes, printed beforehand from the same page, handed to one juror.
  It survives a projector failure. Do not depend on a printer on site.
- **SMS, NL-Alert, radio:** say "assumed to work, since they do not need the Internet", and show
  a paper path so the story does not depend on the assumption.
- **One adopter:** pick the one who already owns smog warnings in Rijnmond (data scout to find
  out whether that is DCMR or GGD) and say "their control room".

## Guidance per participant

**Ideator A.** Do: write the five-minute run as a timed script (problem 45 s, insight 45 s,
solution and live blackout demo 2 min, proof 45 s, next step 30 s), using only figures from runs
that are in the repo. Mock up the A4 call sheet (top ten sites, hour it starts, what to do, data
badges). Pick the persona's site after the lid test, since the ranking may change. Stop: adding
more output channels to the table; it is long enough. Expect: a script that a teammate could
read aloud in under five minutes, and the sheet as a file.

**Ideator B.** Do: attack the converged concept from the jury's side: the three hardest questions
a technical juror and an AI juror will ask, each with the answer we have or the gap. Check the
rival claim from the brief (the matrix reading) and say what the AIR × Data-driven team is likely
to show. Stop: generating new alternatives (atlas, noses, flares); the option space is open
enough. Expect: a short list of Q&A attacks with answers, and one cut you would make from the
pitch.

**Data scout.** Do: find out who issues smog warnings in Rijnmond (DCMR, GGD, Veiligheidsregio)
and how, so we name one adopter. Get or make one ATIS sample we may use (a real recording if
legal and available offline, otherwise a synthetic one, labelled) and the exact phrase format to
parse. Get the size and licence of a Rotterdam PMTiles extract. Stop: widening the catalogue;
20 streams is more than the pitch can use. Expect: one adopter with source, one ATIS sample, a
map extract decision.

**Wind engineer.** Do, in this order: (1) the lid test on the 2017 stagnant hours (stored, none,
low) and report whether the finding survives; (2) replace "typical wind" as a single fallback by
the plausible-wind union for the regional model, with the "warned stays warned" property tested;
(3) wire the ladder into `/smog`, including a cached forecast with its age. Stop: further
`/windsim` work until `/smog` is blackout-ready. Expect: test output, the lid result as a table,
and a check of the page with the network really off (or say plainly you could not).

**Documenter.** Do: write `concept.md` as one page with the decision taken (story, sentence,
blackout mechanic, AI piece, adopter), the open risks (lid test, AI, offline map) and who owns
each. Keep the three rejected one-sentences in a "considered" list so we do not relitigate them.
Start the pitch skeleton now, five slides on the brief's structure, even if most are
placeholders. Stop: summarising every file at length. Expect: a concept a juror would understand
in 60 seconds of reading.
