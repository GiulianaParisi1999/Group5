// The slow real-data checks (about 1 min), out of the default `npm test` since blackout round 3
// (Mentor T). Run with: npm run test:slow.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from './gaussian.js';
import { sample } from './exposure.js';
import { TRAVEL_HOURS, unpackEpisode } from './episode.js';
import { LIDS, envelope, plausibleWeather, possibleClasses } from './ensemble.js';
import { KT, parseAtis } from './atis.js';

const readJson = (/** @type {string} */ rel) => JSON.parse(readFileSync(new URL(rel, import.meta.url), 'utf8'));
const warned = (/** @type {Uint16Array} */ votes) => [...votes.keys()].filter((i) => votes[i] > 0);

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


test('real data, the story: heard 260° from the pitch clip (0655Z since round 4), the 08:00 hour scored against its own 270°: no true NOx site missed, same list as the cached hour', () => {
	const d = readJson('../../../static/plume/rotterdam.json');
	const ep = unpackEpisode(readJson('../../../static/plume/episode-2017-01.json'));
	const cached = readJson('../../../../../data/plume/story-hour.json');
	const h = ep.hours.find((/** @type {any} */ x) => x.t === '2017-01-24T07:00Z');
	const atis = parseAtis(readFileSync(new URL('../../../../../data/blackout/atis-pitch-260.txt', import.meta.url), 'utf8'));
	assert.deepEqual([atis.dirDeg, atis.speedKt], [260, 4]);
	const age = Math.round((Date.parse('2017-01-24T07:00Z') - Date.parse(`2017-01-24T${atis.time?.slice(0, 2)}:${atis.time?.slice(2)}:00Z`)) / 60000);
	assert.equal(age, cached.clip.ageMin);
	assert.equal(h.direction, 270);
	/** @type {{ x: number, y: number }[]} */
	const sites = d.sites.map((/** @type {any[]} */ [x, y]) => ({ x, y }));
	const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions.NOx ?? 0) }));
	const [f] = gridConcentration({ sources, grid: d.grid, met: { u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix }, travel: TRAVEL_HOURS });
	const truth = sites.map((p, i) => (sample(f, d.grid, p.x, p.y) >= 1 ? i : -1)).filter((i) => i >= 0);
	const possible = possibleClasses(Date.parse(h.t), d.origin.lon, d.origin.lat);
	const members = plausibleWeather({ wind: { direction: 260, u10: +(4 * KT).toFixed(2), ageMin: age, heard: true }, stability: null, mix: null, possible }).members;
	const heard = warned(envelope({ sources, grid: d.grid, members, points: sites, level: 1, travel: TRAVEL_HOURS }).votes);
	assert.deepEqual(truth.filter((i) => !heard.includes(i)), []);
	assert.equal(truth.length, cached.truth.count);
	assert.equal(heard.length, cached.cases.find((/** @type {any} */ c) => c.id === 'heard').list);
	console.log(`  NOx ≥ 1, 08:00: true ${truth.length}, heard 260° (${age} min) ${heard.length}, ${members.length} weathers`);
});

test('real data, the 07:00-local hour (round 4): truth 260°, heard 310° 15 min before, the age-correct cone misses 0 true NOx sites (the round-3 cone missed some)', () => {
	const d = readJson('../../../static/plume/rotterdam.json');
	const ep = unpackEpisode(readJson('../../../static/plume/episode-2017-01.json'));
	const k = ep.hours.findIndex((/** @type {any} */ x) => x.t === '2017-01-24T06:00Z');
	const h = ep.hours[k];
	const said = ep.hours[k - 1];
	assert.deepEqual([h.direction, said.direction], [260, 310]);
	const sites = d.sites.map((/** @type {any[]} */ [x, y]) => ({ x, y }));
	const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions.NOx ?? 0) }));
	const [f] = gridConcentration({ sources, grid: d.grid, met: { u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix }, travel: TRAVEL_HOURS });
	const truth = sites.map((/** @type {any} */ p, /** @type {number} */ i) => (sample(f, d.grid, p.x, p.y) >= 1 ? i : -1)).filter((/** @type {number} */ i) => i >= 0);
	const kt = Math.round(said.u10 / KT);
	const know = { wind: { direction: said.direction, u10: Math.max(kt * KT, 0.5), ageMin: 15, heard: true }, stability: null, mix: null, possible: possibleClasses(Date.parse(h.t), d.origin.lon, d.origin.lat) };
	const now = warned(envelope({ sources, grid: d.grid, members: plausibleWeather(know).members, points: sites, level: 1, travel: TRAVEL_HOURS }).votes);
	const old = warned(envelope({ sources, grid: d.grid, members: plausibleWeather(know, { heardHour: 0 }).members, points: sites, level: 1, travel: TRAVEL_HOURS }).votes);
	const missedNow = truth.filter((/** @type {number} */ i) => !now.includes(i)).length;
	const missedOld = truth.filter((/** @type {number} */ i) => !old.includes(i)).length;
	assert.ok(truth.length > 0);
	assert.equal(missedNow, 0);
	assert.ok(missedOld > 0, 'the round-3 cone should miss sites here');
	console.log(`  07:00 local, NOx ≥ 1: true ${truth.length}; missed with the age-correct cone ${missedNow}, with the round-3 cone ${missedOld}; list ${now.length} vs ${old.length}`);
});
