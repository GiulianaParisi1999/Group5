// Turns the text of an ATIS broadcast (as an offline speech-to-text model writes it) into a wind
// the plume model can use. No network. Meant for the blackout demo: the airport's ATIS
// "Rotterdam Information" (128.565 MHz, H24 per the LVNL eAIP) still speaks the wind when the
// Internet is down; a local Whisper model turns the voice into text; this parser reads the wind.
//
//   node scripts/atis-parse.js "This is Rotterdam Information Kilo ... wind 270 degrees, 4 knots ..."
//   node scripts/atis-parse.js --test        run the built-in examples
//   echo "<text>" | node scripts/atis-parse.js
//
// Output (JSON): { info, time, calm, variable, dirDeg, dirFromDeg, dirToDeg, speedKt, gustKt,
//                  speedMs, gustMs, heard }  — null where the broadcast did not say it.
//
// Caveats, said out loud: ATIS wind is a 2-minute mean in degrees MAGNETIC [assumed, ICAO
// practice for ATIS/tower winds, not checked for EHRD]; KNMI and the plume model use degrees TRUE.
// Pass --variation=<deg east> to convert (magnetic variation at Rotterdam is small, about 1–2° E
// [assumed, not checked]; within the model's 10° bins). The parser never guesses: if it hears no
// wind, it returns nulls and the page must fall back down its ladder.

import { normalise, parseAtis } from '../src/lib/plume/atis.js';

export { normalise, parseAtis };

const EXAMPLES = [
	// whisper-cli (ggml-large-v3-turbo) on data/blackout/atis-sample-synthetic.m4a, run offline on the team laptop
	['This is Rotterdam Information Kilo. Time 0655. Runway in use 2-4. Transition level 5-0. Wind 270 degrees. 4 knots. Visibility 3000 meters. Mist.', { info: 'kilo', time: '0655', dirDeg: 270, speedKt: 4 }],
	// the same clip with radio-band filtering and white noise added
	['This is Rotterdam Information Kilo. Time 0655. Runway in U24. Transition level 50. Wind 270 degrees. 4 knots. Visibility 3000 meters.', { dirDeg: 270, speedKt: 4 }],
	// spoken digits, as a model may also write them
	['information lima time one two two five wind two three zero degrees one two knots gusting two five knots cavok', { info: 'lima', time: '1225', dirDeg: 230, speedKt: 12, gustKt: 25 }],
	['wind calm visibility 800 metres fog', { calm: true, speedKt: 0, dirDeg: null }],
	['wind variable 3 knots temperature minus 1', { variable: true, dirDeg: null, speedKt: 3 }],
	['wind 090 degrees 6 knots variable between 060 and 120 degrees visibility 10 kilometres', { dirDeg: 90, speedKt: 6, variable: true, dirFromDeg: 60, dirToDeg: 120 }],
	['runway in use 24 transition level 50 visibility 2000 metres', { dirDeg: null, speedKt: null, heard: null }]
];

function test() {
	let bad = 0;
	for (const [text, want] of EXAMPLES) {
		const got = parseAtis(/** @type {string} */ (text));
		for (const [k, v] of Object.entries(/** @type {object} */ (want))) {
			if (/** @type {any} */ (got)[k] !== v) {
				bad++;
				console.log(`FAIL ${k}: want ${v}, got ${/** @type {any} */ (got)[k]}  ←  ${text}`);
			}
		}
	}
	console.log(bad ? `${bad} check(s) failed` : `all ${EXAMPLES.length} examples pass`);
	process.exit(bad ? 1 : 0);
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
	const args = process.argv.slice(2);
	if (args.includes('--test')) test();
	else {
		const variation = Number((args.find((a) => a.startsWith('--variation=')) ?? '--variation=0').split('=')[1]);
		const text = args.filter((a) => !a.startsWith('--')).join(' ');
		const run = (/** @type {string} */ t) => console.log(JSON.stringify(parseAtis(t, { variation }), null, 1));
		if (text) run(text);
		else {
			let buf = '';
			process.stdin.on('data', (d) => (buf += d));
			process.stdin.on('end', () => run(buf));
		}
	}
}
