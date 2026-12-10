export const meta = {
  name: 'blackout-hackathon',
  description: 'Steered hackathon rounds: 5 participant agents, 2 mentors, a commit per step, then the final pitch deck',
  whenToUse: 'Group 5 blackout round: ideate, improve and pitch with mentor steering (see src/harness/README.md)',
  phases: [
    { title: 'Participants', detail: 'ideators, data scout and wind engineer work in parallel' },
    { title: 'Mentors', detail: 'jury and technical mentor score, judge confidence and steer each participant' },
    { title: 'Documenter', detail: 'round log, concept.md, ideation slides' },
    { title: 'Commit', detail: 'one local commit per step, never pushed' },
    { title: 'Pitch', detail: 'final pitch deck, mentor review, one fix pass' },
  ],
}

// Blackout round harness. Roles, rubric and stopping rule: src/harness/README.md.
// args: { root, branch, minRounds, maxRounds, threshold, hardMax, stopOnConfidence, gate }
// gate (optional): { until: 'HH:MM', weeklyMaxUsed, fiveHourMax }. Before every round after the
// first, an agent reads the clock and the plan's usage; no new round starts after `until`, or when
// the weekly limit is more than weeklyMaxUsed % used, or the 5-hour window fiveHourMax % used.
// With a gate the rounds may go past maxRounds, up to hardMax.

const ROOT = args.root
const BR = args.branch
const MIN = args.minRounds ?? 5
const MAX = args.maxRounds ?? 7
const BAR = args.threshold ?? 0.9
const S = '.scratch/blackout-pitch'
const GATE = args.gate ?? null
const HARD = GATE ? (args.hardMax ?? 30) : MAX
const STOP_ON_CONFIDENCE = args.stopOnConfidence ?? true
// Round 1 keeps the wording it ran with; later rounds under a gate run on time and budget.
const span = (r) => (r === 1 || !GATE ? `at least ${MIN}, at most ${MAX}` : `at least ${MIN}; more rounds follow while time allows, until about ${GATE.until}, then the final pitch`)

const HEADER = `You are an agent in a simulated hackathon team: Group 5 of the 4TU winter school hackathon, element AIR, theme AI, city Rotterdam. The final 5-minute pitch is tomorrow.

Repository: ${ROOT} (work there; paths below are relative to it). Branch: ${BR}.
Read first: src/harness/README.md (the roles, the round protocol, the rubric and the rules), src/harness/brief.md (the organisers' brief), src/harness/blackout-condition.md (the NEW condition: the solution must keep working in a global Internet blackout), ${S}/concept.md (the current concept; it does not exist before round 1 is documented), and docs/index.md with the knowledge pages it links when useful. The existing app is in src/visualization (SvelteKit, static build; routes /, /windsim, /plume, /plume3d, /smog; read its README.md). Earlier rounds are in ${S}/rounds/.

Rules: never push, pull, rebase, merge or switch branches; do not commit (a separate step commits your work); write only the files your role owns; do not start dev servers; be honest: no invented data or numbers, mark every assumption, say what you did not check.`

const ROLES = {
  ideator_a: {
    name: 'Ideator A (users and impact)',
    file: 'ideator-a.md',
    brief: `You are Ideator A: users and impact. Work out who is helped and how, in Rotterdam and during the blackout: residents with asthma, children in schools and day nurseries, care homes, port workers, the GGD and DCMR, the Gemeente, the Veiligheidsregio. Make the story concrete: one person, one hour, one decision our system changes. Propose the demo moment the jury will remember, and how it is shown offline. Build on the existing app (smog triage, source tracing, forecast mode, the wind solver) rather than starting over, unless the mentors told you otherwise. Write your round file with: what you propose, why it wins, what it needs from the data scout and the wind engineer, and open questions for the mentors.`,
  },
  ideator_b: {
    name: 'Ideator B (contrarian and edge)',
    file: 'ideator-b.md',
    brief: `You are Ideator B: the contrarian. Attack the current concept: where would the jury yawn, what would another team do better, what is the weakest claim. Then find the edge that beats ten other teams, and the blackout mechanics that make it real (what runs on a laptop or a phone, local mesh or radio, paper or SMS fallbacks, pre-stored data, behaviour when a sensor or service goes silent, graceful degradation). Bring at least one alternative or twist, and say plainly whether it is better than the current line. Write your round file with: the critique, the edge, the alternatives, a recommendation, and open questions for the mentors.`,
  },
  data_scout: {
    name: 'Data scout',
    file: 'data-scout.md',
    brief: `You are the data scout. Find data streams that survive a global Internet blackout or can be stored beforehand, for wind and air quality in Rotterdam: local automatic weather stations (KNMI at Rotterdam The Hague Airport, the Port of Rotterdam's own meteo masts, Rijkswaterstaat), the Luchtmeetnet and DCMR sensors and how they reach a city office without the Internet, low-cost sensors on a local network or LoRa, ship AIS received by VHF radio, weather satellites received directly (EUMETSAT, NOAA, Meteosat direct broadcast with an antenna and a software radio), radio broadcasts, what the app can pre-store (climatology, the regional emissions, map tiles as a single file, a forecast cache) and what to do when a stream goes silent (last known value, climatology, ensemble of plausible winds, flag it on screen). You may search the web now to check facts, but nothing in the design may need the Internet. Keep a catalogue in ${S}/data-streams.md (one row per stream: what, who runs it, how it reaches us without Internet, latency, what we store beforehand, fallback when silent, status: have it / can get it by tomorrow / later) and write your round file. You may add a small script or a small cached file (under 1 MB, with source and licence) under src/visualization/scripts or data/ if it helps the demo; say so in your round file.`,
  },
  wind_engineer: {
    name: 'Wind engineer',
    file: 'wind-engineer.md',
    brief: `You are the wind engineer. Improve the wind simulation engine of the app: the lattice-Boltzmann street-level solver in src/visualization/src/lib/windsim (lbm.js, pollution.js, particles.js, WindMap.svelte) and the regional plume model in src/visualization/src/lib/plume (gaussian.js, episode.js, trace.js). Everything must run offline, in the browser. Good directions, to be steered by the mentors: drive the wind from a local station reading with a fallback chain when it goes silent (last known value, then climatology, flagged on screen); an ensemble of plausible winds when the measurement is uncertain, giving a band rather than one plume; speed or stability; a check of the solver against a known case. Make one meaningful, finished improvement per round rather than several half ones. Add tests next to the code (node --test). Before you finish, run in src/visualization: npm test, and npx svelte-check --threshold error; both must pass. Do not change files outside src/visualization unless your role needs it. Write your round file with: what you changed (files), why, how you checked it (test names and numbers), what it means for the demo, and what you would do next.`,
  },
}

const MENTORS = {
  jury: {
    name: 'Mentor J (jury and pitch)',
    file: 'mentor-jury.md',
    persona: `You are Mentor J: a former jury chair of city-innovation hackathons and an innovation officer at a Dutch municipality. You judge like the jury: the brief's pitch structure (problem, insight, solution, proof, next step), the one sentence a juror repeats afterwards, the wow moment, clarity in five minutes, the fit with AIR × AI, and how convincingly the blackout condition is met in the demo.`,
  },
  tech: {
    name: 'Mentor T (technical)',
    file: 'mentor-tech.md',
    persona: `You are Mentor T: an urban air-quality and dispersion researcher who has also built field sensor networks. You judge the physics and the data honestly, what can really be built and shown by tomorrow, the demo's failure modes, and whether the blackout story works on real hardware and real data paths. You read the code and may run the tests (in src/visualization: npm test).`,
  },
}

const PART = {
  type: 'object',
  properties: {
    summary: { type: 'string', description: 'What you did this round, 3-6 sentences' },
    key_proposals: { type: 'array', items: { type: 'string' } },
    files: { type: 'array', items: { type: 'string' }, description: 'Files you wrote or changed' },
    questions: { type: 'array', items: { type: 'string' } },
  },
  required: ['summary', 'key_proposals', 'files'],
}

const SCORE = { type: 'number', minimum: 0, maximum: 10 }
const MENTOR_OUT = {
  type: 'object',
  properties: {
    confidence: { type: 'number', minimum: 0, maximum: 1, description: 'Honest chance this entry wins among 11 teams' },
    scores: {
      type: 'object',
      properties: { problem: SCORE, insight: SCORE, solution: SCORE, proof: SCORE, next_step: SCORE, blackout: SCORE, demo_readiness: SCORE },
      required: ['problem', 'insight', 'solution', 'proof', 'next_step', 'blackout', 'demo_readiness'],
    },
    verdict: { type: 'string', description: 'Your judgement of the round in a few sentences' },
    must_fix: { type: 'array', items: { type: 'string' } },
    drop: { type: 'array', items: { type: 'string' }, description: 'Ideas or claims to drop' },
    guidance: {
      type: 'object',
      properties: { ideator_a: { type: 'string' }, ideator_b: { type: 'string' }, data_scout: { type: 'string' }, wind_engineer: { type: 'string' }, documenter: { type: 'string' } },
      required: ['ideator_a', 'ideator_b', 'data_scout', 'wind_engineer', 'documenter'],
    },
  },
  required: ['confidence', 'scores', 'verdict', 'must_fix', 'drop', 'guidance'],
}

const GATE_OUT = {
  type: 'object',
  properties: {
    time: { type: 'string', description: 'Local time HH:MM' },
    weekly_used: { type: ['number', 'null'], description: 'Percent used of the weekly all-models limit' },
    five_hour_used: { type: ['number', 'null'], description: 'Percent used of the 5-hour limit' },
    note: { type: 'string' },
  },
  required: ['time', 'weekly_used', 'five_hour_used', 'note'],
}

const COMMIT_OUT = {
  type: 'object',
  properties: { committed: { type: 'boolean' }, hash: { type: 'string' }, note: { type: 'string' } },
  required: ['committed', 'note'],
}

const DOC_OUT = {
  type: 'object',
  properties: { summary: { type: 'string' }, files: { type: 'array', items: { type: 'string' } }, build: { type: 'string', description: 'Result of a slide build, if one was run' } },
  required: ['summary', 'files'],
}

// One local commit for a step. Never pushes.
function commit(message, step) {
  return agent(
    `In the git repository ${ROOT}, make one local commit. Steps:
1. Run: git -C "${ROOT}" branch --show-current. If it is not ${BR}, change nothing and return committed=false with the branch in note.
2. Run git status --short. Stage the changes under these paths only, each one that exists: ${S}, src/harness, src/slides, src/visualization, data. Use: git add -A -- <path>. Never stage node_modules, dist, build, .svelte-kit, .env or anything that looks like a secret; if git status shows such a file, leave it and mention it in note. Mention in note any change outside these paths, without staging it.
3. If nothing is staged, return committed=false, note "nothing to commit".
4. Commit with this subject line: ${message}
   and a body listing the staged files (git diff --cached --name-only), one per line.
5. Never push. Return committed=true, the short hash, and a one-line note.`,
    { label: `commit: ${step}`, phase: 'Commit', schema: COMMIT_OUT, effort: 'low' },
  )
}

function guidanceFor(role, reviews) {
  const lines = []
  for (const [k, m] of Object.entries(MENTORS)) {
    const r = reviews[k]
    if (!r) continue
    lines.push(`${m.name} told you: ${r.guidance?.[role] ?? '(nothing)'}`)
  }
  const fix = Object.values(reviews).filter(Boolean).flatMap((r) => r.must_fix ?? [])
  const drop = Object.values(reviews).filter(Boolean).flatMap((r) => r.drop ?? [])
  if (fix.length) lines.push(`Must fix, for the whole team:\n- ${fix.join('\n- ')}`)
  if (drop.length) lines.push(`Drop:\n- ${drop.join('\n- ')}`)
  return lines.length ? `\n\nThe mentors' steering from the last round (act on it, and say in your round file how you did):\n${lines.join('\n\n')}` : ''
}

const scoreLine = (r) => (r ? `confidence ${r.confidence.toFixed(2)}; ` + Object.entries(r.scores).map(([k, v]) => `${k} ${v}`).join(', ') : 'no review')

const history = []
const commits = []
let reviews = {}
let round = 0

while (round < HARD) {
  if (GATE && round >= 1) {
    const g = await agent(
      `Read two things and return them; change nothing. 1) The local time: run the shell command date +%H:%M. 2) The plan's usage limits: load the tool with ToolSearch (query "select:mcp__ccd_session_mgmt__get_usage") and call it; report percentUsed of the window labelled "Weekly · all models" as weekly_used and of "5-hour limit" as five_hour_used. If the tool cannot be loaded or reports no limits, return null for both and say why in note.`,
      { label: `gate before round ${round + 1}`, phase: 'Commit', schema: GATE_OUT, effort: 'low' },
    )
    const why = !g
      ? 'the gate agent failed'
      : g.time >= GATE.until
        ? `it is ${g.time}, past ${GATE.until}`
        : g.weekly_used === null
          ? `usage could not be read (${g.note})`
          : g.weekly_used > GATE.weeklyMaxUsed
            ? `weekly limit ${g.weekly_used}% used, over ${GATE.weeklyMaxUsed}%`
            : g.five_hour_used !== null && g.five_hour_used >= GATE.fiveHourMax
              ? `5-hour window ${g.five_hour_used}% used`
              : null
    if (why) {
      log(`No round ${round + 1}: ${why}. Going to the pitch.`)
      break
    }
    log(`Gate before round ${round + 1}: ${g.time}, weekly ${g.weekly_used}% used, 5-hour ${g.five_hour_used ?? '?'}% used`)
  }
  round += 1
  const dir = `${S}/rounds/round-${round}`
  const roundNote = round === 1 || !GATE ? `This is round ${round} of at least ${MIN} (at most ${MAX}).` : `This is round ${round} (${span(round)}). Write your round file to ${dir}/ (create the folder if needed).`
  log(`Round ${round}: participants at work`)

  // 1. Participants, in parallel.
  const work = await parallel(
    Object.entries(ROLES).map(([key, role]) => () =>
      agent(`${HEADER}\n\n${role.brief}\n\n${roundNote} Your round file: ${dir}/${role.file}.${guidanceFor(key, reviews)}`, {
        label: `r${round} ${role.name}`,
        phase: 'Participants',
        schema: PART,
      }).then((out) => ({ key, out })),
    ),
  )
  const done = work.filter(Boolean).filter((w) => w.out)
  const missing = Object.keys(ROLES).filter((k) => !done.some((w) => w.key === k))
  if (missing.length) log(`Round ${round}: no result from ${missing.join(', ')}`)
  commits.push(await commit(`chore(blackout): round ${round}, participants' work`, `r${round} participants`))

  // 2. Mentors, in parallel and independently.
  const summaries = done.map((w) => `- ${ROLES[w.key].name}: ${w.out.summary}\n  Files: ${w.out.files.join(', ')}`).join('\n')
  const previous = history.length ? `\n\nScores of earlier rounds:\n${history.map((h) => `Round ${h.round}: jury ${scoreLine(h.jury)} | tech ${scoreLine(h.tech)}`).join('\n')}` : ''
  const mentorOut = await parallel(
    Object.entries(MENTORS).map(([key, m]) => () =>
      agent(
        `${HEADER}\n\n${m.persona}\n\nThis is the review of round ${round} (${round === 1 || !GATE ? `at least ${MIN} rounds, at most ${MAX}` : span(round)}). Read the participants' round files in ${dir}/ and the files they changed, and ${S}/concept.md if it exists. Their own summaries:\n${summaries}${previous}\n\nBe critical and specific; do not inflate. Score each rubric item 0–10 (src/harness/README.md). Give your honest confidence (0–1) that this entry wins among eleven teams: 0.9 or more only when the demo works offline, the insight carries a real number, the blackout story is shown and not only told, and the pitch fits in five minutes. Give each participant (ideator_a, ideator_b, data_scout, wind_engineer, documenter) concrete guidance for the next round: what to do, what to stop, what you expect to see. List what must be fixed and what to drop. Work independently of the other mentor. Also write your review as ${dir}/${m.file} (scores, confidence, verdict, must fix, drop, guidance per participant).`,
        { label: `r${round} ${m.name}`, phase: 'Mentors', schema: MENTOR_OUT },
      ).then((out) => ({ key, out })),
    ),
  )
  reviews = {}
  for (const r of mentorOut.filter(Boolean)) if (r.out) reviews[r.key] = r.out
  history.push({ round, jury: reviews.jury ?? null, tech: reviews.tech ?? null })
  log(`Round ${round}: jury ${reviews.jury ? reviews.jury.confidence.toFixed(2) : '–'}, tech ${reviews.tech ? reviews.tech.confidence.toFixed(2) : '–'}`)
  commits.push(await commit(`chore(blackout): round ${round}, mentors' review`, `r${round} mentors`))

  // 3. Documenter.
  const mentorText = Object.entries(reviews)
    .map(([k, r]) => `${MENTORS[k].name}: ${scoreLine(r)}\nVerdict: ${r.verdict}\nMust fix: ${r.must_fix.join('; ')}\nDrop: ${r.drop.join('; ')}`)
    .join('\n\n')
  const doc = await agent(
    `${HEADER}\n\nYou are the documenter. Document round ${round}.\n\nRead the participants' files and both mentors' reviews in ${dir}/. The mentors' results:\n${mentorText}\n\nYour guidance from the mentors: ${Object.entries(reviews).map(([k, r]) => `${MENTORS[k].name}: ${r.guidance.documenter}`).join(' | ')}\n\nDo three things:
1. Write ${dir}/log.md: what each participant did, the mentors' scores and confidence in a table (with the earlier rounds for the trend), the decisions taken, and the steering for the next round.
2. Rewrite ${S}/concept.md as the single current version of the idea, with these sections: One sentence; Problem; Insight (with the number and its source); Solution; Blackout mode (what runs locally, what data is stored, what happens when sensors or services go silent, what is client-side, who still gets helped); Demo plan (five minutes, offline, step by step); Proof; Next step; Decisions (round by round); Open issues; Mentors' steering for the next round. Keep what still holds, change what the round changed; no invented facts.
3. Keep the Slidev deck of the ideation process in src/slides/ideation/: slides.md (create it in round 1, with a headmatter that works offline: theme default, fonts provider none, no remote images) and package.json (name group5-ideation-slides, private, scripts dev: slidev, build: slidev build, export: slidev export; devDependencies @slidev/cli and @slidev/theme-default at latest). Add a section for round ${round}: what each participant brought, the mentors' scores and confidence trend, the decisions, the steering. Do not install packages this round.\n\nWrite only these files.`,
    { label: `r${round} documenter`, phase: 'Documenter', schema: DOC_OUT },
  )
  commits.push(await commit(`docs(blackout): round ${round}, log, concept and ideation slides`, `r${round} documenter`))

  const confident = reviews.jury && reviews.tech && reviews.jury.confidence >= BAR && reviews.tech.confidence >= BAR
  if (round >= MIN && confident && STOP_ON_CONFIDENCE) {
    log(`Both mentors at or above ${BAR} after round ${round}: stopping the rounds`)
    break
  }
  if (round === HARD) log(`Round ${HARD} reached without both mentors at ${BAR}: going to the pitch with the doubts on record`)
}

// Final pitch: a separate deck, reviewed by both mentors, then one fix pass.
const pitchBrief = `${HEADER}\n\nYou are the documenter. The rounds are over (${round} rounds). Write the FINAL PITCH as a Slidev deck in src/slides/pitch/, separate from the ideation deck in src/slides/ideation/. Read ${S}/concept.md, the last round's mentor reviews in ${S}/rounds/round-${round}/, ${S}/data-streams.md and the brief.

The pitch: five minutes, following the brief: problem, insight, solution, proof, next step, and the blackout condition shown as part of the demo (what runs locally, what data is stored, what happens when sensors or services go silent, what is client-side, who still gets helped). About 8–11 slides, few words per slide, one number per claim with its source, speaker notes on every slide with a timing that adds up to five minutes. Mark the live-demo moments and give an offline fallback for each (a screenshot path or a recorded step).

Files: src/slides/pitch/slides.md, src/slides/pitch/package.json (name group5-pitch-slides, private, scripts dev: slidev, build: slidev build, export: slidev export; devDependencies @slidev/cli and @slidev/theme-default at latest), and src/slides/pitch/demo-script.md (the demo click by click, with what to do if something fails). The deck must work offline: headmatter fonts provider none, no remote images, fonts or scripts.

Then check that it builds: in src/slides/pitch run npm install and npx slidev build (node_modules and dist are ignored by git). Fix the deck until the build passes. Report the build result in build.`

phase('Pitch')
const pitch = await agent(pitchBrief, { label: 'pitch deck', phase: 'Pitch', schema: DOC_OUT })
commits.push(await commit('docs(blackout): final pitch deck and demo script', 'pitch'))

const finalReviews = await parallel(
  Object.entries(MENTORS).map(([key, m]) => () =>
    agent(
      `${HEADER}\n\n${m.persona}\n\nFinal review. Read the pitch deck src/slides/pitch/slides.md, src/slides/pitch/demo-script.md and ${S}/concept.md. Judge the pitch as it will be given tomorrow. Score the rubric, give your honest confidence that it wins, and list what must be fixed in the deck or the demo script before tomorrow (put the instructions for the fix in guidance.documenter; the other guidance fields may say "none"). Write your review as ${S}/rounds/final/${m.file}.`,
      { label: `final ${m.name}`, phase: 'Pitch', schema: MENTOR_OUT },
    ).then((out) => ({ key, out })),
  ),
)
const fin = {}
for (const r of finalReviews.filter(Boolean)) if (r.out) fin[r.key] = r.out
commits.push(await commit("chore(blackout): mentors' review of the pitch", 'final mentors'))

const fixes = Object.entries(fin).map(([k, r]) => `${MENTORS[k].name}:\n- ${[...r.must_fix, r.guidance.documenter].join('\n- ')}`).join('\n\n')
const fixed = await agent(
  `${HEADER}\n\nYou are the documenter. The mentors reviewed the final pitch; make their fixes to src/slides/pitch/slides.md and src/slides/pitch/demo-script.md, where they hold up (if you disagree with one, say why in ${S}/rounds/final/fixes.md). Their fixes:\n\n${fixes}\n\nWrite ${S}/rounds/final/fixes.md listing each fix and what you did. Then rebuild the deck (in src/slides/pitch: npx slidev build) and report the result in build. Also add a closing section to the ideation deck (src/slides/ideation/slides.md): the final scores and confidence of both mentors, and what remains open.`,
  { label: 'pitch fixes', phase: 'Pitch', schema: DOC_OUT },
)
commits.push(await commit('docs(blackout): pitch fixes after the mentors review', 'pitch fixes'))

return {
  rounds: round,
  history: history.map((h) => ({ round: h.round, jury: h.jury && { confidence: h.jury.confidence, scores: h.jury.scores }, tech: h.tech && { confidence: h.tech.confidence, scores: h.tech.scores } })),
  final: Object.fromEntries(Object.entries(fin).map(([k, r]) => [k, { confidence: r.confidence, scores: r.scores, verdict: r.verdict, must_fix: r.must_fix }])),
  pitch: pitch && { summary: pitch.summary, build: pitch.build },
  fixes: fixed && { summary: fixed.summary, build: fixed.build },
  commits: commits.map((c) => (c ? `${c.committed ? c.hash : '-'} ${c.note}` : 'commit agent failed')),
}
