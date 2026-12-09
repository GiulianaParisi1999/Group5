import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exposure, sample } from './exposure.js';

// A 3×3 field of 100 m cells whose value is the cell's column index (0, 1, 2).
const grid = { nx: 3, ny: 3, dx: 100, x0: 0, y0: 0 };
const field = new Float32Array([0, 1, 2, 0, 1, 2, 0, 1, 2]);

test('sample is exact at cell centres and linear between them', () => {
	assert.equal(sample(field, grid, 150, 150), 1);
	assert.equal(sample(field, grid, 200, 150), 1.5);
	assert.equal(sample(field, grid, -50, 150), 0, 'outside the grid');
	assert.equal(sample(field, grid, /** @type {any} */ (null), 150), 0, 'no coordinate is no value, not the origin');
});

test('exposure counts people and sites at or above the level', () => {
	const r = exposure({
		field,
		grid,
		level: 1,
		squares: [
			{ x: 50, y: 150, total: 100, young: 10, old: 20 }, // c = 0 (edge clamps to 0 outside)
			{ x: 150, y: 150, total: 50, young: 5, old: 5 }, // c = 1
			{ x: 200, y: 150, total: 30, young: 3, old: 6 } // c = 1.5
		],
		sites: [
			{ name: 'A', type: 'school', x: 200, y: 150 },
			{ name: 'B', type: 'school', x: 120, y: 150 },
			{ name: 'C', type: 'hospital', x: 150, y: 150 }
		]
	});
	assert.equal(r.people.total, 180);
	assert.equal(r.people.exposed, 80);
	assert.equal(r.people.exposedYoung, 8);
	assert.equal(r.people.exposedOld, 11);
	assert.deepEqual(r.ranked.map((s) => s.name), ['A', 'C', 'B']);
	assert.deepEqual(r.byType, { school: { all: 2, exposed: 1 }, hospital: { all: 1, exposed: 1 } });
});
