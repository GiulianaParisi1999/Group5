// Builds the blackout store (blackout-store v1): the numbers the app needs to stay honest when
// the wind or the mixing height goes silent, computed from ten years of data that the app's
// own scripts already downloaded. No network: it reads only the download cache.
//
//   node scripts/blackout-store.js     reads .cache/plume/, writes data/plume/blackout-store.json
//
// Needs, in src/visualization/.cache/plume/ (written by `node scripts/plume-data.js --fetch` and
// by the ERA5 download made in round 1 of the blackout ideation):
//   knmi-344-2015-2024.json   KNMI hourly DD, FH, Q, N, station 344 Rotterdam Airport
//   era5-blh-2015-2024.json   ERA5 boundary-layer height over 51.91 N 4.45 E via Open-Meteo
//
// What it writes (all derived, nothing invented):
//   lid.monthHour   ERA5 mixing height p10/p50/p90 per month × UTC hour, 2015–2024
//   lid.overall     percentiles over all hours, over low-wind hours, over stable low-wind nights
//   wind.persistence  how far the wind direction turns after 1–24 h (p50/p75/p90/p95), all hours
//                     and hours that start with a low wind (the smog case)
//   wind.silent     share of calm (DD = 0) and variable (DD = 990) hours
//   wind.climatology  counts by month × UTC hour: direction (36 × 10° bins), speed (on the
//                   UNKNOWN_SPEEDS ladder), direction × speed, calm, variable (round 3)
//   seriesYear      the full year 2023 (2024 has no ERA5 mixing height for Jan–Jun in the cache), hourly: direction (°), speed (0.1 m/s), mixing height (m)
//                   so fallbacks can be tested on a whole year, not only on the 2017 episode

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..');
const CACHE = join(ROOT, '.cache/plume');
const OUT = join(ROOT, '../../data/plume/blackout-store.json');
const YEAR = 2023; // seriesYear: ERA5 mixing height for Jan–Jun 2024 is null in the cache (Open-Meteo returned no values)
const LOW_WIND = 20; // FH in 0.1 m/s: ≤ 2 m/s counts as "low wind" (stagnant-air candidate)

/** @param {number[]} xs @param {number} p in 0..1 */
function quantile(xs, p) {
	if (!xs.length) return null;
	const s = Float64Array.from(xs).sort();
	const i = (s.length - 1) * p;
	const lo = Math.floor(i);
	const hi = Math.ceil(i);
	return s[lo] + (s[hi] - s[lo]) * (i - lo);
}
/** @param {number[]} xs @param {number[]} ps */
const qs = (xs, ps) => ps.map((p) => Math.round(/** @type {number} */ (quantile(xs, p))));

/** Smallest angle between two directions, degrees. @param {number} a @param {number} b */
const turn = (a, b) => {
	const d = Math.abs(a - b) % 360;
	return d > 180 ? 360 - d : d;
};

async function main() {
	const knmiText = JSON.parse(await readFile(join(CACHE, 'knmi-344-2015-2024.json'), 'utf8'));
	const era5 = JSON.parse(await readFile(join(CACHE, 'era5-blh-2015-2024.json'), 'utf8'));

	// Hour start (UTC, ms) → ERA5 mixing height.
	/** @type {Map<number, number>} */
	const blh = new Map();
	era5.hourly.time.forEach((/** @type {string} */ t, /** @type {number} */ i) => {
		const v = era5.hourly.boundary_layer_height[i];
		if (v !== null && v !== undefined) blh.set(Date.parse(`${t}:00Z`), v);
	});

	// KNMI rows: STN,YYYYMMDD,HH,DD,FH,Q,N; HH = 1 is the hour 00–01 UT.
	/** @type {{t: number, dd: number, fh: number, q: number, n: number}[]} */
	const hours = [];
	for (const line of knmiText.split('\n')) {
		if (!line.trim() || line.startsWith('#')) continue;
		const [, ymd, hh, dd, fh, q, n] = line.split(',').map((s) => s.trim());
		if (ymd > '20241231') continue; // the download runs one day into 2025
		const t = Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3;
		const num = (/** @type {string} */ s) => (s === '' ? NaN : Number(s));
		hours.push({ t, dd: num(dd), fh: num(fh), q: num(q), n: num(n) });
	}
	hours.sort((a, b) => a.t - b.t);
	const byT = new Map(hours.map((h) => [h.t, h]));

	// ── Lid (mixing height) ──
	/** @type {number[][][]} */
	const mh = Array.from({ length: 12 }, () => Array.from({ length: 24 }, () => []));
	/** @type {number[]} */ const all = [];
	/** @type {number[]} */ const low = [];
	/** @type {number[]} */ const lowNight = [];
	for (const [t, v] of blh) {
		const d = new Date(t);
		if (d.getUTCFullYear() < 2015 || d.getUTCFullYear() > 2024) continue;
		mh[d.getUTCMonth()][d.getUTCHours()].push(v);
		all.push(v);
		const k = byT.get(t);
		if (k && Number.isFinite(k.fh) && k.fh <= LOW_WIND) {
			low.push(v);
			if (k.q === 0) lowNight.push(v); // no sunshine/radiation in the hour: night
		}
	}
	const P = [0.05, 0.1, 0.25, 0.5, 0.75, 0.9, 0.95];
	const lid = {
		source: 'ERA5 boundary_layer_height, 51.91 N 4.45 E, via Open-Meteo archive, 2015-2024',
		unit: 'm',
		monthHour: {
			note: 'monthHour[month 0-11][UTC hour 0-23] = [p10, p50, p90]',
			values: mh.map((row) => row.map((xs) => qs(xs, [0.1, 0.5, 0.9])))
		},
		overall: {
			percentiles: P,
			allHours: { n: all.length, values: qs(all, P) },
			lowWind: { n: low.length, rule: `KNMI 344 FH <= ${LOW_WIND / 10} m/s`, values: qs(low, P) },
			lowWindNight: { n: lowNight.length, rule: `as lowWind and KNMI Q = 0 (no global radiation)`, values: qs(lowNight, P) },
			lowWindNightWinter: (() => {
				const xs = [];
				for (const [t, v] of blh) {
					const m = new Date(t).getUTCMonth();
					const k = byT.get(t);
					if ((m === 11 || m <= 1) && k && Number.isFinite(k.fh) && k.fh <= LOW_WIND && k.q === 0) xs.push(v);
				}
				return { n: xs.length, rule: 'as lowWindNight, December-February', values: qs(xs, P) };
			})()
		}
	};

	// ── Wind persistence ──
	const valid = (/** @type {any} */ h) => h && Number.isFinite(h.dd) && h.dd > 0 && h.dd <= 360;
	const LAGS = [1, 2, 3, 6, 12, 24];
	const QP = [0.5, 0.75, 0.9, 0.95];
	const persistence = (/** @type {(h: any) => boolean} */ start) =>
		LAGS.map((lag) => {
			const xs = [];
			for (const h of hours) {
				if (!valid(h) || !start(h)) continue;
				const later = byT.get(h.t + lag * 3600e3);
				if (valid(later)) xs.push(turn(h.dd, later.dd));
			}
			return { lagH: lag, n: xs.length, turnDeg: qs(xs, QP) };
		});
	const calm = hours.filter((h) => h.dd === 0).length;
	const variable = hours.filter((h) => h.dd === 990).length;

	// ── Wind climatology by month × UTC hour (blackout round 3, data scout) ──
	// Counts, not shares, so the app can pool neighbouring hours (voi.mjs uses UTC hour ± 1) and
	// still weight exactly as the script does. Same row filter as voi.mjs: DD and FH both present.
	const SPEED_LADDER = [0.5, 1, 2, 4, 6]; // = UNKNOWN_SPEEDS in src/lib/plume/ensemble.js
	const nearest = (/** @type {number[]} */ ladder, /** @type {number} */ v) =>
		ladder.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), ladder[0]);
	const cell = () => Array.from({ length: 12 }, () => Array.from({ length: 24 }, () => 0));
	const vec = (/** @type {number} */ k) => Array.from({ length: 12 }, () => Array.from({ length: 24 }, () => new Array(k).fill(0)));
	const cN = cell();
	const cCalm = cell();
	const cVar = cell();
	const cDir = vec(36);
	const cSpd = vec(SPEED_LADDER.length);
	const cDirSpd = vec(36 * SPEED_LADDER.length);
	for (const h of hours) {
		if (!Number.isFinite(h.dd) || !Number.isFinite(h.fh)) continue;
		const d = new Date(h.t);
		if (d.getUTCFullYear() < 2015 || d.getUTCFullYear() > 2024) continue;
		const m = d.getUTCMonth();
		const u = d.getUTCHours();
		cN[m][u]++;
		const s = SPEED_LADDER.indexOf(nearest(SPEED_LADDER, Math.max(h.fh / 10, 0.5)));
		cSpd[m][u][s]++;
		if (h.dd === 0) cCalm[m][u]++;
		else if (h.dd === 990) cVar[m][u]++;
		else {
			const b = Math.round((h.dd % 360) / 10) % 36;
			cDir[m][u][b]++;
			cDirSpd[m][u][b * SPEED_LADDER.length + s]++;
		}
	}
	const climatology = {
		source: 'KNMI hourly data, station 344 Rotterdam Airport, 2015-2024; rows with DD and FH both present',
		hourConvention: 'index [month 0-11][UTC hour 0-23]; UTC hour h is the KNMI slot HH = h + 1 (h:00-h+1:00 UT); DD is the 10-min mean at the end of that slot (KNMI header)',
		dirBins: 'dir[m][h][i] = hours with DD in bin i, i = round(DD/10) mod 36, so bin 0 = 360 (north), bin 27 = 270 (west); KNMI reports DD in 10-degree steps, so the bins are exact. Calm (DD 0) and variable (DD 990) are counted apart, not in dir',
		speedLadder: SPEED_LADDER,
		speedBins: 'speed[m][h][j] = hours whose FH (m/s, floor 0.5) is nearest to speedLadder[j]; the same snap as scripts/voi.mjs',
		dirSpeedBins: 'dirSpeed[m][h][i * speedLadder.length + j] = hours with direction bin i and speed bin j (calm and variable hours not included)',
		n: cN,
		calm: cCalm,
		variable: cVar,
		dir: cDir,
		speed: cSpd,
		dirSpeed: cDirSpd
	};

	const wind = {
		source: 'KNMI hourly data, station 344 Rotterdam Airport, 2015-2024 (DD = 10-min mean direction of the last 10 min of the hour)',
		silent: { hours: hours.length, calm, variable, share: +((calm + variable) / hours.length).toFixed(4) },
		climatology,
		persistence: {
			note: 'turn = smallest angle between the direction now and lagH hours later; calm and variable hours skipped; quantiles p50, p75, p90, p95',
			quantiles: QP,
			allHours: persistence(() => true),
			lowWindStart: persistence((h) => Number.isFinite(h.fh) && h.fh <= LOW_WIND)
		}
	};

	// ── One full year, hourly (2023: the last year with both series complete in the cache) ──
	const y0 = Date.parse(`${YEAR}-01-01T00:00:00Z`);
	const y1 = Date.parse(`${YEAR + 1}-01-01T00:00:00Z`);
	const dd = [];
	const fh = [];
	const bl = [];
	for (let t = y0; t < y1; t += 3600e3) {
		const h = byT.get(t);
		dd.push(h && Number.isFinite(h.dd) ? h.dd : null);
		fh.push(h && Number.isFinite(h.fh) ? h.fh : null);
		const b = blh.get(t);
		bl.push(b === undefined ? null : Math.round(b));
	}

	const out = {
		format: 'blackout-store',
		version: 1,
		generated: new Date().toISOString().slice(0, 10),
		note: 'Derived offline from the download cache by scripts/blackout-store.js. Statistics only; no value is invented or filled in.',
		lid,
		wind,
		seriesYear: {
			year: YEAR,
			start: `${YEAR}-01-01T00:00Z`,
			stepH: 1,
			note: 'dd: KNMI DD in degrees (0 calm, 990 variable); fh: KNMI FH in 0.1 m/s; blh: ERA5 mixing height in m; null = missing',
			dd,
			fh,
			blh: bl
		},
		attribution: [
			{ name: 'KNMI hourly weather, station 344 Rotterdam', url: 'https://www.knmi.nl/nederland-nu/klimatologie/uurgegevens', licence: 'KNMI open data, credit KNMI' },
			{ name: 'ERA5 boundary-layer height (Copernicus/ECMWF) via Open-Meteo', url: 'https://open-meteo.com/en/docs/historical-weather-api', licence: 'CC BY 4.0' }
		]
	};
	await mkdir(dirname(OUT), { recursive: true });
	const text = JSON.stringify(out);
	await writeFile(OUT, text);
	console.log(`blackout-store: ${hours.length} KNMI hours, ${blh.size} ERA5 hours → ${OUT} (${(text.length / 1024).toFixed(0)} kB)`);
	console.log('lid overall', JSON.stringify(lid.overall));
	console.log('silent', JSON.stringify(wind.silent));
	console.log('persistence all', JSON.stringify(wind.persistence.allHours));
	console.log('persistence low', JSON.stringify(wind.persistence.lowWindStart));
}

main().catch((err) => {
	console.error(err.message);
	process.exit(1);
});
