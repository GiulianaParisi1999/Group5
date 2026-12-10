# Round 8 · data scout

> **FLAG: still no person has done A, B, D or C, and no owner is named.** They run first thing
> tomorrow, in the order A → B → D → C. Until a person does B, the stage line is "served from this
> laptop's own address".

Two changed lines in `data/blackout/stage-checklist.md` (still 80 lines). `data-streams.md` is unchanged.
No code, data, script, Q&A or numbers touched.

## What the mentors asked, and what I did

| Asked | By | Done? |
| --- | --- | --- |
| B12's server must not need the network: `python3 --version` in B0, or the installed Vite preview on 127.0.0.1:4174 | T, team | **Yes, Vite.** B12 now reads `src/visualization/node_modules/.bin/vite preview src/slides/pitch --outDir dist --host 127.0.0.1 --port 4174 --strictPort` (from the repo root). That Vite exists on this laptop (`vite/8.4.2`, checked with `--version` and `preview --help`; `[root]` and `--outDir` are real options). No python3 needed. |
| B0 confirms the exported PDF opens in Preview | T, team | **Yes.** B0 adds: `open -a Preview src/slides/pitch/slides-export.pdf`: opens, every slide there? yes/no. |
| If the deck uses `routerMode: hash`, remove "never reload a slide URL" from B12 | T, team | **Not done, on purpose.** `src/slides/pitch/` still did not exist when I checked (twice this round), so I cannot see a `routerMode`. The line stays until the deck has it. It is one deletion in B12 for whoever sees `routerMode: hash` in `src/slides/pitch/slides.md`. |
| Align B0/B12 with the deck's real `package.json` | J, T | **Cannot yet.** No deck `package.json` exists. B0 still assumes `npm run build` → `dist/` and `npm run export` → `slides-export.pdf`, which is what the team's must-fix tells the documenter to name. If the documenter names them otherwise, those two lines must follow. |
| Copy any person's results verbatim; never fill them in | J | **No person result exists.** Every results row still says "not done, owner ______". |
| Stop everything else | J, T | Kept. |

## What I did not check

- **Whether Vite preview serves the Slidev `dist/` correctly.** Not run (no servers, by rule). **[assumed]**
  - With `[root]` = `src/slides/pitch`, Vite looks for a config file in that folder. If the deck has a
    `vite.config.*` that imports Slidev plugins, preview may load them. Plain Slidev decks often
    have none. **[assumed]**
  - Vite preview should send `index.html` for unknown paths, so a reload should work even without
    hash routing. **[assumed, not tested]**
- Whether `slidev export` works: it needs `playwright-chromium` and a download while online. **[assumed from Slidev's docs]**
- Any build, export, Wi-Fi-off run, Preview check or screenshot. None were run, by rule.

## Files I wrote

- `data/blackout/stage-checklist.md`: B0 (one line), B12 (one line).
- This file.
