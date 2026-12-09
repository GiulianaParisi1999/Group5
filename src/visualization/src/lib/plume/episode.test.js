// Run with: npm test (node --test). Expected values are worked out by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { correlation, isStagnant, rankCorrelation, summarise, unpackEpisode } from './episode.js';

test('correlation skips missing hours: (1,2,3,–) against (2,4,6,9) is 1', () => {
	assert.equal(correlation([1, 2, 3, null], [2, 4, 6, 9]), 1);
	assert.ok(Number.isNaN(correlation([1, 2], [1, 2])));
});

test('rank correlation: same order is 1, reversed is −1, one swap of four is 0.8', () => {
	assert.equal(rankCorrelation([1, 2, 3, 4], [10, 20, 30, 40]), 1);
	assert.equal(rankCorrelation([1, 2, 3, 4], [4, 3, 2, 1]), -1);
	// Ranks (1,2,3,4) against (1,3,2,4): 1 − 6·(0+1+1+0) / (4·15) = 0.8.
	assert.ok(Math.abs(rankCorrelation([11.3, 5.4, 4.4, 4.2], [1.7, 0.65, 0.67, 0.02]) - 0.8) < 1e-9);
});

test('a stagnant hour has light wind and a low lid (with the urban floor)', () => {
	const ep = unpackEpisode({
		format: 'plume-episode',
		version: 1,
		hours: [
			['2017-01-22T00:00Z', 90, 0.5, 'F', 15, 1],
			['2017-01-22T12:00Z', 200, 1, 'B', 300, 0],
			['2017-01-23T12:00Z', 200, 3, 'D', 100, 0]
		]
	});
	assert.deepEqual(ep.hours.map(isStagnant), [true, false, false]);
	assert.equal(ep.hours[0].calm, true);
});

test('summarise counts people and sites above the level each hour, with the action applied', () => {
	// Two hours, two squares, one site. Group 0 (kept) + factor × group 1 (curtailed).
	const squares = [
		{ total: 100, young: 10, old: 20 },
		{ total: 50, young: 5, old: 5 }
	];
	const sites = [{ type: 'school' }];
	const sq = [new Float32Array([0.5, 0, 0.5, 0]), new Float32Array([1, 2, 0, 0.4])];
	const st = [new Float32Array([0, 0.9]), new Float32Array([2, 0])];
	const all = summarise({ sq, st, squares, sites, hours: 2, level: 1, factor: () => 1 });
	// Hour 0: 1.5 and 2 → both squares (150); hour 1: 0.5 and 0.4 → none. Site: 2, then 0.9.
	assert.equal(all.personHours, 150);
	assert.equal(all.youngHours, 15);
	assert.equal(all.siteHours[0], 1);
	assert.equal(all.siteFirst[0], 0);
	// Halve group 1 in hour 0: 1.0 and 1.0 → still both; site 1.0 → still above.
	assert.equal(summarise({ sq, st, squares, sites, hours: 2, level: 1, factor: (k) => (k === 0 ? 0.5 : 1) }).personHours, 150);
	// Cut it all in hour 0: 0.5 and 0 → none.
	const cut = summarise({ sq, st, squares, sites, hours: 2, level: 1, factor: () => 0 });
	assert.equal(cut.personHours, 0);
	assert.equal(cut.siteHours[0], 0);
	assert.equal(cut.siteFirst[0], -1);
});
