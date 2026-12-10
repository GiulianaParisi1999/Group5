// Where the wind comes from when the Internet is down: a local weather station, and what to do
// when it goes silent. Pure functions, no network: the readings arrive however the station
// delivers them (a file on the local network, a serial line, a replay), and the climatology is
// the KNMI typical year already stored in the regional dataset (`climate.bins`).
//
// The fallback chain, for the moment `now`:
//
//   1. station      the newest valid reading is at most FALLBACK.freshMin old
//   2. last-known   the newest valid reading is at most FALLBACK.lastKnownMin old: hold it
//   3. climatology  no valid reading that recent: the most common wind of the stored years
//
// Every result carries its source, its age and a sentence for the screen, so the page can
// never show a held or typical wind as if it were measured.
//
// ASSUMPTION, the two limits. freshMin (75 min) lets an hourly station miss nothing and arrive a
// quarter of an hour late. lastKnownMin (3 h) comes from one episode only: in the KNMI 344 hours
// of the January 2017 smog episode (static/plume/episode-2017-01.json, calm hours left out) the
// direction had changed after 3 h by a median 20° and in 9 of 10 cases by at most 60°; after
// 6 h the 90th percentile was 90°. A stagnant winter episode is not every weather: check against
// a full year of hourly data before trusting the limit.

/** @typedef {import('../plume/gaussian.js').Stability} Stability */

/**
 * One station reading. `t` in ms since 1970 (UTC); direction the wind comes from, degrees
 * clockwise from north; u10 at 10 m in m/s; `calm`: too little wind for a direction.
 * @typedef {{ t: number, direction: number, u10: number, calm?: boolean, stability?: Stability }} Reading
 */

/**
 * @typedef {object} ResolvedWind
 * @property {'station' | 'last-known' | 'climatology'} source
 * @property {number} direction degrees, where the wind comes from
 * @property {number} u10 m/s
 * @property {Stability} stability
 * @property {number | null} ageMin minutes since the reading used (null for climatology)
 * @property {number | null} silentMin minutes since the newest valid reading (null if none)
 * @property {boolean} calm the reading was calm: its direction is borrowed (see `note`)
 * @property {string} label short, for a badge
 * @property {string} note one sentence for the screen
 */

/** Limits of the fallback chain, minutes (see the ASSUMPTION above). */
export const FALLBACK = { freshMin: 75, lastKnownMin: 180 };

/** Highest 10 m wind accepted as a reading, m/s (above it: a fault, not weather). */
const MAX_U10 = 60;

/** Pasquill class used when a reading or held value has none: neutral, 74% of hours at KNMI 344 (2015–2024). */
const DEFAULT_STABILITY = /** @type {Stability} */ ('D');

/**
 * A reading the chain can use: a time, a speed in range, and a direction in range unless calm.
 * @param {any} r
 * @returns {r is Reading}
 */
export function validReading(r) {
	if (!r || !Number.isFinite(r.t) || !Number.isFinite(r.u10) || r.u10 < 0 || r.u10 > MAX_U10) return false;
	if (r.calm) return true;
	return Number.isFinite(r.direction) && r.direction >= 0 && r.direction <= 360;
}

/**
 * The climatological fallback: the most common wind sector in the stored typical year, with the
 * speed that keeps the mean concentration right (harmonic mean, as in climate.js) and the
 * sector's most common stability class.
 * @param {[number, Stability, number, number][]} bins climate.bins: direction (°), class, frequency, speed
 * @param {number} [sectors] number of sectors (default 12 of 30°); should divide 36
 * @returns {{ direction: number, u10: number, stability: Stability, share: number }}
 */
export function climatologyWind(bins, sectors = 12) {
	const width = 360 / sectors;
	const share = new Float64Array(sectors);
	const inv = new Float64Array(sectors);
	/** @type {Record<string, number>[]} */
	const byClass = Array.from({ length: sectors }, () => ({}));
	for (const [dir, s, f, u] of bins) {
		const k = Math.round(dir / width) % sectors;
		share[k] += f;
		inv[k] += f / Math.max(u, 0.5);
		byClass[k][s] = (byClass[k][s] ?? 0) + f;
	}
	let best = 0;
	for (let k = 1; k < sectors; k++) if (share[k] > share[best]) best = k;
	const classes = Object.entries(byClass[best]).sort((a, b) => b[1] - a[1]);
	return {
		direction: best * width,
		u10: share[best] > 0 ? share[best] / inv[best] : 0,
		stability: /** @type {Stability} */ (classes[0]?.[0] ?? DEFAULT_STABILITY),
		share: share[best]
	};
}

/** "45 min", "2 h 10 min", "1 d 3 h". @param {number} min */
export function formatAge(min) {
	const m = Math.max(0, Math.round(min));
	if (m < 60) return `${m} min`;
	if (m < 24 * 60) return `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`;
	const h = Math.floor(m / 60);
	return `${Math.floor(h / 24)} d${h % 24 ? ` ${h % 24} h` : ''}`;
}

/**
 * The wind to drive the models with at `now`, through the fallback chain.
 * @param {object} o
 * @param {Reading[]} o.readings in any order; invalid ones and those after `now` are ignored
 * @param {number} o.now ms since 1970
 * @param {[number, Stability, number, number][]} o.climate climate.bins of the regional dataset
 * @param {{ freshMin?: number, lastKnownMin?: number }} [o.limits] override FALLBACK
 * @param {string} [o.name] the station, for the labels (default "station")
 * @returns {ResolvedWind}
 */
export function resolveWind({ readings, now, climate, limits = {}, name = 'station' }) {
	const { freshMin, lastKnownMin } = { ...FALLBACK, ...limits };
	const usable = readings.filter((r) => validReading(r) && r.t <= now).sort((a, b) => b.t - a.t);
	const newest = usable[0];
	const silentMin = newest ? (now - newest.t) / 60000 : null;
	const typical = climatologyWind(climate);

	if (!newest || /** @type {number} */ (silentMin) > lastKnownMin) {
		const pct = Math.round(typical.share * 100);
		return {
			source: 'climatology',
			direction: typical.direction,
			u10: typical.u10,
			stability: typical.stability,
			ageMin: null,
			silentMin,
			calm: false,
			label: 'Typical wind',
			note:
				(newest ? `No reading from ${name} for ${formatAge(/** @type {number} */ (silentMin))}. ` : `No reading from ${name}. `) +
				`Showing the most common wind of the stored years (${pct}% of hours), not today's.`
		};
	}

	const fresh = /** @type {number} */ (silentMin) <= freshMin;
	// A calm reading has no direction: borrow the newest directed reading within the hold limit,
	// else the typical direction.
	let direction = newest.direction;
	let borrowed = '';
	if (newest.calm) {
		const directed = usable.find((r) => !r.calm && (now - r.t) / 60000 <= lastKnownMin);
		direction = directed ? directed.direction : typical.direction;
		borrowed = directed ? ` Calm: direction from the reading ${formatAge((now - directed.t) / 60000)} ago.` : ' Calm: direction is the typical one.';
	}
	const age = formatAge(/** @type {number} */ (silentMin));
	return {
		source: fresh ? 'station' : 'last-known',
		direction,
		u10: newest.u10,
		stability: newest.stability ?? DEFAULT_STABILITY,
		ageMin: silentMin,
		silentMin,
		calm: !!newest.calm,
		label: fresh ? `Measured · ${age} old` : `Held · silent ${age}`,
		note: (fresh ? `Measured at ${name}, ${age} ago.` : `${name} has been silent for ${age}: holding its last reading until ${formatAge(lastKnownMin)}, then the typical wind.`) + borrowed
	};
}
