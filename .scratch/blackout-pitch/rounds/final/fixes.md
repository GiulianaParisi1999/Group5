# Final · documenter's fixes after the mentors' review

Files changed: `src/slides/pitch/slides.md`, `src/slides/pitch/demo-script.md`,
`.scratch/blackout-pitch/concept.md`, `src/slides/ideation/slides.md` (closing section), this
file. Clock at the rebuild: 06:21.

**Build: `npx slidev build` in `src/slides/pitch` built (✓ built in 988 ms), no reinstall.**

All seconds below are estimates: Ideator A's machine read (about 103 wpm) for unchanged beats,
word counts at 103 wpm for changed ones, switches assumed at 10 s + 8 s. Nobody has timed the
pitch.

## Mentor J

| # | Fix | Done |
| --- | --- | --- |
| 1 | Cut the cone-miss passage and the "Cone misses" line on slide 4 | Done. Visible line and its footer part removed ("18% and 13.4%" → "18%"). Notes keep the three-way right-call line and "It ranks places; it does not measure air." Beat set to 3:16–3:43, about 27 s (J's figure; word count gives about 24 s). Cone misses (762 → 6 of 5,703, two scripts) moved to backup 7's footer and a Q&A answer in its notes. |
| 2 | Closing sentence ends at "…reach the right places." | Done on slide 5 notes and in `concept.md`'s script table. Lap moved to "…reach the right places." The "One sentence" section of `concept.md` is left as history; the table row says the spoken form ends there. |
| 3 | Slide 2 notes: "knowing it exactly would cut…" | Done (J's wording over T's "exactly cuts"; both have "exactly"). `concept.md` table too. |
| 4 | 3b: "a misread our speech model really made in testing" | Done in slide 3 notes and `concept.md`'s table. A note under the line says why it is honest (typed string, real whisper output in a synthetic-voice test for 290°). |
| 5 | Slide 3 captions and footer | Footer is now only "Live on /smog, served from 127.0.0.1."; the round-5 and old-count remark is in the notes. Captions: I used **T's** "held · screenshot, earlier build" / "heard · screenshot, earlier build", not J's "(recorded earlier)", see Disagreements. |
| 6 | Backups 6 and 9: internal instructions out of footers | Done. "After step A: replace…" is in backup 6's notes; "Wi-Fi physically off: only if step B was done" is in backup 9's notes. The 41-requests and "still remote" sentences stay visible. |
| 7 | Demo-script timing table | Done: slide 4 3:16–3:43, slide 5 3:43–4:15, spare about 45 s, "estimates, not timed". |
| 8 | `concept.md` line 285 | Done: "(cut 2, only if the stopwatch run was at or under 4:15)". Deck status at the top of `concept.md`: built, not opened offline, 0 of 4 human steps done. |
| 9 | Rebuild and report | Built (above). |
| — | Pin `@slidev/cli` / `@slidev/theme-default` (optional) | **Not done.** `package-lock.json` has `@slidev/cli` 53.2.1. Changing `package.json` away from `"latest"` without updating the lockfile could make `npm ci` refuse (lock out of sync) [assumed, not tested], and updating the lockfile may need the network. The lockfile already pins what `npm ci` installs. |
| — | People: seven names, then A → B → D → C | Written as the first line of "Before going on stage" in the demo script. Not done by anyone. |

## Mentor T

| # | Fix | Done |
| --- | --- | --- |
| 1 | Timing must close; cut 2 dropped by default; cuts 3 and 4; hard rule | Done in slide 5 notes and the demo script. Both state plainly: 4:48 with cut 2, 4:48 − 8 s = 4:40 without, over 4:15 (before J's fixes). After J's fixes: about 4:15 without cut 2, about 4:23 with it. Cut 2 dropped by default. Cut 3 (slide 4, "with the three-hour-old reading, one in four;", about 4 s by word count; T said about 5 s) and cut 4 (3a, "It names what it misses most: the wind direction.", about 5 s by word count; T said about 4 s) are marked in the notes. Hard rule: shorten slide 1 to its first and last sentences (about −22 s). Threshold changed, see Disagreements. |
| 2 | Slide 2 "exactly"; "exact direction" in the src line | Done ("÷ exact direction known"). |
| 3 | Slide 3 captions stage-neutral | Done with T's wording. The old-count remark is in the notes (J's fix), not the visible src (T asked to keep it there), see Disagreements. |
| 4 | 3b "in our tests" | Covered by J's line "really made in testing". I did not add "for two niner zero" (spoken next to a 260° demo it would confuse); the notes say the test was for 290°. |
| 5 | Q&A: "Right according to what?" and "Why the airport radio, not a roof vane?" | Added in backup 7's and backup 9's notes (not visible), T's wording, and to `concept.md`'s Q&A list. J's "no new content" is about the stage; notes are not on screen. |
| 6 | B0: no reinstall; export only; `npm ci` if forced | Done in the demo script, step 1, and in `concept.md`'s step B row. `data/blackout/stage-checklist.md` is not mine and still says the old B0 [not edited]. |
| 7 | B11: held and heard screenshots, copy over the placeholders, rebuild | Done as step 8 of "Before going on stage" (with a `sips` conversion to JPEG, **not checked**) and in `concept.md`'s step B row. If swapped, the captions should drop "earlier build". |
| 8 | "NAMES FIRST: four owner slots" first | Done, first line of "Before going on stage". |

## Disagreements and choices

- **Hard-rule threshold (T):** T wrote "still over 4:40 after cuts 2 to 4". That number came from
  the estimate before J's cuts. With J's cuts the estimate is about 4:15, and the team's limit is
  4:15, so I set every step of the cut ladder at **4:15**. A 4:40 threshold would let the team go
  on stage 25 s over its own limit.
- **Cut 2 condition (J vs T):** J: spoken only if the stopwatch run was at or under 4:15. T:
  dropped by default. Both hold if step C is **read with cut 2 in**: cut 2 stays only if that run
  is at or under 4:15. By estimate (about 4:23 with it) it will not be, so the plan is without
  it. If step C is read without cut 2, adding it to a 4:15 run would end at about 4:23, over the
  limit; the notes say step C reads it in.
- **Slide 3 captions:** J "held (recorded earlier)", T "held · screenshot, earlier build". I used
  T's: "recorded" can be heard as a video, and "earlier build" explains the old count on the heard
  screenshot without a visible working note, so J's clean footer holds.
- **Old-count remark:** J moves it to the notes, T keeps it in the visible src. I followed J; the
  "earlier build" caption carries the honesty T wanted.

## Not checked

The deck in a browser, served with Wi-Fi off, `vite preview` on this `dist/`, the PDF export, the
slide-4 layout with only a title and a footer, any timing by a person, the `sips` command. Human
steps A, B, D, C: 0 of 4; seven names blank.
