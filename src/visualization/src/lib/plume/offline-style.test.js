import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { networkUrls, offlineStyle } from './offline-style.js';

const wijken = JSON.parse(readFileSync(new URL('../../../../../data/blackout/cbs-wijken-2024.geojson', import.meta.url), 'utf8'));

test('offline style: no tiles, glyphs, sprite or source URL, and no symbol layer (labels need glyphs)', () => {
	for (const style of [offlineStyle(wijken), offlineStyle(null)]) {
		assert.deepEqual(networkUrls(style), []);
		assert.equal(/** @type {any} */ (style).glyphs, undefined);
		assert.equal(/** @type {any} */ (style).sprite, undefined);
		assert.ok(style.layers.every((l) => l.type !== 'symbol'));
	}
	// The style the app had: OpenFreeMap fetches tiles, glyphs and sprite.
	assert.equal(networkUrls({ glyphs: 'https://x/{fontstack}/{range}.pbf', sprite: 'https://x/sprite', sources: { a: { url: 'https://x/tiles.json' } } }).length, 3);
});

test('offline style: the wijk outlines are inline GeoJSON polygons inside the model domain', () => {
	const style = offlineStyle(wijken);
	const src = /** @type {any} */ (style.sources.wijken);
	assert.equal(typeof src.data, 'object');
	assert.ok(src.data.features.length > 100, `${src.data.features.length} wijken`);
	assert.ok(src.data.features.every((/** @type {any} */ f) => /Polygon/.test(f.geometry.type)));
	const charlois = src.data.features.find((/** @type {any} */ f) => /Charlois/.test(f.properties.name));
	assert.ok(charlois, 'Charlois is on the map');
	assert.deepEqual(
		style.layers.map((l) => l.id),
		['bg', 'wijk-fill', 'wijk-line']
	);
});
