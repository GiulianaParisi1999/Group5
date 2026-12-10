// The areas with the most NOx from the factories over the EU emission threshold, as a yearly mean,
// for the "Evaluation of pollutants" page.
//
//   node scripts/nox-areas.js
//
// Factories: those the page flags as over an E-PRTR Annex II threshold (src/lib/thresholds.js,
// level "above") in Rotterdam city and 2 km around it (data/industry/rotterdam-factories.json).
// Their 2024 NOx, stack height and plume rise come from the regional plume dataset
// (data/plume/rotterdam.json), as on the Regional plumes page.
//
// Weather: every hour of 2024 from the Open-Meteo archive (ERA5, CC BY 4.0) at the factories:
// wind at 10 m, cloud cover and sunshine, turned into a Pasquill stability class. Each hour runs
// the Gaussian plume model of the Regional plumes page (src/lib/plume/gaussian.js) on its 200 m
// grid; the yearly mean is the average over all hours. A screening estimate: flat terrain, no
// chemistry (NOx as emitted), no traffic, shipping or background.
//
// Saved in data/industry/nox-areas.json: the most affected 10 % of grid squares, and the schools,
// day nurseries, hospitals and care homes of the plume dataset that lie in them.

import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gridConcentration, kgPerYearToGPerS } from '../src/lib/plume/gaussian.js';
import { toLngLat } from '../src/lib/plume/regional.js';
import { assess } from '../src/lib/thresholds.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = join(HERE, '../../../data');
const OUT = join(DATA, 'industry/nox-areas.json');

const YEAR = 2024;
/** Share of grid squares shown: the most affected tenth. */
export const TOP_SHARE = 0.1;

/**
 * Pasquill stability class from wind at 10 m, cloud cover and incoming sunshine (Turner's
 * scheme, simplified: in-between classes go to the more stable one).
 * @param {number} u m/s @param {number} cloud % @param {number} sun W/m²
 * @returns {import('../src/lib/plume/gaussian.js').Stability}
 */
export function stabilityClass(u, cloud, sun) {
	if (cloud >= 90) return 'D';
	if (sun > 0) {
		const strength = sun > 600 ? 0 : sun > 300 ? 1 : 2; // strong, moderate, slight
		const table = [
			['A', 'B', 'B'], // u < 2
			['B', 'B', 'C'], // 2–3
			['B', 'C', 'C'], // 3–5
			['C', 'D', 'D'], // 5–6
			['C', 'D', 'D'] // > 6
		];
		const row = u < 2 ? 0 : u < 3 ? 1 : u < 5 ? 2 : u < 6 ? 3 : 4;
		return /** @type {any} */ (table[row][strength]);
	}
	if (cloud >= 50) return u < 3 ? 'E' : 'D';
	return u < 3 ? 'F' : u < 5 ? 'E' : 'D';
}

/**
 * The value at or above which a cell is in the top `share` of the cells above zero.
 * @param {ArrayLike<number>} values @param {number} share
 */
export function topCutoff(values, share) {
	const pos = Array.from(values).filter((v) => v > 0).sort((a, b) => b - a);
	if (!pos.length) return Infinity;
	return pos[Math.max(0, Math.ceil(pos.length * share) - 1)];
}

/** @param {{ lon: number, lat: number }} at */
async function fetchWeather(at) {
	const url =
		'https://archive-api.open-meteo.com/v1/archive' +
		`?latitude=${at.lat.toFixed(3)}&longitude=${at.lon.toFixed(3)}&start_date=${YEAR}-01-01&end_date=${YEAR}-12-31` +
		'&hourly=wind_speed_10m,wind_direction_10m,cloud_cover,shortwave_radiation&wind_speed_unit=ms&timezone=GMT';
	const res = await fetch(url, { headers: { 'User-Agent': 'plume-screening-prototype/0.1' } });
	if (!res.ok) throw new Error(`Open-Meteo archive: HTTP ${res.status}`);
	const h = (await res.json()).hourly;
	return h.time
		.map((/** @type {string} */ _, /** @type {number} */ i) => ({ u: h.wind_speed_10m[i], dir: h.wind_direction_10m[i], cloud: h.cloud_cover[i], sun: h.shortwave_radiation[i] }))
		.filter((/** @type {any} */ w) => w.u != null && w.dir != null && w.cloud != null && w.sun != null);
}

async function main() {
	const read = async (/** @type {string} */ p) => JSON.parse(await readFile(join(DATA, p), 'utf8'));
	const [plume, co2, zone] = await Promise.all([read('plume/rotterdam.json'), read('co2/rotterdam-co2.json'), read('industry/rotterdam-factories.json')]);

	const inZone = new Set(zone.prtr_ids.map(String));
	const flagged = co2.facilities.filter((/** @type {any} */ f) => inZone.has(String(f.id)) && assess(f).level === 'above');
	const sources = flagged.map((/** @type {any} */ f) => {
		const s = plume.sources.find((/** @type {any} */ s) => String(s.id) === String(f.id));
		if (!s) throw new Error(`${f.name} (${f.id}) is not in the regional plume dataset`);
		return { id: String(f.id), name: f.name, lon: s.lon, lat: s.lat, x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, nox_t: s.emissions.NOx / 1000, q: kgPerYearToGPerS(s.emissions.NOx) };
	});
	const at = { lon: sources.reduce((a, s) => a + s.lon, 0) / sources.length, lat: sources.reduce((a, s) => a + s.lat, 0) / sources.length };
	const hours = await fetchWeather(at);

	const { grid, origin } = plume;
	const sum = new Float64Array(grid.nx * grid.ny);
	for (const w of hours) {
		const met = { u10: Math.max(w.u, 1), direction: w.dir, stability: stabilityClass(w.u, w.cloud, w.sun) };
		const [field] = gridConcentration({ sources, grid, met });
		for (let k = 0; k < field.length; k++) sum[k] += field[k];
	}
	const mean = sum.map((v) => v / hours.length);
	const cutoff = topCutoff(mean, TOP_SHARE);

	const round = (/** @type {number} */ v, /** @type {number} */ d) => Math.round(v * 10 ** d) / 10 ** d;
	/** @type {number[][]} */
	const cells = [];
	for (let j = 0; j < grid.ny; j++)
		for (let i = 0; i < grid.nx; i++) {
			const c = mean[j * grid.nx + i];
			if (!(c >= cutoff)) continue;
			const [w, s] = toLngLat(origin, grid.x0 + i * grid.dx, grid.y0 + j * grid.dx);
			const [e, n] = toLngLat(origin, grid.x0 + (i + 1) * grid.dx, grid.y0 + (j + 1) * grid.dx);
			cells.push([round(w, 5), round(s, 5), round(e, 5), round(n, 5), round(c, 4)]);
		}

	// Schools, day nurseries, hospitals and care homes (from the plume dataset) in a shown square.
	const sites = plume.sites
		.map((/** @type {any[]} */ [x, y, type, name]) => {
			const i = Math.floor((x - grid.x0) / grid.dx);
			const j = Math.floor((y - grid.y0) / grid.dx);
			if (i < 0 || j < 0 || i >= grid.nx || j >= grid.ny) return null;
			const c = mean[j * grid.nx + i];
			if (!(c >= cutoff)) return null;
			const [lon, lat] = toLngLat(origin, x, y);
			return { type, name, lon: round(lon, 5), lat: round(lat, 5), c: round(c, 4) };
		})
		.filter(Boolean)
		.sort((/** @type {any} */ a, /** @type {any} */ b) => b.c - a.c);

	const result = {
		format: 'nox-areas',
		version: 1,
		pollutant: 'NOx',
		unit: 'µg/m³',
		year: YEAR,
		hours: hours.length,
		cell_m: grid.dx,
		top_share: TOP_SHARE,
		cutoff: round(cutoff, 4),
		max: round(Math.max(...mean), 4),
		industries: sources.map(({ id, name, lon, lat, nox_t }) => ({ id, name, lon, lat, nox_t })),
		weather: { source: 'Open-Meteo historical weather API (ERA5)', url: 'https://open-meteo.com/en/docs/historical-weather-api', licence: 'CC BY 4.0' },
		cells, // [west, south, east, north, yearly mean µg/m³]
		sites // [{ type: school | daycare | hospital | care, name, lon, lat, c: yearly mean of its square }], worst first
	};
	await writeFile(OUT, JSON.stringify(result));
	console.log(`nox-areas: ${sources.map((s) => s.name).join(', ')}; ${hours.length} hours; ${cells.length} squares ≥ ${result.cutoff} µg/m³ (max ${result.max}); ${sites.length} sites inside`);
}

// Run as a script (not when a test imports the helpers).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
