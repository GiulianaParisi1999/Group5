// Source tracing: from a station's measurement in one hour back to the facilities that could
// explain it.
//
// The plume model runs forward from every facility to the station. The measured wind (one
// airport for the whole region) can be tens of degrees off locally in light winds, so each
// facility is tried over a cone of wind directions around the observed one, and keeps its
// highest contribution and the offset that gives it. In calm or variable hours the cone is the
// whole circle.
//
// An INSPECTION TRIGGER, not an attribution: it ranks whom to ask. Emissions are yearly
// averages, stack heights assumed per sector, and the facility list is the reported large ones.

import { concentration, downwind, effective, mixingHeight } from './gaussian.js';

/** Half-width of the cone of wind directions tried, degrees. */
export const CONE = 45;
/** Step through the cone, degrees. */
const STEP = 5;

/**
 * Ground-level contribution of one source at a point, for one weather situation.
 * @param {{ x: number, y: number, height: number, buoyancy: number, q: number }} src q in g/s
 * @param {number} x @param {number} y local metres of the receptor
 * @param {{ u10: number, direction: number, stability: import('./gaussian.js').Stability, mix?: number }} met
 * @param {number} [travel] hours of travel the steady plume is followed for (default: no limit)
 */
export function pointConcentration(src, x, y, met, travel = Infinity) {
	if (!(src.q > 0)) return 0;
	const { He, u, above } = effective(src, met);
	if (above) return 0;
	const [ex, ey] = downwind(met.direction);
	const rx = x - src.x;
	const ry = y - src.y;
	const along = rx * ex + ry * ey;
	if (along < 1 || along > Math.min(60000, u * 3600 * travel)) return 0;
	const across = -rx * ey + ry * ex;
	const lid = met.mix === undefined ? undefined : mixingHeight(met);
	return concentration(src.q, along, across, 1.5, He, u, met.stability, lid);
}

/**
 * Rank the sources that could reach a station in one hour.
 * @template {{ x: number, y: number, height: number, buoyancy: number, q: number }} S
 * @param {S[]} sources q in g/s
 * @param {{ x: number, y: number }} station
 * @param {{ u10: number, direction: number, stability: import('./gaussian.js').Stability, mix?: number }} met
 * @param {{ cone?: number, calm?: boolean, travel?: number }} [o] calm: try every direction
 * @returns {(S & { best: number, offset: number, now: number, km: number, bearing: number })[]}
 *   best µg/m³ within the cone, at `offset` degrees from the observed direction (+ clockwise);
 *   `now` at the observed direction; bearing from the station to the source (° from north).
 *   Sources that cannot reach the station are left out; the highest first, ties by smaller offset.
 */
export function traceSources(sources, station, met, { cone = CONE, calm = false, travel = Infinity } = {}) {
	const half = calm ? 180 : cone;
	const out = [];
	for (const s of sources) {
		let best = 0;
		let offset = 0;
		for (let o = -half; o <= half; o += STEP) {
			if (calm && o === 180) continue; // −180 and +180 are the same direction
			const c = pointConcentration(s, station.x, station.y, { ...met, direction: (met.direction + o + 360) % 360 }, travel);
			if (c > best || (c === best && c > 0 && Math.abs(o) < Math.abs(offset))) {
				best = c;
				offset = o;
			}
		}
		if (!(best > 0)) continue;
		const dx = s.x - station.x;
		const dy = s.y - station.y;
		out.push({
			...s,
			best,
			offset,
			now: pointConcentration(s, station.x, station.y, met, travel),
			km: Math.hypot(dx, dy) / 1000,
			bearing: ((Math.atan2(dx, dy) * 180) / Math.PI + 360) % 360
		});
	}
	// Highest first; when two are as high (within rounding), the one that needs the smaller turn of
	// the wind first.
	return out.sort((a, b) => (Math.abs(a.best - b.best) > 1e-9 * Math.max(a.best, b.best) ? b.best - a.best : Math.abs(a.offset) - Math.abs(b.offset)));
}

/** Median of the values that are not null. @param {(number | null)[]} values */
export function median(values) {
	const v = /** @type {number[]} */ (values.filter((x) => x !== null && Number.isFinite(x))).sort((a, b) => a - b);
	if (!v.length) return NaN;
	const m = v.length >> 1;
	return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}
