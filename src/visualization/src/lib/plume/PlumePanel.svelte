<script>
	import MapPanel from '../MapPanel.svelte';
	import DataSourcePanel from '../DataSourcePanel.svelte';
	import { STABILITY } from './gaussian.js';
	import { SITE_TYPES, concColor } from './regional.js';
	import { THERMAL_COLORS, thermalReference } from './thermal-wind.js';
	import { observedTime } from '../data-source.js';

	// Floats over the map: weather, pollutant and sector controls, the exposure summary and the
	// sites with the highest modelled contribution.
	let { ps, dataset, thermal = null, thermalStatus = '', retryThermal = () => {}, ondata = (data) => {} } = $props();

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

<MapPanel title="Industrial plume screening" eyebrow="ROTTERDAM &amp; RIJNMOND">
	<div class="thermal">
		<label class="check"><input type="checkbox" bind:checked={ps.thermal} /> Warm and cool airflow</label>
		{#if ps.thermal}
			{#if thermal}
				<div class="thermal-key" aria-label="Airflow temperature legend">
					<span><i class="dot" style:background={THERMAL_COLORS.cool}></i>Cooler</span>
					<span><i class="dot" style:background={THERMAL_COLORS.neutral}></i>Near median</span>
					<span><i class="dot" style:background={THERMAL_COLORS.warm}></i>Warmer</span>
				</div>
				<p>Particle colors are relative to the study area median of {thermalReference(thermal.samples).toFixed(1)} °C. Select a particle for its local forecast or scenario values.</p>
				<p>{thermal.source}{thermal.valid_at ? ` · ${observedTime(thermal.valid_at)} Amsterdam time · ${thermal.samples.length}/${thermal.expected_samples} forecast points` : ''}</p>
			{:else if thermalStatus}
				<p role="status">{thermalStatus}</p>
				{#if thermalStatus.includes('unavailable')}<button onclick={retryThermal}>Retry forecast</button>{/if}
			{/if}
		{/if}
	</div>
	<DataSourcePanel inventoryYear={dataset.emission_year} {ondata} />
	<div class="section-label">Model scenario</div>
	<label class="row">
		<span>Inventory pollutant</span>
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
		<button class="play" onclick={() => (ps.playing = !ps.playing)}>{ps.playing ? 'Pause particles' : 'Play particles'}</button>
		<label class="check"><input type="checkbox" bind:checked={ps.sites} /> Show sensitive sites</label>
	</div>

	<label class="row">
		<span>Screening level <b>{LEVELS[levelIndex]} µg/m³</b></span>
		<input type="range" min="0" max={LEVELS.length - 1} step="1" bind:value={levelIndex} />
	</label>
	<div class="legend">
		<div class="bar" style:background={SCALE}></div>
		<div class="ticks"><span>{LEVELS[levelIndex] / 1000}</span><span>{LEVELS[levelIndex]}</span><span>{LEVELS[levelIndex] * 10} µg/m³</span></div>
	</div>

	{#if r}
		<div class="result">
			<p>
				Peak modelled contribution: <b>{conc(r.max)} µg/m³</b> {ps.pollutant}
			</p>
			<table>
				<tbody>
					<tr><td>Residents above level</td><td>{fmt(r.people.exposed)}</td><td class="of">of {fmt(r.people.total)}</td></tr>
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
		<summary>Sources &amp; reporting year</summary>
		<ul>
			{#each dataset.attribution as a (a.name)}
				<li><a href={a.url} target="_blank" rel="noreferrer">{a.name}</a> · {a.licence}</li>
			{/each}
		</ul>
	</details>
</MapPanel>

<style>
    .thermal { padding: 8px 0 12px; border-bottom: 1px solid var(--line); }
    .thermal .check { font-weight: 650; min-height: 30px; }
    .thermal p { color: var(--muted); font-size: .75rem; line-height: 1.5; margin: 8px 0 0; }
    .thermal-key { display: flex; flex-wrap: wrap; gap: 6px 12px; margin-top: 8px; font-size: .75rem; }
    .row { display: block; margin-top: 16px; }
    .row span { display: flex; justify-content: space-between; gap: 10px; margin-bottom: 7px; }
    .row input[type='range'], .row select { width: 100%; }
    .row.two { display: flex; align-items: center; gap: 12px; margin: 20px 0; }
    .sectors { display: grid; gap: 4px; padding: 16px 0; margin-top: 14px; border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }
    .sectors label { display: flex; align-items: center; gap: 7px; min-height: 30px; cursor: pointer; }
    .sectors i, .dot { display: inline-block; height: 8px; width: 8px; flex-shrink: 0; border-radius: 50%; margin-right: 3px; }
    .sectors small { margin-left: auto; font-size: .6875rem; color: var(--muted); font-variant-numeric: tabular-nums; }
    .check { display: flex; align-items: center; gap: 5px; font-size: .75rem; cursor: pointer; }
    .legend { margin: 12px 0 22px; }
    .bar { height: 7px; border-radius: 2px; }
    .ticks { display: flex; justify-content: space-between; font-size: .6875rem; margin-top: 5px; color: var(--muted); }
    .result { border-top: 1px solid var(--line); padding-top: 16px; }
    .result p { font-size: .8125rem; line-height: 1.6; margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; font-size: .75rem; font-variant-numeric: tabular-nums; }
    td { padding: 7px 0; border-bottom: 1px solid var(--line); }
    td:nth-child(2) { text-align: right; font-weight: 650; }
    td.of { color: var(--muted); padding-left: 8px; text-align: right; }
    ol { padding-left: 20px; font-size: .75rem; line-height: 1.8; }
    ol small { color: var(--muted); }
    .fake { margin: 18px 0 0; padding: 12px; color: var(--warning-ink); background: var(--warning-bg); border-radius: 5px; font-size: .75rem; line-height: 1.55; }
    .sources { margin-top: 16px; font-size: .75rem; }
    .sources ul { padding-left: 18px; line-height: 1.8; }
</style>
