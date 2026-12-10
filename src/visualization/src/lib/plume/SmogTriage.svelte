<script>
	import { MEASURED_AS, correlation, localTime, rankCorrelation } from './episode.js';
	import { SITE_TYPES } from './regional.js';

	// Right panel of the smog episode: who to warn first (sensitive sites by hours above the
	// level, with when it starts), the situation this hour, and a check of the model against
	// what the Luchtmeetnet stations measured.
	let { ps, dataset, episode, before, samples, traced } = $props();
	let open = $state(true);
	// Blackout round 4 (Mentor T): in a blackout this whole column is the replay's truth (the real
	// wind, class and lid), which the room does not have. Labelled so, folded while it lasts and unfolded after.
	let blackoutOn = $derived(ps.silentFrom !== null && ps.silentFrom !== undefined && ps.hour >= ps.silentFrom);
	$effect(() => {
		open = !blackoutOn;
	});

	const n = episode.hours.length;
	const fmt = (/** @type {number} */ x) => Math.round(x).toLocaleString('en-GB');
	const conc = (/** @type {number} */ c) => (c >= 10 ? c.toFixed(0) : c >= 1 ? c.toFixed(1) : c.toFixed(2));

	/** Sites ranked by hours above the level, then by peak. */
	let triage = $derived.by(() => {
		if (!before) return [];
		const out = [];
		for (let i = 0; i < dataset.sites.length; i++) {
			const h = before.siteHours[i];
			if (h > 0) out.push({ ...dataset.sites[i], hours: h, peak: before.sitePeak[i], first: before.siteFirst[i] });
		}
		return out.sort((a, b) => b.hours - a.hours || b.peak - a.peak);
	});
	/** Sites above the level at least once, per type. */
	let warned = $derived.by(() => {
		/** @type {Record<string, number>} */
		const t = {};
		for (const s of triage) t[s.type] = (t[s.type] ?? 0) + 1;
		return t;
	});

	// Model against measurements: the modelled pollutant at each station, hour by hour, compared
	// with the measured species that it is part of.
	let species = $derived(MEASURED_AS[ps.pollutant] ?? null);
	let check = $derived.by(() => {
		if (!samples || !species) return null;
		const measured = episode.measured[species] ?? {};
		const ns = episode.stations.length;
		const rows = [];
		for (let i = 0; i < ns; i++) {
			const st = episode.stations[i];
			const m = measured[st.id];
			if (!m) continue;
			const model = Array.from({ length: n }, (_, k) => samples.sta[0][k * ns + i] + samples.sta[1][k * ns + i]);
			const vals = m.filter((/** @type {number | null} */ v) => v !== null);
			rows.push({
				id: st.id,
				name: st.name.replace(/^Rotterdam-/, ''),
				measured: vals.reduce((/** @type {number} */ a, /** @type {number} */ b) => a + b, 0) / (vals.length || 1),
				model: model.reduce((a, b) => a + b, 0) / n,
				r: correlation(model, m)
			});
		}
		const rho = rankCorrelation(
			rows.map((r) => r.measured),
			rows.map((r) => r.model)
		);
		return { rows, rho };
	});
</script>

<section class="panel">
	<button class="head" onclick={() => (open = !open)} aria-expanded={open}>
		{blackoutOn ? 'Replay truth: not known to the room' : 'Who to warn first'} <span>{open ? '▾' : '▸'}</span>
	</button>
	{#if blackoutOn}
		<p class="truth">Everything in this column uses the replay's real weather, which nobody in the room has during the blackout. Shown only for checking.</p>
	{/if}

	{#if open}
		{#if ps.result}
			<p class="now">
				<b>{localTime(episode.hours[ps.hour].t)}</b>: {fmt(ps.result.people.exposed)} residents above {ps.level} µg/m³, of them {fmt(ps.result.people.exposedYoung)} children
				and {fmt(ps.result.people.exposedOld)} over 65.
			</p>
		{/if}

		{#if before}
			<p class="small">
				{episode.forecast ? `In the next ${n} hours` : "Over the episode"}, {triage.length} of {dataset.sites.length} sites are above the level at least once:
				{Object.entries(warned)
					.map(([t, k]) => `${k} ${(SITE_TYPES[t]?.plural ?? t).toLowerCase()}`)
					.join(', ')}. Ranked by hours above, {ps.pollutant}, no action:
			</p>
			<ol class="list">
				{#each triage.slice(0, 12) as s (s.k)}
					<li>
						<button onclick={() => (ps.hour = Math.max(0, s.first))} title="Go to the first hour above the level">
							<i class="dot" style:background={SITE_TYPES[s.type]?.color}></i>
							<span class="name">{s.name}</span>
							<small>{s.hours} h · peak {conc(s.peak)} · from {localTime(episode.hours[s.first].t)}</small>
						</button>
					</li>
				{/each}
			</ol>
		{:else}
			<p class="small">Working out the episode…</p>
		{/if}

		{#if episode.forecast}
			<h3>Trace a station</h3>
			<p class="small">A forecast has no measurements yet. Pick a station to see which facilities its air would come from in this hour.</p>
			<p class="stations">
				{#each episode.stations as st (st.id)}
					<button class="st" class:on={ps.trace === st.id} onclick={() => (ps.trace = ps.trace === st.id ? null : st.id)}>{st.name.replace(/^Rotterdam-/, '')}</button>
				{/each}
			</p>
			{@render traceBox()}
		{:else}
		<h3>Check against measurements</h3>
		{#if !species}
			<p class="small">{ps.pollutant} is not measured at the stations in the area. Choose SO2 (the industrial tracer), NOx or PM10.</p>
		{:else if check}
			<table>
				<thead><tr><th>Station</th><th>Measured {species}</th><th>Model {ps.pollutant}</th><th>r hourly</th></tr></thead>
				<tbody>
					{#each check.rows as r (r.name)}
						<tr class:on={ps.trace === r.id}><td><button class="st" onclick={() => (ps.trace = ps.trace === r.id ? null : r.id)} title="Trace this station back to its sources">{r.name}</button></td><td>{r.measured.toFixed(1)}</td><td>{conc(r.model)}</td><td>{Number.isFinite(r.r) ? r.r.toFixed(2) : '–'}</td></tr>
					{/each}
				</tbody>
			</table>
			{@render traceBox()}
			<p class="small">
				Episode means in µg/m³. Ranking the stations by mean: Spearman ρ = <b>{Number.isFinite(check.rho) ? check.rho.toFixed(2) : '–'}</b> ({check.rows.length} stations).
				{#if species === 'SO2'}
					SO₂ comes almost only from industry and ships, so this is the fairest test: the model says which places industry hits most, not the hour.
				{:else}
					Measured {species} is mostly traffic and background, which this model leaves out.
				{/if}
				Hourly timing at a point is not reproduced (r near 0): one airport wind for the whole region misses narrow plumes by a few hundred metres. Measured values are 2017,
				emissions 2024.
			</p>
			{#if species === 'SO2'}
				<p class="spike">
					Measured: at Geulhaven, SO₂ reached <b>326 µg/m³</b> at 13:00 on Sat 21 Jan, close to the EU hourly limit of 350, while the morning lid lifted to about 335 m. Plumes
					trapped aloft were mixed down to the ground: the mechanism this page models, but the hour's single wind puts the Pernis plume about 40° off.
					<button
						class="go"
						onclick={() => {
							ps.trace = 'NL01484';
							ps.hour = 36;
						}}>Trace that spike</button
					>
				</p>
			{/if}
		{/if}
		{/if}
	{/if}
</section>

{#snippet traceBox()}
	{#if traced}
		<div class="trace">
			<div class="trace-head">
				<b>Trace: {traced.station.name.replace(/^Rotterdam-/, '')}, {localTime(traced.hour.t)}</b>
				<button class="x" onclick={() => (ps.trace = null)} aria-label="Close the trace">×</button>
			</div>
			{#if traced.measured !== null}
				<p class="small">
					Measured {traced.species} <b>{traced.measured.toFixed(0)} µg/m³</b>; episode median {traced.background.toFixed(0)}: <b
						>{Math.max(0, traced.measured - traced.background).toFixed(0)} µg/m³</b
					> above it to explain.
				</p>
			{:else}
				<p class="small">{episode.forecast ? 'Forecast: nothing measured yet.' : 'No measurement this hour.'}</p>
			{/if}
			{#if traced.peakHour >= 0 && traced.peakHour !== ps.hour}
				<button class="go" onclick={() => (ps.hour = traced.peakHour)}>Go to its highest hour ({localTime(episode.hours[traced.peakHour].t)})</button>
			{/if}
			{#if traced.ranked.length}
				<ol class="ranked">
					{#each traced.ranked as s, k (s.id)}
						<li>
							<i class="dot" style:background={dataset.sectorById[s.sector].css}></i>
							<span>{s.name}</span>
							<small
								>{dataset.sectorById[s.sector].label} · {s.km.toFixed(1)} km at {Math.round(s.bearing)}° · could add <b>{conc(s.best)}</b> µg/m³ {s.offset === 0
									? `with the ${episode.forecast ? 'forecast' : 'measured'} wind`
									: `if the wind were ${Math.abs(s.offset)}° ${s.offset > 0 ? 'clockwise' : 'anticlockwise'}`}{k === 0 && traced.ranked[1] && s.best > 5 * traced.ranked[1].best
									? `, ${Math.round(s.best / traced.ranked[1].best)}× the next`
									: ''}</small
							>
						</li>
					{/each}
				</ol>
				{#if traced.measured !== null && traced.measured - traced.background > 0}
					{@const share = traced.ranked[0].best / (traced.measured - traced.background)}
					<p class="small">
						The first could explain about <b>{share >= 0.995 ? 'all' : `${Math.max(1, Math.round(share * 100))}%`}</b> of the excess{share < 0.05
							? ': too little to be the cause. Look at traffic, ships or background first.'
							: '. Emissions are yearly averages, so a burst (a flare, a start-up) is not in them.'}
					</p>
				{/if}
			{:else}
				<p class="small">No listed facility reaches the station this hour within ±{traced.cone}° of the {episode.forecast ? 'forecast' : 'measured'} wind: the excess is local, traffic, ships or background.</p>
			{/if}
			<p class="note">
				Inspection trigger, not attribution: each facility's plume is tried for winds within ±{traced.cone}°{traced.hour.calm ? ' (calm hour: all directions)' : ''} of the {episode.forecast ? 'forecast' : 'airport'}
				wind, with yearly-average emissions (2024) and assumed stack heights. It ranks whom to ask first.
			</p>
		</div>
	{:else}
		<p class="small hint">Click a station to trace what it measured this hour back to the facilities upwind.</p>
	{/if}
{/snippet}

<style>
	.panel {
		position: absolute;
		top: 10px;
		right: 52px;
		z-index: 5;
		width: 300px;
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
	.now {
		margin: 0.4rem 0 0;
	}
	.small {
		margin: 0.35rem 0 0;
		font-size: 0.76rem;
		color: #333;
	}
	.list {
		margin: 0.3rem 0 0;
		padding-left: 1.3rem;
		font-size: 0.8rem;
	}
	.list li {
		margin-bottom: 0.15rem;
	}
	.list button {
		display: block;
		width: 100%;
		padding: 0.1rem 0;
		border: 0;
		background: none;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
	.list button:hover .name {
		text-decoration: underline;
	}
	.list small {
		display: block;
		color: #666;
		font-size: 0.72rem;
	}
	.dot {
		display: inline-block;
		width: 9px;
		height: 9px;
		border-radius: 50%;
		margin-right: 0.25rem;
	}
	h3 {
		margin: 0.7rem 0 0;
		font-size: 0.85rem;
	}
	table {
		width: 100%;
		margin-top: 0.3rem;
		border-collapse: collapse;
		font-size: 0.76rem;
	}
	th {
		font-weight: 600;
		color: #555;
		text-align: right;
		border-bottom: 1px solid #ccc;
		padding: 0.1rem 0.2rem;
	}
	td {
		text-align: right;
		padding: 0.1rem 0.2rem;
		font-variant-numeric: tabular-nums;
	}
	th:first-child,
	td:first-child {
		text-align: left;
		padding-left: 0;
	}
	.st {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		color: #c2185b;
		text-decoration: underline dotted;
		cursor: pointer;
		text-align: left;
	}
	tr.on td {
		background: #fde7ef;
	}
	.stations {
		display: flex;
		flex-wrap: wrap;
		gap: 0.2rem 0.6rem;
		margin: 0.2rem 0;
		font-size: 0.76rem;
	}
	.st.on {
		font-weight: 700;
	}
	.trace {
		margin-top: 0.45rem;
		padding: 0.4rem 0.45rem;
		border: 1px solid #f3b6cb;
		border-radius: 5px;
		background: #fff8fa;
	}
	.trace-head {
		display: flex;
		justify-content: space-between;
		align-items: center;
		gap: 0.4rem;
		font-size: 0.8rem;
	}
	.x {
		border: 0;
		background: none;
		font-size: 1.1rem;
		line-height: 1;
		cursor: pointer;
	}
	.go {
		display: block;
		margin-top: 0.3rem;
		padding: 0.2rem 0.45rem;
		border: 1px solid #c2185b;
		border-radius: 4px;
		background: #fff;
		color: #c2185b;
		font-size: 0.74rem;
		cursor: pointer;
	}
	.ranked {
		margin: 0.35rem 0 0;
		padding-left: 1.2rem;
		font-size: 0.78rem;
	}
	.ranked li {
		margin-bottom: 0.2rem;
	}
	.ranked small {
		display: block;
		color: #555;
		font-size: 0.71rem;
	}
	.note {
		margin: 0.35rem 0 0;
		font-size: 0.7rem;
		color: #a15c00;
	}
	.hint {
		color: #c2185b;
	}
	.spike {
		margin: 0.45rem 0 0;
		padding: 0.35rem 0.45rem;
		background: #eef2fb;
		border-radius: 4px;
		font-size: 0.75rem;
	}
	.truth {
		margin: 0.3rem 0 0;
		padding: 0.25rem 0.4rem;
		border-radius: 4px;
		background: #fdecea;
		color: #b3261e;
		font-size: 0.75rem;
	}
</style>
