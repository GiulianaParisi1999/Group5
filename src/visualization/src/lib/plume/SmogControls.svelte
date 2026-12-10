<script>
	import { STABILITY, mixingHeight } from './gaussian.js';
	import { STAGNANT, isStagnant, localTime, metOf } from './episode.js';
	import { concColor } from './regional.js';

	// Left panel of the smog episode: the clock and the hour's weather, the timeline of people
	// above the level (before and after the action), pollutant and level, and the action with
	// its impact over the whole episode.
	let { ps, dataset, episode, before, after, children } = $props();
	let open = $state(true);

	const n = episode.hours.length;
	let hour = $derived(episode.hours[ps.hour]);
	let lid = $derived(mixingHeight(metOf(hour)));
	let stagnant = $derived(isStagnant(hour));
	// Blackout (BlackoutPanel): from ps.silentFrom on, the room does not know the hour's weather.
	let blackoutOn = $derived(ps.silentFrom !== null && ps.silentFrom !== undefined && ps.hour >= ps.silentFrom);
	const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
	const fmt = (/** @type {number} */ x) => Math.round(x).toLocaleString('en-GB');
	const compact = new Intl.NumberFormat('en-GB', { notation: 'compact', maximumFractionDigits: 1 });
	const pct = (/** @type {number} */ a, /** @type {number} */ b) => (b > 0 ? `${Math.round((1 - a / b) * 100)}%` : '–');

	const LEVELS = [0.1, 0.2, 0.5, 1, 2, 5, 10];
	let levelIndex = $state(5); // 5 µg/m³
	$effect(() => {
		ps.level = LEVELS[levelIndex];
	});
	const SCALE = `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1].map((t) => `rgb(${concColor(t).join(',')})`).join(', ')})`;

	/** Emission per sector, t/year, for the chosen pollutant. */
	let totals = $derived.by(() => {
		/** @type {Record<string, number>} */
		const t = {};
		for (const s of dataset.sources) t[s.sector] = (t[s.sector] ?? 0) + (s.emissions[ps.pollutant] ?? 0) / 1000;
		return t;
	});
	const tons = (/** @type {number} */ t) => (t >= 10 ? fmt(t) : (t ?? 0).toFixed(1));

	// Timeline: residents above the level per hour, before (pale) and after the action (deep).
	const W = 300;
	const H = 84;
	const bw = W / n;
	let peak = $derived(before ? Math.max(1, ...before.perHour.map((/** @type {any} */ p) => p.exposed)) : 1);
	const y = (/** @type {number} */ v) => H - 14 - (v / peak) * (H - 20);
	// Local midnights, for the day labels.
	const days = episode.hours
		.filter((/** @type {any} */ h) => localTime(h.t).endsWith('00:00'))
		.map((/** @type {any} */ h) => ({ k: h.k, label: localTime(h.t).split(',')[0] }));
	/** @param {MouseEvent} e */
	function pick(e) {
		const r = /** @type {SVGElement} */ (e.currentTarget).getBoundingClientRect();
		ps.hour = Math.min(n - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * n)));
	}
	const stagnantHours = episode.hours.filter(isStagnant).length;
	// Forecast: the first stagnant hour ahead, and the stagnant hours as runs (spells).
	const firstStagnant = episode.hours.find(isStagnant) ?? null;
	const spells = episode.hours.filter((/** @type {any} */ h, /** @type {number} */ k) => isStagnant(h) && (k === 0 || !isStagnant(episode.hours[k - 1]))).length;
</script>

<section class="panel">
	<button class="head" onclick={() => (open = !open)} aria-expanded={open}>
		Smog episode triage <span>{open ? '▾' : '▸'}</span>
	</button>

	{#if open}
		{#if episode.forecast}
			<p class="event">{episode.title} (Open-Meteo, fetched {localTime(episode.fetched)}), with today's (2024) industrial emissions over Rotterdam.</p>
			{#if firstStagnant}
				<button class="alert" onclick={() => (ps.hour = firstStagnant.k)}>
					⚠ <b>{stagnantHours} stagnant hour{stagnantHours === 1 ? '' : 's'}</b> ahead in {spells} spell{spells === 1 ? '' : 's'}, the first from <b>{localTime(firstStagnant.t)}</b>.
					Go there.
				</button>
			{:else}
				<p class="clear">No stagnant hours forecast: the wind or a high lid keeps the plumes mixing. No smog action needed.</p>
			{/if}
		{:else}
			<p class="event">{episode.title}, replayed with today's (2024) industrial emissions over Rotterdam.</p>
		{/if}

		<div class="clock">
			<b>{localTime(hour.t)}</b>
			{#if stagnant && !blackoutOn}<span class="badge">Stagnant</span>{/if}
		</div>
		{#if blackoutOn}
			<!-- Blackout round 4 (Mentors T and J): the replay's real wind, class and lid would give the
			     answer away next to the "unknown" badges below. The room does not know them. -->
			<div class="wx hidden">Weather: <b>not known to the room</b> (blackout). What the page still knows is below.</div>
		{:else}
		<div class="wx">
			<span>Wind <b>{hour.calm ? 'calm' : `${hour.direction}° ${COMPASS[Math.round(hour.direction / 45) % 8]}`}</b> {hour.u10.toFixed(1)} m/s</span>
			<span>Lid <b>{fmt(lid)} m</b>{hour.mix < lid ? ` (ERA5 ${hour.mix})` : ''}</span>
			<span title={STABILITY[/** @type {import('./gaussian.js').Stability} */ (hour.stability)].label}>Class <b>{hour.stability}</b></span>
		</div>
		{/if}

		{@render children?.()}

		<div class="time">
			<button class="play" onclick={() => (ps.stepping = !ps.stepping)} aria-label={ps.stepping ? 'Pause the episode' : 'Play the episode'}>{ps.stepping ? '❚❚' : '▶'}</button>
			<input type="range" min="0" max={n - 1} step="1" bind:value={ps.hour} aria-label="Hour of the episode" />
		</div>

		{#snippet timeline()}
			<svg class="timeline" viewBox="0 0 {W} {H}" role="img" aria-label="Residents above the level per hour" onclick={pick}>
				{#each episode.hours as h (h.k)}
					{#if isStagnant(h)}<rect x={h.k * bw} y="0" width={bw + 0.2} height={H - 14} fill="#f6e7d2" />{/if}
				{/each}
				{#each before.perHour as p, k (k)}
					<rect x={k * bw} y={y(p.exposed)} width={bw * 0.9} height={H - 14 - y(p.exposed)} fill="#bcaade" />
				{/each}
				{#if ps.share > 0}
					{#each after.perHour as p, k (k)}
						<rect x={k * bw} y={y(p.exposed)} width={bw * 0.9} height={H - 14 - y(p.exposed)} fill="#4e3496" />
					{/each}
				{/if}
				<line x1={(ps.hour + 0.5) * bw} x2={(ps.hour + 0.5) * bw} y1="0" y2={H - 14} stroke="#17324a" stroke-width="1.5" />
				{#each days as d (d.k)}
					<line x1={d.k * bw} x2={d.k * bw} y1={H - 14} y2={H - 10} stroke="#888" />
					<text x={d.k * bw + 2} y={H - 2} font-size="8" fill="#555">{d.label}</text>
				{/each}
				<text x="2" y="9" font-size="8" fill="#555">{compact.format(peak)} residents</text>
			</svg>
			<div class="key">
				<span><i style:background="#bcaade"></i>no action</span>
				<span><i style:background="#4e3496"></i>with action</span>
				<span><i style:background="#f6e7d2"></i>stagnant</span>
			</div>
		{/snippet}
		{#if before && after}
			{#if blackoutOn}
				<!-- Blackout round 5 (both mentors): the timeline is drawn from the replay's real weather, so
				     its peak and the stagnant shading would give the answer away. Folded while the blackout lasts. -->
				<details class="truth">
					<summary>Residents timeline: replay truth, not known to the room</summary>
					{@render timeline()}
				</details>
			{:else}
				{@render timeline()}
			{/if}
		{:else}
			<div class="progress" role="progressbar" aria-valuenow={Math.round(ps.progress * 100)} aria-valuemin="0" aria-valuemax="100">
				<i style:width={`${ps.progress * 100}%`}></i>
				<span>Working out {n} hours: {Math.round(ps.progress * 100)}%</span>
			</div>
		{/if}

		<div class="row two">
			<label>
				Pollutant
				<select bind:value={ps.pollutant}>
					{#each dataset.pollutants as p (p)}<option value={p}>{p}</option>{/each}
				</select>
			</label>
			<label>
				"Exposed" from <b>{LEVELS[levelIndex]} µg/m³</b>
				<input type="range" min="0" max={LEVELS.length - 1} step="1" bind:value={levelIndex} />
			</label>
		</div>
		<div class="legend">
			<div class="bar" style:background={SCALE}></div>
			<div class="ticks"><span>{+ps.scale[0].toPrecision(2)}</span><span>{LEVELS[levelIndex]}</span><span>{+ps.scale[1].toPrecision(2)} µg/m³</span></div>
		</div>

		<div class="action">
			<b>Action in stagnant hours</b>
			<p class="small">
				When the wind is at most {STAGNANT.wind} m/s and the lid at most {STAGNANT.mix} m ({stagnantHours} of {n} hours), cut
				<b>{Math.round(ps.share * 100)}%</b> of the emissions of:
			</p>
			<input type="range" min="0" max="1" step="0.1" bind:value={ps.share} aria-label="Share of emissions cut" />
			<div class="sectors">
				{#each dataset.sectors as s (s.id)}
					<label class:off={ps.sectors[s.id] === false}>
						<input type="checkbox" checked={!!ps.curtail[s.id]} onchange={(e) => (ps.curtail = { ...ps.curtail, [s.id]: e.currentTarget.checked })} />
						<i style:background={s.color}></i>
						{s.label}
						<small>{s.height} m · {tons(totals[s.id])} t</small>
					</label>
				{/each}
			</div>
			<div class="modes" role="radiogroup" aria-label="Map shows">
				<button class:active={!ps.after} role="radio" aria-checked={!ps.after} onclick={() => (ps.after = false)}>Map: no action</button>
				<button class:active={ps.after} role="radio" aria-checked={ps.after} onclick={() => (ps.after = true)}>Map: with action</button>
			</div>
		</div>

		{#if before && after}
			<table class="impact">
				<thead><tr><th>{episode.forecast ? `Next ${n} hours` : "Over the episode"}, above the level</th><th>No action</th><th>Action</th><th>Avoided</th></tr></thead>
				<tbody>
					<tr><td>Person-hours</td><td>{compact.format(before.personHours)}</td><td>{compact.format(after.personHours)}</td><td>{pct(after.personHours, before.personHours)}</td></tr>
					<tr><td>· children under 15</td><td>{compact.format(before.youngHours)}</td><td>{compact.format(after.youngHours)}</td><td>{pct(after.youngHours, before.youngHours)}</td></tr>
					<tr><td>· 65 and over</td><td>{compact.format(before.oldHours)}</td><td>{compact.format(after.oldHours)}</td><td>{pct(after.oldHours, before.oldHours)}</td></tr>
					<tr><td>Sensitive-site hours</td><td>{fmt(before.siteHoursAll)}</td><td>{fmt(after.siteHoursAll)}</td><td>{pct(after.siteHoursAll, before.siteHoursAll)}</td></tr>
				</tbody>
			</table>
		{/if}

		<p class="fake">
			Screening model of reported industrial stacks only, one steady plume per hour with that hour's wind and mixing height (ERA5, at least 100 m over the city). Plumes that rise
			above the lid do not reach the ground that hour; build-up from day to day, traffic, shipping and background are not modelled, nor is chemistry (NOx as emitted). Stack
			heights are assumed per sector, which decides whether a plume is above or below the lid. Not the air anyone breathes; a tool to rank who to warn and which sources to ask.
		</p>
		<details class="sources">
			<summary>Data</summary>
			<ul>
				{#each [...episode.attribution, ...dataset.attribution] as a (a.name)}
					<li><a href={a.url} target="_blank" rel="noreferrer">{a.name}</a> · {a.licence}</li>
				{/each}
			</ul>
		</details>
	{/if}
</section>

<style>
	.panel {
		position: absolute;
		top: 10px;
		left: 10px;
		z-index: 5;
		width: 330px;
		max-height: calc(100% - 80px);
		overflow-y: auto;
		padding: 0.5rem 0.7rem 0.7rem;
		background: rgba(255, 255, 255, 0.96);
		border-radius: 6px;
		box-shadow: 0 1px 6px rgba(0, 0, 0, 0.25);
		font-size: 0.85rem;
	}
	.head {
		display: flex;
		justify-content: space-between;
		width: 100%;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-weight: 700;
		cursor: pointer;
	}
	.alert {
		display: block;
		width: 100%;
		margin: 0.3rem 0;
		padding: 0.35rem 0.45rem;
		border: 1px solid #e0a040;
		border-radius: 5px;
		background: #fff4e0;
		color: #7a4a00;
		font: inherit;
		font-size: 0.78rem;
		text-align: left;
		cursor: pointer;
	}
	.clear {
		margin: 0.3rem 0;
		padding: 0.35rem 0.45rem;
		border-radius: 5px;
		background: #e8f5e9;
		color: #1b5e20;
		font-size: 0.78rem;
	}
	.event {
		margin: 0.25rem 0 0;
		color: #444;
		font-size: 0.78rem;
	}
	.clock {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-top: 0.5rem;
		font-size: 1.15rem;
	}
	.badge {
		padding: 0.05rem 0.4rem;
		border-radius: 3px;
		background: #a15c00;
		color: #fff;
		font-size: 0.72rem;
		font-weight: 700;
	}
	.wx.hidden {
		color: #b3261e;
	}
	.wx {
		display: flex;
		flex-wrap: wrap;
		gap: 0.15rem 0.8rem;
		font-size: 0.8rem;
		color: #333;
	}
	.time {
		display: flex;
		align-items: center;
		gap: 0.4rem;
		margin-top: 0.4rem;
	}
	.time input {
		flex: 1;
	}
	.play {
		width: 34px;
		height: 28px;
		border: 0;
		border-radius: 4px;
		background: #17324a;
		color: #fff;
		cursor: pointer;
	}
	.truth summary {
		cursor: pointer;
		font-size: 0.8em;
		color: #b3261e;
		margin: 0.3rem 0;
	}
	.timeline {
		display: block;
		width: 100%;
		height: auto;
		margin-top: 0.3rem;
		cursor: pointer;
	}
	.key {
		display: flex;
		gap: 0.7rem;
		font-size: 0.72rem;
		color: #555;
	}
	.key i,
	.sectors i {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 2px;
		margin-right: 0.25rem;
		vertical-align: -1px;
	}
	.progress {
		position: relative;
		margin-top: 0.5rem;
		height: 18px;
		background: #eee;
		border-radius: 3px;
		overflow: hidden;
		font-size: 0.72rem;
	}
	.progress i {
		position: absolute;
		inset: 0 auto 0 0;
		background: #a8b8d8;
	}
	.progress span {
		position: relative;
		padding-left: 0.4rem;
		line-height: 18px;
	}
	.row.two {
		display: grid;
		grid-template-columns: 5.5rem 1fr;
		gap: 0.6rem;
		margin-top: 0.6rem;
	}
	.row label {
		display: flex;
		flex-direction: column;
		gap: 0.1rem;
		font-size: 0.78rem;
	}
	.legend {
		margin-top: 0.3rem;
	}
	.bar {
		height: 8px;
		border-radius: 2px;
	}
	.ticks {
		display: flex;
		justify-content: space-between;
		font-size: 0.72rem;
		color: #555;
	}
	.action {
		margin-top: 0.6rem;
		padding: 0.45rem 0.5rem;
		border: 1px solid #d8cde9;
		border-radius: 5px;
		background: #faf8fd;
	}
	.action input[type='range'] {
		width: 100%;
	}
	.small {
		margin: 0.2rem 0 0;
		font-size: 0.76rem;
		color: #333;
	}
	.sectors {
		display: grid;
		gap: 0.05rem;
		margin-top: 0.2rem;
		font-size: 0.8rem;
	}
	.sectors label {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}
	.sectors label.off {
		opacity: 0.45;
	}
	.sectors small {
		margin-left: auto;
		color: #666;
		white-space: nowrap;
	}
	.modes {
		display: flex;
		gap: 0.25rem;
		margin-top: 0.4rem;
	}
	.modes button {
		flex: 1;
		padding: 0.2rem 0.3rem;
		border: 1px solid #4e3496;
		border-radius: 4px;
		background: #fff;
		color: #4e3496;
		cursor: pointer;
		font-size: 0.76rem;
	}
	.modes button.active {
		background: #4e3496;
		color: #fff;
	}
	.impact {
		width: 100%;
		margin-top: 0.5rem;
		border-collapse: collapse;
		font-size: 0.78rem;
	}
	.impact th {
		font-weight: 600;
		text-align: right;
		color: #555;
		border-bottom: 1px solid #ccc;
		padding: 0.15rem 0.2rem;
	}
	.impact th:first-child,
	.impact td:first-child {
		text-align: left;
		padding-left: 0;
	}
	.impact td {
		text-align: right;
		padding: 0.15rem 0.2rem;
		font-variant-numeric: tabular-nums;
	}
	.impact td:last-child {
		font-weight: 700;
		color: #4e3496;
	}
	.fake {
		margin: 0.6rem 0 0;
		padding: 0.35rem 0.45rem;
		background: #fff3e0;
		color: #a15c00;
		border-radius: 4px;
		font-size: 0.74rem;
	}
	.sources {
		margin-top: 0.4rem;
		font-size: 0.75rem;
	}
	.sources ul {
		margin: 0.2rem 0 0;
		padding-left: 1.1rem;
	}
</style>
