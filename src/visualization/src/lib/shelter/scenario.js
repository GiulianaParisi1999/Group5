// The base case and the two ways of handling it, for every building in the area:
//
// - "as sent": the two NL-Alerts as they went out on 13 May 2023, each to a fixed area. Inside an
//   area people shut their windows from the alert on and keep them shut; outside, windows stay
//   open on a warm evening. Nobody is told when to air out. [assumed behaviour]
// - "triage": each building is told to shut up ten minutes before the modelled smoke arrives,
//   and to open up again when the outdoor air is clearly cleaner than the air inside.
//
// Inputs: the dataset from scripts/shelter-data.js (format "shelter v1").

import { ACH_OPEN, STEP_MIN, indoor, outdoor, shelterAch, summarise } from './model.js';

/** Level counted as smoke, µg/m³ PM2.5 (hourly; WHO 24-h guideline is 15). [assumed] */
export const SMOKE = 25;
/** Map classes, µg/m³ PM2.5, and their colours (below the first: no smoke). */
export const LEVELS = [25, 50, 100, 200, 400];
export const COLOURS = ['#dcdcdc', '#f6d98b', '#f0a35a', '#d9623b', '#a3283f', '#4a1036'];
/** Hours modelled from the fire's start. */
export const HOURS = 9.5;
/** People per home unit (Eindhoven average household, CBS ~1.9). [assumed] */
export const PER_HOME = 1.9;
/** Lead time of a triage warning before the smoke arrives, steps. */
const LEAD = 2;

/** M per degree, for local metres ↔ lon/lat. */
const M = 111320;

/**
 * @param {any} d the dataset
 * @returns {(x: number, y: number) => [number, number]}
 */
export const toLonLat = (d) => {
	const cos = Math.cos((d.origin.lat * Math.PI) / 180);
	return (x, y) => [d.origin.lon + x / (M * cos), d.origin.lat + y / M];
};

/** Which buurten each alert went to: the first to the centre, the second to the named areas. */
const ALERT_AREAS = [
	/** @param {any} b @param {number} dist m from the fire */ (b, dist) => b.gemeente === 'Eindhoven' && dist < 1300,
	/** @param {any} b @param {number} dist */ (b, dist) =>
		(b.gemeente === 'Eindhoven' && (dist < 1300 || /^(Binnenstad|Fellenoord|Strijp S|Hurk|Hanevoet)$/.test(b.name))) || b.gemeente === 'Veldhoven'
];

/**
 * The step at which each buurt was alerted (−1: never), from the dataset's alert times.
 * @param {any} d
 */
export function buurtAlerts(d) {
	const start = Date.parse(d.event.start);
	const cos = Math.cos((d.origin.lat * Math.PI) / 180);
	return d.buurten.map((/** @type {any} */ b) => {
		// Distance from the fire to the buurt's nearest vertex.
		let dist = Infinity;
		for (const poly of b.polys)
			for (const [lon, lat] of poly[0]) dist = Math.min(dist, Math.hypot((lon - d.origin.lon) * M * cos, (lat - d.origin.lat) * M));
		for (let k = 0; k < d.event.alerts.length; k++)
			if (ALERT_AREAS[k]?.(b, dist)) return Math.round((Date.parse(d.event.alerts[k].t) - start) / (STEP_MIN * 60000));
		return -1;
	});
}

/** People in a building. @param {any} b columns @param {number} i */
export const people = (b, i) => (b.use[i] & 1 ? Math.max(1, b.units[i]) * PER_HOME : 0);

/**
 * Run both ways for every building.
 * @param {any} d
 * @param {import('./model.js').Fire} [fire]
 */
export function run(d, fire) {
	const b = d.buildings;
	const n = b.x.length;
	const steps = Math.round((HOURS * 60) / STEP_MIN);
	const start = Date.parse(d.event.start);
	const { out, times, mets } = outdoor({ points: b, met: d.met, start, steps, fire });

	// As sent.
	const alertOfBuurt = buurtAlerts(d);
	const alerted = new Int16Array(n).fill(-1);
	for (let i = 0; i < n; i++) if (b.buurt[i] >= 0) alerted[i] = alertOfBuurt[b.buurt[i]];
	const sentIn = indoor(out, n, steps, (i, s) => (alerted[i] >= 0 && s >= alerted[i] ? shelterAch(b.year[i], b.use[i]) : ACH_OPEN));
	const sent = summarise(out, sentIn, n, steps, SMOKE);

	// Triage: shut ten minutes before the smoke, open when the air outside is cleaner.
	const shutAll = indoor(out, n, steps, (i) => shelterAch(b.year[i], b.use[i]));
	const shutSum = summarise(out, shutAll, n, steps, SMOKE);
	const warn = new Int16Array(n).fill(-1);
	for (let i = 0; i < n; i++) if (shutSum.arrives[i] >= 0) warn[i] = Math.max(0, shutSum.arrives[i] - LEAD);
	const triIn = indoor(out, n, steps, (i, s) => {
		if (warn[i] < 0 || s < warn[i]) return ACH_OPEN;
		const open = shutSum.airOut[i];
		return open >= 0 && s >= open ? ACH_OPEN : shelterAch(b.year[i], b.use[i]);
	});
	const tri = summarise(out, triIn, n, steps, SMOKE);

	return { n, steps, start, times, mets, out, sentIn, triIn, sent, tri, alerted, warn, airOut: shutSum.airOut, alertOfBuurt };
}

/**
 * Totals for the story: people in smoke, how many were alerted, and the indoor dose either way.
 * @param {any} d @param {ReturnType<typeof run>} r
 */
export function totals(d, r) {
	const b = d.buildings;
	let smoked = 0;
	let smokedAlerted = 0;
	let doseSent = 0;
	let doseTri = 0;
	let homes = 0;
	let homesNotAlerted = 0;
	for (let i = 0; i < r.n; i++) {
		const p = people(b, i);
		if (r.sent.peakOut[i] >= SMOKE) {
			smoked += p;
			if (r.alerted[i] >= 0) smokedAlerted += p;
			if (p > 0) {
				homes++;
				if (r.alerted[i] < 0) homesNotAlerted++;
			}
		}
		doseSent += p * r.sent.doseIn[i];
		doseTri += p * r.tri.doseIn[i];
	}
	return { smoked: Math.round(smoked), smokedAlerted: Math.round(smokedAlerted), homes, homesNotAlerted, doseSent, doseTri };
}

/** HH:MM local (Europe/Amsterdam) of a step. @param {ReturnType<typeof run>} r @param {number} s */
export const clock = (r, s) =>
	new Date(r.start + s * STEP_MIN * 60000).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
