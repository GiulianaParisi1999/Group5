// Independent check of the sun for the story morning (24 Jan 2017) at KNMI 344, Rotterdam The
// Hague Airport. No network. Owner: data scout (blackout round 2).
//
//   node scripts/sun-check.js            sunrise/sunset and the elevation per KNMI hour slot
//   node scripts/sun-check.js 2017-01-25 another day
//
// Formula: NOAA Global Monitoring Laboratory, "General Solar Position Calculations" (fractional
// year, equation of time, declination; Spencer 1971 series). Sunrise and sunset use a zenith of
// 90.833° (refraction and the sun's radius). This is deliberately a different algorithm from
// src/lib/plume/sun.js (the wind engineer's), so that the two check each other.
//
// Station position: KNMI 344, 4.447° E, 51.962° N, from the header of the KNMI hourly file in
// .cache/plume/knmi-344-2017-01.json (copied to data/blackout/knmi344-2017-01.csv).
// KNMI hour convention (from that header): slot HH runs from HH-1 to HH UT, so slot 8 is 07–08 UT.

import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const STN = { lon: 4.447, lat: 51.962 };
const rad = Math.PI / 180;

/** NOAA: fractional year, equation of time (min) and declination (rad) for a UTC time. */
function noaa(/** @type {Date} */ t) {
	const y = t.getUTCFullYear();
	const leap = (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
	const doy = Math.floor((Date.UTC(y, t.getUTCMonth(), t.getUTCDate()) - Date.UTC(y, 0, 1)) / 86400000) + 1;
	const hr = t.getUTCHours() + t.getUTCMinutes() / 60 + t.getUTCSeconds() / 3600;
	const g = ((2 * Math.PI) / (leap ? 366 : 365)) * (doy - 1 + (hr - 12) / 24);
	const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
	const decl =
		0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
	return { eqtime, decl, hr };
}

/** Solar elevation (degrees, no refraction) at a UTC time. */
export function elevation(/** @type {Date} */ t, lon = STN.lon, lat = STN.lat) {
	const { eqtime, decl, hr } = noaa(t);
	const tst = hr * 60 + eqtime + 4 * lon; // true solar time, minutes (UTC, so no zone offset)
	const ha = (tst / 4 - 180) * rad;
	const cz = Math.sin(lat * rad) * Math.sin(decl) + Math.cos(lat * rad) * Math.cos(decl) * Math.cos(ha);
	return 90 - Math.acos(Math.max(-1, Math.min(1, cz))) / rad;
}

/** Sunrise and sunset (UTC minutes after midnight) for a date. */
export function sunriseSunset(/** @type {string} */ ymd, lon = STN.lon, lat = STN.lat) {
	const { eqtime, decl } = noaa(new Date(`${ymd}T12:00:00Z`));
	const cosH = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
	const H = Math.acos(cosH) / rad;
	return { rise: 720 - 4 * (lon + H) - eqtime, set: 720 - 4 * (lon - H) - eqtime, noon: 720 - 4 * lon - eqtime };
}

const hm = (/** @type {number} */ m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;

async function main() {
	const ymd = process.argv[2] ?? '2017-01-24';
	const { rise, set, noon } = sunriseSunset(ymd);
	console.log(`KNMI 344 (${STN.lat} N, ${STN.lon} E), ${ymd}`);
	console.log(`sunrise ${hm(rise)} UT (${hm(rise + 60)} local CET), solar noon ${hm(noon)} UT, sunset ${hm(set)} UT`);
	console.log(`max elevation ${elevation(new Date(`${ymd}T00:00:00Z`.replace('00:00:00', hm(noon) + ':00'))).toFixed(1)}°`);

	// Optional cross-check against the app's own sun.js, if present.
	/** @type {((t: number) => number) | null} */
	let theirs = null;
	try {
		theirs = (await import('../src/lib/plume/sun.js')).hourElevation;
	} catch {
		/* not there: skip */
	}
	// KNMI rows for the day, if the stored extract is there.
	/** @type {Map<number, string[]>} */
	const rows = new Map();
	try {
		const csv = await readFile(join(HERE, '../../../data/blackout/knmi344-2017-01.csv'), 'utf8');
		for (const l of csv.split('\n')) {
			const f = l.split(',').map((x) => x.trim());
			if (f[1] === ymd.replaceAll('-', '')) rows.set(Number(f[2]), f);
		}
	} catch {
		/* no extract: skip */
	}

	console.log('\nKNMI slot  UT        elev mid-slot  elev end   sun.js(mid)  DD   FH(m/s)  Q(J/cm2)  N');
	for (let hh = 6; hh <= 13; hh++) {
		const start = new Date(`${ymd}T00:00:00Z`).getTime() + (hh - 1) * 3600000;
		const mid = elevation(new Date(start + 1800000));
		const end = elevation(new Date(start + 3600000));
		const app = theirs ? theirs(start).toFixed(1).padStart(6) : '   n/a';
		const r = rows.get(hh);
		const obs = r ? `${r[3].padStart(4)} ${(Number(r[4]) / 10).toFixed(1).padStart(6)} ${r[5].padStart(9)} ${r[6].padStart(3)}` : '';
		console.log(`HH ${String(hh).padStart(2)}      ${hm((hh - 1) * 60)}–${hm(hh * 60)}  ${mid.toFixed(1).padStart(8)}°  ${end.toFixed(1).padStart(8)}°  ${app}°   ${obs}`);
	}
}

if (import.meta.url === `file://${process.argv[1]}`) main();
