// Run with: npm test (node --test). The rule under test: a missing input widens the warning,
// never silences it ("warned stays warned").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from './gaussian.js';
import { sample } from './exposure.js';
import { TRAVEL_HOURS, unpackEpisode } from './episode.js';
import { LIDS, PERSISTENCE, coneDirections, coneHalfWidth, directionPersistence, envelope, plausibleWeather, possibleClasses, solarElevation } from './ensemble.js';
import { resolveWind } from '../windsim/station.js';

const key = (/** @type {any} */ m) => `${m.direction}|${m.u10}|${m.stability}|${m.mix ?? 'default'}`;
const subset = (/** @type {any[]} */ a, /** @type {any[]} */ b) => {
	const s = new Set(b.map(key));
	return a.every((m) => s.has(key(m)));
};

test('cone: the p95 direction change of the stored 2017 episode, recomputed from the file', () => {
	const ep = unpackEpisode(JSON.parse(readFileSync(new URL('../../../static/plume/episode-2017-01.json', import.meta.url), 'utf8')));
	assert.deepEqual(directionPersistence(ep.hours, 0.95), PERSISTENCE);
	// For the record: the p90 and the largest change of the same episode.
	assert.deepEqual(directionPersistence(ep.hours, 0.9).slice(1, 4), [[60, 50], [120, 50], [180, 80]]);
	assert.deepEqual(directionPersistence(ep.hours, 1).slice(1, 4), [[60, 130], [120, 150], [180, 180]]);
});

test('cone: 0 at age 0, the table at its rows, linear between, full circle from 48 h, never narrowing', () => {
	assert.equal(coneHalfWidth(0), 0);
	assert.equal(coneHalfWidth(60), 80);
	assert.equal(coneHalfWidth(180), 110);
	assert.equal(coneHalfWidth(150), 100); // halfway between 2 h (90°) and 3 h (110°)
	assert.equal(coneHalfWidth(2880), 180);
	assert.equal(coneHalfWidth(1e6), 180);
	let last = 0;
	for (let a = 0; a <= 4000; a += 5) {
		const h = coneHalfWidth(a);
		assert.ok(h >= last, `narrower at ${a} min`);
		last = h;
	}
});

test('persistence of a made-up series: changes of 10°, 30° and 350° (= 10°), calm pairs left out', () => {
	const hours = [0, 10, 40, 30, 20].map((direction) => ({ direction, calm: false }));
	hours.push({ direction: 10, calm: true }, { direction: 0, calm: false });
	// 1 h changes: 10, 30, 10, 10 (calm pairs out) → max 30, median 10.
	const t = directionPersistence(hours, 1);
	assert.deepEqual(t[1], [60, 30]);
	assert.deepEqual(directionPersistence(hours, 0.5)[1], [60, 10]);
	assert.deepEqual(t.at(-1), [2880, 180]);
});

test('cone directions: a 10° grid around the reading, wrapping through north; ±180° is all 36', () => {
	assert.deepEqual(coneDirections(80, 25), [60, 70, 80, 90, 100]);
	assert.deepEqual(coneDirections(10, 20), [350, 0, 10, 20, 30]);
	assert.deepEqual(coneDirections(80, 0), [80]);
	assert.deepEqual(coneDirections(80, 12, 5), [70, 75, 80, 85, 90]);
	assert.equal(coneDirections(80, 180, 5).length, 72);
	const all = coneDirections(80, 180);
	assert.equal(all.length, 36);
	assert.equal(new Set(all).size, 36);
});

test('sun: noon elevation at Rotterdam is 90° − 51.9° + declination (≈ −20° in January, +23.4° in June)', () => {
	assert.ok(Math.abs(solarElevation(Date.parse('2017-01-21T11:40Z'), 4.3, 51.91) - 18.1) < 1);
	assert.ok(Math.abs(solarElevation(Date.parse('2017-06-21T11:40Z'), 4.3, 51.91) - 61.5) < 1);
	assert.ok(solarElevation(Date.parse('2017-01-21T23:40Z'), 4.3, 51.91) < -50);
});

test('classes possible: day A–D at noon, night D–F at midnight, all six in the hour of sunrise', () => {
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T11:00Z'), 4.3, 51.91), ['A', 'B', 'C', 'D']);
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T23:00Z'), 4.3, 51.91), ['D', 'E', 'F']);
	// Sunrise in Rotterdam on 21 Jan 2017 is about 07:40 UTC.
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T07:00Z'), 4.3, 51.91), ['A', 'B', 'C', 'D', 'E', 'F']);
});

test('the stored 2017 episode: every hour\'s class is among the classes possible at that hour', () => {
	const ep = unpackEpisode(JSON.parse(readFileSync(new URL('../../../static/plume/episode-2017-01.json', import.meta.url), 'utf8')));
	const bad = ep.hours.filter((/** @type {any} */ h) => !possibleClasses(Date.parse(h.t), 4.3, 51.91).includes(h.stability));
	assert.equal(ep.hours.length, 144);
	assert.deepEqual(bad, []);
});

test('the plausible sets only grow: older reading, lost class, lost lid, calm, no reading', () => {
	const possible = /** @type {any[]} */ (['D', 'E', 'F']);
	const at = (/** @type {number} */ ageMin, /** @type {any} */ extra = {}) =>
		plausibleWeather({ wind: { direction: 80, u10: 3, ageMin }, stability: 'F', mix: 200, possible, ...extra }).members;
	// Fresh reading, everything known: exactly one member, the reading itself.
	assert.deepEqual(at(0), [{ u10: 3, direction: 80, stability: 'F', mix: 200 }]);
	const ages = [0, 1, 30, 60, 75, 120, 180, 360, 720, 1440, 2880, 5000];
	for (let i = 1; i < ages.length; i++) assert.ok(subset(at(ages[i - 1]), at(ages[i])), `${ages[i - 1]} → ${ages[i]} min`);
	// Once held, the light winds 0.5, 1 and 2 m/s and 2 m/s more join the held speed.
	assert.deepEqual(plausibleWeather({ wind: { direction: 80, u10: 3, ageMin: 1 }, stability: 'F', mix: 200, possible }).speeds, [0.5, 1, 2, 3, 5]);
	assert.deepEqual(plausibleWeather({ wind: { direction: 80, u10: 1, ageMin: 1 }, stability: 'F', mix: 200, possible }).speeds, [0.5, 1, 2, 3]);
	// Lost lid: the known lid (one of LIDS) is still a member. Lost class: so is the known class.
	assert.ok(LIDS.includes(200));
	assert.ok(subset(at(180), at(180, { mix: null })));
	assert.ok(subset(at(180, { mix: null }), at(180, { mix: null, stability: null })));
	// A calm reading and no reading at all: any direction.
	const calm = plausibleWeather({ wind: { direction: 80, u10: 0.5, calm: true, ageMin: 0 }, stability: null, mix: null, possible });
	assert.equal(calm.directions.length, 36);
	const none = plausibleWeather({ wind: null, stability: null, mix: null, possible });
	assert.equal(none.directions.length, 36);
	assert.deepEqual(none.speeds, [0.5, 1, 2, 4, 6]);
	assert.equal(none.members.length, 36 * 5 * 3 * 6);
});

// One low stack (15 m, cold) at the origin, sites on a ring of 2 km every 10°.
const grid = { nx: 60, ny: 60, dx: 100, x0: -3000, y0: -3000 };
const stack = [{ x: 0, y: 0, height: 15, buoyancy: 0, q: 1 }];
const ring = Array.from({ length: 36 }, (_, k) => ({ x: 2000 * Math.sin((k * 10 * Math.PI) / 180), y: 2000 * Math.cos((k * 10 * Math.PI) / 180) }));
const warned = (/** @type {Uint16Array} */ votes) => [...votes.keys()].filter((i) => votes[i] > 0);

test('envelope: the field is the highest of the members, votes count the members at or above the level', () => {
	const members = plausibleWeather({ wind: { direction: 80, u10: 3, ageMin: 180 }, stability: 'F', mix: 200, possible: ['D', 'E', 'F'] }).members;
	const level = 1;
	const env = envelope({ sources: stack, grid, members, points: ring, level });
	const fields = members.map((met) => gridConcentration({ sources: stack, grid, met })[0]);
	for (const c of [0, 1234, 1800, 2450, 3599]) assert.equal(env.field[c], Math.max(...fields.map((f) => f[c])));
	for (let i = 0; i < ring.length; i++) {
		const vals = fields.map((f) => sample(f, grid, ring[i].x, ring[i].y));
		assert.equal(env.votes[i], vals.filter((v) => v >= level).length);
		assert.ok(Math.abs(env.peak[i] - Math.max(...vals)) < 1e-4);
	}
});

test('warned stays warned: as the station stays silent the warned sites only grow', () => {
	let last = /** @type {number[]} */ ([]);
	for (const ageMin of [0, 60, 180, 360, 1440, 2880]) {
		const members = plausibleWeather({ wind: { direction: 80, u10: 3, ageMin }, stability: null, mix: null, possible: ['D', 'E', 'F'] }).members;
		const now = warned(envelope({ sources: stack, grid, members, points: ring, level: 5 }).votes);
		assert.ok(
			last.every((i) => now.includes(i)),
			`a site dropped at ${ageMin} min`
		);
		assert.ok(now.length >= last.length);
		last = now;
	}
	assert.ok(last.length > 1);
});

test('cautious, not typical: 4 h after the station falls silent, the site downwind of the last wind is still warned', () => {
	// Last reading 80° (easterly, the January 2017 smog wind), 3 m/s. The old chain jumps to the
	// typical 240° after 3 h, which blows the plume away from the site west of the stack.
	const t0 = Date.parse('2017-01-21T13:00Z');
	const now = t0 + 4 * 3600e3;
	const climate = /** @type {any} */ ([[240, 'D', 1, 3.6]]);
	const old = resolveWind({ readings: [{ t: t0, direction: 80, u10: 3 }], now, climate });
	assert.equal(old.source, 'climatology');
	assert.equal(old.direction, 240);
	const west = ring.findIndex((p) => p.x < -1990); // 2 km west of the stack, downwind of 80°
	const typical = envelope({ sources: stack, grid, members: [{ u10: old.u10, direction: 240, stability: 'D' }], points: ring, level: 5 });
	assert.equal(typical.votes[west], 0);
	const members = plausibleWeather({ wind: { direction: 80, u10: 3, ageMin: 240 }, stability: null, mix: null, possible: ['D', 'E', 'F'] }).members;
	const cone = envelope({ sources: stack, grid, members, points: ring, level: 5 });
	assert.ok(cone.votes[west] > 0);
});

test('real data, Tue 24 Jan 2017 08:00: each input lost keeps every warned site (PM10, 5 µg/m³)', () => {
	const d = JSON.parse(readFileSync(new URL('../../../static/plume/rotterdam.json', import.meta.url), 'utf8'));
	const ep = unpackEpisode(JSON.parse(readFileSync(new URL('../../../static/plume/episode-2017-01.json', import.meta.url), 'utf8')));
	const k = ep.hours.findIndex((/** @type {any} */ h) => h.t === '2017-01-24T07:00Z');
	const h = ep.hours[k];
	const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions.PM10 ?? 0) }));
	const sites = d.sites.map((/** @type {any[]} */ [x, y]) => ({ x, y }));
	const possible = possibleClasses(Date.parse(h.t), d.origin.lon, d.origin.lat);
	// The lid snapped to the nearest ensemble lid, so that "lid lost" is a strict superset.
	const lid = LIDS.reduce((a, b) => (Math.abs(b - h.mix) < Math.abs(a - h.mix) ? b : a));
	const wind = { direction: h.direction, u10: h.u10, calm: h.calm, ageMin: 0 };
	const steps = [
		{ wind, stability: h.stability, mix: lid, possible },
		{ wind, stability: h.stability, mix: null, possible },
		{ wind, stability: null, mix: null, possible },
		{ wind: { ...wind, ageMin: 60 }, stability: null, mix: null, possible }
	];
	const counts = [];
	let last = /** @type {number[]} */ ([]);
	for (const kn of steps) {
		const { votes } = envelope({ sources, grid: d.grid, members: plausibleWeather(kn).members, points: sites, level: 5, travel: TRAVEL_HOURS });
		const now = warned(votes);
		assert.ok(
			last.every((i) => now.includes(i)),
			'a site dropped'
		);
		counts.push(now.length);
		last = now;
	}
	assert.ok(counts[0] > 0, 'some sites warned with full inputs');
	assert.ok(counts[3] >= counts[0]);
	console.log(`  warned sites as inputs are lost (lid ${lid} m snapped, lid, class, wind 1 h old): ${counts.join(' → ')}`);
});
