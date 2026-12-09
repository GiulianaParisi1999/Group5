<script>
	import { STABILITY } from './gaussian.js';
	import { SITE_TYPES, concColor } from './regional.js';

	// Floats over the map: weather, pollutant and sector controls, the exposure summary and the
	// sites with the highest modelled contribution.
	let { ps, dataset } = $props();
	let open = $state(true);

	const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
	let compass = $derived(COMPASS[Math.round(ps.direction / 45) % 8]);
	const fmt = (/** @type {number} */ n) => Math.round(n).toLocaleString('en-GB');
	const conc = (/** @type {number} */ c) => (c >= 10 ? c.toFixed(0) : c >= 1 ? c.toFixed(1) : c.toFixed(2));

	/** Total emission per sector, tonnes/year, for the chosen pollutant. */
	let totals = $derived.by(() => {
		/** @type {Record<string, number>} */
		const t = {};
		for (const s of dataset.sources) t[s.sector] = (t[s.sector] ?? 0) + (s.emissions[ps.pollutant] ?? 0) / 1000;
		return t;
	});
	const LEVELS = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];
	let levelIndex = $state(6);
	$effect(() => {
		ps.level = LEVELS[levelIndex];
	});
	const SCALE = `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1].map((t) => `rgb(${concColor(t).join(',')})`).join(', ')})`;
	let r = $derived(ps.result);
</script>

<section class="panel">
	<button class="head" onclick={() => (open = !open)} aria-expanded={open}>
		Industrial plumes <span>{open ? '▾' : '▸'}</span>
	</button>

	{#if open}
		<label class="row">
			<span>Pollutant</span>
			<select bind:value={ps.pollutant}>
				{#each dataset.pollutants as p (p)}<option value={p}>{p}</option>{/each}
			</select>
		</label>
		<label class="row">
			<span>Wind from <b>{ps.direction}° {compass}</b></span>
			<input type="range" min="0" max="355" step="5" bind:value={ps.direction} />
		</label>
		<label class="row">
			<span>Speed at 10 m <b>{ps.speed.toFixed(1)} m/s</b></span>
			<input type="range" min="1" max="15" step="0.5" bind:value={ps.speed} />
		</label>
		<label class="row">
			<span>Atmosphere</span>
			<select bind:value={ps.stability}>
				{#each Object.entries(STABILITY) as [k, s] (k)}<option value={k}>{s.label}</option>{/each}
			</select>
		</label>

		<div class="sectors">
			{#each dataset.sectors as s (s.id)}
				<label>
					<input type="checkbox" checked={ps.sectors[s.id] !== false} onchange={(e) => (ps.sectors = { ...ps.sectors, [s.id]: e.currentTarget.checked })} />
					<i style:background={s.color}></i>
					{s.label}
					<small>{totals[s.id] >= 10 ? fmt(totals[s.id]) : (totals[s.id] ?? 0).toFixed(1)} t</small>
				</label>
			{/each}
		</div>

		<div class="row two">
			<button class="play" onclick={() => (ps.playing = !ps.playing)}>{ps.playing ? '❚❚ Pause' : '▶ Play'}</button>
			<label class="check"><input type="checkbox" bind:checked={ps.sites} /> Show sensitive sites</label>
		</div>

		<label class="row">
			<span>"Exposed" from <b>{LEVELS[levelIndex]} µg/m³</b></span>
			<input type="range" min="0" max={LEVELS.length - 1} step="1" bind:value={levelIndex} />
		</label>
		<div class="legend">
			<div class="bar" style:background={SCALE}></div>
			<div class="ticks"><span>{LEVELS[levelIndex] / 1000}</span><span>{LEVELS[levelIndex]}</span><span>{LEVELS[levelIndex] * 10} µg/m³</span></div>
		</div>

		{#if r}
			<div class="result">
				<p>
					Highest ground level: <b>{conc(r.max)} µg/m³</b> {ps.pollutant}
				</p>
				<table>
					<tbody>
						<tr><td>Residents ≥ level</td><td>{fmt(r.people.exposed)}</td><td class="of">of {fmt(r.people.total)}</td></tr>
						<tr><td>· under 15</td><td>{fmt(r.people.exposedYoung)}</td><td class="of">of {fmt(r.people.young)}</td></tr>
						<tr><td>· 65 and over</td><td>{fmt(r.people.exposedOld)}</td><td class="of">of {fmt(r.people.old)}</td></tr>
						{#each Object.entries(r.byType) as [type, n] (type)}
							<tr><td><i class="dot" style:background={SITE_TYPES[type]?.color}></i>{SITE_TYPES[type]?.plural ?? type} ≥ level</td><td>{n.exposed}</td><td class="of">of {n.all}</td></tr>
						{/each}
					</tbody>
				</table>
				{#if r.ranked.length}
					<details>
						<summary>Sites with the highest contribution</summary>
						<ol>
							{#each r.ranked.slice(0, 10) as s (s.k)}
								<li><i class="dot" style:background={SITE_TYPES[s.type]?.color}></i>{s.name} <small>{conc(s.c)} µg/m³</small></li>
							{/each}
						</ol>
					</details>
				{/if}
			</div>
		{/if}

		<p class="fake">
			Screening model of reported industrial stacks only: one steady wind, flat terrain, no chemistry (NOx as emitted), stack heights assumed per sector. Traffic, shipping and
			background are not included, so this is not the air quality anyone breathes. Counts cover the dashed area only; CBS hides small counts, so the totals are low, and OSM lists
			only some care homes.
		</p>
		<details class="sources">
			<summary>Data</summary>
			<ul>
				{#each dataset.attribution as a (a.name)}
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
		width: 270px;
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
	.row {
		display: block;
		margin-top: 0.5rem;
	}
	.row span {
		display: flex;
		justify-content: space-between;
	}
	.row input[type='range'],
	.row select {
		width: 100%;
	}
	.row.two {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	.sectors {
		margin-top: 0.5rem;
		display: grid;
		gap: 0.1rem;
	}
	.sectors label {
		display: flex;
		align-items: center;
		gap: 0.3rem;
	}
	.sectors i,
	.dot {
		display: inline-block;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		margin-right: 0.25rem;
	}
	.sectors small {
		margin-left: auto;
		color: #666;
	}
	.play {
		padding: 0.25rem 0.6rem;
		border: 0;
		border-radius: 4px;
		background: #17324a;
		color: #fff;
		cursor: pointer;
	}
	.check {
		display: flex;
		align-items: center;
		gap: 0.3rem;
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
	.result {
		margin-top: 0.5rem;
		padding-top: 0.4rem;
		border-top: 1px solid #ddd;
	}
	.result p {
		margin: 0 0 0.3rem;
	}
	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.8rem;
	}
	td:nth-child(2) {
		text-align: right;
		font-weight: 600;
	}
	td.of {
		color: #777;
		padding-left: 0.3rem;
	}
	ol {
		margin: 0.3rem 0 0;
		padding-left: 1.3rem;
		font-size: 0.78rem;
	}
	ol small {
		color: #666;
	}
	.fake {
		margin: 0.6rem 0 0;
		padding: 0.35rem 0.45rem;
		background: #fff3e0;
		color: #a15c00;
		border-radius: 4px;
		font-size: 0.75rem;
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
