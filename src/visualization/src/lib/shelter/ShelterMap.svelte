<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { offlineStyle } from '../plume/offline-style.js';
	import { COLOURS, LEVELS, toLonLat } from './scenario.js';

	// The map: every building coloured by the smoke at the chosen moment (outside, or inside as
	// the alerts went out, or inside with per-building advice), the buurten an alert has reached
	// so far, the fire, and the schools, day nurseries and hospitals. No tiles, no fonts: it runs
	// without a network.
	/**
	 * @type {{ d: any, r: any, step: number, mode: 'out' | 'sent' | 'tri', highlight?: number[], focus?: number | null, onpick?: (i: number) => void }}
	 */
	let { d, r, step, mode, highlight = [], focus = null, onpick } = $props();


	/** @type {HTMLDivElement} */
	let container;
	/** @type {maplibregl.Map | null} */
	let map = $state(null);
	const ll = toLonLat(d);

	/** Building polygons from the delta-encoded rings. */
	function buildingsGeoJSON() {
		const b = d.buildings;
		const features = [];
		for (let i = 0; i < b.x.length; i++) {
			const ring = [];
			let x = 0;
			let y = 0;
			const f = b.ring[i];
			for (let k = 0; k < f.length; k += 2) {
				x += f[k];
				y += f[k + 1];
				ring.push(ll(x, y));
			}
			ring.push(ring[0]);
			features.push({ type: 'Feature', id: i, properties: {}, geometry: { type: 'Polygon', coordinates: [ring] } });
		}
		return { type: 'FeatureCollection', features };
	}

	const buurten = {
		type: 'FeatureCollection',
		features: d.buurten.map((/** @type {any} */ b, /** @type {number} */ k) => ({
			type: 'Feature',
			id: k,
			properties: { water: false, name: b.name },
			geometry: { type: 'MultiPolygon', coordinates: b.polys }
		}))
	};

	onMount(() => {
		const style = offlineStyle(buurten);
		/** @type {any} */ (style.sources.wijken).attribution =
			'Buildings: BAG (Kadaster) · Buurten: CBS 2023 · Wind: KNMI 370 · via PDOK';
		const m = new maplibregl.Map({ container, style, center: [5.44, 51.432], zoom: 12, attributionControl: { compact: true } });
		m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		m.on('load', () => {
			m.addLayer(
				{
					id: 'alerted',
					type: 'fill',
					source: 'wijken',
					paint: { 'fill-color': '#e8590c', 'fill-opacity': ['case', ['boolean', ['feature-state', 'alerted'], false], 0.13, 0] }
				},
				'wijk-line'
			);
			m.addLayer({
				id: 'alerted-line',
				type: 'line',
				source: 'wijken',
				paint: { 'line-color': '#e8590c', 'line-width': 2.2, 'line-opacity': ['case', ['boolean', ['feature-state', 'alerted'], false], 0.9, 0] }
			});
			m.addSource('bld', { type: 'geojson', data: /** @type {any} */ (buildingsGeoJSON()) });
			m.addLayer({
				id: 'bld',
				type: 'fill',
				source: 'bld',
				paint: {
					'fill-color': ['match', ['coalesce', ['feature-state', 'lv'], 0], 1, COLOURS[1], 2, COLOURS[2], 3, COLOURS[3], 4, COLOURS[4], 5, COLOURS[5], COLOURS[0]],
					'fill-opacity': ['case', ['>', ['coalesce', ['feature-state', 'lv'], 0], 0], 0.95, 0.55]
				}
			});
			m.addLayer({ id: 'bld-hi', type: 'line', source: 'bld', filter: ['in', ['id'], ['literal', []]], paint: { 'line-color': '#1864ab', 'line-width': 3 } });
			m.addSource('sites', {
				type: 'geojson',
				data: {
					type: 'FeatureCollection',
					features: d.sites.map((/** @type {any} */ s, /** @type {number} */ k) => ({
						type: 'Feature',
						id: k,
						properties: { kind: s.kind, name: s.name, building: s.building },
						geometry: { type: 'Point', coordinates: [s.lon, s.lat] }
					}))
				}
			});
			m.addLayer({
				id: 'sites',
				type: 'circle',
				source: 'sites',
				paint: {
					'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3, 15, 7],
					'circle-color': ['match', ['get', 'kind'], 'school', '#1971c2', 'daycare', '#0ca678', '#c2255c'],
					'circle-stroke-color': '#fff',
					'circle-stroke-width': 1.5
				}
			});
			m.addSource('fire', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [d.origin.lon, d.origin.lat] } } });
			m.addLayer({ id: 'fire-halo', type: 'circle', source: 'fire', paint: { 'circle-radius': 16, 'circle-color': '#ff6b00', 'circle-opacity': 0.25 } });
			m.addLayer({ id: 'fire', type: 'circle', source: 'fire', paint: { 'circle-radius': 7, 'circle-color': '#e03131', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });

			const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false });
			m.on('mouseenter', 'sites', (e) => {
				m.getCanvas().style.cursor = 'pointer';
				const f = /** @type {any} */ (e.features?.[0]);
				if (f) popup.setLngLat(f.geometry.coordinates).setHTML(`<b>${f.properties.name}</b>`).addTo(m);
			});
			m.on('mouseleave', 'sites', () => {
				m.getCanvas().style.cursor = '';
				popup.remove();
			});
			m.on('click', 'bld', (e) => {
				const id = e.features?.[0]?.id;
				if (typeof id === 'number') onpick?.(id);
			});
			m.on('click', 'sites', (e) => {
				const b = /** @type {any} */ (e.features?.[0])?.properties.building;
				if (b >= 0) onpick?.(b);
			});
			map = m;
		});
		return () => m.remove();
	});

	// Building levels: only the ones that change are sent to the map.
	let shown = new Uint8Array(d.buildings.x.length);
	$effect(() => {
		if (!map) return;
		const arr = mode === 'out' ? r.out : mode === 'sent' ? r.sentIn : r.triIn;
		const n = r.n;
		const base = step * n;
		for (let i = 0; i < n; i++) {
			const v = arr[base + i];
			let lv = 0;
			while (lv < LEVELS.length && v >= LEVELS[lv]) lv++;
			if (lv !== shown[i]) {
				map.setFeatureState({ source: 'bld', id: i }, { lv });
				shown[i] = lv;
			}
		}
	});

	// Buurten reached by an alert so far (only in the "as sent" and outdoor views).
	$effect(() => {
		if (!map) return;
		const m = map;
		r.alertOfBuurt.forEach((/** @type {number} */ a, /** @type {number} */ k) =>
			m.setFeatureState({ source: 'wijken', id: k }, { alerted: mode !== 'tri' && a >= 0 && step >= a })
		);
	});

	$effect(() => {
		map?.setFilter('bld-hi', ['in', ['id'], ['literal', highlight]]);
	});

	$effect(() => {
		if (!map || focus === null || focus < 0) return;
		map.flyTo({ center: ll(d.buildings.x[focus], d.buildings.y[focus]), zoom: 15.5 });
	});
</script>

<div class="map" bind:this={container}></div>

<style>
	.map {
		position: absolute;
		inset: 0;
	}
</style>
