// Plausible weather when inputs go silent: an ensemble of winds, stability classes and lids that
// grows with what the page does not know, and the union (envelope) of their plumes.
//
// The rule, from the blackout round: a missing input widens the warning, never silences it.
// Built so that it holds by construction: every set below only grows when an input is lost or
// gets older (a wider cone contains every direction of a narrower one, an unknown class set
// contains every class possible at that time of day, ...), and the envelope is the maximum over
// the members, so a site warned with more knowledge is warned with less. The one exception is
// the lid: a stored lid between two ensemble lids is not itself a member, so a site that only
// that exact lid flags can in principle be missed. scripts/ensemble-check.js measures how often
// that happens on the January 2017 episode; the number is in the round notes.
//
// Members are plain `met` objects for gaussian.js: { u10, direction, stability, mix? }.

import { gridConcentration } from './gaussian.js';
import { sample } from './exposure.js';
import { solarElevation } from './sun.js';
import { LOW_SUN } from './climate.js';

export { solarElevation };

/** @typedef {import('./gaussian.js').Stability} Stability */
/** @typedef {{ u10: number, direction: number, stability: Stability, mix?: number }} Met */

/**
 * Direction cone half-width (degrees) against the age of the last reading (minutes), as a table
 * [age, half-width] with linear steps between rows.
 * MEASURED: the 95th percentile of how far the wind direction at KNMI 344 turned after 1, 2, 3,
 * 6, 12 and 24 h, over the ten years 2015–2024, for hours that start with a light wind (≤ 2 m/s,
 * the smog case; about 20,000 pairs per lag, calm and variable hours left out). From
 * data/plume/blackout-store.json `wind.persistence.lowWindStart` (scripts/blackout-store.js); the
 * test recomputes this table from that file with `persistenceFromStore`. ASSUMED: 0° at age 0
 * (the reading itself) and the full circle (180°) from 48 h.
 * Before blackout round 2 the cone was the p95 of the January 2017 episode itself
 * (80/90/110/120/160/160°), fitted and checked on the same 144 hours. This one is wider at
 * every lag and does not come from the episode it is checked on (the episode is 144 of the
 * 87,672 hours).
 * @type {[number, number][]}
 */
export const PERSISTENCE = [
	[0, 0],
	[60, 90],
	[120, 110],
	[180, 120],
	[360, 140],
	[720, 160],
	[1440, 170],
	[2880, 180]
];

/**
 * A PERSISTENCE table from a blackout store: the `q` quantile of the turn per lag, never
 * narrowing with age, 0 at age 0 and 180° from 48 h.
 * @param {{ wind: { persistence: { quantiles: number[], [set: string]: any } } }} store blackout-store v1
 * @param {number} [q] one of the store's quantiles, default 0.95
 * @param {string} [set] 'lowWindStart' (default) or 'allHours'
 * @returns {[number, number][]}
 */
export function persistenceFromStore(store, q = 0.95, set = 'lowWindStart') {
	const p = store.wind.persistence;
	const i = p.quantiles.indexOf(q);
	if (i < 0) throw new Error(`the store has no quantile ${q}`);
	/** @type {[number, number][]} */
	const out = [[0, 0]];
	let last = 0;
	for (const row of /** @type {{ lagH: number, turnDeg: number[] }[]} */ (p[set])) {
		last = Math.max(last, row.turnDeg[i]);
		out.push([row.lagH * 60, last]);
	}
	out.push([2880, 180]);
	return out;
}

/** Spacing of the ensemble directions, degrees, on a grid around the last reading. */
export const DIRECTION_STEP = 10;

/**
 * MEASURED, same episode: the 10 m speed changed by at most 2 m/s within 1–2 h, and by 2 m/s or
 * less in 9 of 10 cases at every lag up to 24 h. A held reading is spread up by this much.
 */
export const SPEED_SPREAD = 2;

/**
 * Light winds a held reading is spread down to, m/s. 0.5 is the floor (the episode stores calm
 * hours as 0.5; gaussian.js never goes lower). Several, not only the floor: the concentration is
 * not monotonic in the speed, since a slower plume is stronger but is followed for fewer
 * kilometres (episode.js TRAVEL_HOURS), so a site 20 km off is reached at 1–2 m/s and not at 0.5.
 */
export const LIGHT_WINDS = [0.5, 1, 2];

/**
 * Speeds for a held reading of `u` m/s: all the light winds, itself and SPEED_SPREAD more, in
 * increasing order. (Light winds above `u` too: a reading of 1 m/s can become 2.)
 * @param {number} u
 */
export const heldSpeeds = (u) => [...new Set([...LIGHT_WINDS, u, u + SPEED_SPREAD])].sort((a, b) => a - b);

/** ASSUMED: speeds used when no speed is known at all, m/s. */
export const UNKNOWN_SPEEDS = [0.5, 1, 2, 4, 6];

/**
 * Lids when the mixing height is unknown, m (Mentor T, round 1), plus `undefined`: the class
 * default of gaussian.js (no penetration, the effective height capped at the default lid).
 */
export const LIDS = [100, 150, 200, 300, 400];

/**
 * Pasquill classes possible by day and by night. By the Pasquill–Turner definition the stable
 * classes E and F need a night and the unstable A–C need daytime sun; D (overcast or windy)
 * occurs in both. So an unknown class is replaced by every class possible at that hour.
 */
export const DAY_CLASSES = /** @type {Stability[]} */ (['A', 'B', 'C', 'D']);
export const NIGHT_CLASSES = /** @type {Stability[]} */ (['D', 'E', 'F']);

/**
 * The q-quantile (nearest rank) of the direction change over 1, 2, 3, 6, 12 and 24 h in a series
 * of hourly readings, as a PERSISTENCE table: never narrowing with age, 0 at 0 and 180 from 48 h.
 * Pairs where either hour is calm are left out (a calm hour's direction is only carried over).
 * @param {{ direction: number, calm: boolean }[]} hours consecutive hours
 * @param {number} q 0–1
 * @returns {[number, number][]}
 */
export function directionPersistence(hours, q) {
	/** @type {[number, number][]} */
	const out = [[0, 0]];
	let last = 0;
	for (const lag of [1, 2, 3, 6, 12, 24]) {
		const d = [];
		for (let k = lag; k < hours.length; k++) {
			const a = hours[k - lag];
			const b = hours[k];
			if (a.calm || b.calm) continue;
			const x = Math.abs(a.direction - b.direction) % 360;
			d.push(x > 180 ? 360 - x : x);
		}
		if (!d.length) continue;
		d.sort((x, y) => x - y);
		last = Math.max(last, d[Math.max(0, Math.ceil(q * d.length) - 1)]);
		out.push([lag * 60, last]);
	}
	out.push([2880, 180]);
	return out;
}

/**
 * Cone half-width for a reading `ageMin` old, degrees, 0–180, never decreasing with age.
 * @param {number} ageMin
 * @param {[number, number][]} [table] default PERSISTENCE
 */
export function coneHalfWidth(ageMin, table = PERSISTENCE) {
	if (!(ageMin > 0)) return 0;
	for (let i = 1; i < table.length; i++) {
		const [a1, h1] = table[i];
		if (ageMin <= a1) {
			const [a0, h0] = table[i - 1];
			return h0 + ((h1 - h0) * (ageMin - a0)) / (a1 - a0);
		}
	}
	return 180;
}

/**
 * Directions (from, degrees 0–359) on a `step` grid around `center`, within ±half. ±180 or more
 * gives the full circle.
 * @param {number} center @param {number} half @param {number} [step] default DIRECTION_STEP
 */
export function coneDirections(center, half, step = DIRECTION_STEP) {
	const n = Math.floor(Math.min(half, 180) / step + 1e-9);
	const out = [];
	const lo = half >= 180 ? -Math.ceil(180 / step) + 1 : -n;
	const hi = half >= 180 ? Math.floor(180 / step) : n;
	for (let k = lo; k <= hi; k++) out.push((((center + k * step) % 360) + 360) % 360);
	return out;
}

/**
 * The Pasquill classes possible for a sun at elevation `e` (degrees), by band. Blackout round 3
 * (Mentor T): a band per insolation category, instead of "the sun is up and low, so A–F".
 * - below 0° (night): D, E, F (Turner: cloud and wind; overcast is D).
 * - 0–15°: C, D, E, F. The night classes (climate.js `pasquill` keeps them below LOW_SUN) and
 *   Turner's weak insolation an hour after sunrise (C–D in a light wind). No A or B: a sun this
 *   low cannot give the "moderate" (> 300 W/m²) or "strong" (> 600 W/m²) column.
 * - 15–35° ("slight" insolation, Turner): B, C, D. `pasquill` gives B at most here, because a clear
 *   sky gives about 1000·sin(e) W/m² [ASSUMED, a textbook rule of thumb, not fitted to KNMI],
 *   i.e. under 600 W/m² below about 37°; so no A.
 * - 35° and higher: A, B, C, D.
 * In January the noon sun at Rotterdam is at most about 18.6°, so there is no class A all month.
 * scripts/class-check.js checks the bands against `pasquill` on the 10 years of KNMI 344 hours.
 * @param {number} e
 * @returns {Stability[]}
 */
export function classesForElevation(e) {
	if (e < 0) return ['D', 'E', 'F'];
	if (e < LOW_SUN) return ['C', 'D', 'E', 'F'];
	if (e < 35) return ['B', 'C', 'D'];
	return ['A', 'B', 'C', 'D'];
}

/**
 * The Pasquill classes possible in the hour from `t` (ms) at a place: the union of
 * `classesForElevation` over the sun every 10 minutes of the hour. So an hour that crosses a band
 * edge (sunrise, 15°, 35°) gets both bands. Before blackout round 3 any hour with the sun both up
 * and below 15° got all six classes, so a January sunrise allowed A and B.
 * @param {number} t @param {number} lon @param {number} lat @param {number} [minutes] length of the hour
 * @returns {Stability[]}
 */
export function possibleClasses(t, lon, lat, minutes = 60) {
	const set = new Set();
	for (let m = 0; m <= minutes; m += 10) for (const c of classesForElevation(solarElevation(t + m * 60000, lon, lat))) set.add(c);
	return /** @type {Stability[]} */ (['A', 'B', 'C', 'D', 'E', 'F'].filter((c) => set.has(c)));
}

/**
 * A heard wind: the airport's ATIS broadcast, read off a transcript (atis.js) or typed, and
 * confirmed by a person. Its own uncertainty, ASSUMED and not measured:
 * - direction ±HEARD_HALF: ATIS gives the direction to 10° (±5°), in degrees magnetic (about 2°
 *   off true at Rotterdam [general knowledge, not checked]), as a 2-minute mean, while the model
 *   wants the wind of the hour (KNMI's hourly DD is a 10-minute mean). 20° covers the rounding and
 *   the variation with room for the averaging; the 10-year table (PERSISTENCE) says the light
 *   wind turns by up to 90° in an hour at p95, so this is only a fresh reading, not an hour-long one.
 * - speed ±HEARD_SPEED m/s: ATIS gives whole knots (±0.26 m/s) as a 2-minute mean.
 * The LIST cone (blackout round 4, Mentors T and J, Ideator B): the heard reading is used for a
 * whole hour, and the hour's truth can be as late as its end. So the cone is the 10-year p95 at
 * the age to the END of the triaged hour, coneHalfWidth(ageMin + HEARD_HOUR), never narrower than
 * ±HEARD_HALF. A broadcast 15 min before the hour gives ±95°, not ±22.5°. Before round 4 the cone
 * was the broadcast's own age (±22.5° at 15 min), and over the episode a wind heard 15 min before
 * the hour missed 13–17% of the true NOx site-hours (rounds/round-3). The heard value still
 * matters for the call ORDER: memberWeights centres the weights on it (WEIGHT_SHAPES).
 * By construction this is a p95 cone, so "at most about 5% of the turns fall outside", not never.
 */
export const HEARD_HALF = 20;
export const HEARD_SPEED = 1;
/** Direction grid of a heard wind, degrees, within ±HEARD_FINE of the heard value: finer than DIRECTION_STEP. */
export const HEARD_STEP = 5;
/** Beyond ±HEARD_FINE the heard cone uses the coarse DIRECTION_STEP grid (round 4: keeps the weathers down). */
export const HEARD_FINE = 45;
/** Minutes the heard reading is used for: the triaged hour. */
export const HEARD_HOUR = 60;

/**
 * Half-width of a heard wind's list cone, degrees: the p95 cone at the age to the end of the hour.
 * @param {number} ageMin age of the broadcast at the START of the triaged hour
 * @param {[number, number][]} [table] @param {number} [hourMin] default HEARD_HOUR; 0 gives the round-3 cone
 */
export const heardHalfWidth = (ageMin, table = PERSISTENCE, hourMin = HEARD_HOUR) => Math.max(HEARD_HALF, coneHalfWidth(Math.max(0, ageMin) + hourMin, table));

/**
 * The HELD reading's list cone (blackout round 5, Mentor T, the same fix as the heard cone in round
 * 4): a station reading `ageMin` old at the START of the triaged hour is used for the whole hour,
 * and the hour's truth can be as late as its end. So the cone is the p95 at ageMin + HELD_HOUR.
 * Before round 5 it was coneHalfWidth(ageMin), and with the class and lid known the held wind alone
 * missed 20 / 40 / 17 of about 10,700 true NOx site-hours at 1 / 3 / 6 h (rounds/round-4,
 * wind-engineer.md, "What I would do next"). A reading of this hour (ageMin 0) is the hour's own:
 * no cone.
 */
export const HELD_HOUR = 60;
/**
 * @param {number} ageMin age of the last station reading at the start of the triaged hour
 * @param {[number, number][]} [table] @param {number} [hourMin] default HELD_HOUR; 0 gives the round-4 held cone
 */
export const heldHalfWidth = (ageMin, table = PERSISTENCE, hourMin = HELD_HOUR) => (ageMin > 0 ? coneHalfWidth(ageMin + hourMin, table) : 0);

/**
 * Directions of a heard cone: every HEARD_STEP within ±HEARD_FINE of `center`, every
 * DIRECTION_STEP beyond, out to ±half. Always contains `center` and the coarse grid through it.
 * @param {number} center @param {number} half
 */
export function heardDirections(center, half) {
	const fine = coneDirections(center, Math.min(half, HEARD_FINE), HEARD_STEP);
	if (half <= HEARD_FINE) return fine;
	const set = new Set(fine);
	for (const d of coneDirections(center, half, DIRECTION_STEP)) set.add(d);
	const off = (/** @type {number} */ d) => ((((d - center) % 360) + 540) % 360) - 180;
	return [...set].sort((a, b) => off(a) - off(b));
}

/**
 * Speeds for a heard wind of `u` m/s: u − HEARD_SPEED (not below 0.5), u, u + HEARD_SPEED; once the
 * broadcast is older than 0, the held reading's light winds and spread as well.
 * @param {number} u @param {number} ageMin
 */
export function heardSpeeds(u, ageMin) {
	const own = [Math.max(0.5, u - HEARD_SPEED), Math.max(0.5, u), u + HEARD_SPEED];
	const all = ageMin > 0 ? [...own, ...heldSpeeds(u)] : own;
	return [...new Set(all.map((x) => +x.toFixed(2)))].sort((a, b) => a - b);
}

/**
 * What the page knows at one moment. Anything null is unknown.
 * @typedef {object} Knowledge
 * @property {{ direction: number, u10: number, calm?: boolean, ageMin: number, heard?: boolean } | null} wind the last reading
 *   and its age. `heard`: read off the airport's ATIS (or typed) and confirmed by a person; then
 *   `ageMin` is the age of the broadcast and the cone starts at the reading's own uncertainty
 * @property {Stability | null} stability
 * @property {number | null} mix the lid, m
 * @property {Stability[]} possible the classes possible at this hour when the class is unknown
 *   (possibleClasses: we always have a clock)
 */

/**
 * The plausible weather for what is known: the sets per input and every combination. A held
 * reading (age > 0) spans the cone for its age and heldSpeeds; a calm reading or none spans every direction.
 * @param {Knowledge} k
 * @param {{ persistence?: [number, number][], step?: number, heardHour?: number, heldHour?: number }} [o] for checks: another
 *   cone table or grid; heardHour 0 gives the round-3 heard cone (broadcast age only), heldHour 0 the
 *   round-4 held cone (reading's age only), for reconciliation
 */
export function plausibleWeather(k, { persistence = PERSISTENCE, step = DIRECTION_STEP, heardHour = HEARD_HOUR, heldHour = HELD_HOUR } = {}) {
	const w = k.wind;
	const heard = !!w?.heard && !w.calm;
	const half = !w || w.calm ? 180 : heard ? heardHalfWidth(w.ageMin, persistence, heardHour) : heldHalfWidth(w.ageMin, persistence, heldHour);
	const directions = heard ? heardDirections(/** @type {number} */ (w?.direction), half) : coneDirections(!w || w.calm ? 0 : w.direction, half, step);
	const speeds = !w ? [...UNKNOWN_SPEEDS] : heard ? heardSpeeds(w.u10, w.ageMin) : w.ageMin > 0 ? heldSpeeds(w.u10) : [w.u10];
	const classes = k.stability ? [k.stability] : [...k.possible];
	/** @type {(number | undefined)[]} */
	const lids = k.mix === null || k.mix === undefined ? [...LIDS, undefined] : [k.mix];
	/** @type {Met[]} */
	const members = [];
	for (const direction of directions)
		for (const u10 of speeds)
			for (const stability of classes)
				for (const mix of lids) members.push(mix === undefined ? { u10, direction, stability } : { u10, direction, stability, mix });
	return { half, directions, speeds, classes, lids, members };
}

/**
 * The envelope of the members: per grid cell the highest ground-level concentration of any
 * member, and per point how many members put it at or above `level`.
 * @param {object} o
 * @param {{ x: number, y: number, height: number, buoyancy: number, q: number }[]} o.sources q in g/s
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} o.grid
 * @param {Met[]} o.members
 * @param {{ x: number, y: number }[]} o.points e.g. the sensitive sites
 * @param {number} o.level µg/m³
 * @param {number} [o.travel] hours of travel (episode.js TRAVEL_HOURS)
 * @param {ArrayLike<number>} [o.weights] one weight per member (memberWeights); default 1 each
 * @param {(done: number) => void} [o.progress]
 * @param {boolean} [o.bits] also return `hits`: per member a bitset over the points (voi.js), so
 *   the page can say which missing input is worth most (blackout round 4)
 * @returns {{ field: Float32Array, votes: Uint16Array, peak: Float32Array, score: Float64Array, hits?: Uint32Array }}
 *   votes[i]: members with point i at or above the level; peak[i]: its highest value;
 *   score[i]: the summed weight of those members (equal to votes without weights);
 *   hits: members × ⌈points/32⌉ words, bit i of member m set when m puts point i at or above the level
 */
export function envelope({ sources, grid, members, points, level, travel = Infinity, weights, progress, bits = false }) {
	const field = new Float32Array(grid.nx * grid.ny);
	const votes = new Uint16Array(points.length);
	const peak = new Float32Array(points.length);
	const score = new Float64Array(points.length);
	const words = Math.ceil(points.length / 32);
	const hits = bits ? new Uint32Array(members.length * words) : undefined;
	members.forEach((met, m) => {
		const [f] = gridConcentration({ sources, grid, met, travel });
		const w = weights ? weights[m] : 1;
		for (let c = 0; c < f.length; c++) if (f[c] > field[c]) field[c] = f[c];
		for (let i = 0; i < points.length; i++) {
			const v = sample(f, grid, points[i].x, points[i].y);
			if (v > peak[i]) peak[i] = v;
			if (v >= level) {
				votes[i]++;
				score[i] += w;
				if (hits) hits[m * words + (i >> 5)] |= 1 << (i & 31);
			}
		}
		progress?.((m + 1) / members.length);
	});
	return hits ? { field, votes, peak, score, hits } : { field, votes, peak, score };
}

/**
 * A key for a plan, so that a cached envelope (scripts/story-hour.js, data/plume/story-hour.json)
 * is used only for exactly the weathers it was computed for: the members in order, the weights'
 * centre and shape, the pollutant, the level and the hour. Blackout round 4.
 * @param {{ members: Met[] }} plan
 * @param {{ t: string, pollutant: string, level: number, center?: number | null, shape?: string | null }} o
 */
export function planKey(plan, { t, pollutant, level, center = null, shape = null }) {
	let h = 2166136261;
	const add = (/** @type {string} */ x) => {
		for (let i = 0; i < x.length; i++) h = Math.imul(h ^ x.charCodeAt(i), 16777619) >>> 0;
	};
	for (const m of plan.members) add(`${m.direction}|${m.u10}|${m.stability}|${m.mix ?? '-'};`);
	return `${t}|${pollutant}|${level}|${center ?? '-'}|${shape ?? '-'}|${plan.members.length}|${h.toString(16)}`;
}

/** Typed array → base64 (browser and Node). @param {ArrayBufferView} a */
export function toBase64(a) {
	const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
	let s = '';
	for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
	return btoa(s);
}
/**
 * base64 → typed array. @template {Float32Array | Float64Array | Uint16Array | Uint32Array} T
 * @param {string} s @param {new (b: ArrayBuffer) => T} Type
 * @returns {T}
 */
export function fromBase64(s, Type) {
	const bin = atob(s);
	const b = new Uint8Array(bin.length);
	for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
	return new Type(b.buffer);
}

/**
 * Weight shapes for the members of a heard wind, by how far a member's direction is from the
 * heard direction (Δ, degrees). ASSUMED, not fitted: nothing in our data says how a 2-minute ATIS
 * mean in tens of degrees spreads around the hour's 10-minute KNMI direction. `uniform` is every
 * member alike (the call order before blackout round 3); `tri30` and `tri45` are triangles that
 * fall to 0 at Δ = 30° and 45°. The app uses DEFAULT_SHAPE; scripts/story-hour.js reports all three.
 * Only the direction is weighted: speeds, classes and lids stay uniform.
 * @type {Record<string, (delta: number) => number>}
 */
export const WEIGHT_SHAPES = {
	uniform: () => 1,
	tri30: (delta) => Math.max(0, 1 - delta / 30),
	tri45: (delta) => Math.max(0, 1 - delta / 45)
};
export const DEFAULT_SHAPE = 'tri30';

/** Angle between two directions, 0–180°. @param {number} a @param {number} b */
export const angleBetween = (a, b) => {
	const x = Math.abs(a - b) % 360;
	return x > 180 ? 360 - x : x;
};

/**
 * One weight per member: the shape at the member's distance from `center`. A member outside the
 * shape gets weight 0: it still counts in `votes` (so it is never dropped from the list), only
 * not in the call order.
 * @param {Met[]} members @param {number} center heard direction @param {string} [shape]
 */
export function memberWeights(members, center, shape = DEFAULT_SHAPE) {
	const f = WEIGHT_SHAPES[shape];
	if (!f) throw new Error(`no weight shape ${shape}`);
	return Float64Array.from(members, (m) => f(angleBetween(m.direction, center)));
}

/**
 * The call order: point indices, highest share first. With weights the share is score / total
 * weight, otherwise votes / members; ties by the highest value, then by index.
 * @param {{ votes: ArrayLike<number>, peak: ArrayLike<number>, score?: ArrayLike<number> }} env
 * @param {boolean} [weighted] use env.score
 * @returns {number[]}
 */
export function callOrder(env, weighted = false) {
	const s = weighted && env.score ? env.score : env.votes;
	return Array.from({ length: env.votes.length }, (_, i) => i).sort((a, b) => s[b] - s[a] || env.peak[b] - env.peak[a] || a - b);
}

/** Short description of the sets for the screen. @param {ReturnType<typeof plausibleWeather>} p */
export function describe(p) {
	const dir = p.half >= 180 ? 'any direction' : p.directions.length === 1 ? `${p.directions[0]}°` : `±${Math.round(p.half)}° (${p.directions.length} directions)`;
	const lid = p.lids.length === 1 ? `${p.lids[0]} m` : `${p.lids.filter((l) => l !== undefined).join(', ')} m and the class default`;
	return {
		wind: dir,
		speed: [...p.speeds].sort((a, b) => a - b).map((u) => `${+u.toFixed(1)}`).join(', ') + ' m/s',
		classes: p.classes.join(', '),
		lid,
		members: p.members.length
	};
}

/**
 * Start the envelope computation in workers, the members split over up to `threads` of them, and
 * merged as they come back (highest value, votes added).
 * @param {Omit<Parameters<typeof envelope>[0], 'progress'>} o
 * @param {(done: number) => void} progress
 * @param {number} [threads] default: the browser's core count less one, 1–8
 * @returns {{ result: Promise<{ field: Float32Array, votes: Uint16Array, peak: Float32Array, score: Float64Array, hits?: Uint32Array }>, stop: () => void }}
 */
export function envelopeInWorker(o, progress, threads = Math.min(8, Math.max(1, (globalThis.navigator?.hardwareConcurrency ?? 2) - 1))) {
	const n = Math.max(1, Math.min(threads, o.members.length));
	const chunks = Array.from({ length: n }, (_, i) => o.members.filter((_, m) => m % n === i));
	const wChunks = o.weights ? Array.from({ length: n }, (_, i) => Array.from(o.weights ?? [], (w) => w).filter((_, m) => m % n === i)) : null;
	const done = new Float64Array(n);
	const workers = chunks.map(() => new Worker(new URL('./ensemble-worker.js', import.meta.url), { type: 'module' }));
	const parts = workers.map(
		(worker, i) =>
			/** @type {Promise<{ field: Float32Array, votes: Uint16Array, peak: Float32Array, score: Float64Array, hits?: Uint32Array }>} */ (
				new Promise((resolve, reject) => {
					worker.onmessage = (e) => {
						if (e.data.field) {
							resolve(e.data);
							worker.terminate();
						} else {
							done[i] = e.data.progress * chunks[i].length;
							progress(done.reduce((a, b) => a + b, 0) / o.members.length);
						}
					};
					worker.onerror = (e) => reject(new Error(e.message));
					worker.postMessage({ ...o, members: chunks[i], weights: wChunks ? wChunks[i] : undefined });
				})
			)
	);
	const result = Promise.all(parts).then((rs) => {
		// The members' bitsets back in the members' own order (worker i had members m ≡ i mod n).
		/** @type {Uint32Array | undefined} */
		let hits;
		if (o.bits) {
			const words = Math.ceil(o.points.length / 32);
			hits = new Uint32Array(o.members.length * words);
			rs.forEach((r, i) => {
				for (let j = 0; j * n + i < o.members.length; j++) /** @type {Uint32Array} */ (hits).set(/** @type {Uint32Array} */ (r.hits).subarray(j * words, (j + 1) * words), (j * n + i) * words);
			});
		}
		const [first, ...rest] = rs;
		for (const r of rest) {
			for (let c = 0; c < r.field.length; c++) if (r.field[c] > first.field[c]) first.field[c] = r.field[c];
			for (let i = 0; i < r.votes.length; i++) {
				first.votes[i] += r.votes[i];
				first.score[i] += r.score[i];
				if (r.peak[i] > first.peak[i]) first.peak[i] = r.peak[i];
			}
		}
		return hits ? { ...first, hits } : first;
	});
	return { result, stop: () => workers.forEach((w) => w.terminate()) };
}
