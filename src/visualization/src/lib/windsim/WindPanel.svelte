<script>
	import { LAWSON, HEAT_RANGE, heatColor, plumeColor } from './overlays.js';
	import { TRAFFIC } from './pollution.js';
	import StationFeed from './StationFeed.svelte';

	// Floats over the map: the wind controls, overlay toggles and their legends.
	let { ws, info, onreset } = $props();
	let live = $derived(ws.mode === 'live');
	let open = $state(true);
	// Wind from the station feed (fallback chain) instead of the sliders.
	let station = $state(false);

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
		Wind <span>{open ? '▾' : '▸'}</span>
	</button>

	{#if open}
		<div class="modes" role="radiogroup" aria-label="Wind source">
			<button class:active={live} role="radio" aria-checked={live} onclick={() => (ws.mode = 'live')}>Live solver</button>
			<button class:active={!live} role="radio" aria-checked={!live} onclick={() => (ws.mode = 'precomputed')}>Precomputed (fake)</button>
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
			<p class="note">Coarse 5 m lattice Boltzmann on your GPU. Turning the wind re-solves the flow live; speed only scales it.</p>
		{/if}
		<StationFeed {ws} bind:active={station} />
		<label class="row">
			<span>Direction <b>{ws.direction}° {compass}</b></span>
			<input type="range" min="0" max="359" step="1" bind:value={ws.direction} disabled={station} />
		</label>
		<label class="row">
			<span>Speed at 10 m <b>{ws.speed.toFixed(1)} m/s</b></span>
			<input type="range" min="0.5" max="15" step="0.5" bind:value={ws.speed} disabled={station} />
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
			<p class="note">Lawson classes for this one wind, not the annual exceedance a real assessment needs.</p>
		{/if}

		<label class="check"><input type="checkbox" bind:checked={ws.heat} disabled={live} /> Air temperature (1.75 m){live ? ' · precomputed only' : ''}</label>
		{#if ws.heat && !live}
			<div class="legend">
				<div class="bar" style:background={gradient(heatColor)}></div>
				<div class="ticks"><span>{HEAT_RANGE[0]}</span><span>{(HEAT_RANGE[0] + HEAT_RANGE[1]) / 2}</span><span>{HEAT_RANGE[1]} °C</span></div>
			</div>
		{/if}

		<label class="check"><input type="checkbox" bind:checked={ws.plume} /> {live ? 'NOx in the streets' : 'Traffic plume, Paul Krugerstraat'}</label>
		{#if ws.plume && live}
			<div class="sub">
				<label class="check"><input type="checkbox" bind:checked={ws.pollution.regional} /> Port industry, blown in</label>
				<label class="check"><input type="checkbox" bind:checked={ws.pollution.traffic} /> Traffic, Paul Krugerstraat</label>
				{#if ws.pollution.traffic}
					<label class="row">
						<span>Vehicles a day <b>{ws.pollution.vehicles.toLocaleString('en')}</b></span>
						<input type="range" min="0" max="40000" step="1000" bind:value={ws.pollution.vehicles} />
					</label>
				{/if}
			</div>
			<div class="legend">
				<div class="bar" style:background={gradient(plumeColor)}></div>
				<div class="ticks"><span>0</span><span>{ws.liveRange[1] / 2}</span><span>{ws.liveRange[1]} µg/m³ NOx</span></div>
			</div>
			<p class="note">
				At 1.75 m: highest {ws.pollutionInfo.peak.toFixed(1)}, mean {ws.pollutionInfo.mean.toFixed(1)} µg/m³.
				{#if ws.pollution.regional}Industry arriving at the upwind edge: {ws.pollutionInfo.inflow.toFixed(1)} µg/m³ at ground level.{/if}
				Particles in 3D are coloured by the NOx they're in.
			</p>
			<p class="fake live">
				Screening only: the industry is the regional Gaussian model in neutral air; the traffic is
				carried by the coarse solver. Background, shipping and other streets are left out. {TRAFFIC.note}
			</p>
		{:else if ws.plume}
			<div class="legend">
				<div class="bar" style:background={gradient(plumeColor)}></div>
				<div class="ticks"><span>{ws.concRange[0].toFixed(0)}</span><span>{(ws.concRange[0] + 30).toFixed(0)}</span><span>{ws.concRange[1].toFixed(0)} µg/m³</span></div>
			</div>
		{/if}

		{#if live}
			<p class="fake live">Live wind from a coarse, unvalidated solver. Comfort classes are for this one wind.</p>
		{:else if info?.synthetic}
			<p class="fake">All values are placeholders from a fake flow model, not simulation results.</p>
		{/if}
	{/if}
</section>

<style>
	.panel {
		position: absolute;
		top: 10px;
		left: 10px;
		z-index: 10;
		width: 17rem;
		max-height: calc(100% - 40px);
		overflow-y: auto;
		padding: 0.5rem 0.75rem;
		background: rgba(255, 255, 255, 0.95);
		border-radius: 6px;
		box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
		font-size: 0.85rem;
	}
	.head {
		all: unset;
		cursor: pointer;
		display: flex;
		justify-content: space-between;
		width: 100%;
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
	.sub {
		margin: 0.1rem 0 0.3rem 1.4rem;
	}
	.row {
		display: block;
		margin-top: 0.5rem;
	}
	.row span {
		display: flex;
		justify-content: space-between;
	}
	.row input {
		width: 100%;
	}
	.play {
		margin-top: 0.5rem;
		width: 100%;
		padding: 0.25rem;
		border: 1px solid #17324a;
		border-radius: 4px;
		background: #17324a;
		color: #fff;
		cursor: pointer;
	}
	.check {
		display: block;
		margin-top: 0.6rem;
		cursor: pointer;
	}
	.legend {
		margin-top: 0.4rem;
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
	.note {
		margin: 0.25rem 0 0;
		color: #666;
		font-size: 0.72rem;
	}
	.fake {
		margin: 0.6rem 0 0;
		padding: 0.3rem 0.4rem;
		background: #fdecea;
		color: #b3261e;
		border-radius: 4px;
		font-size: 0.75rem;
	}
</style>
