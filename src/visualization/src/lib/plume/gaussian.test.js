// Run with: npm test (node --test). Expected values are worked out by hand from the formulas
// in gaussian.js (see the comments), not from the code under test.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { concentration, effective, gridConcentration, kgPerYearToGPerS, plumeRise, sigmas, windAt } from './gaussian.js';

const close = (/** @type {number} */ a, /** @type {number} */ b, rel = 0.01) =>
	assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} is not within ${rel * 100}% of ${b}`);

// 100 g/s from a 100 m cold stack, 5 m/s at 10 m, neutral (D), 2 km downwind at 1.5 m:
// u(100 m) = 5 · 10^0.25 = 8.8914 m/s; σy = 0.16·2000/√1.8 = 238.51 m; σz = 0.14·2000/√1.6 = 221.36 m;
// C = 100 / (2π · 8.8914 · 238.51 · 221.36) · [e^(−98.5²/2σz²) + e^(−101.5²/2σz²)] · 10⁶ = 61.23 µg/m³.
test('centreline ground concentration matches the hand calculation', () => {
	const { He, u } = effective({ height: 100, buoyancy: 0 }, { u10: 5, stability: 'D' });
	close(u, 8.8914);
	assert.equal(He, 100);
	const [sy, sz] = sigmas('D', 2000);
	close(sy, 238.51);
	close(sz, 221.36);
	close(concentration(100, 2000, 0, 1.5, He, u, 'D'), 61.23);
});

test('crosswind offset follows the Gaussian: 300 m off-axis is 27.76 µg/m³', () => {
	close(concentration(100, 2000, 300, 1.5, 100, windAt(5, 100, 'D'), 'D'), 27.76);
});

test('Briggs rise for F = 100 m⁴/s³ in 8.89 m/s neutral wind is 38.71·100^0.6/u = 69.0 m', () => {
	close(plumeRise(100, 8.8914, 'D'), 69.0);
});

test('nothing upwind, and a higher stack gives a lower nearby peak', () => {
	assert.equal(concentration(100, -500, 0, 1.5, 100, 8.9, 'D'), 0);
	assert.ok(concentration(100, 1000, 0, 1.5, 200, 8.9, 'D') < concentration(100, 1000, 0, 1.5, 50, 8.9, 'D'));
});

test('kg/year to g/s: 1,000 t/year is 31.69 g/s', () => {
	close(kgPerYearToGPerS(1e6), 31.69);
});

test('the grid puts the plume downwind: a west wind (270°) carries it east', () => {
	const grid = { nx: 41, ny: 41, dx: 250, x0: -5125, y0: -5125 };
	const [field] = gridConcentration({
		sources: [{ x: 0, y: 0, height: 50, buoyancy: 0, q: 10 }],
		grid,
		met: { u10: 5, direction: 270, stability: 'D' }
	});
	const at = (/** @type {number} */ x, /** @type {number} */ y) => field[Math.floor((y - grid.y0) / grid.dx) * grid.nx + Math.floor((x - grid.x0) / grid.dx)];
	assert.ok(at(3000, 0) > 0, 'east of the stack');
	assert.equal(at(-3000, 0), 0, 'west of the stack');
	assert.ok(at(3000, 0) > at(3000, 1500), 'peak on the centreline');
});

// Observed lid. 100 g/s, 3 m/s, D, 20 km downwind: σy = 0.16·20000/√9 = 1066.67 m and
// σz = 0.14·20000/√7 = 1058.3 m, well past 1.6 L, so the plume is mixed evenly under the lid:
// C = 100 / (√(2π) · 3 · 1066.67 · 100) · 10⁶ = 124.67 µg/m³ under a 100 m lid, half under 200 m.
test('a lower lid traps the well-mixed plume in less air: C = Q / (√(2π) u σy L)', () => {
	close(concentration(100, 20000, 0, 1.5, 50, 3, 'D', 100), 124.67);
	close(concentration(100, 20000, 0, 1.5, 50, 3, 'D', 200), 124.67 / 2);
});

test('lid reflections add to the ground-only formula before the plume is well mixed', () => {
	const ground = concentration(100, 1500, 0, 1.5, 60, 3, 'D');
	const lid = concentration(100, 1500, 0, 1.5, 60, 3, 'D', 150);
	assert.ok(lid > ground, `${lid} should exceed ${ground}`);
});

test('a plume above the observed lid does not reach the ground; the lid has an urban floor', () => {
	const grid = { nx: 40, ny: 3, dx: 500, x0: 0, y0: -750 };
	const stack = { x: 0, y: 0, height: 150, buoyancy: 0, q: 100 };
	const met = { u10: 3, direction: 270, stability: /** @type {const} */ ('D') };
	const sum = (/** @type {Float32Array} */ f) => f.reduce((a, b) => a + b, 0);
	assert.equal(sum(gridConcentration({ sources: [stack], grid, met: { ...met, mix: 120 } })[0]), 0);
	assert.ok(sum(gridConcentration({ sources: [stack], grid, met: { ...met, mix: 400 } })[0]) > 0);
	assert.equal(effective({ height: 20, buoyancy: 0 }, { ...met, mix: 15 }).He, 20);
	assert.equal(effective({ height: 300, buoyancy: 0 }, { ...met, mix: 15 }).above, true);
	const low = { ...stack, height: 20 };
	const a = sum(gridConcentration({ sources: [low], grid, met: { ...met, mix: 15 } })[0]);
	const b = sum(gridConcentration({ sources: [low], grid, met: { ...met, mix: 100 } })[0]);
	close(a, b, 1e-6);
});

test('travel limits the reach of a steady plume in light wind', () => {
	const grid = { nx: 60, ny: 1, dx: 1000, x0: 0, y0: -500 };
	const stack = { x: 0, y: 0, height: 10, buoyancy: 0, q: 100 };
	const met = { u10: 1, direction: 270, stability: /** @type {const} */ ('D'), mix: 300 };
	const f = gridConcentration({ sources: [stack], grid, met, travel: 2 })[0];
	// u at 10 m is 1 m/s: 2 h of travel is 7.2 km.
	assert.ok(f[5] > 0);
	assert.equal(f[9], 0);
});
