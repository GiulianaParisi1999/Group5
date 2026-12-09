// Gaussian plume screening model for point sources (stacks).
//
// SCREENING ONLY. Steady state, flat terrain, one wind for the whole region, no chemistry
// (NOx is reported as emitted, not as NO2), no deposition, no buildings. It answers "where do
// this stack's emissions go in this wind, roughly", not "what is the air quality here".
//
// Concentration at receptor height z, a distance x downwind and y crosswind of a stack with
// effective height He (stack height + plume rise), with reflection at the ground:
//
//   C = Q / (2π u σy σz) · exp(−y² / 2σy²) · [exp(−(z−He)² / 2σz²) + exp(−(z+He)² / 2σz²)]
//
// Once the plume fills the mixing layer (σz > 1.6 L), it is taken as mixed evenly over L:
//
//   C = Q / (√(2π) u σy L) · exp(−y² / 2σy²)
//
// σy and σz are the Briggs urban curves (McElroy–Pooler), since the area is city and port.
// Plume rise is Briggs' final rise from the buoyancy flux.
//
// Observed lid (`met.mix`, e.g. a smog episode with the hour's reanalysis mixing height): the
// mixing height L is that value, at least URBAN_MIN_MIX. A plume that rises above L penetrates
// the inversion and does not reach the ground that hour; one below it is trapped, reflected at
// the ground and at the lid (image sources ±2nL) until it is well mixed. Without `met.mix` the
// per-class default L applies as before and the effective height is capped at it.

const G = 9.81;

/** @typedef {'A' | 'B' | 'C' | 'D' | 'E' | 'F'} Stability */

/**
 * Per stability class (Pasquill): wind profile exponent (urban, as in US EPA ISC), mixing
 * height in metres (rough defaults for the Dutch coast), and potential temperature gradient
 * for stable rise (K/m).
 * @type {Record<Stability, { p: number, mix: number, dthdz: number, label: string }>}
 */
export const STABILITY = {
	A: { p: 0.15, mix: 1500, dthdz: 0, label: 'A · very unstable (sunny, light wind)' },
	B: { p: 0.15, mix: 1300, dthdz: 0, label: 'B · unstable' },
	C: { p: 0.2, mix: 1000, dthdz: 0, label: 'C · slightly unstable' },
	D: { p: 0.25, mix: 800, dthdz: 0, label: 'D · neutral (overcast or windy)' },
	E: { p: 0.3, mix: 400, dthdz: 0.02, label: 'E · slightly stable (night)' },
	F: { p: 0.3, mix: 200, dthdz: 0.035, label: 'F · stable (clear night, light wind)' }
};

/**
 * Briggs urban dispersion coefficients (m) at x metres downwind.
 * @param {Stability} s @param {number} x
 * @returns {[number, number]} σy, σz
 */
export function sigmas(s, x) {
	switch (s) {
		case 'A':
		case 'B':
			return [0.32 * x * (1 + 0.0004 * x) ** -0.5, 0.24 * x * (1 + 0.001 * x) ** 0.5];
		case 'C':
			return [0.22 * x * (1 + 0.0004 * x) ** -0.5, 0.2 * x];
		case 'D':
			return [0.16 * x * (1 + 0.0004 * x) ** -0.5, 0.14 * x * (1 + 0.0003 * x) ** -0.5];
		default:
			return [0.11 * x * (1 + 0.0004 * x) ** -0.5, 0.08 * x * (1 + 0.0015 * x) ** -0.5];
	}
}

/**
 * Wind speed at height z from the speed at 10 m.
 * @param {number} u10 @param {number} z @param {Stability} s
 */
export function windAt(u10, z, s) {
	return Math.max(u10, 0.5) * (Math.max(z, 10) / 10) ** STABILITY[s].p;
}

/**
 * Briggs final plume rise (m).
 * @param {number} F buoyancy flux, m⁴/s³ (0 for a cold release)
 * @param {number} u wind speed at stack height, m/s
 * @param {Stability} s
 */
export function plumeRise(F, u, s) {
	if (F <= 0) return 0;
	const dthdz = STABILITY[s].dthdz;
	if (dthdz > 0) {
		const ss = (G / 293) * dthdz;
		return 2.6 * (F / (u * ss)) ** (1 / 3);
	}
	return F < 55 ? (21.425 * F ** 0.75) / u : (38.71 * F ** 0.6) / u;
}

/**
 * Lowest mixing height taken over the city, m. Reanalysis cells (ERA5, ~30 km) report a few tens
 * of metres on calm clear nights; the city's heat and roughness keep a mixed layer of about
 * 100–300 m over the built-up area, so an observed lid is not taken below this.
 */
export const URBAN_MIN_MIX = 100;

/**
 * Mixing height for a weather situation: the observed lid if given, else the class default.
 * @param {{ stability: Stability, mix?: number }} met
 */
export const mixingHeight = (met) => (met.mix === undefined ? STABILITY[met.stability].mix : Math.max(met.mix, URBAN_MIN_MIX));

/**
 * Effective height and transport wind of a source for one weather situation. With an observed
 * lid (`met.mix`), `above` says the plume penetrates it and does not reach the ground.
 * @param {{ height: number, buoyancy: number }} src
 * @param {{ u10: number, stability: Stability, mix?: number }} met
 * @returns {{ He: number, u: number, above: boolean }}
 */
export function effective(src, met) {
	const u = windAt(met.u10, src.height, met.stability);
	const rise = src.height + plumeRise(src.buoyancy, u, met.stability);
	const L = mixingHeight(met);
	return { He: Math.min(rise, L), u, above: met.mix !== undefined && rise > L };
}

/**
 * Concentration (µg/m³) at a receptor x m downwind and y m crosswind, height z.
 * @param {number} q emission, g/s
 * @param {number} x @param {number} y @param {number} z
 * @param {number} He effective height, m
 * @param {number} u transport wind, m/s
 * @param {Stability} s
 * @param {number} [lid] observed mixing height, m: adds reflections at the lid. Omitted: the
 *   class default, with reflection at the ground only until the plume is well mixed.
 */
export function concentration(q, x, y, z, He, u, s, lid) {
	if (x < 1) return 0;
	const [sy, sz] = sigmas(s, x);
	const lateral = Math.exp((-y * y) / (2 * sy * sy));
	if (lateral < 1e-9) return 0;
	const L = lid ?? STABILITY[s].mix;
	let c;
	if (sz > 1.6 * L) {
		c = (q / (Math.sqrt(2 * Math.PI) * u * sy * L)) * lateral;
	} else {
		const g = (/** @type {number} */ d) => Math.exp(-(d * d) / (2 * sz * sz));
		let vert = 0;
		const n = lid === undefined ? 0 : 2;
		for (let k = -n; k <= n; k++) vert += g(z - He + 2 * k * L) + g(z + He + 2 * k * L);
		c = (q / (2 * Math.PI * u * sy * sz)) * lateral * vert;
	}
	return c * 1e6;
}

/** kg per year → g per second. @param {number} kgPerYear */
export const kgPerYearToGPerS = (kgPerYear) => (kgPerYear * 1000) / (365.25 * 24 * 3600);

/**
 * Where the wind blows towards, as a unit vector (east, north), for a direction the wind
 * comes from in degrees clockwise from north.
 * @param {number} deg
 * @returns {[number, number]}
 */
export function downwind(deg) {
	const r = (deg * Math.PI) / 180;
	return [-Math.sin(r), -Math.cos(r)];
}

/**
 * Ground-level concentration on a regular grid from many sources.
 * @param {object} o
 * @param {{ x: number, y: number, height: number, buoyancy: number, q: number, group?: number }[]} o.sources
 *   local metres, q in g/s; `group` (optional) picks the output layer, e.g. a sector
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} o.grid cell centres at x0 + (i + 0.5)·dx
 * @param {{ u10: number, direction: number, stability: Stability, mix?: number }} o.met `mix`: observed lid, m
 * @param {number} [o.z] receptor height, m (default 1.5)
 * @param {number} [o.groups] number of output layers (default 1)
 * @param {number} [o.travel] hours of travel a steady plume is followed for: limits the reach in
 *   light winds, where a steady plume over 60 km would take a day (default: no limit)
 * @returns {Float32Array[]} one nx·ny field per group, µg/m³, row-major from the south-west
 */
export function gridConcentration({ sources, grid, met, z = 1.5, groups = 1, travel = Infinity }) {
	const { nx, ny, dx, x0, y0 } = grid;
	const out = Array.from({ length: groups }, () => new Float32Array(nx * ny));
	const [ex, ey] = downwind(met.direction);
	const lid = met.mix === undefined ? undefined : mixingHeight(met);
	for (const src of sources) {
		if (!(src.q > 0)) continue;
		const { He, u, above } = effective(src, met);
		if (above) continue;
		const maxReach = Math.min(60000, u * 3600 * travel);
		const field = out[src.group ?? 0];
		for (let j = 0; j < ny; j++) {
			const ry = y0 + (j + 0.5) * dx - src.y;
			for (let i = 0; i < nx; i++) {
				const rx = x0 + (i + 0.5) * dx - src.x;
				const along = rx * ex + ry * ey;
				if (along < 1 || along > maxReach) continue;
				const across = -rx * ey + ry * ex;
				// Beyond 4σy the contribution is below exp(−8): skip the exponentials.
				if (Math.abs(across) > 4 * sigmas(met.stability, along)[0] + dx) continue;
				field[j * nx + i] += concentration(src.q, along, across, z, He, u, met.stability, lid);
			}
		}
	}
	return out;
}
