// The areas with the most NOx from the factories over the EU emission threshold: yellow 200 m
// squares, stronger where the yearly mean is higher. Data: data/industry/nox-areas.json, from
// scripts/nox-areas.js (the Regional plumes model run on every hour of 2024).

import areas from '../../../../data/industry/nox-areas.json';

export const NOX_AREAS = areas;

const YELLOW = '#fdd835';
const EDGE = '#c9a400';

/** Fill opacity of a square: 0.3 at the cutoff up to 0.8 at the maximum. @param {number} c µg/m³ */
export function areaOpacity(c) {
	const t = areas.max > areas.cutoff ? (c - areas.cutoff) / (areas.max - areas.cutoff) : 1;
	return Math.round((0.3 + 0.5 * Math.min(Math.max(t, 0), 1)) * 100) / 100;
}

/** @param {import('maplibre-gl').Map} m @param {string} [before] layer to draw under */
export function addNoxAreas(m, before) {
	m.addSource('nox-areas', {
		type: 'geojson',
		data: {
			type: 'FeatureCollection',
			features: areas.cells.map(([w, s, e, n, c]) => ({
				type: 'Feature',
				properties: { c, opacity: areaOpacity(c) },
				geometry: { type: 'Polygon', coordinates: [[[w, s], [e, s], [e, n], [w, n], [w, s]]] }
			}))
		}
	});
	m.addLayer(
		{ id: 'nox-areas', type: 'fill', source: 'nox-areas', layout: { visibility: 'none' }, paint: { 'fill-color': YELLOW, 'fill-opacity': ['get', 'opacity'] } },
		before
	);
	m.addLayer(
		{ id: 'nox-areas-edge', type: 'line', source: 'nox-areas', layout: { visibility: 'none' }, paint: { 'line-color': EDGE, 'line-width': 0.4, 'line-opacity': 0.6 } },
		before
	);
}

/** @param {import('maplibre-gl').Map} m @param {boolean} on */
export function showNoxAreas(m, on) {
	for (const id of ['nox-areas', 'nox-areas-edge']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
}

// Sensitive sites in the yellow squares: a white tile with a coloured letter, so they read
// apart from the factory pins, the danger triangles and plain dots.
/** @type {Record<string, { label: string, plural: string, letter: string, color: string }>} */
export const SITE_KINDS = {
	school: { label: 'School', plural: 'Schools', letter: 'S', color: '#1f77b4' },
	daycare: { label: 'Day nursery', plural: 'Day nurseries', letter: 'N', color: '#0f8a9a' },
	hospital: { label: 'Hospital', plural: 'Hospitals', letter: 'H', color: '#d62728' },
	care: { label: 'Care home', plural: 'Care homes', letter: 'C', color: '#8c564b' }
};

/** How many sites of each kind lie in the yellow squares. */
export const SITE_COUNTS = Object.fromEntries(Object.keys(SITE_KINDS).map((k) => [k, areas.sites.filter((/** @type {any} */ s) => s.type === k).length]));

/** A site tile on a canvas (2× for sharp screens). @param {string} letter @param {string} color */
function tileImage(letter, color) {
	const s = 2, w = 18 * s;
	const c = document.createElement('canvas');
	c.width = c.height = w;
	const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
	g.beginPath();
	g.roundRect(1 * s, 1 * s, w - 2 * s, w - 2 * s, 3 * s);
	g.fillStyle = '#fff';
	g.fill();
	g.lineWidth = 2 * s;
	g.strokeStyle = color;
	g.stroke();
	g.fillStyle = color;
	g.font = `bold ${11 * s}px system-ui, sans-serif`;
	g.textAlign = 'center';
	g.textBaseline = 'middle';
	g.fillText(letter, w / 2, w / 2 + 0.5 * s);
	return { image: g.getImageData(0, 0, w, w), pixelRatio: s };
}

/** @param {import('maplibre-gl').Map} m */
export function addNoxSites(m) {
	for (const [k, v] of Object.entries(SITE_KINDS)) {
		if (m.hasImage(`nox-site-${k}`)) continue;
		const { image, pixelRatio } = tileImage(v.letter, v.color);
		m.addImage(`nox-site-${k}`, image, { pixelRatio });
	}
	m.addSource('nox-sites', {
		type: 'geojson',
		data: {
			type: 'FeatureCollection',
			// Least affected first, so the worst sites draw on top.
			features: [...areas.sites].reverse().map((/** @type {any} */ s) => ({
				type: 'Feature',
				properties: { name: s.name, type: s.type, c: s.c },
				geometry: { type: 'Point', coordinates: [s.lon, s.lat] }
			}))
		}
	});
	m.addLayer({
		id: 'nox-sites',
		type: 'symbol',
		source: 'nox-sites',
		layout: {
			visibility: 'none',
			'icon-image': ['concat', 'nox-site-', ['get', 'type']],
			'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.7, 15, 1],
			'icon-allow-overlap': true
		}
	});
}

/** @param {import('maplibre-gl').Map} m @param {boolean} on */
export function showNoxSites(m, on) {
	if (m.getLayer('nox-sites')) m.setLayoutProperty('nox-sites', 'visibility', on ? 'visible' : 'none');
}

/** CSS gradient for the legend, from the weakest to the strongest square. */
export const LEGEND = `linear-gradient(to right, rgba(253, 216, 53, 0.3), rgba(253, 216, 53, 0.8))`;
