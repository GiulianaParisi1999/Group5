import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weatherTextures } from '../weather-field.js';

test('packs east and north winds in north-first texture rows', () => {
	const samples = [
		{ lon: 4, lat: 51, speed_m_s: 2, direction_deg: 180, temperature_c: 10 },
		{ lon: 5, lat: 51, speed_m_s: 2, direction_deg: 180, temperature_c: 11 },
		{ lon: 4, lat: 52, speed_m_s: 3, direction_deg: 270, temperature_c: 12 },
		{ lon: 5, lat: 52, speed_m_s: 3, direction_deg: 270, temperature_c: 14 }
	];
	const { wind, temperature, bounds } = weatherTextures(samples, 11.5);
	assert.deepEqual([...wind.data].map(value => Math.round(value) || 0), [3, 0, 3, 0, 0, 2, 0, 2]);
	assert.deepEqual([...temperature.data], [.5, 2.5, -1.5, -.5]);
	assert.deepEqual(bounds, [3.5, 50.5, 5.5, 52.5]);
	assert.equal(weatherTextures(samples.slice(1), 11.5), null);
});
