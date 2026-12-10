// Shelter-in-place screening for a smoke plume from a building fire.
//
// SCREENING ONLY. Outdoors: the Gaussian plume (../plume/gaussian.js) from one fire, every five
// minutes with that hour's measured wind, a smoke column trapped under the evening's mixing
// height, and a reach limited to how far the wind has carried smoke since the fire began.
// Indoors: one well-mixed zone per building,
//
//   dC_in/dt = λ(t) · (C_out − C_in)
//
// where λ is the air change rate: high with windows open, low once the windows are shut and the
// ventilation is off. How low depends on how leaky the building is, which we take from its year
// of construction [assumed: typical Dutch infiltration by building era, not measured per building].
//
// What it answers per building: how much smoke got in, whether the alert reached it, how much
// sheltering protected it, and from when it is better to open the windows again (air out).

import { STABILITY, concentration, downwind, plumeRise, windAt } from '../plume/gaussian.js';
import { pasquill } from '../plume/climate.js';

/** Minutes per step. */
export const STEP_MIN = 5;

/**
 * Air changes per hour with windows shut and mechanical ventilation off, by year built (homes).
 * [assumed] Older Dutch homes leak far more than post-2006 ones (Bouwbesluit airtightness).
 */
export const LEAKINESS = [
	{ until: 1945, ach: 1.2, label: 'very leaky (before 1946)' },
	{ until: 1974, ach: 0.9, label: 'leaky (1946–1974)' },
	{ until: 1991, ach: 0.6, label: 'average (1975–1991)' },
	{ until: 2005, ach: 0.4, label: 'fairly tight (1992–2005)' },
	{ until: Infinity, ach: 0.25, label: 'tight (2006 and later)' }
];
/** Windows open on a warm evening (21 °C at 18:00 that day). [assumed] */
export const ACH_OPEN = 3;
/** Mechanical ventilation left running, no smoke filter. [assumed] */
export const ACH_VENT_ON = 2;

/** Use bits, in the order the dataset script writes them (scripts/shelter-data.js USE). */
export const USES = ['home', 'education', 'care', 'assembly', 'office', 'shop', 'industry', 'lodging', 'sport', 'cell', 'other'];
/** @param {number} mask */
export const usesOf = (mask) => USES.filter((_, k) => mask & (1 << k));
const HOME = 1;
const CARE = 1 << 2;

/** @param {number} year */
export function leakiness(year) {
	const y = year || 1960;
	return LEAKINESS.find((c) => y <= c.until) ?? LEAKINESS[LEAKINESS.length - 1];
}

/**
 * Air change rate while sheltering. Care buildings (hospitals, care homes) cannot simply switch
 * their ventilation off; we assume it keeps running. [assumed]
 * @param {number} year @param {number} use bit mask
 */
export function shelterAch(year, use) {
	if (use & CARE && !(use & HOME)) return ACH_VENT_ON;
	return leakiness(year).ach;
}

/**
 * Fire emission over time, as a share of full strength. [assumed from the reports: reported at
 * about 18:30, fully involved within the hour, roof collapse and controlled burn-down in the
 * evening, smouldering into the night]
 * @param {number} min minutes since the start
 */
export function fireProfile(min) {
	if (min < 0) return 0;
	if (min < 30) return min / 30;
	if (min < 210) return 1;
	if (min < 390) return 1 - (0.8 * (min - 210)) / 180;
	if (min < 450) return 0.2 * (1 - (min - 390) / 60);
	return 0;
}

/** Circular interpolation of two directions (deg). @param {number} a @param {number} b @param {number} f */
function lerpDir(a, b, f) {
	const d = ((b - a + 540) % 360) - 180;
	return (a + f * d + 360) % 360;
}

/**
 * Weather at a moment, from the hourly rows (each labelled with its start, KNMI hour means).
 * @param {{ t: string, direction: number | null, u10: number, cloud: number | null, radiation: number | null, mix: number | null }[]} met
 * @param {number} ms
 */
export function metAt(met, ms) {
	const times = met.map((m) => Date.parse(m.t) + 30 * 60000); // hour mean taken at its middle
	let k = times.findIndex((t) => t > ms);
	if (k <= 0) k = k === 0 ? 1 : times.length - 1;
	const a = met[k - 1];
	const b = met[k];
	const f = Math.min(1, Math.max(0, (ms - times[k - 1]) / (times[k] - times[k - 1])));
	const dirA = a.direction ?? b.direction ?? 0;
	const dirB = b.direction ?? dirA;
	const u10 = Math.max(0.5, a.u10 + f * (b.u10 - a.u10));
	const night = (a.radiation ?? 0) <= 0;
	const stability = pasquill(u10, a.radiation ?? 0, a.cloud ?? 4, night ? -5 : 30);
	const mix = Math.max(100, (a.mix ?? STABILITY[stability].mix) + f * ((b.mix ?? a.mix ?? 0) - (a.mix ?? 0)));
	return { direction: lerpDir(dirA, dirB, f), u10, stability, mix };
}

/**
 * @typedef {{ q: number, height: number, heatMW: number }} Fire
 *   q: smoke (PM2.5) at full strength, g/s; height: building height, m; heatMW: convective heat, MW
 */

/** Default fire. [assumed: a large, fully involved commercial building] */
export const FIRE = { q: 150, height: 15, heatMW: 10 };

/**
 * Outdoor smoke (µg/m³ PM2.5 at 1.5 m) at every point and step.
 * @param {object} o
 * @param {{ x: Float64Array | number[], y: Float64Array | number[] }} o.points local metres from the fire
 * @param {any[]} o.met hourly weather
 * @param {number} o.start fire start, ms
 * @param {number} o.steps number of steps
 * @param {Fire} [o.fire]
 * @returns {{ out: Float32Array, times: number[], mets: ReturnType<typeof metAt>[] }} out: steps × points, step-major
 */
export function outdoor({ points, met, start, steps, fire = FIRE }) {
	const n = points.x.length;
	const out = new Float32Array(steps * n);
	const times = [];
	const mets = [];
	// Briggs: F ≈ 8.8 m⁴/s³ per MW of convective heat.
	const F = 8.8 * fire.heatMW;
	for (let s = 0; s < steps; s++) {
		const ms = start + s * STEP_MIN * 60000;
		times.push(ms);
		const m = metAt(met, ms);
		mets.push(m);
		const share = fireProfile(s * STEP_MIN);
		if (share <= 0) continue;
		const u = windAt(m.u10, fire.height, m.stability);
		// The smoke stays under the evening's lid: trapped, not lost above it. [assumed]
		const He = Math.min(fire.height + plumeRise(F, u, m.stability), 0.8 * m.mix);
		const [ex, ey] = downwind(m.direction);
		// Smoke cannot be further than the wind has carried it since the fire began.
		const reach = u * s * STEP_MIN * 60 + 200;
		const q = fire.q * share;
		const base = s * n;
		for (let i = 0; i < n; i++) {
			const px = points.x[i];
			const py = points.y[i];
			const x = px * ex + py * ey;
			if (x < 1 || x > reach) continue;
			const y = -px * ey + py * ex;
			out[base + i] = concentration(q, x, y, 1.5, He, u, m.stability, m.mix);
		}
	}
	return { out, times, mets };
}

/**
 * Indoor smoke for every point and step, from the outdoor series.
 * @param {Float32Array} out steps × n outdoor
 * @param {number} n points
 * @param {number} steps
 * @param {(i: number, s: number) => number} ach air change rate per hour of point i in step s
 * @returns {Float32Array} steps × n indoor
 */
export function indoor(out, n, steps, ach) {
	const inside = new Float32Array(steps * n);
	const dt = STEP_MIN / 60;
	for (let i = 0; i < n; i++) {
		let c = 0;
		for (let s = 0; s < steps; s++) {
			const co = out[s * n + i];
			// Exact solution over the step with C_out constant.
			const k = Math.exp(-ach(i, s) * dt);
			c = co + (c - co) * k;
			inside[s * n + i] = c;
		}
	}
	return inside;
}

/**
 * Summary per point: peaks, doses (µg/m³·h), protection, when the smoke arrived, and when it is
 * better to air out (the first step after the indoor peak when outdoor air is under half of
 * indoor and the indoor level is still above `level`).
 * @param {Float32Array} out @param {Float32Array} inside @param {number} n @param {number} steps
 * @param {number} level µg/m³ that counts as smoke (e.g. 25)
 */
export function summarise(out, inside, n, steps, level) {
	const dt = STEP_MIN / 60;
	const peakOut = new Float32Array(n);
	const peakIn = new Float32Array(n);
	const doseOut = new Float32Array(n);
	const doseIn = new Float32Array(n);
	const arrives = new Int16Array(n).fill(-1);
	const airOut = new Int16Array(n).fill(-1);
	for (let i = 0; i < n; i++) {
		let pIn = 0;
		let pInStep = -1;
		for (let s = 0; s < steps; s++) {
			const co = out[s * n + i];
			const ci = inside[s * n + i];
			if (co > peakOut[i]) peakOut[i] = co;
			if (ci > pIn) ((pIn = ci), (pInStep = s));
			doseOut[i] += co * dt;
			doseIn[i] += ci * dt;
			if (arrives[i] < 0 && co >= level) arrives[i] = s;
		}
		peakIn[i] = pIn;
		if (pIn >= level)
			for (let s = pInStep; s < steps; s++) {
				const co = out[s * n + i];
				const ci = inside[s * n + i];
				if (co < 0.5 * ci) {
					airOut[i] = s;
					break;
				}
			}
	}
	return { peakOut, peakIn, doseOut, doseIn, arrives, airOut };
}
