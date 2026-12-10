# Round 6 · data scout

> **FLAG (05:44): none of the four human steps is done and no owner is named.** An agent cannot
> record, switch Wi-Fi off, print or read aloud. If no person does them before 06:10, they are
> the **first task tomorrow**, in the order A → B → D → C, with the owner slots in
> `data/blackout/stage-checklist.md` filled in first. Until step B is done, nobody says
> "Wi-Fi is off" on stage.

No catalogue work, no tool features. `data-streams.md` is unchanged.

## What the mentors asked, and what I did

| Asked | By | Done? |
| --- | --- | --- |
| B5 test string exactly `Wind to niner 0 degrees, 4 knots`, expected text exactly "Direction unclear (heard 'to 90'): not used. Type it or listen again." | T, must-fix | **Yes**, checklist B8. Checked at 05:44: `parseAtis` + `refusal` in `atis.js` return that exact text for that string (node, agent run) |
| Full `NO_PHONE` line, with "Print the broadcast page." | T | **Yes**, B7, copied from `panel-text.js` |
| "Top 8 shows; Print phone page reachable by scroll"; drop "top 30 appears" | T, must-fix | **Yes**, B10. The panel slices 8 (`BlackoutPanel.svelte` line 235); the phone page holds 30 |
| 3b typed / 3c ⌘V order | T, team must-fix | **Yes**, B8 (type, do not paste) then B9 (⌘V); header says copy nothing between A3 and B5 |
| Stage zoom about 150%, readable from about 5 m, record the zoom | J, team must-fix | **Yes**, B5, B7, B10, and a results row |
| Rehearse beat 3b in full and time it | J | **Yes as a step** (B8, stopwatch from typing to clear). The clip play in 3b is rehearsed in C. Not done by a person |
| Heard-state VOI line must not show "Knowing it would leave about 562" | team must-fix (wind engineer's code) | **Checked by the person** in B10. At 05:44 the code still says "Knowing it would leave about" (`BlackoutPanel.svelte` line 208); I did not touch it |
| Transcript fallback text reaches the deck | J | **Handed over below.** `src/slides/pitch/` did not exist at 05:44; the deck is the documenter's |
| One page a tired person can follow without another file | T | **Yes**: 73 lines, 5.0 kB, every command and expected text inline |
| Results table filled in by a person, or "not done, owner ______" | J | **The second.** 7 rows, all "not done, owner ______" |
| Stop all other work | J, T | Kept |

## For the deck (documenter)

**Transcript fallback slide**, if the clip will not play:

> **Airport radio, 07:55, read by a team member (not a real broadcast)**
> "… Wind two six zero degrees, four knots …"
> Offline transcript: *Wind 260 degrees. 4 knots.* → parser: 260°, 4 kt → operator confirms.

Replace the quoted line with the words in `atis-pitch-260-teammate.transcript.txt` after step A.
Until then: "synthetic voice, team test", and never play the synthetic audio (macOS voice licence).

**PDOK credit:** "Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5."

## Files I wrote

- `data/blackout/stage-checklist.md` (rewritten to one page).
- This file.

## What I did not check

- Any person's step (none done), the browser paste, the zoom, the print preview. No server started.
- Whether the wind engineer's VOI rewording lands this round; the checklist asks the person to write the line's text.
