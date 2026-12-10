# Round 1, Ideator A: users and impact

Role: who is helped and how, in Rotterdam and during the blackout; the story and the demo moment.
Starting point: the existing `/smog` page (episode triage, source tracing, forecast mode) and the
wind solver. No mentor guidance yet (round 1), no `concept.md` yet.

## In one sentence (for the juror to repeat)

**When the Internet is down and the air is stuck over Rotterdam, one laptop with our page on a USB
stick tells the city which day nurseries and care homes to call first, and which low stacks to
ask to throttle, and prints that list on paper.**

## What I propose

Keep the product we have, and turn the blackout into the reason it matters. Smog triage is
already a local, offline-capable computation (plume model, worker, sites and people all in the
static bundle). What a blackout removes is not the computation but the **inputs** (forecast,
sensors) and the **outputs** (apps, websites, e-mail, push). So the proposal is about those two
ends, plus one story.

### 1. The story: one person, one hour, one decision

All numbers below are model output that I computed in this round by running the repo's own
`episode.js` in Node on the bundled data (January 2017 weather, 2024 industrial emissions, PM10,
level 5 µg/m³, no action). They are the **industrial contribution only** (no background, traffic
or ships), with **assumed stack heights**. They rank places and hours; they are not what anyone
breathed.

- **The hour:** Tuesday 24 January 2017, 08:00 local time. In the model this is the worst hour
  of the whole episode: wind 2 m/s from the west, lid at 40 m (taken as 100 m, the urban floor),
  stagnant for the whole night before. **401,080 residents** in squares above the level, of them
  **59,930 children** under 15 and 78,410 over 65; **386 sensitive sites** above it: 203 day
  nurseries, 153 schools, 26 care homes, 4 hospitals.
- **Why that hour hurts:** it is a weekday at 08:00, the hour parents walk children to school
  and day nurseries open. The model's exposed count jumps from 135,880 at 07:00 to 401,080 at
  08:00. The hours before (02:00 to 07:00) were already stagnant: the situation was visible
  hours in advance.
- **The person (a fictional persona, at a real site class):** the manager of a day nursery that
  the model ranks near the top at 08:00 (in the dataset: Peuteropvang Kwetternest, 12 µg/m³
  industrial PM10 contribution that hour; the place name is the register's, the persona is
  invented). It is 06:30. No Internet: no Luchtmeetnet app, no website, no e-mail from the GGD.
- **The decision our system changes:** at 06:30 the nursery gets a call (or hears the regional
  radio bulletin) and decides: *no outdoor play this morning, windows closed, the walk to the
  park moved to the afternoon.* Without our system there is no signal at all that morning; the
  blackout took the usual ones away.
- **The other side of the same hour:** the duty officer (DCMR or Veiligheidsregio, to be
  checked who) also gets the list of **which sources to ask**. The page's existing finding is
  the insight the jury does not know: under the lid, the low stacks reach people, not the big
  ones. With NOx at 1 µg/m³ switching refining or power off in the stagnant hours avoids 0% of
  the person-hours, storage and transport avoids 24%; halving metals, storage/transport and
  other industry in the stagnant hours avoids 49% of the PM10 person-hours above 5 µg/m³
  (numbers from `src/visualization/README.md`; I did not re-run the curtailment).

A second, measured anchor for the pitch (from the README, measured, not modelled): at Geulhaven
SO₂ reached **326 µg/m³** at 13:00 on 21 January 2017, close to the EU hourly limit of 350, as
the morning lid lifted. This is the "it really happens here" slide; the model's own SO₂ list
puts De Kinderkoepel Kleine Geus and Obs 't Want at the top (23 hours above 10 µg/m³ SO₂).

### 2. Who is helped, and how the warning reaches them without the Internet

| Who | What they decide | How it reaches them in a blackout (assumption, to check) |
| --- | --- | --- |
| Day nurseries (723 in the dataset), schools (565) | Outdoor play and gym off, windows closed, school walk later | Phone call down a printed call list, ranked by our triage; regional radio bulletin |
| Care homes (63 in OSM, an undercount) | Residents inside, ventilation intake checked, staff watch for breathing complaints | Same call list; care homes are few, so all can be called |
| Hospitals (18) | Expect more respiratory admissions | Emergency-services radio (C2000) via the Veiligheidsregio |
| Residents with asthma or COPD (not in any dataset we have) | Stay in, keep medication at hand, no heavy effort outdoors | NL-Alert (cell broadcast) and the regional calamity broadcaster on FM; GPs and pharmacies |
| Port and outdoor workers | Shift heavy outdoor work, masks | Employers via the port's own radio and control-room channels |
| DCMR, Gemeente, Veiligheidsregio | Whom to warn first; which low-stack sectors to ask to throttle in the stagnant hours | The laptop with our page, in their control room |

Assumptions marked: (a) the blackout takes the Internet, not power or the mobile network, which
is what the organisers' text says; (b) NL-Alert is cell broadcast and so does not need the
Internet, but it does need the mobile networks to run; (c) Radio Rijnmond is the regional
calamity broadcaster for Rotterdam-Rijnmond; (d) DCMR has a round-the-clock environmental
control room. I did not check (b) to (d) in this round.

### 3. What the system does in the blackout (user view)

- **Runs from a USB stick or the control room's laptop**, opened in a browser with no network.
  Everything the triage needs is already in the bundle: 94 facilities, 19,890 CBS squares, 1,369
  sensitive sites, the 2015–2024 climate, the 2017 episode.
- **The last forecast before the lights went out:** the forecast mode should keep the last
  72-hour forecast it fetched (today it is fetched fresh and lost; nothing is cached). In a
  blackout, the page opens that forecast with its age on top ("fetched 9 hours ago, still
  covers 63 hours") and how much to trust it as it ages.
- **Type in what you can see:** when the forecast runs out, the duty officer types the wind from
  any local source (a station read off a display, the airport, a handheld anemometer on the
  roof) and a guess at the lid (fog, low cloud, calm and clear night). The page gives the warn
  list for that.
- **Not sure? Warn wider, and say so.** With the wind direction unknown or calm, the page takes
  every direction (source tracing already does this for calm hours) and lists the sites above
  the level in any of them, marked "uncertain". With no lid, it assumes the urban floor of 100 m,
  the worst case. The list grows; it never goes blank.
- **Outputs that work without the Internet:** a printable A4 call sheet (sites in the order to
  call, with the hour it starts, what to do), and a 30-second radio text to read out. Paper and
  voice, not an app.

## The demo moment the jury will remember (offline by design)

1. On stage, turn Wi-Fi off on the laptop, visibly (the menu bar icon on the projector). Open
   the page from the USB stick / local build. It loads: no map tiles (we say so), but the
   districts, the sites and the plume are there.
2. "It's 06:30 on a Tuesday in January. The last forecast came in nine hours ago." The page
   shows the stagnant hours ahead and the 08:00 peak.
3. Click "Print call sheet". A real printed A4 comes out (or is already printed, held up), the
   first line the top day nursery. **Hand it to a juror:** "You run this nursery. Your phone
   just rang. What do you do with the children this morning?"
4. One sentence of insight: "And the city calls the tank terminals, not the refinery: under this
   lid the low stacks are the ones that reach the children."

The paper in a juror's hand is the memory. It also needs no projector to survive: if the beamer
fails, the call sheet still tells the story.

Demo risk: printing on site may not be possible; then the sheet is printed beforehand from the
same page and the live part is only steps 1 and 2.

## Why this wins

- **Problem felt in Rotterdam, with a measured spike** (Geulhaven 326 µg/m³ SO₂), and a modelled
  hour with a face: 08:00 on a school day.
- **Insight the jury does not know:** under a smog lid it is the low stacks that matter, so the
  emergency action is cheap and targeted.
- **Blackout shown, not told:** Wi-Fi off on stage, paper out. Most teams will explain that their
  cloud would be replaced by "edge"; we hand over the output that works when nothing else does.
- **Builds on what exists:** the triage, the trace and the forecast mode are done and tested;
  round 1 to 5 can be spent on the blackout ends (inputs and outputs), not on starting over.
- **AIR × AI fit:** today the "AI" is mostly physics plus ranking. See open question 1.

## What I need from the data scout

1. Which weather inputs survive: a local station or sensor we can read without the Internet (and
   how a duty officer reads it), and what can stand in for the lid (mixing height) when ERA5 and
   the forecast are gone: fog and low cloud, a calm clear night, a ceilometer, a radiosonde
   (De Bilt), or simply the worst case.
2. Whether the forecast can be stored before the blackout (size of 72 h for one point is small)
   and how fast it loses skill, so the page can show an honest "trust" label as it ages.
3. Whether the DCMR / Luchtmeetnet stations in Rijnmond keep measuring in a blackout and how
   their readings could reach the control room (local network, phone, someone reading the
   display).
4. Contact data: do the Landelijk Register Kinderopvang or DUO give a phone number per site
   that we may store offline for the call sheet? If not, the sheet lists names and addresses
   only.
5. Check assumptions (b) to (d) above: NL-Alert, the calamity broadcaster, DCMR's control room.

## What I need from the wind engineer

1. **Uncertain-wind mode:** the warn list for a direction band (±45°) or all directions, with
   each site marked by how many of the directions put it above the level. Tests.
2. **Worst-case lid:** a defined behaviour when the mixing height is missing (the urban floor,
   100 m) and a test that the list can only grow when inputs are removed (monotonic: less
   information never hides a site).
3. **Cached forecast:** keep the last fetched forecast (localStorage or IndexedDB), open it when
   the fetch fails, show its age. Small, testable, and the core of the blackout demo.
4. **No-tiles map:** a fallback base layer from data we already hold (CBS squares, site points,
   a stored outline of the city and the rivers) so the map is not blank without OpenFreeMap.
5. Optional: link the street-level solver to the story at one site (Afrikaanderwijk) only if it
   is cheap; the regional triage carries the pitch.

## Open questions for the mentors

1. **Where is the AI?** The theme is AI; the system is physics plus ranking. Is that enough for
   the jury, or should we add something like a small local model that writes the radio text and
   the call script from the triage (runs offline) or learns the station-to-model correction?
   I lean towards *not* adding an LLM that could make things up in an emergency; the AI is the
   autonomous triage itself. Your view?
2. **Which hour and which pollutant for the story:** the modelled PM10 peak (Tue 24 Jan, 08:00,
   school hour) or the measured SO₂ spike (Sat 21 Jan, 13:00, Geulhaven)? I propose the PM10
   hour as the story and the SO₂ spike as the proof that it happens.
3. **The absolute level:** our model is 6 to 400 times below what stations measured (no
   background, ships, traffic). Is it honest enough to present the triage as a ranking ("who
   first") and never as a level, or does the jury need a health threshold?
4. **Who owns the call:** in a smog alarm, is it the GGD, DCMR or the Veiligheidsregio who would
   call nurseries? The story names one; we should name the right one.
5. **Printing:** is a printed sheet in the jury's hands allowed and worth the risk?

## What I did not check

- Whether the `/smog` page actually loads with the network off today (map style, fonts and
  forecast are remote; the README of the harness says so); I did not start a dev server.
- The curtailment percentages (24%, 49%); taken from the app README.
- Any of the communication-channel assumptions (b) to (d).
- The local time conversion of the hour labels (I used the app's own `localTime`).
- Whether the persona's site would really be open at 08:00 on that Tuesday.

How the numbers were made: a scratch Node script (not in the repo) that loads
`data/plume/rotterdam.json` and `data/plume/episode-2017-01.json`, builds the sources as
`SmogView.svelte` does (PM10, all sectors, no curtailment) and calls `episodeFields`,
`samplePoints` and `summarise` from `src/visualization/src/lib/plume/episode.js`, level 5 µg/m³
(SO₂: 10 µg/m³). The page at that pollutant, level and hour should show the same figures.
