<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { MapboxOverlay } from '@deck.gl/mapbox';
	import { ImageType, ParticleLayer, RasterLayer } from 'weatherlayers-gl';
	import { dataMode, observedTime } from '#lib/data-source.js';
	import { savedThermalWind, thermalReference } from '#lib/plume/thermal-wind.js';
	import { TEMPERATURE_PALETTE, weatherTextures } from '#lib/weather-field.js';
	import { fetchThermalWind } from '#lib/windsim/api.js';

	const saved = savedThermalWind(240, 5);
	const bounds = [[3.95, 51.815], [4.65, 51.99]];
	const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
	let container;
	let overlay = $state.raw(null);
	let live = $state.raw(null);
	let selectedIndex = $state(null);
	let showTemperature = $state(false);
	let showWind = $state(true);
	let animate = $state(false);
	let loading = $state(false);
	let requestError = $state(false);
	let retry = $state(0);
	let field = $derived($dataMode === 'live' ? live : saved);
	let samples = $derived(field?.samples ?? []);
	let median = $derived(samples.length ? thermalReference(samples) : null);
	let texture = $derived(weatherTextures(samples, median));
	let selected = $derived(selectedIndex === null ? null : samples[selectedIndex]);
	const relative = (value) => `${value > 0 ? '+' : ''}${value.toFixed(1)} °C`;

	onMount(() => {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		animate = !reducedMotion.matches;
		const updateMotion = () => { animate = !reducedMotion.matches; };
		reducedMotion.addEventListener('change', updateMotion);
		const map = new maplibregl.Map({
			container, style: 'https://tiles.openfreemap.org/styles/dark',
			bounds, fitBoundsOptions: { padding: 24 }, maxPitch: 0
		});
		map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
		map.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		map.on('load', () => {
			const windOverlay = new MapboxOverlay({ interleaved: false, layers: [] });
			map.addControl(windOverlay);
			overlay = windOverlay;
		});
		return () => { reducedMotion.removeEventListener('change', updateMotion); map.remove(); };
	});

	$effect(() => {
		const mode = $dataMode;
		retry;
		selectedIndex = null;
		live = null;
		requestError = false;
		loading = mode === 'live';
		if (mode !== 'live') return;
		let active = true;
		fetchThermalWind().then(result => {
			if (active) live = result;
		}).catch(() => {
			if (active) requestError = true;
		}).finally(() => {
			if (active) loading = false;
		});
		return () => { active = false; };
	});

	$effect(() => {
		if (!overlay) return;
		const layers = [];
		if (texture && showTemperature) layers.push(new RasterLayer({
			id: 'relative-temperature', image: texture.temperature, bounds: texture.bounds,
			imageType: ImageType.SCALAR, palette: TEMPERATURE_PALETTE, opacity: .63
		}));
		if (texture && showWind) layers.push(new ParticleLayer({
			id: 'weather-wind', animate, image: texture.wind, bounds: texture.bounds, imageType: ImageType.VECTOR,
			numParticles: 2600, maxAge: 32, width: 1.6, speedFactor: 14,
			color: [155, 236, 220, 230], maxZoom: 15, parameters: { cullMode: 'none' }
		}));
		overlay.setProps({ layers });
	});
</script>

<svelte:head><title>Weather · Rotterdam</title></svelte:head>

<div class="weather">
	<aside aria-label="Weather settings">
		<header>
			<h1>Wind &amp; temperature</h1>
			<p>Rotterdam and the port</p>
		</header>
		<fieldset class="mode">
			<legend>Data source</legend>
			<label><input type="radio" name="weather-source" value="dataset" bind:group={$dataMode} /> Saved datasets</label>
			<label><input type="radio" name="weather-source" value="live" bind:group={$dataMode} /> Live APIs</label>
		</fieldset>
		<div class="status" role="status">
			{#if loading}Loading HARMONIE forecast…
			{:else if requestError}Forecast unavailable. <button type="button" onclick={() => retry++}>Retry</button>
			{:else if field}
				<strong>{field.valid_at ? 'HARMONIE forecast' : 'Illustrative scenario'}</strong>
				<span>{field.valid_at ? `${observedTime(field.valid_at)} Amsterdam time` : 'Saved temperature and wind example'}</span>
				<span>{samples.length}/{field.expected_samples} sample points</span>
			{/if}
		</div>
		<section class="wind" aria-label="Wind layer">
			<label class="toggle"><input type="checkbox" bind:checked={showWind} /> Wind trails</label>
			{#if showWind}
				{#if samples.length && !texture}<p>Wind trails require a complete forecast grid.</p>{:else}<p>Animated flow from the 10 m wind grid.</p>{/if}
				<button type="button" onclick={() => (animate = !animate)}>{animate ? 'Pause wind' : 'Play wind'}</button>
			{/if}
		</section>
		<section class="legend" aria-label="Temperature legend">
			<label class="toggle"><input type="checkbox" bind:checked={showTemperature} /> Relative temperature</label>
			{#if showTemperature}
				{#if texture}
					<div class="swatches" aria-hidden="true" style:background={`linear-gradient(to right, ${TEMPERATURE_PALETTE.map(([, color]) => color).join(', ')})`}></div>
					<div class="scale"><span>≤ −2.5 °C</span><span>Median</span><span>≥ +2.5 °C</span></div>
					<p>Shading interpolates 2 m air temperature relative to the area median of {median.toFixed(1)} °C.</p>
				{:else if !loading}<p>Temperature shading requires a complete forecast grid.</p>{/if}
			{/if}
		</section>
		{#if samples.length}
			<section class="detail" aria-label="Point details">
				<label for="weather-point">Sample details</label>
				<select id="weather-point" bind:value={selectedIndex}>
					<option value={null}>Select a forecast location</option>
					{#each samples as sample, index (index)}<option value={index}>{sample.lat.toFixed(3)}° N, {sample.lon.toFixed(3)}° E</option>{/each}
				</select>
				{#if selected}
					<p><strong>{selected.temperature_c.toFixed(1)} °C</strong> <span>({relative(selected.temperature_c - median)} vs median)</span></p>
					<p>Wind {selected.speed_m_s.toFixed(1)} m/s from {compass[Math.round(selected.direction_deg / 45) % 8]}</p>
				{/if}
			</section>
		{/if}
		<a class="credit" href="https://github.com/weatherlayers/weatherlayers-gl">Wind rendering by WeatherLayers GL</a>
	</aside>
	<div class="map" bind:this={container}></div>
</div>

<style>
	.weather { display: grid; grid-template-columns: minmax(17rem, 19rem) minmax(0, 1fr); height: 100%; }
	aside { padding: 26px 22px; background: var(--surface); overflow: auto; border-right: 1px solid var(--line); font-size: .8125rem; }
	h1 { margin: 0; font-size: 1.45rem; line-height: 1.2; letter-spacing: -.025em; }
	p { margin: 6px 0 0; color: var(--muted); line-height: 1.5; }
	.mode { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; border: 0; padding: 0; margin: 24px 0 0; min-width: 0; }
	.mode legend { font-weight: 650; margin-bottom: 8px; padding: 0; }
	.mode label { display: flex; gap: 5px; align-items: center; padding: 8px 5px; min-height: 42px; border: 1px solid var(--line); border-radius: 6px; cursor: pointer; }
	.mode label:has(input:checked) { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
	.status { margin-top: 12px; color: var(--muted); line-height: 1.55; }
	.status strong, .status span { display: block; }
	.status strong { color: var(--ink); }
	section { border-top: 1px solid var(--line); padding-top: 14px; margin-top: 16px; }
	.toggle { display: flex; gap: 8px; align-items: center; font-weight: 650; cursor: pointer; min-height: 26px; }
	.swatches, .scale { display: flex; justify-content: space-between; gap: 2px; margin-top: 9px; }
	.swatches { border-radius: 4px; height: 8px; }
	.scale { font-size: .6875rem; color: var(--muted); }
	button, select { border: 1px solid var(--line); background: var(--surface-subtle); color: var(--ink); border-radius: 5px; min-height: 33px; padding: 4px 8px; }
	.wind button { margin-top: 9px; }
	.detail label { display: block; font-weight: 650; margin-bottom: 8px; }
	.detail select { width: 100%; }
	.detail strong { color: var(--ink); font-size: 1rem; }
	.credit { display: inline-block; margin-top: 18px; font-size: .6875rem; }
	.map { min-width: 0; min-height: 0; background: var(--surface-subtle); }
	@media (max-width: 700px) {
		.weather { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) min(42%, 20rem); }
		.map { grid-row: 1; }
		aside { grid-row: 2; border-right: 0; border-top: 1px solid var(--line); padding: 16px; }
		.mode { margin-top: 14px; }
	}
</style>
