// The sun's elevation, for the Pasquill class (climate.js) and for the classes possible at an hour
// (ensemble.js). Kept apart so that neither module has to import the other.

/**
 * Where the weather is measured: KNMI station 344, Rotterdam The Hague Airport, about 51.96° N
 * 4.45° E [from general knowledge, not looked up; one tenth of a degree moves the sun by less
 * than that].
 */
export const KNMI_344 = { lon: 4.45, lat: 51.96 };

/**
 * Sun elevation (degrees) at a time and place; a short NOAA-style approximation, good to about
 * a degree, enough to tell day from night and low sun from high.
 * @param {number} t ms since 1970 @param {number} lon @param {number} lat
 */
export function solarElevation(t, lon, lat) {
	const d = t / 86400000 - 10957.5; // days since 2000-01-01 12:00 UTC
	const rad = Math.PI / 180;
	const g = (357.529 + 0.98560028 * d) * rad;
	const q = 280.459 + 0.98564736 * d;
	const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * rad;
	const e = (23.439 - 0.00000036 * d) * rad;
	const dec = Math.asin(Math.sin(e) * Math.sin(L));
	const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
	const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
	const ha = (gmst * 15 + lon) * rad - ra;
	return Math.asin(Math.sin(lat * rad) * Math.sin(dec) + Math.cos(lat * rad) * Math.cos(dec) * Math.cos(ha)) / rad;
}

/**
 * Sun elevation in the middle of the hour that starts at `t` (ms), at KNMI 344.
 * @param {number} t
 */
export const hourElevation = (t) => solarElevation(t + 30 * 60000, KNMI_344.lon, KNMI_344.lat);
