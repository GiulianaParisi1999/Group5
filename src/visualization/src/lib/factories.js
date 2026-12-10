// Factories and plants as pin drops on a MapLibre map, in Rotterdam city and 2 km around it,
// each on (or within 75 m of) industrial land. Two sources:
//  - facilities that report emissions to the Emissieregistratie (Dutch PRTR), with CO2 and NOx:
//    data/co2/rotterdam-co2.json (src/co2-viewer/tools/fetch_co2.py)
//  - other named production sites from OpenStreetMap
// Which ones, and the city and zone outlines: data/industry/rotterdam-factories.json
// (src/fetch_factories.py).

import * as maplibregl from 'maplibre-gl';
import co2 from '../../../../data/co2/rotterdam-co2.json';
import zone from '../../../../data/industry/rotterdam-factories.json';
import { NEAR_SHARE, SOURCE, THRESHOLDS, assess } from './thresholds.js';

/** @typedef {{ id: string, name: string, activity: string, place: string, sector: string, source: 'prtr' | 'osm', lon: number, lat: number, co2: number | null, nox: number | null, level: import('./thresholds.js').Level | null, readings: import('./thresholds.js').Reading[] }} Factory */

export const YEAR = co2.latest_year;
/** The full reported-emissions dataset (all facilities, every year). */
export const CO2_DATA = co2;
export const ZONE = zone;
export const BUFFER_KM = zone.buffer_m / 1000;

const OSM_SECTOR = { id: 'osm', label: 'Other factories (OpenStreetMap)', color: '#37474f' };

/** Latest reported value, or the most recent earlier one. @param {Record<string, number> | undefined} series */
function latest(series) {
	if (!series) return null;
	for (const y of [...co2.years].reverse()) if (series[y] != null) return series[y];
	return null;
}

const inZone = new Set(zone.prtr_ids);

/** @type {Factory[]} */
export const FACTORIES = [
	...co2.facilities
		.filter((/** @type {any} */ f) => inZone.has(String(f.id)))
		.map((/** @type {any} */ f) => ({
			id: String(f.id),
			name: f.name,
			activity: f.activity,
			place: f.place,
			sector: f.sector,
			source: /** @type {const} */ ('prtr'),
			lon: f.lon,
			lat: f.lat,
			co2: latest(f.co2_t),
			nox: latest(f.nox_t),
			...assess(f)
		})),
	...zone.osm.map((/** @type {any} */ f) => ({
		id: f.id,
		name: f.name,
		activity: f.kind.charAt(0).toUpperCase() + f.kind.slice(1) + (f.operator && f.operator !== f.name ? `, ${f.operator}` : ''),
		place: 'OpenStreetMap',
		sector: 'osm',
		source: /** @type {const} */ ('osm'),
		lon: f.lon,
		lat: f.lat,
		co2: null,
		nox: null,
		level: null,
		readings: []
	}))
].sort((a, b) => a.name.localeCompare(b.name));

/** The sectors that have a factory in the zone. @type {{ id: string, label: string, color: string }[]} */
export const SECTORS = [...co2.sectors.map((/** @type {any} */ s) => ({ id: s.id, label: s.label, color: s.color })), OSM_SECTOR].filter(
	(s) => FACTORIES.some((f) => f.sector === s.id)
);
const SECTOR = Object.fromEntries(SECTORS.map((s) => [s.id, s]));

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

/** Colours of the danger icons: over a threshold, and near it. */
export const DANGER = {
	above: { label: 'Above EU threshold', color: '#c62828', mark: '#fff' },
	near: { label: `Near EU threshold (${NEAR_SHARE * 100}–100 %)`, color: '#f9a825', mark: '#222' }
};

/** The factories over or near a threshold, worst first. */
export const FLAGGED = FACTORIES.filter((f) => f.level).sort(
	(a, b) => Math.max(...b.readings.map((r) => r.ratio)) - Math.max(...a.readings.map((r) => r.ratio))
);

/** A danger icon: a warning triangle with "!" on a short stem, drawn on a canvas (2×). @param {string} color @param {string} mark */
function dangerImage(color, mark) {
	const s = 2, w = 30 * s, h = 36 * s;
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const g = /** @type {CanvasRenderingContext2D} */ (c.getContext('2d'));
	const top = 2 * s, base = 26 * s, cx = w / 2;
	// stem to the location
	g.beginPath();
	g.moveTo(cx - 3 * s, base - 1 * s);
	g.lineTo(cx, h - 1 * s);
	g.lineTo(cx + 3 * s, base - 1 * s);
	g.closePath();
	g.fillStyle = color;
	g.fill();
	g.lineWidth = 1.5 * s;
	g.strokeStyle = '#fff';
	g.stroke();
	// triangle
	g.beginPath();
	g.moveTo(cx, top);
	g.lineTo(w - 2 * s, base);
	g.lineTo(2 * s, base);
	g.closePath();
	g.lineJoin = 'round';
	g.fillStyle = color;
	g.fill();
	g.lineWidth = 2 * s;
	g.strokeStyle = '#fff';
	g.stroke();
	// exclamation mark
	g.fillStyle = mark;
	g.fillRect(cx - 1.5 * s, 9 * s, 3 * s, 9 * s);
	g.beginPath();
	g.arc(cx, 21.5 * s, 1.8 * s, 0, Math.PI * 2);
	g.fill();
	return { image: g.getImageData(0, 0, w, h), pixelRatio: s };
}

/** The pin icon: the sector's pin, or a danger icon for factories over or near an EU threshold. @param {boolean} danger */
const iconImage = (danger) =>
	danger
		? ['match', ['get', 'level'], 'above', 'danger-above', 'near', 'danger-near', ['concat', 'pin-', ['get', 'sector']]]
		: ['concat', 'pin-', ['get', 'sector']];

/** Whether the map shows the danger icons and threshold details (the pollutant evaluation page). */
let dangerOn = false;

/**
 * Add the factory pins (with names from zoom 13) and their popups to a loaded map.
 * @param {maplibregl.Map} m
 * @param {{ danger?: boolean }} [options] danger: mark factories over or near an EU threshold with a danger icon
 */
export function addFactoryPins(m, { danger = false } = {}) {
	dangerOn = danger;
	for (const s of SECTORS) {
		const { image, pixelRatio } = pinImage(s.color);
		m.addImage(`pin-${s.id}`, image, { pixelRatio });
	}
	for (const [level, d] of Object.entries(DANGER)) {
		const { image, pixelRatio } = dangerImage(d.color, d.mark);
		m.addImage(`danger-${level}`, image, { pixelRatio });
	}
	m.addSource('factories', {
		type: 'geojson',
		data: {
			type: 'FeatureCollection',
			features: FACTORIES.map((f) => ({
				type: 'Feature',
				properties: { id: f.id, name: f.name, sector: f.sector, level: f.level ?? 'none', rank: f.level === 'above' ? 2 : f.level ? 1 : 0 },
				geometry: { type: 'Point', coordinates: [f.lon, f.lat] }
			}))
		}
	});
	m.addLayer({
		id: 'factory-pins',
		type: 'symbol',
		source: 'factories',
		layout: {
			// Factories over or near an EU threshold get a danger icon instead of their sector's pin.
			'icon-image': /** @type {any} */ (iconImage(danger)),
			'symbol-sort-key': ['get', 'rank'],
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
	detail.textContent = f.source === 'prtr' ? `${f.activity}. ${f.place}.` : `${f.activity}.`;
	const em = document.createElement('div');
	em.style.cssText = 'margin-top:4px';
	em.textContent = f.source === 'prtr' ? `CO₂ ${fmt(f.co2)} · NOx ${fmt(f.nox)} per year (${YEAR})` : 'Source: OpenStreetMap (no emissions reported)';
	const loc = document.createElement('small');
	loc.style.color = '#666';
	loc.textContent = `${f.lat.toFixed(5)}, ${f.lon.toFixed(5)}`;
	el.append(b, sector, detail, em);
	if (dangerOn && f.level) {
		const d = DANGER[f.level];
		const warn = document.createElement('div');
		warn.style.cssText = `margin-top:6px;padding:4px 6px;border-radius:4px;background:${d.color};color:${d.mark}`;
		const head = document.createElement('b');
		head.textContent = `⚠ ${d.label}`;
		warn.append(head);
		for (const r of f.readings) {
			const line = document.createElement('div');
			line.textContent = `${THRESHOLDS[r.gas].label} ${fmt(r.tonnes)} (${r.year}) = ${Math.round(r.ratio * 100)} % of ${r.threshold.toLocaleString('en-GB')} t`;
			warn.append(line);
		}
		const src = document.createElement('small');
		src.textContent = SOURCE.label;
		warn.append(src);
		el.append(warn);
	}
	el.append(loc);
	popup?.remove();
	popup = new maplibregl.Popup({ offset: [0, -26] }).setLngLat([f.lon, f.lat]).setDOMContent(el).addTo(m);
}

/**
 * @param {maplibregl.Map} m
 * @param {Set<string>} hidden sector ids to hide
 * @param {boolean} [flaggedOnly] show only the factories over or near a threshold
 */
export function filterFactoryPins(m, hidden, flaggedOnly = false) {
	if (!m.getLayer('factory-pins')) return;
	/** @type {any[]} */
	const all = ['all'];
	if (hidden.size) all.push(['!', ['in', ['get', 'sector'], ['literal', [...hidden]]]]);
	if (flaggedOnly) all.push(['!=', ['get', 'level'], 'none']);
	m.setFilter('factory-pins', all.length > 1 ? /** @type {any} */ (all) : null);
}

/** @param {maplibregl.Map} m @param {boolean} on */
export function showFactoryPins(m, on) {
	if (m.getLayer('factory-pins')) m.setLayoutProperty('factory-pins', 'visibility', on ? 'visible' : 'none');
	if (!on) popup?.remove();
}

/**
 * Outline Rotterdam city and the 2 km band around it (the area the pins cover).
 * @param {maplibregl.Map} m
 * @param {string} [beforeId]
 */
export function addZoneOutline(m, beforeId) {
	m.addSource('factory-zone', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: /** @type {any} */ (zone.zone) } });
	m.addSource('factory-city', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: /** @type {any} */ (zone.city) } });
	m.addLayer({ id: 'factory-zone', type: 'line', source: 'factory-zone', paint: { 'line-color': '#17324a', 'line-width': 2, 'line-dasharray': [3, 2] } }, beforeId);
	m.addLayer({ id: 'factory-city', type: 'line', source: 'factory-city', paint: { 'line-color': '#17324a', 'line-width': 1, 'line-opacity': 0.5 } }, beforeId);
}

/** @param {maplibregl.Map} m @param {boolean} on */
export function showZoneOutline(m, on) {
	for (const id of ['factory-zone', 'factory-city']) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
}

/** The zone's bounding box. @returns {[[number, number], [number, number]]} */
export function zoneBounds() {
	let w = 180, s = 90, e = -180, n = -90;
	const rings = zone.zone.type === 'Polygon' ? [zone.zone.coordinates[0]] : zone.zone.coordinates.map((/** @type {any} */ p) => p[0]);
	for (const ring of rings) for (const [x, y] of ring) (w = Math.min(w, x)), (e = Math.max(e, x)), (s = Math.min(s, y)), (n = Math.max(n, y));
	return [[w, s], [e, n]];
}

/** Switch the danger icons (and the threshold details in popups) on or off. @param {maplibregl.Map} m @param {boolean} on */
export function setDangerIcons(m, on) {
	dangerOn = on;
	if (m.getLayer('factory-pins')) m.setLayoutProperty('factory-pins', 'icon-image', /** @type {any} */ (iconImage(on)));
}

/** Fly to a factory and open its popup. @param {maplibregl.Map} m @param {Factory} f */
export function locateFactory(m, f) {
	m.flyTo({ center: [f.lon, f.lat], zoom: 15.5, duration: 2000 });
	openFactory(m, f);
}
