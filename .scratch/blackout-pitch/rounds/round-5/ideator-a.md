# Round 5 · Ideator A: users and impact

Role: the person, the hour, the decision, the demo moment and the spoken script.

Labels: **[model]** repo dispersion code · **[measured]** register, station or reanalysis ·
**[assumed]** my reasoning, not checked · **[checked]** I ran or read it this round ·
**[pending]** a script must still produce it this round (named in the ledger).

This round I changed **three things in the round-4 script and nothing else**: the beat-4
baseline, the word "almost" in the sentence, and the "to niner zero" refusal moved before the
clip. I cut one line that was already first on my agreed cut list. No new persona, channel,
input, threshold or variant.

**Human stopwatch: not yet. Owner: ______ (the team must write a name; checklist row C).** No
agent can do it. My times below are a machine voice, offline.

## How I acted on the steering

| Asked | Done |
| --- | --- |
| J (1): name the baseline in beat 4, "without a wind reading, about one in six; with a radio reading an hour old, about two in five" | Beat 4 says J's two clauses, in his words. |
| T: the baseline must match the stage state (held), or start in silent | The app has **no silent state** reachable from the UI: `SmogView.svelte` 112 always uses the station's last reading (held) or the heard wind; "silent" exists only as a case in `story-hour.json` **[checked]**. Starting in silent would be a new feature, and the story is frozen. So beat 4 also names the state the stage shows, **between** J's two clauses: "with the three-hour-old reading, one in four". One sentence, three numbers, every baseline named, and the held state is never paired with 18%. |
| T, J: take the verb from B's paired ratio | Beat 4 now has **no verb**: it says the three fractions and nothing about doubling. The verb is only in the sentence (beat 5), against the silent baseline that beat 4 has just named. Rule in the ledger: "more than doubles" if B's paired lower bound of heard ÷ silent is ≥ 2, otherwise "about doubles". Nothing else in the sentence moves. |
| J (2), T: "almost nobody drops off the warning" | In the sentence, verbatim. "Nobody" without "almost" and any "never" about misses are gone. |
| J (3): say "to niner zero" over the stored refusal, before the clip; no misheard read in the clip | New beat 3b: before the clip. The clip stays clean. |
| T: show the refused case as a live paste of the misheard line, before the real one | Beat 3b combines both rulings: the presenter pastes the **stored** line "Wind to niner 0 degrees, 4 knots" into the panel's transcript box, clicks Read wind, and the panel shows the engineer's new message "Direction unclear (heard 'to 90'): not used. Type it or listen again." (`refusal()` in `atis.js`, in the working tree **[checked, read only; not run]**). The spoken line quotes the screen. Fallback: the same line in the terminal (`atis-parse.js`). |
| T: ledger rows resolved; Q&A 9 chance 4.6 | Ledger below: 18%, 42%, 13.4%, 6 of 5,703 and 95% are "yes". Q&A 9 says 4.6. Two rows remain **[pending]** for B's round-5 run and I say which. |
| J, T: stop asking for single-word rulings; stop variants | No variant, no ruling asked. Where a number decides a word, the rule is in the ledger. |
| J, T: script matches the screen in held and heard | Beat 3a "refuses to rank phone calls" matches the new panel line "No phone list: without a direction the order is no better than the list. Print the broadcast page." Beat 3c "the list stays wide … only the order leans toward two sixty" matches "List unchanged (1,357) · call order now weighted toward 260°" (`panel-text.js`, working tree **[checked, read only]**). |
| Drop list | None of: "Heard wind: 1,357 → 1,357", 1,298, "nobody" without "almost", 31%, 16.9%, any Prokino rank, R1 = 5 of 30 on stage, "at most about 5% by design" spoken, screenshot 5 as app output. |

## The person, the hour, the decision (frozen)

- **On stage:** the DCMR duty operator (fictional person, real role; Draaiboek Smog 2024 §2.3;
  reachable 24/7 per the DCMR peer review 2024, both sourced by the scout).
- **Helped:** the location manager of **Prokino Charlois KDV** (fictional person, real register
  site, wijk Charlois). She is on the **broadcast page for Charlois, in every state**, never on
  the phone page, and no rank is spoken **[model, `story-hour.json`, `person.inTrueList: true`]**.
- **Hour:** Tue 24 Jan 2017, 07:55 local. The radio gives 260° / 4 kt (KNMI HH 7 **[measured]**);
  the page triages 08:00–09:00 local (stored 270°, class E **[measured / model]**).
- **Decision changed:** the room calls thirty sites in a ranked order instead of refusing, and
  every site in the footprint is on the radio page by wijk. The manager keeps the children inside
  and moves the walk. Advice wording **[assumed, not checked with a GGD]**.
- **Who else (Q&A only):** residents with asthma and parents via the broadcast page on regional
  radio **[assumed channel]**; schools, day nurseries and care homes via the phone page; GGD and
  Veiligheidsregio receive the same two sheets **[assumed]**; the Gemeente holds the site phone
  numbers we lack; port workers are not served by this demo, and we say so.

## The demo moment (unchanged)

**A laptop with Wi-Fi visibly off that refuses, refuses a bad read, listens, and then ranks; and
a printed sheet in a juror's hand.** Left hand: the broadcast page (held, no phone list). Right
hand: the phone page (heard), stamped with the wind's age and "N = 30 per caller (assumed)". It
goes to a juror in beat 4.

Offline: `npm run preview` on 127.0.0.1 with Wi-Fi off; `/smog` at the cached 08:00 hour; the
clip a local file labelled "read by a team member, not a real broadcast"; Whisper native in a
terminal, `atis-clip.sh run` puts the transcript on the clipboard (`pbcopy`, in the scout's
working tree **[checked, read only]**), ⌘V into the panel; sheets pre-printed from the dry-run
build, said as "printed from this build".

## The script

**1. Problem** *(slide 1)*

> Five to eight, a Tuesday in January. The air over Rotterdam has not moved all night. The DCMR
> control room runs the smog protocol, and it starts with a website and an e-mail. Tonight the
> Internet is gone. The room is staffed, responsible, and blind. In Charlois, a day nursery has
> just opened.

**2. Insight** *(slide 2)*

> What is the room missing? Not the forecast. One number: the wind direction. In all seventy-one
> stagnant hours of the January 2017 episode, it is the input worth most: knowing it cuts the
> warning list about three times.

**3a. Held, refusing** *(`/smog` at the 08:00 hour; point at the Wi-Fi icon; badges: wind "held
3 h", class and lid "unknown"; panel: "Most valuable missing input: wind direction" and "No phone
list: without a direction the order is no better than the list. Print the broadcast page.")*

> This laptop has no Wi-Fi. The page's last wind reading is three hours old, so it keeps every
> wind that could be blowing. It names what it misses most: the wind direction. And it refuses to
> rank phone calls it cannot justify. It prints one thing: the broadcast page, by neighbourhood.

*Hold up sheet 1.*

**3b. A bad read, refused; then the radio** *(paste the stored line "Wind to niner 0 degrees, 4
knots" into the transcript box, click Read wind; the panel shows "Direction unclear (heard 'to
90'): not used. Type it or listen again." Clear the box. Then the clip plays, cut to the wind
line, label on screen)*

> First, a bad read: the speech model heard "to niner zero". The page says: direction unclear,
> not used. Now the real broadcast.

**3c. Heard and ranked** *(transcript in the terminal, already on the clipboard; ⌘V, Read wind;
the operator confirms 260° / 4 kt; badge "heard, 5 min"; panel "List unchanged (1,357) · call
order now weighted toward 260°"; the top 30 appears and the phone-page button turns on)*

> The laptop turns the radio into text, offline. A person checks: two sixty, four knots, and
> confirms. Now the page ranks: thirty calls, one caller, ninety minutes, stamped with the
> reading's age. The list stays wide, because by nine this reading is an hour old; only the order
> leans toward two sixty. Prokino Charlois is on the broadcast page for Charlois, in every state.

*Hold up sheet 2.*

**4. Proof** *(slide 4; hand sheet 2 to a juror)*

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
> person, more than doubles the calls that reach the right places, and almost nobody drops off
> the warning.

*(The verb "more than doubles" stands only under the ledger rule below; otherwise "about
doubles". No other word changes.)*

### Every spoken number, tied to its script

"Right calls" has one definition (Mentor T, B's): right calls in the first 30 ÷ min(30, true
list), pooled over the 71 stagnant hours, NOx ≥ 1 µg/m³. Stage numbers come from `voi-sweep.mjs`
only.

| Spoken | Figure | Script | Stage |
| --- | --- | --- | --- |
| "seventy-one stagnant hours … input worth most" | 71 of 71 hours, all 7 levels | `src/visualization/scripts/voi-sweep.mjs` | **yes** |
| "about three times" | median 3.2× (2.91–3.29), list silent ÷ direction known | `voi-sweep.mjs --classes=shipped` | **yes** |
| "three hours old" | held case 310°, 3 m/s, `ageMin` 180 | `story-hour.js` → `story-hour.json` | **yes** (the scenario on screen) |
| "to niner zero … direction unclear, not used" | `parseAtis` gives no direction; `refusal()` gives the message | `atis.js`, `atis.test.js`; T ran `parseAtis` in round 4 | **yes** (shown live) |
| "two sixty, four knots" | KNMI HH 7: 260°, 2.0 m/s | `atis-pitch-260.txt`, `knmi344-2017-01.csv` | **yes** (measured) |
| "thirty calls, one caller, ninety minutes" | N = 30 per caller | none | **yes**, labelled **[assumed: 3 min a call]** |
| "by nine … an hour old" | reading 06:55Z, end of the triaged hour 08:00Z | `ensemble.js` heard cone aged to the end of the hour | **yes** (follows from the clock; no degrees spoken) |
| "without a wind reading, about one call in six" | 18% (349 / 1,926), silent | `voi-sweep.mjs --classes=shipped` | **yes** |
| "with the three-hour-old reading, one in four" | 23% (434 / 1,926), held 3 h | same | **pending**: B's round-5 re-run after the held-cone fix, column from hour 3. Rule: 20–28% → "one in four"; 15–19% → "one in five"; anything else → I change this one clause only. |
| "with the radio reading, an hour old, about two in five" | 42% (818 / 1,926), heard tri30 | same; 43.4% under another denominator in `ensemble-check.js` | **yes** |
| "thirteen in a hundred" | 762 of 5,703 (13.4%), round-3 cone | `voi-sweep.mjs --heard-hour=0` and `ensemble-check.js` | **yes**, two scripts |
| "six in five thousand seven hundred" | 6 of 5,703 (0.1%), aged cone | `voi-sweep.mjs` and `ensemble-check.js` | **yes**, two scripts |
| "ninety-five percent" | right calls, true direction and speed | `voi-sweep.mjs` | **yes** ("exact wind" on slide 5) |
| "more than doubles" (sentence) | heard ÷ silent, point 2.34 | B's paired 6-h block bootstrap of the `voi-sweep` JSON | **pending**: "more than doubles" if the lower bound ≥ 2; else "about doubles" |
| "almost nobody drops off the warning" | 6 of 5,703 | as above | **yes** |

Two rows are pending, both from **one** `voi-sweep.mjs` run that Ideator B owns this round. When
B's table lands, the documenter applies the two rules; no one needs to ask me.

### Timing (machine voice; not a human)

Method **[checked]**: each beat as text, read offline by macOS `say -v Albert`, length from
`afinfo`. About 103 wpm, slower than a presenter. Silent seconds are my estimates **[assumed]**.

| # | Beat | Words | Machine | At 130 wpm | Silent **[assumed]** | Total (machine) |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Problem | 53 | 30.6 s | 24.5 s | 2 s | 32.6 s |
| 2 | Insight | 38 | 23.8 s | 17.5 s | 2 s | 25.8 s |
| 3a | Held, refusing | 51 | 27.7 s | 23.5 s | 6 s (switch, Wi-Fi icon, sheet 1) | 33.7 s |
| 3b | Bad read; radio | 21 | about 13.5 s (19-word draft measured 12.2 s) | 9.7 s | 13 s (paste, click, clear; clip 10 s) | about 26.5 s |
| 3c | Heard and ranked | 64 | 41.2 s | 29.5 s | 10 s (⌘V, confirm, sheet 2) | 51.2 s |
| 4 | Proof | 82 | 42.4 s | 37.8 s | 4 s | 46.4 s |
| 5 | Next + sentence | 84 | 43.3 s | 38.8 s | 2 s | 45.3 s |
| | **Total** | **393** | **about 222 s** | **181 s** | **39 s** | **about 261 s = 4:21** (3:40 at 130 wpm) |

At the machine pace this is **6 s over** J's 4:15; at a presenter's 130 wpm it is 35 s under.
The human stopwatch decides. If it is over 4:15, cut in this order and nothing else:
"Not the forecast." (about 2 s) → "What is the room missing?" (about 2 s) → "one caller, ninety
minutes" (about 2 s; the page still prints it) → "Then a fresher source … ninety-five percent."
(about 8 s; 95% stays on slide 5).

**Stopwatch sheet** (one run, slides and app as on stage, Wi-Fi off; owner ______):

| Beat | 1 | 2 | 3a | 3b | 3c | 4 | 5 | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Seconds | | | | | | | | must be ≤ 255 |

## Q&A (prepared, not spoken unless asked)

1. **"Isn't the radio step circular?"** "No. The radio gives the wind from just before eight,
   260°. The page triages eight to nine, whose stored wind is 270°, and every score is against
   that hour."
2. **"Traffic is most of the NOx in Charlois."** "Yes, and we do not model it. The page ranks
   where the port's stacks could reach; traffic is the background, the same on both sheets."
   (Traffic's share **[assumed, not checked]**.)
3. **"Why no phone list without the wind?"** "Without a wind reading a top thirty gets about one
   call in six right over the episode; with a three-hour-old reading, one in four. So it prints
   the broadcast page and asks for the wind."
4. **"Thirty calls?"** "One caller, three minutes a call, ninety minutes: our assumption, printed
   on the page. Two callers, sixty rows."
5. **"Where is Prokino on the list?"** "On the broadcast page for Charlois, in every state. We
   do not promise a phone rank."
6. **"Is the speech recognition in the browser?"** "No, it runs natively on the same laptop,
   offline. The browser gets text; a person confirms the numbers."
7. **"Who else is helped?"** The one-line list above; port workers are not served by this demo.
8. **"What if the airport radio is down too?"** "Then the page stays where you saw it first:
   the broadcast page and 'most valuable missing input: wind direction'. Any wind a person reads,
   from any source, goes in the same box."
9. **"And at your own hour?"** "Five of the first thirty; chance is about four and a half. It was
   a westerly that turned ten degrees in the hour, which is why the page stamps the reading's age
   and asks again before each batch of calls." (R1 5 of 30, chance 4.6 = 30 × 208 / 1,357,
   `story-hour.json`; to be re-read after the engineer regenerates it. Re-listening is an
   **[assumed]** operating rule.)
10. **"Where does the 260° come from?"** "KNMI's station record: the mean wind from ten to eight
    to eight o'clock. Our broadcast at five to eight sits inside that window. A real airport
    broadcast uses its own averaging, which we did not check."
11. **"Never misses?"** "Six in five thousand seven hundred in this episode; by design the cone
    is a 95th percentile, so it can miss up to about one in twenty." (Q&A only, per J.)

## What I need from the wind engineer

1. The held state with **no call order on screen** and the `NO_PHONE` line in its place, and
   "List unchanged (1,357) · call order now weighted toward 260°" after the radio (both in
   `panel-text.js`; I read them, did not run them). Beats 3a and 3c quote these lines.
2. The `refusal()` message shown in the panel after Read wind on the pasted misheard line, and
   the box clearable before the real paste (beat 3b).
3. The held-cone fix and the regenerated `story-hour.json`, so B's run fills the "one in four"
   row and Q&A 9 can be re-read.
4. New held and heard screenshots in which a juror sees what the radio changed.

## What I need from the data scout

1. The checklist rows A–D with **names**, today. Row C (stopwatch) is the one that closes my
   timing; the sheet above is the one to fill in.
2. In row B, rehearse 3b in the Wi-Fi-off run: paste the stored line, Read wind, see the refusal,
   clear, then ⌘V the real transcript. Record the seconds; my 13 s is a guess.
3. The clip length from the teammate's recording (it sets 3b).

## What I need from Ideator B

One table from the round-5 `voi-sweep.mjs` run: held from hour 3, and the paired lower bound of
heard ÷ silent. The two pending rules above then decide two words.

## Why this wins

- **The AI refuses twice before it helps.** It refuses to rank without a direction, and refuses a
  misheard direction, live on screen. Then one radio sentence, confirmed by a person, turns the
  phone list on.
- **The insight is on screen and jury-proof:** one missing number, 71 of 71 hours, about 3×.
- **Every baseline is named in one sentence**, so "compared to what?" is answered before it is
  asked, and the number for the state the jury just saw is in it.
- **"We found our own bug"**: 13.4% → 0.1%, from two scripts.
- **One script; every number has a script path;** two words wait on one run, with the rule
  written down.

## Open questions for the mentors

None that need a ruling. One fact for Mentor T to check: I keep the stage in **held** and name
both baselines in beat 4, because the UI has no silent state (`SmogView.svelte` 112). If the team
would rather add a silent state, that is new code the drop list forbids; I did not ask for it.

## What I did not check

- Any human read: no person has read this script; my times are a synthetic voice.
- The engineer's new panel lines and `refusal()` in a browser: I read the working-tree source
  only; I ran no test and no build, and they may still change this round.
- The held 23% and the paired ratio after the held-cone fix (B's run, not done when I wrote this).
- The clip, its length, Whisper on it, the ⌘V path, the paste-refuse-clear sequence on stage.
- Wi-Fi physically off, printing, the print preview.
- Whether a real DCMR operator would work this way; who reads the broadcast page on air; the
  advice wording; traffic's share of NOx in Charlois.
