<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { addIndustryLayers, showIndustry } from '#lib/industry.js';

	// Industrial areas: where Rotterdam's factories, plants and port terminals are, marked in red.

	/** @type {Record<string, { label: string, bounds: [[number, number], [number, number]] }>} */
	const VIEWS = {
		all: { label: 'Whole region', bounds: [[4.0, 51.85], [4.61, 52.01]] },
		port: { label: 'Maasvlakte & Europoort', bounds: [[4.0, 51.92], [4.2, 51.99]] },
		botlek: { label: 'Botlek & Pernis', bounds: [[4.24, 51.86], [4.42, 51.9]] },
		city: { label: 'City', bounds: [[4.42, 51.87], [4.56, 51.95]] }
	};

	/** @type {HTMLDivElement} */
	let container;
	let map = /** @type {maplibregl.Map | null} */ ($state(null));
	let visible = $state(true);
	let view = $state('all');

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			// A free vector basemap from OpenFreeMap, built on OpenStreetMap data. No API key.
			style: 'https://tiles.openfreemap.org/styles/positron',
			bounds: VIEWS.all.bounds,
			fitBoundsOptions: { padding: 20 },
			maxPitch: 70
		});
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		m.on('load', () => {
			const underLabels = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
			addIndustryLayers(m, underLabels);
			map = m;
		});
		return () => m.remove();
	});

	$effect(() => {
		if (map) showIndustry(map, visible);
	});

	/** @param {string} key */
	function go(key) {
		view = key;
		map?.fitBounds(VIEWS[key].bounds, { padding: 20, duration: 1500 });
	}
</script>

<svelte:head>
	<title>Industrial areas · Rotterdam</title>
</svelte:head>

<div class="page">
	<div class="map" bind:this={container}></div>

	<section class="panel">
		<h2>Industrial areas</h2>
		<p>Factories, refineries, plants and port terminals, marked in red.</p>

		<label class="check">
			<input type="checkbox" bind:checked={visible} />
			<i class="swatch"></i> Show industrial areas
		</label>

		<div class="views">
			{#each Object.entries(VIEWS) as [key, v] (key)}
				<button class:active={view === key} onclick={() => go(key)}>{v.label}</button>
			{/each}
		</div>

		<p class="note">
			Source: OpenStreetMap <code>landuse=industrial</code>, from the basemap's vector tiles. Click an area for details.
		</p>
	</section>
</div>

<style>
	.page { position: relative; height: 100%; }
	.map { width: 100%; height: 100%; }
	.panel {
		position: absolute; top: 16px; left: 16px; z-index: 10; width: min(280px, calc(100% - 32px));
		padding: 14px 16px; background: var(--surface); color: var(--ink);
		border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, .12);
	}
	h2 { margin: 0 0 4px; font-size: 1rem; }
	p { margin: 0 0 12px; font-size: .8125rem; line-height: 1.5; color: var(--muted); }
	.check { display: flex; align-items: center; gap: 6px; font-size: .8125rem; cursor: pointer; }
	.swatch { width: 12px; height: 12px; border-radius: 2px; background: rgba(211, 47, 47, .45); border: 1px solid #d32f2f; }
	.views { display: flex; flex-wrap: wrap; gap: 6px; margin: 12px 0; }
	.views button {
		padding: 4px 8px; font-size: .75rem; cursor: pointer; border-radius: 4px;
		border: 1px solid var(--line); background: var(--surface); color: var(--ink);
	}
	.views button.active { background: var(--accent); border-color: var(--accent); color: #fff; }
	.note { margin: 0; font-size: .6875rem; }
</style>
