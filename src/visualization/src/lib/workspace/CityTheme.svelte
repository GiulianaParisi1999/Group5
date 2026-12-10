<script>
	import { layers } from '#lib/layers.svelte.js';
	import { TILESETS } from '#lib/tiles3d.js';
	import { VIEWS } from './themes.js';

	// 3D buildings and trees: 3D Rotterdam and 3DBAG as 3D Tiles (deck.gl, interleaved inside the
	// MapLibre canvas so models and basemap move in the same frame), or the basemap's own
	// footprints extruded by their OpenStreetMap height. deck.gl is downloaded the first time the
	// layer is shown; each tileset only when its own switch is first on.
	let { map, visible } = $props();

	/** @type {import('@deck.gl/mapbox').MapboxOverlay | null} */
	let overlay = $state.raw(null);
	/** @type {any} */
	let deck = null;
	let ready = $state(false);
	let starting = false;

	// deck.gl 9.4's interleaved mode reads `map.transform.height`, which MapLibre 6 no longer has.
	/** @param {any} m */
	function shimTransform(m) {
		if ('transform' in m) return;
		Object.defineProperty(m, 'transform', { value: { get height() { return m.getCanvas().clientHeight; } } });
	}

	$effect(() => {
		if (!map || ready) return;
		const underLabels = map.getStyle().layers.find((/** @type {any} */ l) => l.type === 'symbol')?.id;
		map.addLayer(
			{
				id: 'buildings-3d',
				type: 'fill-extrusion',
				source: 'openmaptiles',
				'source-layer': 'building',
				minzoom: 13,
				layout: { visibility: 'none' },
				paint: {
					'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 0], 0, '#e6e1d8', 20, '#cfc6b8', 60, '#a99f92', 150, '#7d756c'],
					'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 0],
					'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
					'fill-extrusion-opacity': 0.9
				}
			},
			underLabels
		);
		ready = true;
	});

	$effect(() => {
		if (!map || !visible || overlay || starting) return;
		starting = true;
		const m = map;
		Promise.all([import('@deck.gl/mapbox'), import('#lib/rotterdam-tile3d-layer.js'), import('@loaders.gl/3d-tiles'), import('#lib/glb-meshopt.js')]).then(
			([mapbox, geo, tiles, meshopt]) => {
				deck = { Tile3DLayer: geo.RotterdamTile3DLayer, fetchRelativeTo: geo.fetchRelativeTo, Tiles3DLoader: tiles.Tiles3DLoader, fetchDecodedGlb: meshopt.fetchDecodedGlb };
				shimTransform(m);
				const o = new mapbox.MapboxOverlay({ interleaved: true, layers: [] });
				m.addControl(o);
				overlay = o;
			}
		);
	});

	$effect(() => {
		if (!map || !ready) return;
		const extruded = visible && layers.buildings3d.visible;
		map.setLayoutProperty('buildings-3d', 'visibility', extruded ? 'visible' : 'none');
		if (map.getLayer('building')) map.setLayoutProperty('building', 'visibility', extruded ? 'none' : 'visible'); // the basemap's flat footprints
	});

	/** @type {Set<string>} */
	const started = new Set();
	$effect(() => {
		if (!overlay || !deck) return;
		const on = (/** @type {string} */ id) => visible && layers[/** @type {keyof typeof layers} */ (id)].visible;
		const deckLayers = Object.entries(TILESETS)
			.filter(([id]) => on(id) || started.has(id))
			.map(([id, t]) => {
				started.add(id);
				return new deck.Tile3DLayer({
					id,
					data: t.url,
					loader: deck.Tiles3DLoader,
					zOffset: t.zOffset ?? 0,
					loadOptions: {
						...(t.relativeTo && { fetch: deck.fetchRelativeTo(t.relativeTo) }),
						...(t.decodeMeshopt && { fetch: deck.fetchDecodedGlb }),
						...(t.maximumScreenSpaceError && { tileset: { maximumScreenSpaceError: t.maximumScreenSpaceError } })
					},
					visible: on(id)
				});
			});
		overlay.setProps({ layers: deckLayers });
	});

	function goCentre() {
		const c = VIEWS.centre.camera;
		if (c) map?.flyTo({ ...c, duration: 2500 });
	}
</script>

<div class="checks">
	{#each Object.entries(layers) as [id, layer] (id)}
		<label class="check"><input type="checkbox" bind:checked={layer.visible} /> <span>{layer.label}</span></label>
	{/each}
</div>
<button type="button" class="fly" onclick={goCentre}>Fly to the city centre in 3D</button>
<p class="note">Buildings appear from district zoom. Right-drag or Ctrl-drag to tilt and turn.</p>

<style>
	.checks { display: grid; }
	.check { display: flex; align-items: flex-start; gap: var(--space-2); padding: 5px 0; line-height: 1.4; cursor: pointer; }
	.check input { margin: 2px 0 0; flex-shrink: 0; }
	.fly { margin-top: var(--space-2); width: 100%; }
	.note { margin: var(--space-2) 0 0; font-size: .6875rem; line-height: 1.5; color: var(--muted); }
</style>
