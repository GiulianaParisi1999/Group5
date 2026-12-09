// The 3D city models (TILESETS in tiles3d.js), drawn by deck.gl inside a MapLibre map. Shared by
// the main map and the 3D plume page.
//
// deck.gl joins MapLibre as a control, interleaved: it draws inside MapLibre's own canvas, in
// the same frame and with the same depth buffer, so models, the basemap and our own custom
// layers (plume particles) hide each other correctly. Downloaded only after the map is up, so
// the basemap shows first.
//
// deck.gl 9.4's interleaved mode reads `map.transform.height`, which MapLibre 6 no longer has
// (the crash noted in flood-twin-lab extra/deck). Near and far planes now come with each render
// call, so the map's height in CSS pixels is all it needs from there.

import { TILESETS } from '#lib/tiles3d.js';

/** @param {import('maplibre-gl').Map} m */
function shimTransform(m) {
	if ('transform' in m) return;
	Object.defineProperty(m, 'transform', {
		value: { get height() { return m.getCanvas().clientHeight; } }
	});
}

/**
 * Add deck.gl to the map. Returns `show(visible)`: pass which tilesets (keys of TILESETS) are on.
 * A tileset is only fetched once it is first switched on; after that it is hidden, not dropped.
 * @param {import('maplibre-gl').Map} m
 * @returns {Promise<(visible: Partial<Record<keyof typeof TILESETS, boolean>>) => void>}
 */
export async function addCity3D(m) {
	const [mapbox, geo, tiles, meshopt] = await Promise.all([
		import('@deck.gl/mapbox'),
		import('#lib/rotterdam-tile3d-layer.js'),
		import('@loaders.gl/3d-tiles'),
		import('#lib/glb-meshopt.js')
	]);
	shimTransform(m);
	const overlay = new mapbox.MapboxOverlay({ interleaved: true, layers: [] });
	m.addControl(overlay);
	/** @type {Set<string>} */
	const started = new Set();
	return (visible) => {
		const layers = Object.entries(TILESETS)
			.filter(([id]) => visible[/** @type {keyof typeof TILESETS} */ (id)] || started.has(id))
			.map(([id, t]) => {
				started.add(id);
				return new geo.RotterdamTile3DLayer({
					id,
					data: t.url,
					loader: tiles.Tiles3DLoader,
					zOffset: t.zOffset ?? 0,
					loadOptions: {
						...(t.relativeTo && { fetch: geo.fetchRelativeTo(t.relativeTo) }),
						...(t.decodeMeshopt && { fetch: meshopt.fetchDecodedGlb }),
						...(t.maximumScreenSpaceError && { tileset: { maximumScreenSpaceError: t.maximumScreenSpaceError } })
					},
					visible: Boolean(visible[/** @type {keyof typeof TILESETS} */ (id)])
				});
			});
		overlay.setProps({ layers });
	};
}

/**
 * The basemap's own building footprints, extruded by their OSM height: light, everywhere.
 * @param {import('maplibre-gl').Map} m @param {string | undefined} before layer id to go under
 */
export function addOsmBuildings(m, before) {
	m.addLayer(
		{
			id: 'buildings-3d',
			type: 'fill-extrusion',
			source: 'openmaptiles',
			'source-layer': 'building',
			minzoom: 13,
			paint: {
				'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 0], 0, '#e6e1d8', 20, '#cfc6b8', 60, '#a99f92', 150, '#7d756c'],
				'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 0],
				'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
				'fill-extrusion-opacity': 0.9
			}
		},
		before
	);
}
