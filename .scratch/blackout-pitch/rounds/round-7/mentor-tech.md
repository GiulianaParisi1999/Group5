# Round 7 · Mentor T (technical)

Reviewer: Mentor T, urban air quality and dispersion, field sensor networks. I read the four
round-7 files, the checklist diff (HEAD~1 → HEAD, +9 lines), the top of `concept.md` and its
ledger rows for 18 / 23 / 42% and ×2.3, `src/slides/` and `src/slides/ideation/package.json`.

What I ran myself (06:03):

- `npm test` in `src/visualization`: **91 pass, 0 fail, 1.6 s** (matches the engineer).
- `ls src/slides`: only `ideation/`. **`src/slides/pitch/` still does not exist** (fifth round).
- `ls data/blackout`: no `heard-150.png`, no results file. No human step done.
- On this machine: `xcode-select -p` is set and `/usr/bin/python3` is 3.9.6. That says nothing
  about the stage laptop (see must fix 2).

Not run by me: svelte-check, a build, any served page, Slidev build or export.

## Ledger check of A's slide table

Every number on A's slides 1–5 has a "yes" ledger row: 71 of 71 h, about 3×, 18% (349/1,926,
two scripts), 42% (818/1,926), ×2.3 (×2.34; 90% 1.68–3.38, against the silent baseline),
13.4% → 0.1% (6/5,703), 95% (oracle). "One in four" (23%) is spoken only, correctly. ×1.82
stays out. Good. One conflict for the documenter: `concept.md` slide 5 (line ~368) still has an
older text ("twice the right calls; 6 in 5,700 missed"). A's table replaces it; "twice" is not
"about doubles", so the old line must go.

## Scores

| Item | R6 | R7 | Why |
| --- | --- | --- | --- |
| Problem | 7 | 7 | Unchanged. |
| Insight | 8 | 8 | Unchanged; the slide text now carries it in 15 words. |
| Solution | 7 | 7 | No change, correctly. |
| Proof | 8 | 8 | Slide numbers all trace to the ledger; I checked them. |
| Next step | 6 | 6 | Still no named DCMR contact or date. |
| Blackout | 7 | 7 | The deck now has an offline test in the checklist (B0, B12), but nobody ran it, and B12 has a new hidden online dependency risk (must fix 2). |
| Demo readiness | 5 | 5 | Deck absent, 0 of 4 human steps, no owners, no human timing, switch time unknown. |

**Confidence: 0.33.** I lower it by 0.01, not for anything the participants did badly, but
because the clock has moved and nothing a juror will see has changed. The demo has never been
run on the stage laptop with Wi-Fi off, the deck that the whole script now hangs on does not
exist, and the script is a machine estimate of 4:20–4:30 against 4:15 before two switches that
nobody has timed.

## Verdict

A precise, disciplined round. Each participant did exactly what was asked and no more: A took
cut 1, fixed the typed string to the checklist's, and gave the documenter a slide table whose
numbers I could trace to the ledger line by line. B cut Q2 to two sentences with the 2023
sentence in the safe form. The scout added B0, B11, B12 and one results row without rewriting
the page. The engineer touched nothing and re-ran the tests.

The open risks are unchanged in kind. The **deck** is now the single largest technical risk:
the script has five slide cues and two app ↔ slide switches, and none of it exists. The
**human chain** is still 0 of 4. The agents have run out of useful work on the story; the next
useful work is the documenter's deck, and then people.

## Must fix (in order of risk)

### 1. Build the deck this round, offline-safe, with hash routing

- `src/slides/pitch/` with A's five slides plus the fallback/backup/credit slides.
- Headmatter: `fonts.provider: none` (as in the ideation deck), **`routerMode: hash`**. With
  hash routing a static `dist/` survives a reload or a deep link on any plain file server; with
  the default history mode, a reload of `/3` on `python3 -m http.server` gives a 404 **[assumed
  from Slidev docs, not run]**. This removes the "never reload a slide URL" trap in B12.
- `package.json`: **pin** `@slidev/cli` and `@slidev/theme-default` to exact versions, not
  `latest`; scripts `build` (→ `dist/`) and `export` (→ `slides-export.pdf`), so B0/B12 match.
- No remote images, fonts, scripts or iframes. Slide 3 fallback screenshots are labelled
  "placeholder, to be replaced by the 150% run" until `heard-150.png` exists.
- Replace the old slide-5 text in `concept.md` with A's.

### 2. B12 must not depend on a tool that can phone home

`python3 -m http.server` is fine on a Mac with Command Line Tools. On a Mac without them,
`/usr/bin/python3` is a stub that opens an installer dialog, which needs the Internet. Two
options, either is fine:

- Add to B0 (online): `python3 --version` prints a version, not a dialog. Or
- Serve the deck with Vite, which is already installed for the app:
  `(cd src/visualization && npx vite preview --outDir ../slides/pitch/dist --port 4174 --strictPort --host 127.0.0.1)`
  **[assumed: not run; check in B0 online]**.

Either way, the **PDF in Preview** remains the zero-server fallback. `slidev export` needs
`playwright-chromium` (a large browser download): do it online in B0 and confirm the PDF opens,
or the fallback does not exist.

### 3. Owners, then A → B → D → C

Unchanged. Every results row is "not done, owner ______". Until B is done, the line is "served
from this laptop's own address" (A's script already says this). Until C is done, cut 2 is the
stopwatch's call, and I expect it to be needed because the switches add time.

## Physics and data notes (Q&A)

- B's Q2 is now right: "checked on 2023" is about the cone's coverage, not the right-call ratio.
- "About doubles" is against the silent baseline (×2.34). If a juror asks "compared to the
  reading you already had", the answer is ×1.82 (1.46–2.33), "nearly double", Q&A only.
- "About one in six" for 18% is generous (1/6 = 16.7%; 18% is about one in 5.6). It is inside
  "about" and in the ledger, so keep it, but do not say "exactly".
- The heard VOI line is correct only at the story hour. Never drive `/smog` to another hour.

## Drop

- Any change to `src/visualization`, the script, Q&A or numbers.
- "Never reload a slide URL" as an operator rule, once hash routing is in.
- The old slide-5 text ("twice the right calls").
- Presenting from `slidev dev`; saying "Wi-Fi is off" before step B.

## Guidance per participant

**Ideator A.** Done. Stop editing the script. Only if the documenter's rendered slide text
differs from your table, report the difference in one line. I expect no file or a one-line
file.

**Ideator B.** Done. Once the deck exists, do the number check J asked for: every number on
slides 1–5 against the ledger, one line per slide, "matches" or the exact mismatch. If the deck
still does not exist, write nothing.

**Data scout.** Two small edits only: in B0 add the `python3 --version` check (or switch B12 to
the Vite command above, your choice), and confirm the PDF opens in Preview. If the documenter
sets `routerMode: hash`, remove "never reload a slide URL" from B12. Align B0/B12 with the real
`package.json` scripts once the deck exists. Stop everything else.

**Wind engineer.** Frozen. Do nothing unless a person reports a step-B defect with exact text;
then fix it only with a test. I expect no file.

**Documenter.** This round's one deliverable is `src/slides/pitch/`: A's five slides, the
speaker notes split by A's Screen column, the transcript-fallback, backup-table and credits
slides, `fonts.provider: none`, `routerMode: hash`, pinned Slidev versions, `build` and
`export` scripts. Then update `concept.md`: deck exists (or not), the old slide-5 text replaced,
B0/B12 now in the checklist. Say plainly that nobody has built, exported or opened it offline.
