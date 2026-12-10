// A MapLibre style that needs no network: no tiles, no glyphs, no sprite. Blackout round 3 (both
// mentors, "tile-free GeoJSON-only map"). The base map is our own GeoJSON, served from static/
// with the rest of the app: the CBS wijk outlines of the region (data/blackout/cbs-wijken-2024.geojson,
// data scout, simplified to 20 m), land and water told apart by the CBS `water` flag. No labels:
// labels would need glyphs (fonts) from a server. Everything PlumeMap adds (concentration, domain,
// sites, stacks) goes on top as before.
//
// Without the wijk file the style is a plain background, so the map still draws the model layers.

/** Land, water and outline colours, close to the OpenFreeMap positron look the app had. */
/**
 * The CC BY 4.0 credit for the wijk outlines (blackout round 5; licence checked by the data scout on
 * PDOK's OGC API page, round 4). MapLibre's default attribution control shows it on the map.
 */
export const WIJKEN_ATTRIBUTION = 'Wijkgrenzen: CBS Wijk- en Buurtkaart 2024 (CBS; gemeentegrens Kadaster BRK), via PDOK, CC BY 4.0. Vereenvoudigd door Group 5.';

export const OFFLINE_COLOURS = { background: '#e9edf1', land: '#f7f6f3', water: '#cfdfec', outline: '#8a96a3' };

/**
 * @param {any | null} wijken a GeoJSON FeatureCollection of wijk polygons with a boolean
 *   `water` property, or null
 * @returns {import('maplibre-gl').StyleSpecification}
 */
export function offlineStyle(wijken) {
	/** @type {import('maplibre-gl').StyleSpecification} */
	const style = {
		version: 8,
		name: 'offline (GeoJSON only)',
		sources: {},
		layers: [{ id: 'bg', type: 'background', paint: { 'background-color': OFFLINE_COLOURS.background } }]
	};
	if (!wijken) return style;
	style.sources.wijken = { type: 'geojson', data: wijken, attribution: WIJKEN_ATTRIBUTION };
	style.layers.push(
		{
			id: 'wijk-fill',
			type: 'fill',
			source: 'wijken',
			paint: { 'fill-color': ['case', ['==', ['get', 'water'], true], OFFLINE_COLOURS.water, OFFLINE_COLOURS.land] }
		},
		{
			id: 'wijk-line',
			type: 'line',
			source: 'wijken',
			paint: { 'line-color': OFFLINE_COLOURS.outline, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.3, 13, 1.2], 'line-opacity': 0.7 }
		}
	);
	return style;
}

/**
 * Every URL a style would make MapLibre fetch (tiles, glyphs, sprite, source URLs). Empty for an
 * offline style; the test checks that.
 * @param {any} style
 * @returns {string[]}
 */
export function networkUrls(style) {
	const out = [];
	if (style.glyphs) out.push(style.glyphs);
	if (style.sprite) out.push(...(Array.isArray(style.sprite) ? style.sprite.map((/** @type {any} */ s) => s.url) : [style.sprite]));
	for (const s of Object.values(style.sources ?? {})) {
		const src = /** @type {any} */ (s);
		if (src.url) out.push(src.url);
		if (src.tiles) out.push(...src.tiles);
		if (typeof src.data === 'string') out.push(src.data);
	}
	return out;
}
