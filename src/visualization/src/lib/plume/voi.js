// Value of information in a blackout: which missing input (wind direction, speed, stability
// class, lid) would shrink the warning list most if it became known, and the call order a set of
// members gives. Pure functions, no Node or browser APIs: usable in the page, the worker and the
// scripts (scripts/voi.mjs, scripts/voi-sweep.mjs).
//
// Members are the ensemble's plain objects ({ u10, direction, stability, mix? }); `hits` is one
// bitset per member over the sites (bit i set: the member puts site i at or above the level).
// envelope() in ensemble.js keeps only votes; the panel needs these bitsets (members × ⌈sites/32⌉
// words, about 0.7 MB for 4,140 members and 1,369 sites).

import { WEIGHT_SHAPES, callOrder as rankSites } from './ensemble.js';

/** Number of set bits in a 32-bit word. @param {number} v */
export const pop = (v) => {
	v -= (v >>> 1) & 0x55555555;
	v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
	return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};

/** Words per member bitset. @param {number} sites */
export const wordsFor = (sites) => Math.ceil(sites / 32);

/**
 * Size of the union of the members' hit sets.
 * @param {Uint32Array} hits members × words bits, member m at [m·words, (m+1)·words)
 * @param {number} words @param {Iterable<number>} idx member indices
 * @param {Uint32Array} [acc] scratch, length words (returned filled with the union)
 */
export function unionSize(hits, words, idx, acc = new Uint32Array(words)) {
	acc.fill(0);
	for (const m of idx) for (let w = 0; w < words; w++) acc[w] |= hits[m * words + w];
	let n = 0;
	for (let w = 0; w < words; w++) n += pop(acc[w]);
	return n;
}

/**
 * Expected list size if one input becomes known, per input, and the input that shrinks it most.
 * E[list | X known] = Σ_x w(x) · |union of the members with X = x| / Σ_x w(x).
 * @param {object} o
 * @param {Record<string, any>[]} o.members the members of the current state (plain objects)
 * @param {Uint32Array} o.hits their hit bitsets (members × words), same order
 * @param {number} o.words
 * @param {string[]} o.inputs keys of the members that are still unknown, e.g. ['direction', 'u10', 'stability', 'mix']
 * @param {Record<string, (v: any) => number>} [o.weights] per input, the weight of a value (renormalised over the
 *   values present); missing = uniform. An input with one value only, or no positive weight, is left out.
 * @returns {{ now: number, expected: Record<string, number>, best: string | null }}
 *   now: the list size today; best: the input with the smallest expected list (null if none)
 */
export function valueOfInformation({ members, hits, words, inputs, weights = {} }) {
	const acc = new Uint32Array(words);
	const now = unionSize(hits, words, members.keys(), acc);
	/** @type {Record<string, number>} */
	const expected = {};
	for (const key of inputs) {
		/** @type {Map<any, number[]>} */
		const groups = new Map();
		members.forEach((m, i) => {
			const v = m[key];
			if (!groups.has(v)) groups.set(v, []);
			/** @type {number[]} */ (groups.get(v)).push(i);
		});
		if (groups.size < 2) continue;
		const wf = weights[key] ?? (() => 1);
		let wsum = 0;
		let e = 0;
		for (const [v, idx] of groups) {
			const w = Math.max(0, wf(v) || 0);
			if (!w) continue;
			wsum += w;
			e += w * unionSize(hits, words, idx, acc);
		}
		if (wsum > 0) expected[key] = e / wsum;
	}
	let best = null;
	for (const k of Object.keys(expected)) if (best === null || expected[k] < expected[best]) best = k;
	return { now, expected, best };
}

// One home for the shared pieces: the angle, the weight shapes and the ranking live in
// ensemble.js (the app's code path). This file only adds the bitset bookkeeping the scripts need,
// so the stage's call order, Prokino's rank and the right calls all come from one function.
export { angleBetween } from './ensemble.js';

/**
 * Weight of a heard member by its distance Δ (degrees) from the heard direction: the app's own
 * WEIGHT_SHAPES (uniform, tri30, tri45; ASSUMED shapes, see ensemble.js). The round-3 extras tri20
 * and gauss10 are retired: they gave the same right calls within a point.
 * @type {Record<string, (delta: number) => number>}
 */
export const HEARD_WEIGHTS = WEIGHT_SHAPES;

/**
 * Call order from bitsets: sites ranked by the weighted share of members that flag them, highest
 * first; ties by `peak`, then by site index. The ranking itself is ensemble.js callOrder (the
 * app's); this only turns the bitsets into its { votes, score, peak }. Sites with no weighted
 * vote are left out (in the app they still sit on the list, ranked after, by peak).
 * @param {Uint32Array} hits @param {number} words @param {number} sites
 * @param {ArrayLike<number>} w weight per member (0 = not in the state, or outside the shape)
 * @param {ArrayLike<number>} [peak] per site, the tie-break
 * @returns {number[]} site indices
 */
export function callOrder(hits, words, sites, w, peak) {
	const score = new Float64Array(sites);
	const votes = new Uint32Array(sites);
	for (let m = 0; m < w.length; m++) {
		const wm = w[m];
		if (!(wm > 0)) continue;
		for (let x = 0; x < words; x++) {
			let b = hits[m * words + x];
			while (b) {
				const lo = b & -b;
				const i = x * 32 + (31 - Math.clz32(lo));
				score[i] += wm;
				votes[i]++;
				b ^= lo;
			}
		}
	}
	return rankSites({ votes, score, peak: peak ?? new Float32Array(sites) }, true).filter((i) => score[i] > 0);
}

/**
 * Right calls: of the first `n` sites of an order, how many are in the true set; and how many
 * were possible (min(n, |true set|)).
 * @param {number[]} order site indices @param {(i: number) => boolean} isTrue @param {number} trueCount
 * @param {number} [n] calls on the phone page (ASSUMED 30: one caller, about 3 minutes a call)
 */
export function rightCalls(order, isTrue, trueCount, n = 30) {
	let hit = 0;
	for (const i of order.slice(0, n)) if (isTrue(i)) hit++;
	return { hit, possible: Math.min(n, trueCount) };
}
