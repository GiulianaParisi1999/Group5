# Round 5 · data scout

> **FLAG: none of the four human steps is done, and no owner is named (checked 05:07).**
>
> | # | Step | Owner | Status |
> | --- | --- | --- | --- |
> | A | Record the 260° clip; `atis-clip.sh run` (now also puts the transcript on the clipboard) | ______ | not done, owner ______, at 05:07 |
> | B | One run with Wi-Fi physically off, `npm run preview`, curl MIME check, held → ⌘V → heard | ______ | not done, owner ______, at 05:07 |
> | D | Print both sheets after checking the print preview (one sheet per page, stamp visible) | ______ | not done, owner ______, at 05:07 |
> | C | Read the script aloud once against a stopwatch, limit **4:15** | ______ | not done, owner ______, at 05:07 |
>
> The commands and the results table are in `data/blackout/stage-checklist.md`. **A person
> must put a name in each slot and fill in the table before 06:10.** As an agent I cannot speak to
> the team, record a voice, switch off Wi-Fi, print, or read aloud. So I have **no clip length and
> no offline wall time from a person's run**. I report that as "not done", not as a number.

No catalogue work this round: `data-streams.md` is unchanged.

## What the mentors asked, and what I did

| Asked | By | Done? | Where |
| --- | --- | --- | --- |
| `pbcopy` of the transcript in `atis-clip.sh run` | T, must-fix | **Yes.** Tested once (below) | `src/visualization/scripts/atis-clip.sh` |
| Checklist limit 4:15 | T, must-fix | **Yes.** Step C now says 4:15, inside the organisers' 5:00. The old "aim for 4:45" is gone | checklist §C |
| Print-preview check: one sheet per page, stamp visible | T | **Yes.** New step D, using the real button labels from `BlackoutPanel.svelte` | checklist §D |
| Fourth owner slot | T, documenter's issue list | **Yes**: A, B, D, C | checklist header |
| Put the checklist in front of the team and get names | J, T | **Not possible for an agent.** It is flagged at the top of this file, of the checklist and of `concept.md` (the documenter's) | — |
| Results table filled in by people, or each row marked "not done, owner X, at HH:MM" | J, T | **The second option.** All 7 rows say "not done, owner ______, at 05:07". The owner is blank because the team has not named one | checklist "Results" |
| Clip length and offline wall time from a person's run | J | **Not done** (no person has run it) | — |
| Hand the PDOK line and the transcript fallback text to the documenter | J | **Yes**, below | §3 |
| Do no catalogue work; stop everything not on the checklist | J, T | **Kept** | — |

## 1. `pbcopy` in `atis-clip.sh run`

- After the parse step, `run` now writes the transcript as one line (whitespace squeezed) to
  the macOS clipboard. Then it prints "transcript copied to the clipboard: click the transcript
  box in /smog and press ⌘V".
- `pbcopy` is local; it needs no network. It runs **outside** the `sandbox-exec` profile, but
  the network-denied steps (ffmpeg, whisper-cli, the parser) and the timing are unchanged, so the
  wall time does not include the copy.
- Set `ATIS_NOCOPY=1` to skip the copy.
- **Test (05:07, agent, not the pitch clip):**
  - I ran `run` on a scratch copy of `data/blackout/atis-sample-synthetic.m4a`. That is the
    older synthetic sample ("Kilo", wind 270), not the 260° pitch text.
  - The parser gave 270° / 4 kt.
  - `pbpaste` returned the whole transcript on one line ("This is Rotterdam Information Kilo.
    Time 0655. … Wind 270 degrees. 4 knots. …").
  - I saved the user's clipboard before the test and put it back after.
  - Nothing was written into `data/blackout/`.
- **Not checked:** pasting into the `/smog` transcript box in a browser. That is the ⌘V step in
  checklist B5, for the person.

## 2. Checklist changes (`data/blackout/stage-checklist.md`, about 7.5 kB)

- **Four owners** (A clip, B Wi-Fi-off run, D print, C stopwatch) and the order A → B → D → C.
  B needs the clip's transcript on the clipboard; D prints from B's build; C goes last.
- **A3:** a pass line for "transcript copied to the clipboard", and a warning not to copy
  anything else before step B.
- **B5:** what the person checks is now the round-5 must-fixes, each to be reported if it is
  missing:
  - Held state:
    - no true weather;
    - the residents timeline and the truth-check line folded;
    - no ranked list, and in its place J's line "No phone list: without a direction the order is
      no better than the list".
  - The ⌘V path, timed from ⌘V.
  - Heard state:
    - the line "List unchanged (1,357) · call order now weighted toward 260°";
    - not "1,357 → 1,357".
  - The misheard line: paste `wind to 90 knots`. It must refuse with a clear message; write down
    what it says.
  - These are the wind engineer's fixes. I did not check whether they are in the code yet. A
    grep at 05:07 found neither J's line nor the "List unchanged" line in `src/visualization/src`.
- **D (new):**
  - Click **Print broadcast page (by wijk)** in the held state, where the phone button is greyed
    out (`disabled={!canPhone}`), and **Print phone page** in the heard state.
  - In the print preview, check one sheet per page and the stamp line (hour, NOx ≥ 1 µg/m³, the
    wind and its age, "class and lid unknown"; read from the `stamp` code).
  - If either fails, do not print, and write what failed.
- **C:** limit 4:15.
- **Results table:** 7 rows. Each says "not done, owner ______, at 05:07".
- I also updated the README row for the checklist: four steps, rounds 4–5.

## 3. For the documenter (deck and credits slide)

**PDOK credit**, for the credits slide and for the map source:

> Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5.

- The licence was checked in round 4 on the PDOK OGC API landing page.
- It is not yet the `attribution` on the `wijken` source in `offline-style.js` (that is the wind
  engineer's file). I did not touch it.

**Transcript fallback slide** (if the clip will not play):

> **Airport radio, 07:55, read by a team member (not a real broadcast)**
> "… Wind two six zero degrees, four knots …"
> Offline transcript: *Wind 260 degrees. 4 knots.* → parser: 260°, 4 kt → operator confirms.

- Replace the quoted line with the real words from `atis-pitch-260-teammate.transcript.txt` once
  step A is done.
- Until then, the slide says "synthetic voice, team test". Never play the synthetic audio (macOS
  voice licence).

## Files I wrote

- `src/visualization/scripts/atis-clip.sh`: `pbcopy` after `run`, `ATIS_NOCOPY`, header lines.
- `data/blackout/stage-checklist.md`: four owners, ⌘V, round-5 checks, step D, 4:15, the results
  rows.
- `data/blackout/README.md`: the checklist row.
- This file.

No cached data files and no new scripts.

## What I did not check

- Any person's run: the clip, Wi-Fi off, printing, the stopwatch. None was done.
- The ⌘V paste into the browser, and the print preview itself. I started no server.
- Whether the wind engineer's held, heard and refusal fixes are in the code at the time of the
  run. The checklist asks the person to report each one.
- `pbcopy` while the Wi-Fi is off (I expect no difference: it is a local pasteboard call
  **[assumed]**).
