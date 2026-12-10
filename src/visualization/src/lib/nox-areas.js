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

/** CSS gradient for the legend, from the weakest to the strongest square. */
export const LEGEND = `linear-gradient(to right, rgba(253, 216, 53, 0.3), rgba(253, 216, 53, 0.8))`;
