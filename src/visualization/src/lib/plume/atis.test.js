import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KT, parseAtis, refusal, validDirection } from './atis.js';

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
	assert.equal(parseAtis('wind 360 degrees 5 knots', { variation: 2 }).dirDeg, 2);
	assert.equal(parseAtis('wind 350 degrees 5 knots', { variation: 10 }).dirDeg, 360);
	assert.equal(parseAtis('wind 270 degrees 5 knots', { variation: 2 }).dirDeg, 272);
});

// The data scout's six whisper transcripts (blackout round 2): synthetic voices, band-passed and
// noised, transcribed offline. `safe` is what a parser that never guesses must return.
const CASES = JSON.parse(readFileSync(new URL('../../../../../data/blackout/atis-whisper-cases.json', import.meta.url), 'utf8')).cases;

for (const c of CASES) {
	test(`ATIS whisper case, ${c.voice}: "${c.said}"`, () => {
		const a = parseAtis(c.whisper);
		for (const [k, v] of Object.entries(c.safe)) {
			if (k === 'note') continue;
			assert.equal(/** @type {any} */ (a)[k], v, `${k} for "${c.whisper}"`);
		}
	});
}

test('ATIS: the six whisper cases are all there, and "to niner 0" is never read as 90°', () => {
	assert.equal(CASES.length, 6);
	const misheard = parseAtis(CASES[3].whisper);
	assert.equal(misheard.dirDeg, null);
	assert.equal(misheard.gustKt, null);
	assert.equal(misheard.speedKt, 12);
});

test('ATIS: a direction is three digits ending in 0, 010–360; a gust only above the mean', () => {
	for (const d of ['010', '090', '270', '360']) assert.ok(validDirection(d), d);
	for (const d of ['90', '275', '370', '000', '1600']) assert.ok(!validDirection(d), d);
	assert.equal(parseAtis('wind 90 degrees 4 knots').dirDeg, null);
	assert.equal(parseAtis('wind 275 degrees 4 knots').dirDeg, null);
	assert.equal(parseAtis('wind 370 degrees 4 knots').dirDeg, null);
	assert.equal(parseAtis('wind 090 degrees 4 knots').dirDeg, 90);
	assert.equal(parseAtis('wind 260 degrees 12 knots gusting 22 knots').gustKt, 22);
	assert.equal(parseAtis('wind 260 degrees 12 knots gusting 12 knots').gustKt, null);
	assert.equal(parseAtis('wind 260 degrees 12 knots gusting to 2 knots').gustKt, null);
});

test('ATIS refusal (round 5): "to niner 0" gives the stage message, a good wind gives none', () => {
	const r = refusal(parseAtis('Wind to niner 0 degrees, 4 knots'));
	assert.equal(r, "Direction unclear (heard 'to 90'): not used. Type it or listen again.");
	assert.equal(refusal(parseAtis(CASES[3].whisper))?.startsWith('Direction unclear'), true);
	assert.equal(refusal(parseAtis('Wind 260 degrees. 4 knots')), null);
	assert.equal(refusal(parseAtis('wind calm')), 'Calm heard: no direction, the cone stays open.');
	assert.equal(refusal(parseAtis('wind variable 3 knots')), 'Variable wind heard: no direction, the cone stays open.');
	assert.equal(refusal(parseAtis('visibility 3000 meters')), 'No wind found in the text. Type it, or the page keeps the held reading.');
});
