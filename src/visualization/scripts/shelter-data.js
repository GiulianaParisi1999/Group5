// Builds the shelter-in-place dataset (shelter v1, see src/lib/shelter/data.js) for the base case:
// the Lichtstraat fire in Eindhoven, Saturday 13 May 2023, with NL-Alerts at about 19:00 and 20:00.
//
//   node scripts/shelter-data.js --fetch   download everything (a minute or two)
//   node scripts/shelter-data.js           copy the saved dataset into static/ (no network)
//
// Sources, all open:
// - BAG buildings (Kadaster, PDOK OGC API v2): footprint, year built, use, number of units.
// - KNMI hourly weather at Eindhoven airport (370): wind, cloud, radiation.
// - Open-Meteo archive (ERA5): boundary-layer height for the same hours.
// - DUO school locations and the LRK day nurseries, placed with the PDOK Locatieserver.
// - CBS Wijk- en Buurtkaart 2023 (PDOK): neighbourhoods with residents, for the alert areas.
//
// The result is saved in data/shelter/eindhoven-2023-05-13.json (repo root) and served from
// static/shelter/. Downloads are cached in .cache/shelter/.

import { mkdir, readFile, writeFile, copyFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const SAVED = join(ROOT, '../../data/shelter/eindhoven-2023-05-13.json');
const SERVED = join(ROOT, 'static/shelter/eindhoven-2023-05-13.json');
const CACHE = join(ROOT, '.cache/shelter');
const UA = { 'User-Agent': 'shelter-screening-prototype/0.1' };

// The fire: the former Philips Lighting Application Center, Lichtstraat, Eindhoven centre.
const FIRE = { name: 'Former Philips Lighting Application Center, Lichtstraat', lon: 5.4718, lat: 51.439 };
// The area: the centre and everything the second alert named downwind (Strijp-S, Hurk,
// Hanevoet, High Tech Campus, Máxima MC, Veldhoven), plus a margin.
const BBOX = { west: 5.37, south: 51.39, east: 5.5, north: 51.46 };
const M_PER_DEG_LAT = 111320;
const COS = Math.cos((FIRE.lat * Math.PI) / 180);
const toLocal = (/** @type {number} */ lon, /** @type {number} */ lat) => [Math.round((lon - FIRE.lon) * M_PER_DEG_LAT * COS), Math.round((lat - FIRE.lat) * M_PER_DEG_LAT)];
const inBox = (/** @type {number} */ lon, /** @type {number} */ lat) => lon >= BBOX.west && lon <= BBOX.east && lat >= BBOX.south && lat <= BBOX.north;
const MUNICIPALITIES = /^(EINDHOVEN|VELDHOVEN|BEST|SON EN BREUGEL|NUENEN.*|GELDROP-MIERLO|WAALRE)$/i;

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

/** @param {string} url @param {'json' | 'text' | 'latin1'} [as] @param {RequestInit} [init] */
async function get(url, as = 'json', init = {}, tries = 3) {
	for (let n = 1; ; n++) {
		try {
			const res = await fetch(url, { headers: UA, ...init });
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

/** Every feature of an OGC API collection in the box, following the `next` links. @param {string} first */
async function allFeatures(first) {
	const out = [];
	let url = first;
	while (url) {
		const d = await get(url);
		out.push(...d.features);
		url = d.links?.find((/** @type {any} */ l) => l.rel === 'next')?.href ?? null;
		process.stdout.write(`\r  ${out.length} features`);
	}
	process.stdout.write('\n');
	return out;
}

/** @param {string} text @param {string} sep */
function csv(text, sep) {
	const rows = [];
	let row = [];
	let field = '';
	let quoted = false;
	for (let k = 0; k < text.length; k++) {
		const ch = text[k];
		if (quoted) {
			if (ch === '"' && text[k + 1] === '"') (field += '"', k++);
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

/** PDOK Locatieserver. @param {string} q @param {string} [fq] */
async function locate(q, fq = 'type:adres') {
	const url = `https://api.pdok.nl/bzk/locatieserver/search/v3_1/free?q=${encodeURIComponent(q)}&fq=${encodeURIComponent(fq)}&fl=centroide_ll,adresseerbaarobject_id,weergavenaam&rows=100`;
	return (await get(url)).response.docs;
}
const point = (/** @type {string} */ wkt) => wkt.match(/POINT\(([\d.]+) ([\d.]+)\)/)?.slice(1).map(Number) ?? null;

// ── Buildings: BAG ──

/** Short use codes for the BAG `gebruiksdoel` (a pand may have several). */
const USE = {
	woonfunctie: 'home',
	onderwijsfunctie: 'education',
	gezondheidszorgfunctie: 'care',
	bijeenkomstfunctie: 'assembly',
	kantoorfunctie: 'office',
	winkelfunctie: 'shop',
	industriefunctie: 'industry',
	logiesfunctie: 'lodging',
	sportfunctie: 'sport',
	celfunctie: 'cell',
	'overige gebruiksfunctie': 'other'
};

/** Bit per use, in the order of USE (src/lib/shelter/data.js USES). */
const USE_BIT = Object.fromEntries(Object.values(USE).map((u, k) => [u, 1 << k]));

/** Shoelace area of a lon/lat ring in m². @param {number[][]} ring */
function area(ring) {
	let s = 0;
	for (let k = 0; k < ring.length - 1; k++) {
		const [x1, y1] = toLocal(ring[k][0], ring[k][1]);
		const [x2, y2] = toLocal(ring[k + 1][0], ring[k + 1][1]);
		s += x1 * y2 - x2 * y1;
	}
	return Math.abs(s) / 2;
}

async function buildings() {
	const raw = await cached('bag-pand.json', () =>
		allFeatures(`https://api.pdok.nl/kadaster/bag/ogc/v2/collections/pand/items?f=json&limit=1000&bbox=${BBOX.west},${BBOX.south},${BBOX.east},${BBOX.north}`)
	);
	const out = [];
	for (const f of raw) {
		const p = f.properties;
		if (!/in gebruik/i.test(p.status) || f.geometry?.type !== 'Polygon') continue;
		const ring = f.geometry.coordinates[0];
		const a = area(ring);
		const uses = String(p.gebruiksdoel ?? '')
			.split(',')
			.map((s) => USE[/** @type {keyof typeof USE} */ (s.trim())])
			.filter(Boolean);
		// Sheds and garages: no units and small. They hold nobody overnight.
		if (!p.aantal_verblijfsobjecten && a < 60) continue;
		const xy = ring.slice(0, -1).map((/** @type {number[]} */ [lon, lat]) => toLocal(lon, lat));
		let cx = 0;
		let cy = 0;
		for (const [x, y] of xy) ((cx += x), (cy += y));
		// The ring in local metres, delta-encoded: x0, y0, dx1, dy1, …
		const flat = [];
		let px = 0;
		let py = 0;
		for (const [x, y] of xy) (flat.push(x - px, y - py), (px = x), (py = y));
		out.push({
			id: p.identificatie,
			year: p.bouwjaar ?? 0,
			use: uses.reduce((m, u) => m | USE_BIT[u], 0),
			units: p.aantal_verblijfsobjecten ?? 0,
			area: Math.round(a),
			x: Math.round(cx / xy.length),
			y: Math.round(cy / xy.length),
			ring: flat
		});
	}
	console.log(`  buildings: ${out.length} kept of ${raw.length}`);
	// Columns, to keep the file small.
	return Object.fromEntries(['id', 'year', 'use', 'units', 'area', 'x', 'y', 'ring'].map((k) => [k, out.map((b) => b[/** @type {keyof typeof b} */ (k)])]));
}

// ── Neighbourhoods: CBS 2023 ──

async function buurten() {
	const raw = await cached('cbs-buurten-2023.json', () =>
		allFeatures(`https://api.pdok.nl/cbs/wijken-en-buurten-2023/ogc/v1/collections/buurten/items?f=json&limit=1000&bbox=${BBOX.west},${BBOX.south},${BBOX.east},${BBOX.north}`)
	);
	const out = raw
		.filter((/** @type {any} */ f) => f.properties.water !== 'JA' && f.geometry)
		.map((/** @type {any} */ f) => {
			const p = f.properties;
			const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
			return {
				code: p.buurtcode,
				name: p.buurtnaam,
				wijk: p.wijkcode,
				gemeente: p.gemeentenaam,
				residents: p.aantal_inwoners > 0 ? p.aantal_inwoners : null,
				over65: p.percentage_personen_65_jaar_en_ouder >= 0 ? p.percentage_personen_65_jaar_en_ouder : null,
				polys: polys.map((/** @type {number[][][]} */ poly) => poly.map((ring) => ring.filter((_, k) => k % 2 === 0 || k === ring.length - 1).map(([lon, lat]) => [+lon.toFixed(5), +lat.toFixed(5)])))
			};
		});
	for (const b of out) b.local = b.polys.map((/** @type {number[][][]} */ poly) => poly.map((ring) => ring.map(([lon, lat]) => toLocal(lon, lat))));
	console.log(`  buurten: ${out.length}`);
	return out;
}

/** Index of the buurt containing local point (x, y), or −1. @param {any[]} bu @param {number} x @param {number} y */
function buurtOf(bu, x, y) {
	for (let k = 0; k < bu.length; k++)
		for (const poly of bu[k].local)
			if (inside(poly[0], x, y) && !poly.slice(1).some((/** @type {number[][]} */ hole) => inside(hole, x, y))) return k;
	return -1;
}
/** @param {number[][]} ring @param {number} x @param {number} y */
function inside(ring, x, y) {
	let c = false;
	for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
		const [xi, yi] = ring[i];
		const [xj, yj] = ring[j];
		if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
	}
	return c;
}

// ── Sensitive sites: schools (DUO), day nurseries (LRK), hospitals ──

async function schools() {
	return cached('duo-schools.json', async () => {
		const files = [
			'https://onderwijsdata.duo.nl/dataset/786f12ea-6224-42fd-ab72-de4d7d879535/resource/dcc9c9a5-6d01-410b-967f-810557588ba4/download/vestigingenbo.csv',
			'https://onderwijsdata.duo.nl/dataset/c8e6ffdd-cc2b-44ee-880f-0ff03f72e868/resource/5187f8d5-ff9c-4284-8e06-4311f0354956/download/vestigingenvo.csv'
		];
		const rows = [];
		for (const url of files) rows.push(...csv(await get(url, 'text'), ',').filter((r) => MUNICIPALITIES.test(r.GEMEENTENAAM)));
		const out = [];
		for (const r of rows) {
			const number = (r['HUISNUMMER-TOEVOEGING'].match(/^\d+/) ?? [''])[0];
			const pc = r.POSTCODE.replace(/\s/g, '');
			if (!number || !pc) continue;
			const docs = await locate(`postcode:${pc} and huisnummer:${number}`);
			const p = docs[0] && point(docs[0].centroide_ll);
			if (p) out.push({ lon: p[0], lat: p[1], kind: 'school', name: r.VESTIGINGSNAAM });
		}
		console.log(`  schools: ${out.length} of ${rows.length} located`);
		return out;
	});
}

async function daycare() {
	return cached('lrk-daycare.json', async () => {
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
		const out = rows.filter((r) => where.has(r.bag_id)).map((r) => {
			const [lon, lat] = /** @type {number[]} */ (where.get(r.bag_id));
			return { lon, lat, kind: 'daycare', name: r.actuele_naam_oko, places: +r.aantal_kindplaatsen || null };
		});
		console.log(`  day nurseries: ${out.length} of ${rows.length} located`);
		return out;
	});
}

/** Hospitals by address (the second alert named Máxima MC). */
const HOSPITALS = [
	{ name: 'Catharina Ziekenhuis', q: 'Michelangelolaan 2 Eindhoven' },
	{ name: 'Máxima MC Veldhoven', q: 'De Run 4600 Veldhoven' }
];
async function hospitals() {
	return cached('hospitals.json', async () => {
		const out = [];
		for (const h of HOSPITALS) {
			const docs = await locate(h.q);
			const p = docs[0] && point(docs[0].centroide_ll);
			if (p) out.push({ lon: p[0], lat: p[1], kind: 'hospital', name: h.name });
		}
		return out;
	});
}

// ── Weather: KNMI 370 (Eindhoven) and the ERA5 boundary layer ──

async function weather() {
	const knmi = await cached('knmi-370.txt', async () => {
		const body = new URLSearchParams({ stns: '370', vars: 'DD:FH:FF:N:Q:T', start: '2023051301', end: '2023051424', fmt: 'json' });
		return get('https://www.daggegevens.knmi.nl/klimatologie/uurgegevens', 'json', { method: 'POST', body });
	});
	const era5 = await cached('era5.json', () =>
		get(
			'https://archive-api.open-meteo.com/v1/archive?' +
				new URLSearchParams({ latitude: '51.45', longitude: '5.42', start_date: '2023-05-13', end_date: '2023-05-14', hourly: 'boundary_layer_height', timezone: 'UTC' })
		)
	);
	const lid = new Map(era5.hourly.time.map((/** @type {string} */ t, /** @type {number} */ k) => [t + ':00Z', era5.hourly.boundary_layer_height[k]]));
	// KNMI hour HH covers HH-1..HH UT; we label it with its start.
	return knmi.map((/** @type {any} */ r) => {
		const d = r.date.slice(0, 10);
		const t = new Date(Date.parse(`${d}T00:00:00Z`) + (r.hour - 1) * 3600e3).toISOString().replace('.000', '');
		return {
			t,
			direction: r.DD === 990 ? null : r.DD, // 990: variable
			u10: r.FH / 10,
			cloud: r.N ?? null,
			radiation: r.Q === null ? null : (r.Q * 1e4) / 3600, // J/cm² per hour → W/m²
			temp: r.T / 10,
			mix: lid.get(t) ?? null
		};
	});
}

// ── Main ──

async function main() {
	if (!process.argv.includes('--fetch')) {
		await mkdir(dirname(SERVED), { recursive: true });
		await copyFile(SAVED, SERVED);
		console.log(`copied ${SAVED} → ${SERVED}`);
		return;
	}
	console.log('BAG buildings');
	const bag = await buildings();
	console.log('CBS buurten');
	const bu = await buurten();
	console.log('sites');
	const sites = [...(await schools()), ...(await daycare()), ...(await hospitals())].filter((s) => inBox(s.lon, s.lat));
	console.log(`  sites in the box: ${sites.length}`);
	// Each building's buurt (index into buurten, −1 if none) and each site's building (nearest centroid).
	bag.buurt = bag.x.map((/** @type {number} */ x, /** @type {number} */ i) => buurtOf(bu, x, bag.y[i]));
	for (const s of sites) {
		const [x, y] = toLocal(s.lon, s.lat);
		let best = -1;
		let d2 = Infinity;
		for (let i = 0; i < bag.x.length; i++) {
			const d = (bag.x[i] - x) ** 2 + (bag.y[i] - y) ** 2;
			if (d < d2) ((d2 = d), (best = i));
		}
		Object.assign(s, { x, y, building: d2 < 60 * 60 ? best : -1 });
	}
	console.log('weather');
	const met = await weather();
	const data = {
		format: 'shelter v1',
		event: {
			name: 'Lichtstraat fire, Eindhoven',
			start: '2023-05-13T16:30:00Z', // about 18:30 local (NLTimes)
			end: '2023-05-14T00:00:00Z', // "until deep into the night"; roof collapsed; assumed
			fire: { ...FIRE, xy: [0, 0] },
			alerts: [
				{ t: '2023-05-13T17:00:00Z', area: 'Eindhoven centre', text: 'Get out of the smoke, close windows and doors, turn off ventilation (paraphrase).' },
				{
					t: '2023-05-13T18:05:00Z',
					area: 'Centre, Fellenoord, Strijp-S, Hurk, Hanevoet, High Tech Campus, Máxima MC, Veldhoven',
					text: 'Area widened because the smoke drifted; same advice (paraphrase).'
				}
			],
			sources: [
				{ name: 'NL Times, 13 May 2023', url: 'https://nltimes.nl/node/66003' },
				{ name: 'NOS, 14 May 2023', url: 'https://nos.nl/l/2475065' },
				{ name: 'Omroep Brabant, photos and video', url: 'https://www.omroepbrabant.nl/nieuws/4276901/zo-ziet-de-megabrand-in-het-centrum-van-eindhoven-eruit' },
				{ name: 'Omroep Brabant, first report', url: 'https://www.omroepbrabant.nl/nieuws/4276892/enorme-brand-in-centrum-eindhoven-gebouw-is-niet-meer-te-redden' }
			]
		},
		origin: { lon: FIRE.lon, lat: FIRE.lat },
		bbox: BBOX,
		met,
		buildings: bag,
		buurten: bu.map(({ local, ...b }) => b),
		sites,
		credits: [
			'BAG: Kadaster, via PDOK, CC0',
			'CBS Wijk- en Buurtkaart 2023, via PDOK, CC BY 4.0',
			'KNMI hourly data, station 370 Eindhoven, CC BY 4.0',
			'ERA5 boundary-layer height via Open-Meteo, CC BY 4.0',
			'DUO school locations, CC0; Landelijk Register Kinderopvang, open data'
		]
	};
	await mkdir(dirname(SAVED), { recursive: true });
	await writeFile(SAVED, JSON.stringify(data));
	await mkdir(dirname(SERVED), { recursive: true });
	await copyFile(SAVED, SERVED);
	console.log(`saved ${SAVED}`);
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
