// The demo hour, worked out once and cached: Tue 24 Jan 2017, the 08:00–09:00 local hour (episode
// hour 07:00 UTC, KNMI HH 8; stored wind 270°, 2 m/s, class E, ERA5 lid 40 m). Blackout round 3,
// both mentors: "story-hour.js … writes the cached demo hour".
//
//   node scripts/story-hour.js                 NOx ≥ 1 µg/m³ (the team's choice)
//   node scripts/story-hour.js PM10 5          another pollutant and level
//   node scripts/story-hour.js NOx 1 --no-write  print only
//
// The story, as the page plays it (SmogView.svelte, BlackoutPanel.svelte):
//   05:00 local  the station and the lid feed go silent; the last reading is the 04:00 UTC hour
//                (310°, 3 m/s).
//   07:45 local  the operator hears the airport's ATIS: "time 0645 … wind 260 degrees, 4 knots"
//                (data/blackout/atis-pitch-260.txt, the 06:00 UTC hour's stored wind is 260°).
//   08:00 hour   scored against the hour's own stored weather (270°), which the page does not
//                know. So the heard wind is NOT the true wind: no self-scoring.
// Cases (class and lid unknown in all of them, as in the blackout):
//   silent    no wind at all: every direction, the unknown speeds
//   held      the last station reading, 3 h old (cone ±120°)
//   heard     260°, 4 kt, heard before the hour starts. Round 4: the list cone is the 10-year p95
//             at the age to the END of the hour (ensemble.js heardHalfWidth: ±95° at 15 min), the
//             call order weighted toward 260° (tri30).
//   heard_r3  the same with the round-3 cone (broadcast age only, ±22.5°), to reconcile.
//   heard270  the round-2 case (heard = the hour's own 270°, fresh), ONLY to reconcile the old
//             numbers 1,239 / 1,279 / 1,301; it is circular and must not be used on stage.
// Per case: the list (sites any plausible weather puts at or above the level), the true list (the
// stored weather of the hour), how many true sites the list misses, and the right calls in the
// first 30 of the call order, uniform and weighted by direction (ensemble.js WEIGHT_SHAPES,
// ASSUMED shapes). Prokino Charlois KDV's rank in each order.
//
// Round 4: every case runs through the app's own envelope() (ensemble.js), and for silent, held
// and heard the envelope itself is cached (field, votes, peak, tri30 score, base64) with a
// planKey, so /smog shows those steps at once when its plan is exactly this one (SmogView.svelte).
// Per case also the value of information (voi.js): the expected list if one input became known.
//
// Offline: reads static/plume/rotterdam.json, static/plume/episode-2017-01.json and
// data/blackout/atis-pitch-260.txt. Writes data/plume/story-hour.json (tracked) and
// static/plume/story-hour.json (served). A few minutes.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from '../src/lib/plume/gaussian.js';
import { sample } from '../src/lib/plume/exposure.js';
import { TRAVEL_HOURS, unpackEpisode } from '../src/lib/plume/episode.js';
import { DEFAULT_SHAPE, WEIGHT_SHAPES, angleBetween, describe, envelope, memberWeights, planKey, plausibleWeather, possibleClasses, toBase64 } from '../src/lib/plume/ensemble.js';
import { valueOfInformation } from '../src/lib/plume/voi.js';
import { KT, parseAtis } from '../src/lib/plume/atis.js';

const args = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const pollutant = args[0] ?? 'NOx';
const level = Number(args[1] ?? 1);
const write = !process.argv.includes('--no-write');
const N = 30; // phone page length [ASSUMED in the concept: 1 caller, 3 min per call, 90 min]
const STORY = '2017-01-24T07:00Z';
const SILENT_FROM = '2017-01-24T04:00Z';
const PERSON = 'Prokino Charlois KDV';

const d = JSON.parse(readFileSync(new URL('../static/plume/rotterdam.json', import.meta.url), 'utf8'));
const ep = unpackEpisode(JSON.parse(readFileSync(new URL('../static/plume/episode-2017-01.json', import.meta.url), 'utf8')));
const clip = readFileSync(new URL('../../../data/blackout/atis-pitch-260.txt', import.meta.url), 'utf8').trim();
const k = ep.hours.findIndex((/** @type {any} */ h) => h.t === STORY);
const h = ep.hours[k];
const last = ep.hours.find((/** @type {any} */ x) => x.t === SILENT_FROM);
const atis = parseAtis(clip);
if (atis.dirDeg === null || atis.speedKt === null || !atis.time) throw new Error(`the clip gives no wind or time: ${clip}`);
const heardAt = Date.parse(`2017-01-24T${atis.time.slice(0, 2)}:${atis.time.slice(2)}:00Z`);
const heardAge = Math.round((Date.parse(h.t) - heardAt) / 60000);

const sites = d.sites.map((/** @type {any[]} */ [x, y, type, name], /** @type {number} */ i) => ({ i, x, y, type, name }));
const person = sites.find((/** @type {any} */ s) => s.name === PERSON);
const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions[pollutant] ?? 0) }));
const possible = possibleClasses(Date.parse(h.t), d.origin.lon, d.origin.lat);

const t0 = performance.now();
const points = sites.map((/** @type {any} */ p) => ({ x: p.x, y: p.y }));
const [tf] = gridConcentration({ sources, grid: d.grid, met: { u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix }, travel: TRAVEL_HOURS });
const truth = sites.filter((/** @type {any} */ s) => sample(tf, d.grid, s.x, s.y) >= level);
const truthSet = new Set(truth.map((/** @type {any} */ s) => s.i));

const heardWind = { direction: atis.dirDeg, u10: +(atis.speedKt * KT).toFixed(2), ageMin: heardAge, heard: true };
const cases = [
	{ id: 'silent', label: 'no wind at all (station silent, nothing heard)', wind: null, cache: true },
	{ id: 'held', label: `last station reading ${last.direction}°, ${last.u10} m/s, 3 h old`, wind: { direction: last.direction, u10: last.u10, calm: last.calm, ageMin: 180 }, cache: true },
	{ id: 'heard', label: `heard ${atis.dirDeg}°, ${atis.speedKt} kt at ${atis.time} UTC, ${heardAge} min before the hour; list cone aged to the end of the hour`, wind: heardWind, cache: true },
	{ id: 'heard_r3', label: 'RECONCILIATION ONLY: the same heard wind with the round-3 cone (broadcast age only)', wind: heardWind, opts: { heardHour: 0 } },
	{ id: 'heard270', label: 'CIRCULAR, reconciliation only: heard = the hour\'s own 270°, 4 kt, fresh', wind: { direction: 270, u10: +(4 * KT).toFixed(2), ageMin: 0, heard: true } }
];
const words = Math.ceil(sites.length / 32);

const out = [];
for (const c of cases) {
	const plan = plausibleWeather({ wind: c.wind, stability: null, mix: null, possible }, c.opts);
	// The app's code path: envelope() with the DEFAULT_SHAPE weights (a heard wind) or none (held
	// and silent: in the page only a heard wind is weighted), plus the members' bitsets.
	const appWeights = c.wind?.heard ? memberWeights(plan.members, c.wind.direction, DEFAULT_SHAPE) : undefined;
	const env = /** @type {Required<ReturnType<typeof envelope>>} */ (envelope({ sources, grid: d.grid, members: plan.members, points, level, travel: TRAVEL_HOURS, weights: appWeights, bits: true }));
	const { votes, peak, hits } = env;
	const on = (/** @type {number} */ m, /** @type {number} */ i) => (hits[m * words + (i >> 5)] >>> (i & 31)) & 1;
	const list = sites.filter((/** @type {any} */ s) => votes[s.i] > 0);
	const missed = truth.filter((/** @type {any} */ s) => votes[s.i] === 0).length;
	/** @type {Record<string, any>} */
	const orders = {};
	for (const [shape, f] of Object.entries(WEIGHT_SHAPES)) {
		// Weights by distance from the wind the page holds (heard or held); none without a wind.
		const w = plan.members.map((m) => (c.wind ? f(angleBetween(m.direction, c.wind.direction)) : 1));
		const total = w.reduce((a, b) => a + b, 0);
		const score = new Float64Array(sites.length);
		plan.members.forEach((_, m) => {
			if (w[m]) for (let i = 0; i < sites.length; i++) if (on(m, i)) score[i] += w[m];
		});
		const order = sites
			.map((/** @type {any} */ x) => x.i)
			.filter((/** @type {number} */ i) => votes[i] > 0)
			.sort((/** @type {number} */ a, /** @type {number} */ b) => score[b] - score[a] || peak[b] - peak[a] || a - b);
		const top = order.slice(0, N);
		orders[shape] = {
			rightOf30: top.filter((i) => truthSet.has(i)).length,
			personRank: person ? order.indexOf(person.i) + 1 || null : null,
			top30: top.map((i) => ({ i, name: sites[i].name, type: sites[i].type, share: +(score[i] / total).toFixed(4), right: truthSet.has(i) }))
		};
	}
	// Value of information (voi.js): the expected list if one input became known, uniform over its values.
	const inputs = ['direction', 'u10', 'stability', 'mix'];
	const voi = valueOfInformation({ members: plan.members, hits, words, inputs });
	const entry = /** @type {Record<string, any>} */ ({ id: c.id, label: c.label, knowledge: c.wind, sets: describe(plan), half: +plan.half.toFixed(1), members: plan.members.length, list: list.length, missed, orders, voi: { now: voi.now, best: voi.best, expected: Object.fromEntries(Object.entries(voi.expected).map(([k, v]) => [k, Math.round(v)])) } });
	if (c.cache) {
		const center = c.wind?.heard ? c.wind.direction : null;
		entry.cache = {
			key: planKey(plan, { t: h.t, pollutant, level, center, shape: center === null ? null : DEFAULT_SHAPE }),
			field: toBase64(env.field),
			votes: toBase64(env.votes),
			peak: toBase64(env.peak),
			score: toBase64(env.score)
			// The bitsets are not cached (1.1 MB for the heard case alone): the page shows `voi` above.
		};
	}
	out.push(entry);
	console.log(`${c.id.padEnd(9)} ±${plan.half.toFixed(1)}° ${String(plan.members.length).padStart(5)} weathers, list ${String(list.length).padStart(5)}, missed ${missed} of ${truth.length}; right of ${N}: ${Object.entries(orders).map(([s, o]) => `${s} ${o.rightOf30}`).join(', ')}; ${PERSON} rank ${Object.entries(orders).map(([s, o]) => `${s} #${o.personRank ?? '–'}`).join(', ')}; VOI best ${voi.best} (${Object.entries(voi.expected).map(([k, v]) => `${k} ${Math.round(v)}`).join(', ')})`);
}

const result = {
	format: 'story-hour',
	version: 2,
	generated: 'scripts/story-hour.js (blackout round 4, wind engineer)',
	hour: { t: h.t, local: '08:00–09:00 local, Tue 24 Jan 2017', stored: { direction: h.direction, u10: h.u10, stability: h.stability, mix: h.mix } },
	pollutant,
	level,
	possibleClasses: possible,
	silentFrom: { t: last.t, direction: last.direction, u10: last.u10 },
	clip: { file: 'data/blackout/atis-pitch-260.txt', text: clip, parsed: { dirDeg: atis.dirDeg, speedKt: atis.speedKt, time: atis.time }, ageMin: heardAge },
	phonePage: N,
	person: person ? { name: PERSON, i: person.i, inTrueList: truthSet.has(person.i) } : null,
	truth: { count: truth.length, byType: truth.reduce((/** @type {Record<string, number>} */ a, /** @type {any} */ s) => ((a[s.type] = (a[s.type] ?? 0) + 1), a), {}), sites: truth.map((/** @type {any} */ s) => s.i) },
	weightShapes: { note: 'ASSUMED direction weights for the call order (ensemble.js WEIGHT_SHAPES); the list itself is unweighted', shapes: Object.keys(WEIGHT_SHAPES), app: DEFAULT_SHAPE },
	grid: { nx: d.grid.nx, ny: d.grid.ny },
	cases: out,
	seconds: +((performance.now() - t0) / 1000).toFixed(1)
};
console.log(`true list ${truth.length} (${JSON.stringify(result.truth.byType)}); ${PERSON} in the true list: ${result.person?.inTrueList}; ${result.seconds} s`);
if (write && pollutant === 'NOx' && level === 1) {
	const json = JSON.stringify(result);
	writeFileSync(new URL('../../../data/plume/story-hour.json', import.meta.url), json);
	mkdirSync(new URL('../static/plume/', import.meta.url), { recursive: true });
	writeFileSync(new URL('../static/plume/story-hour.json', import.meta.url), json);
	console.log(`wrote data/plume/story-hour.json and static/plume/story-hour.json (${(json.length / 1024).toFixed(0)} kB)`);
}
