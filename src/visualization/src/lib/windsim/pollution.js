// What the live street-level solver carries as pollution (ticket 03): the regional industrial
// plume entering through the upwind side, and NOx from traffic on the source street.
//
// ASSUMPTIONS, NOT MEASUREMENTS:
// - Regional inflow: the Gaussian screening model of /plume (industrial stacks only), for the
//   same wind, in neutral air (class D), averaged along the tile's upwind sides. No traffic,
//   shipping or background beyond it, so the absolute level is too low.
// - Traffic: TRAFFIC below. The count is a guess for a busy city street, not a Rotterdam count;
//   the emission factor is an order of magnitude for Dutch city traffic in 2024 (the official
//   SRM factors are in TNO 2024 R11049). Replace both when real numbers are at hand.

import { concentration, effective, downwind, kgPerYearToGPerS } from '../plume/gaussian.js';
import { toLocal } from '../plume/regional.js';

export const TRAFFIC = {
	vehiclesPerDay: 10000,
	/** NOx, g per vehicle-km, fleet mix of about 95% light (≈0.2) and 5% heavy (≈2) in city traffic */
	noxGPerKm: 0.29,
	note: 'Assumed: 10,000 vehicles a day, NOx 0.29 g/km (about 95% light vehicles at 0.2 g/km, 5% heavy at 2 g/km, city traffic). Order of magnitude only; the official Dutch factors are in TNO 2024 R11049 (SRM emission factors).'
};

/** Traffic NOx along the street, µg/s per metre. @param {number} vehiclesPerDay @param {number} gPerKm */
export const trafficPerMetre = (vehiclesPerDay, gPerKm) => (vehiclesPerDay * gPerKm * 1e6) / 1000 / 86400;

/**
 * A line source on the solver grid: µg/s per cell, [z][y][x], all in the lowest layer.
 * @param {{ nx: number, ny: number, nz: number, dx: number }} grid the solver's grid
 * @param {[number, number][]} line local metres
 * @param {number} perMetre µg/s per metre of line
 */
export function lineSource(grid, line, perMetre) {
	const { nx, ny, nz, dx } = grid;
	const rate = new Float32Array(nx * ny * nz);
	for (let s = 0; s + 1 < line.length; s++) {
		const [ax, ay] = line[s];
		const [bx, by] = line[s + 1];
		const len = Math.hypot(bx - ax, by - ay);
		const n = Math.max(1, Math.ceil(len)); // pieces of at most 1 m
		for (let k = 0; k < n; k++) {
			const t = (k + 0.5) / n;
			const i = Math.floor((ax + (bx - ax) * t) / dx);
			const j = Math.floor((ay + (by - ay) * t) / dx);
			if (i < 0 || j < 0 || i >= nx || j >= ny) continue;
			rate[j * nx + i] += (perMetre * len) / n;
		}
	}
	return rate;
}

/**
 * The regional plume entering the tile: µg/m³ at each solver layer centre and at the top,
 * averaged over points along the sides the wind blows in through.
 * @param {object} o
 * @param {any} o.regional the plume-regional dataset (loadRegional)
 * @param {string} o.pollutant
 * @param {(sector: string) => boolean} [o.sectorOn]
 * @param {{ lon: number, lat: number }} o.origin the tile's south-west corner
 * @param {{ nx: number, ny: number, nz: number, dx: number, dz: number }} o.grid the solver's grid
 * @param {number} o.direction degrees the wind comes from
 * @param {number} o.u10 m/s
 * @param {import('../plume/gaussian.js').Stability} [o.stability]
 * @returns {{ layers: number[], top: number, max: number }}
 */
export function regionalInflow({ regional, pollutant, sectorOn = () => true, origin, grid, direction, u10, stability = 'D' }) {
	const W = grid.nx * grid.dx;
	const H = grid.ny * grid.dx;
	const [ex, ey] = downwind(direction);
	// Sample points on the upwind sides, in the regional dataset's local metres.
	const [ox, oy] = toLocal(regional.origin, origin.lon, origin.lat);
	/** @type {[number, number][]} */
	const pts = [];
	const N = 24;
	const sides = [
		{ inward: [1, 0], a: [0, 0], b: [0, H] },
		{ inward: [-1, 0], a: [W, 0], b: [W, H] },
		{ inward: [0, 1], a: [0, 0], b: [W, 0] },
		{ inward: [0, -1], a: [0, H], b: [W, H] }
	];
	for (const s of sides) {
		const weight = s.inward[0] * ex + s.inward[1] * ey;
		if (weight <= 0.02) continue;
		// Points in proportion to how much air comes in through this side.
		const n = Math.max(2, Math.round(N * weight));
		for (let k = 0; k < n; k++) {
			const t = (k + 0.5) / n;
			pts.push([ox + s.a[0] + (s.b[0] - s.a[0]) * t, oy + s.a[1] + (s.b[1] - s.a[1]) * t]);
		}
	}
	const heights = [...Array.from({ length: grid.nz }, (_, k) => (k + 0.5) * grid.dz), grid.nz * grid.dz];
	const sum = heights.map(() => 0);
	let max = 0;
	const met = { u10, stability };
	for (const src of regional.sources) {
		const q = kgPerYearToGPerS(src.emissions[pollutant] ?? 0);
		if (!(q > 0) || !sectorOn(src.sector)) continue;
		const { He, u } = effective(src, met);
		for (const [px, py] of pts) {
			const rx = px - src.x;
			const ry = py - src.y;
			const along = rx * ex + ry * ey;
			const across = -rx * ey + ry * ex;
			heights.forEach((z, k) => {
				const c = concentration(q, along, across, z, He, u, stability);
				sum[k] += c;
				if (k === 0) max = Math.max(max, c);
			});
		}
	}
	const mean = sum.map((s) => (pts.length ? s / pts.length : 0));
	return { layers: mean.slice(0, grid.nz), top: mean[grid.nz], max };
}
