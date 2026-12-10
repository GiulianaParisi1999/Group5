import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stabilityClass, topCutoff } from '../../scripts/nox-areas.js';

test('the cutoff keeps the top share of the cells above zero', () => {
	const values = [0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
	assert.equal(topCutoff(values, 0.1), 10);
	assert.equal(topCutoff(values, 0.5), 6);
	assert.equal(topCutoff([0, 0], 0.1), Infinity);
});

test('stability follows sun, wind and cloud', () => {
	assert.equal(stabilityClass(1, 10, 700), 'A'); // sunny, light wind
	assert.equal(stabilityClass(8, 10, 700), 'C'); // sunny, strong wind
	assert.equal(stabilityClass(4, 95, 0), 'D'); // overcast
	assert.equal(stabilityClass(1, 10, 0), 'F'); // clear night, light wind
	assert.equal(stabilityClass(4, 60, 0), 'D'); // cloudy night, moderate wind
});
