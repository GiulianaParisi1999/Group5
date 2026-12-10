import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pop, unionSize, valueOfInformation, angleBetween, HEARD_WEIGHTS, callOrder, rightCalls, wordsFor } from './voi.js';
import { WEIGHT_SHAPES, angleBetween as appAngle, callOrder as appOrder } from './ensemble.js';

/** Bitsets from lists of site indices. @param {number[][]} sets @param {number} sites */
function bits(sets, sites) {
	const words = wordsFor(sites);
	const hits = new Uint32Array(sets.length * words);
	sets.forEach((s, m) => s.forEach((i) => (hits[m * words + (i >> 5)] |= 1 << (i & 31))));
	return { hits, words };
}

test('pop and unionSize count bits across words', () => {
	assert.equal(pop(0), 0);
	assert.equal(pop(0xffffffff), 32);
	assert.equal(pop(0b1011), 3);
	const { hits, words } = bits([[0, 33, 40], [33, 64], []], 70);
	assert.equal(words, 3);
	assert.equal(unionSize(hits, words, [0]), 3);
	assert.equal(unionSize(hits, words, [0, 1]), 4);
	assert.equal(unionSize(hits, words, [2]), 0);
});

// Four winds × two classes. Each direction reaches its own quarter of 40 sites; class F reaches
// one site further than D. Knowing the direction cuts the list to a quarter; knowing the class
// cuts almost nothing.
const sites = 40;
/** @type {{ direction: number, stability: string }[]} */
const members = [];
/** @type {number[][]} */
const sets = [];
for (const direction of [0, 90, 180, 270])
	for (const stability of ['D', 'F']) {
		members.push({ direction, stability });
		const q = direction / 90;
		const s = [];
		for (let i = q * 10; i < q * 10 + (stability === 'F' ? 10 : 9); i++) s.push(i);
		sets.push(s);
	}
const { hits, words } = bits(sets, sites);

test('valueOfInformation: the direction is worth most', () => {
	const v = valueOfInformation({ members, hits, words, inputs: ['direction', 'stability'] });
	assert.equal(v.now, 40);
	assert.equal(v.expected.direction, 10);
	assert.equal(v.expected.stability, (36 + 40) / 2);
	assert.equal(v.best, 'direction');
});

test('valueOfInformation: weights are renormalised; a single-valued input is left out', () => {
	// all weight on 0°: E = |union at 0°| = 10, whatever the scale
	const v = valueOfInformation({ members, hits, words, inputs: ['direction'], weights: { direction: (d) => (d === 0 ? 5 : 0) } });
	assert.equal(v.expected.direction, 10);
	const one = members.filter((m) => m.direction === 0);
	const sub = bits(sets.slice(0, 2), sites);
	const w = valueOfInformation({ members: one, hits: sub.hits, words: sub.words, inputs: ['direction', 'stability'] });
	assert.equal(w.expected.direction, undefined);
	assert.equal(w.best, 'stability');
	// no positive weight: the input is left out, not counted as 0
	const z = valueOfInformation({ members, hits, words, inputs: ['direction'], weights: { direction: () => 0 } });
	assert.equal(z.best, null);
});

test('angleBetween wraps around north', () => {
	assert.equal(angleBetween(350, 10), 20);
	assert.equal(angleBetween(10, 350), 20);
	assert.equal(angleBetween(90, 270), 180);
	assert.equal(angleBetween(260, 270), 10);
});

test('heard weights are the app\'s WEIGHT_SHAPES: 1 at the heard value, falling', () => {
	assert.equal(HEARD_WEIGHTS, WEIGHT_SHAPES);
	assert.equal(angleBetween, appAngle);
	for (const [name, f] of Object.entries(HEARD_WEIGHTS)) {
		assert.equal(f(0), 1, name);
		assert.ok(f(10) <= f(5) && f(20) <= f(10), name);
	}
	assert.ok(Math.abs(HEARD_WEIGHTS.tri30(15) - 0.5) < 1e-12);
	assert.equal(HEARD_WEIGHTS.tri30(30), 0);
	assert.equal(HEARD_WEIGHTS.uniform(20), 1);
});

test('callOrder on bitsets gives the app\'s order (ensemble.js callOrder) for the same votes', () => {
	const b = bits([[0, 1, 2], [1, 2, 3], [2, 3, 4]], 5);
	const w = [0.1, 0.5, 1];
	const score = [0.1, 0.6, 1.6, 1.5, 1];
	const peak = [0, 1, 5, 2, 0];
	assert.deepEqual(callOrder(b.hits, b.words, 5, w, peak), appOrder({ votes: [1, 2, 3, 2, 1], score, peak }, true));
});

test('callOrder ranks by weighted votes, ties by index; rightCalls counts the first n', () => {
	// three members: A flags 0,1,2; B flags 1,2,3; C flags 2,3,4
	const b = bits([[0, 1, 2], [1, 2, 3], [2, 3, 4]], 5);
	assert.deepEqual(callOrder(b.hits, b.words, 5, [1, 1, 1]), [2, 1, 3, 0, 4]);
	// weight toward C: 4 and 3 move up
	assert.deepEqual(callOrder(b.hits, b.words, 5, [0.1, 0.5, 1]), [2, 3, 4, 1, 0]);
	// a member with weight 0 is not in the state: site 0 drops out
	assert.deepEqual(callOrder(b.hits, b.words, 5, [0, 1, 1]), [2, 3, 1, 4]);
	// ties broken by the peak value: site 1 before 3 by index, 3 before 1 by peak
	assert.deepEqual(callOrder(b.hits, b.words, 5, [1, 1, 1]).slice(1, 3), [1, 3]);
	assert.deepEqual(callOrder(b.hits, b.words, 5, [1, 1, 1], [0, 1, 5, 2, 0]).slice(1, 3), [3, 1]);
	const truth = new Set([3, 4]);
	assert.deepEqual(rightCalls([2, 3, 4, 1, 0], (i) => truth.has(i), truth.size, 2), { hit: 1, possible: 2 });
	assert.deepEqual(rightCalls([2, 3, 4, 1, 0], (i) => truth.has(i), truth.size, 30), { hit: 2, possible: 2 });
});
