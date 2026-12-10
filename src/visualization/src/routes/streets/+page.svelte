<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { resolve } from '$app/paths';
	import { COSTS, SPEED, graph, nearestNode, reach, route, summary } from '#lib/streets/route.js';
	// Served as a file, not bundled: about 5 MB of streets (scripts/street-exposure.js).
	import sintBernardus from '../../../../../data/streets/sint-bernardus.json?url';

	// Streets within 5 km of a school, coloured by the yearly mean NOx from the factories over the
	// EU threshold, and two routes to the school from a point the user clicks: the shortest and the
	// cleanest (least NOx breathed in on the way).

	/** @type {HTMLDivElement} */
	let container;
	let map = /** @type {maplibregl.Map | null} */ ($state(null));
	let net = /** @type {any} */ ($state.raw(null));
	let error = $state('');
	let mode = $state(/** @type {'walk' | 'bike'} */ ('walk'));
	let start = $state(/** @type {[number, number] | null} */ (null));
	let showStreets = $state(true);

	const RAMP = ['#1a9850', '#91cf60', '#fee08b', '#fc8d59', '#d73027'];
	const lineColor = (/** @type {number} */ lo, /** @type {number} */ hi) => [
		'interpolate', ['linear'], ['get', 'nox'],
		...RAMP.flatMap((c, i) => [lo + ((hi - lo) * i) / (RAMP.length - 1), c])
	];

	const adj = $derived(net ? graph(net, mode) : null);
	const schoolNode = $derived(net && adj ? nearestNode(net.nodes, adj, net.school.lon, net.school.lat) : -1);
	// Streets connected to the school's, so a start on a pier or across the water still snaps to a way there.
	const linked = $derived(adj ? reach(adj, schoolNode) : null);
	const routes = $derived.by(() => {
		if (!net || !adj || !start || schoolNode < 0) return null;
		const from = nearestNode(net.nodes, adj, start[0], start[1], linked ?? undefined);
		const shortest = route(adj, net.edges, from, schoolNode, COSTS.shortest);
		const cleanest = route(adj, net.edges, from, schoolNode, COSTS.cleanest);
		if (!shortest || !cleanest) return { none: true };
		return { none: false, shortest: { path: shortest, ...summary(net.edges, shortest) }, cleanest: { path: cleanest, ...summary(net.edges, cleanest) } };
	});

	/** An edge's line as [lon, lat] points. @param {any} e */
	const coords = (e) => {
		const inner = [];
		for (let i = 0; i < e.line.length; i += 2) inner.push([e.line[i], e.line[i + 1]]);
		return [net.nodes[e.a], ...inner, net.nodes[e.b]];
	};
	/** A route as one GeoJSON feature. @param {number[]} path @param {string} kind */
	const routeFeature = (path, kind) => ({
		type: 'Feature',
		properties: { kind },
		geometry: { type: 'MultiLineString', coordinates: path.map((k) => coords(net.edges[k])) }
	});

	/** A circle of `r` metres around a point, as a ring of [lon, lat]. @param {number} lon @param {number} lat @param {number} r */
	function ring(lon, lat, r) {
		const out = [];
		for (let i = 0; i <= 64; i++) {
			const a = (i / 64) * 2 * Math.PI;
			out.push([lon + (r * Math.sin(a)) / (111320 * Math.cos((lat * Math.PI) / 180)), lat + (r * Math.cos(a)) / 111320]);
		}
		return out;
	}

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			style: 'https://tiles.openfreemap.org/styles/positron',
			center: [4.38165, 51.91098],
			zoom: 12.3,
			maxPitch: 70
		});
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		const loaded = new Promise((ok) => m.on('load', ok));
		fetch(sintBernardus)
			.then((r) => {
				if (!r.ok) throw new Error(`HTTP ${r.status}`);
				return r.json();
			})
			.then(async (d) => {
				await loaded;
				net = d;
				setUp(m, d);
				map = m;
			})
			.catch((e) => (error = `Street data unavailable: ${e.message}`));
		return () => m.remove();
	});

	/** @param {maplibregl.Map} m @param {any} d */
	function setUp(m, d) {
		const underLabels = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
		m.addSource('st-radius', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: ring(d.school.lon, d.school.lat, d.radius_m) } } });
		m.addLayer({ id: 'st-radius', type: 'line', source: 'st-radius', paint: { 'line-color': '#17324a', 'line-width': 1.5, 'line-dasharray': [3, 2] } }, underLabels);

		m.addSource('st-streets', {
			type: 'geojson',
			data: {
				type: 'FeatureCollection',
				features: d.edges.map((/** @type {any} */ e) => ({ type: 'Feature', properties: { nox: e.nox, name: e.name }, geometry: { type: 'LineString', coordinates: coords(e) } }))
			}
		});
		m.addLayer(
			{
				id: 'st-streets',
				type: 'line',
				source: 'st-streets',
				layout: { 'line-cap': 'round', 'line-join': 'round' },
				paint: {
					'line-color': /** @type {any} */ (lineColor(d.range[0], d.range[1])),
					'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 15, 3, 18, 6],
					'line-opacity': 0.85
				}
			},
			underLabels
		);

		m.addSource('st-routes', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
		m.addLayer({
			id: 'st-routes-casing',
			type: 'line',
			source: 'st-routes',
			layout: { 'line-cap': 'round', 'line-join': 'round' },
			paint: { 'line-color': '#fff', 'line-width': ['match', ['get', 'kind'], 'cleanest', 9, 7] }
		});
		m.addLayer({
			id: 'st-routes',
			type: 'line',
			source: 'st-routes',
			layout: { 'line-cap': 'round', 'line-join': 'round' },
			paint: {
				'line-color': ['match', ['get', 'kind'], 'cleanest', '#1565c0', '#424242'],
				'line-width': ['match', ['get', 'kind'], 'cleanest', 5, 3.5],
				'line-dasharray': ['match', ['get', 'kind'], 'shortest', ['literal', [2, 1.5]], ['literal', [1, 0]]]
			}
		});

		m.addSource('st-points', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
		m.addLayer({
			id: 'st-points',
			type: 'circle',
			source: 'st-points',
			paint: {
				'circle-radius': ['match', ['get', 'kind'], 'school', 9, 7],
				'circle-color': ['match', ['get', 'kind'], 'school', '#1f77b4', '#fff'],
				'circle-stroke-color': ['match', ['get', 'kind'], 'school', '#fff', '#1565c0'],
				'circle-stroke-width': 3
			}
		});
		m.addLayer({
			id: 'st-points-label',
			type: 'symbol',
			source: 'st-points',
			layout: { 'text-field': ['get', 'label'], 'text-size': 12, 'text-offset': [0, 1.4], 'text-anchor': 'top', 'text-font': ['Noto Sans Bold'] },
			paint: { 'text-color': '#17324a', 'text-halo-color': '#fff', 'text-halo-width': 1.5 }
		});

		const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false });
		m.on('mousemove', 'st-streets', (e) => {
			const p = e.features?.[0]?.properties;
			if (!p) return;
			popup.setLngLat(e.lngLat).setText(`${p.name || 'Unnamed way'}: ${Number(p.nox).toFixed(2)} µg/m³ NOx a year`).addTo(m);
		});
		m.on('mouseleave', 'st-streets', () => popup.remove());
		m.on('click', (e) => (start = [e.lngLat.lng, e.lngLat.lat]));
		m.getCanvas().style.cursor = 'crosshair';
	}

	$effect(() => {
		if (!map || !net) return;
		const points = [{ type: 'Feature', properties: { kind: 'school', label: net.school.name }, geometry: { type: 'Point', coordinates: [net.school.lon, net.school.lat] } }];
		if (start) points.push({ type: 'Feature', properties: { kind: 'start', label: 'Start' }, geometry: { type: 'Point', coordinates: start } });
		/** @type {maplibregl.GeoJSONSource} */ (map.getSource('st-points')).setData(/** @type {any} */ ({ type: 'FeatureCollection', features: points }));
		const r = routes;
		const features = r && !r.none ? [routeFeature(r.shortest.path, 'shortest'), routeFeature(r.cleanest.path, 'cleanest')] : [];
		/** @type {maplibregl.GeoJSONSource} */ (map.getSource('st-routes')).setData(/** @type {any} */ ({ type: 'FeatureCollection', features }));
	});

	$effect(() => {
		if (map?.getLayer('st-streets')) map.setLayoutProperty('st-streets', 'visibility', showStreets ? 'visible' : 'none');
	});

	const km = (/** @type {number} */ m) => (m / 1000).toFixed(2);
	const minutes = (/** @type {number} */ m) => Math.round((m / 1000 / SPEED[mode]) * 60);
	const gradient = `linear-gradient(to right, ${RAMP.join(', ')})`;
</script>

<svelte:head>
	<title>Streets around {net?.school.name ?? 'the school'} · Rotterdam</title>
</svelte:head>

<div class="page">
	<div class="map" bind:this={container}></div>

	<section class="panel">
		<a class="back" href={resolve('/pollutants')}>← Evaluation of pollutants</a>
		<h2>Streets around {net?.school.name ?? 'the school'}</h2>
		{#if error}
			<p class="err">{error}</p>
		{:else if !net}
			<p>Loading streets…</p>
		{:else}
			<p>
				Every street within {net.radius_m / 1000} km of the school, coloured by the yearly mean NOx from {net.industries.join(', ')}.
				<b>Click the map</b> to choose a start, such as home: the panel compares the shortest way to school with the cleanest.
			</p>

			<div class="modes" role="group" aria-label="Travel mode">
				<button class:active={mode === 'walk'} aria-pressed={mode === 'walk'} onclick={() => (mode = 'walk')}>On foot</button>
				<button class:active={mode === 'bike'} aria-pressed={mode === 'bike'} onclick={() => (mode = 'bike')}>By bike</button>
			</div>

			<label class="check"><input type="checkbox" bind:checked={showStreets} /> Streets coloured by NOx</label>
			<div class="legend">
				<div class="bar" style:background={gradient}></div>
				<div class="ticks"><span>{net.range[0].toFixed(2)}</span><span>{net.range[1].toFixed(2)} µg/m³ a year</span></div>
			</div>

			{#if routes?.none}
				<p class="err">No {mode === 'walk' ? 'walking' : 'cycling'} route from there to the school on these streets. Try a point on a street inside the circle.</p>
			{:else if routes}
				{@const s = routes.shortest}
				{@const c = routes.cleanest}
				{@const saved = s.dose > 0 ? Math.round((1 - c.dose / s.dose) * 100) : 0}
				<table>
					<thead><tr><th></th><th><i class="key short"></i>Shortest</th><th><i class="key clean"></i>Cleanest</th></tr></thead>
					<tbody>
						<tr><td>Distance</td><td>{km(s.len)} km</td><td>{km(c.len)} km</td></tr>
						<tr><td>Time</td><td>{minutes(s.len)} min</td><td>{minutes(c.len)} min</td></tr>
						<tr><td>Mean NOx on the way</td><td>{s.nox.toFixed(3)}</td><td>{c.nox.toFixed(3)}</td></tr>
					</tbody>
				</table>
				{#if c.path.join() === s.path.join() || saved < 1}
					<p class="verdict">From here the shortest way is also (practically) the cleanest.</p>
				{:else}
					<p class="verdict">
						The cleanest way breathes in <b>{saved} % less</b> NOx from these factories, for {Math.round(c.len - s.len)} m
						({minutes(c.len) - minutes(s.len)} min) more.
					</p>
				{/if}
			{:else}
				<p class="hint">Click the map to choose a start.</p>
			{/if}

			<p class="note">
				NOx breathed in on the way: length × NOx, the same for any speed in a mode. Yearly means from the Regional plumes model on every hour of {net.year}'s
				weather; industrial NOx only, at most {net.range[1].toFixed(2)} µg/m³, far below the EU annual limit for NO₂ (40 µg/m³, 20 from 2030). Traffic,
				which dominates air at street level, is not included. One-way streets are not considered.
			</p>
			<p class="note">
				{#each net.attribution as a, i (a.name)}{i ? ' · ' : ''}<a href={a.url} target="_blank" rel="noreferrer">{a.name}</a> ({a.licence}){/each}
			</p>
		{/if}
	</section>
</div>

<style>
	.page { position: relative; height: 100%; }
	.map { width: 100%; height: 100%; }
	.panel {
		position: absolute; top: 16px; left: 16px; max-height: calc(100% - 32px); overflow-y: auto; z-index: 10; width: min(320px, calc(100% - 32px));
		display: flex; flex-direction: column; gap: 8px; padding: 14px 16px; background: var(--surface); color: var(--ink);
		border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, .12); box-sizing: border-box;
	}
	h2 { margin: 0; font-size: 1rem; }
	p { margin: 0; font-size: .8125rem; line-height: 1.5; }
	.back { font-size: .75rem; }
	.modes { display: flex; gap: 6px; }
	.modes button { flex: 1; padding: 5px 8px; border: 1px solid var(--line); border-radius: 4px; background: var(--surface); color: var(--ink); cursor: pointer; font: inherit; font-size: .8125rem; }
	.modes button.active { background: var(--accent); border-color: var(--accent); color: #fff; }
	.check { display: flex; align-items: center; gap: 6px; font-size: .8125rem; cursor: pointer; }
	.legend .bar { height: 7px; border-radius: 2px; }
	.legend .ticks { display: flex; justify-content: space-between; font-size: .6875rem; margin-top: 4px; color: var(--muted); }
	table { width: 100%; border-collapse: collapse; font-size: .75rem; font-variant-numeric: tabular-nums; }
	th, td { padding: 5px 0; border-bottom: 1px solid var(--line); text-align: left; }
	th:not(:first-child), td:not(:first-child) { text-align: right; }
	.key { display: inline-block; width: 14px; height: 0; margin-right: 4px; vertical-align: middle; }
	.key.short { border-top: 3px dashed #424242; }
	.key.clean { border-top: 4px solid #1565c0; }
	.verdict { font-size: .8125rem; }
	.hint { color: var(--muted); }
	.note { font-size: .6875rem; color: var(--muted); }
	.err { color: #b3261e; }
</style>
