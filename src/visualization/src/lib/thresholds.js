// Which factories release more CO2 or NOx to air than the EU threshold, or come close to it.
//
// Thresholds: E-PRTR Regulation (EC) No 166/2006, Annex II, column 1a (releases to air).
// A facility above them is a significant emitter that must report its releases each year
// (the Dutch Emissieregistratie is the Dutch E-PRTR register). These are reporting thresholds
// in tonnes per year, not permit limits: a permit sets concentration limits (mg/Nm³) per stack,
// which yearly totals cannot be checked against.
//   CO2 (carbon dioxide):            100 000 000 kg/yr = 100 000 t/yr
//   NOx (nitrogen oxides, as NO2):       100 000 kg/yr =     100 t/yr
// The Industrial Emissions Portal Regulation (EU) 2024/1244 replaces E-PRTR from reporting year 2028.

/** @typedef {'co2' | 'nox'} Gas */
/** @typedef {'above' | 'near'} Level */
/** @typedef {{ gas: Gas, tonnes: number, year: string, threshold: number, ratio: number }} Reading */
/** @typedef {{ level: Level | null, readings: Reading[] }} Assessment */

/** @type {Record<Gas, { label: string, tonnes: number }>} */
export const THRESHOLDS = {
	co2: { label: 'CO₂', tonnes: 100_000 },
	nox: { label: 'NOx', tonnes: 100 }
};

/** From this share of a threshold up to the threshold itself, a factory is "near" it. */
export const NEAR_SHARE = 0.8;

/** Only reports from this year on count; older ones may be from plants that have since closed or cut emissions. */
export const RECENT_FROM = '2020';

export const SOURCE = {
	label: 'E-PRTR Regulation (EC) No 166/2006, Annex II (releases to air)',
	url: 'https://eur-lex.europa.eu/eli/reg/2006/166/oj'
};

/**
 * The latest yearly value reported in or after RECENT_FROM, or null.
 * @param {Record<string, number | null> | undefined} series tonnes per year, keyed by year
 * @returns {{ tonnes: number, year: string } | null}
 */
export function latestRecent(series) {
	if (!series) return null;
	const years = Object.keys(series)
		.filter((y) => series[y] != null && y >= RECENT_FROM)
		.sort();
	const year = years.at(-1);
	return year ? { tonnes: /** @type {number} */ (series[year]), year } : null;
}

/**
 * Compare one facility's recent CO2 and NOx with the thresholds.
 * "above": a gas is over its threshold. "near": none is over, but one is at least NEAR_SHARE of it.
 * @param {{ co2_t?: Record<string, number | null>, nox_t?: Record<string, number | null> }} facility
 * @returns {Assessment}
 */
export function assess(facility) {
	/** @type {Reading[]} */
	const readings = [];
	for (const gas of /** @type {Gas[]} */ (['co2', 'nox'])) {
		const r = latestRecent(facility[`${gas}_t`]);
		if (r) readings.push({ gas, ...r, threshold: THRESHOLDS[gas].tonnes, ratio: r.tonnes / THRESHOLDS[gas].tonnes });
	}
	const top = Math.max(0, ...readings.map((r) => r.ratio));
	return { level: top > 1 ? 'above' : top >= NEAR_SHARE ? 'near' : null, readings };
}
