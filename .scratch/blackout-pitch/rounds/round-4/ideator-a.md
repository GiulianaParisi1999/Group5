# Round 4 · Ideator A: users and impact

Role: the person, the hour, the decision, the demo moment and the spoken script.

Labels:

- **[model]**: output of the repo's dispersion code.
- **[measured]**: register, station or reanalysis data.
- **[assumed]**: my reasoning, not checked.
- **[checked]**: I ran or read it this round.
- **[pending]**: the ledger says the number waits for the cone fix and one re-run in the app's code path.

This round I wrote **one script and nothing else**: no alternative script, no bars, no new
persona, slot or channel. It follows the three beats the mentors asked for: silent and refusing →
heard, confirmed and aged → proof over the episode. It ends on the DCMR drill and Mentor J's
sentence. Every spoken number is tied to a script in the ledger below the script.

**No human has read this script aloud yet.** The times below come from a machine voice, offline,
the same method as in round 3. A teammate must do the stopwatch run (sheet below).

## How I acted on the steering

| Asked (mentor) | Done |
| --- | --- |
| J, T: one script around refuse → ask → say what it is worth; stop alternatives and bars | One script, five parts. Beat 3a refuses, 3c asks, hears and ranks, 4 says what the radio is worth over the episode. No alternative endings, no bars. |
| J: (1) silent names the missing input (71 of 71, about 3×), refuses to rank, prints the broadcast page only | Insight (beat 2) says 71 of 71 and "about three times". Beat 3a: "It names what it misses most … refuses to rank … prints one thing: the broadcast page, by neighbourhood." |
| J: (2) heard: transcribed offline, "to niner 0" refused, a person confirms 260°, the page ranks with the age stamped | Beat 3c, in that order, plus "stamped with the reading's age". |
| J: (3) proof: more than doubles, 18% → 42%; "no one dropped" or "6 of 5,703" only as the ledger allows | Beat 4: "more than double: from about one in six to about two in five" (Mentor T's wording of the same figure). The misses are said as "six in five thousand seven hundred", which is the ledger figure. "No one dropped" is **not** said in beat 4. For the sentence, see open question 1. |
| T: an hour-old heard wind lifts right calls from about 1 in 6 to about 2 in 5; an exact direction gives 95% (next step: a fresher source) | Beat 4 and beat 5, word for word. |
| T: delete "never dropped a site … ten thousand site-hours" | Deleted. Beat 4 now tells the bug: the first cone missed 13.4%; the aged cone misses 6 of 5,703. |
| T: replace "the cone closes to forty degrees" with the real change | Beat 3c: "The list stays wide, because by nine this reading is an hour old; only the order leans toward two sixty." On screen: list cone about ±95°, order weighted toward 260°. No degrees spoken. |
| J, T: Prokino "on the broadcast page for Charlois, in every state" | Beat 3c, verbatim. No rank, not on the phone page. |
| T: clock 07:55 if the clip is re-timed to 0655 | The script opens "Five to eight". The clip must say "time zero six five five" (needs the scout; today `atis-pitch-260.txt` still says 0645 **[checked]**). |
| J: end on the DCMR drill and the new sentence | Beat 5. The sentence is Mentor J's, verbatim. |
| J: two Q&A lines ("and at your own hour?"; the KNMI 260° window) | Q&A 9 and 10. Q&A 10 is corrected for the 07:55 clock (see the note there). |
| J: under 4:15 on a human stopwatch, or a clear note that no human has read it | 4:09 at the machine pace (about 103 wpm), 3:34 at 130 wpm. **No human has read it.** |
| Retire everywhere: the right thirty, 26 of 30, 80%, 0 of 10,778 / never dropped, "her nursery is on the sheet", "cone closes to forty degrees" | None of them is in this file outside this row and the "what I removed" list. |

**What I removed from my round-3 script:** the right-calls climax (R0 → R1 at the story hour),
"makes them the right thirty", "the cone closes to forty degrees", "never dropped a site … ten
thousand site-hours", "Prokino Charlois is on this sheet", the 240° → 40° visual, and my own
replacement ending. The silent seconds and "about two seconds" for Whisper are gone from the
spoken text, because the ledger does not say yes to them yet.

## The person, the hour, the decision (frozen; unchanged except the clock)

- **On stage:** the DCMR duty operator (fictional person, real role; Draaiboek Smog 2024 §2.3,
  reachable 24/7 per the DCMR peer review 2024, both sourced by the scout).
- **Helped:** the location manager of **Prokino Charlois KDV** (fictional person, real register
  site, wijk Charlois, `site-wijk.json`). She is **on the broadcast page for Charlois, in every
  state** (silent, held, heard), and not on the phone page **[model, `story-hour.json`,
  `person.inTrueList: true`]**.
- **Hour:** Tue 24 Jan 2017, **07:55 local**. The operator hears 260° / 4 kt (KNMI HH 7, the
  06:50–07:00 UT mean **[measured]**) and triages **08:00–09:00 local** (episode row
  `2017-01-24T07:00Z`, stored 270°, class E **[measured / model]**).
- **Decision changed:** the room calls thirty sites in a ranked order instead of refusing, and
  every site in the footprint, Prokino included, is on the radio page by wijk. The manager keeps
  the children inside and moves the walk. The advice wording is **[assumed, not checked with a
  GGD]**.

**Who else, in one line each (Q&A only, no new persona):**

- **Residents with asthma, parents:** reached by the broadcast page, read on regional calamity
  radio **[assumed channel]**.
- **Schools, day nurseries, care homes:** the phone page, called by the room. Of the 208 sites
  the real 08:00 weather flags at NOx ≥ 1, 88 are schools, 106 day nurseries, 12 care homes and
  2 hospitals **[model, `story-hour.json`; re-run pending]**.
- **GGD, Veiligheidsregio:** the same two sheets **[assumed hand-over]**.
- **Gemeente:** holds the site phone numbers that we do not have.
- **Port workers:** not served by this demo, and we say so if asked.

## The demo moment: two sheets, one radio sentence between them

The jury remembers **a laptop with Wi-Fi visibly off that refuses, listens, and then ranks**,
and **a sheet of paper in a juror's hand**.

- Left hand: the **silent** sheet, the broadcast page by wijk, with no phone list.
- Right hand: the **heard** sheet, the phone page with 30 rows, stamped "order from a heard
  wind, N min old" and "N = 30 per caller (assumed)".
- The right-hand sheet goes to a juror in beat 4.

**How it is shown offline:**

1. Wi-Fi is off on the stage laptop, visibly, and the build is served on localhost.
2. `/smog` opens at the 08:00 hour with the cached `story-hour.json`, so the held and heard
   states appear at once **[to build, engineer]**.
3. No true weather is on screen in blackout mode **[to build, engineer]**.
4. The clip is a local audio file, labelled "read by a team member, not a real broadcast".
5. Whisper runs natively in a terminal next to the browser. Fallback: the stored transcript,
   said as such.
6. Both sheets are pre-printed from the dry-run build. The presenter says "printed from this
   build", never "printed now".

## The script

Stage directions in *italics*. Numbers in the right column of the ledger below.

**1. Problem** *(slide 1)*

> Five to eight, a Tuesday in January. The air over Rotterdam has not moved all night. The DCMR
> control room runs the smog protocol, and it starts with a website and an e-mail. Tonight the
> Internet is gone. The room is staffed, responsible, and blind. In Charlois, a day nursery has
> just opened.

**2. Insight** *(slide 2)*

> What is the room missing? Not the forecast. One number: the wind direction. In all seventy-one
> stagnant hours of the January 2017 episode, it is the input worth most: knowing it cuts the
> warning list about three times.

**3a. Silent** *(switch to `/smog`; point at the Wi-Fi icon; badges: wind "held 3 h", class and
lid "unknown"; the panel line "Most valuable missing input: wind direction")*

> This laptop has no Wi-Fi. The page's last wind reading is three hours old, so it keeps every
> wind that could be blowing. It names what it misses most: the wind direction. And it refuses to
> rank phone calls it cannot justify. It prints one thing: the broadcast page, by neighbourhood.

*Hold up sheet 1.*

**3b. Radio** *(the teammate's clip plays, cut to the wind line: "… wind two six zero degrees,
four knots …"; the label "read by a team member, not a real broadcast" is on screen)*

**3c. Heard and ranked** *(the transcript appears in the terminal; the panel shows the refused
"to niner 0" case; the operator clicks confirm; badge "heard, N min"; the phone page appears)*

> The laptop turns the radio into text, offline. Had it heard "to niner zero", the parser would
> refuse. A person checks: two sixty, four knots, and confirms. Now the page ranks: thirty calls,
> one caller, ninety minutes, stamped with the reading's age. The list stays wide, because by
> nine this reading is an hour old; only the order leans toward two sixty. Prokino Charlois is on
> the broadcast page for Charlois, in every state. The page never pretends to know more than it
> heard.

*Hold up sheet 2.*

**4. Proof** *(slide 4; hand sheet 2 to a juror)*

> Over the whole episode, with a heard wind about an hour old, the right calls more than double:
> from about one in six to about two in five. And we found our own bug. Our first radio cone was
> too narrow: it missed thirteen in a hundred of the site-hours the real weather reached. Aged to
> the end of the hour, it misses six in five thousand seven hundred. It ranks places; it does not
> measure air.

**5. Next step and sentence** *(slide 5)*

> Next: one laptop in the DCMR control room and one stagnant-night drill this winter, with these
> two sheets. Then a fresher source for the one number: with the exact wind, right calls reach
> ninety-five percent. When the Internet goes down, our AI knows the one number it is missing,
> the wind direction, and how old it is. One sentence from the airport radio, confirmed by a
> person, more than doubles the calls that reach the right places, and nobody drops off the
> warning.

### Every spoken number, tied to its script

| Spoken | Ledger figure | Script | Ledger stage today |
| --- | --- | --- | --- |
| "seventy-one stagnant hours" | 71 of 71 hours, all 7 levels | `scripts/voi-sweep.mjs` | yes |
| "about three times" | median 3.20× (2.63–3.31), list silent ÷ direction known, NOx ≥ 1 | `voi-sweep.mjs` | yes |
| "three hours old" | held case: 310°, 3 m/s, `ageMin` 180 | `scripts/story-hour.js` → `data/plume/story-hour.json` (`cases[held]`) | scenario, not a claim |
| "two sixty, four knots" | KNMI HH 7: 260°, 2.0 m/s; clip text | `data/blackout/atis-pitch-260.txt`, `knmi344-2017-01.csv` | yes (measured); clip time must change to 0655 |
| "thirty calls, one caller, ninety minutes" | N = 30 per caller | none | yes, labelled **[assumed: 3 min per call]** |
| "by nine … an hour old" | reading 06:55Z, end of the triaged hour 08:00Z = 65 min | `ensemble.js` `heardHalfWidth(ageMin + 60)` | follows from the clock; the cone width is not spoken |
| "more than double … about one in six to about two in five" | 18% → 42–43% right calls in the first 30, silent → heard an hour old | `voi-sweep.mjs --age=60`; must be reproduced by the app's code path | **pending** |
| "thirteen in a hundred" | 762 of 5,703 (13.4%) missed by the ±20° cone | `voi-sweep.mjs`; 16.9% from `ensemble-check.js` (stride 6) still to reconcile | **pending** (the reconciled figure replaces it; the words follow the number) |
| "six in five thousand seven hundred" | 6 of 5,703 (0.1%) missed by the aged cone | `voi-sweep.mjs --age=60`; to be reproduced by `ensemble-check.js` 'heard prev' on all 71 h | **pending** |
| "ninety-five percent" | right calls with the true direction and speed, class and lid unknown | `voi-sweep.mjs` | yes, slide label "true direction known" |
| "more than doubles … nobody drops off the warning" | Mentor J's sentence | the two pending rows above | see open question 1 |

**If a pending number moves after the app run**, the number in the sentence changes and no other
word does. If the doubling does not hold in the app's code path (heard ÷ silent < 2), beat 4 and
the sentence say "lifts", and I would need the mentors' ruling, not a new script from me.

### Timing (machine voice, not a human)

**Method [checked]:** each beat as a text file, read by macOS `say -v Albert` into a scratch
file, offline, and the length read with `afinfo`. The voice reads at about 103 wpm with pauses,
slower than a calm presenter. The silent seconds are my estimates **[assumed]**, assuming the
cache is wired (no 9.0 s / 5.6 s waits) and the clip is cut to the wind line.

| # | Beat | Words | Machine read | At 130 wpm | Silent action **[assumed]** | Total (machine) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Problem | 53 | 30.6 s | 24.5 s | 2 s (slide) | 32.6 s |
| 2 | Insight | 38 | 23.8 s | 17.5 s | 2 s (slide) | 25.8 s |
| 3a | Silent | 51 | 27.7 s | 23.5 s | 6 s (switch, Wi-Fi icon, sheet 1 up) | 33.7 s |
| 3b | Radio | 0 | 0 | 0 | 10 s (clip, wind line only) | 10.0 s |
| 3c | Heard and ranked | 84 | 51.7 s | 38.8 s | 10 s (transcript, confirm, sheet 2 up) | 61.7 s |
| 4 | Proof | 77 | 36.9 s | 35.5 s | 4 s (slide, sheet to juror) | 40.9 s |
| 5 | Next + sentence | 83 | 42.7 s | 38.3 s | 2 s (slide) | 44.7 s |
| | **Total** | **386** | **213.4 s** | **178 s** | **36 s** | **249.4 s = 4:09** (3:34 at 130 wpm) |

Margin: 6 s to Mentor J's 4:15 and 21 s to Mentor T's 4:30, at the machine pace. The risks are
the clip (a full ATIS read is about 25 s; cut it to the wind line) and the confirm step. If the
stopwatch run is over 4:15, cut in this order: "Not the forecast." (–2 s), "The page never
pretends to know more than it heard." (–5 s), "Then a fresher source … ninety-five percent."
(–8 s; the 95% stays on slide 5).

**Stopwatch sheet for the teammate** (one run, slides and app as on stage, Wi-Fi off):

| Beat | 1 | 2 | 3a | 3b | 3c | 4 | 5 | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Seconds | | | | | | | | must be ≤ 255 |

## Q&A (prepared, not spoken unless asked)

1. **"Isn't the radio step circular?"** "No. The radio gives the wind from just before eight,
   260°. The page triages eight to nine, whose stored wind is 270°, and every score is against
   that hour."
2. **"Traffic is most of the NOx in Charlois."** "Yes, and we do not model it. The page ranks
   where the port's stacks could reach. Traffic is the background, the same on both sheets."
   (Traffic's share **[assumed, not checked]**.)
3. **"Why no phone list without the wind?"** "Because it would be close to a lottery. Over the
   episode a silent top thirty gets about one call in six right. So it prints the broadcast page
   and asks for the wind." (18%, `voi-sweep.mjs`, pending the app run.)
4. **"Thirty calls?"** "One caller, three minutes a call, ninety minutes. That is our assumption,
   printed on the page. Two callers, sixty rows."
5. **"Where is Prokino on the list?"** "On the broadcast page for Charlois, in every state. We
   do not promise a phone rank."
6. **"Is the speech recognition in the browser?"** "No, it runs natively on the same laptop,
   offline. The browser gets text; a person confirms the numbers."
7. **"Who else is helped?"** The one-line list above. Port workers are not served by this demo.
8. **"What if the airport radio is down too?"** "Then the page stays silent: the broadcast page,
   and 'most valuable missing input: wind direction'. Any wind a person reads, from any source,
   goes in the same box."
9. **"And at your own hour?"** (Mentor J's line, with the ledger figure) "Five of the first
   thirty. Chance is about five. It was a westerly that turned ten degrees in the hour, which is
   why the page stamps the reading's age and asks again before each batch of calls." (R1 5 of 30
   tri30, 3 uniform, chance about 4.8, `story-hour.json`; **re-run pending after the cone fix**.
   Re-listening is an **[assumed]** operating rule.)
10. **"Where does the 260° come from?"** "From KNMI's station record: the mean wind from ten to
    eight to eight o'clock. Our broadcast at five to eight sits inside that window. A real
    airport broadcast uses its own averaging, which we did not check." (KNMI DD = mean of the
    last 10 min of the hour, HH 7 = 06:50–07:00 UT = 07:50–08:00 local **[measured, KNMI
    header]**.) *Note:* Mentor J's wording, "five minutes after the broadcast", fits the old
    07:45 clock. With 07:55 the broadcast is five minutes **before the end** of the window. I
    wrote the line for 07:55.

## What I need from the wind engineer

1. **The age-correct heard cone in the app**, then one full 71-hour run of `ensemble-check.js`
   'heard prev' and a re-run of `story-hour.js`. They fill the four pending rows: the doubling
   (18% → 42%), the 13.4% (or the reconciled figure), the 6 of 5,703, and Q&A 9. I saw the change
   in progress in the working tree (`heardHalfWidth(ageMin + HEARD_HOUR)` in `ensemble.js`); I did
   not run it.
2. **No true weather on screen** in blackout mode (`SmogControls.svelte` 82–86). Beat 3a says
   the page does not know the wind; the header must not show 270°.
3. **The cache wired into `/smog`**, so 3a and 3c take the seconds in my table, not 9.0 s and
   5.6 s.
4. **The panel line** "Most valuable missing input: wind direction (last heard N min ago)". Beat
   3a points at it.
5. **The heard badge with the age** and the phone page header "order from a heard wind, N min
   old · N = 30 per caller (assumed)". Beat 3c says "stamped with the reading's age".
6. **A visible refused "to niner 0" case** in the panel or the terminal (beat 3c, "had it heard …
   the parser would refuse"). If the panel cannot show it, the terminal runs the stored case once
   before the clip.
7. **The two sheets**, pre-printed from the dry-run build: broadcast page by wijk (silent), phone
   page (heard).

## What I need from the data scout

1. **The clip text re-timed to 0655** (`atis-pitch-260.txt` still says "time zero six four
   five"), and the human checklist that gets the clip recorded by a teammate, cut to the wind
   line, with its length in seconds (it sets beat 3b).
2. **The transcript fallback slide**, in case Whisper or the audio fails on stage.

## What I need from the team (human only; no agent can do these)

- **A teammate reads this script aloud once with a stopwatch** and fills the sheet above.
- A teammate records the 260° clip.
- One run with Wi-Fi physically off on the stage laptop, serving `build/` with the real server
  (`.mjs` as JavaScript).

## Why this wins

- **The AI refuses before it helps, and says why on paper.** A juror holds the proof: one sheet
  a blind room can honestly print, and one it prints after a single radio sentence.
- **The insight is jury-proof and on screen:** one missing number, 71 of 71 hours, about 3×.
- **"We found our own bug"** turns the team's hardest night into 15 seconds of credibility. Few
  teams will show a number that went against them and how they fixed it.
- **The blackout is shown, not told:** Wi-Fi off, a voice, text in the terminal, a person
  confirms, the page ranks.
- **One script, every number with a script path.** If a pending figure moves, a number changes,
  not the story.

## Open questions for the mentors

1. **"Nobody drops off the warning" next to "six in five thousand seven hundred".** Beat 4 says
   six site-hours were missed; forty seconds later the sentence says nobody drops. A juror can
   hear the contradiction. Mentor J's rule allows the clause at 0.1% or less, and 6 of 5,703 is
   0.105%. Should the sentence keep "nobody" (J's rule, rounded), or should Mentor J change one
   word ("and almost nobody drops off the warning")? I have not changed his sentence; I ask him
   to rule once, and the script takes the answer.
2. **"Had it heard 'to niner zero', the parser would refuse."** On stage the clip says 260°, so
   the refusal is shown from a stored case, not live. Is a stored case on screen enough for
   Mentor J's beat (2), or should the clip itself contain a misheard first read?
3. **"Thirteen in a hundred" in the proof.** If the reconciled figure comes out at 16.9%, beat 4
   says "seventeen in a hundred". Agree that the bug story stands at either figure?

## What I did not check

- Any number after the cone fix: the four pending rows are the round-3 figures from
  `voi-sweep.mjs`, not from the app's code path.
- A human read: my times are a synthetic voice at about 103 wpm.
- The clip (not recorded), its length, Whisper on it, and the stored "to niner 0" display.
- Anything in a browser or offline; I started no server and printed nothing.
- Whether a real DCMR operator would confirm a radio wind, call nurseries, or hand sheets to the
  GGD, the Veiligheidsregio and the Gemeente; who reads the broadcast page on air in an outage.
- Traffic's share of NOx in Charlois; KDV morning routines; the advice wording.
- Whether a real ATIS at 07:55 reports the same 260° as KNMI's 10-minute mean.
