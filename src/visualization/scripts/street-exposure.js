// Streets within 5 km of a school, each with the yearly mean NOx from the factories over the EU
// emission threshold, as a walking and cycling network for the street page (/streets).
//
//   node scripts/street-exposure.js                 streets from the Overpass API
//   node scripts/street-exposure.js --osm FILE      streets from scripts/street-osm.py's output
//
// Streets: OpenStreetMap (ODbL) via the Overpass API: every way a person can walk or cycle on
// (no motorways or trunk roads). Chains of street between junctions become one edge, with its
// length and its length-weighted mean NOx.
//
// NOx: the same yearly mean as the yellow areas (scripts/nox-areas.js): the Regional plumes
// Gaussian model for the factories over the threshold, run on every hour of 2024's weather, here
// on a 50 m grid and read at each street point. Industrial NOx only: no traffic or background.
//
// Saved in data/streets/<school id>.json.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gridConcentration, kgPerYearToGPerS } from '../src/lib/plume/gaussian.js';
import { toLocal } from '../src/lib/plume/regional.js';
import { stabilityClass } from './nox-areas.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const DATA = join(HERE, '../../../data');
const YEAR = 2024;
const RADIUS = 5000; // m around the school
const CELL = 50; // NOx grid, m
const UA = { 'User-Agent': 'plume-screening-prototype/0.1' };
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];

/** The schools with a street page. */
const SCHOOLS = [{ id: 'sint-bernardus', name: 'Sint Bernardus' }];

const WALK_BIKE = 'residential|living_street|unclassified|tertiary|tertiary_link|secondary|secondary_link|primary|primary_link|service|pedestrian|footway|cycleway|path|track|steps|bridleway';

/**
 * Who may use a way: walkers, cyclists or both.
 * @param {Record<string, string>} t OSM tags
 * @returns {{ walk: boolean, bike: boolean }}
 */
export function modes(t) {
	const no = (/** @type {string | undefined} */ v) => v === 'no' || v === 'private';
	const yes = (/** @type {string | undefined} */ v) => v === 'yes' || v === 'designated' || v === 'permissive';
	if (no(t.access) && !yes(t.foot) && !yes(t.bicycle)) return { walk: false, bike: false };
	const hw = t.highway;
	const walk = !no(t.foot);
	let bike = !no(t.bicycle);
	if (['footway', 'pedestrian', 'steps', 'path', 'bridleway'].includes(hw) && !yes(t.bicycle)) bike = false;
	if (hw === 'steps') bike = false;
	return { walk, bike };
}

async function overpass(/** @type {string} */ query) {
	for (const url of OVERPASS) {
		try {
			const res = await fetch(url, { method: 'POST', headers: { ...UA, 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ data: query }) });
			if (res.ok) return (await res.json()).elements;
			console.error(`overpass ${url}: HTTP ${res.status}`);
		} catch (e) {
			console.error(`overpass ${url}: ${e}`); // mirrors are often busy: try the next one
		}
	}
	throw new Error('no Overpass server answered');
}

async function weather(/** @type {{ lon: number, lat: number }} */ at) {
	const url =
		'https://archive-api.open-meteo.com/v1/archive' +
		`?latitude=${at.lat.toFixed(3)}&longitude=${at.lon.toFixed(3)}&start_date=${YEAR}-01-01&end_date=${YEAR}-12-31` +
		'&hourly=wind_speed_10m,wind_direction_10m,cloud_cover,shortwave_radiation&wind_speed_unit=ms&timezone=GMT';
	const h = (await (await fetch(url, { headers: UA })).json()).hourly;
	return h.time
		.map((/** @type {string} */ _, /** @type {number} */ i) => ({ u: h.wind_speed_10m[i], dir: h.wind_direction_10m[i], cloud: h.cloud_cover[i], sun: h.shortwave_radiation[i] }))
		.filter((/** @type {any} */ w) => w.u != null && w.dir != null && w.cloud != null && w.sun != null);
}

async function main() {
	const read = async (/** @type {string} */ p) => JSON.parse(await readFile(join(DATA, p), 'utf8'));
	const [plume, areas] = await Promise.all([read('plume/rotterdam.json'), read('industry/nox-areas.json')]);
	const sources = areas.industries.map((/** @type {any} */ i) => {
		const s = plume.sources.find((/** @type {any} */ s) => String(s.id) === i.id);
		return { name: s.name, x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions.NOx) };
	});
	const hours = await weather({ lon: areas.industries[0].lon, lat: areas.industries[0].lat });

	for (const school of SCHOOLS) {
		const site = areas.sites.find((/** @type {any} */ s) => s.name === school.name);
		if (!site) throw new Error(`${school.name} is not among the sites in the yellow areas`);
		const [sx, sy] = toLocal(plume.origin, site.lon, site.lat);

		// Yearly mean NOx on a 50 m grid around the school.
		const n = Math.ceil((2 * RADIUS) / CELL) + 3;
		const grid = { nx: n, ny: n, dx: CELL, x0: sx - (n * CELL) / 2, y0: sy - (n * CELL) / 2 };
		const sum = new Float64Array(n * n);
		for (const w of hours) {
			const met = { u10: Math.max(w.u, 1), direction: w.dir, stability: stabilityClass(w.u, w.cloud, w.sun) };
			const [f] = gridConcentration({ sources, grid, met });
			for (let k = 0; k < f.length; k++) sum[k] += f[k];
		}
		const field = sum.map((v) => v / hours.length);
		/** Bilinear NOx at local metres. @param {number} x @param {number} y */
		const noxAt = (x, y) => {
			const fx = Math.min(Math.max((x - grid.x0) / CELL - 0.5, 0), n - 1.001);
			const fy = Math.min(Math.max((y - grid.y0) / CELL - 0.5, 0), n - 1.001);
			const i = Math.floor(fx), j = Math.floor(fy), a = fx - i, b = fy - j;
			const v = (/** @type {number} */ ii, /** @type {number} */ jj) => field[jj * n + ii];
			return (1 - a) * (1 - b) * v(i, j) + a * (1 - b) * v(i + 1, j) + (1 - a) * b * v(i, j + 1) + a * b * v(i + 1, j + 1);
		};

		// Streets from OpenStreetMap.
		// --osm FILE: streets already extracted by scripts/street-osm.py (when Overpass is unreachable).
		const osmFile = process.argv.includes('--osm') ? process.argv[process.argv.indexOf('--osm') + 1] : null;
		const els = osmFile
			? JSON.parse(await readFile(osmFile, 'utf8')).elements
			: await overpass(`[out:json][timeout:120];way(around:${RADIUS},${site.lat},${site.lon})[highway~"^(${WALK_BIKE})$"];(._;>;);out body qt;`);
		/** @type {Map<number, [number, number]>} */
		const coord = new Map();
		for (const e of els) if (e.type === 'node') coord.set(e.id, [e.lon, e.lat]);
		const ways = els.filter((/** @type {any} */ e) => e.type === 'way').map((/** @type {any} */ w) => ({ nodes: w.nodes.filter((/** @type {number} */ id) => coord.has(id)), tags: w.tags ?? {}, ...modes(w.tags ?? {}) })).filter((/** @type {any} */ w) => (w.walk || w.bike) && w.nodes.length > 1);

		// Junctions: nodes on more than one way, or at a way's end.
		/** @type {Map<number, number>} */
		const uses = new Map();
		for (const w of ways) w.nodes.forEach((/** @type {number} */ id, /** @type {number} */ k) => uses.set(id, (uses.get(id) ?? 0) + (k === 0 || k === w.nodes.length - 1 ? 2 : 1)));
		/** @type {Map<number, number>} */
		const index = new Map();
		/** @type {[number, number][]} */
		const nodes = [];
		const junction = (/** @type {number} */ id) => {
			if (!index.has(id)) {
				index.set(id, nodes.length);
				const [lon, lat] = /** @type {[number, number]} */ (coord.get(id));
				nodes.push([Math.round(lon * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6]);
			}
			return /** @type {number} */ (index.get(id));
		};

		const edges = [];
		for (const w of ways) {
			let start = 0;
			for (let k = 1; k < w.nodes.length; k++) {
				if (k < w.nodes.length - 1 && (uses.get(w.nodes[k]) ?? 0) < 2) continue;
				const ids = w.nodes.slice(start, k + 1);
				let len = 0, dose = 0;
				const line = ids.map((/** @type {number} */ id) => /** @type {[number, number]} */ (coord.get(id)));
				for (let p = 1; p < line.length; p++) {
					const [x0, y0] = toLocal(plume.origin, ...line[p - 1]);
					const [x1, y1] = toLocal(plume.origin, ...line[p]);
					const l = Math.hypot(x1 - x0, y1 - y0);
					len += l;
					dose += l * noxAt((x0 + x1) / 2, (y0 + y1) / 2);
				}
				if (len > 0)
					edges.push({
						a: junction(ids[0]),
						b: junction(ids[ids.length - 1]),
						len: Math.round(len * 10) / 10,
						nox: Math.round((dose / len) * 10000) / 10000,
						walk: w.walk,
						bike: w.bike,
						name: w.tags.name ?? '',
						line: line.slice(1, -1).flatMap(([lon, lat]) => [Math.round(lon * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6])
					});
				start = k;
			}
		}

		const values = edges.map((e) => e.nox).sort((a, b) => a - b);
		const result = {
			format: 'street-exposure',
			version: 1,
			school: { id: school.id, name: site.name, type: site.type, lon: site.lon, lat: site.lat },
			radius_m: RADIUS,
			pollutant: 'NOx',
			unit: 'µg/m³',
			year: YEAR,
			hours: hours.length,
			industries: areas.industries.map((/** @type {any} */ i) => i.name),
			range: [values[0], values[values.length - 1]],
			nodes,
			edges, // a, b: node index; len m; nox: yearly mean µg/m³; line: inner points [lon, lat, ...]
			attribution: [
				{ name: 'Streets © OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright', licence: 'ODbL' },
				{ name: 'Weather: Open-Meteo historical weather API (ERA5)', url: 'https://open-meteo.com/en/docs/historical-weather-api', licence: 'CC BY 4.0' }
			]
		};
		await mkdir(join(DATA, 'streets'), { recursive: true });
		await writeFile(join(DATA, 'streets', `${school.id}.json`), JSON.stringify(result));
		console.log(`street-exposure: ${school.name}: ${nodes.length} junctions, ${edges.length} streets, NOx ${result.range[0]}–${result.range[1]} µg/m³`);
	}
}

// Run as a script (not when a test imports modes).
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
