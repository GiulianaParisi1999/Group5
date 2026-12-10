// Run with: npm test (node --test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { forecastEpisode, forecastUrl } from './forecast.js';
import { isStagnant } from './episode.js';

const replay = { stations: [{ id: 'NL01484', x: 0, y: 0 }] };
const answer = {
	hourly: {
		time: ['2026-12-10T00:00', '2026-12-10T01:00', '2026-12-10T12:00'],
		wind_speed_10m: [0.2, 6, 3],
		wind_direction_10m: [null, 250, 80],
		shortwave_radiation: [0, 0, 650],
		cloud_cover: [0, 100, 30],
		boundary_layer_height: [80, null, 900]
	}
};

test('an Open-Meteo answer becomes episode hours', () => {
	const e = forecastEpisode(answer, replay, '2026-12-10T00:00Z');
	assert.equal(e.forecast, true);
	assert.deepEqual(e.stations, replay.stations);
	assert.deepEqual(e.measured, {});
	assert.match(e.attribution[0].name, /Open-Meteo/);
	const [a, b, c] = e.hours;
	// Calm clear night: wind raised to 0.5, no direction yet (90 by default), class F, lid 80.
	assert.deepEqual(a, {
		k: 0,
		t: '2026-12-10T00:00Z',
		direction: 90,
		u10: 0.5,
		stability: 'F',
		mix: 80,
		calm: true
	});
	// Overcast (100% = 8 octas) gives D; a missing lid keeps the last one.
	assert.deepEqual(b, {
		k: 1,
		t: '2026-12-10T01:00Z',
		direction: 250,
		u10: 6,
		stability: 'D',
		mix: 80,
		calm: false
	});
	// Strong sun (650 W/m²), 30% cloud (2 octas), 3 m/s: class B.
	assert.equal(c.stability, 'B');
	assert.equal(c.mix, 900);
	// The calm night under an 80 m lid is stagnant (lid raised to the 100 m urban floor).
	assert.equal(isStagnant(a), true);
	assert.equal(isStagnant(c), false);
});

test('an empty answer is refused', () => {
	assert.throws(
		() => forecastEpisode({ hourly: { time: [] } }, replay),
		/empty/
	);
});

test('the request asks for what the hours need, from now on', () => {
	const u = new URL(forecastUrl());
	assert.equal(u.searchParams.get('past_hours'), '0');
	assert.equal(u.searchParams.get('wind_speed_unit'), 'ms');
	for (const v of [
		'wind_speed_10m',
		'wind_direction_10m',
		'shortwave_radiation',
		'cloud_cover',
		'boundary_layer_height'
	])
		assert.ok(u.searchParams.get('hourly')?.includes(v));
});

test('a forecast hour at low sun keeps the night class (climate.js LOW_SUN)', () => {
	// 10 Dec, 08:00–09:00 UTC (time stamp 09:00): the sun is a few degrees up, 40 W/m², clear, 1 m/s.
	const e = forecastEpisode(
		{ hourly: { time: ['2026-12-10T09:00'], wind_speed_10m: [1], wind_direction_10m: [90], shortwave_radiation: [40], cloud_cover: [0], boundary_layer_height: [60] } },
		replay
	);
	assert.equal(e.hours[0].stability, 'F');
});
