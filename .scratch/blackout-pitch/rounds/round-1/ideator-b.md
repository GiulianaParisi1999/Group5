# Round 1 · Ideator B (contrarian and edge)

Run of round 1 against the `concept.md` that now exists (sentence: "our AI listens to the airport
radio for the wind, and when even that goes silent, it warns wider, never less"). I read
`src/harness/*`, `concept.md`, the round-1 log and mentor files, `data-streams.md`, and the code
in `lib/plume/` (`gaussian.js`, `episode.js`, `trace.js`). I followed Mentor J's steering for my
role: attack the converged concept from the jury's side, give the hardest questions with answers,
check the rival, name one cut, and do not widen the option space. I bring one twist, not a new
product.

**I ran one thing:** a scratch Node script that calls the repo's own `gridConcentration`,
`sample` and `TRAVEL_HOURS` on the bundled `rotterdam.json` and `episode-2017-01.json` (script
in the appendix, so anyone can re-run it). Everything marked **[model]** below comes from it.
Scope of every number: one hour (Tue 24 Jan 2017, 08:00 local = 07:00Z, episode index 103: wind
270°, 2 m/s, class C, lid 40 m floored to 100 m), PM10, level 5 µg/m³, industrial sources only,
stack heights assumed per sector (app README). The stored hour reproduces Ideator A's figures
exactly (386 sites, 203 day nurseries, 153 schools, 26 care homes), which is a check on the script.
I did not run the app, a build or the tests.

## 1. Critique: the weakest claim is "warns wider, never less"

It sounds safe. In our own model it turns the triage into "call everyone" within an hour of
wind silence, and one part of the planned fallback is not cautious at all.

### 1a. "Wider" means everyone, fast **[model]**

Lid ensemble (100/150/200/300/400 m + class default) × speed {1, 2, 3} m/s × a cone around the
last known direction (310°, the reading 3 h earlier), half-width = the wind engineer's p90
direction change for that hold time. 1,369 sensitive sites in the dataset.

| Wind input at 08:00 | Sites on the list | of which day nurseries | True-hour sites on it |
| --- | --- | --- | --- |
| Measured direction and speed (stored hour) | 386 | 203 | 386 / 386 |
| Fresh direction only (speed unknown) | 545 | 285 | 386 / 386 |
| Last direction, 1 h old (±40°) | 1,188 | 632 | 386 / 386 |
| Last direction, 3 h old (±60°) | 1,323 | 702 | 386 / 386 |
| Last direction, 6 h old (±90°) | 1,340 | 711 | 386 / 386 |
| No wind at all (all 36 directions) | 1,340 | 711 | 386 / 386 |

After one hour without wind the list holds 87% of all sensitive sites in the region; after
three hours 97%. That is honest, and it never misses a site, but it is no longer triage: an
NL-Alert to all of Rijnmond does the same without any model or AI. A juror who does the
arithmetic will say so.

### 1b. "Low speed" is not cautious in this code **[model, checked in code]**

`concept.md` says the silent-wind fallback uses "low speed". In `gaussian.js` line 179 the reach
of each plume is `min(60 km, u · 3600 · travel)` with `TRAVEL_HOURS = 6`. A low speed shortens
the plume, so it drops the far sites:

| 1 m/s instead of an ensemble of speeds | Sites on the list | True-hour sites on it |
| --- | --- | --- |
| Fresh direction (270°), 1 m/s, lid ensemble | 257 | **98 / 386** |
| Last direction ±60°, 1 m/s, lid ensemble | 960 | **213 / 386** |
| Last direction ±75°, 1 m/s, lid ensemble | 1,025 | **273 / 386** |

So the rule "a missing input widens the warning" is violated by the very fallback meant to
implement it: with a known direction and a guessed low speed, 288 of the 386 sites of that hour
fall off the sheet. The monotonic test the wind engineer is asked to write must include speed,
and the fallback must be a speed ensemble (or the longest reach), not "low speed".

### 1c. The other soft spots (short)

1. **The airport at 06:30.** The decision is taken before 08:00. Rotterdam The Hague Airport has
   a night closure (the concept lists it as open). The scout reads ATIS as H24 in the eAIP; I
   have not checked whether the broadcast is live or automated at 06:30, nor whether it runs
   when flights stop in a global outage. If a juror from Delft knows the airport, this is the
   first question.
2. **Airport wind ≠ port wind.** KNMI 344 is at the airport, north-west of the city; the
   sources are in the port to the south-west. Under a stagnant lid local winds differ. Our whole
   model already uses 344, so this is not new, but the sentence now makes the airport the hero.
3. **"Our AI listens to the radio" is a commodity.** Speech-to-text of a robot voice reading a
   fixed phrase ("wind 270 degrees 4 knots") is Whisper plus a regular expression. An AI juror
   will ask what *we* built. On its own it is the weakest possible AI claim, and it is in the
   one sentence.
4. **The insight is a 2 × 3 table.** "Low stacks, not big chimneys, but only if you know the
   lid, and the blackout takes the lid away" is true and good for Q&A, but no juror repeats a
   conditional. It also adds a second message (throttle sources) to a pitch whose blackout
   message is "call these nurseries".
5. **386 calls are not a call sheet.** Even the best case (measured wind) lists 386 sites. At an
   assumed 2 minutes per call that is about 13 operator-hours **[assumed]**. The sheet must be
   ranked and cut to what one room can phone before 08:00, and the concept does not say how.

### What the rival does (check of the matrix reading)

From the flattened text of slide 19 (my reading; the cell layout is lost, so this may be wrong):
AIR row: Team 5 = AI (us), Team 10 = Data-driven Buildings & Cities. FIRE row: Team 6 = Linked
Data, Team 9 = AI, Team 4 = Data-driven. Likely shows, **[assumed]**, not checked with anyone:

- **Team 10 (AIR × Data-driven Buildings & Cities)**: indoor air or ventilation in buildings,
  sensors, a dashboard. Their blackout answer is strong and simple: a building management system
  already runs locally, so "the building closes its own air intakes". If they say it, our answer
  is that their building needs to be told *when* and *which* building; we are that signal.
- **Teams 9 and 4 (FIRE × AI, FIRE × Data-driven)**: smoke plumes and evacuation. They may use
  a plume too. Our difference must be the blackout mechanic, not "we have a plume".
- **Everyone**: "it is a static build / a PWA / a LoRa mesh". Not our edge (already dropped).

## 2. The edge: the agent knows what it does not know, and asks for the one number worth most

Turn 1a from a weakness into the insight. The same ensemble that makes the list explode also
tells us, before anyone picks up a radio, **which missing input is worth most**. Starting from
"no wind at all" at 08:00 (1,340 sites), expected list size if one input becomes known
(uniform over the ensemble members; stability held at the stored class C) **[model]**:

| If we learn… | Expected list | Reduction |
| --- | --- | --- |
| nothing | 1,340 | – |
| the lid | 686 | about half |
| the wind speed | 1,150 | about one seventh |
| **the wind direction** (to 10°) | **97** | **about 14×** |

At this hour the true direction (270°) is a bad one (it blows over the city), so the realised
gain is smaller: 1,340 → 545 with direction only, → 386 with direction and speed (table 1a).
Uniform weighting over 36 directions flatters the expected value, because many directions blow
out to sea; it should be weighted by the stored KNMI 344 climatology. Not done.

What this gives the pitch:

- **Insight a juror can repeat, backed by our data:** *"In a blackout, one number from the
  radio, the wind direction, is worth more than every other input together: it cuts the call
  list from 1,340 sites to a few hundred."* It is surprising, it is ours, and it is exactly the
  blackout question ("what do you do when sensors go silent").
- **A real answer to "where is the AI":** the autonomous triage is an agent that keeps deciding
  with whatever is left, shows what each missing input costs, and **asks for the observation
  with the highest value** ("get me the wind direction: it would cut the list by about 90%").
  Value-of-information reasoning is a textbook AI decision method; speech-to-text is only its
  ears. Honest framing: no learned model of our own; physics ensemble plus a decision rule.
- **A demo that goes the right way:** instead of watching the list grow (sad, and it ends at
  "everyone"), the demo starts in the blackout with the list at 1,340 and a prompt "most valuable
  input: wind direction"; the ATIS clip plays, the agent hears "270", the list collapses to 545;
  the speed comes in, it drops to 386; the top of the ranked sheet is printed. The jury watches
  information buy back precision.

### Blackout mechanics that make it real

| Question | Mechanic | Status |
| --- | --- | --- |
| What runs locally | Production build on localhost; ensemble and ranking in a Web Worker; speech-to-text on the laptop | ensemble: my Node run, 648 members took about 7 s single-threaded on this Mac **[measured once]**; in-browser: not built |
| What is stored | Sources, sites, squares, 10-year KNMI 344 climatology, the episode (already in the app); plus a precomputed per-direction × stability table of site hits so the phone version is a lookup | table: not built; size not computed |
| Sensor goes silent | The input moves from *measured* to an ensemble over its plausible range (direction cone by age, speed set, lid set), badge on screen; the list is the union, ranked | lid ensemble and cone planned (wind engineer); speed ensemble: my proposal (1b) |
| Which input to fetch | Expected list size per missing input, shown as "most valuable next observation" | computed in my script only |
| Second ear, same pipeline | Marine VHF weather from the Coastguard (Kustwacht) as a second voice source if the airport is silent at 06:30 **[assumed: I believe it broadcasts weather on VHF at set times; not checked]** | not checked |
| Output | Ranked sheet cut to call capacity; the rest of the union goes to a broadcast channel (regional radio, NL-Alert) **[assumed channels]**; paper always | ranking exists in `/smog`; the cut does not |

## 3. Alternatives and twists

1. **Twist (recommended): value of information.** As in section 2. Builds on the planned
   ensemble; adds one function (expected union size per missing input) and reverses the demo
   direction. Better than the current line: yes, because it fixes the "warn everyone" collapse,
   gives the AI juror a method rather than a commodity, and gives one number for the insight.
2. **Twist: two tiers on the sheet.** "Call" (top of the ranking, cut to what the room can phone
   before 08:00) and "broadcast" (the rest of the union). It keeps "never less" honest without
   pretending 1,300 calls happen. Better: yes, as a detail inside 1, not as a story.
3. **Alternative not recommended: drop the ensemble and rank by agreement** ("call first the
   sites in the plume in most plausible winds"). I tested it (an earlier run of the same script, cone
   ±30° and ±60° around 310°, 1 m/s, lid ensemble): no site is in the plume in half of the
   members, and the sites in at least a quarter of them include at most 2 of the 386 true-hour
   sites **[model]**. Not re-run with the speed ensemble. Plumes are narrow, so agreement ranking points at the
   wrong place. Worse than the current line; record it so nobody proposes it again.

## 4. Recommendation

1. **Change the insight, keep the product.** Replace the lid table as the headline with the
   value-of-information line (one number). Keep the lid result as the Q&A answer to "what about
   the mixing height" and as proof that we tested our own model.
2. **Rewrite the sentence around asking, not only listening.** Proposal to test:
   *"When the Internet goes down, our AI still knows which nurseries to call first: it works out
   which single number it is missing, gets it from the airport radio, and until then warns
   everyone who could be downwind."*
3. **Fix 1b before anything is shown:** silent speed is an ensemble (or the longest reach),
   never "low"; add the speed case to the monotonic test.
4. **Cut from the pitch: the source-throttling lever** ("which low stacks to ask to cut back").
   It is a second message, it flips with the lid, and in a blackout the control room's first
   job is the call sheet. Keep it as one line in "next step" or in Q&A.
5. **Cap the sheet.** The printed call sheet shows the top of the ranking that one room can
   phone in 90 minutes (number to set with the adopter, **[assumed]** for now), and says the rest
   go to broadcast.

## 5. Top Q&A attacks with the answers we have (ranked)

| # | Juror | Question | Answer now | Gap |
| --- | --- | --- | --- | --- |
| 1 | Technical | "With the wind gone, your list is everyone. What is the triage worth?" | Exactly: 1,340 of 1,369 sites. So the agent asks for the direction first; that alone cut it to 545 at 08:00, missing none of the 386 of that hour. | Only one hour computed; needs the climatology-weighted figure and a second hour |
| 2 | AI | "Speech-to-text is a commodity. What is your AI?" | An agent deciding under missing inputs: ensemble over what it does not know, value of information to choose what to fetch, ranking to choose whom to call. The radio is its ears. | Value of information not in the app yet; must be built or shown as a computed slide |
| 3 | Technical | "Your model is 6–400× below the stations and hourly r ≈ 0. Why trust any list?" | We rank who is downwind of the industrial sources; we never give a level. The direction argument holds whatever the magnitude. | Ranking skill against stations is thin (four stations); say it |
| 4 | Blackout | "Is the airport radio on at 06:30, and is the airport wind the port's wind?" | ATIS listed H24 (eAIP, scout); 344 is the wind the whole model already uses. | Night operation not checked; second voice source not checked |
| 5 | Demo | "Show it with Wi-Fi off." | Planned: production build on localhost. | Map tiles, speech model files and the ensemble time on the pitch laptop all untested offline |

Demo failure points, in order of risk: (1) blank base map offline (OpenFreeMap hard-coded in
three map components, per Mentor J); (2) the speech model not loading offline (model files must
be local; size not checked) — fallback: show the transcript made beforehand and say so;
(3) ensemble latency on stage — fallback: precompute the 08:00 ensemble; (4) `npm run build`
runs `prebuild` scripts — I did not check that they work without the network.

## 6. Open questions for the mentors

1. Mentor J: is the value-of-information line ("one number from the radio is worth more than
   everything else") a stronger insight for the jury than the lid table? Can it carry the AI
   claim, or does the jury still want a learned model?
2. Mentor T: is a speed ensemble {1, 2, 3} m/s with the 6 h travel cap the right cautious
   fallback, or should the travel cap itself be lifted when speed is unknown?
3. Mentor T: is a uniform weighting over directions acceptable for a demo number, or must it be
   the KNMI 344 climatology (and per stability class) before it goes on a slide?
4. Both: is reversing the demo (list shrinks as inputs arrive) clearer than the planned widening
   cone, or should we show both in 20 seconds each?
5. Both: do we cut the source-throttling lever from the five minutes?
6. Data scout (via the mentors): does ATIS at Rotterdam run at 06:30, and is there a second
   voice weather source (Coastguard VHF) we may name?

## What I did not check

- Only one hour, one pollutant (PM10), one level (5 µg/m³); stability was held at the stored
  class (C) in every ensemble, although stability is also unknown in a blackout.
- The cone half-width uses the wind engineer's p90 direction changes from the 2017 episode
  (taken from `concept.md`, not recomputed). I assumed the ATIS direction equals the stored
  hourly direction exactly; ATIS rounds to 10° and is a 2-minute mean.
- Expected values weight all 36 directions equally, not by climatology.
- Airport night operation, Coastguard VHF broadcasts, NL-Alert and phone behaviour in an
  Internet outage, the call-time figure, the rival teams' actual topics.
- I did not run the app, the build or the tests, and changed no code.

## Appendix: the script (re-run to check)

Saved outside the repo at
`/private/tmp/claude-501/s/503668755021/scratchpad/ideator-b/voi.mjs`; run from
`src/visualization` as `node <script> "$PWD" PM10 5` (about 7 s). Core of it:

```js
const { gridConcentration, kgPerYearToGPerS } = await import(root + '/src/lib/plume/gaussian.js');
const { sample } = await import(root + '/src/lib/plume/exposure.js');
const { TRAVEL_HOURS } = await import(root + '/src/lib/plume/episode.js');
const sources = d.sources.map(s => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy,
  q: kgPerYearToGPerS(s.emissions[pol] ?? 0), group: 0 }));
const H = 103; const [t, dir, u10, stab, mix] = e.hours[H];   // 2017-01-24T07:00Z
const lastDir = e.hours[H - 3][1];                             // 310°
const hit = (met) => { const g = gridConcentration({ sources, grid: d.grid, met, groups: 1,
  travel: TRAVEL_HOURS })[0]; return sites.map(s => sample(g, d.grid, s.x, s.y) >= level); };
const lids = [100, 150, 200, 300, 400, undefined];
// ensemble members: direction in the cone (step 10°) × lids × speeds {1,2,3}; list = union
// value of information: average union size over members sharing one value of the input
```
