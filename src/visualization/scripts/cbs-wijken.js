// CBS wijk outlines and names for the plume region, simplified for an offline, tile-free map and
// for the broadcast page ("warned sites by wijk"). Offline: it reads a GeoJSON file that was
// downloaded once, beforehand, and writes two small files into data/blackout/.
//
//   node scripts/cbs-wijken.js <wijken.json> [--tol=20]
//
// <wijken.json> is the PDOK OGC API answer for CBS Wijk- en Buurtkaart 2024, collection wijken,
// over the region's bbox (one page, 211 features, 11.7 MB, fetched by the data scout on
// 2026-12-10, round 3):
//   https://api.pdok.nl/cbs/wijken-en-buurten-2024/ogc/v1/collections/wijken/items?f=json&bbox=3.95,51.82,4.65,52.0&limit=1000
// That fetch is the only step that needs the Internet, and it is done before the blackout.
//
// Writes:
//   data/blackout/cbs-wijken-2024.geojson  outlines, Douglas-Peucker in local metres (tolerance
//       --tol, default 20 m), coordinates rounded to 5 decimals (about 1 m), parts under 1 ha
//       dropped; properties: code, name, gemeente, water (true for CBS water-only wijken),
//       inhabitants (CBS 2024; null where CBS gives none)
//   data/blackout/site-wijk.json  for every sensitive site in data/plume/rotterdam.json (same
//       order), the code of the wijk it lies in, tested against the UNSIMPLIFIED outline;
//       null if it lies in none
//
// Each polygon is simplified on its own, so neighbouring outlines can show slivers or overlaps of
// up to about the tolerance. Fine for a background map and names; not for area statistics.

import { readFileSync, writeFileSync } from 'node:fs';

const src = process.argv.slice(2).find((a) => !a.startsWith('--'));
if (!src) {
	console.error('usage: node scripts/cbs-wijken.js <wijken.json> [--tol=20]');
	process.exit(1);
}
const TOL = +(process.argv.find((a) => a.startsWith('--tol='))?.slice(6) ?? 20);
const MIN_AREA = 10000; // m², 1 ha
const OUT_GEO = new URL('../../../data/blackout/cbs-wijken-2024.geojson', import.meta.url);
const OUT_SITES = new URL('../../../data/blackout/site-wijk.json', import.meta.url);
const ROTTERDAM = new URL('../../../data/plume/rotterdam.json', import.meta.url);

// Same local projection as scripts/plume-data.js and src/lib/plume/regional.js.
const ORIGIN = { lon: 4.3, lat: 51.91 };
const M = 111320;
const KX = M * Math.cos((ORIGIN.lat * Math.PI) / 180);
const toXY = (/** @type {number[]} */ [lon, lat]) => [(lon - ORIGIN.lon) * KX, (lat - ORIGIN.lat) * M];
const toLL = (/** @type {number[]} */ [x, y]) => [+(ORIGIN.lon + x / KX).toFixed(5), +(ORIGIN.lat + y / M).toFixed(5)];

/** Douglas-Peucker on an open polyline, iterative. @param {number[][]} pts @param {number} tol */
function dp(pts, tol) {
	const keep = new Uint8Array(pts.length);
	keep[0] = keep[pts.length - 1] = 1;
	const stack = [[0, pts.length - 1]];
	while (stack.length) {
		const [a, b] = /** @type {number[]} */ (stack.pop());
		const [ax, ay] = pts[a];
		const [bx, by] = pts[b];
		const dx = bx - ax;
		const dy = by - ay;
		const len = Math.hypot(dx, dy) || 1e-9;
		let far = -1;
		let best = tol;
		for (let i = a + 1; i < b; i++) {
			const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + bx * ay - by * ax) / len;
			if (d > best) {
				best = d;
				far = i;
			}
		}
		if (far >= 0) {
			keep[far] = 1;
			stack.push([a, far], [far, b]);
		}
	}
	return pts.filter((_, i) => keep[i]);
}

/** Signed area, m². @param {number[][]} r */
const area = (r) => r.reduce((s, [x, y], i) => s + (i ? r[i - 1][0] * y - x * r[i - 1][1] : 0), 0) / 2;

/** Simplify a closed ring: split at the point farthest from the first, so both halves are open. */
function ring(/** @type {number[][]} */ r) {
	const pts = r.map(toXY);
	if (pts.length < 5) return pts;
	let far = 1;
	for (let i = 1; i < pts.length - 1; i++) if (Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]) > Math.hypot(pts[far][0] - pts[0][0], pts[far][1] - pts[0][1])) far = i;
	const a = dp(pts.slice(0, far + 1), TOL);
	const b = dp(pts.slice(far), TOL);
	return [...a, ...b.slice(1)];
}

/** Point in polygon (even-odd over all rings), lon/lat. @param {number[]} p @param {number[][][]} poly */
function inPoly(p, poly) {
	let inside = false;
	for (const r of poly)
		for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
			const [xi, yi] = r[i];
			const [xj, yj] = r[j];
			if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
		}
	return inside;
}

const raw = JSON.parse(readFileSync(src, 'utf8'));
let before = 0;
let after = 0;
const features = [];
for (const f of raw.features) {
	const p = f.properties;
	const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
	const out = [];
	for (const poly of polys) {
		const rings = [];
		for (const [k, r] of poly.entries()) {
			before += r.length;
			const s = ring(r);
			if (s.length < 4 || Math.abs(area(s)) < MIN_AREA) {
				if (k === 0) break; // outer ring gone: drop the part and its holes
				continue;
			}
			rings.push(s.map(toLL));
		}
		if (rings.length) {
			out.push(rings);
			after += rings.reduce((n, r) => n + r.length, 0);
		}
	}
	if (!out.length) continue;
	const inh = p.aantal_inwoners;
	features.push({
		type: 'Feature',
		properties: { code: p.wijkcode, name: p.wijknaam, gemeente: p.gemeentenaam, water: p.water === 'JA', inhabitants: Number.isFinite(inh) && inh >= 0 ? inh : null },
		geometry: out.length === 1 ? { type: 'Polygon', coordinates: out[0] } : { type: 'MultiPolygon', coordinates: out }
	});
}
const geo = {
	type: 'FeatureCollection',
	name: 'cbs-wijken-2024-rijnmond',
	source: 'CBS Wijk- en Buurtkaart 2024, collection wijken, via PDOK OGC API (api.pdok.nl/cbs/wijken-en-buurten-2024), bbox 3.95,51.82,4.65,52.0; fetched 2026-12-10',
	licence: 'CC BY 4.0, CBS / Kadaster (PDOK)',
	processing: `scripts/cbs-wijken.js: Douglas-Peucker ${TOL} m per ring in local metres, 5 decimals, parts under 1 ha dropped. Wijken that only touch the bbox are kept whole.`,
	features
};
const geoText = JSON.stringify(geo);
writeFileSync(OUT_GEO, geoText);

// Sites → wijk, against the unsimplified outlines.
const rd = JSON.parse(readFileSync(ROTTERDAM, 'utf8'));
const full = raw.features.map((/** @type {any} */ f) => ({ code: f.properties.wijkcode, polys: f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates }));
const ll = (/** @type {number} */ x, /** @type {number} */ y) => [rd.origin.lon + x / (M * Math.cos((rd.origin.lat * Math.PI) / 180)), rd.origin.lat + y / M];
const siteWijk = rd.sites.map((/** @type {any[]} */ [x, y]) => {
	const p = ll(x, y);
	const hit = full.find((/** @type {any} */ w) => w.polys.some((/** @type {any} */ poly) => inPoly(p, poly)));
	return hit ? hit.code : null;
});
const names = Object.fromEntries(features.map((f) => [f.properties.code, `${f.properties.name} (${f.properties.gemeente})`]));
const sitesText = JSON.stringify({
	format: 'site-wijk',
	note: 'wijk[i] = CBS wijkcode of rotterdam.json sites[i] (unsimplified 2024 outlines), null = in no wijk; names: code → "wijk (gemeente)"',
	source: geo.source,
	licence: geo.licence,
	sites: rd.sites.length,
	wijk: siteWijk,
	names
});
writeFileSync(OUT_SITES, sitesText);

const none = siteWijk.filter((/** @type {any} */ c) => c === null).length;
console.log(`wijken: ${raw.features.length} in, ${features.length} out; vertices ${before} → ${after}; ${(geoText.length / 1024).toFixed(0)} kB → data/blackout/cbs-wijken-2024.geojson`);
console.log(`sites: ${rd.sites.length}, ${rd.sites.length - none} in a wijk, ${none} in none; ${(sitesText.length / 1024).toFixed(0)} kB → data/blackout/site-wijk.json`);
const prokino = rd.sites.findIndex((/** @type {any[]} */ s) => /prokino/i.test(String(s[3])) && /charlois/i.test(String(s[3])));
if (prokino >= 0) console.log(`check: site ${prokino} "${rd.sites[prokino][3]}" → ${siteWijk[prokino]} ${names[siteWijk[prokino]] ?? ''}`);
