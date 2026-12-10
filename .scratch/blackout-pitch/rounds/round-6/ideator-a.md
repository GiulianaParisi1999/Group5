# Round 6 · Ideator A: users and impact

Role: the person, the hour, the decision, the demo moment, the spoken script, and now the stage.

Labels: **[model]** repo dispersion code · **[measured]** register, station or reanalysis ·
**[assumed]** my reasoning, not checked · **[checked]** I ran or read it this round.

**Status: the script is final. Not timed by a human.** Nothing in the story changed: no new
beat, number, persona, channel or input. This round is the stage: two pointing cues, a role
table, and the stopwatch sheet for step C.

## How I acted on the steering

| Asked | Done |
| --- | --- |
| J, T, must-fix 5: "about doubles" in the sentence | Done in beat 5. "More than doubles" is gone from my script and ledger. The slide says "×2.3" (documenter). |
| J, must-fix 6: the first two cuts | Done: "What is the room missing?" and "Not the forecast." are out of beat 2. Re-measured beat 2 offline: 23.8 s → 18.5 s **[checked]**. |
| J: mark the two pointing cues | **▶ POINT + READ** in beats 3a and 3c, with the exact panel string the presenter reads aloud. |
| J: role table (presenter, laptop driver, sheet holder) | Below, with blank slots and the rule for who can fill which slot. |
| J: stopwatch sheet in front of the step-C person | Below, as a one-page sheet with beat, last words (cue to stop the lap) and a seconds box. |
| T (1), must-fix: type the misheard line in 3b | Beat 3b: the presenter **types** `wind to niner 0 degrees 4 knots`. I ran `parseAtis` + `refusal()` on it: "Direction unclear (heard 'to 90'): not used. Type it or listen again." **[checked, node, `atis.js` in the working tree]**. The checklist's capitalised string with a comma gives the same text **[checked]**. The real transcript stays on the clipboard for 3c. |
| T (2): "top 8 appears; the phone page holds 30" | Beat 3c stage direction, word for word. Plus "scroll once to Print phone page" (step B checks it). |
| T (3), must-fix ledger: "one in four" = yes; no pending rows | Ledger below: every row "yes". Held is 23.0% (434 / 1,891, from hour 3), T's figure; I had written 1,926 as the denominator in round 5, now corrected. 13.4% is two scripts. |
| T: Q&A 12 | Added (below). |
| T: re-read Q&A 9 from the file, one line | `story-hour.json`: heard tri30 `rightOf30` = 5; truth count 208; list 1,357 → chance 30 × 208 / 1,357 = 4.6. Unchanged **[checked, node]**. |
| Must-fix: no "Wi-Fi is off" without step B | 3a's first sentence is conditional, with the fallback line written out. |
| Drop list | None of: "more than doubles", "doubles" against the held screen, B's beat 4, "nearly double" on stage, 16.4%, "wind to 90 knots", "the top 30 appears", 13.4% as single-source, any new beat or number. |

## Final script

Cues: **▶ POINT + READ** = presenter points at the panel line and reads it aloud, word for word
(it is about 11 px on a projector; zoom about 150% is set in step B). **[D]** = laptop driver.
**[S]** = sheet holder.

**1. Problem** *(slide 1)*

> Five to eight, a Tuesday in January. The air over Rotterdam has not moved all night. The DCMR
> control room runs the smog protocol, and it starts with a website and an e-mail. Tonight the
> Internet is gone. The room is staffed, responsible, and blind. In Charlois, a day nursery has
> just opened.

**2. Insight** *(slide 2)*

> One number: the wind direction. In all seventy-one stagnant hours of the January 2017 episode,
> it is the input worth most: knowing it cuts the warning list about three times.

**3a. Held, refusing** *([D] switches to `/smog` at the 08:00 hour, zoom about 150%; badges: wind
"held 3 h", class and lid "unknown")*

> **Only if a person did step B:** This laptop has no Wi-Fi.
> **Otherwise:** This page is served from this laptop's own address.
>
> The page's last wind reading is three hours old, so it keeps every wind that could be blowing.
> It names what it misses most: the wind direction. And it refuses to rank phone calls it cannot
> justify.

**▶ POINT + READ:** "No phone list: without a direction the order is no better than the list.
Print the broadcast page."

> It prints one thing: the broadcast page, by neighbourhood.

*[S] holds up sheet 1.*

**3b. A bad read, refused; then the radio** *([D] clicks the transcript box and **types**
`wind to niner 0 degrees 4 knots`, never pastes; clicks Read wind; panel: "Direction unclear
(heard 'to 90'): not used. Type it or listen again." [D] clears the box. The clip plays, cut to
the wind line, label on screen "read by a team member, not a real broadcast")*

> First, a bad read: the speech model heard "to niner zero". The page says: direction unclear,
> not used. Now the real broadcast.

*If a typing slip gives "No direction in …" instead: the presenter says "The page says: not
used." and goes on. It still refuses **[checked]**: a misspelt "degrees" gives that message.*

**3c. Heard and ranked** *(transcript in the terminal, already on the clipboard; [D] ⌘V, Read
wind, confirms 260° / 4 kt; badge "heard, 5 min"; **the top 8 appears; the phone page holds
30**; the phone-page button turns on; [D] scrolls once to Print phone page)*

> The laptop turns the radio into text, offline. A person checks: two sixty, four knots, and
> confirms. Now the page ranks: thirty calls, one caller, ninety minutes, stamped with the
> reading's age.

**▶ POINT + READ:** "List unchanged (1,357) · call order now weighted toward 260°."

> The list stays wide, because by nine this reading is an hour old; only the order leans toward
> two sixty. Prokino Charlois is on the broadcast page for Charlois, in every state.

*[S] holds up sheet 2.*

**4. Proof** *(slide 4; [S] hands sheet 2 to a juror)*

> Over the whole episode, without a wind reading, about one call in six is right; with the
> three-hour-old reading, one in four; with the radio reading, an hour old, about two in five.
> And we found our own bug. Our first radio cone was too narrow: it missed thirteen in a hundred
> of the site-hours the real weather reached. Aged to the end of the hour, it misses six in five
> thousand seven hundred. It ranks places; it does not measure air.

**5. Next step and sentence** *(slide 5)*

> Next: one laptop in the DCMR control room and one stagnant-night drill this winter, with these
> two sheets. Then a fresher source for the one number: with the exact wind, right calls reach
> ninety-five percent. When the Internet goes down, our AI knows the one number it is missing,
> the wind direction, and how old it is. One sentence from the airport radio, confirmed by a
> person, about doubles the calls that reach the right places, and almost nobody drops off the
> warning.

Further cuts, only if the stopwatch says over 4:15, in this order: "one caller, ninety minutes"
(about 2 s; the page still prints it) → "Then a fresher source … ninety-five percent." (about
8 s; 95% stays on slide 5).

## Roles on stage

| Role | Name | Does | Rule |
| --- | --- | --- | --- |
| Presenter | ______ | Speaks all beats; does the two ▶ POINT + READ cues; does not touch the laptop. | Not the step-C stopwatch person in rehearsal (someone must hold the watch). |
| Laptop driver | ______ | Slides and app: switch to `/smog`, type the misheard line, clear, ⌘V, confirm, scroll to Print phone page, back to slides. | The person who did step B, so the keystrokes and the zoom are rehearsed hands. |
| Sheet holder | ______ | Holds up sheet 1 (3a) and sheet 2 (3c); hands sheet 2 to a juror in beat 4. | The person who did step D, so the sheets are the ones from the checked build. |

Human steps (from `concept.md`; owners still blank): A clip ______ · B Wi-Fi-off run ______ ·
D print ______ · C stopwatch ______. **If not done by 06:10, they are the first task tomorrow, in
the order A → B → D → C, with these names.** No agent can do them, and I report none of them as
done.

## Stopwatch sheet (for the step-C person; print it and put it in their hand)

One run, slides and app as on stage, the laptop driver doing the real keystrokes. Start on the
presenter's first word. Press lap when the presenter says the last words in the "lap at" column.

| Beat | Lap at (last words) | Machine read | Seconds (person) |
| --- | --- | --- | --- |
| 1 Problem | "…a day nursery has just opened." | 32.6 s | |
| 2 Insight | "…about three times." | 20.5 s | |
| 3a Held | "…by neighbourhood." + sheet 1 up | 33.7 s + read-aloud line | |
| 3b Bad read; radio | clip ends | about 30.5 s | |
| 3c Heard | "…in every state." + sheet 2 up | 51.2 s + read-aloud line | |
| 4 Proof | "…it does not measure air." | 46.4 s | |
| 5 Sentence | "…drops off the warning." | 45.0 s | |
| **Total** | | **about 4:20 (260 s)** | **must be ≤ 4:15 (255 s)** |

Timer: ______ · Date/time: ______ · Zoom used: ______ % · Over 4:15? Take the cuts above in order.

**Timing method and honesty.** Machine voice (macOS `say -v Albert`, about 103 wpm, offline,
`afinfo`). Beat 2 and beat 5 re-measured this round (18.5 s, 43.0 s speech) **[checked]**; the
rest are round-5 measurements. Silent seconds are estimates **[assumed]**: typing the misheard line
adds about 4 s over a paste (T's 5 s minus the paste); the two ▶ POINT + READ lines add speech
that the round-5 read did not include, about 6 s each at the machine pace **[assumed, not
measured]**. So the machine read is about 4:20 and plausibly 4:30 with the read-aloud lines; at
130 wpm it is about 3:45 **[assumed]**. **Not timed by a human.** The stopwatch decides.

## Every spoken number (no pending rows)

"Right calls" = right calls in the first 30 ÷ min(30, true list), pooled over the 71 stagnant
hours, NOx ≥ 1 µg/m³ (T's and B's definition).

| Spoken | Figure | Script | Stage |
| --- | --- | --- | --- |
| "seventy-one stagnant hours … input worth most" | 71 of 71 hours | `voi-sweep.mjs` | yes |
| "about three times" | median 3.2× (2.91–3.29) | `voi-sweep.mjs --classes=shipped` | yes |
| "three hours old" | held case, `ageMin` 180 | `story-hour.json` | yes |
| "direction unclear, not used" | `refusal()` on the typed line | `atis.js` | yes, shown live **[checked this round]** |
| "two sixty, four knots" | KNMI HH 7: 260°, 2.0 m/s | `knmi344-2017-01.csv` | yes **[measured]** |
| "thirty calls, one caller, ninety minutes" | N = 30 | none | yes, labelled **[assumed: 3 min a call]** |
| "by nine … an hour old" | reading 06:55Z, end of the hour 08:00Z | `ensemble.js` | yes |
| "about one call in six" | 18% (349 / 1,926), silent | `voi-sweep.mjs` | yes |
| "one in four" | 23.0% (434 / 1,891), held from hour 3 | `voi-sweep.mjs` (B, round 5) | **yes** (was pending) |
| "about two in five" | 42% (818 / 1,926), heard tri30 | `voi-sweep.mjs` | yes |
| "thirteen in a hundred" | 762 / 5,703 (13.4%), first cone | `voi-sweep.mjs --heard-hour=0` and `ensemble-check.js` | yes, two scripts |
| "six in five thousand seven hundred" | 6 / 5,703, aged cone | both scripts | yes |
| "ninety-five percent" | exact wind | `voi-sweep.mjs` | yes |
| "about doubles" | ×2.34, paired 90% 1.68–3.38 | B's paired 6-h block bootstrap | **yes** (was pending; lower bound < 2 → "about") |
| "almost nobody drops off the warning" | 6 / 5,703 | both scripts | yes |

## Q&A 12 (new; the other eleven are unchanged from round 5 and in `concept.md`)

12. **"After the radio, why does the panel still say the wind direction is the most valuable
    missing input?"** "Because by nine the reading is an hour old. The page keeps every direction
    the wind could have turned to in that hour, so a fresher direction is still worth the most.
    That is why it stamps the reading's age and asks again before each batch of calls."
    (`story-hour.json`, heard case: VOI best = direction **[checked]**. I do not speak the count;
    whether the panel shows it is the engineer's must-fix.)

## What I need from the wind engineer

1. The heard-state VOI line hidden or reworded ("a fresher reading would leave about N"), with a
   test, so the juror does not see 426 → 562 at the payoff. Q&A 12 fits either choice.
2. `npm run test:slow` once. No other engine change: the script quotes the current strings.

## What I need from the data scout

1. Checklist B: the typed string and the refusal text exactly as above; the full `NO_PHONE`
   line; "top 8 appears; the phone page holds 30"; one scroll to Print phone page; zoom level and
   the 5 m check; seconds for 3b.
2. Print my stopwatch sheet next to the two demo sheets in step D, so the step-C person has it.

## Why this wins

- **The AI refuses twice before it helps**, live: no phone list without a direction, and no
  misheard direction. One radio sentence, confirmed by a person, then turns the list on.
- **The juror holds the result:** sheet 2 in a juror's hand in beat 4, stamped with the
  reading's age.
- **Every baseline is named and every number has a script.** The verb follows a rule the team
  wrote before the number came in.
- **The stage is now written down:** who does what, which two lines are read aloud, and a sheet
  that closes the timing in one run.

## Open questions for the mentors

None that need a ruling. One choice for the team, not the mentors: the three names.

## What I did not check

- Any human read or stopwatch; no names are filled in.
- The read-aloud lines and the typing in a timed run; their seconds are estimates.
- The panel in a browser at 150% zoom, or from 5 m; the scroll to Print phone page.
- The clip, Whisper on it, the ⌘V path on stage, Wi-Fi physically off, printing.
- The engineer's round-6 VOI change (not in the working tree when I wrote this).
- Whether a real DCMR operator would work this way; the advice wording; traffic's share of NOx
  in Charlois.
