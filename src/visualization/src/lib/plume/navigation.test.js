import { test } from 'node:test';
import assert from 'node:assert/strict';

// Every former page is now a layer of the one map workspace at /; old links open it with that layer on.
const REDIRECTS = {
	plume: '/?layers=plume',
	weather: '/?layers=wind',
	city: '/?layers=city',
	industry: '/?layers=factories,land',
	pollutants: '/?layers=evaluation,land',
	windsim: '/?layers=plume'
};

for (const [route, location] of Object.entries(REDIRECTS)) {
	test(`/${route} opens the workspace with its layer on`, async () => {
		const { load } = await import(`../../routes/${route}/+page.js`);
		assert.throws(() => load(), (error) => error.status === 307 && error.location === location);
	});
}

test('the layer parameter selects layers, with a default and an explicit "none"', async () => {
	const { parseLayers, layersParam, DEFAULT_ON } = await import('../workspace/themes.js');
	const fallback = parseLayers(null);
	assert.deepEqual(Object.keys(fallback).filter((k) => fallback[k]), DEFAULT_ON);
	const some = parseLayers('wind,evaluation,unknown');
	assert.deepEqual(Object.keys(some).filter((k) => some[k]), ['wind', 'evaluation']);
	assert.equal(layersParam(parseLayers('none')), 'none');
	assert.equal(layersParam(some), 'wind,evaluation');
});
