import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COSTS, graph, nearestNode, route, summary } from './route.js';
import { modes } from '../../../scripts/street-exposure.js';

// A square: 0 → 1 → 3 is short and dirty, 0 → 2 → 3 is longer and clean; 2–3 is a footpath.
const net = {
	nodes: [[0, 0], [1, 0], [0, 1], [1, 1]],
	edges: [
		{ a: 0, b: 1, len: 100, nox: 1, walk: true, bike: true },
		{ a: 1, b: 3, len: 100, nox: 1, walk: true, bike: true },
		{ a: 0, b: 2, len: 120, nox: 0.1, walk: true, bike: true },
		{ a: 2, b: 3, len: 120, nox: 0.1, walk: true, bike: false }
	]
};

test('the shortest and the cleanest route differ when the clean way is longer', () => {
	const adj = graph(net, 'walk');
	assert.deepEqual(route(adj, net.edges, 0, 3, COSTS.shortest), [0, 1]);
	assert.deepEqual(route(adj, net.edges, 0, 3, COSTS.cleanest), [2, 3]);
	const s = summary(net.edges, [2, 3]);
	assert.equal(s.len, 240);
	assert.ok(Math.abs(s.dose - 24) < 1e-9);
});

test('cyclists keep off footpaths', () => {
	const adj = graph(net, 'bike');
	assert.deepEqual(route(adj, net.edges, 0, 3, COSTS.cleanest), [0, 1]);
});

test('unreachable nodes give no route, and points snap to the nearest street node', () => {
	const adj = graph({ ...net, edges: net.edges.slice(0, 1) }, 'walk');
	assert.equal(route(adj, net.edges, 0, 3, COSTS.shortest), null);
	assert.equal(nearestNode(net.nodes, graph(net, 'walk'), 0.9, 0.95), 3);
});

test('OSM tags decide who may use a way', () => {
	assert.deepEqual(modes({ highway: 'footway' }), { walk: true, bike: false });
	assert.deepEqual(modes({ highway: 'cycleway' }), { walk: true, bike: true });
	assert.deepEqual(modes({ highway: 'residential', access: 'private' }), { walk: false, bike: false });
	assert.deepEqual(modes({ highway: 'path', bicycle: 'designated' }), { walk: true, bike: true });
});
