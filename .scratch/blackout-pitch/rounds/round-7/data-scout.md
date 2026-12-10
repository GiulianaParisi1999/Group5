# Round 7 · data scout

> **FLAG (06:02): still none of the four human steps is done and no owner is named.** They are the
> **first task tomorrow**, in the order A → B → D → C, with the owner slots in
> `data/blackout/stage-checklist.md` filled in by a person first. Until step B is done, nobody says
> "Wi-Fi is off" on stage; the line is "served from this laptop's own address".

Checklist not reworked: three additions in step B and one results row (80 lines, was 73).
`data-streams.md` is unchanged. No code or data touched.

## What the mentors asked, and what I did

| Asked | By | Done? |
| --- | --- | --- |
| Step B0: while online, install and build the deck or export it to PDF | T | **Yes**, B0: `(cd src/slides/pitch && npm install && npm run build)`, then `npm run export` in a subshell, so B1's `cd src/visualization` still works from the repo root |
| With Wi-Fi off, open the deck, switch to `/smog` and back once, time it | T | **Yes**, B12: serve `src/slides/pitch/dist` on 127.0.0.1:4174 with `python3 -m http.server`, switch once, time it; if the deck is blank, open the PDF |
| Say where the PDF fallback is | T | **Yes**, B0: laptop `src/slides/pitch/slides-export.pdf` (Slidev's default export name) plus a USB stick, path "______" for a person to write |
| One results row for the deck | T | **Yes**: "B0 built / exported / on USB · B12 opens offline / deck ↔ `/smog` (s) / heard-150.png saved", "not done, owner ______" |
| One line: take the heard screenshot at stage zoom, save it under `data/blackout/` | J | **Yes**, B11: `data/blackout/heard-150.png` |
| Copy any person's results verbatim; never fill them in | J | **No person result exists** (no new file in `data/blackout/`, no results written). Every row says "not done, owner ______". The header now says to copy a person's words verbatim |
| Never present from `slidev dev` | T, team | In B0 |
| Stop everything else | J, T | Kept |

## What I did not check

- **`src/slides/pitch/` did not exist at 06:02.** The documenter builds it this step. B0 and B12 assume
  `npm run build` (output `dist/`) and `npm run export` scripts, like `src/slides/ideation/package.json`.
  If the documenter names the scripts or the output folder differently, B0 and B12 must follow
  the deck's `package.json`. **[assumed]**
- `slidev export` needs `playwright-chromium`. If the deck does not list it, `npm run export` fails
  until it is installed while online. **[assumed from Slidev's docs, not run]**
- Whether a static Slidev build served by `python3 -m http.server` keeps working when you move
  between slides. Deep links may return 404 on reload, which is why B12 says never reload a slide URL. **[assumed]**
- Any build, export, server, Wi-Fi-off run or screenshot. None were run, by rule.

## Files I wrote

- `data/blackout/stage-checklist.md` (B0, B11, B12, one results row, results header).
- This file.
