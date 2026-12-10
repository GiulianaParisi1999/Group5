<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { gridConcentration, kgPerYearToGPerS } from './gaussian.js';
	import { exposure, sample } from './exposure.js';
	import { PlumeParticleLayer } from './PlumeParticles.js';
	import { concColor, SITE_TYPES, toLngLat, toLocal } from './regional.js';

	// The regional view: stacks, their plumes as particles and a ground-level concentration
	// overlay, CBS squares and sensitive sites. `ps` holds the controls and receives the results
	// (see PlumePanel.svelte); `dataset` is the regional dataset (see regional.js).
	let { ps, dataset, observations = null } = $props();

	/** @type {HTMLDivElement} */
	let container;
	const publicAreas = [
		{ name: 'Het Park', coordinates: [4.4790, 51.9085] },
		{ name: 'Zuiderpark', coordinates: [4.4864, 51.8797] },
		{ name: 'Weena', coordinates: [4.4717, 51.9245] },
		{ name: 'Lijnbaan', coordinates: [4.4764, 51.9210] },
		{ name: 'Binnenrotte', coordinates: [4.4868, 51.9224] },
		{ name: 'Depot Boijmans', coordinates: [4.4729, 51.9153] },
		{ name: 'Kunsthal', coordinates: [4.4738, 51.9108] }
	];
	let publicAreaPeak = $state('');
	const publicAreaBounds = new maplibregl.LngLatBounds();
	for (const { coordinates } of publicAreas) {
		publicAreaBounds.extend([coordinates[0], coordinates[1]]);
	}
	/** @type {maplibregl.Map | null} */
	let map = $state(null);
	/** @type {PlumeParticleLayer | null} */
	let particles = null;
	const canvas = document.createElement('canvas');

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			style: 'https://tiles.openfreemap.org/styles/positron',
			center: [4.3, 51.9],
			zoom: 10.3,
			pitch: 45,
			bearing: 0,
			maxPitch: 70
		});
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		m.on('load', () => {
			setUp(m);
			map = m;
		});
		return () => m.remove();
	});

	/** @param {maplibregl.Map} m */
	function setUp(m) {
		const { grid, origin } = dataset;
		const W = grid.nx * grid.dx;
		const H = grid.ny * grid.dx;
		const corner = (/** @type {number} */ x, /** @type {number} */ y) => toLngLat(origin, grid.x0 + x, grid.y0 + y);
		const coordinates = /** @type {[[number, number], [number, number], [number, number], [number, number]]} */ ([corner(0, H), corner(W, H), corner(W, 0), corner(0, 0)]);
		const underLabels = m.getStyle().layers.find((/** @type {any} */ l) => l.type === 'symbol')?.id;

		canvas.width = canvas.height = 1;
		m.addSource('pl-conc', { type: 'image', url: canvas.toDataURL(), coordinates });
		m.addLayer({ id: 'pl-conc', type: 'raster', source: 'pl-conc', paint: { 'raster-opacity': 0.75, 'raster-fade-duration': 0 } }, underLabels);

		// The computed area: concentrations, residents and sites only inside it (particles go on).
		m.addSource('pl-domain', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...coordinates, coordinates[0]]] } } });
		m.addLayer({ id: 'pl-domain', type: 'line', source: 'pl-domain', paint: { 'line-color': '#17324a', 'line-width': 1.5, 'line-dasharray': [3, 2] } }, underLabels);

		m.addSource('pl-sites', {
			type: 'geojson',
			data: {
				type: 'FeatureCollection',
				features: dataset.sites.map((/** @type {any} */ s, /** @type {number} */ k) => ({
					type: 'Feature',
					id: k,
					properties: { name: s.name, type: s.type, color: SITE_TYPES[s.type]?.color ?? '#555' },
					geometry: { type: 'Point', coordinates: toLngLat(origin, s.x, s.y) }
				}))
			}
		});
		m.addLayer({
			id: 'pl-sites',
			type: 'circle',
			source: 'pl-sites',
			layout: { visibility: 'none' },
			paint: {
				'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 2.5, 15, 6],
				'circle-color': ['get', 'color'],
				'circle-stroke-color': ['case', ['boolean', ['feature-state', 'exposed'], false], '#000', '#fff'],
				'circle-stroke-width': ['case', ['boolean', ['feature-state', 'exposed'], false], 1.5, 0.8]
			}
		});

		m.addSource('pl-stacks', {
			type: 'geojson',
			data: {
				type: 'FeatureCollection',
				features: dataset.sources.map((/** @type {any} */ s) => ({
					type: 'Feature',
					properties: {
						name: s.name,
						sector: s.sector,
						color: dataset.sectorById[s.sector].css,
						detail: `${s.activity}. ${Object.entries(s.emissions)
							.map(([p, v]) => `${p} ${Math.round(Number(v) / 1000).toLocaleString('en-GB')} t`)
							.join(', ')}/year. Stack assumed: ${s.height} m${s.stack_assumed === 'combustion' ? ' (combustion rule)' : ''}.`
					},
					geometry: { type: 'Point', coordinates: [s.lon, s.lat] }
				}))
			}
		});
		m.addLayer({
			id: 'pl-stacks',
			type: 'circle',
			source: 'pl-stacks',
			paint: { 'circle-radius': 4.5, 'circle-color': ['get', 'color'], 'circle-stroke-color': '#222', 'circle-stroke-width': 1 }
		});

		const popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false });
		for (const id of ['pl-stacks', 'pl-sites']) {
			m.on('mouseenter', id, (e) => {
				const f = e.features?.[0];
				if (!f) return;
				m.getCanvas().style.cursor = 'pointer';
				const label = id === 'pl-stacks' ? dataset.sectorById[f.properties.sector].label : (SITE_TYPES[f.properties.type]?.label ?? f.properties.type);
				const el = document.createElement('div');
				const b = document.createElement('b');
				b.textContent = f.properties.name;
				el.append(b, document.createElement('br'), label);
				if (f.properties.detail) {
					const small = document.createElement('div');
					small.style.cssText = 'max-width:240px;font-size:0.75rem;color:#444;margin-top:2px';
					small.textContent = f.properties.detail;
					el.append(small);
				}
				popup.setLngLat(e.lngLat).setDOMContent(el).addTo(m);
			});
			m.on('mouseleave', id, () => {
				m.getCanvas().style.cursor = '';
				popup.remove();
			});
		}

        m.addSource('pl-observed', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        m.addLayer({ id: 'pl-observed', type: 'circle', source: 'pl-observed', paint: {
            'circle-radius': 7, 'circle-color': '#256c50', 'circle-stroke-width': 2, 'circle-stroke-color': '#fafcfb'
        }});
        m.on('click', 'pl-observed', (e) => {
            const feature = e.features?.[0];
            if (!feature) return;
            const props = feature.properties;
            new maplibregl.Popup().setLngLat(e.lngLat).setText(`${props.name}: NO₂ ${props.no2 ?? 'unavailable'}, PM₂.₅ ${props.pm25 ?? 'unavailable'}, PM₁₀ ${props.pm10 ?? 'unavailable'} µg/m³. Observation times are in the data panel.`).addTo(m);
        });

		particles = new PlumeParticleLayer({ id: 'pl-particles', origin });
		m.addLayer(particles);

		m.addSource('pl-public-areas', {
			type: 'geojson',
			data: { type: 'FeatureCollection', features: [] }
		});
		m.addLayer({
			id: 'pl-public-areas',
			type: 'circle',
			source: 'pl-public-areas',
			paint: {
				'circle-radius': ['case', ['get', 'highest'], 10, 5],
				'circle-color': ['case', ['get', 'highest'], '#b83217', '#245e83'],
				'circle-stroke-width': 2,
				'circle-stroke-color': '#fff'
			}
		});
		m.addLayer({
			id: 'pl-public-area-labels',
			type: 'symbol',
			source: 'pl-public-areas',
			layout: {
				'text-field': ['get', 'label'],
				'text-font': ['Noto Sans Regular'],
				'text-size': 12,
				'text-offset': [0, 0.9],
				'text-anchor': 'top',
				'symbol-sort-key': ['case', ['get', 'highest'], 0, 1]
			},
			paint: {
				'text-color': ['case', ['get', 'highest'], '#92280f', '#153b54'],
				'text-halo-color': '#fff',
				'text-halo-width': 2
			}
		});
	}

    $effect(() => {
        const source = map?.getSource('pl-observed');
        if (source) source.setData({ type: 'FeatureCollection', features: (observations?.air_stations?.stations ?? []).map(s => ({
            type: 'Feature', properties: { name: s.name, no2: s.no2_ug_m3, pm25: s.pm25_ug_m3, pm10: s.pm10_ug_m3 },
            geometry: { type: 'Point', coordinates: [s.lon, s.lat] }
        })) });
    });

	// Everything that depends on the controls.
	let exposedIds = new Set();
	$effect(() => {
		const { pollutant, direction, speed, stability, sectors, level, sites, count, playing } = ps;
		const m = map;
		if (!m || !particles) return;
		const p = particles;
		const t0 = performance.now();
		const { grid, origin } = dataset;
		const on = (/** @type {any} */ s) => sectors[s.sector] !== false;
		const stacks = dataset.sources.map((/** @type {any} */ s) => ({
			x: s.x,
			y: s.y,
			height: s.height,
			buoyancy: s.buoyancy,
			q: kgPerYearToGPerS(s.emissions[pollutant] ?? 0),
			color: dataset.sectorById[s.sector].rgb,
			visible: on(s)
		}));
		const met = { u10: speed, direction, stability };
		const [field] = gridConcentration({ sources: stacks.filter((/** @type {any} */ s) => s.visible), grid, met });

		const sampled = publicAreas.map(({ name, coordinates }) => {
			const [lon, lat] = coordinates;
			const [x, y] = toLocal(origin, lon, lat);
			return { name, coordinates, value: sample(field, grid, x, y) };
		});
		const peak = Math.max(...sampled.map(({ value }) => value));
		const format = (/** @type {number} */ value) =>
			value > 0 && value < 0.01 ? '<0.01' : value.toFixed(2);
		const highestNames = sampled.filter(({ value }) => value === peak).map(({ name }) => name);
		publicAreaPeak = peak > 0
			? `${highestNames.join(', ')} · ${format(peak)} µg/m³ ${pollutant}`
			: 'No modeled contribution at the selected locations';
		/** @type {maplibregl.GeoJSONSource} */ (m.getSource('pl-public-areas')).setData({
			type: 'FeatureCollection',
			features: sampled.map(({ name, coordinates, value }) => ({
				type: 'Feature',
				properties: {
					label: `${name} · ${format(value)}`,
					highest: peak > 0 && value === peak
				},
				geometry: { type: 'Point', coordinates }
			}))
		});

		// Overlay: log colour scale between 1/1000 of the level and 10× the level.
		const { nx, ny } = grid;
		canvas.width = nx;
		canvas.height = ny;
		const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
		const img = ctx.createImageData(nx, ny);
		const lo = Math.log10(level / 1000);
		const hi = Math.log10(level * 10);
		let max = 0;
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const c = field[j * nx + i];
				if (c > max) max = c;
				if (!(c > level / 1000)) continue;
				const t = (Math.log10(c) - lo) / (hi - lo);
				const [r, g, b] = concColor(t);
				const o = ((ny - 1 - j) * nx + i) * 4; // north up
				img.data.set([r, g, b, Math.round(255 * Math.min(1, 0.25 + t))], o);
			}
		ctx.putImageData(img, 0, 0);
		/** @type {maplibregl.ImageSource} */ (m.getSource('pl-conc')).updateImage({ url: canvas.toDataURL() });

		const result = exposure({ field, grid, squares: dataset.squares, sites: dataset.sites, level });
		const exposedNow = new Set(result.ranked.filter((s) => s.c >= level).map((/** @type {any} */ s) => s.k));
		for (const id of exposedIds) if (!exposedNow.has(id)) m.setFeatureState({ source: 'pl-sites', id }, { exposed: false });
		for (const id of exposedNow) m.setFeatureState({ source: 'pl-sites', id }, { exposed: true });
		exposedIds = exposedNow;
		m.setLayoutProperty('pl-sites', 'visibility', sites ? 'visible' : 'none');

		p.setStacks(stacks);
		p.set({ u10: speed, direction, stability, count, playing });
		ps.result = { ...result, ranked: result.ranked.slice(0, 15), max, ms: performance.now() - t0, origin };
	});
</script>

<div class="map" bind:this={container}></div>
{#if map}
	<div class="public-areas">
		<button onclick={() => map?.fitBounds(publicAreaBounds, { padding: 55, pitch: 0, maxZoom: 13 })}>
			Zoom to public areas
		</button>
		<p aria-live="polite">Highest at selected locations<br /><strong>{publicAreaPeak}</strong></p>
	</div>
{/if}
<div class="banner" title="Gaussian plume screening of reported industrial point sources only: flat terrain, one wind, no chemistry, assumed stack heights. Not air quality, not a health assessment.">
	SCREENING MODEL: industrial point sources only, not air quality
</div>

<style>
	.map {
		position: absolute;
		inset: 0;
	}
	.public-areas {
		position: absolute;
		top: 12px;
		left: 12px;
		max-width: calc(100% - 65px);
		padding: 0.55rem 0.7rem;
		background: var(--warning-bg);
		color: var(--warning-ink);
		border: 1px solid var(--line);
		border-radius: 4px;
		font-size: 0.8rem;
	}
	.public-areas p {
		margin: 0.4rem 0 0;
	}
	.banner {
		position: absolute;
		bottom: 36px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 3;
		padding: 0.35rem 0.8rem;
		background: var(--warning-bg);
        color: var(--warning-ink);
        border: 1px solid var(--line);
		color: var(--warning-ink);
		font-weight: 600;
		font-size: 0.75rem;
		white-space: normal;
        width: max-content;
        max-width: calc(100% - 32px);
        text-align: center;
        line-height: 1.5;
		border-radius: 4px;
		box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
	}
</style>
