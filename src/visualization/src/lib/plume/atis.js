// Reads the wind out of the text of an ATIS broadcast, in the browser and in node. No network.
// Moved here from scripts/atis-parse.js (blackout round 2) so that the /smog blackout panel can
// parse a pasted transcript; the script now imports it. A person confirms the result before the
// page uses it (BlackoutPanel.svelte).
//
// Caveats, said out loud: ATIS wind is a 2-minute mean in degrees MAGNETIC [assumed, ICAO
// practice for ATIS/tower winds, not checked for EHRD]; KNMI and the plume model use degrees TRUE.
// Pass `variation` (degrees east) to convert (magnetic variation at Rotterdam is small, about
// 1–2° E [assumed, not checked]). The parser never guesses: if it hears no wind, it returns nulls.

export const KT = 0.514444; // m/s per knot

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

/** Three digits, ending in 0, 010–360. @param {string} d */
export const validDirection = (d) => /^\d{2}0$/.test(d) && Number(d) >= 10 && Number(d) <= 360;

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
		heard: /** @type {string | null} */ (null),
		/** Blackout round 5: the words heard where a direction should be, when they are not one ("to 90"). */
		dirUnclear: /** @type {string | null} */ (null)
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
	// A direction only as exactly three digits ending in 0 and at most 360, as ATIS speaks it
	// ("two niner zero"). Anything else is a mishearing, not a wind: whisper wrote "to niner 0"
	// for "two niner zero", which normalises to "90 degrees" (data/blackout/atis-whisper-cases.json).
	const dir = p.match(/(?<![\d.])(\d{3}) degrees\b/);
	const vrb = /\bvariable\b/.test(p);
	const between = p.match(/variable between (\d{3})(?: degrees)? and (\d{3})\b/);
	const spd = p.match(/\b(\d{1,3}) knots\b/);
	const gust = p.match(/(?:gusting|gusts?|maximum)(?: to)? (\d{1,3})(?: knots)?/);
	if (dir && validDirection(dir[1]) && !(between && dir.index !== undefined && between.index !== undefined && dir.index > between.index)) out.dirDeg = toTrue(Number(dir[1]));
	if (out.dirDeg === null && !vrb) {
		const bad = p.match(/((?:[a-z]+ )?\d+) degrees\b/);
		if (bad) out.dirUnclear = bad[1];
	}
	if (vrb) out.variable = true;
	if (between && validDirection(between[1]) && validDirection(between[2])) {
		out.dirFromDeg = toTrue(Number(between[1]));
		out.dirToDeg = toTrue(Number(between[2]));
	}
	if (spd) {
		out.speedKt = Number(spd[1]);
		out.speedMs = +(out.speedKt * KT).toFixed(1);
	}
	// A gust only above the mean speed: "gusting to 2" with 12 knots is "gusting two two" misheard.
	if (gust && Number(gust[1]) > (out.speedKt ?? Infinity)) {
		out.gustKt = Number(gust[1]);
		out.gustMs = +(out.gustKt * KT).toFixed(1);
	}
	return out;
}

/**
 * Blackout round 5: why the panel uses no direction from a parsed transcript, in one line for the
 * operator. Null when a direction was read.
 * @param {ReturnType<typeof parseAtis>} parsed
 */
export function refusal(parsed) {
	if (parsed.dirDeg !== null) return null;
	if (parsed.calm) return 'Calm heard: no direction, the cone stays open.';
	if (parsed.variable) return 'Variable wind heard: no direction, the cone stays open.';
	if (parsed.dirUnclear) return `Direction unclear (heard '${parsed.dirUnclear}'): not used. Type it or listen again.`;
	if (parsed.heard) return `No direction in '${parsed.heard}': not used. Type it or listen again.`;
	return 'No wind found in the text. Type it, or the page keeps the held reading.';
}
