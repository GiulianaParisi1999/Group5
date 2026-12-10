// Checks the wind-direction cone of the blackout ensemble (src/lib/plume/ensemble.js PERSISTENCE)
// out of sample: the light-wind p95 turn table is recomputed from the ten years of KNMI 344 hours
// with 2023 left out, and both that table and the shipped one are scored on 2023: the share of
// light-wind hours whose direction N hours later is inside the cone.
//
//   node scripts/cone-check.js
//
// Offline. Needs .cache/plume/knmi-344-2015-2024.json (written by `node scripts/plume-data.js
// --fetch`); without it, only the shipped cone is scored on the 2023 series stored in
// data/plume/blackout-store.json. Same pair rule as scripts/blackout-store.js: the start hour has
// FH ≤ 2 m/s, both ends have a direction (not calm, not variable), quantile by linear
// interpolation, rounded to the degree.

import { readFileSync, existsSync } from 'node:fs';
import { PERSISTENCE, coneHalfWidth } from '../src/lib/plume/ensemble.js';

const CACHE = new URL('../.cache/plume/knmi-344-2015-2024.json', import.meta.url);
const STORE = new URL('../../../data/plume/blackout-store.json', import.meta.url);
const LAGS = [1, 2, 3, 6, 12, 24];
const turn = (/** @type {number} */ a, /** @type {number} */ b) => {
	const d = Math.abs(a - b) % 360;
	return d > 180 ? 360 - d : d;
};
const valid = (/** @type {any} */ h) => h && Number.isFinite(h.dd) && h.dd > 0 && h.dd <= 360;
/** @param {number[]} xs @param {number} p */
const quantile = (xs, p) => {
	const s = Float64Array.from(xs).sort();
	const i = (s.length - 1) * p;
	return s[Math.floor(i)] + (s[Math.ceil(i)] - s[Math.floor(i)]) * (i - Math.floor(i));
};

/** @type {{ t: number, dd: number, fh: number }[]} */
let hours = [];
if (existsSync(CACHE)) {
	const text = JSON.parse(readFileSync(CACHE, 'utf8'));
	for (const line of text.split('\n')) {
		if (!line.trim() || line.startsWith('#')) continue;
		const [, ymd, hh, dd, fh] = line.split(',').map((/** @type {string} */ s) => s.trim());
		if (ymd > '20241231') continue;
		const num = (/** @type {string} */ s) => (s === '' ? NaN : Number(s));
		hours.push({ t: Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3, dd: num(dd), fh: num(fh) });
	}
} else {
	console.log('No download cache: scoring the shipped cone on the stored 2023 series only.');
	const y = JSON.parse(readFileSync(STORE, 'utf8')).seriesYear;
	const t0 = Date.parse(y.start.replace('Z', ':00Z'));
	hours = y.dd.map((/** @type {number} */ dd, /** @type {number} */ k) => ({ t: t0 + k * 3600e3, dd: dd ?? NaN, fh: y.fh[k] ?? NaN }));
}
const byT = new Map(hours.map((h) => [h.t, h]));
const year = (/** @type {number} */ t) => new Date(t).getUTCFullYear();

/** Light-wind turn pairs per lag, split into 2023 and the other years. */
const pairs = LAGS.map((lag) => {
	/** @type {number[]} */ const train = [];
	/** @type {number[]} */ const test = [];
	for (const h of hours) {
		if (!valid(h) || !(h.fh <= 20)) continue;
		const later = byT.get(h.t + lag * 3600e3);
		if (!valid(later)) continue;
		(year(h.t) === 2023 ? test : train).push(turn(h.dd, /** @type {any} */ (later).dd));
	}
	return { lag, train, test };
});

console.log(`\nShipped cone (ensemble.js PERSISTENCE, 10-year light-wind p95): ${PERSISTENCE.slice(1, 7).map(([a, h]) => `${a / 60} h ±${h}°`).join(', ')}`);
console.log('\n| Lag | Pairs 2015–2024 without 2023 | p95 without 2023 | Pairs 2023 | Inside the cone without 2023 | Inside the shipped cone |');
console.log('| --- | --- | --- | --- | --- | --- |');
let last = 0;
for (const { lag, train, test } of pairs) {
	const p95 = train.length ? Math.max(last, Math.round(quantile(train, 0.95))) : NaN;
	last = p95 || last;
	const share = (/** @type {number} */ half) => (test.length ? `${((100 * test.filter((x) => x <= half).length) / test.length).toFixed(1)}%` : '–');
	console.log(`| ${lag} h | ${train.length || '–'} | ${Number.isFinite(p95) ? `±${p95}°` : '–'} | ${test.length} | ${Number.isFinite(p95) ? share(p95) : '–'} | ${share(coneHalfWidth(lag * 60))} |`);
}
