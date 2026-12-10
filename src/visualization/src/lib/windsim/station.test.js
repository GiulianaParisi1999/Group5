// Run with: npm test (node --test). Expected values are worked out by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { FALLBACK, climatologyWind, formatAge, resolveWind, validReading } from './station.js';

const MIN = 60000;
const T0 = Date.parse('2017-01-21T12:00Z');
/** A tiny climate: 60% from 240° (two classes), 40% from 90°. @type {[number, any, number, number][]} */
const CLIMATE = [
	[240, 'D', 0.4, 6],
	[230, 'E', 0.2, 2],
	[90, 'D', 0.4, 3]
];

test('validReading: speed in range, direction in range unless calm, a time', () => {
	assert.equal(validReading({ t: T0, direction: 225, u10: 5 }), true);
	assert.equal(validReading({ t: T0, u10: 0.5, calm: true }), true);
	assert.equal(validReading({ t: T0, direction: 400, u10: 5 }), false);
	assert.equal(validReading({ t: T0, direction: 225, u10: -1 }), false);
	assert.equal(validReading({ t: T0, direction: 225, u10: 99 }), false);
	assert.equal(validReading({ t: NaN, direction: 225, u10: 5 }), false);
	assert.equal(validReading(null), false);
});

test('climatology: the most common 30° sector, harmonic-mean speed, its most common class', () => {
	const c = climatologyWind(CLIMATE);
	// 230° and 240° both round to the 240° sector: share 0.6.
	assert.equal(c.direction, 240);
	assert.ok(Math.abs(c.share - 0.6) < 1e-12);
	// Harmonic mean: 0.6 / (0.4/6 + 0.2/2) = 0.6 / 0.1667 = 3.6 m/s.
	assert.ok(Math.abs(c.u10 - 3.6) < 1e-9);
	assert.equal(c.stability, 'D');
});

test('chain step 1: a fresh reading is used as measured', () => {
	const w = resolveWind({ readings: [{ t: T0 - 30 * MIN, direction: 200, u10: 4, stability: 'E' }], now: T0, climate: CLIMATE });
	assert.equal(w.source, 'station');
	assert.deepEqual([w.direction, w.u10, w.stability, w.ageMin], [200, 4, 'E', 30]);
	assert.match(w.label, /Measured · 30 min old/);
});

test('chain step 2: past the fresh limit the last reading is held, and says so', () => {
	const w = resolveWind({ readings: [{ t: T0 - 2 * 60 * MIN, direction: 200, u10: 4 }], now: T0, climate: CLIMATE });
	assert.equal(w.source, 'last-known');
	assert.deepEqual([w.direction, w.u10, w.stability], [200, 4, 'D']);
	assert.match(w.label, /silent 2 h/);
});

test('chain step 3: past the hold limit, or with no readings, the typical wind', () => {
	const old = resolveWind({ readings: [{ t: T0 - (FALLBACK.lastKnownMin + 1) * MIN, direction: 200, u10: 4 }], now: T0, climate: CLIMATE });
	assert.equal(old.source, 'climatology');
	assert.equal(old.direction, 240);
	assert.equal(old.ageMin, null);
	assert.equal(old.silentMin, FALLBACK.lastKnownMin + 1);
	assert.match(old.note, /not today's/);
	const none = resolveWind({ readings: [], now: T0, climate: CLIMATE });
	assert.equal(none.source, 'climatology');
	assert.equal(none.silentMin, null);
});

test('the limits are inclusive: exactly 75 min is measured, exactly 180 min is held', () => {
	const at = (/** @type {number} */ m) => resolveWind({ readings: [{ t: T0 - m * MIN, direction: 10, u10: 2 }], now: T0, climate: CLIMATE }).source;
	assert.equal(at(FALLBACK.freshMin), 'station');
	assert.equal(at(FALLBACK.freshMin + 1), 'last-known');
	assert.equal(at(FALLBACK.lastKnownMin), 'last-known');
	assert.equal(at(FALLBACK.lastKnownMin + 1), 'climatology');
});

test('invalid and future readings are skipped: a broken newest reading falls back to the one before', () => {
	const readings = [
		{ t: T0 - 50 * MIN, direction: 120, u10: 3 },
		{ t: T0 - 10 * MIN, direction: 999, u10: 3 }, // broken
		{ t: T0 + 10 * MIN, direction: 300, u10: 8 } // not yet
	];
	const w = resolveWind({ readings, now: T0, climate: CLIMATE });
	assert.deepEqual([w.source, w.direction, w.ageMin], ['station', 120, 50]);
});

test('a calm reading borrows the direction of the newest directed one, else the typical one', () => {
	const w = resolveWind({ readings: [{ t: T0 - 90 * MIN, direction: 70, u10: 2 }, { t: T0 - 20 * MIN, u10: 0.5, calm: true, direction: 0 }], now: T0, climate: CLIMATE });
	assert.deepEqual([w.source, w.direction, w.u10, w.calm], ['station', 70, 0.5, true]);
	assert.match(w.note, /Calm: direction from the reading 1 h 30 min ago/);
	const alone = resolveWind({ readings: [{ t: T0 - 20 * MIN, u10: 0.5, calm: true, direction: 0 }], now: T0, climate: CLIMATE });
	assert.equal(alone.direction, 240);
});

test('formatAge: minutes, hours, days', () => {
	assert.equal(formatAge(45), '45 min');
	assert.equal(formatAge(130), '2 h 10 min');
	assert.equal(formatAge(120), '2 h');
	assert.equal(formatAge(27 * 60), '1 d 3 h');
});

test('the stored KNMI 344 climatology (2015–2024) gives a south-westerly typical wind', () => {
	const d = JSON.parse(readFileSync(new URL('../../../static/plume/rotterdam.json', import.meta.url), 'utf8'));
	const c = climatologyWind(d.climate.bins);
	// Checked by hand from the file: 30° sectors 210° and 240° hold 14.3% and 14.5% of hours.
	assert.equal(c.direction, 240);
	assert.ok(c.share > 0.14 && c.share < 0.15);
	assert.ok(c.u10 > 0.5 && c.u10 < 15);
});
