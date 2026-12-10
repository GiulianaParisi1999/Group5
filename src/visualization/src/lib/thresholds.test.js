import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assess, latestRecent } from './thresholds.js';

test('latestRecent takes the newest value from 2020 on', () => {
	assert.deepEqual(latestRecent({ '2019': 5, '2023': 7, '2024': null }), { tonnes: 7, year: '2023' });
	assert.equal(latestRecent({ '1995': 2189 }), null);
	assert.equal(latestRecent(undefined), null);
});

test('a gas over its threshold is "above"', () => {
	const a = assess({ co2_t: { '2024': 261_600 }, nox_t: { '2024': 130.9 } });
	assert.equal(a.level, 'above');
	assert.equal(a.readings.length, 2);
});

test('80 to 100 % of a threshold is "near"', () => {
	assert.equal(assess({ nox_t: { '2024': 80 } }).level, 'near');
	assert.equal(assess({ co2_t: { '2024': 100_000 } }).level, 'near');
	assert.equal(assess({ nox_t: { '2024': 79.9 } }).level, null);
});

test('old reports above the threshold do not count', () => {
	assert.equal(assess({ nox_t: { '1995': 2189 }, co2_t: { '2024': 23 } }).level, null);
});
