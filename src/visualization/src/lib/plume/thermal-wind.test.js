import { test } from 'node:test';
import assert from 'node:assert/strict';
import { thermalParticles, THERMAL_COLORS } from './thermal-wind.js';

test('a west wind moves particles east and cooler and warmer samples use different colors', () => {
	const samples = [10, 12, 14].map(temperature_c => ({ lon: 4.4, lat: 51.9, temperature_c, direction_deg: 270, speed_m_s: 5 }));
	const { features } = thermalParticles(samples);
	assert.deepEqual(features.map(particles => particles.properties.color), [THERMAL_COLORS.cool, THERMAL_COLORS.neutral, THERMAL_COLORS.warm]);
	const start = features[0].geometry.coordinates[0];
	const later = thermalParticles(samples, 1).features[0].geometry.coordinates[0];
	assert(later[0] > start[0]);
	assert(Math.abs(later[1] - start[1]) < 1e-8);
	assert.equal(thermalParticles([{ ...samples[0], speed_m_s: 0 }]).features.length, 0);
});
