<script>
	import { onMount } from 'svelte';
	import { MapboxOverlay } from '@deck.gl/mapbox';
	import { ImageType, ParticleLayer, RasterLayer } from 'weatherlayers-gl';
	import { dataMode, observedTime } from '#lib/data-source.js';
	import { savedThermalWind, thermalReference } from '#lib/plume/thermal-wind.js';
	import { TEMPERATURE_PALETTE, weatherTextures } from '#lib/weather-field.js';
	import { fetchThermalWind } from '#lib/windsim/api.js';

	// Wind trails and relative temperature (WeatherLayers GL), from the HARMONIE forecast or a
	// saved example field. Drawn by its own deck.gl overlay, made the first time the layer is shown.
	let { map, visible } = $props();

	const saved = savedThermalWind(240, 5);
	const compass = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
	/** @type {MapboxOverlay | null} */
	let overlay = $state.raw(null);
	/** @type {any} */
	let live = $state.raw(null);
	/** @type {number | null} */
	let selectedIndex = $state(null);
	let showTemperature = $state(false);
	let showWind = $state(true);
	let animate = $state(false);
	let loading = $state(false);
	let requestError = $state(false);
	let retry = $state(0);
	let field = $derived($dataMode === 'live' ? live : saved);
	/** @type {import('#lib/plume/thermal-wind.js').WindSample[]} */
	let samples = $derived(field?.samples ?? []);
	let median = $derived(samples.length ? thermalReference(samples) : 0);
	let texture = $derived(weatherTextures(samples, median));
	let selected = $derived(selectedIndex === null ? null : samples[selectedIndex]);
	const relative = (/** @type {number} */ value) => `${value > 0 ? '+' : ''}${value.toFixed(1)} °C`;

	onMount(() => {
		const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
		animate = !reducedMotion.matches;
		const updateMotion = () => { animate = !reducedMotion.matches; };
		reducedMotion.addEventListener('change', updateMotion);
		return () => reducedMotion.removeEventListener('change', updateMotion);
	});

	$effect(() => {
		if (!map || !visible || overlay) return;
		const o = new MapboxOverlay({ interleaved: false, layers: [] });
		map.addControl(o);
		overlay = o;
	});

	// A new data source drops the old forecast.
	$effect(() => {
		$dataMode;
		retry;
		live = null;
		selectedIndex = null;
		requestError = false;
	});

	// The forecast is requested only once the layer is shown with live data.
	$effect(() => {
		if (!visible || $dataMode !== 'live' || live || requestError) return;
		let active = true;
		loading = true;
		fetchThermalWind().then((result) => {
			if (active) live = result;
		}).catch(() => {
			if (active) requestError = true;
		}).finally(() => {
			if (active) loading = false;
		});
		return () => { active = false; loading = false; };
	});

	$effect(() => {
		if (!overlay) return;
		/** @type {any[]} */
		const layers = [];
		if (visible && texture && showTemperature) layers.push(new RasterLayer({
			id: 'relative-temperature', image: /** @type {any} */ (texture.temperature), bounds: /** @type {any} */ (texture.bounds),
			imageType: ImageType.SCALAR, palette: /** @type {any} */ (TEMPERATURE_PALETTE), opacity: .55
		}));
		if (visible && texture && showWind) layers.push(new ParticleLayer({
			id: 'weather-wind', animate, image: /** @type {any} */ (texture.wind), bounds: /** @type {any} */ (texture.bounds), imageType: ImageType.VECTOR,
			numParticles: 2600, maxAge: 32, width: 1.6, speedFactor: 14,
			color: [16, 104, 112, 220], maxZoom: 15, parameters: { cullMode: 'none' }
		}));
		overlay.setProps({ layers });
	});
</script>

<div class="status" role="status">
	{#if loading}Loading HARMONIE forecast…
	{:else if requestError}Forecast unavailable. <button type="button" class="row-button link" onclick={() => retry++}>Retry</button>
	{:else if field}
		<strong>{field.valid_at ? 'HARMONIE forecast' : 'Illustrative scenario'}</strong>
		<span>{field.valid_at ? `${observedTime(field.valid_at)} Amsterdam time` : 'Saved temperature and wind example'}</span>
		<span>{samples.length}/{field.expected_samples} sample points</span>
	{/if}
</div>
<div class="group">
	<label class="toggle"><input type="checkbox" bind:checked={showWind} /> Wind trails</label>
	{#if showWind}
		{#if samples.length && !texture}<p>Wind trails require a complete forecast grid.</p>{:else}<p>Animated flow from the 10 m wind grid.</p>{/if}
		<button type="button" class="play-toggle" onclick={() => (animate = !animate)}>{animate ? 'Pause wind' : 'Play wind'}</button>
	{/if}
</div>
<div class="group">
	<label class="toggle"><input type="checkbox" bind:checked={showTemperature} /> Relative temperature</label>
	{#if showTemperature}
		{#if texture}
			<div class="swatches" aria-hidden="true" style:background={`linear-gradient(to right, ${TEMPERATURE_PALETTE.map(([, color]) => color).join(', ')})`}></div>
			<div class="scale"><span>≤ −2.5 °C</span><span>Median</span><span>≥ +2.5 °C</span></div>
			<p>Shading interpolates 2 m air temperature relative to the area median of {median.toFixed(1)} °C.</p>
		{:else if !loading}<p>Temperature shading requires a complete forecast grid.</p>{/if}
	{/if}
</div>
{#if samples.length}
	<div class="group detail">
		<label for="weather-point">Sample details</label>
		<select id="weather-point" bind:value={selectedIndex}>
			<option value={null}>Select a forecast location</option>
			{#each samples as sample, index (index)}<option value={index}>{sample.lat.toFixed(3)}° N, {sample.lon.toFixed(3)}° E</option>{/each}
		</select>
		{#if selected}
			<p><strong>{selected.temperature_c.toFixed(1)} °C</strong> <span>({relative(selected.temperature_c - median)} vs median)</span></p>
			<p>Wind {selected.speed_m_s.toFixed(1)} m/s from {compass[Math.round(selected.direction_deg / 45) % 8]}</p>
		{/if}
	</div>
{/if}
<p class="credit"><a href="https://github.com/weatherlayers/weatherlayers-gl">Wind rendering by WeatherLayers GL</a></p>

<style>
	p { margin: 6px 0 0; color: var(--muted); line-height: 1.5; font-size: .75rem; }
	.status { font-size: .75rem; color: var(--muted); line-height: 1.55; }
	.status strong, .status span { display: block; }
	.status strong { color: var(--ink); font-size: .8125rem; }
	.link { all: unset; color: var(--accent); text-decoration: underline; cursor: pointer; }
	.group { border-top: 1px solid var(--line); padding-top: var(--space-3); margin-top: var(--space-3); }
	.toggle { display: flex; gap: var(--space-2); align-items: center; font-weight: 600; cursor: pointer; min-height: 28px; }
	.toggle input { margin: 0; }
	.play-toggle { margin-top: var(--space-2); }
	.swatches, .scale { display: flex; justify-content: space-between; gap: 2px; margin-top: 9px; }
	.swatches { border-radius: 4px; height: 8px; }
	.scale { font-size: .6875rem; color: var(--muted); }
	.detail label { display: block; font-weight: 600; margin-bottom: var(--space-2); }
	.detail select { width: 100%; }
	.detail strong { color: var(--ink); font-size: .9375rem; }
	.credit { margin-top: var(--space-3); font-size: .6875rem; }
</style>
