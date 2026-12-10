# Final review · Mentor T (technical)

Read: `src/slides/pitch/slides.md`, `src/slides/pitch/demo-script.md`, `.scratch/blackout-pitch/concept.md`,
`src/harness/README.md`, `src/harness/blackout-condition.md`, `src/lib/plume/atis.js`,
`src/lib/plume/panel-text.js`, `src/lib/plume/offline-style.js`, `data/blackout/atis-whisper-cases.json`,
both placeholder screenshots.

## What I checked myself

- `npm test` in `src/visualization`: **91 pass, 0 fail** (now, final step).
- The deck is **built**: `src/slides/pitch/dist/` exists (first time in nine rounds). `grep` for URLs
  in `dist/`: only `w3.org` namespaces and inert link strings in Slidev's bundle (`sli.dev`,
  `github.com`, `plantuml.com`, `vuejs.org`); no font, image or script is fetched from a remote host
  as far as a grep can tell. **Not checked:** serving `dist/` with `vite preview`, a reload, Wi-Fi
  off, the PDF (not exported; `playwright-chromium` not installed).
- The stage strings exist in code, word for word: `NO_PHONE` and `heardLine()` in `panel-text.js`,
  "Direction unclear (heard '…'): not used. Type it or listen again." in `atis.js:110`.
- The two placeholder screenshots are 800×500 JPEGs of the **tile-free** map (attribution shows only
  MapLibre and the CBS wijk credit; no OpenFreeMap). The heard one shows "562 of 1,357" in the VOI
  line, which the app no longer prints; the slide says so.
- The "bad read" is real data: `atis-whisper-cases.json` has whisper writing "to niner 0" for "two
  niner zero" (synthetic voice, 290°, 12 kt). On stage the string is typed for 260°/4 kt, so it is a
  re-enactment of a real failure mode, not this laptop's output.
- Arithmetic on slide 4: 349/1,926 = 18.1%, 818/1,926 = 42.5%, ratio 2.34; 762/5,703 = 13.4%,
  6/5,703 = 0.11%. Consistent. I did not re-run `voi-sweep.mjs` or the bootstrap tonight.

## Physics and data, as the jury's technical member will see it

Sound: the page is honest about what it is (industrial point sources only, assumed stack heights,
"ranks places, does not measure air"), the missing-input logic (age the last wind into a cone, refuse
to rank without a direction, refuse a misheard direction, human confirms) is the right shape for an
operator tool in a data outage, and the numbers carry intervals from a paired block bootstrap. That
is better evidence discipline than most entries will show.

What a dispersion person will poke at, and the deck should not walk into:

1. **"Right call" is model-against-model.** "Right" means the site the model plume reaches with the
   measured hourly wind (KNMI 344 / ERA5), not a measured concentration at the site. The deck says
   [model]; there is no one-line answer ready for "right according to what?". Needed in Q&A.
2. **Slide 2 vs 3c coherence.** Slide 2 says knowing the direction cuts the list about three times;
   the demo then confirms a direction and shows "List unchanged (1,357)". The reason (an hour-old,
   ±90° aged cone at 4 kt covers almost every site; 3× is for the exact direction) is spoken in 3c,
   but a juror who hears slide 2 literally sees a contradiction on screen. One word fixes it:
   "knowing it **exactly**".
3. **The 1 µg/m³ threshold makes the warning list nearly everyone** (1,357 of 1,369). The pitch is
   honest that the value is in the call order, not the list. Fine; do not let anyone on stage call
   the broadcast page "targeted".
4. **Why the airport radio and not a €30 wind vane on the DCMR roof?** The answer exists (slide 9
   notes: any wind a person reads goes in the same box). It should be the first Q&A answer, because
   it is the real-hardware answer and it makes the concept stronger, not weaker.

## Blackout story on real hardware

Works as claimed for the part shown: static build on 127.0.0.1, all page logic client-side, tile-free
map, stored episode and site data, whisper native and offline (tested with network denied to the
process, round 2). Assumptions still marked correctly: that ATIS keeps broadcasting, that someone in
the room has an airband receiver, that phone and pager work. Not shown: any radio audio through the
real chain (step A not done). Without step A the demo shows the parser and the refusal, not the
radio; the deck's fallback wording ("the broadcast's text, prepared earlier") is honest.

## Demo readiness: the real risks for tomorrow

1. **Timing does not close.** The deck's own estimate is 4:48 with cut 2 spoken and switches
   assumed at 18 s. The rule is "over 4:15: take cut 2", but cut 2 is 8 s: 4:48 − 8 s = 4:40, still
   25 s over the team's own limit. Nothing in the deck says what to cut next. With two live inputs
   (a typed string, a paste, a confirm) and two app switches, 12 s spare to 5:00 is not a margin.
2. **Zero of four human steps done, zero owners named.** Step B (Wi-Fi off run) and step C
   (stopwatch) decide what may be said on stage. Until a name is next to them they will not happen.
3. **No PDF yet.** The PDF is the only zero-server fallback for the deck, and it needs a download
   (`playwright-chromium`) that must happen online, before the venue.
4. **B0 re-runs `npm install`** with `"latest"` in `package.json`. The lockfile should pin it, but
   reinstalling a working deck the morning of the pitch is a needless risk; `dist/` is already built.
5. **Visible placeholder text.** Slide 3's figcaptions read "placeholder, to be replaced by the 150%
   run". If step B11 is not done, that text is on the projector during the live demo.
6. **"The speech model heard 'to niner zero'"** is said as if it happened now. It happened in a test,
   for 290°. Add "in our tests".

## Scores

| Rubric | Score |
| --- | --- |
| Problem | 7 |
| Insight | 7 |
| Solution | 7 |
| Proof | 7 |
| Next step | 5 |
| Blackout resilience | 8 |
| Demo readiness | 5 |

**Confidence it wins among eleven teams: 0.30.** The technical core is the most honest blackout
answer I would expect to see (it degrades, says what it is missing and refuses to guess), but the
pitch is long, dense with qualifiers, untimed by a human, and its live demo has not once been run by
a person with Wi-Fi off. If steps B and C are done and the timing closes with real cuts, I would move
to about 0.4; I cannot go higher because "right calls" are model-defined and the adopter has no named
contact.

## Must fix before tomorrow (instructions in guidance.documenter)

1. Make the timing close: a second and third pre-agreed cut so 4:48 can reach 4:15, or raise the
   limit honestly; decide cut 2 is dropped by default.
2. Slide 2 spoken line and headline note: "knowing it exactly".
3. Slide 3 figcaptions: stage-neutral now ("screenshot, earlier build"); step B11 must also save a
   held screenshot, not only the heard one.
4. 3b line: "In our tests, the speech model heard 'to niner zero' for two niner zero."
5. Demo script B0: do not reinstall; only export the PDF online; `npm ci` if a reinstall is forced.
6. Add the two Q&A answers (what "right" means; why not a roof wind vane) to slide 7/9 notes.
7. Names in the four owner slots before anything else in the morning.
