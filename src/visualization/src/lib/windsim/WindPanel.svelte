<script>
	import { LAWSON, HEAT_RANGE, heatColor, plumeColor } from './overlays.js';

	// Floats over the map: the wind controls, overlay toggles and their legends.
	let { ws, info } = $props();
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
		Wind <span>{open ? '▾' : '▸'}</span>
	</button>

	{#if open}
		<label class="row">
			<span>Direction <b>{ws.direction}° {compass}</b></span>
			<input type="range" min="0" max="359" step="1" bind:value={ws.direction} />
		</label>
		<label class="row">
			<span>Speed at 10 m <b>{ws.speed.toFixed(1)} m/s</b></span>
			<input type="range" min="0.5" max="15" step="0.5" bind:value={ws.speed} />
		</label>
		<label class="row">
			<span>Time <b>{timeLabel}</b></span>
			<input type="range" min="0" max={(info?.times?.length ?? 1) - 1} step="1" bind:value={ws.time} />
		</label>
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

		<label class="check"><input type="checkbox" bind:checked={ws.heat} /> Air temperature (1.75 m)</label>
		{#if ws.heat}
			<div class="legend">
				<div class="bar" style:background={gradient(heatColor)}></div>
				<div class="ticks"><span>{HEAT_RANGE[0]}</span><span>{(HEAT_RANGE[0] + HEAT_RANGE[1]) / 2}</span><span>{HEAT_RANGE[1]} °C</span></div>
			</div>
		{/if}

		<label class="check"><input type="checkbox" bind:checked={ws.plume} /> Traffic plume, Paul Krugerstraat</label>
		{#if ws.plume}
			<div class="legend">
				<div class="bar" style:background={gradient(plumeColor)}></div>
				<div class="ticks"><span>{ws.concRange[0].toFixed(0)}</span><span>{(ws.concRange[0] + 30).toFixed(0)}</span><span>{ws.concRange[1].toFixed(0)} µg/m³</span></div>
			</div>
		{/if}

		{#if info?.synthetic}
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
