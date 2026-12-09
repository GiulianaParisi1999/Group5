// Run with: npm test (node --test). Geometry worked out by hand: the station is at the origin,
// sources sit 2 km away at chosen bearings, and the wind comes from the west (270°).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { median, pointConcentration, traceSources } from './trace.js';
import { concentration, windAt } from './gaussian.js';

const station = { x: 0, y: 0 };
const met = { u10: 3, direction: 270, stability: /** @type {const} */ ('D'), mix: 400 };
/** A cold 20 m source 2 km from the station at a bearing (° from north). @param {number} bearing */
const at = (bearing) => {
	const r = (bearing * Math.PI) / 180;
	return { x: 2000 * Math.sin(r), y: 2000 * Math.cos(r), height: 20, buoyancy: 0, q: 10 };
};

test('a source straight upwind gives the plain centreline value at the station', () => {
	// West wind, source 2 km west: along = 2000 m, across = 0. u at 20 m = 3 · 2^0.25.
	const c = pointConcentration(at(270), 0, 0, met);
	assert.ok(Math.abs(c - concentration(10, 2000, 0, 1.5, 20, windAt(3, 20, 'D'), 'D', 400)) < 1e-9);
	assert.equal(pointConcentration(at(90), 0, 0, met), 0); // downwind of the station
});

test('tracing ranks the upwind source first with offset 0, and finds one 40° off at +40', () => {
	const up = { ...at(270), name: 'upwind' };
	const off = { ...at(310), name: 'forty off' }; // north-west: wind from 310° would carry it here
	const down = { ...at(90), name: 'downwind' };
	const r = traceSources([off, down, up], station, met);
	assert.deepEqual(
		r.map((s) => s.name),
		['upwind', 'forty off']
	);
	assert.equal(r[0].offset, 0);
	assert.equal(r[1].offset, 40);
	assert.equal(r[1].now < r[1].best, true);
	assert.ok(Math.abs(r[1].km - 2) < 1e-9);
	assert.ok(Math.abs(r[1].bearing - 310) < 1e-9);
	// With a 30° cone the source 40° off is not reached on its centreline: the best is at the
	// cone's edge (+30°), where the station is 2000·sin 10° = 347 m off the plume axis, lower.
	const narrow = traceSources([off], station, met, { cone: 30 });
	assert.equal(narrow[0].offset, 30);
	assert.ok(narrow[0].best < 0.5 * r[1].best);
});

test('calm hours try every direction, so a downwind source can be found', () => {
	const r = traceSources([{ ...at(90), name: 'east' }], station, met, { calm: true });
	assert.equal(r.length, 1);
	assert.equal(Math.abs(r[0].offset), 180 - 0); // wind from 90° = 270° + 180°
});

test('a plume above the lid adds nothing', () => {
	const tall = { ...at(270), height: 450 }; // above the 400 m lid
	assert.equal(pointConcentration(tall, 0, 0, met), 0);
	assert.equal(traceSources([tall], station, met).length, 0);
});

test('median skips missing hours', () => {
	assert.equal(median([3, null, 1, 2]), 2);
	assert.equal(median([4, 1, 3, 2]), 2.5);
	assert.ok(Number.isNaN(median([null])));
});
