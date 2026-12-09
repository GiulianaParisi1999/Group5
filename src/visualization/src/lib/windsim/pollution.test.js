import { test } from 'node:test';
import assert from 'node:assert/strict';
import { trafficPerMetre, lineSource, regionalInflow } from './pollution.js';
import { concentration, effective, kgPerYearToGPerS } from '../plume/gaussian.js';
import { toLngLat } from '../plume/regional.js';

test('traffic: 10,000 vehicles a day at 0.29 g/km is 33.6 µg/s per metre', () => {
	// 10,000 × 0.29 g/km = 2,900 g per km per day = 2.9 g/m/day = 33.56 µg/m/s.
	assert.ok(Math.abs(trafficPerMetre(10000, 0.29) - 33.56) < 0.01);
});

test('line source: the cells add up to the line length times the rate', () => {
	const grid = { nx: 20, ny: 20, nz: 4, dx: 5 };
	const rate = lineSource(grid, [[2, 2], [62, 82], [90, 82]], 10);
	const total = rate.reduce((a, b) => a + b, 0);
	assert.ok(Math.abs(total - (100 + 28) * 10) < 1e-3);
	// All in the lowest layer, and in the cells the line crosses.
	assert.equal(rate.subarray(grid.nx * grid.ny).reduce((a, b) => a + b, 0), 0);
	assert.ok(rate[0] > 0 && rate[16 * 20 + 17] > 0 && rate[19 * 20 + 19] === 0);
});

test('line source: a line leaving the grid keeps only the part inside', () => {
	const rate = lineSource({ nx: 10, ny: 10, nz: 1, dx: 5 }, [[25, 25], [75, 25]], 1);
	assert.ok(Math.abs(rate.reduce((a, b) => a + b, 0) - 25) < 1e-3);
});

test('regional inflow: one stack straight upwind gives the plume centreline at each height', () => {
	const origin = { lon: 4.3, lat: 51.9 };
	// A 100 m tile whose west side is 2 km east of a stack; wind from the west.
	const tile = toLngLat(origin, 2000, -50);
	const src = { x: 0, y: 0, height: 100, buoyancy: 0, sector: 'energy', emissions: { NOx: 1e6 } };
	const grid = { nx: 20, ny: 20, nz: 4, dx: 5, dz: 5 };
	const r = regionalInflow({ regional: { origin, sources: [src] }, pollutant: 'NOx', origin: { lon: tile[0], lat: tile[1] }, grid, direction: 270, u10: 5 });
	const q = kgPerYearToGPerS(1e6);
	const { He, u } = effective(src, { u10: 5, stability: 'D' });
	// Mean over the west side, 24 points across ±50 m.
	let want = 0;
	for (let k = 0; k < 24; k++) want += concentration(q, 2000, -50 + ((k + 0.5) / 24) * 100, 2.5, He, u, 'D') / 24;
	assert.ok(Math.abs(r.layers[0] - want) < 1e-9);
	assert.ok(r.layers[0] > 10, `${r.layers[0]}`);
	assert.equal(r.layers.length, 4);
	// The top value is the same mean at 20 m (4 layers of 5 m).
	let top = 0;
	for (let k = 0; k < 24; k++) top += concentration(q, 2000, -50 + ((k + 0.5) / 24) * 100, 20, He, u, 'D') / 24;
	assert.ok(Math.abs(r.top - top) < 1e-9);
	// The same stack downwind of the tile gives nothing; a switched-off sector neither.
	assert.equal(regionalInflow({ regional: { origin, sources: [src] }, pollutant: 'NOx', origin: { lon: tile[0], lat: tile[1] }, grid, direction: 90, u10: 5 }).layers[0], 0);
	assert.equal(regionalInflow({ regional: { origin, sources: [src] }, pollutant: 'NOx', sectorOn: () => false, origin: { lon: tile[0], lat: tile[1] }, grid, direction: 270, u10: 5 }).layers[0], 0);
});
