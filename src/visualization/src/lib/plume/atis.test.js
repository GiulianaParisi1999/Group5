import { test } from 'node:test';
import assert from 'node:assert/strict';
import { KT, parseAtis } from './atis.js';

// The examples of scripts/atis-parse.js, which now imports this module.
test('ATIS: the demo clip as whisper wrote it, clean and with radio noise', () => {
	const a = parseAtis('This is Rotterdam Information Kilo. Time 0655. Runway in use 2-4. Transition level 5-0. Wind 270 degrees. 4 knots. Visibility 3000 meters. Mist.');
	assert.equal(a.info, 'kilo');
	assert.equal(a.time, '0655');
	assert.equal(a.dirDeg, 270);
	assert.equal(a.speedKt, 4);
	assert.equal(a.speedMs, +(4 * KT).toFixed(1));
	const b = parseAtis('This is Rotterdam Information Kilo. Time 0655. Runway in U24. Transition level 50. Wind 270 degrees. 4 knots. Visibility 3000 meters.');
	assert.deepEqual([b.dirDeg, b.speedKt], [270, 4]);
});

test('ATIS: spoken digits, gusts, calm, variable, a range, and no wind at all', () => {
	const s = parseAtis('information lima time one two two five wind two three zero degrees one two knots gusting two five knots cavok');
	assert.deepEqual([s.info, s.time, s.dirDeg, s.speedKt, s.gustKt], ['lima', '1225', 230, 12, 25]);
	const c = parseAtis('wind calm visibility 800 metres fog');
	assert.deepEqual([c.calm, c.speedKt, c.dirDeg], [true, 0, null]);
	const v = parseAtis('wind variable 3 knots temperature minus 1');
	assert.deepEqual([v.variable, v.dirDeg, v.speedKt], [true, null, 3]);
	const r = parseAtis('wind 090 degrees 6 knots variable between 060 and 120 degrees visibility 10 kilometres');
	assert.deepEqual([r.dirDeg, r.speedKt, r.variable, r.dirFromDeg, r.dirToDeg], [90, 6, true, 60, 120]);
	const n = parseAtis('runway in use 24 transition level 50 visibility 2000 metres');
	assert.deepEqual([n.dirDeg, n.speedKt, n.heard], [null, null, null]);
});

test('ATIS: magnetic variation is added when given', () => {
	assert.equal(parseAtis('wind 358 degrees 5 knots', { variation: 2 }).dirDeg, 360);
	assert.equal(parseAtis('wind 270 degrees 5 knots', { variation: 2 }).dirDeg, 272);
});
