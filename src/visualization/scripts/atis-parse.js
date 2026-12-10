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

const KT = 0.514444; // m/s per knot

const WORDS = {
	zero: '0', oh: '0', one: '1', two: '2', three: '3', tree: '3', four: '4', fower: '4', five: '5', fife: '5',
	six: '6', seven: '7', eight: '8', nine: '9', niner: '9'
};

/** Lower-case, spell spoken digits as numerals, join "2-4" or "2 7 0" into "24" / "270". @param {string} text */
export function normalise(text) {
	let s = ` ${text.toLowerCase()} `.replace(/[,.;:]/g, ' ');
	s = s.replace(/\b(zero|oh|one|two|three|tree|four|fower|five|fife|six|seven|eight|nine|niner)\b/g, (w) => WORDS[/** @type {keyof typeof WORDS} */ (w)]);
	s = s.replace(/\b(\d)(?:[\s-]+(?=\d\b))/g, '$1'); // "2 7 0" or "2-7-0" → "270"
	s = s.replace(/(\d)\s*-\s*(\d)/g, '$1$2');
	s = s.replace(/\bknot\b/g, 'knots').replace(/\bdegree\b/g, 'degrees');
	return s.replace(/\s+/g, ' ').trim();
}

/**
 * @param {string} text  ATIS transcript
 * @param {{ variation?: number }} [opts] magnetic variation, degrees east (added to get true)
 */
export function parseAtis(text, opts = {}) {
	const v = opts.variation ?? 0;
	const s = normalise(text);
	const toTrue = (/** @type {number} */ d) => ((Math.round(d + v) % 360) + 360) % 360 || 360;
	const out = {
		info: /** @type {string | null} */ (null),
		time: /** @type {string | null} */ (null),
		calm: false,
		variable: false,
		dirDeg: /** @type {number | null} */ (null),
		dirFromDeg: /** @type {number | null} */ (null),
		dirToDeg: /** @type {number | null} */ (null),
		speedKt: /** @type {number | null} */ (null),
		gustKt: /** @type {number | null} */ (null),
		speedMs: /** @type {number | null} */ (null),
		gustMs: /** @type {number | null} */ (null),
		heard: /** @type {string | null} */ (null)
	};
	const info = s.match(/information ([a-z]+)/);
	if (info) out.info = info[1];
	const time = s.match(/\btime (\d{4})\b/);
	if (time) out.time = time[1];

	// The wind phrase runs from "wind" to the next item (visibility, cloud, cavok, temperature …).
	const w = s.match(/\b(?:surface )?wind\b(.*?)(?=\b(?:visibility|cavok|rvr|runway visual|cloud|few|scattered|broken|overcast|sky|temperature|dew ?point|qnh|transition|trend|nosig|acknowledge|$))/);
	if (!w) return out;
	const p = w[1].trim();
	out.heard = `wind ${p}`.trim();
	if (/\bcalm\b/.test(p)) {
		out.calm = true;
		out.speedKt = 0;
		out.speedMs = 0;
		return out;
	}
	const dir = p.match(/\b(\d{2,3}) degrees\b/);
	const vrb = /\bvariable\b/.test(p);
	const between = p.match(/variable between (\d{2,3})(?: degrees)? and (\d{2,3})/);
	const spd = p.match(/\b(\d{1,3}) knots\b/);
	const gust = p.match(/(?:gusting|gusts?|maximum)(?: to)? (\d{1,3})(?: knots)?/);
	if (dir && !(between && dir.index !== undefined && between.index !== undefined && dir.index > between.index)) out.dirDeg = toTrue(Number(dir[1]));
	if (vrb) out.variable = true;
	if (between) {
		out.dirFromDeg = toTrue(Number(between[1]));
		out.dirToDeg = toTrue(Number(between[2]));
	}
	if (spd) {
		out.speedKt = Number(spd[1]);
		out.speedMs = +(out.speedKt * KT).toFixed(1);
	}
	if (gust) {
		out.gustKt = Number(gust[1]);
		out.gustMs = +(out.gustKt * KT).toFixed(1);
	}
	return out;
}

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
