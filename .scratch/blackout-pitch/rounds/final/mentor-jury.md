# Final · Mentor J (jury and pitch)

Read: `src/slides/pitch/slides.md`, `src/slides/pitch/demo-script.md`, `concept.md` (top, "Main
slides", script table, ledger lines on 95% and the refusal), my round-8 review. Clock: 06:17.

What I checked myself:

- `src/slides/pitch/` now exists: `slides.md`, `style.css`, `package.json`, `package-lock.json`,
  `public/` (favicon, two placeholder JPGs), `node_modules/`, and a built `dist/`
  (`index.html`, `assets/`). **The deck was built.**
- Slides 1–5 match `concept.md` "Main slides" word for word on the titles and big lines, with my
  two rulings in (slide 3 title, no 95% on slide 5).
- `grep` of `dist/` for `http(s)://` hosts: only library strings (w3.org namespaces, plantuml,
  vuejs, github, sli.dev). I did not check whether any of them is fetched at run time.
- The misread `Wind to niner 0 degrees` is a real Whisper output on a synthetic-voice sample
  (`data/blackout/atis-whisper-cases.json`, the "two niner zero" case); on stage it is typed.
- `package.json` pins nothing (`"latest"`); the lock file is there, so `npm install` should
  follow it [assumed].

Not checked: the deck opened in a browser, served offline, the PDF export, the app, any timing.
Human steps A, B, D, C: still 0 of 4; all seven names blank.

## Scores (0–10)

| Item | R8 | Final | Why |
| --- | --- | --- | --- |
| Problem | 7 | 7 | Slide 1 is strong and short. Still no DCMR voice; the nursery is a fictional person in a real role, honestly noted. |
| Insight | 8 | 8 | "One missing number: wind direction" is the best line in the deck. |
| Solution | 7 | 7 | "The AI refuses twice before it helps" is repeatable. AI fit rests on the VOI ensemble and offline Whisper; without step A, the speech AI is only told, not shown. |
| Proof | 8 | 7 | Three different metrics in five minutes (warning list 3×, right calls ×2.3, cone misses 13.4% → 0.1%). Slide 2 says the direction "cuts the warning list three times", 3c says "List unchanged". A juror will hear a contradiction. |
| Next step | 6 | 6 | A drill this winter, no named contact. |
| Blackout resilience | 7 | 7 | Answered well in beat 3 and backup 9; shown only if step B is done. |
| Demo readiness | 6 | 6 | Deck built, but never opened offline, no clip, no print, no stopwatch, no names. Machine-read time is over the team's own limit (see must fix 1). Visible "placeholder" captions. |

**Confidence that this entry wins among eleven teams: 0.38** (from 0.35). The deck exists and is
honest; that removes the biggest risk. It is not higher because nothing has been run by a person,
the script is over its own time limit by estimate, and slide 3 shows working notes to the jury.
With the fixes below and steps A → B → D → C done: about 0.5. Above 0.6 needs a real adopter
voice, which tomorrow cannot bring.

## Verdict

The story is the right story: a blind smog room, one missing number, an AI that says no before it
says yes, and one radio sentence that about doubles the right calls. A juror will repeat "it knew
the one number it was missing". But as written the pitch is too long for its own rule (machine read
4:40 without cut 2 against a 4:15 limit, switches assumed), it carries three metrics where one
lands, and slide 3 shows the jury the word "placeholder" and internal notes. One honesty line must
change: the driver types the misread string while the presenter says "the speech model heard". Fix
these in the deck tonight; the rest is people, in the morning.

## Must fix (deck and demo script, before tomorrow)

1. **Cut about 25 s.** Notes give S1 33 + S2 21 + S3 142 + S4 47 + S5 45 = 288 s; without cut 2,
   280 s = 4:40, over the 4:15 limit before anyone is nervous. Drop the cone-miss passage from the
   spoken proof ("And we found our own bug … six in five thousand seven hundred.", about 20 s) and
   the "Cone misses" line from slide 4; keep "It ranks places; it does not measure air." End the
   closing sentence at "…about doubles the calls that reach the right places." Cone misses go to
   backup slide 7 and the Q&A. Cut 2 (95%) stays dropped by default.
2. **Reconcile slide 2 and beat 3c.** Slide 2 notes: change "knowing it cuts the warning list
   about three times" to "knowing it exactly would cut the warning list about three times". In 3c,
   keep "The list stays wide, because by nine this reading is an hour old; only the order leans
   toward two sixty." That makes it one argument, not a contradiction.
3. **Honest 3b line.** The string is typed. Replace "First, a bad read: the speech model heard 'to
   niner zero'." with "First, a misread our speech model really made in testing: 'to niner zero'.
   The page says: direction unclear, not used."
4. **Clean slide 3 for the jury.** Figcaptions: "held (recorded earlier)" / "heard (recorded
   earlier)", not "placeholder, to be replaced by the 150% run". Footer: only "Live on /smog,
   served from 127.0.0.1." Move "round 5; the heard one still shows an old count…" into the speaker
   notes. If step B11 produced `heard-150.png`, swap it in.
5. **No working notes on visible backup text.** Backup 6 footer: move "After step A: replace with…"
   to the notes. Backup 9 footer: move "Wi-Fi physically off: only if step B was done" to the notes;
   keep "Served /smog: 41 requests, all to 127.0.0.1 (round 5)" and the "still remote" sentence.
6. **Demo script timing table** must follow the new times (proof beat about 27 s; total about 4:15
   without cut 2) and say "estimate, not timed".
7. **`concept.md` line 285** says cut 2 is spoken "only if the stopwatch says over 4:15"; the deck
   says the opposite (only if at or under). Make it "only if the stopwatch run was at or under 4:15".
8. **Rebuild** (`npm run build` in `src/slides/pitch`) after the edits and say in one line whether
   it built. Optionally pin `@slidev/cli` and `@slidev/theme-default` to the installed versions.

## Drop

- Cone misses (13.4% → 0.1%) from the spoken pitch and slide 4; backup and Q&A only.
- "almost nobody drops off the warning" from the closing sentence.
- Any new content, number, slide or visual tonight.

## For the people, tomorrow morning (not agent work)

Write the seven names. Then A → B → D → C before any run-through. "Wi-Fi is off" only after B;
"printed from this build" only after D; no clip and no "listen" without A.
