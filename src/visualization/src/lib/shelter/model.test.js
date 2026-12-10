import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACH_OPEN, fireProfile, indoor, leakiness, metAt, outdoor, shelterAch, summarise, STEP_MIN } from './model.js';

const MET = [
	{ t: '2023-05-13T16:00:00Z', direction: 0, u10: 3, cloud: 4, radiation: 0, mix: 300 },
	{ t: '2023-05-13T17:00:00Z', direction: 0, u10: 3, cloud: 4, radiation: 0, mix: 300 },
	{ t: '2023-05-13T18:00:00Z', direction: 0, u10: 3, cloud: 4, radiation: 0, mix: 300 },
	{ t: '2023-05-13T19:00:00Z', direction: 0, u10: 3, cloud: 4, radiation: 0, mix: 300 }
];
const START = Date.parse('2023-05-13T16:30:00Z');

test('older homes leak more than new ones; care buildings keep their ventilation', () => {
	assert.ok(leakiness(1930).ach > leakiness(1985).ach);
	assert.ok(leakiness(1985).ach > leakiness(2015).ach);
	assert.equal(shelterAch(2015, 1 << 2), 2);
	assert.equal(shelterAch(2015, 1), leakiness(2015).ach);
});

test('the fire ramps up, burns, and dies down', () => {
	assert.equal(fireProfile(-5), 0);
	assert.equal(fireProfile(15), 0.5);
	assert.equal(fireProfile(120), 1);
	assert.equal(fireProfile(600), 0);
});

test('wind direction interpolates the short way round north', () => {
	const m = metAt(
		[
			{ t: '2023-05-13T16:00:00Z', direction: 350, u10: 2, cloud: 4, radiation: 0, mix: 200 },
			{ t: '2023-05-13T17:00:00Z', direction: 10, u10: 2, cloud: 4, radiation: 0, mix: 200 }
		],
		Date.parse('2023-05-13T17:00:00Z')
	);
	assert.ok(Math.abs(m.direction) < 1e-9 || Math.abs(m.direction - 360) < 1e-9);
});

test('a north wind sends smoke south, not north, and not beyond what the wind has carried', () => {
	const points = { x: [0, 0, 0], y: [-1000, 1000, -30000] };
	const steps = 12; // one hour
	const { out } = outdoor({ points, met: MET, start: START, steps });
	const last = (/** @type {number} */ i) => out[(steps - 1) * 3 + i];
	assert.ok(last(0) > 0, 'south of the fire gets smoke');
	assert.equal(last(1), 0, 'north of the fire stays clear');
	assert.equal(last(2), 0, '30 km south is out of reach after an hour');
});

test('indoors lags outdoors, a tight building lets in less, and air-out comes after the peak', () => {
	const n = 2;
	const steps = 48;
	const out = new Float32Array(steps * n);
	for (let s = 6; s < 24; s++) for (let i = 0; i < n; i++) out[s * n + i] = 100;
	const inside = indoor(out, n, steps, (i) => (i === 0 ? 1.2 : 0.25));
	assert.ok(inside[6 * n] < 100 * (1 - Math.exp((-1.2 * STEP_MIN) / 60)) + 1e-3);
	const sum = summarise(out, inside, n, steps, 10);
	assert.ok(sum.peakIn[1] < sum.peakIn[0], 'tight building peaks lower');
	assert.ok(sum.doseIn[1] < sum.doseIn[0]);
	assert.equal(sum.arrives[0], 6);
	assert.equal(sum.airOut[0], 24, 'air out once the outdoor smoke is gone');
	assert.ok(ACH_OPEN > 1.2);
});
