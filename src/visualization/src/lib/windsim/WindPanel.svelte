<script>
	import DataSourcePanel from '../DataSourcePanel.svelte';
	import { dataMode } from '../data-source.js';
	import { LAWSON, HEAT_RANGE, heatColor, plumeColor } from './overlays.js';

	let {
		ws,
		info = null,
		districts = [],
		weatherData = null,
		compliance = null,
		sitingResult = null,
		exposure = null,
		checkerError = '',
		onreset = () => {},
		ondata = (data) => {},
		onTestSitingCenter = () => {}
	} = $props();

	let live = $derived(ws.mode === 'live');
	let open = $state(true);
	const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
	let compass = $derived(COMPASS[Math.round(ws.direction / 45) % 8]);
	let timeLabel = $derived(info?.times?.[ws.time]?.label ?? '');

	/** @param {(t: number) => number[]} f */
	const gradient = (f) => `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1].map((t) => `rgb(${f(t).join(',')})`).join(', ')})`;
	const SPEED = gradient((t) => {
		const s = [[59, 76, 191], [41, 168, 217], [89, 204, 107], [250, 214, 64], [230, 64, 46]];
		return s[Math.round(t * 4)];
	});
</script>

<section class="analysis-panel wind-panel">
	<button class="head" onclick={() => (open = !open)} aria-expanded={open}>
		<span><small class="eyebrow">DISTRICT WORKSPACE</small>Local wind &amp; exposure</span>
		<span>{open ? '▾' : '▸'}</span>
	</button>

	{#if open}
		<DataSourcePanel district={ws.district} {ondata} />
		<div class="section-label">Computation</div>
		<div class="modes" role="group" aria-label="Computation">
			<button class:active={live} aria-pressed={live} onclick={() => (ws.mode = 'live')}>GPU wind</button>
			<button class:active={!live} aria-pressed={!live} onclick={() => (ws.mode = 'precomputed')}>Saved fields / model</button>
		</div>
		{#if live}
			<div class="solver">
				{#if ws.solver.error}
					<span class="err">{ws.solver.error}</span>
				{:else}
					<span>{ws.solver.steps.toLocaleString()} steps · {Math.round(ws.solver.stepsPerSec)}/s</span>
					<span class:settled={ws.solver.change < 0.005}>{ws.solver.change < 0.005 ? 'settled' : `settling (${(ws.solver.change * 100).toFixed(1)}%/s)`}</span>
				{/if}
				<button class="reset" onclick={() => onreset?.()}>Restart</button>
			</div>
			<p class="note">Coarse 5 m lattice Boltzmann on your GPU. Turning the wind re-solves the flow live; speed scales it.</p>
		{/if}
		<label class="row">
			<span>District</span>
			<select bind:value={ws.district} disabled={$dataMode === 'dataset'}>
				{#each districts as d (d.id)}
					<option value={d.id}>{d.name}</option>
				{/each}
			</select>
		</label>

		<div class="tabs" role="group" aria-label="Analysis view">
			<button aria-pressed={ws.tab === 'wind'} class:active={ws.tab === 'wind'} onclick={() => (ws.tab = 'wind')}>Wind</button>
			<button aria-pressed={ws.tab === 'alerts'} class:active={ws.tab === 'alerts'} onclick={() => (ws.tab = 'alerts')}>Alerts</button>
			<button aria-pressed={ws.tab === 'siting'} class:active={ws.tab === 'siting'} onclick={() => (ws.tab = 'siting')}>Factory</button>
			<button aria-pressed={ws.tab === 'exposure'} class:active={ws.tab === 'exposure'} onclick={() => (ws.tab = 'exposure')}>Public</button>
		</div>

		{#if checkerError && ws.tab !== 'wind'}<p class="fake" role="status">{checkerError}</p>{/if}
		{#if ws.tab === 'wind'}

			<label class="row">
				<span>Direction <b>{ws.direction}° {compass}</b></span>
				<input type="range" min="0" max="359" step="1" bind:value={ws.direction} />
			</label>
			<label class="row">
				<span>Speed at 10 m <b>{ws.speed.toFixed(1)} m/s</b></span>
				<input type="range" min="0.5" max="15" step="0.5" bind:value={ws.speed} />
			</label>
			{#if !live}
				<label class="row">
					<span>Time <b>{timeLabel}</b></span>
					<input type="range" min="0" max={(info?.times?.length ?? 1) - 1} step="1" bind:value={ws.time} />
				</label>
			{/if}
			<label class="row">
				<span>Particles <b>{(ws.count / 1000).toFixed(0)}k</b></span>
				<input type="range" min="5000" max="400000" step="5000" bind:value={ws.count} />
			</label>
			<button class="play" onclick={() => (ws.playing = !ws.playing)}>{ws.playing ? 'Pause particles' : 'Play particles'}</button>

			<div class="legend">
				<span>Wind speed</span>
				<div class="bar" style:background={SPEED}></div>
				<div class="ticks"><span>0</span><span>5</span><span>10 m/s</span></div>
			</div>

			<label class="check"><input type="checkbox" bind:checked={ws.comfort} /> Pedestrian wind comfort (1.75 m)</label>
			{#if ws.comfort}
				<ul class="classes">
					{#each LAWSON as l, n (l.label)}
						<li>
							<i style:background={`rgb(${l.color.join(',')})`}></i>{l.label}
							<small>{n === 0 ? `< ${l.max}` : Number.isFinite(l.max) ? `${LAWSON[n - 1].max}–${l.max}` : `> ${LAWSON[n - 1].max}`} m/s</small>
						</li>
					{/each}
				</ul>
			{/if}

			<label class="check"><input type="checkbox" bind:checked={ws.heat} disabled={live} /> Coupled heat map (1.75 m){live ? ' · use saved fields / model' : ''}</label>
			{#if ws.heat && !live}
				<div class="legend">
					<div class="bar" style:background={gradient(heatColor)}></div>
					<div class="ticks"><span>{HEAT_RANGE[0]}</span><span>{(HEAT_RANGE[0] + HEAT_RANGE[1]) / 2}</span><span>{HEAT_RANGE[1]} °C</span></div>
				</div>
			{/if}

			<label class="check"><input type="checkbox" bind:checked={ws.plume} /> Industrial &amp; road plumes (NO₂)</label>
			{#if ws.plume && live}
				<p class="note">Live GPU: particles show flow paths (use saved fields / model for NO₂ µg/m³ concentration grid).</p>
			{:else if ws.plume}
				<div class="legend">
					<div class="bar" style:background={gradient(plumeColor)}></div>
					<div class="ticks"><span>{ws.concRange[0].toFixed(0)}</span><span>{(ws.concRange[0] + 30).toFixed(0)}</span><span>{ws.concRange[1].toFixed(0)} µg/m³</span></div>
				</div>
			{/if}

			{#if live}
				<p class="fake live">Live wind from a coarse, unvalidated 5 m GPU LBM solver. Comfort classes are for this one wind.</p>
			{:else if info?.synthetic}
				<p class="fake">Saved dataset: wind, heat and NO₂ fields are illustrative placeholders, not measurements.</p>
			{/if}
		{:else if ws.tab === 'alerts'}
			<label class="row">
				<span>Threshold standard</span>
				<select bind:value={ws.standard}>
					<option value="eu_2030">EU 2030 (NO₂ ≤ 20 µg/m³)</option>
					<option value="dutch">Current Dutch (NO₂ ≤ 40 µg/m³)</option>
				</select>
			</label>
			{#if compliance}
				<div class="badge" class:danger={compliance.alert_level.startsWith('HIGH')}>
					{compliance.alert_level}
				</div>
				<p class="meta">
					Peak NO₂: <b>{compliance.peak_simulated_no2_ug_m3} µg/m³</b> · Exceeding area: <b>{compliance.exceedance_area_pct}%</b>
				</p>
				<h4 class="subhead">Upwind emitters (inspection rank)</h4>
				<ul class="list">
					{#each compliance.facilities as f (f.facility_id)}
						<li class:flagged={f.status === 'Investigation Recommended'}>
							<div><b>{f.name}</b></div>
							<div class="small">{f.status} · Align {(f.upwind_alignment * 100).toFixed(0)}% · {f.distance_to_hotspot_m} m</div>
						</li>
					{/each}
				</ul>
				<h4 class="subhead">Luchtmeetnet stations</h4>
				<ul class="list">
					{#each compliance.stations.slice(0, 4) as s (s.station_id)}
						<li class:flagged={s.breaches_limit}>
							<b>{s.name}</b>: {s.no2_ug_m3 ?? 'N/A'} µg/m³
						</li>
					{/each}
				</ul>
				<p class="note">{compliance.disclaimer}</p>
			{:else}
				<p class="meta">Start the FastAPI backend to load live Gemeente compliance alerts.</p>
			{/if}
		{:else if ws.tab === 'siting'}
			<p class="meta">Click anywhere on the map to place a proposed factory footprint and test downwind compliance.</p>
			<button class="sync" onclick={onTestSitingCenter}>Test District Centre Parcel</button>
			<label class="row">
				<span>Building height <b>{ws.sitingHeight} m</b></span>
				<input type="range" min="4" max="50" step="1" bind:value={ws.sitingHeight} />
			</label>
			<label class="row">
				<span>Emission class</span>
				<select bind:value={ws.sitingEmission}>
					<option value="low">Low (light assembly / clean logistics)</option>
					<option value="medium">Medium (processing / warehousing)</option>
					<option value="high">High (heavy combustion / chemical)</option>
				</select>
			</label>
			{#if sitingResult}
				<div
					class="badge"
					class:danger={sitingResult.verdict === 'Cannot Build'}
					class:warn={sitingResult.verdict === 'Restricted'}
					class:ok={sitingResult.verdict === 'Can Build'}
				>
					Verdict: {sitingResult.verdict}
				</div>
				<p class="meta">
					Worst receptor NO₂: <b>{sitingResult.worst_receptor_no2_ug_m3} µg/m³</b> · Corridor wind: <b>{sitingResult.local_corridor_wind_m_s} m/s</b>
				</p>
				<ul class="list">
					{#each sitingResult.reasons as reason, idx (idx)}
						<li>{reason}</li>
					{/each}
				</ul>
			{/if}
		{:else if ws.tab === 'exposure'}
			<label class="row">
				<span>Target group</span>
				<select bind:value={ws.exposureGroup}>
					<option value="pregnant">Pregnant workers</option>
					<option value="respiratory">Respiratory / cardiovascular</option>
					<option value="general">General public</option>
				</select>
			</label>
			<label class="check"><input type="checkbox" bind:checked={ws.showExposure} /> Show 3-tier exposure zones on map</label>
			{#if exposure}
				<div
					class="badge"
					class:danger={exposure.zone_shares_pct.avoid > 0}
					class:warn={exposure.zone_shares_pct.avoid === 0 && exposure.zone_shares_pct.caution > 0}
					class:ok={exposure.zone_shares_pct.avoid === 0 && exposure.zone_shares_pct.caution === 0}
				>
					{exposure.overall_status}
				</div>
				<div class="shares">
					<span class="ok">Low {exposure.zone_shares_pct.low}%</span>
					<span class="warn">Caution {exposure.zone_shares_pct.caution}%</span>
					<span class="danger">Avoid {exposure.zone_shares_pct.avoid}%</span>
				</div>
				<p class="meta">{exposure.guidance}</p>
				<p class="note">{exposure.disclaimer}</p>
			{:else}
				<p class="meta">Start the FastAPI backend to compute vulnerable-group exposure zones.</p>
			{/if}
		{/if}
	{/if}
</section>

<style>
    .solver { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; font-size: .75rem; color: var(--muted); }
    .solver .settled { color: var(--accent); }
    .reset { margin-left: auto; }
    .tabs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 4px; padding: 14px 0; margin-top: 8px; border-bottom: 1px solid var(--line); }
    .tabs button { font-size: .75rem; padding: 8px 2px; }
    .modes { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
    .row { display: block; margin-top: 16px; }
    .row span { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 7px; }
    .row input, .row select { width: 100%; box-sizing: border-box; }
    .sync, .play { width: 100%; margin-top: 16px; }
    .check { display: block; margin-top: 14px; cursor: pointer; line-height: 1.6; }
    .legend { margin-top: 12px; }
    .bar { height: 7px; border-radius: 2px; }
    .ticks { display: flex; justify-content: space-between; font-size: .6875rem; color: var(--muted); margin-top: 5px; }
    .classes { list-style: none; padding: 0; line-height: 1.8; }
    .classes i { display: inline-block; height: 9px; width: 9px; margin-right: 7px; border-radius: 2px; }
    .classes small { margin-left: 5px; }
    .meta { font-size: .8125rem; line-height: 1.6; margin-top: 14px; }
    .subhead { font-size: .8125rem; margin: 20px 0 8px; }
    .list { list-style: none; padding: 0; margin: 0; }
    .list li { padding: 10px 0; border-bottom: 1px solid var(--line); font-size: .75rem; line-height: 1.6; }
    .list li.flagged { color: var(--warning-ink); }
    .small { font-size: .6875rem; color: var(--muted); }
    .badge { padding: 12px; background: var(--surface-subtle); margin-top: 14px; border-radius: 5px; font-weight: 600; }
    .badge.danger, .shares .danger { color: oklch(43% .12 30); background: oklch(95% .025 30); }
    .badge.warn, .shares .warn { color: var(--warning-ink); background: var(--warning-bg); }
    .badge.ok, .shares .ok { color: var(--accent); background: var(--accent-soft); }
    .shares { display: flex; gap: 6px; margin-top: 14px; font-size: .6875rem; }
    .shares span { flex: 1; padding: 9px 5px; border-radius: 4px; text-align: center; }
    .note { font-size: .75rem; color: var(--muted); line-height: 1.55; margin: 10px 0 0; }
    .fake { font-size: .75rem; padding: 12px; margin-top: 16px; border-radius: 5px; line-height: 1.55; background: var(--warning-bg); color: var(--warning-ink); }
</style>
