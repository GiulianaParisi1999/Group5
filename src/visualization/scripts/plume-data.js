// Builds the regional plume dataset (plume-regional v1, see src/lib/plume/regional.js):
// industrial point sources with their emissions, CBS population on 100 m squares, and
// sensitive sites (schools, childcare, hospitals, care homes), for the Rotterdam port and city.
//
//   node scripts/plume-data.js --fetch   download everything (a few minutes; CBS is ~130 MB)
//   node scripts/plume-data.js --reclimate   recompute only the wind climate from the cache (no network)
//   node scripts/plume-data.js           copy the saved dataset into static/ (no network)
//
// The result is saved in data/plume/rotterdam.json (repo root) and served from
// static/plume/rotterdam.json. Downloads are cached in .cache/plume/, so a second --fetch is
// quick; delete that folder to download afresh. Hospitals and care homes come from
// data/plume/osm-care.json, written by scripts/plume-osm.py.

import { mkdir, readFile, writeFile, copyFile, access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMBUSTION, COMBUSTION_NOX_KG, SECTORS, sectorFor } from './plume-sectors.js';
import { buildClimate } from '../src/lib/plume/climate.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const SAVED = join(ROOT, '../../data/plume/rotterdam.json');
const OSM = join(ROOT, '../../data/plume/osm-care.json');
const SERVED = join(ROOT, 'static/plume/rotterdam.json');
const CACHE = join(ROOT, '.cache/plume');

const BBOX = { west: 3.95, south: 51.82, east: 4.65, north: 52.0 };
const ORIGIN = { lon: 4.3, lat: 51.91 };
const CELL = 200; // concentration grid, m
const YEAR = 2024; // emissions and population
const UA = { 'User-Agent': 'plume-screening-prototype/0.1' };

/** Emissieregistratie substance → our pollutant name. */
const POLLUTANTS = {
	'Stikstofoxiden (als NO2)': 'NOx',
	'Fijnstof (PM10)': 'PM10',
	'Fijnstof (PM2,5)': 'PM2.5',
	'Zwaveloxiden (als SO2)': 'SO2',
	Ammoniak: 'NH3',
	NMVOS: 'NMVOC'
};

const M_PER_DEG_LAT = 111320;
const toLocal = (/** @type {number} */ lon, /** @type {number} */ lat) => [
	Math.round((lon - ORIGIN.lon) * M_PER_DEG_LAT * Math.cos((ORIGIN.lat * Math.PI) / 180)),
	Math.round((lat - ORIGIN.lat) * M_PER_DEG_LAT)
];
const inBox = (/** @type {number} */ lon, /** @type {number} */ lat) => lon >= BBOX.west && lon <= BBOX.east && lat >= BBOX.south && lat <= BBOX.north;

// ── Fetching, cached ──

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

/** @param {string} url @param {'json' | 'text' | 'latin1'} [as] */
async function get(url, as = 'json', tries = 3) {
	for (let n = 1; ; n++) {
		try {
			const res = await fetch(url, { headers: UA });
			if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
			if (as === 'json') return await res.json();
			if (as === 'latin1') return new TextDecoder('latin1').decode(await res.arrayBuffer());
			return await res.text();
		} catch (err) {
			if (n >= tries) throw new Error(`${url}: ${/** @type {Error} */ (err).message}`);
			await new Promise((r) => setTimeout(r, 1000 * n));
		}
	}
}

/** Run `f` over `items`, `limit` at a time. @template T, R @param {T[]} items @param {number} limit @param {(t: T) => Promise<R>} f */
async function pool(items, limit, f) {
	/** @type {R[]} */
	const out = new Array(items.length);
	let next = 0;
	await Promise.all(
		Array.from({ length: limit }, async () => {
			while (next < items.length) {
				const k = next++;
				out[k] = await f(items[k]);
			}
		})
	);
	return out;
}

// ── Sources: Emissieregistratie ──

async function sources() {
	// The WFS is off; a 1×1 GetFeatureInfo returns every facility point in the country.
	const points = await cached('er-points.json', () =>
		get(
			'https://data.emissieregistratie.nl/geoserver/wms?service=WMS&version=1.1.1&request=GetFeatureInfo&layers=emissie_registratie:bedrijven&query_layers=emissie_registratie:bedrijven&styles=&srs=EPSG:4326&bbox=3.95,51.82,4.65,52.00&width=1&height=1&x=0&y=0&info_format=application/json&feature_count=50000'
		)
	);
	const companies = await cached('er-companies.json', () => get('https://data.emissieregistratie.nl/api/data/companies'));
	/** @type {Map<string, any>} */
	const byId = new Map(companies.map((/** @type {any} */ c) => [String(c.companyId), c]));

	/** @type {Map<string, { lon: number, lat: number }>} */
	const here = new Map();
	for (const f of points.features) {
		const [lon, lat] = f.geometry.coordinates;
		const id = String(f.properties.IRG_ID);
		if (inBox(lon, lat) && byId.has(id) && !here.has(id)) here.set(id, { lon, lat });
	}
	const ids = [...here.keys()];
	const detail = await pool(ids, 8, (id) => cached(`er-company-${id}.json`, () => get(`https://data.emissieregistratie.nl/api/data/companies/${id}`)));

	const out = [];
	for (let k = 0; k < ids.length; k++) {
		const rows = detail[k]?.[String(YEAR)] ?? [];
		/** @type {Record<string, number>} */
		const emissions = {};
		for (const r of rows) {
			const p = POLLUTANTS[/** @type {keyof typeof POLLUTANTS} */ (r.substanceName)];
			if (r.compartment !== 'Lucht' || !p || !(r.value > 0)) continue;
			emissions[p] = (emissions[p] ?? 0) + r.value; // kg/year
		}
		if (!Object.keys(emissions).length) continue;
		const c = byId.get(ids[k]);
		const sector = sectorFor(c.sbi);
		const { lon, lat } = /** @type {{ lon: number, lat: number }} */ (here.get(ids[k]));
		const [x, y] = toLocal(lon, lat);
		const combustion = (emissions.NOx ?? 0) > COMBUSTION_NOX_KG && sector.height < COMBUSTION.height;
		out.push({
			id: ids[k],
			name: c.companyName,
			sector: sector.id,
			activity: c.sector,
			sbi: c.sbi,
			lon: +lon.toFixed(6),
			lat: +lat.toFixed(6),
			x,
			y,
			height: combustion ? COMBUSTION.height : sector.height,
			buoyancy: combustion ? Math.max(sector.buoyancy, COMBUSTION.buoyancy) : sector.buoyancy,
			stack_assumed: combustion ? 'combustion' : 'sector',
			emissions: Object.fromEntries(Object.entries(emissions).map(([p, v]) => [p, Math.round(v)]))
		});
	}
	return out.sort((a, b) => (b.emissions.NOx ?? 0) - (a.emissions.NOx ?? 0));
}

// ── Population: CBS 100 m squares (PDOK OGC API) ──

async function squares() {
	return cached(`cbs-100m-${YEAR}.json`, async () => {
		/** @type {number[][]} */
		const out = [];
		let url = `https://api.pdok.nl/cbs/vierkantstatistieken100m/ogc/v1/collections/vierkant100/items?f=json&bbox=${BBOX.west},${BBOX.south},${BBOX.east},${BBOX.north}&jaarcode=${YEAR}&limit=1000`;
		// Suppressed (−99997) or missing (−99995) counts are taken as 0: the totals undercount.
		const n = (/** @type {number} */ v) => (v > 0 ? v : 0);
		for (let page = 1; url; page++) {
			const d = await get(url);
			for (const f of d.features) {
				// Squares come as MultiPolygons; take the outer ring of the first polygon.
				const g = f.geometry;
				const ring = g.type === 'MultiPolygon' ? g.coordinates[0][0] : g.coordinates[0];
				let lon = 0;
				let lat = 0;
				for (const [a, b] of ring.slice(0, -1)) ((lon += a), (lat += b));
				lon /= ring.length - 1;
				lat /= ring.length - 1;
				const p = f.properties;
				const total = n(p.aantal_inwoners);
				if (!total) continue;
				out.push([...toLocal(lon, lat), total, n(p.aantal_inwoners_0_tot_15_jaar), n(p.aantal_inwoners_65_jaar_en_ouder)]);
			}
			process.stdout.write(`\r  CBS page ${page}, ${out.length} inhabited squares`);
			url = d.links?.find((/** @type {any} */ l) => l.rel === 'next')?.href;
		}
		process.stdout.write('\n');
		return out;
	});
}

// ── Sensitive sites ──

/** Minimal CSV parser: quoted fields, the given separator. @param {string} text @param {string} sep */
function csv(text, sep) {
	const rows = [];
	let row = [];
	let field = '';
	let quoted = false;
	for (let k = 0; k < text.length; k++) {
		const ch = text[k];
		if (quoted) {
			if (ch === '"' && text[k + 1] === '"') ((field += '"'), k++);
			else if (ch === '"') quoted = false;
			else field += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === sep) (row.push(field), (field = ''));
		else if (ch === '\n' || ch === '\r') {
			if (ch === '\r' && text[k + 1] === '\n') k++;
			row.push(field);
			rows.push(row);
			((row = []), (field = ''));
		} else field += ch;
	}
	if (field || row.length) (row.push(field), rows.push(row));
	const [head, ...body] = rows;
	return body.filter((r) => r.length > 1).map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? ''])));
}

/** PDOK Locatieserver: `q` → [lon, lat] of the best address, or null. @param {string} q @param {string} [fq] */
async function locate(q, fq = 'type:adres') {
	const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(q)}&fq=${encodeURIComponent(fq)}&fl=centroide_ll,adresseerbaarobject_id&rows=100`;
	const d = await get(url);
	return d.response.docs;
}
const point = (/** @type {string} */ wkt) => wkt.match(/POINT\(([\d.]+) ([\d.]+)\)/)?.slice(1).map(Number) ?? null;

// Municipalities that touch the area (2024 boundaries); sites outside the box are dropped later.
const MUNICIPALITIES = /^(ROTTERDAM|SCHIEDAM|VLAARDINGEN|MAASSLUIS|CAPELLE AAN DEN IJSSEL|KRIMPEN AAN DEN IJSSEL|BARENDRECHT|ALBRANDSWAARD|RIDDERKERK|NISSEWAARD|LANSINGERLAND|MIDDEN-DELFLAND|WESTLAND|VOORNE AAN ZEE|HOEKSCHE WAARD|DELFT|PIJNACKER-NOOTDORP|ZUIDPLAS|ZWIJNDRECHT|HENDRIK-IDO-AMBACHT)$/i;

async function schools() {
	return cached('duo-schools.json', async () => {
		const files = {
			primary: 'https://onderwijsdata.duo.nl/dataset/786f12ea-6224-42fd-ab72-de4d7d879535/resource/dcc9c9a5-6d01-410b-967f-810557588ba4/download/vestigingenbo.csv',
			secondary: 'https://onderwijsdata.duo.nl/dataset/c8e6ffdd-cc2b-44ee-880f-0ff03f72e868/resource/5187f8d5-ff9c-4284-8e06-4311f0354956/download/vestigingenvo.csv'
		};
		const rows = [];
		for (const url of Object.values(files)) rows.push(...csv(await get(url, 'text'), ',').filter((r) => MUNICIPALITIES.test(r.GEMEENTENAAM)));
		const out = await pool(rows, 8, async (r) => {
			const number = (r['HUISNUMMER-TOEVOEGING'].match(/^\d+/) ?? [''])[0];
			const pc = r.POSTCODE.replace(/\s/g, '');
			if (!number || !pc) return null;
			const docs = await locate(`postcode:${pc} and huisnummer:${number}`);
			const p = docs[0] && point(docs[0].centroide_ll);
			return p ? [p[0], p[1], 'school', r.VESTIGINGSNAAM] : null;
		});
		const found = out.filter(Boolean);
		console.log(`  schools: ${found.length} of ${rows.length} located`);
		return found;
	});
}

async function childcare() {
	return cached('lrk-daycare.json', async () => {
		// Day nurseries (KDV) only: after-school care (BSO) is mostly at schools already.
		const rows = csv(await get('https://www.landelijkregisterkinderopvang.nl/opendata/export_opendata_lrk.csv', 'latin1'), ';').filter(
			(r) => r.type_oko === 'KDV' && r.status === 'Ingeschreven' && MUNICIPALITIES.test(r.verantwoordelijke_gemeente) && /^\d{16}$/.test(r.bag_id)
		);
		/** @type {Map<string, number[]>} */
		const where = new Map();
		for (let k = 0; k < rows.length; k += 50) {
			const ids = rows.slice(k, k + 50).map((r) => r.bag_id);
			for (const d of await locate('*', `adresseerbaarobject_id:(${ids.join(' OR ')})`)) {
				const p = point(d.centroide_ll);
				if (p) where.set(d.adresseerbaarobject_id, p);
			}
		}
		const out = rows.filter((r) => where.has(r.bag_id)).map((r) => [...(/** @type {number[]} */ (where.get(r.bag_id))), 'daycare', r.actuele_naam_oko]);
		console.log(`  daycare: ${out.length} of ${rows.length} located`);
		return out;
	});
}

// ── Wind climate: KNMI hourly data, Rotterdam Airport ──

const KNMI_STATION = 344;
const KNMI_YEARS = [2015, 2024];

async function climate() {
	const text = await cached(`knmi-${KNMI_STATION}-${KNMI_YEARS.join('-')}.json`, async () => {
		const body = new URLSearchParams({ start: `${KNMI_YEARS[0]}010101`, end: `${KNMI_YEARS[1]}123124`, vars: 'DD:FH:Q:N', stns: String(KNMI_STATION) });
		const res = await fetch('https://www.daggegevens.knmi.nl/klimatologie/uurgegevens', { method: 'POST', body, headers: UA });
		if (!res.ok) throw new Error(`KNMI: ${res.status}`);
		return res.text();
	});
	// Rows: STN,YYYYMMDD,HH,DD,FH,Q,N (blank when missing).
	const num = (/** @type {string} */ s) => (s.trim() === '' ? NaN : Number(s));
	const hours = text
		.split('\n')
		.filter((l) => l.trim() && !l.startsWith('#'))
		.map((l) => {
			const [, ymd, hh, dd, fh, q, n] = l.split(',').map((x) => x.trim());
			const cloud = num(n);
			// HH is the hour ending at HH UT: HH = 1 is 00–01 UT. t is the start of the hour, for the sun.
			const t = Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3;
			return { dd: num(dd), fh: num(fh), q: Math.max(num(q), 0) || 0, n: Number.isFinite(cloud) ? cloud : null, t };
		});
	const c = buildClimate(hours);
	console.log(`  ${c.hours} hours, ${c.calm} calm or variable, ${c.bins.length} direction × stability bins`);
	return {
		station: `${KNMI_STATION} Rotterdam Airport`,
		years: KNMI_YEARS,
		hours: c.hours,
		calm: c.calm,
		stability: Object.fromEntries(Object.entries(c.stability).map(([k, v]) => [k, +v.toFixed(4)])),
		bins: c.bins.map(([d, s, f, u]) => [d, s, +f.toFixed(6), +u.toFixed(2)])
	};
}

// ── Main ──

async function main() {
	if (process.argv.includes('--reclimate')) {
		// Offline: recompute only the wind climate of the saved dataset from the cached KNMI rows
		// (after a change to climate.js `pasquill`); everything else is kept as it is.
		const dataset = JSON.parse(await readFile(SAVED, 'utf8'));
		const before = dataset.climate.stability;
		dataset.climate = await climate();
		await writeFile(SAVED, JSON.stringify(dataset));
		await mkdir(dirname(SERVED), { recursive: true });
		await copyFile(SAVED, SERVED);
		console.log(`  stability share before ${JSON.stringify(before)}\n  after  ${JSON.stringify(dataset.climate.stability)}`);
		return;
	}
	if (!process.argv.includes('--fetch')) {
		try {
			await access(SAVED);
		} catch {
			console.log('plume: no saved dataset yet (run npm run plume:data); the /plume page will say so.');
			return;
		}
		await mkdir(dirname(SERVED), { recursive: true });
		await copyFile(SAVED, SERVED);
		// Blackout round 3: the offline base map of /smog (CBS wijk outlines, data scout) and the
		// cached demo hour (scripts/story-hour.js), if they are there.
		for (const [from, to] of [
			['../../data/blackout/cbs-wijken-2024.geojson', 'static/plume/wijken.geojson'],
			['../../data/plume/story-hour.json', 'static/plume/story-hour.json'],
			['../../data/blackout/site-wijk.json', 'static/plume/site-wijk.json']
		]) {
			try {
				await copyFile(join(ROOT, from), join(ROOT, to));
			} catch {
				console.log(`plume: ${from} not found; ${to} not served.`);
			}
		}
		return;
	}

	console.log('Emission sources…');
	const src = await sources();
	console.log(`  ${src.length} facilities report air emissions for ${YEAR}`);
	console.log('CBS squares…');
	const sq = await squares();
	console.log('Schools…');
	const sch = await schools();
	console.log('Childcare…');
	const kdv = await childcare();
	console.log('Wind climate (KNMI)…');
	const clim = await climate();
	/** @type {any[]} */
	let care = [];
	try {
		care = JSON.parse(await readFile(OSM, 'utf8'));
	} catch {
		console.log('  no data/plume/osm-care.json: hospitals and care homes left out (see scripts/plume-osm.py)');
	}

	// Every coordinate must be a number: a null would silently land on the origin.
	const bad = (/** @type {any[]} */ rows, /** @type {string} */ what) => {
		const n = rows.filter((r) => !Number.isFinite(r[0]) || !Number.isFinite(r[1])).length;
		if (n) throw new Error(`${n} ${what} without coordinates`);
	};
	bad(sq, 'CBS squares');
	bad(src.map((s) => [s.x, s.y]), 'sources');
	bad([...sch, ...kdv, ...care], 'sites');

	const sites = [...sch, ...kdv, ...care]
		.filter(([lon, lat]) => inBox(lon, lat))
		.map(([lon, lat, type, name]) => [...toLocal(lon, lat), type, name]);
	const [x0, y0] = toLocal(BBOX.west, BBOX.south);
	const [x1, y1] = toLocal(BBOX.east, BBOX.north);
	const grid = { nx: Math.ceil((x1 - x0) / CELL), ny: Math.ceil((y1 - y0) / CELL), dx: CELL, x0, y0 };

	const dataset = {
		format: 'plume-regional',
		version: 1,
		title: 'Rotterdam port and city: industrial point sources',
		emission_year: YEAR,
		generated: new Date().toISOString().slice(0, 10),
		origin: ORIGIN,
		grid,
		pollutants: Object.values(POLLUTANTS),
		sectors: SECTORS.map(({ id, label, color, height, buoyancy }) => ({ id, label, color, height, buoyancy })),
		sources: src,
		climate: clim,
		squares: sq,
		sites,
		attribution: [
			{ name: `Emissieregistratie, emissions ${YEAR}`, url: 'https://www.emissieregistratie.nl', licence: 'free reuse, "Bron: Emissieregistratie"' },
			{ name: `CBS vierkantstatistieken 100 m, ${YEAR} (via PDOK)`, url: 'https://www.cbs.nl/nl-nl/dossier/nederland-regionaal/geografische-data/kaart-van-100-meter-bij-100-meter-met-statistieken', licence: 'CC BY 4.0' },
			{ name: 'DUO school locations', url: 'https://onderwijsdata.duo.nl', licence: 'CC BY 4.0' },
			{ name: 'Landelijk Register Kinderopvang', url: 'https://www.landelijkregisterkinderopvang.nl', licence: 'CC0' },
			{ name: 'PDOK Locatieserver (addresses)', url: 'https://www.pdok.nl', licence: 'CC0' },
			{ name: `KNMI hourly weather, station ${KNMI_STATION} Rotterdam, ${KNMI_YEARS.join('–')}`, url: 'https://www.knmi.nl/nederland-nu/klimatologie/uurgegevens', licence: 'KNMI open data, credit KNMI' },
			{ name: 'Hospitals and care homes © OpenStreetMap contributors', url: 'https://www.openstreetmap.org/copyright', licence: 'ODbL' }
		]
	};
	await mkdir(dirname(SAVED), { recursive: true });
	await writeFile(SAVED, JSON.stringify(dataset));
	await mkdir(dirname(SERVED), { recursive: true });
	await copyFile(SAVED, SERVED);
	const people = sq.reduce((a, s) => a + s[2], 0);
	console.log(`Wrote ${SAVED}: ${src.length} sources, ${sq.length} squares (${people.toLocaleString('en-GB')} residents), ${sites.length} sites`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
