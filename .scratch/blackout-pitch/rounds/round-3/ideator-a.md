# Round 3 · Ideator A: users and impact

Role: the person, the hour, the decision, the demo moment, the spoken script. Labels:
**[model]** output of the repo's dispersion code; **[measured]** register, station or
reanalysis data; **[assumed]** my reasoning, not checked; **[checked]** I ran or read it this
round; **[slot]** a number that only `scripts/story-hour.js` may fill.

This round I added no persona, no channel, no new page and no new spec. I rewrote the script
around **right calls**, moved the heard wind to **260° / 4 kt at 07:45** (scoring the 08:00
hour), made the Prokino beat work on page 1 or page 2, and timed the script. I wrote no model
code. The wind engineer's `story-hour.js` landed while I worked. I ran it print-only at NOx 1, 5,
10 and 20, and **it fails the right-calls climax: R1 is 3–5 of 30 with the honest 260°**. See the
last section, which supersedes beats 3d and 5 below. Sections 1–4 are the script as written
before the numbers. I kept them so the change is on record.

## How I acted on the steering

| Asked (mentor) | Done |
| --- | --- |
| J: rewrite 3d–3e and the ending around right calls; list count only a quiet side number | Beat 3d is now "the page refused to rank → now it ranks: R0 → R1 of 30". S0 → S1 is on screen only, never spoken. "Collapse" is gone from the script. |
| J, T: 07:45, heard 260° / 4 kt (KNMI HH 7), triage the 08:00 hour (truth 270°) | Spoken line "Two sixty, four knots". Q&A answer on why this is not circular (below). |
| J, T: keep Prokino, works on page 1 or page 2, no rank promised | Beat 3e: "a phone call before eight, or her neighbourhood on the radio. Either way, the children stay inside." No P spoken. |
| J, T: print "N = 30 per caller (assumed, 3 min/call)" | In the phone-page header (the existing spec, one string changed). Spoken: "one caller, ninety minutes". |
| J, T: a silent wind prints the broadcast page only | Beat 3a ends on it, and it becomes the first half of the demo moment (two sheets). |
| T: the visible change is the cone (240° → 40° wide) and the phone page from "cannot rank" to N rows | That is now exactly what 3a and 3d show and say. |
| T: Q&A line on traffic NOx | Added (Q&A 2). |
| J, T: stop adding slots, specs, channels, personas | Done. The only slots are the existing S0, S1, R0, R1, P and the episode figure E. |
| J: script read aloud and timed with a stopwatch, under 4:30, ending on the new sentence | Timed by a machine read-aloud (below), **not** a human stopwatch: I am an agent and cannot read aloud. The script ends on Mentor J's sentence. A teammate must do the stopwatch run; the sheet for it is below. |
| T: silent seconds from the wind engineer's dry-run times | Not available when I finished (see "Slot status"). The silent seconds stay **[assumed]** and are marked. |
| Drop list | Not used anywhere: "the list collapses", 1,350 → 422 / 1,340 → 97 / any 08:00 list claim, the replay check line, the lid step, 26/30, PM10 numbers, the Apple clip, Prokino's rank, easterly or southerly hours. |

## What I propose

### 1. One person, one hour, one decision (unchanged, re-clocked)

- **User on stage:** the duty operator in the DCMR control room (fictional person, real role:
  DCMR runs the Zuid-Holland smog protocol around the clock; Draaiboek Smog 2024 §2.3, sourced by
  the data scout).
- **Person helped:** the location manager of **Prokino Charlois KDV** (fictional person, real
  register site, wijk Charlois; PDOK check in round 2).
- **Hour:** Tue 24 Jan 2017. At **07:45 local** the operator hears the airport ATIS: **260°,
  4 kt**, the KNMI HH 7 wind (06–07 UT) **[measured: 260°, 2.0 m/s]**. She triages the **08:00
  hour** (08:00–09:00 local, episode row `2017-01-24T07:00Z`, 270°, class E) **[measured /
  model]**.
- **Decision our system changes:** the manager keeps the children inside, windows shut, the walk
  after lunch. Advice wording **[assumed, not checked with a GGD]**.

**The rule for Prokino (kept from round 2, no new slot).** If Prokino is in the heard-stage
union (on page 1 or page 2), the beat stands as written. If she is on neither page at heard 260°,
the persona becomes the first day nursery on page 1 that lies in a Rotterdam wijk, and the beat
uses that name. `story-hour.js` prints Prokino's position, so this is decided by the script, not
by us.

### 2. The demo moment: two sheets of paper

The moment the jury should remember is physical. The presenter holds up **two sheets**:

- **Left hand, printed under the silent wind:** the **broadcast page only**, by neighbourhood.
  No phone list, because the page refuses to rank calls when it does not know the wind.
- **Right hand, printed after one radio sentence:** the **phone page**, 30 rows, "N = 30 per
  caller (assumed, 3 min/call)", with "wind heard 260° 4 kt at 07:45, confirmed".

Then the right-hand sheet goes to a juror. The spoken number between the two is **R0 → R1 of
30**: how many of the page's top 30 are sites the real 08:00 weather flags, before and after the
radio. That replaces the list collapse, which does not happen at a westerly hour.

**On screen at the same time** (what Mentor T named as the visible change): the cone on the map
goes from **±120° (240° wide)** to **±20° (40° wide)** **[checked in code, round 2: 3 h cone
±120°, `HEARD_HALF = 20°`]**, and the panel's phone tier goes from "cannot rank: wind unknown" to
N rows. S0 → S1 sits in the panel as a side number, unspoken.

**How it is shown offline:**

1. The production build is served on localhost; the Wi-Fi icon is off on the projected screen
   and the presenter says so once (beat 3a).
2. The clip is a local audio file: a teammate reading the 260° line, labelled on screen "read by
   a team member, not a real broadcast" (the data scout's licence finding).
3. Whisper runs natively in a terminal window next to the browser (1.4–2.3 s on the synthetic
   clip **[measured by the scout, network denied]**; to be re-timed on the teammate's clip).
   Fallback: the stored transcript, said as such.
4. Both sheets are **pre-printed from the dry-run build** (live printing was dropped in round 1).
   The print button is shown enabled after "heard", and the presenter says "printed from this
   build", not "printed now".

### 3. The script (read aloud; ends on the sentence)

Slots in brackets. In the timing run they were read as "six" and "twenty" (one word each), so
the timing holds whatever the script prints. **Those two words are placeholders, not results.**

1. **Problem.** "A quarter to eight, a Tuesday in January. The air over Rotterdam has not moved
   all night. The DCMR control room runs the smog protocol, which starts with an e-mail and a
   website. Tonight the Internet is gone: the operator is staffed, responsible and blind. In
   Charlois, a nursery has just opened."
2. **Insight.** "What does she miss? Not the forecast, not the sensors. One number: the wind
   direction. In every stagnant hour of the 2017 episode, it is the input worth most. And it is
   still on the air: the airport's weather radio."
   *(72 of 72 hours, `voi.mjs`. If the threshold sweep moves the stage level and the re-run no
   longer gives every hour, say "in [k] of 72 hours". The "3×" stays off the spoken line until
   the sweep; it may sit on the slide if the ledger says yes.)*
3. **Demo.**
   - (a) **Silent.** "No Wi-Fi: this page runs on the laptop alone. The wind went silent three
     hours ago, so the page keeps every plausible wind: this cone, two hundred and forty degrees
     wide. It names what it misses most: the wind direction. And it will not rank her calls. It
     prints only this: a broadcast page, by neighbourhood." *[holds up sheet 1]*
   - (b) **Radio.** *[the teammate's clip plays: "… wind two six zero degrees, four knots …"]*
   - (c) **Heard.** "The laptop turns the broadcast into text, offline. Two sixty, four knots.
     She checks it, and confirms. Heard."
   - (d) **Right calls.** "The cone closes to forty degrees, and now the page ranks: thirty calls,
     one caller, ninety minutes. Before the radio, its top thirty held [R0] sites the real eight
     o'clock weather flags. That is why it refused. After one radio sentence: [R1] of thirty."
     *[holds up sheet 2]*
   - (e) **Prokino.** "Prokino Charlois is on this sheet: a phone call before eight, or her
     neighbourhood on the radio. Either way, the children stay inside."
4. **Proof.** *[hands sheet 2 to a juror]* "This sheet was printed from this build, offline.
   Over the whole episode, a heard wind never dropped a site the real weather flagged: not one,
   in more than ten thousand site-hours. And when the speech model hears 'two niner zero' as 'to
   niner zero', the parser refuses it. That is why a person confirms. It ranks places; it does
   not measure air."
5. **Next step and sentence.** "Next: one laptop in the DCMR control room, with this page and
   its stored data, and one stagnant-night drill this winter, with this sheet. When the Internet
   goes down, our AI knows which number it is missing: the wind direction. Without it, a smog
   control room's thirty phone calls are a lottery; one sentence from the airport radio,
   confirmed by a person, makes them the right thirty."

**Three conditions on the spoken words (each decided by a script, not by taste):**

- **"makes them the right thirty"** stays only if R1 ≥ 27 (nine in ten). Otherwise the last
  clause becomes "… makes [R1] of them right." The sentence's start does not change. The 27 is
  my proposed bar **[assumed]**; mentors, please set it (Q1).
- **The right-calls beat (3d) stays the climax** only if R1 − R0 ≥ 10 under the weighting the
  app actually ships. If not, 3d says the cone and "now the page ranks", R1 is said once, and
  the climax is the two sheets alone (refuse → rank). Same 10 bar **[assumed]**.
- **"not one, in more than ten thousand site-hours"** is the episode figure E: today 0 of 10,778
  NOx site-hours (`ensemble-check.js`, heard = true wind). It is replaced by the "previous hour
  heard 15 min ago" case when that row exists, and by the figure at the stage threshold. If the
  new case misses any site-hours, the line becomes "[m] of [n] site-hours", said as it is.

### 4. Timing

**Method [checked], and its limit.** I counted words with `wc -w` and had macOS `say` (voice
Albert, offline, scratch files only, nothing public) read each beat into a file, then read the
file length with `afinfo`. The voice ignored the rate flag, so it read at its own pace: about
**103 words per minute including pauses**, which is slower than a calm presenter (130 wpm) and
close to a nervous one (110 wpm). **This is not a human stopwatch run.** A teammate must read it
aloud once with a stopwatch and replace the last column.

| # | Beat | Words | Machine read | At 130 wpm | Silent action **[assumed]** | Total (machine read) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Problem | 52 | 30.7 s | 24 s | 2 s slide | 32.7 s |
| 2 | Insight | 40 | 24.4 s | 18 s | 2 s slide | 26.4 s |
| 3a | Silent | 56 | 32.1 s | 26 s | 6 s (Wi-Fi shown, page, sheet 1 up) | 38.1 s |
| 3b | Radio | 0 | 0 | 0 | 10 s (teammate clip, wind line) | 10.0 s |
| 3c | Heard | 18 | 13.8 s | 8 s | 12 s (transcript, check, confirm) | 25.8 s |
| 3d | Right calls | 44 | 26.6 s | 20 s | 4 s (re-rank, sheet 2 up) | 30.6 s |
| 3e | Prokino | 23 | 13.0 s | 11 s | 0 | 13.0 s |
| 4 | Proof | 62 | 33.7 s | 29 s | 4 s (sheet to juror) | 37.7 s |
| 5 | Next + sentence | 67 | 36.1 s | 31 s | 2 s slide | 38.1 s |
| | **Total** | **362** | **210.5 s** | **167 s** | **42 s** | **252.5 s = 4:13** (3:29 at 130 wpm) |

Margin to 4:30: **17 s** at the machine pace, 61 s at 130 wpm. The two risks are the clip
length (10 s assumes it is cut to the wind line; the full ATIS text would be about 25 s and
eat the margin) and the confirm step (12 s is my guess). If the dry run shows more than 17 s
over my silent estimates, cut beat 3e to its last sentence (–8 s) and the insight's first
question (–3 s).

**Stopwatch sheet for the teammate** (fill in; one run, slides and app as on stage):

| Beat | 1 | 2 | 3a | 3b | 3c | 3d | 3e | 4 | 5 | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Seconds | | | | | | | | | | must be ≤ 270 |

## Q&A lines (prepared, not spoken unless asked)

1. **"Isn't the radio step circular?"** "No. At 07:45 the radio gives the wind from the hour
   before, 260°. The page triages the next hour, eight to nine, whose real wind was 270°. We
   score the calls against that real hour. The heard reading is a 15-minute-old observation
   used as a short forecast, exactly as the operator would use it." *(If asked "and over the
   whole episode?": the "previous hour heard 15 min ago" row of `ensemble-check.js`, once it
   exists.)*
2. **"Traffic is most of the NOx in Charlois."** "Yes, and we do not model it. The page ranks
   where the port's stacks could reach. Traffic is the background, the same on both sheets."
   *(Share of traffic NOx in Charlois **[assumed, not checked]**.)*
3. **"Why no phone list without the wind?"** "Because it would be a lottery. Across the episode,
   a silent-wind top thirty gets about one call in seven to one in three right (14–32%,
   `voi.mjs`, backup slide). So it prints the broadcast page and asks for the wind."
4. **"Thirty calls?"** "One caller, three minutes a call, ninety minutes. That is our assumption,
   printed on the page as 'N = 30 per caller'. Two callers, sixty rows."
5. **"Where is Prokino on the list?"** "On the sheet. Her exact rank depends on how the votes
   are weighted, so we do not promise a number."
6. **"Is the speech recognition in the browser?"** "No, it runs natively on the same laptop,
   offline. The browser gets text; a person confirms the numbers."
7. **"Who else is helped?"** (no new persona; the two existing sheets) "The phone page reaches
   nurseries, schools and care homes first. The broadcast page is for the regional calamity
   broadcaster, which is how residents with asthma and parents hear it. GGD and the
   Veiligheidsregio get the same two sheets; the Gemeente holds the phone numbers we do not."
   *(Who receives what in a real blackout **[assumed]**; port workers are not served by this
   demo, and we say so if asked.)*
8. **"What if the airport radio is down too?"** "Then the wind stays unknown and the page keeps
   doing what you saw first: the broadcast page, and 'most valuable missing input: wind
   direction'. Any wind a person reads, from any source, goes in the same box."

## What I need from the wind engineer (no new specs; the round-2 asks, narrowed)

1. **`story-hour.js` output for this script:** R0 (silent order, right calls in the first 30),
   R1 (heard 260° / 4 kt, uniform **and** with the weighting the app ships), S0 and S1 (side
   number), Prokino on page 1, page 2 or neither, at the stage threshold. These five fill every
   bracket above.
2. **The panel's phone tier under a silent wind must say "cannot rank: wind unknown"** and the
   print button must print the broadcast page only. That is the first sheet of the demo moment.
3. **Dry-run seconds** for 3a (page ready after Wi-Fi off), 3c (paste/parse/confirm), 3d
   (re-rank after confirm). They replace my 6 / 12 / 4 s.
4. **Two pre-printed sheets** from the dry-run build: broadcast-only (silent) and phone page
   (heard 260°).

## What I need from the data scout

1. **The teammate's clip** at 260° / 4 kt, cut to the wind line, with its length in seconds
   (it sets beat 3b) and the offline Whisper time on it.
2. The KNMI wording on whether hourly DD is the last 10 minutes of the hour (it carries Q&A 1:
   "the wind from just before eight" vs "the hour's mean"). If not found, Q&A 1 says "the
   previous hour's wind", which is true either way.

## Why this wins

- **A juror holds the result.** Two sheets: what a blind room can honestly print, and what it
  prints after one radio sentence. The difference is people called, not a counter.
- **The system refuses before it helps.** "It will not rank her calls" is the AI knowing what it
  does not know, shown on paper, and R0 says why the refusal was right.
- **No circularity left in the story.** The heard wind is the hour before; the score is the hour
  after.
- **Every bracket is one script.** If a number comes out weak, the rules above change the words,
  not the structure.

## Open questions for the mentors

1. **The bar for "the right thirty".** I propose: the words stay if R1 ≥ 27 of 30; otherwise
   "makes [R1] of them right". Is 27 the right bar, or should the sentence always carry the
   number?
2. **The climax bar.** Right calls stay the climax only if R1 − R0 ≥ 10. Below that, the climax
   is the two sheets (refuse → rank) and R1 is said once. Agree?
3. **R0 under a silent wind.** The page refuses to rank, yet beat 3d quotes the silent top 30's
   right calls. Is it honest enough to say "its top thirty held [R0]" (the order exists inside
   the page but is not printed), or should R0 be the climate-weighted silent order from
   `voi.mjs` instead?
4. **Uniform or weighted R1 on stage** if the app ships the weighting: say the weighted figure
   with "(weighting assumed)" on the slide, or the uniform one as the floor?

## What I did not check

- Any model number: R0, R1, S0, S1, P and the stage threshold are not mine to compute (see slot
  status).
- A human stopwatch read; my times are a synthetic voice at about 103 wpm.
- The teammate's clip (does not exist yet as far as I know), its length, and Whisper on it.
- Anything in a browser or offline; I started no server and printed nothing.
- Whether a real DCMR operator would confirm a radio wind, call nurseries directly, or hand
  sheets to GGD, the Veiligheidsregio or the Gemeente.
- Traffic's share of NOx in Charlois; KDV morning routines; the message wording.

## Slot status at the end of my round: `story-hour.js` landed, and it breaks the climax

The wind engineer's `scripts/story-hour.js` appeared while I worked (sha1 `8cd3310`, with
`ensemble.js` at `05f221f`; both may still change this round). I ran it **print-only**
(`--no-write`, so I wrote none of his files) at the team's level and three more NOx levels.
Each run took 3–3.5 min. **[model, repo script, checked]** Heard = the clip text
`data/blackout/atis-pitch-260.txt` (260°, 4 kt, 06:45 UT), scored against the 08:00 hour (270°).
Weightings: the script's `WEIGHT_SHAPES` (uniform, triangle 30°, triangle 45°) **[assumed
shapes]**.

| NOx level | True list | S0 silent | S1 heard 260° | Missed by heard | R0 silent (u / t30 / t45) | R1 heard 260° (u / t30 / t45) | Prokino rank, heard (u / t30) | heard270, circular, **not for stage** (u / t30) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ≥ 1 | 208 | 1,357 | 1,298 | 0 of 208 | 0 / 0 / 0 | **3 / 5 / 5** | #552 / #554 | 5 / 12 |
| ≥ 5 | 79 | 1,357 | 1,250 | 0 of 79 | 0 / 0 / 0 | **3 / 3 / 3** | #313 / #281 | 4 / 22 |
| ≥ 10 | **0** | 1,357 | 1,187 | — | 0 | 0 | #188 / #187 | 0 / 0 |
| ≥ 20 | **0** | 1,357 | 1,174 | — | 0 | 0 | #83 / #93 | 0 / 0 |

Held 3 h (NOx ≥ 1): list 1,357, R 1 / 0 / 0. True list at NOx ≥ 1 by type: 88 schools, 106 day
nurseries, 12 care homes, 2 hospitals. The script reconciles the old numbers: 1,300 for
heard270 (5° grid, ±1 m/s), against the round-2 1,301 (test) / 1,279 (`voi.mjs`, 10° grid) /
1,239 (PM10, browser). **All four are retired; S0/S1 come from this table now.**

**What this means, said plainly:**

1. **My climax bar fails, and so does the sentence bar.** R1 − R0 is 3–5 (bar: 10), and R1 is
   3–5 of 30 (bar for "the right thirty": 27). Heard 260° makes about **one call in six or
   seven** right at NOx ≥ 1, and one in ten at NOx ≥ 5. That is still a lottery. "Makes them the
   right thirty" is **false at our story hour** and cannot close the pitch.
2. **Why:** the 10° between the heard 260° and the true 270° matters more than the ±20° band. With
   the circular 270° the same order gets 12 of 30 (t30) at NOx ≥ 1 and 22 at NOx ≥ 5. At a
   westerly hour, 10° swings the port's plumes across Charlois. This is the honest
   non-circular result Mentor T asked for, and it is bad for the right-calls story.
3. **The threshold does not rescue it.** At NOx ≥ 10 and ≥ 20 the true list is **empty** (lid
   floor 100 m, class E), so there is nothing to call. Only 1 and 5 have a true list; the sweep
   rule is Ideator B's and the engineer's, but no level gives a strong R1 here.
4. **What still holds and is non-circular:** the heard 260° wind **misses 0 of 208** (NOx ≥ 1)
   and 0 of 79 (NOx ≥ 5) true sites, with a 15-minute-old reading scored on the next hour. But
   the list stays at 1,250–1,298 of 1,369 sites, so that is "warns wider, never less", not
   targeting.
5. **Prokino is on the broadcast page, not page 1** (#552 at NOx ≥ 1). Beat 3e as written still
   works ("or her neighbourhood on the radio"), which is why I wrote it both ways.

**My proposal after these numbers (for the mentors to rule on, not decided):**

- **Climax = the two sheets as "refuse, then ask, then say how much it knows".** The silent page
  refuses to rank and prints the broadcast page; after the radio it ranks, but prints R1 on top
  of the phone page. Beat 3d becomes (timed, 62 words, 34.0 s machine read):
  > "The cone closes to forty degrees, and the page can rank thirty calls. We scored them
  > against the real eight o'clock weather. Before the radio: none of thirty. After it: five.
  > At a westerly hour, ten degrees swings every port plume across Charlois. So the page prints
  > that number on top of the phone page, and sends everyone else to the radio."
  ("five" = t30 at NOx ≥ 1, valid only if the app ships the triangle 30° weighting; uniform
  says "three".)
- **Ending sentence changed** (Mentor J's last clause is false here). Beat 5 becomes (50 words,
  24.7 s):
  > "Next: one laptop in the DCMR control room, with this page and its stored data, and one
  > stagnant-night drill this winter, with these two sheets. When the Internet goes down, our AI
  > knows which number it is missing, asks for it, and never pretends to know more than it
  > heard."
- **New total with these two beats:** 363 words, 206.6 s machine read + 42 s assumed silent =
  **248.6 s = 4:09** (about 3:30 at 130 wpm). Still under 4:30, still not a human stopwatch run.
- **Proof stays on the episode**, where the heard wind did better (69% Top-K uniform with heard =
  true, `ensemble-check.js`); the honest replacement is the "previous hour heard 15 min ago"
  case, which I have not seen run. If the episode case also lands near 1 in 6, the team should
  say so and pitch the refusal, not the ranking.

I know this is weaker than the round-2 story. It is what the repo script says with the heard
wind the mentors asked for, and I would rather the mentors see it now than the jury find it.

## Extra open questions from the slot results

5. **Keep a phone page after the radio at all?** With R1 = 3–5 of 30 it is close to the silent
   page that we refuse to print (14–32% episode-wide). Should a heard 15-min-old wind at a
   westerly hour also print the broadcast page only, with R1 shown as the reason?
6. **The ending sentence:** accept my replacement ("…asks for it, and never pretends to know
   more than it heard"), or does Mentor J want a sentence that keeps "thirty calls" with the
   real number in it?
7. **Is the story hour still right?** The mentors ruled out moving to an easterly or southerly
   hour, and I have not moved it. But both R1 and the episode Top-K suggest the radio's value is
   larger on average than at 08:00 on 24 January. Does the jury story stay at the worst hour, with
   the episode number as the counterweight?
