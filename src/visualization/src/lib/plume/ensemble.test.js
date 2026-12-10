// Run with: npm test (node --test). The rule under test: a missing input widens the warning,
// never silences it ("warned stays warned").
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from './gaussian.js';
import { sample } from './exposure.js';
import { TRAVEL_HOURS, unpackEpisode } from './episode.js';
import { DEFAULT_SHAPE, HEARD_HALF, HEARD_HOUR, HELD_HOUR, heldHalfWidth, fromBase64, heardDirections, heardHalfWidth, planKey, toBase64, LIDS, PERSISTENCE, WEIGHT_SHAPES, callOrder, memberWeights, coneDirections, coneHalfWidth, directionPersistence, envelope, heardSpeeds, persistenceFromStore, plausibleWeather, possibleClasses, classesForElevation, solarElevation } from './ensemble.js';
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

test('classes possible by sun band: night D–F, 0–15° C–F, 15–35° B–D, higher A–D; no A in January', () => {
	assert.deepEqual(classesForElevation(-5), ['D', 'E', 'F']);
	assert.deepEqual(classesForElevation(5), ['C', 'D', 'E', 'F']);
	assert.deepEqual(classesForElevation(20), ['B', 'C', 'D']);
	assert.deepEqual(classesForElevation(50), ['A', 'B', 'C', 'D']);
	assert.deepEqual(possibleClasses(Date.parse('2017-06-21T11:00Z'), 4.3, 51.91), ['A', 'B', 'C', 'D']);
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T23:00Z'), 4.3, 51.91), ['D', 'E', 'F']);
	// Sunrise in Rotterdam on 21 Jan 2017 is about 07:40 UTC: night and the 0–15° band.
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T07:00Z'), 4.3, 51.91), ['C', 'D', 'E', 'F']);
	// Midwinter noon: the sun reaches about 14.7°, so the 0–15° band only.
	assert.deepEqual(possibleClasses(Date.parse('2017-12-21T11:00Z'), 4.3, 51.91), ['C', 'D', 'E', 'F']);
	// 21 January 11–12 UTC: the sun stays above 15° (about 18° at noon), so slight insolation, B–D.
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T11:00Z'), 4.3, 51.91), ['B', 'C', 'D']);
	// 21 January 08–09 UTC: from just above 0° to about 8°, the 0–15° band.
	assert.deepEqual(possibleClasses(Date.parse('2017-01-21T08:00Z'), 4.3, 51.91), ['C', 'D', 'E', 'F']);
	for (let h = 0; h < 24 * 31; h++) assert.ok(!possibleClasses(Date.parse('2017-01-01T00:00Z') + h * 3600e3, 4.3, 51.91).includes('A'), `January hour ${h}`);
});

test('the story hour (24 Jan 2017 07–08 UTC, 08:00 local) allows no A or B, and keeps its true class E', () => {
	const p = possibleClasses(Date.parse('2017-01-24T07:00Z'), 4.3, 51.91);
	assert.deepEqual(p, ['C', 'D', 'E', 'F']);
	assert.ok(!p.includes('A') && !p.includes('B'));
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

test('heard wind (round 4): the list cone is the p95 at the age to the END of the hour, 5° grid within ±45°, 10° beyond', () => {
	const possible = /** @type {any[]} */ (['D', 'E', 'F']);
	const at = (/** @type {number} */ ageMin, hour = HEARD_HOUR) => plausibleWeather({ wind: { direction: 270, u10: 2, ageMin, heard: true }, stability: null, mix: null, possible }, { heardHour: hour });
	// Fresh at the start of the hour: the hour's end is 60 min away → the 1-h p95, ±90°.
	const fresh = at(0);
	assert.equal(fresh.half, 90);
	assert.equal(heardHalfWidth(15), coneHalfWidth(75));
	assert.equal(Math.round(heardHalfWidth(15)), 95);
	assert.deepEqual(fresh.directions, [180, 190, 200, 210, 220, 225, 230, 235, 240, 245, 250, 255, 260, 265, 270, 275, 280, 285, 290, 295, 300, 305, 310, 315, 320, 330, 340, 350, 0]);
	assert.deepEqual(heardDirections(5, 30), [335, 340, 345, 350, 355, 0, 5, 10, 15, 20, 25, 30, 35]);
	assert.deepEqual(fresh.speeds, [1, 2, 3]);
	assert.deepEqual(heardSpeeds(0.6, 0), [0.5, 0.6, 1.6]);
	// The round-3 cone (broadcast age only), kept for reconciliation: ±20° on the 5° grid.
	const r3 = at(0, 0);
	assert.equal(r3.half, HEARD_HALF);
	assert.deepEqual(r3.directions, [250, 255, 260, 265, 270, 275, 280, 285, 290]);
	// The heard cone is narrower than the held reading 3 h old that it replaces (±95° vs ±120°);
	// with the finer grid near the heard value it has MORE weathers (2,610 vs 2,250 here).
	const held = plausibleWeather({ wind: { direction: 310, u10: 3, ageMin: 180 }, stability: null, mix: null, possible });
	assert.ok(at(15).half < held.half, `${at(15).half} vs ${held.half}`);
	// Grows with age: every member at one age is a member later, and the round-3 cone is inside the new one.
	const ages = [0, 10, 30, 60, 180, 720, 2880];
	for (let i = 1; i < ages.length; i++) assert.ok(subset(at(ages[i - 1]).members, at(ages[i]).members), `${ages[i - 1]} → ${ages[i]} min`);
	for (const age of [0, 15, 60]) assert.ok(subset(at(age, 0).members, at(age).members), `round-3 cone at ${age} min`);
	// A calm broadcast gives no direction: the cone stays open.
	assert.equal(plausibleWeather({ wind: { direction: 0, u10: 0.5, calm: true, ageMin: 0, heard: true }, stability: null, mix: null, possible }).directions.length, 36);
});

test('heard wind (round 4): the 07:00-local hour (truth 260°, heard 310° 15 min before) has its true weather in the heard ensemble, so it misses 0 sites', () => {
	// Ideator B's worst hour of round 3: the ±20° cone missed 258 NOx-1 sites here. The envelope is
	// the maximum over the members, so a true weather that is itself a member cannot miss a site;
	// the slow test computes the sites too.
	const ep = unpackEpisode(readJson('../../../../../data/plume/episode-2017-01.json'));
	const d = readJson('../../../../../data/plume/rotterdam.json');
	const k = ep.hours.findIndex((/** @type {any} */ h) => h.t === '2017-01-24T06:00Z');
	const h = ep.hours[k];
	const said = ep.hours[k - 1];
	assert.deepEqual([h.direction, said.direction], [260, 310]);
	const kt = Math.round(said.u10 / KT);
	const wind = { direction: said.direction, u10: Math.max(kt * KT, 0.5), ageMin: 15, heard: true };
	const possible = possibleClasses(Date.parse(h.t), d.origin.lon, d.origin.lat);
	const p = plausibleWeather({ wind, stability: null, mix: null, possible });
	assert.ok(p.directions.includes(h.direction), `${p.directions}`);
	assert.ok(p.speeds.includes(h.u10), `${p.speeds}`);
	assert.ok(p.classes.includes(h.stability));
	// The lid: the stored ERA5 lid is floored at URBAN_MIN_MIX (100 m), which is an ensemble lid.
	assert.ok(h.mix <= 100 && p.lids.includes(100));
	assert.ok(subset([{ direction: h.direction, u10: h.u10, stability: h.stability, mix: 100 }], p.members));
	// The round-3 cone did not contain it.
	assert.ok(!plausibleWeather({ wind, stability: null, mix: null, possible }, { heardHour: 0 }).directions.includes(h.direction));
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

test('weighted heard votes: weights fall with the distance from the heard direction, the list is unchanged, the order follows the weights', () => {
	const members = plausibleWeather({ wind: { direction: 270, u10: 2, ageMin: 0, heard: true }, stability: 'D', mix: null, possible: ['D'] }).members;
	const w = memberWeights(members, 270, 'tri30');
	members.forEach((m, i) => assert.ok(Math.abs(w[i] - WEIGHT_SHAPES.tri30(Math.abs(m.direction - 270))) < 1e-12));
	assert.equal(Math.max(...w), 1);
	assert.equal(Math.min(...w), 0); // beyond 30°: weight 0, still in the list (votes)
	const at20 = members.findIndex((m) => m.direction === 250);
	assert.ok(Math.abs(w[at20] - (1 - 20 / 30)) < 1e-12); // 20° off gets 1/3
	assert.deepEqual([...memberWeights(members, 270, 'uniform')], members.map(() => 1));
	assert.throws(() => memberWeights(members, 270, 'gauss'));
	// Two points 1.5 km downwind of a wind from 250° and from 270°: the weighted order puts the one
	// under the heard direction first.
	const pts = [250, 270].map((dir) => ({ x: -1500 * Math.sin((dir * Math.PI) / 180), y: -1500 * Math.cos((dir * Math.PI) / 180) }));
	const plain = envelope({ sources: stack, grid, members, points: pts, level: 5 });
	const weighted = envelope({ sources: stack, grid, members, points: pts, level: 5, weights: w });
	assert.deepEqual([...weighted.votes], [...plain.votes]);
	assert.deepEqual([...plain.score], [...plain.votes]);
	assert.ok(weighted.votes[0] > 0 && weighted.votes[1] > 0);
	assert.equal(callOrder(weighted, true)[0], 1, `scores ${[...weighted.score]}`);
});

test('the cached demo hour (scripts/story-hour.js): heard 260° from the clip scored against the 270° hour, nothing true missed in any case', () => {
	const s = readJson('../../../../../data/plume/story-hour.json');
	assert.equal(s.hour.t, '2017-01-24T07:00Z');
	assert.deepEqual([s.pollutant, s.level], ['NOx', 1]);
	assert.deepEqual(s.possibleClasses, ['C', 'D', 'E', 'F']);
	assert.deepEqual([s.clip.parsed.dirDeg, s.clip.parsed.speedKt], [260, 4]);
	assert.ok(s.clip.ageMin > 0 && s.clip.ageMin <= 15, `${s.clip.ageMin}`); // 0645 or 0655 (Mentor T: the clip moves to 0655)
	assert.equal(s.hour.stored.direction, 270); // the heard wind is not the true wind
	const by = Object.fromEntries(s.cases.map((/** @type {any} */ c) => [c.id, c]));
	for (const c of s.cases) assert.equal(c.missed, 0, c.id);
	assert.ok(by.heard.list <= by.held.list && by.held.list <= by.silent.list);
	assert.equal(s.truth.count, s.truth.sites.length);
	for (const c of s.cases) for (const o of Object.values(c.orders)) assert.equal(/** @type {any} */ (o).top30.length, s.phonePage);
});

test('envelope bits (round 4): one bitset per member, consistent with the votes; base64 round trip', () => {
	const members = plausibleWeather({ wind: { direction: 270, u10: 2, ageMin: 0, heard: true }, stability: 'D', mix: null, possible: ['D'] }).members;
	const pts = Array.from({ length: 40 }, (_, k) => ({ x: 1500 * Math.sin((k * 9 * Math.PI) / 180), y: 1500 * Math.cos((k * 9 * Math.PI) / 180) }));
	const env = envelope({ sources: stack, grid, members, points: pts, level: 5, bits: true });
	const hits = /** @type {Uint32Array} */ (env.hits);
	assert.equal(hits.length, members.length * 2);
	for (let i = 0; i < pts.length; i++) {
		let n = 0;
		for (let m = 0; m < members.length; m++) n += (hits[m * 2 + (i >> 5)] >>> (i & 31)) & 1;
		assert.equal(n, env.votes[i]);
	}
	assert.ok(env.votes.some((v) => v > 0));
	assert.equal(envelope({ sources: stack, grid, members, points: pts, level: 5 }).hits, undefined);
	for (const a of [env.field, env.votes, env.peak, env.score, hits]) assert.deepEqual([...fromBase64(toBase64(a), /** @type {any} */ (a.constructor))], [...a]);
});

test('the cached demo hour is keyed to exactly the plans /smog builds for held and heard (SmogView.svelte fromCache)', () => {
	const s = readJson('../../../../../data/plume/story-hour.json');
	const d = readJson('../../../../../data/plume/rotterdam.json');
	const t = s.hour.t;
	const possible = possibleClasses(Date.parse(t), d.origin.lon, d.origin.lat);
	// Held: SmogView, silent from the 04:00 UTC hour (05:00 local), 3 h before; class unknown.
	const held = plausibleWeather({ wind: { direction: s.silentFrom.direction, u10: s.silentFrom.u10, calm: false, ageMin: 180 }, stability: null, mix: null, possible });
	const c = Object.fromEntries(s.cases.map((/** @type {any} */ x) => [x.id, x]));
	assert.equal(planKey(held, { t, pollutant: 'NOx', level: 1 }), c.held.cache.key);
	// Heard: the clip's wind and age, weighted around it with the app's shape.
	const heard = plausibleWeather({ wind: { direction: 260, u10: +(4 * KT).toFixed(2), ageMin: s.clip.ageMin, heard: true }, stability: null, mix: null, possible });
	assert.equal(planKey(heard, { t, pollutant: 'NOx', level: 1, center: 260, shape: DEFAULT_SHAPE }), c.heard.cache.key);
	assert.notEqual(planKey(heard, { t, pollutant: 'NOx', level: 2, center: 260, shape: DEFAULT_SHAPE }), c.heard.cache.key);
	// The cached arrays decode to the case's own numbers.
	for (const id of ['silent', 'held', 'heard']) {
		const votes = fromBase64(c[id].cache.votes, Uint16Array);
		assert.equal(votes.length, d.sites.length);
		assert.equal([...votes].filter((v) => v > 0).length, c[id].list, id);
		assert.equal(fromBase64(c[id].cache.field, Float32Array).length, s.grid.nx * s.grid.ny);
	}
	// The heard list cone is the round-4 one, and narrower than held; the round-3 cone is kept only to reconcile.
	assert.ok(c.heard.half > 90 && c.heard.half < c.held.half, `${c.heard.half}`);
	assert.ok(c.heard_r3.half >= HEARD_HALF && c.heard_r3.half <= 22.5, `${c.heard_r3.half}`);
	assert.equal(c.heard.voi.best, 'direction');
});

test('held wind (round 5): the list cone is aged to the END of the hour, like the heard one', () => {
	const possible = /** @type {any[]} */ (['D', 'E', 'F']);
	assert.equal(HELD_HOUR, 60);
	// The p95 at the age to the end of the hour: 1 h old → the 2-h p95, 3 h old → between 3 and 6 h.
	assert.equal(heldHalfWidth(60), coneHalfWidth(120));
	assert.equal(heldHalfWidth(60), 110);
	assert.equal(heldHalfWidth(120), 120);
	assert.ok(Math.abs(heldHalfWidth(180) - 380 / 3) < 1e-9);
	assert.equal(heldHalfWidth(0), 0); // a reading of this hour is the hour's own
	assert.equal(heldHalfWidth(60, PERSISTENCE, 0), coneHalfWidth(60)); // the round-4 cone, for checks
	const at = (/** @type {number} */ ageMin, heldHour = HELD_HOUR) => plausibleWeather({ wind: { direction: 80, u10: 3, ageMin }, stability: 'E', mix: 200, possible }, { heldHour });
	// Never narrower than the round-4 cone, and still growing with age.
	for (const age of [1, 60, 120, 180, 360, 1440]) assert.ok(subset(at(age, 0).members, at(age).members), `round-4 cone inside at ${age} min`);
	const ages = [1, 30, 60, 120, 180, 360, 720, 1440];
	for (let i = 1; i < ages.length; i++) assert.ok(subset(at(ages[i - 1]).members, at(ages[i]).members), `${ages[i - 1]} → ${ages[i]} min`);
	// On the 10° grid the fix adds directions at 1 h (19 → 23) and 2 h (23 → 25) and none from 3 h
	// on (126.7° vs 120° holds the same 25 directions): the story hour's held plan is unchanged.
	assert.equal(at(60).directions.length, 23);
	assert.equal(at(60, 0).directions.length, 19);
	assert.equal(at(120).directions.length, 25);
	assert.deepEqual(at(180).directions, at(180, 0).directions);
	// A turn of 110° within the hour after a 1-h-old reading (80° → 190°): the round-4 cone (±90°)
	// missed the site downwind of it, the end-of-hour cone (±110°) warns it.
	const truth = { u10: 3, direction: 190, stability: /** @type {any} */ ('E'), mix: 200 };
	const north = 1; // the ring site at 10°, 2 km downwind of a 190° wind
	assert.ok(envelope({ sources: stack, grid, members: [truth], points: ring, level: 5 }).votes[north] > 0);
	assert.equal(envelope({ sources: stack, grid, members: at(60, 0).members, points: ring, level: 5 }).votes[north], 0);
	assert.ok(envelope({ sources: stack, grid, members: at(60).members, points: ring, level: 5 }).votes[north] > 0);
});
