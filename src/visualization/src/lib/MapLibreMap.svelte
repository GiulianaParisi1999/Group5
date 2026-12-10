<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { TILESETS } from '#lib/tiles3d.js';
	import { addIndustryLayers, showIndustry } from '#lib/industry.js';

	let { layers } = $props();

	// Frame Rotterdam and its port, from Hoek van Holland to the eastern city.
	/** @type {[[number, number], [number, number]]} */
	const ROTTERDAM_BOUNDS = [[4.08, 51.85], [4.61, 52.01]];

	/** @type {HTMLDivElement} */
	let container; // the <div> the map draws into
	let map = /** @type {maplibregl.Map | null} */ ($state(null)); // set once the map and its style have loaded
	/** @type {import('@deck.gl/mapbox').MapboxOverlay | null} */
	let overlay = $state(null); // deck.gl, drawing the 3D Tiles inside the map
	/** @type {typeof import('#lib/rotterdam-tile3d-layer.js').RotterdamTile3DLayer} */
	let Tile3DLayer;
	/** @type {typeof import('#lib/rotterdam-tile3d-layer.js').fetchRelativeTo} */
	let fetchRelativeTo;
	/** @type {typeof import('#lib/glb-meshopt.js').fetchDecodedGlb} */
	let fetchDecodedGlb;
	/** @type {import('@loaders.gl/3d-tiles').Tiles3DLoader} */
	let Tiles3DLoader;

	// deck.gl joins MapLibre as a control, interleaved: it draws inside MapLibre's own canvas,
	// in the same frame and with the same depth buffer. On a separate canvas the 3D models lag a
	// frame behind the basemap while it moves.
	// Downloaded only after the map is up, so the basemap shows first.
	//
	// deck.gl 9.4's interleaved mode reads `map.transform.height`, which MapLibre 6 no longer
	// has (the crash noted in flood-twin-lab extra/deck). Near and far planes now come with each
	// render call, so the map's height in CSS pixels is all it needs from there.
	/** @param {maplibregl.Map} m */
	function shimTransform(m) {
		if ('transform' in m) return;
		Object.defineProperty(m, 'transform', {
			value: { get height() { return m.getCanvas().clientHeight; } }
		});
	}

	/** @param {maplibregl.Map} m */
	async function addDeck(m) {
		const [mapbox, geo, tiles, meshopt] = await Promise.all([
			import('@deck.gl/mapbox'),
			import('#lib/rotterdam-tile3d-layer.js'),
			import('@loaders.gl/3d-tiles'),
			import('#lib/glb-meshopt.js')
		]);
		fetchDecodedGlb = meshopt.fetchDecodedGlb;
		Tile3DLayer = geo.RotterdamTile3DLayer;
		fetchRelativeTo = geo.fetchRelativeTo;
		Tiles3DLoader = tiles.Tiles3DLoader;
		shimTransform(m);
		const o = new mapbox.MapboxOverlay({ interleaved: true, layers: [] });
		m.addControl(o);
		overlay = o;
	}

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			// A free vector basemap from OpenFreeMap, built on OpenStreetMap data. No API key.
			style: 'https://tiles.openfreemap.org/styles/positron',
			bounds: ROTTERDAM_BOUNDS,
			fitBoundsOptions: { padding: 20 },
			maxPitch: 70
		});
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');

		m.on('load', () => {
			// Everything we add goes under the basemap's labels, so street names stay on top.
			const underLabels = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;

			// 3D buildings: the basemap's own building footprints, extruded by their OSM height.
			// (3DBAG LoD2 is the planned source; this is the light stand-in.)
			m.addLayer(
				{
					id: 'buildings-3d',
					type: 'fill-extrusion',
					source: 'openmaptiles',
					'source-layer': 'building',
					minzoom: 13,
					paint: {
						'fill-extrusion-color': [
							'interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 0],
							0, '#e6e1d8',
							20, '#cfc6b8',
							60, '#a99f92',
							150, '#7d756c'
						],
						'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 0],
						'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
						'fill-extrusion-opacity': 0.9
					}
				},
				underLabels
			);

			// Industrial areas (factories, port) in red; see industry.js.
			addIndustryLayers(m, underLabels);

			map = m;
			addDeck(m);
		});

		return () => m.remove(); // clean up when the component goes away
	});

	// Show or hide layers when the checkboxes in the layer panel change.
	$effect(() => {
		if (!map) return;
		const m = map;
		/** @param {string} id @param {boolean} on */
		const show = (id, on) => m.getLayer(id) && m.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
		show('buildings-3d', layers.buildings3d.visible);
		show('building', !layers.buildings3d.visible); // the basemap's flat footprints
		showIndustry(m, layers.industry.visible);
	});

	// The 3D Tiles layers. A tileset is only fetched once its layer is first switched on;
	// after that `visible` hides it without throwing the loaded tiles away.
	/** @type {Set<string>} */
	const started = new Set();
	$effect(() => {
		if (!overlay) return;
		const deckLayers = Object.entries(TILESETS)
			.filter(([id]) => layers[/** @type {keyof typeof layers} */ (id)].visible || started.has(id))
			.map(([id, t]) => {
				started.add(id);
				return new Tile3DLayer({
					id,
					data: t.url,
					loader: Tiles3DLoader,
					zOffset: t.zOffset ?? 0,
					loadOptions: {
						...(t.relativeTo && { fetch: fetchRelativeTo(t.relativeTo) }),
						...(t.decodeMeshopt && { fetch: fetchDecodedGlb }),
						...(t.maximumScreenSpaceError && { tileset: { maximumScreenSpaceError: t.maximumScreenSpaceError } })
					},
					visible: layers[/** @type {keyof typeof layers} */ (id)].visible
				});
			});
		overlay.setProps({ layers: deckLayers });
	});
</script>

<div class="map" bind:this={container}></div>

<style>
	.map {
		width: 100%;
		height: 100%;
	}
</style>
