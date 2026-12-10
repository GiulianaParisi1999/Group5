---
theme: default
title: Group 5 · Blackout pitch
info: |
  Final five-minute pitch of Group 5 (AIR × AI, Rotterdam), global Internet blackout condition.
  Slides 1–5 are the pitch; slides 6–9 are backup. Works offline: no remote fonts, images or
  scripts. Present from the built dist/ (served on 127.0.0.1) or the exported PDF, never from
  slidev dev.
fonts:
  provider: none
  sans: system-ui, -apple-system, Segoe UI, Helvetica, Arial, sans-serif
  mono: ui-monospace, Menlo, Consolas, monospace
routerMode: hash
favicon: /favicon.svg
download: false
drawings:
  enabled: false
transition: none
---

# 07:55 · Charlois · no Internet.

<div class="big">DCMR smog room: staffed, responsible, blind.</div>

<div class="src">Group 5 · AIR × AI · Rotterdam · Story hour: Tue 24 Jan 2017, 08:00 (replayed episode).
Sources: DCMR Draaiboek Smog 2024 §2.3 (the room follows the LML website, gets RIVM's smog message by e-mail); DCMR peer review 2024 (reachable 24/7).</div>

<!--
SLIDE 1 · PROBLEM · 0:00–0:33 (33 s; machine read 32.6 s)

Presenter:
"Five to eight, a Tuesday in January. The air over Rotterdam has not moved all night. The DCMR
control room runs the smog protocol, and it starts with a website and an e-mail. Tonight the
Internet is gone. The room is staffed, responsible, and blind. In Charlois, a day nursery has
just opened."

Lap at: "…a day nursery has just opened."
Driver: advance to slide 2 on the last word.
Not on stage: nobody at DCMR has confirmed this workflow; the operator and the nursery manager are
fictional people in real roles.
-->

---

# One missing number: wind direction.

<div class="big">Worth most in <b>71 of 71</b> stagnant hours · about <b>3×</b>.</div>

<div class="src">[model] Value of information over the January 2017 episode, all 7 swept levels. "About 3×" = expected warning list, no wind ÷ exact direction known (median 3.2×, range 2.91–3.29). NOx ≥ 1 µg/m³ plume footprint, level fixed by a rule before the sweep; not a health level. Script: <code>src/visualization/scripts/voi-sweep.mjs</code>.</div>

<!--
SLIDE 2 · INSIGHT · 0:33–0:54 (21 s; machine read 20.5 s)

Presenter:
"One number: the wind direction. In all seventy-one stagnant hours of the January 2017 episode,
it is the input worth most: knowing it exactly would cut the warning list about three times."

Lap at: "…about three times."
Driver: on the last word, advance to slide 3, then switch to the /smog tab (SWITCH 1, timed).
-->

---

# The AI refuses twice before it helps.

<div class="flow">held → refused → radio → heard</div>

<div class="big">Served from this laptop.</div>

<div class="shots">
  <figure>
    <img src="/placeholder-held.jpg" alt="Held state of the smog page (round-5 screenshot)" />
    <figcaption>held · screenshot, earlier build</figcaption>
  </figure>
  <figure>
    <img src="/placeholder-heard.jpg" alt="Heard state of the smog page (round-5 screenshot)" />
    <figcaption>heard · screenshot, earlier build</figcaption>
  </figure>
</div>

<div class="src">Live on <code>/smog</code>, served from 127.0.0.1.</div>

<!--
SLIDE 3 · LIVE DEMO · 0:54–3:16 (about 142 s, incl. both switches [assumed 10 s + 8 s, not timed])
Full click-by-click steps and failure moves: demo-script.md.
Live demo on /smog, served on 127.0.0.1:4173. The two screenshots are the offline fallback
(round 5, earlier build; the heard one still shows an old count, "562 of 1,357", that the app no
longer prints). If step B11 replaced them, the captions should drop "earlier build".

>>> LIVE DEMO MOMENT 1 · SWITCH 1 (about 10 s [assumed])
[D] switches to /smog at the 08:00 hour, zoom as recorded in step B (about 150%).
FALLBACK: stay on this slide and talk over the two screenshots.

>>> 3a · HELD (about 38 s; machine read 33.7 s + the read-aloud line)
Only if a person did step B: "This laptop has no Wi-Fi."
Otherwise: "This page is served from this laptop's own address."
"The page's last wind reading is three hours old, so it keeps every wind that could be blowing.
It names what it misses most: the wind direction. And it refuses to rank phone calls it cannot
justify."
CUT 4 (about 5 s by word count; take it only under the timing rule on slide 5): drop "It names
what it misses most: the wind direction." The VOI line is on screen.
POINT + READ: "No phone list: without a direction the order is no better than the list. Print
the broadcast page."
"It prints one thing: the broadcast page, by neighbourhood." [H] holds up sheet 1.
FALLBACK: left screenshot; [H] still holds up sheet 1.

>>> LIVE DEMO MOMENT 2 · 3b · BAD READ, THEN RADIO (about 31 s; the new opening line is 2 words
longer, about +1 s by word count)
[D] clicks the transcript box, TYPES  Wind to niner 0 degrees, 4 knots  (never pastes), Read wind.
Panel: "Direction unclear (heard 'to 90'): not used. Type it or listen again." [D] clears the box.
"First, a misread our speech model really made in testing: to niner zero. The page says:
direction unclear, not used."
(Honest because the string is typed: the misread is a real whisper output in a synthetic-voice
test for two niner zero, data/blackout/atis-whisper-cases.json, not this laptop's output now.)
If a typing slip gives "No direction in …": say "The page says: not used." and go on.
WITH step A (teammate clip recorded): "Now the real broadcast." Clip plays, labelled "read by a
team member, not a real broadcast".
WITHOUT step A: no clip, never the word "listen". Say: "Now the broadcast's text, prepared
earlier." (clipboard holds data/blackout/atis-pitch-260.txt).
FALLBACK: backup slide 6 (transcript).

>>> LIVE DEMO MOMENT 3 · 3c · HEARD (about 55 s; machine read 51.2 s incl. cut 1 + read-aloud)
[D] presses Cmd+V, Read wind, confirms 260° / 4 kt; badge "heard, 5 min"; top 8 appears; the
phone page holds 30. [D] scrolls once to Print phone page.
WITH step A: "The laptop turns the radio into text, offline."
"A person checks: two sixty, four knots, and confirms. Now the page ranks: thirty calls, stamped
with the reading's age."
POINT + READ: "List unchanged (1,357) · call order now weighted toward 260°."
"The list stays wide, because by nine this reading is an hour old; only the order leans toward
two sixty. Prokino Charlois is on the broadcast page for Charlois, in every state."
[H] holds up sheet 2.
FALLBACK: right screenshot; [H] still holds up sheet 2.

>>> SWITCH 2 (about 8 s [assumed]) · [D] back to the slides, advance to slide 4.
If the app failed earlier, [D] is already here: advance to slide 4.

Blackout questions answered in this beat: what runs locally (the page, on 127.0.0.1); what
happens when a sensor goes silent (held cone, refusal to rank); client-side (all page logic;
speech-to-text runs natively on the same laptop, not in the browser); who is helped (broadcast
page by wijk, phone page of 30). Backup slide 9 has all five in one table.
-->

---

# Right calls in the first 30: <b>18% → 42%</b> · ×2.3.

<div class="src">[model] Right calls in the first 30: 18% without a wind reading → 42% with a radio wind an hour old, about doubles (×2.3; 90%: 1.7–3.4, paired 6-h block bootstrap). 71 stagnant hours, January 2017, NOx ≥ 1 µg/m³. Scripts: <code>voi-sweep.mjs</code>; 18% also <code>ensemble-check.js</code>. It ranks places; it does not measure air.</div>

<!--
SLIDE 4 · PROOF · 3:16–3:43 (about 27 s, Mentor J's estimate; word count at 103 wpm gives about
24 s spoken; not timed)

[H] hands sheet 2 to a juror.
Presenter:
"Over the whole episode, without a wind reading, about one call in six is right; with the
three-hour-old reading, one in four; with the radio reading, an hour old, about two in five.
It ranks places; it does not measure air."

CUT 3 (about 4 s by word count; take it only under the timing rule on slide 5): drop "with the
three-hour-old reading, one in four;".

Lap at: "…it does not measure air."
Numbers (ledger "yes"): 18% (349/1,926, two scripts) · 23% spoken only (434/1,891; gone if cut 3
is taken) · 42% (818/1,926) · ×2.3.
Cone misses (13.4% → 0.1%) are no longer spoken here: backup slide 7 and Q&A only.
Never "more than doubles", never "doubles" with the three-hour reading as the "before".
-->

---

# Next: a DCMR drill, this winter.

<div class="big">One radio sentence <b>about doubles</b> the right calls.</div>

<div class="src">Adopter: the DCMR control room (smog protocol, reachable 24/7). Not yet: a named DCMR or GGD contact, a drill date. "About doubles" = ×2.3 (90%: 1.7–3.4), slide 4.</div>

<!--
SLIDE 5 · NEXT STEP AND SENTENCE · 3:43–4:15 (about 32 s without cut 2; estimate, not timed)

Presenter:
"Next: one laptop in the DCMR control room and one stagnant-night drill this winter, with these
two sheets."

CUT 2 (about 8 s; DROPPED BY DEFAULT. Step C is read with it in; say it on stage ONLY if the
stopwatch run in step C was at or under 4:15):
"Then a fresher source for the one number: with the exact wind, right calls reach ninety-five
percent."

"When the Internet goes down, our AI knows the one number it is missing, the wind direction, and
how old it is. One sentence from the airport radio, confirmed by a person, about doubles the
calls that reach the right places."

Lap at: "…reach the right places."  About 4:15 without cut 2 (estimate); 45 s spare to 5:00.

TIMING (estimate, not timed: Ideator A's machine read, about 103 wpm, word counts for the changed
beats, switch times assumed at 10 s + 8 s; no person has timed it):
- Before the final fixes: S1 33 + S2 21 + S3 142 + S4 47 + S5 45 = 288 s = 4:48 with cut 2;
  4:48 − 8 s (cut 2) = 4:40, still over the team's 4:15 limit (Mentor T).
- After the final fixes (cone-miss passage out of S4, closing sentence shortened, cut 2 dropped
  by default): S1 33 + S2 21 + S3 142 + S4 27 + S5 32 = 255 s = about 4:15. With cut 2 spoken:
  about 4:23. The 3b line change adds about 1 s [word count].
- The estimate sits on the limit with no margin, so the cuts are pre-agreed:
  1. Step C over 4:15 → cut 2 is not spoken (about −8 s).
  2. Step C minus cut 2 still over 4:15 → also cut 3 (slide 4, about −4 s) and cut 4 (3a,
     about −5 s).
  3. Hard rule: step C minus cuts 2 to 4 still over 4:15 → also shorten slide 1 to its first and
     last sentences: "Five to eight, a Tuesday in January. … In Charlois, a day nursery has just
     opened." (about −22 s by word count).
  All seconds are word-count estimates at about 103 wpm; the stopwatch decides.
-->

---

# Airport radio, 07:55: the broadcast's text

<div class="quote">"… Wind two six zero degrees, four knots …"</div>

<div class="flow">parser: 260°, 4 kt → operator confirms</div>

<div class="label">prepared text, not a recording</div>

<div class="src">Text: <code>data/blackout/atis-pitch-260.txt</code> ("time zero six five five"); the ATIS time is illustrative. 260° is KNMI station 344, mean of 06:50–07:00 UT [measured]. Parser: <code>src/lib/plume/atis.js</code>, accepts only three digits ending in 0.</div>

<!--
BACKUP 6 · TRANSCRIPT FALLBACK for beat 3b (fits inside beat 3b's 31 s; no extra time).
Use when step A was not done and the paste fails, or the app is down.
Spoken: "the broadcast's text, prepared earlier". Never say it was transcribed on this laptop
unless step A was done on it. Never play the synthetic audio (macOS voice licence).
After step A: replace the quote with the words from the teammate clip's transcript and the label
with "read by a team member, not a real broadcast", then rebuild dist/.
-->

---

# Right calls in the first 30, with intervals

| | without a wind reading | 3-h-old reading | radio wind, 1 h old | radio ÷ none |
| --- | --- | --- | --- | --- |
| point | 18% (349 / 1,926) | 23% (434 / 1,891) | 42% (818 / 1,926) | ×2.3 |
| 90%, 6-h blocks | 12–25% | 15–31% | 33–52% | 1.7–3.4 |

With the exact wind: 95% (92–97%).

<div class="src">Paired: every resample draws the same hours for all three columns, so the ratio's interval keeps their link. 10,000 resamples of 6-hour blocks; 3 h and 12 h give a lower bound of 1.77 and 1.65. 71 stagnant hours, January 2017 · NOx ≥ 1 µg/m³ · 3-h column from hour 3 (69 h) · <code>voi-sweep.mjs</code>; 18% also <code>ensemble-check.js</code>. Cone misses, round-3 radio cone → cone aged to the end of the hour: 13.4% → 0.1% (762 → 6 of 5,703 site-hours; <code>voi-sweep.mjs</code> and <code>ensemble-check.js</code>).</div>

<!--
BACKUP 7 · PROOF TABLE (0 s; Q&A only). Not part of the five minutes.
To jump: press G, type the slide number, Enter (or the URL hash #/6 … #/9).
"Is 42% good?" — "It is not the ceiling. Without a reading, one call in six is right; with the
radio, two in five; with the exact wind, ninety-five percent. The gap to ninety-five is what a
fresher reading buys."
"Why only January 2017?" — "It is the stagnant episode we have hour by hour, with weather and
measurements: about four days, so we show an interval, not a point. The wind cone was checked on
2023." (Right-call numbers are January 2017 only.)
"Does the radio cone miss places?" — "We found our own bug. Our first radio cone was too narrow:
it missed thirteen in a hundred of the site-hours the real weather reached. Aged to the end of the
hour, it misses six in five thousand seven hundred." (762 → 6 of 5,703, two scripts.)
"Right according to what?" — "The places our model plume reaches with the wind measured that hour
at the airport station; it is a ranking check, not a measured concentration."
-->

---

# Credits

- Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5.
- Weather: KNMI station 344 Rotterdam The Hague Airport; ERA5 (ECMWF/Copernicus).
- Air quality: Luchtmeetnet (RIVM, DCMR).
- Sources and sites: Emissieregistratie 2024 (RIVM); DUO, LRK, OSM, CBS via PDOK.
- Speech-to-text: whisper.cpp with ggml-large-v3-turbo, run offline.

<div class="src">Group 5 · 4TU/14UAS × EC³ Winter School 2026 · AIR × AI · Rotterdam</div>

<!--
BACKUP 8 · CREDITS (0 s; leave on screen after the pitch if the jury takes no questions).
-->

---

# Blackout mode in five answers

| Question | Answer |
| --- | --- |
| Runs locally | Production build on 127.0.0.1: plume ensemble, triage, value of information, both sheets, tile-free map. Offline Whisper speech-to-text natively on the same laptop. |
| Data stored | 94 industrial sources, 1,369 sensitive sites, CBS squares and wijken, the 2017 episode, 10 years of KNMI 344 wind statistics, ERA5 lid percentiles. |
| Sensor or service silent | Every plausible value instead: a wind cone aged by the reading's age, a speed ladder, the classes the sun allows, a lid ensemble. No direction: no phone list. Misheard: refused. |
| Client-side | All page logic in the browser; no server code. Whisper is native, outside the browser. |
| Who is helped | Day nurseries, schools, care homes: phone page of 30 and a broadcast page by wijk, from the DCMR control room. |

<div class="src">Served <code>/smog</code>: 41 requests, all to 127.0.0.1 (round 5). Still remote and outside the demo: base-map tiles on other pages, forecast mode, 3D city tiles. Pager and phone working in an outage: [assumed]. Port workers are not served by this demo.</div>

<!--
BACKUP 9 · BLACKOUT MODE (0 s; Q&A, or show during the demo if the jury asks for the five questions).
Say "Wi-Fi physically off" only if step B was done.
"Why the airport radio, not a wind vane on the roof?" — "Any wind a person reads goes in the same
box; a roof vane is the obvious next step, and the radio is what exists in every city today."
"Is the speech recognition in the browser?" — No, natively on the same laptop, offline.
"What if the airport radio is down too?" — The page stays on the broadcast page and "most valuable
missing input: wind direction"; any wind a person reads from any source goes in the same box.
-->
