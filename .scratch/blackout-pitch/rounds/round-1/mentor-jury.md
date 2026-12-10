# Round 1 (second pass) · Mentor J (jury and pitch)

**Note on the round number.** The harness re-ran round 1 after the overnight gate was added. My
first round-1 review is in git (`1ddc768`); this file replaces it and reviews the second pass of
the four participants. The documenter decides how to log it.

I read the harness README, the blackout condition, `concept.md`, and the four round-1 files of
this pass. Checked myself: `npm test` in `src/visualization` gives **53 pass, 0 fail**;
`node scripts/atis-parse.js --test` gives "all 7 examples pass"; all three map components
(`MapLibreMap.svelte:24`, `PlumeMap.svelte:40`, `WindMap.svelte:42`) still load their style from
`tiles.openfreemap.org`; `ensemble.js:73` still has the lids `[100, 150, 200, 300, 400]` (not the
scout's 40/65 m low end); no code in `src/` reads the ATIS text or prints; `package.json` runs
`prebuild` = `plume-data.js` + `plume-episode.js`, which the blackout condition lists as
online-only. Not checked: the page in a browser, a production build, anything with the network
off, Ideator A's and B's figures (scripts outside the repo; I take them as reported), the
whole-episode table of the wind engineer.

## Scores (0–10)

| Item | Score | Why |
| --- | --- | --- |
| Problem | 7 | Up from 6. The data scout found the line a juror feels: the DCMR control room runs the province's smog protocol 24/7, and its chain starts with an RIVM e-mail and a website. In a blackout the room is staffed, responsible and blind. Plus a real register site (Prokino Charlois KDV) and an hour. Still to settle: which pollutant and which district carry the story. |
| Insight | 6 | Two genuinely new candidates with numbers: B's "the wind direction is worth more than all other inputs: 1,340 → 97 expected, ~14×" and A's "one guessed lid ranks this nursery 1st or 180th". Neither is final: B's number weights 36 directions uniformly and is one hour, PM10; A's is one hour, NOx. They use different pollutants and point in opposite directions (list grows vs list shrinks). |
| Solution | 5 | Real code on the right page now (`/smog`, BlackoutPanel, ensemble in workers). But the team's one sentence is under attack from its own members (B: "listens to the radio" is a commodity; "warns wider" ends at "warn everyone"). The AI answer improves with B's value-of-information agent, but it exists only in a scratch script. |
| Proof | 6 | The best evidence round so far: 53 tests, an episode-wide check with misses said out loud (0% PM10 site-hours missed when lid and class are lost; 1.0–2.8% when the wind is 1–6 h old), a browser run (4,140 weathers in ~5 s, all 386 real sites kept), the ATIS clip transcribed in 1.7 s on the laptop. Weak spots: the cone is in-sample; ranking under silent wind is 19–23% (PM10); two of the headline candidates come from scripts not in the repo. |
| Next step | 6 | Up from 2. One adopter with a source: the DCMR meldkamer, owner of the Draaiboek Smog run. First action (one laptop, one stagnant-night drill) is plausible but not yet said in DCMR's words. |
| Blackout resilience | 5 | Shown in code, not yet in a demo. The ensemble and the "never narrowing" property are tested; the scout's offline store is built. But the map is still OpenFreeMap (blank offline), the ATIS text has no way into the page, nothing prints, `prebuild` may need the network, and nobody has opened the page with Wi-Fi off. |
| Demo readiness | 4 | Up from 3. There is a button that makes the blackout visible. Today on stage with Wi-Fi off: blank map, a purple field over nothing, a list of 1,350 of 1,369 sites, and no radio moment. |

**Confidence that this entry wins among eleven teams: 0.20.** Better raw material than most
teams (a named blind control room, an offline AI chain that works, a tested ensemble, honest
numbers). Still far from 0.9: no offline demo, no single story, and the current demo direction
(the list grows until it is everyone) ends on the weakest image we have.

## Verdict

This pass did the work the mentors asked for, and found the shape of the winning pitch without
assembling it. The data scout delivered the problem line (a blind 24/7 control room) and the
radio chain. The wind engineer delivered tested, honest blackout code on `/smog`, and the
uncomfortable result that a lost wind turns the union into almost everyone (25–35× growth,
1,350 of 1,369 sites after 3 h at sunrise). Ideator B turned that weakness into the insight:
the ensemble itself tells the agent which missing number is worth most, and it is the wind
direction. Ideator A gave the persona and the counter. Put together, the wow is clear: **start in
the blackout with the list at "everyone", play the radio clip, and watch the list collapse to the
real one, with none of the real sites lost.** That is the blackout shown, the AI shown, and a
number, in 60 seconds. Ideator A's version (counter going 20 → 66 → 411) is honest but ends on
"we call everyone"; reverse it.

The sentence I now propose for the team to test (it replaces my round-1 proposal, which leaned
on "warns wider", the claim B broke):

**"When the Internet goes down, our AI knows which number it is missing: until the airport
radio gives the wind, it warns every nursery that could be downwind; one sentence from the radio
shrinks that list from almost all of Rijnmond to the few hundred that matter."**

Short form for the slide: *"No Internet. One radio sentence. From 1,350 nurseries and schools to
386."* (Numbers: PM10, 08:00 Tue 24 Jan 2017, wind engineer's browser run and B's script; to be
re-run in the chosen pollutant before they go on a slide.)

## Must fix (before round 2 closes)

1. **Offline dry run, for real.** Production build served on localhost with Wi-Fi off, `/smog`
   opened, blackout button pressed, screenshot or recording in the round file. Check first
   whether `npm run build` works offline (`prebuild` calls `plume-data.js` and
   `plume-episode.js`); if not, add a build path that uses the stored files.
2. **A map that cannot go blank.** The scout's decision: a MapLibre style with only our own
   GeoJSON layers, no tiles, no glyphs. In all three map components, or at least `PlumeMap`.
3. **One story, one pollutant, one hour.** PM10 near Maassluis or NOx in Charlois: decide once.
   My lean: NOx in Charlois (Rotterdam proper, the low-stack insight is NOx, and the call order
   under silent wind holds better: 37–45% vs 19–23%). Then every number on stage is re-run in
   that pollutant.
4. **Reverse the demo: the list shrinks as the radio speaks.** Start silent (list ≈ everyone),
   show "most valuable missing input: wind direction", play the labelled synthetic ATIS clip,
   the parsed wind is confirmed by a person, the list collapses, the check line says "all N real
   sites kept". This needs a way for the transcript into the page (paste field or file drop using
   `atis-parse.js` logic in the browser) and the value-of-information numbers computed in the app,
   weighted by the stored KNMI 344 climatology (`blackout-store.json`), not uniform.
5. **One persistence table.** `concept.md` still quotes 40°/60°/90° p90, which the wind engineer
   can no longer reproduce; the code uses p95 80°/110°/120° from the episode; the scout's ten
   years give p90 70°/90°/120°/140° in light wind. Pick one, with its source, and quote only it.
6. **The lid low end.** The scout's ten-year data put p10 at 40 m and p25 at 65 m on low-wind
   winter nights; the ensemble starts at 100 m. Run `ensemble-check.js` with 40/65 m added and
   say whether misses or the call order change. Adopt or reject with the number.
7. **Cap the call sheet.** Phone page = top N that one room can phone before 08:00 (N marked
   assumed), the rest = broadcast page by area. Printable from the page (print CSS), and one copy
   pre-printed for the juror.
8. **All stage numbers from scripts in the repo.** A's `callsheet/cone/sheet.mjs` and B's
   `voi.mjs` go into `src/visualization/scripts/` (or are replaced by one script), so anyone can
   re-run 20 / 66 / 411, 1,340 → 97 and 1,340 → 545 → 386.
9. **Do not pitch "who to call first" under a silent wind** until the weighted call order beats
   today's 19–23% (PM10). Under a lost lid it is 84–88%: that claim is safe.

## Drop

- **The source-throttling lever** ("which low stacks to cut back") from the five minutes. Agree
  with B: a second message, and it flips with the lid. Q&A only.
- **The lid table as the headline insight.** It becomes one Q&A answer and one line of proof
  ("losing the lid misses 0 site-hours"). The headline is the value-of-information line.
- **"Warns wider, never less" as the sentence.** True as a property, fatal as a promise: it ends
  at "call all of Rijnmond". Keep it as the rule on the badges.
- **A demo that only grows the list** (A's 20 → 66 → 411 as the climax). Keep growth for 10 s at
  the start, then let the radio shrink it.
- **"Low speed" as the silent-wind fallback** in the concept: wrong in this code (B 1b; the
  travel cap shortens the plume). The engineer's speed ladder already replaced it in code; the
  concept text must follow.
- **The PM10 site near Maassluis as persona,** if the team picks NOx/Charlois; then also the
  401,080 residents / 203 nurseries headline numbers.
- **Coastguard VHF as a second ear, PMTiles, agreement-only ranking:** not for tomorrow.
- **Whisper in the browser:** not needed; a native step that hands text to the page, said
  openly, is fine.

## Guidance per participant

**Ideator A.** Do: rewrite the timed script around the reversed demo (silent → radio → list
collapses), with Prokino Charlois KDV as the persona if NOx wins, and the DCMR control-room
operator as the user on stage, the nursery manager as the person helped. One beat for the lid
("1st or 180th") at most. Turn the call sheet into a two-page print layout (phone page capped at
an assumed N, broadcast page by area) and hand it to the wind engineer as the spec for print CSS.
Move your three scripts into the repo. Stop: the counter that only goes up as the climax; new
channels. Expect: a script read aloud under 4:50, every number with its script, the sheet layout.

**Ideator B.** Do: make value-of-information honest. Weight directions and speeds by the stored
climatology (`blackout-store.json`, conditioned on month and hour) and by the held reading's age;
run it on all stagnant hours of the episode, not one; in the chosen pollutant. Give the one
number for the slide with its range. Then prepare the three hardest Q&A attacks against the
reversed demo (e.g. "you just moved the problem to the radio", "is 386 still too many to call?",
"airport wind vs port wind"). Stop: new twists; rival speculation beyond one line. Expect: a
table "expected list if X becomes known", weighted, over the episode, plus your script in the
repo.

**Data scout.** Do: (1) confirm the DCMR first action in their terms: what the meldkamer does
today on an RIVM smog message, and what it could do with our page; one line of source. (2) Test
the ATIS chain with Wi-Fi off end to end (clip → whisper-cli → parser → JSON) and time it.
(3) Answer the Apple voice licence question, or re-record the clip with an open voice (e.g. a
local Piper voice already on the laptop) and label it. (4) Help the wind engineer read the lid
low end and the ten-year persistence into the ensemble check. Stop: catalogue growth, PMTiles.
Expect: an offline timing, one licensed clip, one DCMR sentence with source.

**Wind engineer.** Do, in this order: (1) a tile-free map style and a production build served
on localhost with Wi-Fi off, `/smog` blackout button pressed, screenshot; fix `prebuild` if it
needs the network. (2) An "ATIS reading" input in BlackoutPanel: paste the transcript, parse it
in the browser, a person confirms, the hour gets a fresh direction and speed with the badge
"heard", and the list re-runs. (3) "Most valuable missing input" in the panel (expected list
size per input, climatology-weighted, from B's method). (4) The lid low end and weighted members
in `ensemble-check.js`, with the call-order column. (5) Print CSS for the call sheet. Keep tests
green and add a test that a fresh heard reading never drops a site that the true hour warns.
Stop: `/windsim`, solver speed-ups unless the stage laptop needs them. Expect: an offline
screenshot, the radio moment working in the browser, the updated episode table.

**Documenter.** Do: rewrite `concept.md` to one decided story: blind DCMR control room →
value-of-information insight → reversed demo with the radio → proof table → DCMR drill. Replace
the sentence with the one above or the team's better version, and move "warns wider, never less"
to "rule on the badges". Fix the persistence numbers (remove 40/60/90 until reconciled) and the
"low speed" line. Keep one table of stage numbers, each with pollutant, hour, script and whether
the script is in the repo. Start the five pitch slides with the real problem line from the
scout. Stop: long summaries per file. Expect: a concept a juror understands in 60 seconds, with
no number that contradicts another.
