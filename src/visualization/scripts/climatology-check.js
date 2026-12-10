// Checks the wind climatology in data/plume/blackout-store.json (wind.climatology, written by
// scripts/blackout-store.js) against the weights scripts/voi.mjs computes from the download cache:
// for every month and UTC hour, the store's counts pooled over UTC hour ± 1 must equal the
// direction and speed counts voi.mjs's climateFor() builds from .cache/plume/knmi-344-2015-2024.json.
// If they match, the panel (reading the store) and the slide (voi.mjs) use the same weights, and
// the panel needs no download cache.
//
//   node scripts/climatology-check.js            all 12 × 24 cells; prints the story hour
//   node scripts/climatology-check.js 0 7        one cell (month 0-11, UTC hour 0-23)
//
// Offline. Without the cache it only prints the stored story-hour weights. Data scout, round 3.

import { readFileSync, existsSync } from 'node:fs';

const STORE = new URL('../../../data/plume/blackout-store.json', import.meta.url);
const CACHE = new URL('../.cache/plume/knmi-344-2015-2024.json', import.meta.url);
const c = JSON.parse(readFileSync(STORE, 'utf8')).wind.climatology;
if (!c) {
	console.error('blackout-store.json has no wind.climatology: run node scripts/blackout-store.js');
	process.exit(1);
}
const L = c.speedLadder;

/** Store counts pooled over UTC hour ± 1 (wrapping), as voi.mjs pools. */
export function pooled(/** @type {any} */ clim, /** @type {number} */ month, /** @type {number} */ hour) {
	const dir = new Array(36).fill(0);
	const speed = new Array(clim.speedLadder.length).fill(0);
	let n = 0;
	for (const dh of [-1, 0, 1]) {
		const h = (hour + dh + 24) % 24;
		n += clim.n[month][h];
		clim.dir[month][h].forEach((/** @type {number} */ v, /** @type {number} */ i) => (dir[i] += v));
		clim.speed[month][h].forEach((/** @type {number} */ v, /** @type {number} */ j) => (speed[j] += v));
	}
	return { n, dir, speed };
}

const args = process.argv.slice(2).map(Number);
const cells = args.length === 2 ? [[args[0], args[1]]] : Array.from({ length: 288 }, (_, i) => [Math.floor(i / 24), i % 24]);

// Story hour: 24 Jan 2017, the slot 07:00-08:00 UT (KNMI HH 8, 08:00-09:00 local); heard 260° is HH 7.
const s = pooled(c, 0, 7);
const tot = s.dir.reduce((a, b) => a + b, 0);
console.log(`store: January, UTC 06-08 pooled: ${s.n} hours, ${tot} with a direction`);
for (const deg of [250, 260, 270, 280])
	console.log(`  ${deg}°: ${s.dir[deg / 10]} hours (${((100 * s.dir[deg / 10]) / tot).toFixed(1)}% of directed hours)`);
console.log(`  speed ladder ${JSON.stringify(L)} m/s: ${JSON.stringify(s.speed)}`);

if (!existsSync(CACHE)) {
	console.log('no download cache: comparison skipped');
	process.exit(0);
}

// voi.mjs climateFor(), copied rule for rule.
/** @type {{ t: number, dd: number, fh: number }[]} */
const knmi = [];
for (const line of JSON.parse(readFileSync(CACHE, 'utf8')).split('\n')) {
	if (!line.trim() || line.startsWith('#')) continue;
	const [, ymd, hh, dd, fh] = line.split(',').map((x) => x.trim());
	if (ymd > '20241231' || dd === '' || fh === '') continue;
	const t = Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3;
	knmi.push({ t, dd: +dd, fh: +fh });
}
const near = (/** @type {number[]} */ ladder, /** @type {number} */ v) => ladder.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), ladder[0]);
let bad = 0;
for (const [m, h] of cells) {
	const dir = new Array(36).fill(0);
	const spd = new Array(L.length).fill(0);
	let n = 0;
	for (const r of knmi) {
		const d = new Date(r.t);
		const dh = Math.abs(d.getUTCHours() - h);
		if (d.getUTCMonth() !== m || Math.min(dh, 24 - dh) > 1) continue;
		n++;
		if (r.dd !== 0 && r.dd !== 990) dir[Math.round((r.dd % 360) / 10) % 36]++;
		spd[L.indexOf(near(L, Math.max(r.fh / 10, 0.5)))]++;
	}
	const p = pooled(c, m, h);
	const same = p.n === n && p.dir.every((v, i) => v === dir[i]) && p.speed.every((v, j) => v === spd[j]);
	if (!same) {
		bad++;
		console.log(`MISMATCH month ${m} hour ${h}: store n ${p.n} vs cache ${n}`);
	}
}
console.log(`${cells.length - bad} of ${cells.length} cells match voi.mjs's cache weights exactly`);
process.exit(bad ? 1 : 0);
