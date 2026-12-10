<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { gridConcentration, kgPerYearToGPerS } from './gaussian.js';
	import { exposure } from './exposure.js';
	import { combine, unitFieldsInWorker } from './climate.js';
	import { isStagnant, metOf } from './episode.js';
	import { PlumeParticleLayer } from './PlumeParticles.js';
	import { concColor, SITE_TYPES, toLngLat } from './regional.js';
	import { addCity3D, addOsmBuildings } from '#lib/city3d.js';

	// The regional view: stacks, their plumes as particles and a ground-level concentration
	// overlay, CBS squares and sensitive sites. `ps` holds the controls and receives the results
	// (see PlumePanel.svelte); `dataset` is the regional dataset (see regional.js).
	// With `city3d`, the 3D city models are drawn too (choice in `ps.city`), and `view` sets the
	// starting camera.
	// With `episode` (episode.js) and ps.mode 'episode', the hour ps.hour drives the map: its
	// fields come in `epFields` ([hour][group], group 1 being the sectors the action curtails),
	// and with ps.after the action is applied in stagnant hours (ps.share of their emission cut).
	// With `trace` (SmogView), the upwind cone from the traced station and its ranked sources.
	// With `silent` (SmogView, blackout), the hour's field is `envelope`, the highest of every
	// plausible weather (ensemble.js), and nothing is drawn until it is worked out.
	// `style`: the base map, a style URL or object; default OpenFreeMap (needs the Internet). /smog
	// passes the GeoJSON-only style of offline-style.js, so it draws with no network at all.
	let { ps, dataset, city3d = false, view = { center: [4.3, 51.9], zoom: 10.3, pitch: 45, bearing: 0 }, episode = null, epFields = null, trace = null, envelope = null, silent = false, style = 'https://tiles.openfreemap.org/styles/positron' } = $props();
	/** @type {((visible: Record<string, boolean>) => void) | null} */
	let showCity = $state(null);

	/** @type {HTMLDivElement} */
	let container;
	/** @type {maplibregl.Map | null} */
	let map = $state(null);
	/** @type {PlumeParticleLayer | null} */
	let particles = null;
	const canvas = document.createElement('canvas');

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			style,
			center: view.center,
			zoom: view.zoom,
			pitch: view.pitch,
			bearing: view.bearing,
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

		particles = new PlumeParticleLayer({ id: 'pl-particles', origin });
		m.addLayer(particles);

		// Air-quality stations of the episode, for the comparison in the panel, and the source
		// tracing from one of them: the upwind cone and the ranked sources (filled by an effect).
		if (episode) {
			const empty = { type: /** @type {const} */ ('FeatureCollection'), features: [] };
			m.addSource('pl-trace-cone', { type: 'geojson', data: empty });
			m.addLayer({ id: 'pl-trace-cone', type: 'fill', source: 'pl-trace-cone', paint: { 'fill-color': '#ff5c8a', 'fill-opacity': 0.12 } }, underLabels);
			m.addLayer({ id: 'pl-trace-cone-line', type: 'line', source: 'pl-trace-cone', paint: { 'line-color': '#c2185b', 'line-width': 1.5, 'line-dasharray': [2, 2] } });
			m.addSource('pl-trace-hits', { type: 'geojson', data: empty });
			m.addLayer({
				id: 'pl-trace-hits',
				type: 'circle',
				source: 'pl-trace-hits',
				paint: { 'circle-radius': ['get', 'r'], 'circle-color': 'rgba(0,0,0,0)', 'circle-stroke-color': '#c2185b', 'circle-stroke-width': 2.5 }
			});
			m.addLayer({
				id: 'pl-trace-hits-label',
				type: 'symbol',
				source: 'pl-trace-hits',
				layout: { 'text-field': ['get', 'rank'], 'text-size': 12, 'text-font': ['Noto Sans Bold'], 'text-offset': [0, -1.4] },
				paint: { 'text-color': '#c2185b', 'text-halo-color': '#fff', 'text-halo-width': 2 }
			});
			m.addSource('pl-stations', {
				type: 'geojson',
				data: {
					type: 'FeatureCollection',
					features: episode.stations.map((/** @type {any} */ s) => ({
						type: 'Feature',
						properties: { name: s.name.replace(/^Rotterdam-/, '') },
						geometry: { type: 'Point', coordinates: [s.lon, s.lat] }
					}))
				}
			});
			m.addLayer({ id: 'pl-stations', type: 'circle', source: 'pl-stations', paint: { 'circle-radius': 5, 'circle-color': '#fff', 'circle-stroke-color': '#17324a', 'circle-stroke-width': 2.5 } });
			m.addLayer({
				id: 'pl-stations-label',
				type: 'symbol',
				source: 'pl-stations',
				layout: { 'text-field': ['get', 'name'], 'text-size': 11, 'text-font': ['Noto Sans Regular'], 'text-offset': [0, 1.1], 'text-anchor': 'top' },
				paint: { 'text-color': '#17324a', 'text-halo-color': '#fff', 'text-halo-width': 1.5 }
			});
		}

		if (city3d) {
			addOsmBuildings(m, underLabels);
			addCity3D(m).then((f) => (showCity = f));
		}
	}

	// 3D city: which model is on. The particles go back on top afterwards, so they are drawn after
	// the buildings and the buildings hide only the particles behind them.
	$effect(() => {
		const city = ps.city;
		if (!map || !city3d) return;
		const m = map;
		const osm = city === 'osm';
		m.setLayoutProperty('buildings-3d', 'visibility', osm ? 'visible' : 'none');
		if (m.getLayer('building')) m.setLayoutProperty('building', 'visibility', city === 'none' ? 'visible' : 'none');
		if (!showCity) return;
		showCity({ rotterdamBuildings: city === 'rotterdam', bagBuildings: city === 'bag', rotterdamTrees: city === 'rotterdam' && ps.trees });
		if (m.getLayer('pl-particles')) m.moveLayer('pl-particles');
	});

	// Source tracing: the cone of wind directions tried, pointing upwind from the station (sources
	// lie where the wind comes from), as far as the plume travels; the ranked sources ringed.
	$effect(() => {
		const t = trace;
		const m = map;
		if (!m || !m.getSource('pl-trace-cone')) return;
		const { origin } = dataset;
		/** @type {any[]} */
		let cone = [];
		/** @type {any[]} */
		let hits = [];
		if (t) {
			const { x, y } = t.station;
			const ring = [];
			const steps = 36;
			const from = t.hour.direction - t.cone;
			for (let i = 0; i <= steps; i++) {
				const b = ((from + (2 * t.cone * i) / steps) * Math.PI) / 180;
				ring.push(toLngLat(origin, x + t.reach * Math.sin(b), y + t.reach * Math.cos(b)));
			}
			const coords = t.cone >= 180 ? [...ring, ring[0]] : [toLngLat(origin, x, y), ...ring, toLngLat(origin, x, y)];
			cone = [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [coords] } }];
			const top = t.ranked[0]?.best ?? 1;
			hits = t.ranked.map((/** @type {any} */ s, /** @type {number} */ k) => ({
				type: 'Feature',
				properties: { rank: String(k + 1), r: 7 + 9 * Math.sqrt(s.best / top) },
				geometry: { type: 'Point', coordinates: [s.lon, s.lat] }
			}));
		}
		/** @type {maplibregl.GeoJSONSource} */ (m.getSource('pl-trace-cone')).setData({ type: 'FeatureCollection', features: cone });
		/** @type {maplibregl.GeoJSONSource} */ (m.getSource('pl-trace-hits')).setData({ type: 'FeatureCollection', features: hits });
	});

	// Typical year: per-stack yearly fields for 1 g/s, computed once in a worker the first time
	// the year is asked for (about 8 s).
	/** @type {Float32Array[] | null} */
	let units = $state.raw(null);
	let started = false;
	$effect(() => {
		if (ps.mode !== 'year' || started) return;
		started = true;
		ps.yearProgress = 0;
		const job = unitFieldsInWorker(dataset.sources, dataset.grid, dataset.climate.bins, (done) => (ps.yearProgress = done));
		job.result.then((u) => {
			units = u;
			ps.yearProgress = 1;
		});
		return () => {
			if (!units) {
				job.stop();
				started = false;
			}
		};
	});

	// Everything that depends on the controls.
	let exposedIds = new Set();
	$effect(() => {
		const { pollutant, direction, speed, stability, sectors, level, sites, count, playing, mode } = ps;
		const year = mode === 'year';
		const ep = mode === 'episode';
		const hour = ep && episode ? episode.hours[ps.hour] : null;
		const after = ps.after;
		const share = ps.share;
		const m = map;
		if (!m || !particles) return;
		// Until the year or the episode is worked out, show neither it nor a leftover single wind.
		const waiting = (year && !units) || (ep && !epFields) || (ep && silent && !envelope);
		m.setLayoutProperty('pl-conc', 'visibility', waiting ? 'none' : 'visible');
		if (waiting) {
			m.setLayoutProperty('pl-particles', 'visibility', 'none');
			return;
		}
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
		/** @type {{ u10: number, direction: number, stability: import('./gaussian.js').Stability, mix?: number }} */
		const met = hour ? metOf(hour) : { u10: speed, direction, stability };
		/** @type {Float32Array} */
		let field;
		if (hour && silent && envelope) field = envelope;
		else if (hour && epFields) {
			const [a, b] = epFields[ps.hour];
			const f = after && isStagnant(hour) ? 1 - share : 1;
			field = new Float32Array(a.length);
			for (let c = 0; c < a.length; c++) field[c] = a[c] + f * b[c];
		} else if (year && units) field = combine(units, stacks.map((/** @type {any} */ s) => (s.visible ? s.q : 0)));
		else field = gridConcentration({ sources: stacks.filter((/** @type {any} */ s) => s.visible), grid, met })[0];
		// The particles show one wind, so they are off for the year and for the blackout envelope.
		m.setLayoutProperty('pl-particles', 'visibility', year || (hour && silent) ? 'none' : 'visible');

		// Overlay: log colour scale up to 10× the level. One wind: from 1/1000 of the level, to show
		// a plume's long tail. A year: from 1/20, since nearly every place gets a little.
		const [from, to] = year ? [level / 20, level * 10] : [level / 1000, level * 10];
		ps.scale = [from, to];
		const { nx, ny } = grid;
		canvas.width = nx;
		canvas.height = ny;
		const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
		const img = ctx.createImageData(nx, ny);
		const lo = Math.log10(from);
		const hi = Math.log10(to);
		let max = 0;
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const c = field[j * nx + i];
				if (c > max) max = c;
				if (!(c > from)) continue;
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
		p.set({ u10: met.u10, direction: met.direction, stability: met.stability, mix: met.mix, count, playing });
		ps.result = { ...result, ranked: result.ranked.slice(0, 15), max, ms: performance.now() - t0, origin };
	});
</script>

<div class="map" bind:this={container}></div>
<div class="banner" title="Gaussian plume screening of reported industrial point sources only: flat terrain, one wind, no chemistry, assumed stack heights. Not air quality, not a health assessment.">
	SCREENING MODEL: industrial point sources only, not air quality
</div>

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
		background: #a15c00;
		color: #fff;
		font-weight: 700;
		font-size: 0.85rem;
		white-space: nowrap;
		border-radius: 4px;
		box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
	}
</style>
