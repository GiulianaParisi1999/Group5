# Round 1 (re-run), Ideator A: users and impact

Role: who is helped and how, in Rotterdam and during the blackout; the story and the demo moment.

**Note on the round number.** The harness called this "round 1", but round 1 already ran and is
committed (`39541a2`, `1ddc768`, `c9defdc`): `concept.md` exists and both mentors gave guidance
for Ideator A. My earlier round-1 file is in git at `39541a2`. I did not start over: this file
answers the mentors' round-1 steering for me (timed script, call sheet from a reproducible run,
persona chosen after the lid ensemble, uncertain lid inside the story, ranking language, no USB
double-click, every channel marked checked or assumed). The documenter should decide whether this
is logged as round 2.

Labels: **[model]** output of the repo's dispersion code (industrial sources only, assumed stack
heights, ranks places, not doses); **[assumed]** my reasoning, not checked; **[checked]** I ran or
read it this round.

## What I propose

### 1. Change the story's pollutant and person: NOx, Charlois, a day nursery

I re-ran the 08:00 hour of Tue 24 Jan 2017 with a lid ensemble (class default, 100, 150, 200,
300, 400 m) instead of one lid. Scripts and exact calls are at the end; they use only the repo's
`episodeFields`, `samplePoints`, `unpackEpisode`, `localTime` and the bundled data.

- **PM10** (round 1's choice): the top of the list barely moves with the lid (the stored-lid
  top 50 and the ensemble top 50 are the same 50 sites; the union of the six lids' top-50 lists
  is 59 sites) **[model, checked]**. But the top sites (Het Tweespan, Peuteropvang Kwetternest,
  Kris Kras, Het Kompas) sit around x ≈ −5.8 km, y ≈ +5.2 km from the origin (4.30 E, 51.91 N),
  which I place near Maassluis / Maasland **[assumed from the coordinates, not checked on a map]**.
  Not Rotterdam, and the lid barely matters there: a weak blackout story.
- **NOx** (the pollutant of the low-stack insight): the lid matters a lot. The stored-lid top 50
  and the ensemble top 50 share only 29 sites; the union of the six lids' top-50 lists is 145
  sites, and it contains all 50 stored-lid sites (none missed at this hour) **[model, checked]**.
  The top sites are in **Charlois**, Rotterdam-Zuid (Prokino Charlois KDV, Het Praktijkcollege
  Charlois, Kinderopvang Engeltjes, De Nieuwe Nachtegaal) **[names from the register in
  `rotterdam.json`; district from the names and coordinates, not checked on a map]**.

**Persona (fictional person, real register site):** the manager of **Prokino Charlois KDV**, a
day nursery at about 4.458 E, 51.884 N. At 08:00 with the stored lid it is **ranked 1st of 1,369
sensitive sites** for NOx; across the six lids it is 1st (default), 1st (100 m), **180th
(150 m)**, 4th (200 m), 13th (300 m), 3rd (400 m) **[model, checked]**. So one guessed lid can
drop it off any phone list, and a lid ensemble puts it first. That is the blackout insight in one
building.

Ranking language only on stage: "ranked first", "in the plume footprint", "flagged by five of six
lids". No µg/m³ for this site on any slide.

### 2. The finding that should carry the pitch: the blackout has a price, in phone calls

How long the call sheet for 08:00 gets as the inputs disappear (NOx; a site goes on the sheet if
it is in the top 20 of any ensemble member; the 20 is our design choice, the growth is the
model's) **[model, checked]**:

| What the control room still has at 06:30 | Members | Sites on the sheet | Prokino Charlois KDV |
| --- | --- | --- | --- |
| Wind and lid for 08:00 known (the stored episode, as if a perfect forecast) | 1 | 20 | 1st |
| Wind for 08:00 known (cached forecast), **lid unknown** → six lids | 6 | **66** | 1st, 5 of 6 lids |
| Only the **held 06:00 station wind** (310°), cone ±60° in 10° steps, six lids | 78 | **411** | 128th by votes, 4 of 78 |

And what a smaller cone would have missed **[model, checked]**: the wind turned from 310° at
06:00 to 270° at 08:00. Of the 20 sites ranked highest at 08:00 (stored lid), a cone around the
06:00 wind with the lid ensemble catches 0 at ±0°, 0 at ±20°, 0 at ±30°, 12 at ±45° and all 20
at ±60°. The ±60° matches the wind engineer's measured persistence (p90 change 60° at 3 h, one
episode); ±40° (his 1 h figure) would have missed part of the list here.

What this means for users, and what I propose we say:

- **A missing input makes the warning wider, and we show exactly how much wider:** 20 → 66 →
  411 calls. That is a number no other team will have, and it is honest.
- **411 sites cannot all be phoned before 08:00.** At an assumed two minutes per call that is
  about 14 caller-hours **[assumed arithmetic, call time not checked]**. So the sheet splits into
  two channels:
  - **Phone** (page 1 of the sheet): the sites flagged by most members, nurseries and care homes
    before schools, called by the control room.
  - **Broadcast** (page 2): the wide footprint, by neighbourhood, read out on regional radio and,
    if the authority chooses, NL-Alert. Not site by site.
- **Honest catch (say it before the jury does):** with only the 2-hour-old wind, ordering by
  votes puts Prokino at 128th of 411, so it would be reached by the broadcast, not by the first
  phone calls. The fix is not a cleverer order; it is **one fresh wind reading**. That is where
  the AI piece earns its place (next point).

### 3. Where the AI and the ATIS clip fit the user story

The data scout's offline speech-to-text of the airport's ATIS gives the control room a fresh wind
without the Internet. In the story it is the moment the sheet becomes phoneable again: a new
reading, a re-run, a shorter and better-ordered list. I have **not** shown that a fresh ATIS wind
shrinks the 08:00 sheet back to tens of sites: with the 07:00 episode wind (260°, class D) held
for one hour, the sheet is 68 sites at ±0° (Prokino not on it), 287 at ±20° (Prokino 38th), 461
at ±40° (Prokino 74th) **[model, checked]**. One reading an hour later does not fix the order by
itself, because the stability and the wind still move. So on stage the claim must be modest:
"every new reading re-runs the triage and the call order changes"; not "the AI finds the
nursery". The wind engineer and Mentor T should decide which cone a fresh reading gets.

### 4. Who is helped, with the channel status (no new channels added)

| Who | Decision before 08:00 | Channel in the blackout | Status |
| --- | --- | --- | --- |
| Day nurseries, schools (phone page) | No outdoor play, windows closed, walk moved | Phone call from the control room | **[assumed]** fixed and mobile telephony work without the Internet; site phone numbers are not in our data (only name, type, location) |
| The wider footprint (broadcast page) | Same advice, by neighbourhood | Regional radio; NL-Alert | **[assumed]** Radio Rijnmond as calamity broadcaster; NL-Alert as cell broadcast that needs the mobile network, not the Internet |
| Care homes | Residents in, ventilation checked | Phone page, first | **[assumed]**, as above |
| Residents with asthma or COPD | Stay in, medication at hand | Broadcast only; no dataset of who they are | **[assumed]** |
| The control room (adopter) | Whom to call first; which low-stack sectors to ask to cut back | The page on a laptop, served on localhost | Adopter **not checked**: concept's working choice is DCMR, else GGD Rotterdam-Rijnmond; data scout to confirm |

### 5. The demo moment: the counter

On the `/smog` page, one large number next to the list: **"Calls to make before 08:00: 20"**.
Then, live, with Wi-Fi visibly off:

1. "The forecast came in last night; tonight we have no lid." Untick the lid → the counter goes
   **20 → 66**; badge "lid unknown: warning for every lid, 100 to 400 m". Prokino stays first.
2. "The forecast is too old to trust; all we have is the 06:00 station wind." Untick the
   forecast → the cone widens on the map, the counter goes **66 → 411**, the list splits into
   "phone" and "broadcast".
3. Hold up the printed sheet: page 1 (phone, top of the list, what to say), page 2 (broadcast
   text by neighbourhood). Hand page 1 to a juror: "You run Prokino in Charlois. Your phone rang
   at 06:40. What do you do with the children?"

The number moving up, never down, is the memory: **less information, more warning, never
silence.** It needs no map tiles to read, and the sheet survives a projector failure.

## Timed script (285 s; a teammate can read it aloud)

| Beat | s | Spoken (short) | On screen |
| --- | --- | --- | --- |
| Problem | 45 | "Tuesday, January, 06:30. The air over Rotterdam has been stuck all night under a low lid. In Charlois a nursery opens at 07:30. Tonight the Internet went down: no air-quality app, no e-mail, no forecast refresh. Who tells her to keep the children in?" | Photo-free slide: the hour, the district, "no Internet" |
| Insight | 45 | "Under a low lid the low stacks reach the children, not the tall chimneys. But which lever works depends on the lid, and the blackout takes the lid away. With one guessed lid this nursery is ranked 1st or 180th." | The lid table (concept.md) + the six ranks of Prokino |
| Solution + live demo | 120 | One sentence (concept.md), then the counter: 20 → 66 → 411, badges, phone vs broadcast, ATIS clip re-runs the triage | `/smog` on localhost, Wi-Fi off |
| Proof | 45 | "Every number comes from the code in our repo, run on the 2017 episode; tests green; it ranks, it does not give levels. Here is the sheet." Hand page 1 to a juror. | Numbers slide with sources; paper |
| Next step | 30 | "One control-room laptop, one stagnant-night drill with this sheet, this winter." Adopter named once the data scout confirms it. | Adopter + first action |

## The call sheet (content, page 1, from the run above)

Header: "Smog call sheet · Tue 24 Jan, 08:00 · NOx · lid unknown (6 lids) · wind from the cached
forecast · made 06:30 offline · ranks only, no levels". Badges: wind **forecast, 8 h old**
[the age is our story's assumption], lid **unknown**, sources **2024 register**.

| # | Site (register name) | Type | Flagged by | Say |
| --- | --- | --- | --- | --- |
| 1 | Prokino Charlois KDV | day nursery | 5 of 6 lids | No outdoor play this morning, windows closed, walk after 12:00 |
| 2 | De Nieuwe Nachtegaal | day nursery | 5 of 6 | same |
| 3 | Het Praktijkcollege Charlois | school | 5 of 6 | No outdoor sport this morning, windows closed |
| 4 | Kinderopvang Engeltjes | day nursery | 4 of 6 | as 1 |
| 5 | Elisabeth | school | 4 of 6 | as 3 |
| 6 | ElisaKids | day nursery | 4 of 6 | as 1 |
| 7 | De Mare | school | 3 of 6 | as 3 |
| 8 | Driestar-Wartburg, De Burcht | school | 3 of 6 | as 3 |
| 9 | Driestar-Wartburg, De Swaef | school | 3 of 6 | as 3 |
| 10 | De Kameleon | school | 3 of 6 | as 3 |

Order within equal votes is the data order, not a judgement. Missing and needed: phone numbers
(not in our data); the "Say" column is our wording, not checked with a GGD; the advice timing
("after 12:00") is an assumption about when the lid lifts.

Page 2 (broadcast): neighbourhoods in the 411-site footprint, with a 30-second radio text. Not
computed this round (needs the sites grouped by neighbourhood; CBS squares have no names in our
data **[checked: `squares` are x, y, total, young, old]**).

## Why this wins

- **A Rotterdam district, a real register site, one decision**, and the site's rank changes with
  the lid: the blackout insight is visible in one building.
- **A number nobody else has: the price of the blackout in phone calls** (20 → 66 → 411), shown
  by a counter that only goes up. It turns "we degrade gracefully" into something a juror sees.
- **Honest about the catch** (Prokino falls to 128th on the stale-wind sheet), with the answer
  built into the design (phone core plus broadcast, re-run on every reading).
- **Builds on `/smog`**; no new page, no new model.

## What I need from the data scout

1. The adopter and the caller: who phones nurseries in a smog situation in Rijnmond (DCMR, GGD
   or the Veiligheidsregio), with a source.
2. Whether the Landelijk Register Kinderopvang or another open source gives a phone number per
   site that may be stored offline; if not, the sheet lists name and address only.
3. Neighbourhood names for the broadcast page (CBS wijk/buurt boundaries, stored offline; size).
4. Check the channel assumptions in the table: NL-Alert without the Internet, Radio Rijnmond as
   calamity broadcaster, telephony.
5. ATIS at night (the 06:30 story needs a reading around 06:00–07:00).

## What I need from the wind engineer

1. On `/smog`: the lid ensemble and the direction cone as **members**, the sheet as the union of
   the members' top N, and a per-site vote count. Tests: dropping an input never removes a site
   (the run above shows this holds for the 08:00 hour; it needs a test over all hours).
2. The **counter** ("calls to make") and the split into phone (most votes, nurseries and care
   homes first) and broadcast.
3. Put my three scratch scripts (below) into the repo as a script or test fixture, so the sheet
   and the 20 / 66 / 411 figures are reproducible by anyone.
4. Which cone a fresh reading gets (age 0 is not zero spread; ATIS gives the wind in 10° steps
   **[assumed]**), and why the 07:00 wind held one hour does not recover the 08:00 list.

## Open questions for the mentors

1. Switch the story from PM10 near Maassluis to **NOx in Charlois**? It is more Rotterdam and the
   lid matters there; but round 1's headline numbers (401,080 residents, 203 nurseries) were PM10
   and should then go.
2. Is "the price of the blackout in phone calls" the right headline number, or too operational
   for a jury? The alternative is the Prokino rank line (1st or 180th).
3. Should the stale-wind catch (Prokino 128th of 411) be said on stage, or kept for Q&A?
4. The first two rows of the table use the stored episode weather as if it were the forecast (a
   perfect forecast). Is that acceptable if we say so, or must the demo use a real stored
   forecast?

## What I did not check

- The page itself: I did not start a server or build; nothing here is on `/smog` yet.
- District and town names from coordinates (Charlois, Maassluis / Maasland): not checked on a map.
- Any channel assumption, call duration, advice wording, phone numbers.
- Other hours of the episode: all figures are for 08:00 Tue 24 Jan (and the 06:00 / 07:00 winds
  before it); the "union never misses a stored-lid site" result is for this hour only.
- Ties in the vote order are broken by the data order.

## How the numbers were made (reproducible; scripts ran from my scratchpad, not in the repo)

All three load `src/visualization/static/plume/rotterdam.json` and `episode-2017-01.json`, build
the sources as `SmogView.svelte` does (one pollutant, all sectors, `kgPerYearToGPerS`, group 0),
and call `episodeFields` + `samplePoints` per hour and lid member. Lid members: `mix` replaced by
`undefined` (class default, today's blackout behaviour), 100, 150, 200, 300, 400; "stored" keeps
the episode's `mix`. Direction members: the hour's direction ± H° in 10° steps.

- `callsheet.mjs <pollutant> "Tue 24 Jan, 08:00" 50`: per-site value at the hour for each
  member; rank by the ensemble maximum and by the stored lid; overlap and union of top-50 lists;
  rank of one site under each member.
- `cone.mjs <pollutant> 20`: 06:00 met with direction ± H for H = 0, 20, 30, 45, 60, 90, six lids,
  union of each member's top 20; how many of the 08:00 stored-lid top 20 it contains.
- `sheet.mjs <pollutant> 20 <H>` (hour set by name): union of members' top 20, votes per site,
  sheet size, types, top 10 by votes, Prokino's position.

Core of the member loop, as run:

```js
const src = d.sources.map((s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy,
  q: kgPerYearToGPerS(s.emissions[pol] ?? 0), group: 0 }));
for (let dd = -H; dd <= H; dd += 10) for (const L of [undefined, 100, 150, 200, 300, 400]) {
  const v = samplePoints(episodeFields(src, d.grid,
    [{ ...hour, direction: (hour.direction + dd + 360) % 360, mix: L }]), d.grid, sites)[0];
  for (const s of [...sites].sort((a, b) => v[b.k] - v[a.k]).slice(0, 20))
    votes.set(s.k, (votes.get(s.k) || 0) + 1);
}
```
