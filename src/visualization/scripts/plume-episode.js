// Builds the smog-episode dataset (plume-episode v1, see src/lib/plume/episode.js): the hourly
// weather of a real stagnant-air episode over Rotterdam and what the air-quality stations
// measured during it.
//
//   node scripts/plume-episode.js --fetch   download (KNMI, Open-Meteo ERA5, Luchtmeetnet)
//   node scripts/plume-episode.js           copy the saved episode into static/ (no network)
//   node scripts/plume-episode.js --reclass recompute the stability classes from the cache (no network)
//
// Saved in data/plume/episode-2017-01.json (repo root), served from static/plume/. Downloads are
// cached in .cache/plume/ like scripts/plume-data.js.
//
// Weather per hour: wind direction and speed at 10 m and the Pasquill stability class from KNMI
// station 344 (Rotterdam Airport; stability from wind, sunshine and cloud, as for the typical
// year), and the mixing height (boundary-layer height) from the ERA5 reanalysis for Rotterdam.

import { mkdir, readFile, writeFile, copyFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { pasquill } from '../src/lib/plume/climate.js';
import { hourElevation } from '../src/lib/plume/sun.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const NAME = 'episode-2017-01.json';
const SAVED = join(ROOT, '../../data/plume', NAME);
const SERVED = join(ROOT, 'static/plume', NAME);
const REGIONAL = join(ROOT, '../../data/plume/rotterdam.json');
const CACHE = join(ROOT, '.cache/plume');
const UA = { 'User-Agent': 'plume-screening-prototype/0.1' };

// The January 2017 winter smog: light easterly winds and a shallow mixing layer for days. The
// Rotterdam stations measured NO₂ up to about 150 µg/m³ and PM10 up to about 85 µg/m³ an hour.
const EPISODE = {
	id: '2017-01',
	title: 'Winter smog, January 2017',
	start: '2017-01-20T00:00:00Z', // first hour (start of hour, UTC)
	hours: 144
};
const KNMI_STATION = 344;
const POINT = { lat: 51.91, lon: 4.45 }; // ERA5 mixing height taken over the city
// Luchtmeetnet stations in the regional domain that measured in January 2017.
const STATIONS = ['NL01484', 'NL01485', 'NL01487', 'NL01488', 'NL01491', 'NL01493', 'NL01494', 'NL01495', 'NL01496', 'NL10418', 'NL01489'];
const FORMULAS = ['NO2', 'SO2', 'PM10'];

/** @param {string} name @param {() => Promise<any>} make */
async function cached(name, make) {
	const file = join(CACHE, name);
	try {
		return JSON.parse(await readFile(file, 'utf8'));
	} catch {
		const value = await make();
		await mkdir(dirname(file), { recursive: true });
		await writeFile(file, JSON.stringify(value));
		return value;
	}
}

/** @param {string} url */
async function get(url, tries = 3) {
	for (let n = 1; ; n++) {
		try {
			const res = await fetch(url, { headers: UA });
			if (!res.ok) throw new Error(`HTTP ${res.status}`);
			return await res.json();
		} catch (err) {
			if (n >= tries) throw new Error(`${url}: ${/** @type {Error} */ (err).message}`);
			await new Promise((r) => setTimeout(r, 1000 * n));
		}
	}
}

const t0 = Date.parse(EPISODE.start);
const end = t0 + EPISODE.hours * 3600e3;
/** Hour index in the episode for a time in ms, or -1. @param {number} t */
const slot = (t) => {
	const k = Math.round((t - t0) / 3600e3);
	return k >= 0 && k < EPISODE.hours ? k : -1;
};
const day = (/** @type {number} */ t) => new Date(t).toISOString().slice(0, 10);

/** KNMI hourly DD, FH, Q, N. HH is the hour ending at HH UT, so HH = 1 is 00–01 UT. */
async function knmi() {
	const text = await cached(`knmi-${KNMI_STATION}-${EPISODE.id}.json`, async () => {
		const ymd = (/** @type {number} */ t) => day(t).replaceAll('-', '');
		const body = new URLSearchParams({ start: `${ymd(t0)}01`, end: `${ymd(end - 1)}24`, vars: 'DD:FH:Q:N', stns: String(KNMI_STATION) });
		const res = await fetch('https://www.daggegevens.knmi.nl/klimatologie/uurgegevens', { method: 'POST', body, headers: UA });
		if (!res.ok) throw new Error(`KNMI: ${res.status}`);
		return res.text();
	});
	const num = (/** @type {string} */ s) => (s === undefined || s.trim() === '' ? NaN : Number(s));
	/** @type {any[]} */
	const out = Array(EPISODE.hours).fill(null);
	for (const line of text.split('\n')) {
		if (!line.trim() || line.startsWith('#')) continue;
		const [, ymd, hh, dd, fh, q, n] = line.split(',').map((s) => s.trim());
		const t = Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3;
		const k = slot(t);
		if (k < 0) continue;
		const cloud = num(n);
		out[k] = { dd: num(dd), fh: num(fh), q: Math.max(num(q), 0) || 0, n: Number.isFinite(cloud) ? cloud : null };
	}
	return out;
}

/** ERA5 boundary-layer height (m) per hour, via the Open-Meteo archive. */
async function mixingHeight() {
	const d = await cached(`era5-blh-${EPISODE.id}.json`, () =>
		get(
			`https://archive-api.open-meteo.com/v1/archive?latitude=${POINT.lat}&longitude=${POINT.lon}&start_date=${day(t0)}&end_date=${day(end - 1)}&hourly=boundary_layer_height&timezone=UTC`
		)
	);
	/** @type {(number | null)[]} */
	const out = Array(EPISODE.hours).fill(null);
	d.hourly.time.forEach((/** @type {string} */ t, /** @type {number} */ i) => {
		const k = slot(Date.parse(`${t}:00Z`));
		if (k >= 0) out[k] = d.hourly.boundary_layer_height[i];
	});
	return out;
}

/** Luchtmeetnet stations and their hourly measurements, µg/m³. */
async function measurements() {
	const stations = [];
	/** @type {Record<string, Record<string, (number | null)[]>>} */
	const values = Object.fromEntries(FORMULAS.map((f) => [f, {}]));
	for (const id of STATIONS) {
		const st = (await cached(`lmn-station-${id}.json`, () => get(`https://api.luchtmeetnet.nl/open_api/stations/${id}`))).data;
		const [lon, lat] = st.geometry.coordinates;
		stations.push({ id, name: st.location, lon, lat });
		for (const f of FORMULAS) {
			if (!st.components?.includes(f)) continue;
			const rows = await cached(`lmn-${id}-${f}-${EPISODE.id}.json`, async () => {
				// The API returns at most 7 days per request; the episode fits in one.
				const url = `https://api.luchtmeetnet.nl/open_api/measurements?station_number=${id}&formula=${f}&start=${new Date(t0).toISOString()}&end=${new Date(end).toISOString()}&page=1&order_by=timestamp_measured&order_direction=asc`;
				return (await get(url)).data;
			});
			/** @type {(number | null)[]} */
			const series = Array(EPISODE.hours).fill(null);
			// timestamp_measured is the end of the averaging hour. Negative values (instrument noise near
			// zero, e.g. PM10 −3.25 at Schiedamsevest) are dropped.
			for (const r of rows) {
				const k = slot(Date.parse(r.timestamp_measured) - 3600e3);
				if (k >= 0 && Number.isFinite(r.value) && r.value >= 0) series[k] = r.value;
			}
			if (series.some((v) => v !== null)) values[f][id] = series;
		}
	}
	return { stations, values };
}

async function main() {
	if (process.argv.includes('--reclass')) {
		// Offline: recompute only the stability column of the saved episode from the cached KNMI
		// rows (after a change to climate.js `pasquill`), with the speed as stored. Everything else
		// (wind, lid, measurements) is kept as it is.
		const saved = JSON.parse(await readFile(SAVED, 'utf8'));
		const met = await knmi();
		const changed = [];
		saved.hours = saved.hours.map((/** @type {any[]} */ row, /** @type {number} */ k) => {
			const h = met[k];
			if (!h) throw new Error(`KNMI hour ${k} missing in the cache`);
			const stability = pasquill(Number(row[2]), (h.q * 10000) / 3600, h.n, hourElevation(t0 + k * 3600e3));
			if (stability !== row[3]) changed.push(`${row[0]} ${row[3]}→${stability}`);
			return [row[0], row[1], row[2], stability, ...row.slice(4)];
		});
		await writeFile(SAVED, JSON.stringify(saved));
		await mkdir(dirname(SERVED), { recursive: true });
		await copyFile(SAVED, SERVED);
		console.log(`  ${changed.length} of ${saved.hours.length} hours changed class:\n  ${changed.join('\n  ')}`);
		return;
	}
	if (!process.argv.includes('--fetch')) {
		try {
			await access(SAVED);
		} catch {
			console.log('plume-episode: no saved episode yet (run npm run plume:episode).');
			return;
		}
		await mkdir(dirname(SERVED), { recursive: true });
		await copyFile(SAVED, SERVED);
		return;
	}
	const { origin } = JSON.parse(await readFile(REGIONAL, 'utf8'));
	const M = 111320;
	const toLocal = (/** @type {number} */ lon, /** @type {number} */ lat) => [
		Math.round((lon - origin.lon) * M * Math.cos((origin.lat * Math.PI) / 180)),
		Math.round((lat - origin.lat) * M)
	];

	console.log('KNMI hourly weather…');
	const met = await knmi();
	console.log('ERA5 mixing height…');
	const mix = await mixingHeight();
	console.log('Luchtmeetnet…');
	const { stations, values } = await measurements();

	// Calm (DD 0) and variable (DD 990) hours have no direction: keep the last known one, so the
	// plume stays where it was rather than jumping. They are flagged.
	let lastDir = 90;
	const hours = met.map((h, k) => {
		if (!h) throw new Error(`KNMI hour ${k} missing`);
		const calm = h.dd === 0 || h.dd === 990 || !Number.isFinite(h.dd);
		if (!calm) lastDir = h.dd % 360;
		const u10 = Math.max((h.fh || 0) / 10, 0.5);
		const stability = pasquill(u10, (h.q * 10000) / 3600, h.n, hourElevation(t0 + k * 3600e3));
		const m = mix[k] ?? 300;
		return [new Date(t0 + k * 3600e3).toISOString().slice(0, 13) + ':00Z', lastDir, +u10.toFixed(1), stability, Math.round(m), calm ? 1 : 0];
	});

	const out = {
		format: 'plume-episode',
		version: 1,
		id: EPISODE.id,
		title: EPISODE.title,
		note: 'Weather and measurements of January 2017, with the 2024 emissions of the regional dataset: "what if this weather came back".',
		generated: new Date().toISOString().slice(0, 10),
		// [time (UTC, start of hour), wind from (°), wind at 10 m (m/s), stability, mixing height (m), calm or variable (1)]
		hours,
		stations: stations.map((s) => {
			const [x, y] = toLocal(s.lon, s.lat);
			return { ...s, x, y };
		}),
		measured: values,
		attribution: [
			{ name: `KNMI hourly weather, station ${KNMI_STATION} Rotterdam`, url: 'https://www.knmi.nl/nederland-nu/klimatologie/uurgegevens', licence: 'KNMI open data, credit KNMI' },
			{ name: 'ERA5 boundary-layer height (Copernicus/ECMWF) via Open-Meteo', url: 'https://open-meteo.com/en/docs/historical-weather-api', licence: 'CC BY 4.0' },
			{ name: 'Luchtmeetnet hourly measurements (RIVM, DCMR)', url: 'https://www.luchtmeetnet.nl', licence: 'open data, credit Luchtmeetnet' }
		]
	};
	await mkdir(dirname(SAVED), { recursive: true });
	await writeFile(SAVED, JSON.stringify(out));
	await mkdir(dirname(SERVED), { recursive: true });
	await copyFile(SAVED, SERVED);
	const calm = hours.filter((h) => h[5]).length;
	const meanU = hours.reduce((a, h) => a + Number(h[2]), 0) / hours.length;
	const meanMix = hours.reduce((a, h) => a + Number(h[4]), 0) / hours.length;
	console.log(`  ${hours.length} hours from ${hours[0][0]}: mean wind ${meanU.toFixed(1)} m/s, ${calm} calm, mean mixing height ${Math.round(meanMix)} m`);
	console.log(`  ${stations.length} stations; series: ${FORMULAS.map((f) => `${f} ${Object.keys(values[f]).length}`).join(', ')}`);
	console.log(`Saved ${SAVED}`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
