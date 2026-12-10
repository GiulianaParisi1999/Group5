// Run with: npm test (node --test). The rule under test: a missing input widens the warning,
// never silences it ("warned stays warned").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from './gaussian.js';
import { sample } from './exposure.js';
import { TRAVEL_HOURS, unpackEpisode } from './episode.js';
import { HEARD_HALF, LIDS, PERSISTENCE, coneDirections, coneHalfWidth, directionPersistence, envelope, heardSpeeds, persistenceFromStore, plausibleWeather, possibleClasses, solarElevation } from './ensemble.js';
import { LOW_SUN } from './climate.js';
import { KT, parseAtis } from './atis.js';
import { resolveWind } from '../windsim/station.js';

const key = (/** @type {any} */ m) => `${m.direction}|${m.u10}|${m.stability}|${m.mix ?? 'default'}`;
const subset = (/** @type {any[]} */ a, /** @type {any[]} */ b) => {
	const s = new Set(b.map(key));
	return a.every((m) => s.has(key(m)));
};

const readJson = (/** @type {string} */ rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const STORE = '../../../../../data/plume/blackout-store.json';

test('cone: the 10-year light-wind p95 of KNMI 344, recomputed from the stored blackout store', () => {
	const store = readJson(STORE);
	assert.deepEqual(persistenceFromStore(store, 0.95), PERSISTENCE);
	assert.deepEqual(PERSISTENCE.slice(1, 6), [[60, 90], [120, 110], [180, 120], [360, 140], [720, 160]]);
	// About 20,000 pairs per lag, from ten years, not from the episode it is checked on.
	for (const row of store.wind.persistence.lowWindStart) assert.ok(row.n > 19000);
});

test('cone: the 10-year cone is at least as wide as the old in-sample cone of the 2017 episode at every lag', () => {
	const ep = unpackEpisode(readJson('../../../static/plume/episode-2017-01.json'));
	const old = directionPersistence(ep.hours, 0.95);
	// For the record: the cone shipped in blackout round 1, fitted on the episode itself.
	assert.deepEqual(old.slice(1, 7), [[60, 80], [120, 90], [180, 110], [360, 120], [720, 160], [1440, 160]]);
	for (const [age, half] of old) assert.ok(coneHalfWidth(age) >= half, `narrower at ${age} min`);
});

test('cone: out of sample on 2023, the shipped cone covers about 95% of the light-wind turns at each lag', () => {
	// The store's 2023 series is inside the 2015–2024 years the cone comes from, so this is a check
	// that one year behaves like the ten, not a fully independent test (scripts/cone-check.js
	// leaves 2023 out of the table when the download cache is there).
	const y = readJson(STORE).seriesYear;
	for (const lag of [1, 3, 6]) {
		let n = 0;
		let inside = 0;
		for (let k = 0; k + lag < y.dd.length; k++) {
			const a = y.dd[k];
			const b = y.dd[k + lag];
			if (!(y.fh[k] <= 20) || !a || !b || a === 990 || b === 990 || a === null || b === null) continue;
			const d = Math.abs(a - b) % 360;
			n++;
			if ((d > 180 ? 360 - d : d) <= coneHalfWidth(lag * 60)) inside++;
		}
		assert.ok(n > 1500, `${n} pairs at ${lag} h`);
		assert.ok(inside / n >= 0.93, `${lag} h: ${((100 * inside) / n).toFixed(1)}% inside`);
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

test('classes possible: day A–D under a high sun, night D–F at midnight, all six around sunrise and in midwinter', () => {
	assert.deepEqual(possibleClasses(Date.parse('2017-06-21T11:00Z'), 4.3, 51.91), ['A', 'B', 'C', 'D']);
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T23:00Z'), 4.3, 51.91), ['D', 'E', 'F']);
	// Sunrise in Rotterdam on 21 Jan 2017 is about 07:40 UTC.
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T07:00Z'), 4.3, 51.91), ['A', 'B', 'C', 'D', 'E', 'F']);
	// Midwinter noon: the sun reaches about 14.7°, below LOW_SUN (15°), so a night class is
	// possible too (climate.js pasquill keeps the night classes below 15°). On 21 January the sun
	// gets to about 18° and the noon hour is day classes only.
	assert.deepEqual(possibleClasses(Date.parse('2017-12-21T11:00Z'), 4.3, 51.91), ['A', 'B', 'C', 'D', 'E', 'F']);
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T11:00Z'), 4.3, 51.91), ['A', 'B', 'C', 'D']);
});

test('the stored 2017 episode: every hour\'s class is among the classes possible at that hour', () => {
	const ep = unpackEpisode(readJson('../../../static/plume/episode-2017-01.json'));
	const bad = ep.hours.filter((/** @type {any} */ h) => !possibleClasses(Date.parse(h.t), 4.3, 51.91).includes(h.stability));
	assert.equal(ep.hours.length, 144);
	assert.deepEqual(bad, []);
});

test('the stored 2017 episode after the low-sun fix: no unstable class (A–C) with the sun below 15°', () => {
	const ep = unpackEpisode(readJson('../../../../../data/plume/episode-2017-01.json'));
	const bad = ep.hours.filter((/** @type {any} */ h) => 'ABC'.includes(h.stability) && solarElevation(Date.parse(h.t) + 1800e3, 4.45, 51.96) < LOW_SUN);
	assert.deepEqual(
		bad.map((/** @type {any} */ h) => h.t),
		[]
	);
	// The story hour, Tue 24 Jan 2017 07:00 UTC (08:00 local, before sunrise, ERA5 lid 40 m).
	const story = ep.hours.find((/** @type {any} */ h) => h.t === '2017-01-24T07:00Z');
	assert.equal(story.stability, 'E');
	assert.equal(story.mix, 40);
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
	const ep = unpackEpisode(readJson('../../../static/plume/episode-2017-01.json'));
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

test('heard wind: ±20° on a 5° grid and ±1 m/s when fresh, widening with age and never narrower than ±20°', () => {
	const possible = /** @type {any[]} */ (['D', 'E', 'F']);
	const at = (/** @type {number} */ ageMin) => plausibleWeather({ wind: { direction: 270, u10: 2, ageMin, heard: true }, stability: null, mix: null, possible });
	const fresh = at(0);
	assert.equal(fresh.half, HEARD_HALF);
	assert.deepEqual(fresh.directions, [250, 255, 260, 265, 270, 275, 280, 285, 290]);
	assert.deepEqual(fresh.speeds, [1, 2, 3]);
	assert.deepEqual(heardSpeeds(0.6, 0), [0.5, 0.6, 1.6]);
	// Fresh heard reading vs the held reading 3 h old that it replaces: far fewer weathers.
	const held = plausibleWeather({ wind: { direction: 310, u10: 3, ageMin: 180 }, stability: null, mix: null, possible });
	assert.ok(fresh.members.length * 4 < held.members.length, `${fresh.members.length} vs ${held.members.length}`);
	// Grows with age: every member at one age is a member later.
	const ages = [0, 10, 30, 60, 180, 720, 2880];
	for (let i = 1; i < ages.length; i++) assert.ok(subset(at(ages[i - 1]).members, at(ages[i]).members), `${ages[i - 1]} → ${ages[i]} min`);
	// A calm broadcast gives no direction: the cone stays open.
	assert.equal(plausibleWeather({ wind: { direction: 0, u10: 0.5, calm: true, ageMin: 0, heard: true }, stability: null, mix: null, possible }).directions.length, 36);
});

test('heard wind: a fresh reading never drops a site that a wind within its own uncertainty warns (synthetic stack, off-grid winds)', () => {
	const members = plausibleWeather({ wind: { direction: 270, u10: 2, ageMin: 0, heard: true }, stability: 'D', mix: null, possible: ['D'] }).members;
	const fine = Array.from({ length: 144 }, (_, k) => ({ x: 1500 * Math.sin((k * 2.5 * Math.PI) / 180), y: 1500 * Math.cos((k * 2.5 * Math.PI) / 180) }));
	const heard = warned(envelope({ sources: stack, grid, members, points: fine, level: 5 }).votes);
	let checked = 0;
	for (const direction of [251, 252.5, 257, 262.5, 268, 271, 277.5, 283, 287.5, 289])
		for (const u10 of [1.1, 1.6, 2.4, 2.9]) {
			const one = warned(envelope({ sources: stack, grid, members: [{ u10, direction, stability: 'D' }], points: fine, level: 5 }).votes);
			for (const i of one) assert.ok(heard.includes(i), `site ${i} warned by ${direction}° ${u10} m/s is not in the heard list`);
			checked += one.length;
		}
	assert.ok(checked > 0);
});

test('real data, Tue 24 Jan 2017 08:00: the ATIS wind heard 3 h into the blackout keeps every site the true hour warns, and the list shrinks', () => {
	const d = readJson('../../../static/plume/rotterdam.json');
	const ep = unpackEpisode(readJson('../../../static/plume/episode-2017-01.json'));
	const k = ep.hours.findIndex((/** @type {any} */ h) => h.t === '2017-01-24T07:00Z');
	const h = ep.hours[k];
	const silent = ep.hours[k - 3]; // inputs went silent at 05:00 local (04:00 UTC)
	const possible = possibleClasses(Date.parse(h.t), d.origin.lon, d.origin.lat);
	// The synthetic ATIS clip of the demo, as whisper wrote it (scripts/atis-parse.js examples).
	const atis = parseAtis('This is Rotterdam Information Kilo. Time 0655. Runway in use 2-4. Transition level 5-0. Wind 270 degrees. 4 knots. Visibility 3000 meters. Mist.');
	assert.equal(atis.dirDeg, h.direction); // 270°, the stored wind of the hour
	/** @type {{ x: number, y: number }[]} */
	const sites = d.sites.map((/** @type {any[]} */ [x, y]) => ({ x, y }));
	const counts = [];
	for (const [pollutant, level] of /** @type {[string, number][]} */ ([['PM10', 5], ['NOx', 1]])) {
		const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions[pollutant] ?? 0) }));
		const [f] = gridConcentration({ sources, grid: d.grid, met: { u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix }, travel: TRAVEL_HOURS });
		/** @type {number[]} */
		const truth = sites.map((p, i) => (sample(f, d.grid, p.x, p.y) >= level ? i : -1)).filter((i) => i >= 0);
		const run = (/** @type {any} */ wind) => envelope({ sources, grid: d.grid, members: plausibleWeather({ wind, stability: null, mix: null, possible }).members, points: sites, level, travel: TRAVEL_HOURS });
		const env = run({ direction: /** @type {number} */ (atis.dirDeg), u10: /** @type {number} */ (atis.speedKt) * KT, ageMin: 0, heard: true });
		const heard = warned(env.votes);
		const missing = truth.filter((i) => !heard.includes(i));
		assert.deepEqual(missing, [], `${pollutant}: ${missing.length} of ${truth.length} truly warned sites not in the heard list`);
		// The call order: of the K sites the true hour warns, how many are among the first K.
		const order = sites.map((_, i) => i).sort((a, b) => env.votes[b] - env.votes[a] || env.peak[b] - env.peak[a]);
		const top = order.slice(0, truth.length).filter((i) => truth.includes(i)).length;
		let line = `${pollutant}: true ${truth.length}, heard ${heard.length}, top-${truth.length} holds ${((100 * top) / truth.length).toFixed(0)}%`;
		if (pollutant === 'PM10') {
			// The held reading it replaces (310°, 3 h old): slow (about 4,500 weathers), so PM10 only.
			const held = warned(run({ direction: silent.direction, u10: silent.u10, calm: silent.calm, ageMin: 180 }).votes);
			assert.ok(heard.length < held.length);
			line += `, held 3 h ${held.length}`;
		}
		counts.push(line);
	}
	console.log(`  ${counts.join('; ')}`);
});
