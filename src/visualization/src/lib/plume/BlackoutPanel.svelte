<script>
	import { localTime } from './episode.js';
	import { SITE_TYPES } from './regional.js';
	import { formatAge } from '../windsim/station.js';
	import { parseAtis } from './atis.js';

	// Blackout block of the smog panel: "inputs go silent now", then for the hour shown what the
	// page still knows, the plausible weather it warns for (ensemble.js), and the sites ranked by
	// how many plausible weathers put them at or above the level. In the replay it also checks the
	// union against the hour's real inputs (which a real blackout would not have).
	let { ps, dataset, episode, blackout, ens, progress, truthWarned } = $props();

	const fmt = (/** @type {number} */ x) => Math.round(x).toLocaleString('en-GB');
	const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
	const pct = (/** @type {number} */ x) => (x >= 0.1 ? `${Math.round(x * 100)}%` : `${(x * 100).toFixed(1)}%`);
	const dir = (/** @type {number} */ d) => `${d}° ${COMPASS[Math.round(d / 45) % 8]}`;

	let result = $derived.by(() => {
		if (!blackout || !ens) return null;
		const n = blackout.plan.members.length;
		// Weighted (heard wind): the share is the members' summed weight; otherwise each counts 1.
		const weighted = !!blackout.weights;
		const total = weighted ? blackout.weights.reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0) : n;
		const sites = [];
		for (let i = 0; i < ens.votes.length; i++) if (ens.votes[i] > 0) sites.push({ ...dataset.sites[i], votes: ens.votes[i], share: (weighted ? ens.score[i] : ens.votes[i]) / total, peak: ens.peak[i] });
		sites.sort((a, b) => b.share - a.share || b.peak - a.peak || a.k - b.k);
		const set = new Set(sites.map((s) => s.k));
		const missed = truthWarned ? truthWarned.filter((/** @type {number} */ k) => !set.has(k)).length : null;
		/** @type {Record<string, number>} */
		const byType = {};
		for (const s of sites) byType[s.type] = (byType[s.type] ?? 0) + 1;
		return { n, sites, missed, byType, weighted };
	});

	function silenceNow() {
		ps.silentFrom = ps.hour;
		ps.heard = null;
		ps.stepping = false;
	}

	// The heard wind: an ATIS transcript pasted (from the offline speech-to-text on the laptop) or
	// the numbers typed, read by atis.js, and confirmed by a person before the page uses it.
	let atisText = $state('');
	/** @type {ReturnType<typeof parseAtis> | null} */
	let parsed = $state(null);
	let dirIn = $state(/** @type {number | null} */ (null));
	let ktIn = $state(/** @type {number | null} */ (null));
	/** Sites in the list just before the heard wind was confirmed, to show the list shrink. */
	let silentCount = $state(/** @type {number | null} */ (null));
	function readAtis() {
		parsed = parseAtis(atisText);
		dirIn = parsed.dirDeg;
		ktIn = parsed.speedKt;
	}
	let entryOk = $derived(typeof dirIn === 'number' && typeof ktIn === 'number' && Number.isFinite(dirIn) && Number.isFinite(ktIn) && dirIn >= 0 && dirIn <= 360 && ktIn >= 0);
	function confirmHeard() {
		if (!entryOk) return;
		silentCount = result && !ps.heard ? result.sites.length : silentCount;
		ps.heard = { hour: ps.hour, direction: Math.round(/** @type {number} */ (dirIn)) % 360, kt: /** @type {number} */ (ktIn), text: atisText.trim(), at: heardAt(parsed?.time ?? null) };
	}
	/**
	 * When the wind was heard, ms: the broadcast's own time (ATIS "time 0645" is UTC) on the day of
	 * the hour shown, a day earlier if that would be after this hour; without a time, the start of
	 * the hour shown.
	 * @param {string | null} hhmm
	 */
	function heardAt(hhmm) {
		const start = Date.parse(episode.hours[ps.hour].t);
		if (!hhmm) return start;
		const day = new Date(start).toISOString().slice(0, 10);
		const t = Date.parse(`${day}T${hhmm.slice(0, 2)}:${hhmm.slice(2, 4)}:00Z`);
		if (!Number.isFinite(t)) return start;
		return t > start + 3600e3 ? t - 86400e3 : t;
	}
	function clearHeard() {
		ps.heard = null;
		silentCount = null;
	}
</script>

<div class="blackout" class:on={ps.silentFrom !== null}>
	{#if ps.silentFrom === null}
		<button class="go" onclick={silenceNow}>⏻ Inputs go silent at this hour</button>
		<p class="small">Simulates the blackout: from this hour no station reading and no stored lid. The page warns for every plausible weather instead.</p>
	{:else}
		<div class="top">
			<b>Blackout</b> since {localTime(episode.hours[ps.silentFrom].t)}
			<button class="back" onclick={() => (ps.silentFrom = null)}>Inputs back</button>
		</div>
		{#if !blackout}
			<p class="small">This hour is before the inputs went silent: the real inputs are used. Move the clock on.</p>
		{:else}
			<ul class="know">
				<li>
					{#if blackout.heard}
						<span class="b heard">◉ heard</span>
						Wind {dir(blackout.heard.direction)}, {ps.heard.kt} kt ({blackout.heard.u10.toFixed(1)} m/s) from the ATIS, confirmed{blackout.heard.ageMin ? `, ${formatAge(blackout.heard.ageMin)} old` : ''}
						→ warn for <b>{blackout.desc.wind}</b>, {blackout.desc.speed}
					{:else}
						<span class="b {blackout.ageMin === 0 ? 'ok' : 'held'}">{blackout.ageMin === 0 ? '● measured' : '◐ held'}</span>
						Wind {blackout.last.calm ? 'calm' : dir(blackout.last.direction)}, {blackout.last.u10.toFixed(1)} m/s{blackout.ageMin ? `, ${formatAge(blackout.ageMin)} old` : ''}
						→ warn for <b>{blackout.desc.wind}</b>, {blackout.desc.speed}
					{/if}
				</li>
				<li>
					<span class="b {blackout.know.stability ? 'ok' : 'gone'}">{blackout.know.stability ? '● measured' : '○ unknown'}</span>
					Class → <b>{blackout.desc.classes}</b>{blackout.know.stability ? '' : ' (possible at this hour of day)'}
				</li>
				<li>
					<span class="b gone">○ unknown</span>
					Lid → <b>{blackout.desc.lid}</b>
				</li>
			</ul>
			<details class="atis" open={!ps.heard}>
				<summary>{ps.heard ? `Heard wind in use (since ${localTime(episode.hours[ps.heard.hour].t)})` : 'Heard a wind on the radio? (ATIS)'}</summary>
				<textarea rows="3" bind:value={atisText} placeholder="Paste the ATIS transcript, e.g. … wind 270 degrees, 4 knots …"></textarea>
				<div class="row">
					<button onclick={readAtis} disabled={!atisText.trim()}>Read wind</button>
					<label>from <input type="number" min="0" max="360" step="10" bind:value={dirIn} />°</label>
					<label><input type="number" min="0" max="60" step="1" bind:value={ktIn} /> kt</label>
				</div>
				{#if parsed && parsed.dirDeg === null}
					<p class="small warn">
						{parsed.calm ? 'Calm heard: no direction, the cone stays open.' : parsed.variable ? 'Variable wind heard: no direction, the cone stays open.' : 'No wind found in the text. Type it, or the page keeps the held reading.'}
					</p>
				{:else if parsed}
					<p class="small">Read: “{parsed.heard}”. Check it against what you heard, then confirm.</p>
				{/if}
				<div class="row">
					<button class="confirm" onclick={confirmHeard} disabled={!entryOk}>I heard this: use it</button>
					{#if ps.heard}<button onclick={clearHeard}>Forget heard wind</button>{/if}
				</div>
				<p class="small">
					A heard wind is a 2-minute mean in whole knots and tens of degrees (magnetic, about 2° off true; not corrected). The page warns for ±20° and ±1 m/s around it (assumed),
					widening again as it gets older. The class and lid stay unknown.
				</p>
			</details>
			{#if !result}
				<div class="progress" role="progressbar" aria-valuenow={Math.round(progress * 100)} aria-valuemin="0" aria-valuemax="100">
					<i style:width={`${progress * 100}%`}></i>
					<span>{blackout.desc.members} plausible weathers: {Math.round(progress * 100)}%</span>
				</div>
			{:else}
				<p class="sum">
					<b>{fmt(result.sites.length)}</b> of {fmt(dataset.sites.length)} sites at or above {ps.level} µg/m³ in at least one of {fmt(result.n)} plausible weathers:
					{Object.entries(result.byType)
						.map(([t, k]) => `${k} ${(SITE_TYPES[t]?.plural ?? t).toLowerCase()}`)
						.join(', ')}.
				</p>
				{#if ps.heard && silentCount !== null}
					<p class="shrink">Heard wind: <b>{fmt(silentCount)} → {fmt(result.sites.length)}</b> sites.</p>
				{/if}
				{#if result.missed !== null && !episode.forecast}
					<p class="check" class:bad={result.missed > 0}>
						Check against the replay's real inputs (not known in a real blackout): they warn {fmt(truthWarned.length)} sites;
						{result.missed === 0 ? 'all are in the blackout list.' : `${result.missed} are missing from the blackout list.`}
					</p>
				{/if}
				<ol class="list">
					{#each result.sites.slice(0, 8) as s (s.k)}
						<li>
							<i style:background={SITE_TYPES[s.type]?.color ?? '#888'}></i>
							<span class="name">{s.name}</span>
							<small>{SITE_TYPES[s.type]?.label ?? s.type} · {pct(s.share)} of the {result.weighted ? 'weighted ' : ''}weathers</small>
						</li>
					{/each}
				</ol>
				<p class="small">Call order: by the share of plausible weathers that reach the site, then by the highest value.
					{#if result.weighted}With a heard wind the weathers are weighted by how far their direction is from the heard one (a triangle falling to 0 at 30°: <b>assumed</b>, not measured); the list itself still holds every site any of them reaches.{/if} The map shows the highest value of all of them; the residents count on the right is for that map too. The weather row above is the replay's, shown for checking.</p>
			{/if}
		{/if}
	{/if}
</div>

<style>
	.blackout {
		margin: 0.5rem 0;
		padding: 0.4rem 0.5rem;
		border: 1px solid #ccc;
		border-radius: 5px;
		font-size: 0.78rem;
	}
	.blackout.on {
		border-color: #17324a;
		background: #f2f4f7;
	}
	.go,
	.back {
		padding: 0.25rem 0.55rem;
		border: 1px solid #17324a;
		border-radius: 4px;
		background: #17324a;
		color: #fff;
		font: inherit;
		cursor: pointer;
	}
	.back {
		background: #fff;
		color: #17324a;
		float: right;
		padding: 0.05rem 0.4rem;
	}
	.top {
		margin-bottom: 0.25rem;
	}
	.small {
		margin: 0.3rem 0 0;
		color: #555;
	}
	.know {
		margin: 0.2rem 0;
		padding: 0;
		list-style: none;
	}
	.know li {
		margin: 0.15rem 0;
	}
	.b {
		display: inline-block;
		min-width: 5.6rem;
		padding: 0 0.3rem;
		border-radius: 3px;
		color: #fff;
		font-size: 0.7rem;
		font-weight: 700;
	}
	.b.ok {
		background: #2e7d32;
	}
	.b.held {
		background: #b26a00;
	}
	.b.gone {
		background: #b3261e;
	}
	.b.heard {
		background: #1565c0;
	}
	.atis {
		margin: 0.3rem 0;
		padding: 0.2rem 0.3rem;
		border: 1px solid #c5d3e3;
		border-radius: 4px;
		background: #fff;
	}
	.atis summary {
		cursor: pointer;
		font-weight: 600;
		color: #1565c0;
	}
	.atis textarea {
		box-sizing: border-box;
		width: 100%;
		margin-top: 0.25rem;
		font: inherit;
	}
	.atis .row {
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
		align-items: center;
		margin-top: 0.25rem;
	}
	.atis input {
		width: 3.6rem;
		font: inherit;
	}
	.atis button {
		font: inherit;
		cursor: pointer;
	}
	.atis .confirm {
		border: 1px solid #1565c0;
		border-radius: 4px;
		background: #1565c0;
		color: #fff;
	}
	.atis .confirm:disabled {
		opacity: 0.5;
	}
	.warn {
		color: #b3261e;
	}
	.shrink {
		margin: 0.3rem 0;
		padding: 0.25rem 0.4rem;
		border-radius: 4px;
		background: #e3f0fc;
		color: #0d3c6e;
	}
	.sum {
		margin: 0.3rem 0;
	}
	.check {
		margin: 0.3rem 0;
		padding: 0.25rem 0.4rem;
		border-radius: 4px;
		background: #e8f5e9;
		color: #1b5e20;
	}
	.check.bad {
		background: #fdecea;
		color: #b3261e;
	}
	.list {
		margin: 0.2rem 0;
		padding-left: 1.2rem;
	}
	.list li {
		margin: 0.1rem 0;
	}
	.list i {
		display: inline-block;
		width: 0.55rem;
		height: 0.55rem;
		margin-right: 0.25rem;
		border-radius: 50%;
	}
	.list small {
		color: #666;
	}
	.progress {
		position: relative;
		height: 1.2rem;
		margin: 0.3rem 0;
		background: #e6e6e6;
		border-radius: 3px;
		overflow: hidden;
	}
	.progress i {
		position: absolute;
		inset: 0 auto 0 0;
		background: #8fa3b8;
	}
	.progress span {
		position: relative;
		padding-left: 0.3rem;
		font-size: 0.72rem;
	}
</style>
