// Industrial areas (factories, refineries, port terminals, works) marked in red on a MapLibre map.
//
// Source: the basemap's own vector tiles (OpenFreeMap, OpenMapTiles schema), layer `landuse`,
// class `industrial`. That is OpenStreetMap landuse=industrial, which in Rotterdam covers the
// port and Botlek/Europoort plants as well as the city's factory estates. No extra download:
// the polygons come with the tiles from zoom 9 up.

import * as maplibregl from 'maplibre-gl';

export const INDUSTRY_COLOR = '#d32f2f';
export const INDUSTRY_LAYERS = ['industry-fill', 'industry-line'];

const FILTER = /** @type {maplibregl.FilterSpecification} */ (['==', ['get', 'class'], 'industrial']);

/**
 * Add the red industrial-area layers to a loaded map with the OpenFreeMap style.
 * @param {maplibregl.Map} m
 * @param {string} [beforeId] draw under this layer (e.g. the first label layer)
 */
export function addIndustryLayers(m, beforeId) {
	if (m.getLayer('industry-fill')) return;
	m.addLayer(
		{
			id: 'industry-fill',
			type: 'fill',
			source: 'openmaptiles',
			'source-layer': 'landuse',
			filter: FILTER,
			paint: { 'fill-color': INDUSTRY_COLOR, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 0.45, 15, 0.3] }
		},
		beforeId
	);
	m.addLayer(
		{
			id: 'industry-line',
			type: 'line',
			source: 'openmaptiles',
			'source-layer': 'landuse',
			filter: FILTER,
			paint: { 'line-color': INDUSTRY_COLOR, 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 0.5, 15, 1.5] }
		},
		beforeId
	);

	// Click an area to see what it is.
	m.on('click', 'industry-fill', (e) => {
		const name = e.features?.[0]?.properties?.name;
		const el = document.createElement('div');
		const b = document.createElement('b');
		b.textContent = name || 'Industrial area';
		const small = document.createElement('div');
		small.style.cssText = 'font-size:0.75rem;color:#444;margin-top:2px';
		small.textContent = 'OpenStreetMap landuse=industrial (factories, plants, port terminals)';
		el.append(b, small);
		new maplibregl.Popup().setLngLat(e.lngLat).setDOMContent(el).addTo(m);
	});
	m.on('mouseenter', 'industry-fill', () => (m.getCanvas().style.cursor = 'pointer'));
	m.on('mouseleave', 'industry-fill', () => (m.getCanvas().style.cursor = ''));
}

/**
 * @param {maplibregl.Map} m
 * @param {boolean} on
 */
export function showIndustry(m, on) {
	for (const id of INDUSTRY_LAYERS) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
}
