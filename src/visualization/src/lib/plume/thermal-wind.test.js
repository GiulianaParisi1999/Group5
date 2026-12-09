import { test } from 'node:test';
import assert from 'node:assert/strict';
import { thermalArrows, THERMAL_COLORS } from './thermal-wind.js';

test('a west wind points east and cooler and warmer samples use different colors', () => {
	const samples = [10, 12, 14].map(temperature_c => ({ lon: 4.4, lat: 51.9, temperature_c, direction_deg: 270, speed_m_s: 5 }));
	const { features } = thermalArrows(samples);
	assert.deepEqual(features.map(arrow => arrow.properties.color), [THERMAL_COLORS.cool, THERMAL_COLORS.neutral, THERMAL_COLORS.warm]);
	const [tail, tip] = features[0].geometry.coordinates[0];
	assert(tip[0] > tail[0]);
	assert(Math.abs(tip[1] - tail[1]) < 1e-8);
	assert.equal(thermalArrows([{ ...samples[0], speed_m_s: 0 }]).features.length, 0);
});
