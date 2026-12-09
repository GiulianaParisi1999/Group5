<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import DataSourcePanel from '#lib/DataSourcePanel.svelte';
	import MapPanel from '#lib/MapPanel.svelte';
	import { dataMode } from '#lib/data-source.js';
	import { toLngLat } from '#lib/plume/regional.js';

	/** @type {[[number, number], [number, number]]} */
	const bounds = [[3.95, 51.82], [4.65, 52]];
	let container;
	/** @type {maplibregl.GeoJSONSource | undefined} */
	let windSource = $state.raw();
	let savedDirection = $state(240);
	let savedSpeed = $state(5);
	let forecast = $state(null);
	let wind = $derived($dataMode === 'live' ? forecast : { wind_direction_deg: savedDirection, wind_speed_m_s: savedSpeed });

	onMount(() => {
		const map = new maplibregl.Map({
			container,
			style: 'https://tiles.openfreemap.org/styles/positron',
			bounds,
			fitBoundsOptions: { padding: 28 },
			maxPitch: 70
		});
		map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		map.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		map.on('load', () => {
			map.addSource('wind-arrows', { type: 'geojson', data: { type: 'MultiLineString', coordinates: [] } });
			map.addLayer({ id: 'wind-arrows', type: 'line', source: 'wind-arrows',
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: { 'line-color': '#205641', 'line-width': 2.5 }
			});
			windSource = /** @type {maplibregl.GeoJSONSource} */ (map.getSource('wind-arrows'));
		});
		return () => map.remove();
	});

	$effect(() => {
		/** @type {import('geojson').MultiLineString['coordinates']} */
		const arrows = [];
		if (wind?.wind_speed_m_s > 0) {
			const angle = (wind.wind_direction_deg + 180) * Math.PI / 180;
			const east = Math.sin(angle);
			const north = Math.cos(angle);
			const length = 850 + Math.min(wind.wind_speed_m_s, 30) * 85;
			const [[west, south], [eastBound, northBound]] = bounds;
			for (let row = 1; row <= 5; row++) {
				for (let col = 1; col <= 9; col++) {
					const origin = { lon: west + col / 10 * (eastBound - west), lat: south + row / 6 * (northBound - south) };
					const point = (forward, side = 0) => toLngLat(origin, forward * east + side * north, forward * north - side * east);
					arrows.push([point(-length / 2), point(length / 2)], [point(length * .2, -300), point(length / 2), point(length * .2, 300)]);
				}
			}
		}
		windSource?.setData({ type: 'MultiLineString', coordinates: arrows });
	});
</script>

<svelte:head>
	<title>Citywide wind · Rotterdam</title>
</svelte:head>

<div class="page">
	<div class="map" bind:this={container}></div>
	<MapPanel title="Citywide wind" eyebrow="ROTTERDAM">
		<DataSourcePanel windOnly ondata={(result) => (forecast = result?.weather?.current ?? null)} />
		{#if $dataMode === 'dataset'}
			<label>Wind from <b>{savedDirection}°</b><input type="range" min="0" max="359" bind:value={savedDirection} /></label>
			<label>Speed at 10 m <b>{savedSpeed} m/s</b><input type="range" min="0" max="30" step="0.5" bind:value={savedSpeed} /></label>
		{/if}
		<p>Arrows point downwind. One prevailing wind is shown across Rotterdam and the port. Live wind uses the HARMONIE forecast near Waalhaven.</p>
	</MapPanel>
</div>

<style>
	.page { position: relative; height: 100%; }
	.map { position: absolute; inset: 0; }
	label { display: block; margin: 14px 0; }
	b { float: right; }
	input { width: 100%; }
	p { color: var(--muted); line-height: 1.55; }
</style>
