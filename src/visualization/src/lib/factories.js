// Factories and plants as pin drops on a MapLibre map: the facilities that report their
// emissions to the Emissieregistratie (Dutch PRTR), with their registered location.
// Data: data/co2/rotterdam-co2.json (written by src/co2-viewer/tools/fetch_co2.py).

import * as maplibregl from 'maplibre-gl';
import co2 from '../../../../data/co2/rotterdam-co2.json';

/** @typedef {{ id: string, name: string, activity: string, place: string, sector: string, lon: number, lat: number, co2: number | null, nox: number | null }} Factory */

export const YEAR = co2.latest_year;

/** @type {{ id: string, label: string, color: string }[]} */
export const SECTORS = co2.sectors.map((s) => ({ id: s.id, label: s.label, color: s.color }));
const SECTOR = Object.fromEntries(SECTORS.map((s) => [s.id, s]));

/** Latest reported value, or the most recent earlier one. @param {Record<string, number> | undefined} series */
function latest(series) {
	if (!series) return null;
	for (const y of [...co2.years].reverse()) if (series[y] != null) return series[y];
	return null;
}

/** @type {Factory[]} */
export const FACTORIES = co2.facilities
	.map((/** @type {any} */ f) => ({
		id: String(f.id),
		name: f.name,
		activity: f.activity,
		place: f.place,
		sector: f.sector,
		lon: f.lon,
		lat: f.lat,
		co2: latest(f.co2_t),
		nox: latest(f.nox_t)
	}))
	.sort((/** @type {Factory} */ a, /** @type {Factory} */ b) => a.name.localeCompare(b.name));

const fmt = (/** @type {number | null} */ t) => (t == null ? 'not reported' : `${Math.round(t).toLocaleString('en-GB')} t`);

/** A pin-drop icon in the given colour, drawn on a canvas (2× for sharp screens). @param {string} color */
function pinImage(color) {
	const s = 2, w = 22 * s, h = 30 * s;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
	const r = 9 * s, cx = w / 2, cy = r + 2 * s;
	g.beginPath();
	g.arc(cx, cy, r, Math.PI * 0.8, Math.PI * 2.2);
	g.lineTo(cx, h - 1 * s);
	g.closePath();
	g.fillStyle = color;
	g.fill();
	g.lineWidth = 1.5 * s;
	g.strokeStyle = '#fff';
	g.stroke();
	g.beginPath();
	g.arc(cx, cy, 3.5 * s, 0, Math.PI * 2);
	g.fillStyle = '#fff';
	g.fill();
	return { image: g.getImageData(0, 0, w, h), pixelRatio: s };
}

/**
 * Add the factory pins (with names from zoom 13) and their popups to a loaded map.
 * @param {maplibregl.Map} m
 */
export function addFactoryPins(m) {
	for (const s of SECTORS) {
		const { image, pixelRatio } = pinImage(s.color);
		m.addImage(`pin-${s.id}`, image, { pixelRatio });
	}
	m.addSource('factories', {
		type: 'geojson',
		data: {
			type: 'FeatureCollection',
			features: FACTORIES.map((f) => ({
				type: 'Feature',
				properties: { id: f.id, name: f.name, sector: f.sector },
				geometry: { type: 'Point', coordinates: [f.lon, f.lat] }
			}))
		}
	});
	m.addLayer({
		id: 'factory-pins',
		type: 'symbol',
		source: 'factories',
		layout: {
			'icon-image': ['concat', 'pin-', ['get', 'sector']],
			'icon-anchor': 'bottom',
			'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.7, 14, 1.1],
			'icon-allow-overlap': true,
			'text-field': ['step', ['zoom'], '', 13, ['get', 'name']],
			'text-font': ['Noto Sans Regular'],
			'text-size': 11,
			'text-anchor': 'top',
			'text-offset': [0, 0.3],
			'text-optional': true
		},
		paint: { 'text-color': '#222', 'text-halo-color': '#fff', 'text-halo-width': 1.5 }
	});

	m.on('click', 'factory-pins', (e) => {
		const f = FACTORIES.find((x) => x.id === e.features?.[0]?.properties?.id);
		if (f) openFactory(m, f);
	});
	m.on('mouseenter', 'factory-pins', () => (m.getCanvas().style.cursor = 'pointer'));
	m.on('mouseleave', 'factory-pins', () => (m.getCanvas().style.cursor = ''));
}

let popup = /** @type {maplibregl.Popup | null} */ (null);

/** Show a factory's details in a popup on its pin. @param {maplibregl.Map} m @param {Factory} f */
export function openFactory(m, f) {
	const el = document.createElement('div');
	el.style.cssText = 'max-width:250px;font-size:0.8rem;line-height:1.4';
	const b = document.createElement('b');
	b.textContent = f.name;
	const sector = document.createElement('div');
	sector.style.cssText = `color:${SECTOR[f.sector]?.color ?? '#555'};font-weight:600`;
	sector.textContent = SECTOR[f.sector]?.label ?? f.sector;
	const detail = document.createElement('div');
	detail.style.cssText = 'color:#444;margin-top:2px';
	detail.textContent = `${f.activity}. ${f.place}.`;
	const em = document.createElement('div');
	em.style.cssText = 'margin-top:4px';
	em.textContent = `CO₂ ${fmt(f.co2)} · NOx ${fmt(f.nox)} per year`;
	const loc = document.createElement('small');
	loc.style.color = '#666';
	loc.textContent = `${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}`;
	el.append(b, sector, detail, em, loc);
	popup?.remove();
	popup = new maplibregl.Popup({ offset: [0, -26] }).setLngLat([f.lon, f.lat]).setDOMContent(el).addTo(m);
}

/** @param {maplibregl.Map} m @param {Set<string>} hidden sector ids to hide */
export function filterFactoryPins(m, hidden) {
	if (!m.getLayer('factory-pins')) return;
	m.setFilter('factory-pins', hidden.size ? ['!', ['in', ['get', 'sector'], ['literal', [...hidden]]]] : null);
}

/** @param {maplibregl.Map} m @param {boolean} on */
export function showFactoryPins(m, on) {
	if (m.getLayer('factory-pins')) m.setLayoutProperty('factory-pins', 'visibility', on ? 'visible' : 'none');
	if (!on) popup?.remove();
}
