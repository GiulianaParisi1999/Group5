# Round 2 · Ideator A: users and impact

Role: who is helped and how, the story and the demo moment. Labels: **[model]** output of the
repo's dispersion code; **[measured]** register, station or reanalysis data; **[assumed]** my
reasoning, not checked; **[checked]** I ran or read it this round. **[pending]** marks a number
that a repo script must produce after the `pasquill()` fix. I computed no model numbers this
round. Mentor T asked me to stop running scratch scripts, and the class fix is not in the code yet
(`climate.js` still uses `radiation > 0`, read at the start of this round). So every stage number
below is a named slot (S0, S1, P, ...) tied to one repo script that I specify for the wind
engineer.

## What I propose

### 1. One person, one hour, one decision (NOx in Charlois, kept)

- **User on stage:** the duty operator in the DCMR control room (fictional person, real role).
  The data scout sourced that DCMR runs the Zuid-Holland smog protocol around the clock.
- **Person helped:** the location manager of **Prokino Charlois KDV** (fictional person, real
  register site).
- **Hour:** Tue 24 Jan 2017. The operator hears the airport's ATIS at **07:45** and re-runs the
  triage for the **08:00** hour.
- **Decision our system changes:** the manager keeps the children inside this morning, shuts the
  windows and moves the walk to after lunch. Without the call she would not have heard anything:
  no app, no e-mail. The advice wording and the timing are **[assumed]** and not checked with a
  GGD.

**Why 07:45, not 06:30 (a fix to my own round-1 story).** The scout's synthetic ATIS clip says
270°, 4 kt. That is the measured KNMI 344 wind for **07–08 UTC** on 24 Jan 2017
(`rounds/round-1/data-scout.md`). An operator at 06:30 cannot hear a reading from that hour. In
round 1 the wind was 310° at 06:00 and 260° at 07:00 (my round-1 run, old classes). So either
the story clock moves to the moment the clip describes, or the clip is re-recorded with an
earlier wind. I propose moving the clock, because the clip, the parser and the Whisper timing
already exist. Cost: the 90-minute call window now runs 07:50 to 09:20, before mid-morning
outdoor play **[assumed]**, not before opening time. **Not checked:** whether the app's "08:00"
label and the KNMI hour 07–08 UTC are the same hour (CET = UTC+1, and KNMI labels the hour by its
end). The wind engineer should confirm this with one line from `episode.js` / `localTime`.

**Charlois checked on a map [checked].** I converted the register coordinates the way
`scripts/plume-data.js` does (origin 4.30 E, 51.91 N, 111,320 m per degree). Then I asked the
PDOK Locatieserver (reverse geocoding, online, done once for this check and not part of the
product) for the nearest address. All five top NOx sites from round 1 fall in the CBS wijk
**Charlois**:

| Register site | lon, lat | Nearest address (PDOK) | Buurt |
| --- | --- | --- | --- |
| Prokino Charlois KDV | 4.45799, 51.88398 | Schulpweg 37, 3084 NG | Wielewaal |
| De Nieuwe Nachtegaal | 4.46797, 51.88489 | Mezenhof 100, 3082 ZE | Oud Charlois |
| Het Praktijkcollege Charlois | 4.46608, 51.88492 | Talingstraat 170, 3082 MH | Oud Charlois |
| Kinderopvang Engeltjes | 4.47449, 51.88392 | Roerdomplaan 4, 3084 NM | Zuiderpark |
| ElisaKids | 4.47717, 51.88520 | Carnissedreef 292, 3084 NN | Zuiderpark |

Limits: "nearest address" is not the site's own address, and I did not check the register's
geocoding. The district is settled, but the sites' ranks are not: they come from the old classes.
**Rule if NOx in Charlois does not survive the class fix:** the persona becomes the first day
nursery on the heard-stage phone page that lies in a Rotterdam wijk. `story-hour.js` (below)
prints that nursery. We do not go back to the PM10 Maassluis-area story.

### 2. The demo moment: the list collapses when the radio speaks

One climax, in this order: **silent → radio → a person confirms → the list collapses → paper**.

1. **Silent.** Wi-Fi visibly off. `/smog` at the 08:00 hour. The station's last reading is 3 h
   old, and the lid and class are unknown. The panel shows **S0** sites. The badges read wind
   "held, 3 h", lid "unknown", class "unknown". The new panel line reads **"Most valuable missing
   input: wind direction"**: computed in the app and weighted by the KNMI 344 climatology
   (Ideator B's function, the wind engineer's panel line).
2. **Radio.** The 24.5 s synthetic ATIS clip plays. It is labelled synthetic on screen. Ideally
   it is cut to the wind line, about 10 s **[assumed length, not cut yet]**.
3. **Heard.** The transcript appears. Whisper runs natively on the laptop, and we say so. The
   operator types 270 / 4 kt into the new field and presses Confirm. The badge turns to
   **"heard"**.
4. **Collapse.** The list goes from **S0 to S1**, and the map, coloured by vote share, closes
   over Charlois. The check line says every site that the hour's real weather flags is still on
   the list. The phone tier caps at **N = 30** and Prokino is number **P** on it.
5. **Paper.** The phone page is printed from the page, or the pre-printed copy is held up. Page 1
   is handed to a juror.

**Honest catch (for Q&A, not the stage).** In the replay the heard reading **is** the hour's
stored wind (the clip was made from it), so step 4's check line is almost true by construction.
What gives the evidence is the whole-episode check with a held wind (`ensemble-check.js`). That
is the number for the proof beat. Step 4 is the experience, not the proof.

**What changed from round 1 (Mentor J, Mentor T).** There is no counter that only goes up, and
no "20 → 66 → 411". The growth is never shown as the climax: it is only stated, in one clause, in
the insight beat. I dropped "Prokino 1st or 180th" (Mentor T: an artefact of the all-or-nothing
plume penetration) and the ±60° cone. The lid gets its single beat as a proof clause: "losing the
lid and the class costs almost nothing". I added no new channels.

## Timed script (read aloud; target under 4:50)

Word counts were made with `wc -w` on the spoken text **[checked]**. Times are given at 130 and
at 110 words per minute (calm, and nervous-slow). Silent seconds are my estimates of the actions
**[assumed until the wind engineer's dry run times them]**.

| # | Beat | Words | Speech 130 / 110 wpm | Silent action | Total at 110 wpm | On screen |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Problem | 64 | 30 / 35 s | 2 s slide | 37 s | Slide: "07:45 · Charlois · no Internet · DCMR staffed and blind" |
| 2 | Insight | 51 | 24 / 28 s | 2 s slide | 30 s | Slide: one missing number, the wind direction |
| 3a | Silent | 51 | 24 / 28 s | 8 s (Wi-Fi shown, page) | 36 s | `/smog` on localhost, list wide, badges, "most valuable missing input" |
| 3b | Radio | 0 | 0 | 25 s (clip; 10 s if cut) | 25 s | Clip playing, "synthetic voice" label |
| 3c | Heard | 22 | 10 / 12 s | 15 s (transcript, typing, confirm) | 27 s | Transcript, entry field, badge "heard" |
| 3d | Collapse | 21 | 10 / 11 s | 5 s pause | 16 s | S0 → S1, map closes over Charlois, check line |
| 3e | Phone page | 29 | 13 / 16 s | 8 s (print / hold up) | 24 s | Phone tier N = 30, Prokino at P |
| 4 | Proof | 70 | 32 / 38 s | 5 s (paper to juror) | 43 s | Slide: the two episode numbers, each with its script |
| 5 | Next step | 47 | 22 / 26 s | 2 s slide | 28 s | Slide: DCMR, one laptop, one drill |
| | **Total** | **355** | **164 / 194 s** | **72 s** | **266 s = 4:26** (3:56 at 130 wpm) | |

That leaves 24 s of margin at the slow pace, or 39 s if the clip is cut to the wind line.

**Spoken text** (slots in capitals; each slot is filled from the script named in the ledger
below):

1. **Problem.** "Tuesday, January, a quarter to eight. The air over Rotterdam has not moved all
   night. In the DCMR control room the duty operator runs the province's smog protocol, around
   the clock. That protocol starts with an e-mail from RIVM and a website. Tonight the Internet is
   gone. She is staffed, responsible, and blind. Across the river, in Charlois, a day nursery has
   just opened."
2. **Insight.** "What does she actually miss? Not the forecast, not the sensors. One number: the
   wind direction. Without it, our model has to warn almost everyone in Rijnmond. With it, the
   list is short enough to phone. And that number is still on the air, around the clock: the
   airport's weather radio."
   *Use "almost everyone" only if S0 is at least 80% of the 1,369 sites. Otherwise say "S0 of
   1,369 sites".*
3. **Demo.**
   - (a) "This laptop has no Wi-Fi. This is our page, running on the laptop alone. The station's
     last reading is three hours old. For eight o'clock it warns for every weather still
     plausible: S0 sites. Wind: held, three hours old. Lid and class: unknown. And it says what it
     misses most: the wind direction."
   - (b) *[clip plays]*
   - (c) "The laptop turns the broadcast into text, offline. She reads it, types two seventy, four
     knots, and confirms. The badge says: heard."
   - (d) "From S0 to S1. The map closes over Charlois. And every site the real weather flagged is
     still on the list."
   - (e) "Her phone page: the first thirty she can call in ninety minutes. Prokino Charlois is
     number P. The rest goes on the broadcast page, by neighbourhood, for regional radio."
4. **Proof.** *[hands page 1 to a juror]* "You run Prokino. Your phone rings at ten to eight:
   children inside this morning, windows shut, the walk after lunch. Everything you saw ran on
   this laptop, Wi-Fi off. Over the whole 2017 episode, losing the lid and the class costs almost
   nothing. Losing the wind costs everything, until the radio speaks. Every number here comes
   from a script in our repository. It ranks places; it does not measure air."
   *"Costs almost nothing" stays only if the post-fix `ensemble-check.js` still shows a miss of
   about 0% (it was 0 PM10 and 0.1–0.2% NOx site-hours, old classes). Otherwise say the number.*
5. **Next step.** "Next: one laptop in the DCMR control room, with the page and its stored data,
   and one stagnant-night drill this winter, with this sheet. When the Internet goes down, the
   room is no longer blind. It knows which number it is missing, and where to hear it."

The last two sentences are my proposal for the one sentence. They are a shortened form of
Mentor J's sentence, and they avoid "call first" under a silent wind, as both mentors require.

## The call sheet: two-page print layout (spec for the wind engineer's print CSS)

**Phone capacity, N = 30 [assumed].** One caller, a 90-minute window and about 3 minutes per
site (dial, reach someone, read the three-line message, note the time) give 90 / 3 = 30. This is
not sourced. DCMR's staffing per shift, and whether a second person can call, are unknown. The
page shows "N = 30 (assumed: 1 caller, 3 min per call)", and N is a constant in one place.

**Page 1: phone (A4 portrait).**

- **Header** (2 lines): "Smog call sheet · PHONE · Tue 24 Jan 08:00 · NOx · made 07:47 on this
  laptop, offline · ranks places, gives no levels".
- **Input badges** (one line, text, not colour): wind **heard** 270° 4 kt at 07:45, confirmed by
  [initials]; lid **unknown** (100–400 m; the model floors every lid at 100 m); class **possible
  at this hour**: [list].
- **Table, at most N rows,** in the page's own order (most plausible weathers, then highest
  value), the same order as the panel. There is no type re-ordering tomorrow: putting nurseries
  before schools would be DCMR's policy, not ours. Columns: `#` · site (register name) · type ·
  flagged by (k of M weathers, as text) · called at `__:__` · reached ☐ · message read ☐ ·
  initials.
- **Message box** (3 lines, the same for every site): "DCMR, smog situation in your area this
  morning. Keep children inside, windows closed. Outdoor activities after 12:00 at the
  earliest." Below it: **[assumed wording, not checked with GGD/DCMR]**.
- **Footer:** "N of S1 warned sites on this page; the other S1 − N are on page 2 · phone numbers:
  from the control room's own list (not in our data) · check: every site the replay's real
  inputs warn is on page 1 or 2" (the replay check, labelled as such) · build id and data
  versions (`rotterdam.json` emission year, episode file).

**Page 2: broadcast by area (A4 portrait, `break-before: page`).**

- **Header:** "Smog call sheet · BROADCAST · by neighbourhood".
- **Table, one row per wijk** with warned sites that are not on page 1: wijk · sites (n, by type)
  · highest vote share in the wijk · sites listed by name in small print.
- **Radio text** (30 s, fill-in): "Smog warning for [wijk list] this morning. Schools, day
  nurseries and care homes: keep people inside, windows closed. Repeated every half hour."
  **[assumed wording; Radio Rijnmond as the calamity broadcaster is assumed, not checked]**.
- **Needs:** CBS wijk names per site, stored offline (data scout: CBS wijk- en buurtkaart for
  the region, simplified; size to be given). The same polygons can feed the GeoJSON-only base
  map. **Fallback if not ready:** group by the 1 km grid cell and label each cell with its
  most-warned site's name, marked as "cell, not wijk".

**Print CSS rules.**

- `@media print`: hide the map, controls, nav and progress bar; show `.callsheet` only.
- `@page { size: A4 portrait; margin: 12mm }`.
- Body 9 pt, `system-ui` or a local font stack: **no web fonts and no glyph server**.
- Table `thead` repeats; `tr { break-inside: avoid }`. Page 1 must fit on one sheet:
  30 rows × about 6.5 mm plus about 70 mm of header and footer, about 265 mm of the 273 mm
  usable (**[assumed]**, to be checked on the first print).
- Black on white, with nothing encoded in colour alone. The vote share is printed as "k/M".
- A "Print call sheet" button next to the list (`window.print()`). In the panel it is enabled
  only after a heard or measured wind. Under a silent wind it prints the broadcast page only,
  because without a direction we do not claim "call first" (concept decision 7).
- One copy pre-printed from the dry-run build, as the fallback for step 3e.

## Numbers ledger for my beats (every slot tied to a script)

| Slot | Meaning | Script (to exist in `src/visualization/scripts/`) | Status |
| --- | --- | --- | --- |
| S0 | NOx sites warned at 08:00, wind held 3 h, lid and class unknown | `story-hour.js`, stage "silent" | [pending], after the class fix |
| S1 | same, after the heard reading 270° / 4 kt | `story-hour.js`, stage "heard" | [pending] |
| P | Prokino's position in the heard-stage order | `story-hour.js` | [pending] |
| page 1 rows | top N of the heard stage | `story-hour.js` → `static/plume/story-hour.json` | [pending] |
| "costs almost nothing" | whole episode, lid and class lost, NOx | `ensemble-check.js` | [pending], after the class fix |
| "until the radio speaks" | whole episode, wind lost: miss %, list growth | `ensemble-check.js` with the 10-year cone | [pending] |
| N = 30 | phone capacity | none: an assumption, labelled | [assumed] |
| 24.5 s, 1.7 s | clip length; Whisper time | scout's run | [measured by the scout]; to time again offline |
| Charlois | district of the five sites | PDOK reverse geocoding, this file | [checked] |

The round-1 scratch scripts (`callsheet.mjs`, `cone.mjs`, `sheet.mjs`) are **retired, not
moved**. They used the dropped ±60° cone and the stored lid as a member, and they were in a
previous session's scratchpad, so I cannot hand them over. `story-hour.js` replaces all three,
and 20 / 66 / 411 leaves every slide.

## What I need from the wind engineer

1. **`scripts/story-hour.js`** (offline; reads `static/plume/rotterdam.json` and
   `episode-2017-01.json` only). Arguments: `pollutant level hour silentAgeH heardDir heardKt N`,
   default `NOx 1 "Tue 24 Jan, 08:00" 3 270 4 30`.
   - Sources are built as `SmogView.svelte` builds them (all sectors).
   - **Truth:** the hour's stored inputs, giving the flagged set T and |T|.
   - **Silent:** `plausibleWeather` with the wind held `silentAgeH` hours, the shipped 10-year
     cone and the speed ladder, the lid unknown, the class possible at the hour. Output: the
     union U0, votes, |U0| = S0, and the sites of T missing from U0.
   - **Heard:** the direction cone collapsed to the reading's own uncertainty (your value), with
     `heldSpeeds(knots × 0.514)`, the lid unknown, the class possible. Output: U1, |U1| = S1, the
     sites of T missing from U1, and Prokino's position P and votes k/M.
   - **Phone page:** the first N of U1. **Broadcast:** U1 minus the phone page, by wijk (or by
     cell as the fallback).
   - Print a before/after table (old classes vs fixed classes), and write
     `static/plume/story-hour.json`. The page loads that file as the **cached demo hour**, so the
     demo does not depend on 4,140 members in 5 s on an unknown laptop.
2. **The replay setting** that gives a 3 h-old wind at 08:00. In the code, "inputs go silent" at
   hour H means there is no reading from H on, so I think H = 06:00. Please confirm, and confirm
   the hour labelling against the clip's 07–08 UTC.
3. **BlackoutPanel:** the "heard" entry field (typed or pasted from the transcript), with a
   Confirm button and the badge. The phone tier capped at N, and the rest shown as "on broadcast
   page". The print button and the print CSS above. The "most valuable missing input" line.
4. **The dry run times my silent seconds:** page ready, typing and confirm, the collapse
   animation, and print. Please put the measured seconds in your round file so I can replace my
   estimates.

## What I need from the data scout

1. **CBS wijk names (or polygons) for the region, stored offline,** with their size, for page 2
   and the base map.
2. **The clip cut to the wind line** (about 10 s), still labelled synthetic. Or, if the voice
   licence fails, a re-recording with an open voice and the same wind.
3. **DCMR staffing per shift,** or anything that turns N = 30 into a sourced figure. If there is
   nothing, N stays assumed.
4. **Whether a KDV's outdoor play is typically mid-morning** (it carries the 07:45 timing), or
   say it stays assumed.

## Why this wins

- **One person, one hour, one decision, in a checked Rotterdam district.** The operator is blind
  at 07:45. The radio speaks, and a nursery manager in Charlois keeps the children in. The jury
  can retell it.
- **The climax is the system getting sharper, not louder.** The list collapses when a human
  confirms one heard number. That shows the AI piece (knowing what it misses, and asking for it)
  instead of telling it.
- **It survives a projector failure.** Page 1 is paper, and every row on it comes from a repo
  script.
- **Every number is a slot tied to a script.** Nothing on stage is from a scratch run.

## Open questions for the mentors

1. Is moving the story clock to **07:45** (so that the clip's real wind is audible) acceptable?
   The alternative is to keep 06:30 and re-record the clip with the 06:00 wind (310°, old
   reading).
2. The check line in step 4 is near-tautological in the replay, because the heard wind is the
   true wind. Is it enough to say so in Q&A and carry the proof with `ensemble-check.js`, or
   should the demo use the 07:00 reading (260°, 45 min old at 07:45) so that the collapse is not
   to the exact truth?
3. N = 30 with one caller: is a labelled assumption enough for the jury, or should page 1 show
   "N per caller" so DCMR can scale it?
4. Should a silent wind print only the broadcast page, as proposed (no "call first" without a
   direction), or a phone page ordered by vote share with a visible "low confidence" stamp?

## What I did not check

- Any model number this round: S0, S1, P and the post-fix episode numbers do not exist yet.
- The app, a build, anything offline. I started no server.
- Whether the app's 08:00 hour equals KNMI 07–08 UTC.
- The real addresses of the sites (only the nearest address to the register coordinates).
- Call duration, DCMR staffing, KDV routines, the message and radio wording, Radio Rijnmond's
  role, and phones without the Internet.
- The page-1 fit on A4 (an estimate until the first print).
