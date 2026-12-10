// Checks ensemble.js `possibleClasses` against climate.js `pasquill` on ten years of KNMI 344
// hours (2015–2024, the download cache of scripts/plume-data.js; no network). An hour is a miss
// when the class `pasquill` gives it (from its wind, radiation and cloud) is not among the classes
// `possibleClasses` allows at that time; a miss would let the blackout ensemble leave out the
// hour's true class. Also prints how many classes the ensemble carries per hour, before (the
// round-2 rule, with OLD=1) and after.
//
//   node scripts/class-check.js

import { readFile } from 'node:fs/promises';
import { pasquill } from '../src/lib/plume/climate.js';
import { possibleClasses } from '../src/lib/plume/ensemble.js';
import { hourElevation, solarElevation } from '../src/lib/plume/sun.js';

// The cache stores the KNMI response text as a JSON string (scripts/plume-data.js `cached`).
const text = JSON.parse(await readFile(new URL('../.cache/plume/knmi-344-2015-2024.json', import.meta.url), 'utf8'));
const lon = 4.3;
const lat = 51.91;
const num = (/** @type {string} */ s) => (s.trim() === '' ? NaN : Number(s));

/** The round-2 rule, for the "before" column. @param {number} t */
function oldPossible(t) {
	let up = false;
	let low = false;
	for (let m = 0; m <= 60; m += 10) {
		const e = solarElevation(t + m * 60000, lon, lat);
		if (e > 0) up = true;
		if (e < 15) low = true;
	}
	if (up && low) return ['A', 'B', 'C', 'D', 'E', 'F'];
	return up ? ['A', 'B', 'C', 'D'] : ['D', 'E', 'F'];
}

let hours = 0;
let missNew = 0;
let missOld = 0;
let sizeNew = 0;
let sizeOld = 0;
/** @type {Record<string, number>} */
const missBy = {};
let janA = 0;
let janB = 0;
for (const l of text.split('\n')) {
	if (!l.trim() || l.startsWith('#')) continue;
	const [, ymd, hh, dd, fh, q, n] = l.split(',').map((x) => x.trim());
	if (!Number.isFinite(num(dd)) || !Number.isFinite(num(fh))) continue;
	const cloud = num(n);
	const t = Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3;
	const s = pasquill(Math.max(num(fh) / 10, 0.5), (Math.max(num(q), 0) || 0) * 10000 / 3600, Number.isFinite(cloud) ? cloud : null, hourElevation(t));
	const pNew = possibleClasses(t, lon, lat);
	const pOld = oldPossible(t);
	hours++;
	sizeNew += pNew.length;
	sizeOld += pOld.length;
	if (!pNew.includes(s)) {
		missNew++;
		const key = `${s} at ${Math.round(hourElevation(t))}°`;
		missBy[key] = (missBy[key] ?? 0) + 1;
	}
	if (!pOld.includes(s)) missOld++;
	if (ymd.slice(4, 6) === '01' && pNew.includes('A')) janA++;
	if (ymd.slice(4, 6) === '01' && pNew.includes('B')) janB++;
}
console.log(`KNMI 344, ${hours} hours with wind`);
console.log(`round-2 rule: ${missOld} hours whose pasquill class is not allowed; ${(sizeOld / hours).toFixed(2)} classes per hour`);
console.log(`band rule:    ${missNew} hours whose pasquill class is not allowed; ${(sizeNew / hours).toFixed(2)} classes per hour`);
console.log(`band rule, January hours that allow A: ${janA}, that allow B: ${janB} (sun 15° or more at some moment)`);
const story = Date.parse('2017-01-24T07:00Z');
console.log(`story hour 2017-01-24 07–08 UTC: round-2 rule ${oldPossible(story).join('')}, band rule ${possibleClasses(story, lon, lat).join('')}`);
if (missNew) console.log('misses by class and mid-hour sun:', missBy);
