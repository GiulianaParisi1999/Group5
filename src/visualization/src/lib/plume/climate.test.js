import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOW_SUN, buildClimate, combine, pasquill, rose, unitFields } from './climate.js';
import { hourElevation } from './sun.js';

const close = (/** @type {number} */ a, /** @type {number} */ b, rel = 0.01) =>
	assert.ok(Math.abs(a - b) <= rel * Math.abs(b), `${a} is not within ${rel * 100}% of ${b}`);

test('Pasquill: sunny and light wind is unstable, clear night is stable, overcast is neutral', () => {
	assert.equal(pasquill(1.5, 700, 2), 'A');
	assert.equal(pasquill(4, 400, 3), 'C');
	assert.equal(pasquill(7, 200, 5), 'D');
	assert.equal(pasquill(1.5, 0, 1), 'F');
	assert.equal(pasquill(4, 0, 6), 'D');
	assert.equal(pasquill(2.5, 0, 6), 'E');
	assert.equal(pasquill(1, 800, 8), 'D');
	assert.equal(pasquill(3, 0, null), 'D');
});

// Hand-worked two-wind year: 3/4 of the time a west wind (270°), 1/4 an east wind (90°), both
// 5 m/s neutral, one 100 m cold stack. 2 km downwind of it, one wind gives 61.23 µg/m³ per
// 100 g/s (see gaussian.test.js), so per 1 g/s: 0.6123. Expected yearly means:
// 2 km east: 0.75 · 0.6123 = 0.4592; 2 km west: 0.25 · 0.6123 = 0.1531.
test('the yearly mean is the frequency-weighted sum of the per-wind fields', () => {
	const grid = { nx: 41, ny: 3, dx: 100, x0: -2050, y0: -150 };
	const [u] = unitFields(
		[{ x: 0, y: 0, height: 100, buoyancy: 0 }],
		grid,
		[
			[270, 'D', 0.75, 5],
			[90, 'D', 0.25, 5]
		]
	);
	const at = (/** @type {number} */ x) => u[1 * grid.nx + Math.round((x - grid.x0) / grid.dx - 0.5)];
	close(at(2000), 0.4592);
	close(at(-2000), 0.1531);
	const [c] = [combine([u], [100])];
	close(c[1 * grid.nx + Math.round((2000 - grid.x0) / grid.dx - 0.5)], 45.92);
});

test('the climate counts hours per direction and stability, and spreads calms evenly', () => {
	const night = { q: 0, n: 7 };
	const c = buildClimate([
		{ dd: 230, fh: 50, ...night },
		{ dd: 230, fh: 100, ...night },
		{ dd: 0, fh: 0, ...night },
		{ dd: 90, fh: 40, ...night }
	]);
	assert.equal(c.hours, 4);
	assert.equal(c.calm, 1);
	const sw = c.bins.filter(([d]) => d === 230);
	const total = sw.reduce((a, b) => a + b[2], 0);
	close(total, 2 / 4 + 1 / 4 / 36);
	// Harmonic mean of 5 and 10 m/s is 6.67 (both D at night with 7/8 cloud).
	close(/** @type {any} */ (sw.find(([, s]) => s === 'D'))[3], 6.6667, 0.02);
	close(c.bins.reduce((a, b) => a + b[2], 0), 1);
	const r = rose(c.bins, 4);
	// Of four sectors (N, E, S, W), 230° is nearest to west (270°).
	assert.equal(r.indexOf(Math.max(...r)), 3);
});

test('Pasquill at low sun: night classes until the sun is 15° up; the story hour is stable, not C', () => {
	// Tue 24 Jan 2017 07:00–08:00 UTC at KNMI 344: 2 m/s, 6/8 cloud, 6 W/m², sun about −1° mid-hour.
	const e = hourElevation(Date.parse('2017-01-24T07:00Z'));
	assert.ok(e < 0 && e > -3, `${e}`);
	assert.equal(pasquill(2, 6, 6), 'C'); // the old rule: any radiation is daytime
	assert.equal(pasquill(2, 6, 6, e), 'E');
	// 09:00–10:00 UTC, 1 m/s, clear, 158 W/m², sun about 12°: F, not B.
	assert.equal(pasquill(1, 158, 0, hourElevation(Date.parse('2017-01-24T09:00Z'))), 'F');
	assert.equal(pasquill(1, 158, 0, LOW_SUN - 0.1), 'F');
	assert.equal(pasquill(1, 158, 0, LOW_SUN), 'B');
	// A high sun is unchanged, and overcast stays neutral at any elevation.
	assert.equal(pasquill(1.5, 700, 2, 55), 'A');
	assert.equal(pasquill(1.5, 30, 8, 5), 'D');
	// Midsummer noon at Rotterdam: about 61° up.
	assert.ok(hourElevation(Date.parse('2017-06-21T11:00Z')) > 60);
});

test('the climate uses the hour\'s sun when the rows carry a time', () => {
	// The same clear, light-wind hour with a little radiation, at 07:00 UTC on 24 January (sun
	// below the horizon at mid-hour) and at 11:00 UTC on 21 June (sun about 61° up).
	const row = { dd: 270, fh: 15, q: 2, n: 1 };
	const winter = buildClimate([{ ...row, t: Date.parse('2017-01-24T07:00Z') }]);
	const summer = buildClimate([{ ...row, t: Date.parse('2017-06-21T11:00Z') }]);
	assert.equal(winter.stability.F, 1);
	assert.equal(summer.stability.B, 1);
	assert.equal(buildClimate([row]).stability.B, 1); // no time: the old rule
});
