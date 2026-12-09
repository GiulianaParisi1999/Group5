// A smog episode, hour by hour: the steady plume of every hour with that hour's wind,
// atmosphere and observed mixing height (the lid), who is above the level each hour, which
// sites to warn first, and what curtailing some sectors in the stagnant hours would avoid.
//
// The episode dataset (`plume-episode`, version 1) is written by scripts/plume-episode.js:
//
// {
//   format: 'plume-episode', version: 1, id, title, note,
//   hours: [[time, from°, u10 m/s, stability, mixing height m, calm 0|1], ...],
//   stations: [{ id, name, lon, lat, x, y }],              // Luchtmeetnet, local metres
//   measured: { NO2: { [station]: [µg/m³ | null per hour] }, SO2: {...}, PM10: {...} },
//   attribution: [{ name, url, licence }]
// }
//
// Each hour is a steady state, followed for TRAVEL_HOURS of travel: in light winds a plume does
// not reach 60 km within the hour it is emitted in. Accumulation from hour to hour (a pool of
// old air that builds up over days) is not modelled, so the episode is if anything understated
// in the calmest hours.

import { gridConcentration, mixingHeight } from './gaussian.js';
import { sample } from './exposure.js';

/** Hours of travel each hour's steady plume is followed for. */
export const TRAVEL_HOURS = 6;

/** A stagnant hour: wind at 10 m at most this (m/s) and mixing height at most this (m). */
export const STAGNANT = { wind: 2, mix: 200 };

/** Measured species to compare each modelled pollutant with (null: not measured nearby). */
export const MEASURED_AS = /** @type {Record<string, string | null>} */ ({ SO2: 'SO2', NOx: 'NO2', PM10: 'PM10', 'PM2.5': null, NH3: null, NMVOC: null });

/**
 * @typedef {{ k: number, t: string, direction: number, u10: number, stability: import('./gaussian.js').Stability, mix: number, calm: boolean }} Hour
 */

/** @param {any} d the parsed JSON */
export function unpackEpisode(d) {
	if (d.format !== 'plume-episode' || d.version !== 1) throw new Error('Not a plume-episode v1 dataset');
	/** @type {Hour[]} */
	const hours = d.hours.map((/** @type {any[]} */ [t, direction, u10, stability, mix, calm], /** @type {number} */ k) => ({ k, t, direction, u10, stability, mix, calm: !!calm }));
	return { ...d, hours };
}

/** @param {string} url */
export async function loadEpisode(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`Could not load the episode (${res.status}): run npm run plume:episode`);
	return unpackEpisode(await res.json());
}

/** The plume model's weather for one hour. @param {Hour} h */
export const metOf = (h) => ({ u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix });

/** @param {Hour} h */
export const isStagnant = (h) => h.u10 <= STAGNANT.wind && mixingHeight(metOf(h)) <= STAGNANT.mix;

/**
 * Ground-level fields for every hour, in two groups: 0 the other sources, 1 the sources that
 * the action would curtail. Concentration is linear in emission, so any curtailment is then
 * field₀ + f · field₁.
 * @param {{ x: number, y: number, height: number, buoyancy: number, q: number, group: number }[]} sources q in g/s
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} grid
 * @param {Hour[]} hours
 * @param {(done: number) => void} [progress]
 * @returns {Float32Array[][]} [hour][group]
 */
export function episodeFields(sources, grid, hours, progress) {
	return hours.map((h, k) => {
		const f = gridConcentration({ sources, grid, met: metOf(h), groups: 2, travel: TRAVEL_HOURS });
		progress?.((k + 1) / hours.length);
		return f;
	});
}

/**
 * The fields at a list of points: per group, a Float32Array of hours × points (hour-major).
 * @param {Float32Array[][]} fields [hour][group]
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} grid
 * @param {{ x: number, y: number }[]} points
 */
export function samplePoints(fields, grid, points) {
	const n = points.length;
	const out = [new Float32Array(fields.length * n), new Float32Array(fields.length * n)];
	fields.forEach((groups, k) => {
		for (let g = 0; g < 2; g++) {
			const f = groups[g];
			const o = out[g];
			for (let i = 0; i < n; i++) o[k * n + i] = sample(f, grid, points[i].x, points[i].y);
		}
	});
	return out;
}

/**
 * Who is above the level, hour by hour, with the curtailed group scaled by factor(k).
 * @param {object} o
 * @param {Float32Array[]} o.sq samplePoints at the CBS squares
 * @param {Float32Array[]} o.st samplePoints at the sensitive sites
 * @param {{ total: number, young: number, old: number }[]} o.squares
 * @param {{ type: string }[]} o.sites
 * @param {number} o.hours
 * @param {number} o.level µg/m³
 * @param {(k: number) => number} o.factor share of the curtailed group's emission left in hour k
 */
export function summarise({ sq, st, squares, sites, hours, level, factor }) {
	const nq = squares.length;
	const ns = sites.length;
	const perHour = [];
	let personHours = 0;
	let youngHours = 0;
	let oldHours = 0;
	let siteHoursAll = 0;
	const siteHours = new Uint16Array(ns);
	const sitePeak = new Float32Array(ns);
	const siteFirst = new Int16Array(ns).fill(-1);
	for (let k = 0; k < hours; k++) {
		const f = factor(k);
		let exposed = 0;
		let young = 0;
		let old = 0;
		for (let i = 0; i < nq; i++) {
			const c = sq[0][k * nq + i] + f * sq[1][k * nq + i];
			if (c >= level) {
				const s = squares[i];
				exposed += s.total;
				young += s.young;
				old += s.old;
			}
		}
		let nSites = 0;
		for (let i = 0; i < ns; i++) {
			const c = st[0][k * ns + i] + f * st[1][k * ns + i];
			if (c > sitePeak[i]) sitePeak[i] = c;
			if (c >= level) {
				nSites++;
				siteHours[i]++;
				if (siteFirst[i] < 0) siteFirst[i] = k;
			}
		}
		perHour.push({ exposed, young, old, sites: nSites });
		personHours += exposed;
		youngHours += young;
		oldHours += old;
		siteHoursAll += nSites;
	}
	return { perHour, personHours, youngHours, oldHours, siteHoursAll, siteHours, sitePeak, siteFirst };
}

/**
 * Pearson correlation of two series, over the hours both have a value. NaN if fewer than 3.
 * @param {ArrayLike<number | null>} a @param {ArrayLike<number | null>} b
 */
export function correlation(a, b) {
	const xs = [];
	const ys = [];
	for (let i = 0; i < a.length; i++) {
		const x = a[i];
		const y = b[i];
		if (x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y)) continue;
		xs.push(x);
		ys.push(y);
	}
	const n = xs.length;
	if (n < 3) return NaN;
	const mx = xs.reduce((s, v) => s + v, 0) / n;
	const my = ys.reduce((s, v) => s + v, 0) / n;
	let sxy = 0;
	let sxx = 0;
	let syy = 0;
	for (let i = 0; i < n; i++) {
		sxy += (xs[i] - mx) * (ys[i] - my);
		sxx += (xs[i] - mx) ** 2;
		syy += (ys[i] - my) ** 2;
	}
	return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : NaN;
}

/**
 * Spearman rank correlation of two equally long lists (ties get their mean rank). NaN if
 * fewer than 3.
 * @param {number[]} a @param {number[]} b
 */
export function rankCorrelation(a, b) {
	const rank = (/** @type {number[]} */ v) => {
		const order = v.map((x, i) => [x, i]).sort((p, q) => p[0] - q[0]);
		const r = new Array(v.length);
		for (let i = 0; i < order.length; ) {
			let j = i;
			while (j + 1 < order.length && order[j + 1][0] === order[i][0]) j++;
			for (let k = i; k <= j; k++) r[order[k][1]] = (i + j) / 2 + 1;
			i = j + 1;
		}
		return r;
	};
	return a.length < 3 ? NaN : correlation(rank(a), rank(b));
}

/**
 * Local time in the Netherlands for an episode hour, e.g. "Sat 21 Jan, 13:00".
 * @param {string} t ISO time, UTC
 */
export const localTime = (t) =>
	new Date(Date.parse(t)).toLocaleString('en-GB', { timeZone: 'Europe/Amsterdam', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

/**
 * Start the episode computation in a worker.
 * @param {{ x: number, y: number, height: number, buoyancy: number, q: number, group: number }[]} sources
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} grid
 * @param {Hour[]} hours
 * @param {(done: number) => void} progress
 * @returns {{ result: Promise<Float32Array[][]>, stop: () => void }}
 */
export function episodeInWorker(sources, grid, hours, progress) {
	const worker = new Worker(new URL('./episode-worker.js', import.meta.url), { type: 'module' });
	const result = new Promise((resolve, reject) => {
		worker.onmessage = (e) => {
			if (e.data.fields) {
				resolve(e.data.fields);
				worker.terminate();
			} else progress(e.data.progress);
		};
		worker.onerror = (e) => reject(new Error(e.message));
	});
	worker.postMessage({ sources, grid, hours });
	return { result: /** @type {Promise<Float32Array[][]>} */ (result), stop: () => worker.terminate() };
}
