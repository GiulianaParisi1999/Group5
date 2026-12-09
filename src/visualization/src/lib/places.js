// Camera presets and the pilot area, in [lon, lat] (WGS84).

/**
 * @typedef {{ label: string, pitch: number, bearing: number, bounds?: import('maplibre-gl').LngLatBoundsLike, center?: [number, number], zoom?: number }} Place
 */

// The whole municipality, roughly: Hoek van Holland is left out so the city fills the screen.
/** @type {[[number, number], [number, number]]} */
export const ROTTERDAM_BOUNDS = [
	[4.37, 51.86],
	[4.6, 51.99]
];

/** @type {Record<string, Place>} */
export const PLACES = {
	rotterdam: { label: 'Rotterdam', bounds: ROTTERDAM_BOUNDS, pitch: 0, bearing: 0 },
	centrum: { label: 'Centrum', center: [4.4777, 51.9225], zoom: 14.5, pitch: 55, bearing: -20 },
	afrikaanderplein: { label: 'Afrikaanderplein', center: [4.5001, 51.9015], zoom: 16, pitch: 55, bearing: 25 }
};

// The saved Afrikaanderplein demo: 500 × 500 m, RD New (EPSG:28992) 93700,434900,94200,435400,
// converted to WGS84 with the RDNAPTRANS approximation (accurate to about 1 m).
/** @type {import('geojson').Feature<import('geojson').Polygon>} */
export const PILOT_AREA = {
	type: 'Feature',
	properties: { name: 'Afrikaanderplein pilot (500 × 500 m)' },
	geometry: {
		type: 'Polygon',
		coordinates: [
			[
				[4.496542, 51.899234],
				[4.503806, 51.899289],
				[4.503718, 51.903782],
				[4.496453, 51.903728],
				[4.496542, 51.899234]
			]
		]
	}
};
