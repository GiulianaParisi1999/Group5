<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import MapPanel from '#lib/MapPanel.svelte';
	import DataSourcePanel from '#lib/DataSourcePanel.svelte';
	import ThemeRow from '#lib/workspace/ThemeRow.svelte';
	import PlumeTheme from '#lib/workspace/PlumeTheme.svelte';
	import WindTheme from '#lib/workspace/WindTheme.svelte';
	import EmissionsTheme from '#lib/workspace/EmissionsTheme.svelte';
	import LandTheme from '#lib/workspace/LandTheme.svelte';
	import FactoriesTheme from '#lib/workspace/FactoriesTheme.svelte';
	import EvaluationTheme from '#lib/workspace/EvaluationTheme.svelte';
	import CityTheme from '#lib/workspace/CityTheme.svelte';
	import { THEMES, VIEWS, layersParam, parseLayers } from '#lib/workspace/themes.js';

	// The whole workspace on one map: plumes, wind, reported emissions, industrial land,
	// factories and their EU-threshold evaluation, and the 3D city. Each layer can be switched on
	// with the others or on its own ("Only"); the URL keeps the choice (?layers=plume,land).

	let on = $state(parseLayers(page.url.searchParams.get('layers')));
	/** @type {HTMLDivElement} */
	let container;
	/** @type {maplibregl.Map | null} */
	let map = $state.raw(null);
	/** @type {any} */
	let observations = $state.raw(null);
	/** @type {string | null} */
	let inventoryYear = $state(null);
	let view = $state('');
	// A link to one view (/?layers=evaluation,land) opens the first layer's settings.
	const focus = page.url.searchParams.get('layers')?.split(',')[0];
	let factoryFilter = $state({ hidden: /** @type {Set<string>} */ (new Set()), flaggedOnly: false });
	let shown = $derived(THEMES.filter((t) => on[t.id]).length);

	/** Keep the framed area clear of the panel on wide screens. @param {maplibregl.Map} m */
	function padForPanel(m) {
		const wide = window.matchMedia('(min-width: 701px) and (min-height: 641px)').matches;
		m.setPadding({ top: 0, right: 0, bottom: 0, left: wide ? 380 : 0 });
	}

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			// A free vector basemap from OpenFreeMap, built on OpenStreetMap data. No API key.
			style: 'https://tiles.openfreemap.org/styles/positron',
			center: [4.3, 51.9],
			zoom: 10.2,
			pitch: 30,
			maxPitch: 70
		});
		padForPanel(m);
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		m.on('load', () => (map = m));
		const onResize = () => padForPanel(m);
		window.addEventListener('resize', onResize);
		return () => {
			window.removeEventListener('resize', onResize);
			m.remove();
		};
	});

	// The URL follows the layers, so a view can be shared or bookmarked.
	$effect(() => {
		const param = layersParam(on);
		if (new URL(location.href).searchParams.get('layers') === param) return;
		goto(`?layers=${param}`, { state: {}, shallow: true, replace: true });
	});

	/** @param {import('#lib/workspace/themes.js').ThemeId} id */
	function solo(id) {
		for (const t of THEMES) on[t.id] = t.id === id;
	}
	/** @param {boolean} value */
	function setAll(value) {
		for (const t of THEMES) on[t.id] = value;
	}

	/** @param {string} key */
	function go(key) {
		const v = VIEWS[key];
		view = key;
		if (v.bounds) map?.fitBounds(v.bounds, { padding: 24, pitch: map.getPitch(), duration: 1500 });
		else if (v.camera) map?.flyTo({ ...v.camera, duration: 2500 });
	}
</script>

<svelte:head>
	<title>Rotterdam · Wind &amp; air workspace</title>
</svelte:head>

<div class="workspace">
	<div class="map" bind:this={container}></div>

	{#if on.plume}
		<div class="banner" title="Gaussian plume screening of reported industrial point sources only: flat terrain, one wind, no chemistry, assumed stack heights. Not air quality, not a health assessment.">
			SCREENING MODEL: industrial point sources only, not air quality
		</div>
	{/if}

	<MapPanel title="Map layers" subtitle="Rotterdam &amp; Rijnmond" wide>
		<div class="shown">
			<span><b>{shown}</b> of {THEMES.length} layers shown</span>
			<button type="button" class="row-button link" onclick={() => setAll(true)} disabled={shown === THEMES.length}>Show all</button>
			<button type="button" class="row-button link" onclick={() => setAll(false)} disabled={shown === 0}>Hide all</button>
		</div>

		<DataSourcePanel {inventoryYear} ondata={(/** @type {any} */ d) => (observations = d)} />

		<div class="section-label">Layers</div>
		<div class="themes">
			{#each THEMES as t (t.id)}
				<ThemeRow theme={t} bind:on={on[t.id]} onsolo={() => solo(t.id)} initiallyOpen={t.id === focus}>
					{#if t.id === 'plume'}
						<PlumeTheme {map} visible={on.plume} {observations} bind:year={inventoryYear} />
					{:else if t.id === 'wind'}
						<WindTheme {map} visible={on.wind} />
					{:else if t.id === 'emissions'}
						<EmissionsTheme {map} visible={on.emissions} />
					{:else if t.id === 'land'}
						<LandTheme {map} visible={on.land} />
					{:else if t.id === 'factories'}
						<FactoriesTheme {map} visible={on.factories} evaluation={on.evaluation} bind:filter={factoryFilter} />
					{:else if t.id === 'evaluation'}
						<EvaluationTheme {map} bind:filter={factoryFilter} />
					{:else if t.id === 'city'}
						<CityTheme {map} visible={on.city} />
					{/if}
				</ThemeRow>
			{/each}
		</div>
		{#if shown === 0}
			<p class="empty">All layers are hidden. Switch one on, or <button type="button" class="row-button link" onclick={() => solo('plume')}>show the plumes</button>.</p>
		{/if}

		<div class="section-label">Zoom to</div>
		<div class="views">
			{#each Object.entries(VIEWS) as [key, v] (key)}
				<button type="button" class:active={view === key} aria-pressed={view === key} onclick={() => go(key)}>{v.label}</button>
			{/each}
		</div>
	</MapPanel>
</div>

<style>
	.workspace { position: relative; height: 100%; }
	.map { position: absolute; inset: 0; }
	.banner {
		position: absolute; bottom: 36px; left: 50%; transform: translateX(-50%); z-index: 3;
		width: max-content; max-width: calc(100% - 32px); padding: .35rem .8rem;
		background: var(--warning-bg); color: var(--warning-ink); border: 1px solid var(--line); border-radius: 4px;
		box-shadow: 0 1px 4px rgba(0, 0, 0, .2); font-weight: 600; font-size: .75rem; line-height: 1.5; text-align: center;
	}
	@media (min-width: 701px) and (min-height: 641px) { .banner { left: calc(50% + 190px); } }
	.shown { display: flex; align-items: center; gap: var(--space-1); padding-top: var(--space-3); font-size: .75rem; color: var(--muted); }
	.shown span { flex: 1; }
	.shown b { color: var(--ink); }
	.link { all: unset; padding: 4px 6px; border-radius: 4px; color: var(--accent); font-weight: 600; text-decoration: underline; text-underline-offset: 2px; cursor: pointer; }
	.link:disabled { color: var(--muted); text-decoration: none; cursor: default; opacity: .6; }
	.link:focus-visible { outline: 2px solid var(--accent); outline-offset: 1px; }
	.views { display: flex; flex-wrap: wrap; gap: 6px; }
	.views button { min-height: 30px !important; padding: 3px 10px !important; font-size: .75rem; }
	.themes { border-bottom: 1px solid var(--line); }
	.empty { margin: var(--space-3) 0 0; font-size: .75rem; color: var(--muted); }
</style>
