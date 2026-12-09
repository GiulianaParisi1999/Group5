<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { openDataset, casesAround } from './data.js';
	import { localToLngLat, lngLatToLocal } from './format.js';
	import { WindParticleLayer } from './particles.js';
	import { LbmSolver } from './lbm.js';
	import { LAWSON, HEAT_RANGE, heatColor, plumeColor, paint } from './overlays.js';
	import { regionalInflow, lineSource, trafficPerMetre, TRAFFIC } from './pollution.js';
	import { loadRegional } from '../plume/regional.js';

	// The wind viewer: buildings, GPU wind particles and ground-level overlays for one
	// windsim-grid dataset. `ws` holds the controls (see WindPanel.svelte); `info` is filled in
	// here for the panel (time labels, the dataset title, whether it is synthetic).
	let { ws, info = $bindable(), dataset: url, regional: regionalUrl } = $props();
	/** @type {any} the regional plume dataset, for the industrial inflow (live mode) */
	let regional = $state.raw(null);
	/** @type {[number, number][]} the traffic line, local metres */
	let streetLine = [];

	/** @type {HTMLDivElement} */
	let container;
	/** @type {import('./data.js').Dataset | null} */
	let data = $state(null);
	/** @type {maplibregl.Map | null} */
	let map = null;
	/** @type {WindParticleLayer | null} */
	let particles = null;
	/** @type {LbmSolver | null} */
	let solver = null;
	let error = $state('');

	const OVERLAYS = /** @type {const} */ (['comfort', 'heat', 'plume']);
	/** @type {Record<string, HTMLCanvasElement>} */
	const canvases = {};

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			style: 'https://tiles.openfreemap.org/styles/positron',
			center: [4.50013, 51.90151],
			zoom: 16,
			pitch: 55,
			bearing: -20,
			maxPitch: 70
		});
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');

		m.on('load', async () => {
			try {
				const d = await openDataset(url);
				setUp(m, d);
				map = m;
				data = d;
				info = { title: d.manifest.title, synthetic: d.manifest.synthetic, notes: d.manifest.notes, times: d.manifest.times, referenceSpeed: d.manifest.cases[0].reference_speed };
			} catch (err) {
				error = /** @type {Error} */ (err).message;
			}
		});
		return () => m.remove();
	});

	/** @param {maplibregl.Map} m @param {import('./data.js').Dataset} d */
	function setUp(m, d) {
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

		// Overlays first, so buildings and particles draw over them.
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
					paint: { 'raster-opacity': id === 'plume' ? 0.85 : 0.7, 'raster-resampling': id === 'comfort' ? 'nearest' : 'linear', 'raster-fade-duration': 0 }
				},
				underLabels
			);
		}

		m.addSource('ws-domain', {
			type: 'geojson',
			data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...coordinates, coordinates[0]]] } }
		});
		m.addLayer({ id: 'ws-domain', type: 'line', source: 'ws-domain', paint: { 'line-color': '#17324a', 'line-width': 1.5, 'line-dasharray': [3, 2] } }, underLabels);

		if (manifest.buildings) {
			m.addSource('ws-buildings', { type: 'geojson', data: d.base + manifest.buildings });
			m.addLayer({
				id: 'ws-buildings',
				type: 'fill-extrusion',
				source: 'ws-buildings',
				paint: { 'fill-extrusion-color': '#d9d6d0', 'fill-extrusion-height': ['get', 'h'], 'fill-extrusion-opacity': 0.9 }
			});
		}

		const line = manifest.sources?.find((s) => s.type === 'line');
		if (line) {
			m.addSource('ws-source', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line.coordinates } } });
			m.addLayer({ id: 'ws-source', type: 'line', source: 'ws-source', layout: { visibility: 'none' }, paint: { 'line-color': '#7b1f6a', 'line-width': 3, 'line-opacity': 0.7 } }, underLabels);
		}

		streetLine = line ? line.coordinates.map(([lon, lat]) => lngLatToLocal(o, lon, lat)) : [];
		particles = new WindParticleLayer({
			id: 'ws-particles',
			origin: o,
			grid: manifest.grid,
			line: line ? line.coordinates.map(([lon, lat]) => lngLatToLocal(o, lon, lat)) : []
		});
		solver = new LbmSolver({ grid: manifest.grid, mask: d.mask, refSpeed: manifest.cases[0].reference_speed });
		particles.solver = solver;
		m.addLayer(particles);
	}

	// Everything that depends on the controls. Fetches the two cases around the direction (once
	// each), then updates the particles and whichever overlays are on.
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
			p.set({ speedScale: scale, playing, windCount: count, plumeCount: plume ? Math.round(count / 3) : 0, live, liveRange: ws.liveRange });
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
				update(m, 'comfort');
			}
			if (heat && !live && manifest.variables.T) {
				const [ta, tb] = await Promise.all([d.variable(a, 'T', time), d.variable(b, 'T', time)]);
				if (mine !== token) return;
				paint(canvases.heat, nx, ny, d.groundMask, (c) => [...heatColor((lerp(ta, tb, c) - HEAT_RANGE[0]) / (HEAT_RANGE[1] - HEAT_RANGE[0])), 255]);
				update(m, 'heat');
			}
			if (plume && !live && manifest.variables.c) {
				const [ca, cb] = await Promise.all([d.variable(a, 'c', time), d.variable(b, 'c', time)]);
				if (mine !== token) return;
				// A line source's excess concentration falls roughly as 1 / wind speed.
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
				update(m, 'plume');
			}
			// Live: comfort and concentration come from the solver (below); heat is precomputed only.
			for (const id of OVERLAYS) m.setLayoutProperty(`ws-${id}`, 'visibility', ws[id] && (!live || id !== 'heat') ? 'visible' : 'none');
			if (m.getLayer('ws-source')) m.setLayoutProperty('ws-source', 'visibility', plume ? 'visible' : 'none');
		})().catch((err) => (error = err.message));
	});

	// Live pollution: the regional industrial plume as inflow, and traffic on the street.
	$effect(() => {
		if (ws.mode !== 'live' || !ws.plume || regional || !regionalUrl) return;
		loadRegional(regionalUrl)
			.then((r) => (regional = r))
			.catch((err) => (error = `Regional plumes: ${err.message}`));
	});
	$effect(() => {
		const { direction, speed, plume, mode } = ws;
		const { regional: onA, traffic: onB, vehicles } = ws.pollution;
		const live = mode === 'live';
		if (!data || !particles || !solver) return;
		const ref = data.manifest.cases[0].reference_speed;
		particles.set({ pollution: live && plume, concW: [onA ? 1 : 0, onB ? ref / Math.max(speed, 0.5) : 0] });
		if (!live || !plume) return;
		// Traffic: released at the reference speed; the weight above scales it to this wind.
		solver.setSource(lineSource(solver.grid, streetLine, trafficPerMetre(vehicles, TRAFFIC.noxGPerKm)));
		if (regional) {
			const inflow = regionalInflow({ regional, pollutant: 'NOx', origin: data.manifest.origin, grid: solver.grid, direction, u10: speed });
			solver.setInflow(inflow.layers, inflow.top);
			// Set the fields, so this effect doesn't depend on what it writes.
			ws.pollutionInfo.inflow = inflow.layers[0];
			ws.pollutionInfo.inflowMax = inflow.max;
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
				if (ws.plume && s.conc) {
					const { a, b } = s.conc;
					const wa = ws.pollution.regional ? 1 : 0;
					const wb = ws.pollution.traffic ? 1 / Math.max(scale, 0.1) : 0;
					const top = ws.liveRange[1];
					let peak = 0;
					let sum = 0;
					let n = 0;
					paint(canvases.plume, nx, ny, d.groundMask, (c) => {
						const v = wa * a[c] + wb * b[c];
						peak = Math.max(peak, v);
						sum += v;
						n++;
						const t = Math.min(v / top, 1);
						if (t < 0.02) return null;
						return [...plumeColor(t), Math.round(255 * Math.min(1, t * 2.5))];
					});
					update(m, 'plume');
					ws.pollutionInfo.peak = peak;
					ws.pollutionInfo.mean = sum / Math.max(n, 1);
				}
				if (ws.comfort) {
					paint(canvases.comfort, nx, ny, d.groundMask, (c) => {
						const speed = Math.hypot(s.u[c], s.v[c]) * scale;
						const cls = LAWSON.find((l) => speed < l.max) ?? LAWSON[LAWSON.length - 1];
						return [...cls.color, 255];
					});
					update(m, 'comfort');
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
	function update(m, id) {
		const src = /** @type {maplibregl.ImageSource} */ (m.getSource(`ws-${id}`));
		src.updateImage({ url: canvases[id].toDataURL() });
	}
</script>

<div class="map" bind:this={container}></div>
{#if ws.mode === 'live'}
	<div class="banner live" title="D3Q19 lattice Boltzmann with a Smagorinsky LES on 5 m cells, in the browser. Not validated against measurements or PALM-4U.">
		LIVE COARSE SOLVER: 5 m lattice Boltzmann, not validated
	</div>
{:else if info?.synthetic}
	<div class="banner" title={info.notes}>PLACEHOLDER PHYSICS: synthetic wind, not simulation results</div>
{/if}
{#if error}
	<div class="error">{error}</div>
{/if}

<style>
	.map {
		position: absolute;
		inset: 0;
	}
	.banner {
		position: absolute;
		bottom: 36px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 10;
		padding: 0.35rem 0.8rem;
		background: #b3261e;
		color: #fff;
		font-weight: 700;
		font-size: 0.85rem;
		letter-spacing: 0.02em;
		white-space: nowrap;
		border-radius: 4px;
		box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
		pointer-events: auto;
	}
	.banner.live {
		background: #a15c00;
	}
	.error {
		position: absolute;
		bottom: 40px;
		left: 50%;
		transform: translateX(-50%);
		z-index: 10;
		padding: 0.4rem 0.8rem;
		background: #fff;
		color: #b3261e;
		border: 1px solid #b3261e;
		border-radius: 4px;
	}
</style>
