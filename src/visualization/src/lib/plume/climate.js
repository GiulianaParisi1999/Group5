// A typical year of weather for the plume model: how often each wind direction comes with each
// stability class, from KNMI hourly observations, and the yearly mean concentration that follows.
//
// The yearly mean at a place is the frequency-weighted sum of the steady plumes of all the
// weather situations:  C̄ = Σ_k f_k · C(direction_k, speed_k, stability_k).
// Situations are grouped into bins of 10° direction × stability class. Within a bin the speed
// that keeps the mean right is the harmonic mean (C ∝ 1/u), so that is what a bin stores.
//
// Because C is linear in each stack's emission, the year is computed once per stack for 1 g/s
// ("unit fields"); any pollutant or choice of sectors is then a weighted sum of those.

import { gridConcentration } from './gaussian.js';
import { hourElevation } from './sun.js';

/** @typedef {import('./gaussian.js').Stability} Stability */

/**
 * Below this sun elevation (degrees) the hour gets the night classes, whatever the radiation.
 *
 * Why: the simplified Pasquill table has three daytime columns, and its "slight insolation" is
 * defined as a sun 15–35° high (Turner 1964); it has no column for a lower sun. The first version
 * of `pasquill` called any hour with radiation above 0 W/m² daytime, so a January sunrise with a
 * light wind came out B or C, while ERA5 put the lid at 20–40 m (a surface inversion). Mentor T,
 * round 1 of the blackout ideation, asked for night classes up to about 15°.
 *
 * ASSUMED, and a choice between published rules [from memory, not looked up]: Turner's own
 * method keeps the night classes only until one hour after sunrise and then gives a weak
 * insolation (class C–D in a light wind); the US EPA solar-radiation/delta-T method gives D below
 * 175 W/m². This 15° rule gives E or F instead. The ensemble (ensemble.js `possibleClasses`)
 * keeps both readings: with the class unknown it allows the day classes from sunrise and the
 * night classes up to this elevation.
 */
export const LOW_SUN = 15;

/**
 * Pasquill stability class for one hour, from the Turner rules (US EPA). Daytime: wind speed
 * and incoming sunshine. Night, and a sun lower than LOW_SUN: wind speed and cloud cover.
 * Overcast is neutral at any hour. Half classes (A–B, B–C, C–D) are taken as the more stable
 * letter.
 * @param {number} u10 wind at 10 m, m/s
 * @param {number} radiation global radiation, W/m² (0 at night)
 * @param {number | null} cloud cloud cover in eighths (9 = sky invisible), null if unknown
 * @param {number} [elevation] sun elevation in the middle of the hour, degrees (sun.js
 *   `hourElevation`). Without it the old rule applies, daytime when radiation > 0; every caller
 *   in this repo passes it.
 * @returns {Stability}
 */
export function pasquill(u10, radiation, cloud, elevation) {
	if (cloud === null || cloud === 8) return 'D';
	const k = u10 < 2 ? 0 : u10 < 3 ? 1 : u10 < 5 ? 2 : u10 < 6 ? 3 : 4;
	const day = elevation === undefined ? radiation > 0 : elevation >= LOW_SUN;
	if (day && radiation > 0 && cloud !== 9) {
		const strong = /** @type {Stability[]} */ (['A', 'B', 'B', 'C', 'C']);
		const moderate = /** @type {Stability[]} */ (['B', 'B', 'C', 'D', 'D']);
		const slight = /** @type {Stability[]} */ (['B', 'C', 'C', 'D', 'D']);
		return (radiation > 600 ? strong : radiation > 300 ? moderate : slight)[k];
	}
	if (day) return 'D'; // fog by day, or a high sun with no radiation recorded
	const cloudy = /** @type {Stability[]} */ (['E', 'E', 'D', 'D', 'D']);
	const clear = /** @type {Stability[]} */ (['F', 'F', 'E', 'D', 'D']);
	return (cloud >= 4 ? cloudy : clear)[k];
}

const CLASSES = /** @type {Stability[]} */ (['A', 'B', 'C', 'D', 'E', 'F']);

/**
 * @typedef {object} Climate
 * @property {[number, Stability, number, number][]} bins direction the wind comes from (°, bin centre), stability, frequency (sums to 1), speed (m/s, harmonic mean)
 * @property {number} hours hours used
 * @property {number} calm hours with calm or variable wind (spread over all directions)
 * @property {Record<Stability, number>} stability share of hours per class
 */

/**
 * @param {{ dd: number, fh: number, q: number, n: number | null, t?: number }[]} hours KNMI rows: DD (°, 0 calm, 990 variable),
 *   FH (0.1 m/s), Q (J/cm² per hour), N (eighths, or null), t start of the hour (ms, UTC) for the
 *   sun's elevation (without it, `pasquill`'s old radiation > 0 rule)
 * @returns {Climate}
 */
export function buildClimate(hours) {
	const nDir = 36;
	const count = new Float64Array(nDir * 6);
	const inv = new Float64Array(nDir * 6);
	/** @type {Record<string, number>} */
	const stab = Object.fromEntries(CLASSES.map((c) => [c, 0]));
	let calm = 0;
	let used = 0;
	for (const h of hours) {
		if (!Number.isFinite(h.dd) || !Number.isFinite(h.fh)) continue;
		const u = Math.max(h.fh / 10, 0.5);
		const s = pasquill(u, (h.q * 10000) / 3600, h.n, h.t === undefined ? undefined : hourElevation(h.t));
		const c = CLASSES.indexOf(s);
		stab[s]++;
		used++;
		if (h.dd === 0 || h.dd === 990) {
			// No direction: spread the hour evenly over all directions.
			calm++;
			for (let d = 0; d < nDir; d++) {
				count[d * 6 + c] += 1 / nDir;
				inv[d * 6 + c] += 1 / nDir / u;
			}
			continue;
		}
		const d = Math.round((h.dd % 360) / 10) % nDir;
		count[d * 6 + c]++;
		inv[d * 6 + c] += 1 / u;
	}
	/** @type {Climate['bins']} */
	const bins = [];
	for (let d = 0; d < nDir; d++)
		for (let c = 0; c < 6; c++) {
			const n = count[d * 6 + c];
			if (n > 0) bins.push([d * 10, CLASSES[c], n / used, n / inv[d * 6 + c]]);
		}
	for (const c of CLASSES) stab[c] /= used || 1;
	return { bins, hours: used, calm, stability: /** @type {Record<Stability, number>} */ (stab) };
}

/**
 * Yearly mean ground-level field of every source for 1 g/s.
 * @param {{ x: number, y: number, height: number, buoyancy: number }[]} sources
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} grid
 * @param {Climate['bins']} bins
 * @param {(done: number) => void} [progress] fraction done, 0–1
 * @returns {Float32Array[]} one field per source, µg/m³ per g/s
 */
export function unitFields(sources, grid, bins, progress) {
	const out = sources.map(() => new Float32Array(grid.nx * grid.ny));
	const n = out[0]?.length ?? 0;
	bins.forEach(([direction, stability, f, u10], b) => {
		const fields = gridConcentration({
			sources: sources.map((s, k) => ({ ...s, q: 1, group: k })),
			grid,
			met: { u10, direction, stability },
			groups: sources.length
		});
		for (let k = 0; k < sources.length; k++) {
			const o = out[k];
			const g = fields[k];
			for (let c = 0; c < n; c++) o[c] += f * g[c];
		}
		progress?.((b + 1) / bins.length);
	});
	return out;
}

/**
 * Σ q_k · unit_k for the sources that are on.
 * @param {Float32Array[]} units @param {number[]} q g/s per source, 0 for off
 */
export function combine(units, q) {
	const out = new Float32Array(units[0]?.length ?? 0);
	units.forEach((u, k) => {
		const w = q[k];
		if (!(w > 0)) return;
		for (let c = 0; c < out.length; c++) out[c] += w * u[c];
	});
	return out;
}

/**
 * Start the typical-year computation in a worker.
 * @param {{ x: number, y: number, height: number, buoyancy: number }[]} sources
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} grid
 * @param {Climate['bins']} bins
 * @param {(done: number) => void} progress
 * @returns {{ result: Promise<Float32Array[]>, stop: () => void }}
 */
export function unitFieldsInWorker(sources, grid, bins, progress) {
	const worker = new Worker(new URL('./climate-worker.js', import.meta.url), { type: 'module' });
	const result = new Promise((resolve, reject) => {
		worker.onmessage = (e) => {
			if (e.data.units) {
				resolve(e.data.units);
				worker.terminate();
			} else progress(e.data.progress);
		};
		worker.onerror = (e) => reject(new Error(e.message));
	});
	const plain = sources.map(({ x, y, height, buoyancy }) => ({ x, y, height, buoyancy }));
	worker.postMessage({ sources: plain, grid, bins });
	return { result: /** @type {Promise<Float32Array[]>} */ (result), stop: () => worker.terminate() };
}

/**
 * Share of the year the wind comes from each of `n` sectors (calm hours included evenly).
 * The bins are 10° wide, so `n` should divide 36 (12 sectors of 30° by default): with 16
 * sectors some would collect three bins and others two.
 * @param {Climate['bins']} bins @param {number} [n]
 */
export function rose(bins, n = 12) {
	const out = new Array(n).fill(0);
	for (const [dir, , f] of bins) out[Math.round(dir / (360 / n)) % n] += f;
	return out;
}
