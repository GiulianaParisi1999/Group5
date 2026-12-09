<script>
	import { LAWSON, HEAT_RANGE, heatColor, plumeColor } from './overlays.js';

	let {
		ws,
		info = null,
		districts = [],
		weatherData = null,
		compliance = null,
		sitingResult = null,
		exposure = null,
		syncingWeather = false,
		onreset = () => {},
		onSyncWeather = () => {},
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

<section class="panel">
	<button class="head" onclick={() => (open = !open)} aria-expanded={open}>
		<span>Rotterdam Wind &amp; Pollution</span>
		<span>{open ? '▾' : '▸'}</span>
	</button>

	{#if open}
		<div class="modes" role="radiogroup" aria-label="Wind source">
			<button class:active={live} role="radio" aria-checked={live} onclick={() => (ws.mode = 'live')}>Live GPU (LBM)</button>
			<button class:active={!live} role="radio" aria-checked={!live} onclick={() => (ws.mode = 'precomputed')}>Backend 3D (NO₂ / Heat)</button>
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
			<select bind:value={ws.district}>
				{#each districts as d (d.id)}
					<option value={d.id}>{d.name}</option>
				{/each}
			</select>
		</label>

		<div class="tabs" role="tablist">
			<button class:active={ws.tab === 'wind'} onclick={() => (ws.tab = 'wind')}>Wind</button>
			<button class:active={ws.tab === 'alerts'} onclick={() => (ws.tab = 'alerts')}>Alerts</button>
			<button class:active={ws.tab === 'siting'} onclick={() => (ws.tab = 'siting')}>Factory</button>
			<button class:active={ws.tab === 'exposure'} onclick={() => (ws.tab = 'exposure')}>Public</button>
		</div>

		{#if ws.tab === 'wind'}
			<button class="sync" onclick={onSyncWeather} disabled={syncingWeather}>
				{syncingWeather ? 'Syncing HARMONIE + Luchtmeetnet…' : 'Sync Live Rotterdam Wind'}
			</button>
			{#if weatherData?.weather}
				<p class="meta">
					{weatherData.weather.source} ({weatherData.weather.source_mode}) ·
					{weatherData.weather.current.temperature_c}°C ·
					{weatherData.weather.current.wind_speed_m_s} m/s @ {weatherData.weather.current.wind_direction_deg}°
				</p>
			{/if}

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
			<button class="play" onclick={() => (ws.playing = !ws.playing)}>{ws.playing ? '❚❚ Pause' : '▶ Play'}</button>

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

			<label class="check"><input type="checkbox" bind:checked={ws.heat} disabled={live} /> Coupled heat map (1.75 m){live ? ' · switch to Backend 3D' : ''}</label>
			{#if ws.heat && !live}
				<div class="legend">
					<div class="bar" style:background={gradient(heatColor)}></div>
					<div class="ticks"><span>{HEAT_RANGE[0]}</span><span>{(HEAT_RANGE[0] + HEAT_RANGE[1]) / 2}</span><span>{HEAT_RANGE[1]} °C</span></div>
				</div>
			{/if}

			<label class="check"><input type="checkbox" bind:checked={ws.plume} /> Industrial &amp; road plumes (NO₂)</label>
			{#if ws.plume && live}
				<p class="note">Live GPU: particles show flow paths (switch to Backend 3D for NO₂ µg/m³ concentration grid).</p>
			{:else if ws.plume}
				<div class="legend">
					<div class="bar" style:background={gradient(plumeColor)}></div>
					<div class="ticks"><span>{ws.concRange[0].toFixed(0)}</span><span>{(ws.concRange[0] + 30).toFixed(0)}</span><span>{ws.concRange[1].toFixed(0)} µg/m³</span></div>
				</div>
			{/if}

			{#if live}
				<p class="fake live">Live wind from a coarse, unvalidated 5 m GPU LBM solver. Comfort classes are for this one wind.</p>
			{:else if info?.synthetic}
				<p class="fake">Offline fallback active: all values are synthetic placeholders, not simulation results.</p>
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
	.panel {
		position: absolute;
		top: 10px;
		left: 10px;
		z-index: 10;
		width: 19.5rem;
		max-height: calc(100% - 40px);
		overflow-y: auto;
		padding: 0.6rem 0.8rem;
		background: rgba(255, 255, 255, 0.96);
		border-radius: 6px;
		box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
		font-size: 0.84rem;
	}
	.head {
		all: unset;
		cursor: pointer;
		display: flex;
		justify-content: space-between;
		width: 100%;
		font-weight: 700;
		color: #17324a;
	}
	.tabs {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 0.25rem;
		margin-top: 0.55rem;
	}
	.tabs button {
		padding: 0.3rem 0.2rem;
		border: 1px solid #cbd5e1;
		border-radius: 4px;
		background: #f8fafc;
		font-size: 0.76rem;
		cursor: pointer;
	}
	.tabs button.active {
		background: #17324a;
		color: #fff;
		border-color: #17324a;
		font-weight: 600;
	}
	.modes {
		display: flex;
		gap: 0.25rem;
		margin-top: 0.5rem;
	}
	.modes button {
		flex: 1;
		padding: 0.2rem 0.3rem;
		border: 1px solid #17324a;
		border-radius: 4px;
		background: #fff;
		color: #17324a;
		cursor: pointer;
		font-size: 0.78rem;
	}
	.modes button.active {
		background: #17324a;
		color: #fff;
	}
	.solver {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.2rem 0.6rem;
		margin-top: 0.4rem;
		font-size: 0.75rem;
		color: #444;
	}
	.solver .settled {
		color: #2e7d32;
		font-weight: 600;
	}
	.solver .err {
		color: #b3261e;
	}
	.reset {
		margin-left: auto;
		padding: 0.05rem 0.4rem;
		border: 1px solid #999;
		border-radius: 3px;
		background: #fff;
		cursor: pointer;
		font-size: 0.72rem;
	}
	.fake.live {
		background: #fff3e0;
		color: #a15c00;
	}
	.row {
		display: block;
		margin-top: 0.5rem;
	}
	.row span {
		display: flex;
		justify-content: space-between;
		margin-bottom: 0.15rem;
	}
	.row input,
	.row select {
		width: 100%;
		box-sizing: border-box;
		padding: 0.2rem;
	}
	.sync,
	.play {
		margin-top: 0.55rem;
		width: 100%;
		padding: 0.35rem;
		border: 1px solid #17324a;
		border-radius: 4px;
		background: #17324a;
		color: #fff;
		cursor: pointer;
		font-size: 0.8rem;
	}
	.sync {
		background: #0f4c81;
		border-color: #0f4c81;
	}
	.check {
		display: block;
		margin-top: 0.55rem;
		cursor: pointer;
	}
	.legend {
		margin-top: 0.35rem;
	}
	.bar {
		height: 8px;
		border-radius: 2px;
	}
	.ticks {
		display: flex;
		justify-content: space-between;
		color: #555;
		font-size: 0.72rem;
	}
	.classes {
		list-style: none;
		margin: 0.3rem 0 0;
		padding: 0;
		font-size: 0.78rem;
	}
	.classes i {
		display: inline-block;
		width: 10px;
		height: 10px;
		margin-right: 0.35rem;
		border-radius: 2px;
	}
	.classes small {
		color: #666;
	}
	.meta {
		margin: 0.45rem 0 0;
		font-size: 0.77rem;
		color: #334155;
		line-height: 1.35;
	}
	.subhead {
		margin: 0.55rem 0 0.25rem;
		font-size: 0.78rem;
		color: #17324a;
	}
	.list {
		list-style: none;
		padding: 0;
		margin: 0;
		display: flex;
		flex-direction: column;
		gap: 0.3rem;
	}
	.list li {
		padding: 0.3rem 0.4rem;
		border-radius: 4px;
		background: #f1f5f9;
		font-size: 0.76rem;
	}
	.list li.flagged {
		background: #fdecea;
		border-left: 3px solid #b3261e;
	}
	.small {
		color: #475569;
		font-size: 0.71rem;
	}
	.badge {
		margin-top: 0.55rem;
		padding: 0.4rem 0.5rem;
		border-radius: 4px;
		font-weight: 700;
		font-size: 0.8rem;
		background: #e2e8f0;
		color: #0f172a;
	}
	.badge.danger,
	.shares .danger {
		background: #fdecea;
		color: #b3261e;
	}
	.badge.warn,
	.shares .warn {
		background: #fff3e0;
		color: #c65102;
	}
	.badge.ok,
	.shares .ok {
		background: #e8f5e9;
		color: #1b5e20;
	}
	.shares {
		display: grid;
		grid-template-columns: repeat(3, 1fr);
		gap: 0.25rem;
		margin-top: 0.45rem;
		text-align: center;
		font-size: 0.74rem;
		font-weight: 600;
	}
	.shares span {
		padding: 0.25rem;
		border-radius: 4px;
	}
	.note {
		margin: 0.45rem 0 0;
		color: #64748b;
		font-size: 0.71rem;
		line-height: 1.3;
	}
</style>
