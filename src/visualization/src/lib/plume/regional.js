// The regional plume dataset (`plume-regional`, version 1): one JSON file, written by
// scripts/plume-data.js.
//
// {
//   format: 'plume-regional', version: 1, title, emission_year,
//   origin: { lon, lat },                 // local metres are east/north of this point
//   grid: { nx, ny, dx, x0, y0 },         // concentration grid, cell centres at x0 + (i + 0.5)·dx
//   pollutants: ['NOx', 'PM10', ...],     // kg/year in each source's `emissions`
//   sectors: [{ id, label, color: '#rrggbb', height, buoyancy }],   // default stack per sector
//   sources: [{ id, name, sector, lon, lat, x, y, height, buoyancy, stack_assumed, emissions }],
//   squares: [[x, y, total, young, old], ...],   // CBS 100 m squares: residents, under 15, 65+
//   sites: [[x, y, type, name], ...],            // schools, daycare, hospitals, care homes
//   attribution: [{ name, url, licence }]
// }

/** Local equirectangular metres → lon/lat; fine at this scale (under 0.1% across 50 km). */
const M_PER_DEG_LAT = 111320;

/** @param {{ lon: number, lat: number }} o @param {number} x @param {number} y @returns {[number, number]} */
export function toLngLat(o, x, y) {
	return [o.lon + x / (M_PER_DEG_LAT * Math.cos((o.lat * Math.PI) / 180)), o.lat + y / M_PER_DEG_LAT];
}

/** @param {{ lon: number, lat: number }} o @param {number} lon @param {number} lat @returns {[number, number]} */
export function toLocal(o, lon, lat) {
	return [(lon - o.lon) * M_PER_DEG_LAT * Math.cos((o.lat * Math.PI) / 180), (lat - o.lat) * M_PER_DEG_LAT];
}

/** @type {Record<string, { label: string, plural: string, color: string }>} */
export const SITE_TYPES = {
	school: { label: 'School', plural: 'Schools', color: '#1f77b4' },
	daycare: { label: 'Day nursery', plural: 'Day nurseries', color: '#17becf' },
	hospital: { label: 'Hospital', plural: 'Hospitals', color: '#d62728' },
	care: { label: 'Care home', plural: 'Care homes', color: '#8c564b' }
};

/** Concentration colours: pale lilac to deep indigo, apart from the sector hues. @param {number} t 0–1 */
export function concColor(t) {
	t = Math.min(Math.max(t, 0), 1);
	const stops = [
		[237, 231, 246],
		[188, 170, 222],
		[128, 105, 190],
		[78, 52, 150],
		[36, 18, 92]
	];
	const f = t * (stops.length - 1);
	const k = Math.min(Math.floor(f), stops.length - 2);
	const u = f - k;
	return stops[k].map((a, n) => Math.round(a + (stops[k + 1][n] - a) * u));
}

/** @param {string} hex */
const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255);

/**
 * Fetch and unpack the dataset for the page.
 * @param {string} url
 */
export async function loadRegional(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Could not load the regional dataset (${res.status}): run npm run plume:data`);
	const d = await res.json();
	if (d.format !== 'plume-regional' || d.version !== 1) throw new Error('Not a plume-regional v1 dataset');
	/** @type {Record<string, any>} */
	const sectorById = {};
	for (const s of d.sectors) sectorById[s.id] = { ...s, css: s.color, rgb: rgb(s.color) };
	return {
		...d,
		sectorById,
		squares: d.squares.map((/** @type {number[]} */ [x, y, total, young, old]) => ({ x, y, total, young, old })),
		sites: d.sites.map((/** @type {[number, number, string, string]} */ [x, y, type, name], /** @type {number} */ k) => ({ k, x, y, type, name }))
	};
}
