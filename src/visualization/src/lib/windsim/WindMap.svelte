<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { openDataset, casesAround } from './data.js';
	import { localToLngLat, lngLatToLocal } from './format.js';
	import { WindParticleLayer } from './particles.js';
	import { LbmSolver } from './lbm.js';
	import { LAWSON, HEAT_RANGE, heatColor, plumeColor, paint } from './overlays.js';
	import { datasetBaseUrl } from './api.js';
	import { dataMode } from '../data-source.js';

	let {
		ws,
		info = $bindable(),
		fallbackDataset,
		compliance = null,
		sitingResult = null,
		exposure = null
	} = $props();

	/** @type {HTMLDivElement} */
	let container;
	/** @type {import('./data.js').Dataset | null} */
	let data = $state(null);
	/** @type {maplibregl.Map | null} */
	let map = $state(null);
	/** @type {WindParticleLayer | null} */
	let particles = null;
	/** @type {LbmSolver | null} */
	let solver = null;
	let error = $state('');
	let loadedDistrict = '';

	const OVERLAYS = /** @type {const} */ (['comfort', 'heat', 'plume']);
	/** @type {Record<string, HTMLCanvasElement>} */
	const canvases = {};

	const EMPTY_FC = /** @type {import('geojson').FeatureCollection} */ ({ type: 'FeatureCollection', features: [] });

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			style: 'https://tiles.openfreemap.org/styles/positron',
			center: [4.448, 51.8915],
			zoom: 15.2,
			pitch: 52,
			bearing: -15,
			maxPitch: 70
		});
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');

		m.on('click', (e) => {
			if (ws.tab === 'siting') {
				ws.sitingLon = Number(e.lngLat.lng.toFixed(6));
				ws.sitingLat = Number(e.lngLat.lat.toFixed(6));
			}
		});

		m.on('load', () => {
			map = m;
		});

		return () => m.remove();
	});

	/** @param {maplibregl.Map} m */
	function clearDatasetLayers(m) {
		for (const id of [
			'ws-particles',
			'ws-siting-point',
			'ws-receptors',
			'ws-stations',
			'ws-emitters',
			'ws-hotspot',
			'ws-exposure',
			'ws-buildings',
			'ws-source',
			'ws-domain',
			'ws-comfort',
			'ws-heat',
			'ws-plume'
		]) {
			if (m.getLayer(id)) m.removeLayer(id);
		}
		for (const src of [
			'ws-siting-point',
			'ws-receptors',
			'ws-stations',
			'ws-emitters',
			'ws-hotspot',
			'ws-exposure',
			'ws-buildings',
			'ws-source',
			'ws-domain',
			'ws-comfort',
			'ws-heat',
			'ws-plume'
		]) {
			if (m.getSource(src)) m.removeSource(src);
		}
		particles = null;
	}

	/** @param {maplibregl.Map} m @param {import('./data.js').Dataset} d */
	function setUp(m, d) {
		clearDatasetLayers(m);
		const { manifest } = d;
		const { nx, ny, dx, dy } = manifest.grid;
		const o = manifest.origin;
		const corner = (/** @type {number} */ x, /** @type {number} */ y) => localToLngLat(o, x, y);
		const W = nx * dx;
		const H = ny * dy;
		const coordinates = /** @type {[[number, number], [number, number], [number, number], [number, number]]} */ ([
			corner(0, H),
			corner(W, H),
			corner(W, 0),
			corner(0, 0)
		]);
		const underLabels = m.getStyle().layers.find((/** @type {any} */ l) => l.type === 'symbol')?.id;
		if (m.getLayer('building')) m.setLayoutProperty('building', 'visibility', 'none');

		for (const id of OVERLAYS) {
			canvases[id] = document.createElement('canvas');
			paint(canvases[id], 1, 1, new Uint8Array(1), () => null);
			m.addSource(`ws-${id}`, { type: 'image', url: canvases[id].toDataURL(), coordinates });
			m.addLayer(
				{
					id: `ws-${id}`,
					type: 'raster',
					source: `ws-${id}`,
					layout: { visibility: 'none' },
					paint: {
						'raster-opacity': id === 'plume' ? 0.85 : 0.7,
						'raster-resampling': id === 'comfort' ? 'nearest' : 'linear',
						'raster-fade-duration': 0
					}
				},
				underLabels
			);
		}

		m.addSource('ws-exposure', { type: 'geojson', data: EMPTY_FC });
		m.addLayer(
			{
				id: 'ws-exposure',
				type: 'fill',
				source: 'ws-exposure',
				layout: { visibility: 'none' },
				paint: { 'fill-color': ['get', 'color'], 'fill-opacity': 0.36, 'fill-outline-color': 'rgba(255,255,255,0.35)' }
			},
			underLabels
		);

		m.addSource('ws-domain', {
			type: 'geojson',
			data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...coordinates, coordinates[0]]] } }
		});
		m.addLayer(
			{ id: 'ws-domain', type: 'line', source: 'ws-domain', paint: { 'line-color': '#17324a', 'line-width': 1.5, 'line-dasharray': [3, 2] } },
			underLabels
		);

		if (manifest.buildings) {
			m.addSource('ws-buildings', { type: 'geojson', data: d.base + manifest.buildings });
			m.addLayer({
				id: 'ws-buildings',
				type: 'fill-extrusion',
				source: 'ws-buildings',
				paint: { 'fill-extrusion-color': '#d9d6d0', 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.88 }
			});
		}

		const line = manifest.sources?.find((s) => s.type === 'line');
		if (line) {
			m.addSource('ws-source', {
				type: 'geojson',
				data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line.coordinates } }
			});
			m.addLayer(
				{ id: 'ws-source', type: 'line', source: 'ws-source', layout: { visibility: 'none' }, paint: { 'line-color': '#7b1f6a', 'line-width': 3, 'line-opacity': 0.7 } },
				underLabels
			);
		}

		particles = new WindParticleLayer({
			id: 'ws-particles',
			origin: o,
			grid: manifest.grid,
			line: line ? line.coordinates.map(([lon, lat]) => lngLatToLocal(o, lon, lat)) : []
		});
		solver = new LbmSolver({ grid: manifest.grid, mask: d.mask, refSpeed: manifest.cases[0].reference_speed });
		particles.solver = solver;
		m.addLayer(particles);

		// Operational overlays: industrial emitters, Luchtmeetnet stations, hotspot, factory siting & receptors.
		m.addSource('ws-emitters', { type: 'geojson', data: EMPTY_FC });
		m.addLayer({
			id: 'ws-emitters',
			type: 'circle',
			source: 'ws-emitters',
			paint: {
				'circle-radius': ['case', ['==', ['get', 'status'], 'Investigation Recommended'], 9, 6],
				'circle-color': ['case', ['==', ['get', 'status'], 'Investigation Recommended'], '#b3261e', '#6a1b9a'],
				'circle-stroke-width': 2,
				'circle-stroke-color': '#ffffff'
			}
		});

		m.addSource('ws-stations', { type: 'geojson', data: EMPTY_FC });
		m.addLayer({
			id: 'ws-stations',
			type: 'circle',
			source: 'ws-stations',
			paint: {
				'circle-radius': 6,
				'circle-color': ['case', ['get', 'breaches_limit'], '#e65100', '#0277bd'],
				'circle-stroke-width': 2,
				'circle-stroke-color': '#ffffff'
			}
		});

		m.addSource('ws-hotspot', { type: 'geojson', data: EMPTY_FC });
		m.addLayer({
			id: 'ws-hotspot',
			type: 'circle',
			source: 'ws-hotspot',
			paint: {
				'circle-radius': 16,
				'circle-color': 'rgba(179, 38, 30, 0.18)',
				'circle-stroke-width': 2,
				'circle-stroke-color': '#b3261e'
			}
		});

		m.addSource('ws-receptors', { type: 'geojson', data: EMPTY_FC });
		m.addLayer({
			id: 'ws-receptors',
			type: 'circle',
			source: 'ws-receptors',
			paint: {
				'circle-radius': 6,
				'circle-color': ['case', ['get', 'exceeds_limit'], '#d32f2f', '#388e3c'],
				'circle-stroke-width': 1.5,
				'circle-stroke-color': '#ffffff'
			}
		});

		m.addSource('ws-siting-point', { type: 'geojson', data: EMPTY_FC });
		m.addLayer({
			id: 'ws-siting-point',
			type: 'circle',
			source: 'ws-siting-point',
			paint: {
				'circle-radius': 9,
				'circle-color': ['get', 'color'],
				'circle-stroke-width': 2.5,
				'circle-stroke-color': '#ffffff'
			}
		});

		const center = corner(W / 2, H / 2);
		m.flyTo({ center, zoom: 15.1, essential: false });
	}

	// Reload windsim-grid dataset whenever the user switches district.
	let loadToken = 0;
	$effect(() => {
		const m = map;
		const district = ws.district;
		const mode = $dataMode;
		const key = `${mode}/${district}`;
		if (!m || key === loadedDistrict) return;
		const mine = ++loadToken;
		error = '';
		loadedDistrict = '';
		data = null;
		token++;
		info = null;
		clearDatasetLayers(m);
		(async () => {
			const d = await openDataset(mode === 'dataset' ? fallbackDataset : datasetBaseUrl(district, 'live'));
			if (mine !== loadToken) return;
			setUp(m, d);
			data = d;
			loadedDistrict = key;
			info = {
				title: d.manifest.title,
				synthetic: d.manifest.synthetic,
				dataMode: mode,
				dataSource: d.manifest.data_source,
				notes: d.manifest.notes,
				times: d.manifest.times,
				referenceSpeed: d.manifest.cases[0].reference_speed
			};
		})().catch(() => { if (mine === loadToken) error = mode === 'live' ? 'Live geometry unavailable. Retry the source or select Saved datasets.' : 'Saved dataset unavailable. Regenerate the local wind files.'; });
		return () => { loadToken++; };
	});

	// Update GPU wind particles and ground raster overlays on control changes.
	let token = 0;
	$effect(() => {
		const { direction, speed, time, comfort, heat, plume, count, playing, mode } = ws;
		const live = mode === 'live';
		if (!data || !particles || !map) return;
		const d = data;
		const p = particles;
		const m = map;
		const mine = ++token;
		(async () => {
			const { manifest } = d;
			const ref = manifest.cases[0].reference_speed;
			const scale = speed / ref;
			const { a, b, mix } = casesAround(manifest.cases, direction);
			const ped = manifest.variables.T?.height ?? manifest.variables.c?.height ?? 1.75;
			const [wa, wb] = await Promise.all([d.wind(a, ped), d.wind(b, ped)]);
			if (mine !== token) return;
			p.addField(a, wa.rgba);
			p.addField(b, wb.rgba);
			p.useFields(a, b, mix);
			p.set({ speedScale: scale, playing, windCount: count, plumeCount: plume ? Math.round(count / 3) : 0, live });
			if (solver && solver.direction !== direction) p.set({ settled: false });
			solver?.setDirection(direction);

			const { nx, ny } = manifest.grid;
			const n2 = nx * ny;
			const lerp = (/** @type {Float32Array} */ x, /** @type {Float32Array} */ y, /** @type {number} */ c) => x[c] * (1 - mix) + y[c] * mix;

			if (comfort && !live) {
				paint(canvases.comfort, nx, ny, d.groundMask, (c) => {
					const s = Math.hypot(lerp(wa.pedU, wb.pedU, c), lerp(wa.pedV, wb.pedV, c)) * scale;
					const cls = LAWSON.find((l) => s < l.max) ?? LAWSON[LAWSON.length - 1];
					return [...cls.color, 255];
				});
				updateImage(m, 'comfort');
			}
			if (heat && !live && manifest.variables.T) {
				const [ta, tb] = await Promise.all([d.variable(a, 'T', time), d.variable(b, 'T', time)]);
				if (mine !== token) return;
				paint(canvases.heat, nx, ny, d.groundMask, (c) => [
					...heatColor((lerp(ta, tb, c) - HEAT_RANGE[0]) / (HEAT_RANGE[1] - HEAT_RANGE[0])),
					255
				]);
				updateImage(m, 'heat');
			}
			if (plume && !live && manifest.variables.c) {
				const [ca, cb] = await Promise.all([d.variable(a, 'c', time), d.variable(b, 'c', time)]);
				if (mine !== token) return;
				const conc = new Float32Array(n2);
				let background = Infinity;
				for (let c = 0; c < n2; c++) background = Math.min(background, lerp(ca, cb, c));
				for (let c = 0; c < n2; c++) conc[c] = background + (lerp(ca, cb, c) - background) / Math.max(scale, 0.25);
				const range = /** @type {[number, number]} */ ([background, background + 60]);
				ws.concRange = range;
				p.setConcentration(conc, range);
				paint(canvases.plume, nx, ny, d.groundMask, (c) => {
					const t = (conc[c] - range[0]) / (range[1] - range[0]);
					if (t < 0.03) return null;
					return [...plumeColor(t), Math.round(255 * Math.min(1, t * 2.5))];
				});
				updateImage(m, 'plume');
			}
			// Live: only comfort (from the solver, below); heat and concentration are precomputed only.
			for (const id of OVERLAYS) m.setLayoutProperty(`ws-${id}`, 'visibility', ws[id] && (!live || id === 'comfort') ? 'visible' : 'none');
			if (m.getLayer('ws-source')) m.setLayoutProperty('ws-source', 'visibility', plume ? 'visible' : 'none');
		})().catch((err) => { if (mine === token) error = err.message; });
	});

	// Sync GeoJSON markers for compliance emitters/stations, exposure tiers, and factory siting.
	$effect(() => {
		const m = map;
		if (!m || !data) return;

		const emitSrc = /** @type {maplibregl.GeoJSONSource | undefined} */ (m.getSource('ws-emitters'));
		if (emitSrc) {
			const features = (compliance?.facilities ?? []).map((/** @type {any} */ f) => ({
				type: 'Feature',
				properties: { name: f.name, status: f.status },
				geometry: { type: 'Point', coordinates: [f.lon, f.lat] }
			}));
			emitSrc.setData(/** @type {any} */ ({ type: 'FeatureCollection', features }));
		}

		const stSrc = /** @type {maplibregl.GeoJSONSource | undefined} */ (m.getSource('ws-stations'));
		if (stSrc) {
			const features = (compliance?.stations ?? []).map((/** @type {any} */ s) => ({
				type: 'Feature',
				properties: { name: s.name, breaches_limit: Boolean(s.breaches_limit) },
				geometry: { type: 'Point', coordinates: [s.lon, s.lat] }
			}));
			stSrc.setData(/** @type {any} */ ({ type: 'FeatureCollection', features }));
		}

		const hotSrc = /** @type {maplibregl.GeoJSONSource | undefined} */ (m.getSource('ws-hotspot'));
		if (hotSrc) {
			hotSrc.setData(
				compliance?.hotspot
					? /** @type {any} */ ({
							type: 'FeatureCollection',
							features: [{ type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [compliance.hotspot.lon, compliance.hotspot.lat] } }]
						})
					: EMPTY_FC
			);
		}

		const expSrc = /** @type {maplibregl.GeoJSONSource | undefined} */ (m.getSource('ws-exposure'));
		if (expSrc && m.getLayer('ws-exposure')) {
			expSrc.setData(exposure?.zones ?? EMPTY_FC);
			const showExp = ws.showExposure || ws.tab === 'exposure';
			m.setLayoutProperty('ws-exposure', 'visibility', showExp ? 'visible' : 'none');
		}

		const recSrc = /** @type {maplibregl.GeoJSONSource | undefined} */ (m.getSource('ws-receptors'));
		if (recSrc) {
			const features =
				ws.tab === 'siting'
					? (sitingResult?.impacted_receptors ?? []).map((/** @type {any} */ r) => ({
							type: 'Feature',
							properties: { kind: r.kind, exceeds_limit: Boolean(r.exceeds_limit) },
							geometry: { type: 'Point', coordinates: [r.lon, r.lat] }
						}))
					: [];
			recSrc.setData(/** @type {any} */ ({ type: 'FeatureCollection', features }));
		}

		const sitSrc = /** @type {maplibregl.GeoJSONSource | undefined} */ (m.getSource('ws-siting-point'));
		if (sitSrc) {
			if (ws.tab === 'siting' && ws.sitingLon != null && ws.sitingLat != null) {
				const v = sitingResult?.verdict;
				const color = v === 'Cannot Build' ? '#c62828' : v === 'Restricted' ? '#ef6c00' : '#2e7d32';
				sitSrc.setData(/** @type {any} */ ({
					type: 'FeatureCollection',
					features: [{ type: 'Feature', properties: { color }, geometry: { type: 'Point', coordinates: [ws.sitingLon, ws.sitingLat] } }]
				}));
			} else {
				sitSrc.setData(EMPTY_FC);
			}
		}
	});

	// Live solver: once a second, read the pedestrian-level wind back from the GPU for the
	// comfort map and the panel's progress numbers.
	$effect(() => {
		if (ws.mode !== 'live' || !data || !particles || !map) return;
		const d = data;
		const p = particles;
		const m = map;
		const { nx, ny } = d.manifest.grid;
		let lastSteps = solver?.steps ?? 0;
		let lastTime = performance.now();
		let lastMean = 0;
		const id = setInterval(() => {
			p.requestSlice(1.75, (s) => {
				if (!solver) return;
				const now = performance.now();
				if (solver.steps < lastSteps) lastSteps = lastMean = 0; // restarted
				const stepsPerSec = ((solver.steps - lastSteps) / (now - lastTime)) * 1000;
				lastSteps = solver.steps;
				lastTime = now;
				if (!s) {
					ws.solver = { steps: solver.steps, stepsPerSec: 0, change: 0, error: solver.error ?? '' };
					return;
				}
				const scale = ws.speed / d.manifest.cases[0].reference_speed;
				let sum = 0;
				let n = 0;
				for (let c = 0; c < nx * ny; c++)
					if (!d.groundMask[c]) {
						sum += Math.hypot(s.u[c], s.v[c]);
						n++;
					}
				const mean = sum / Math.max(n, 1);
				// Settled: at least two flow-throughs of the grid, and the mean barely changing.
				const flowThroughs = (solver.steps * solver.u0) / nx;
				const change = lastMean && flowThroughs >= 2 ? Math.abs(mean - lastMean) / mean : 1;
				ws.solver = { steps: solver.steps, stepsPerSec, change, error: solver.error ?? '' };
				p.set({ settled: change < 0.005 });
				lastMean = mean;
				if (ws.comfort) {
					paint(canvases.comfort, nx, ny, d.groundMask, (c) => {
						const speed = Math.hypot(s.u[c], s.v[c]) * scale;
						const cls = LAWSON.find((l) => speed < l.max) ?? LAWSON[LAWSON.length - 1];
						return [...cls.color, 255];
					});
					updateImage(m, 'comfort');
				}
			});
		}, 1000);
		return () => clearInterval(id);
	});

	/** Start the live solver again from the inflow profile. */
	export function resetSolver() {
		solver?.reset();
	}
	/** @param {maplibregl.Map} m @param {string} id */
	function updateImage(m, id) {
		const src = /** @type {maplibregl.ImageSource} */ (m.getSource(`ws-${id}`));
		src.updateImage({ url: canvases[id].toDataURL() });
	}
</script>

<div class="map" class:crosshair={ws.tab === 'siting'} bind:this={container}></div>
{#if ws.mode === 'live' && info}
	<div class="banner live" title="D3Q19 lattice Boltzmann with a Smagorinsky LES on 5 m cells, in the browser. Not validated against measurements or PALM-4U.">
		GPU wind model · 5 m cells · Not validated
	</div>
{:else if info?.synthetic}
	<div class="banner" title={info.notes}>Saved illustrative fields · Not measured wind or air quality</div>
{/if}
{#if error}
	<div class="error" role="alert">{error}</div>
{/if}

<style>
	.map {
		position: absolute;
		inset: 0;
	}
	.map.crosshair {
		cursor: crosshair;
	}
	.banner {
		position: absolute;
		bottom: 36px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 3;
		padding: 0.35rem 0.8rem;
		background: var(--warning-bg);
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
	.banner.live {
		background: var(--warning-bg);
        color: var(--warning-ink);
        border: 1px solid var(--line);
	}
	.error {
		position: absolute;
		bottom: 80px;
        width: max-content;
        max-width: calc(100% - 32px);
        font-size: .8125rem;
		left: 50%;
		transform: translateX(-50%);
		z-index: 10;
		padding: 0.4rem 0.8rem;
		background: var(--surface);
		color: #b3261e;
		border: 1px solid #b3261e;
		border-radius: 4px;
	}
</style>
