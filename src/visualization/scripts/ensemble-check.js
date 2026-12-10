// Checks the plausible-weather ensemble (src/lib/plume/ensemble.js) on the stored January 2017
// episode: does the union of the ensemble still flag every sensitive site that the full inputs
// flag, when an input is lost, and how much longer does the list get?
//
//   node scripts/ensemble-check.js [pollutant level ...]     default: PM10 5 NOx 1
//   ONLY='p95 ±' node scripts/ensemble-check.js PM10 5          only the cases whose name matches
//
// Offline: reads static/plume/rotterdam.json and static/plume/episode-2017-01.json only. Sources
// are built as SmogView.svelte builds them (all sectors on). Takes a few minutes.
//
// Cases, per episode hour (truth = the hour's stored wind, class and ERA5 lid):
//   lid       the lid is lost (wind and class known): lid ensemble
//   lid+class the lid and the class are lost: lid ensemble × classes possible at that hour
// "Top-K call order holds": per hour, of the K sites the full inputs warn, the share that are
// among the first K of the blackout call order (most plausible weathers, then highest value).
//
//   wind Nh   the station went silent N hours earlier (its last reading, N h old); class and lid
//             known, to test the wind cone and speeds alone. The shipped cone is the 10-year
//             light-wind p95 of KNMI 344 (blackout round 2); OLD=1 adds round 1's in-sample cone.
//   heard     a wind heard on the ATIS (the hour's own wind, rounded as the ATIS says it), 0 or
//             1 h ago, with the class and lid unknown: what the radio buys back in a blackout.

import { readFileSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from '../src/lib/plume/gaussian.js';
import { sample } from '../src/lib/plume/exposure.js';
import { TRAVEL_HOURS, isStagnant, unpackEpisode } from '../src/lib/plume/episode.js';
import { PERSISTENCE, envelope, directionPersistence, plausibleWeather, possibleClasses } from '../src/lib/plume/ensemble.js';
import { KT } from '../src/lib/plume/atis.js';

const d = JSON.parse(readFileSync(new URL('../static/plume/rotterdam.json', import.meta.url), 'utf8'));
const ep = unpackEpisode(JSON.parse(readFileSync(new URL('../static/plume/episode-2017-01.json', import.meta.url), 'utf8')));
const sites = d.sites.map((/** @type {any[]} */ [x, y]) => ({ x, y }));
const args = process.argv.slice(2);
const runs = args.length ? args.reduce((/** @type {[string, number][]} */ a, v, i) => (i % 2 ? a : [...a, [v, +args[i + 1]]]), []) : [['PM10', 5], ['NOx', 1]];

for (const [pollutant, level] of runs) {
	const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions[pollutant] ?? 0) }));
	/** @param {any} met */
	const flagged = (met) => {
		const [f] = gridConcentration({ sources, grid: d.grid, met, travel: TRAVEL_HOURS });
		return sites.map((p) => sample(f, d.grid, p.x, p.y) >= level);
	};
	const truth = ep.hours.map((h) => flagged({ u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix }));

	/**
	 * @param {string} name
	 * @param {(h: any, k: number) => import('../src/lib/plume/ensemble.js').Knowledge | null} know
	 * @param {{ persistence?: [number, number][], step?: number }} [opts]
	 */
	const run = (name, know, opts) => {
		if (process.env.ONLY && !new RegExp(process.env.ONLY).test(name)) return;
		let truthSH = 0;
		let unionSH = 0;
		let missed = 0;
		let missedStag = 0;
		let truthStag = 0;
		let members = 0;
		let hours = 0;
		let topHit = 0;
		const t0 = performance.now();
		ep.hours.forEach((h, k) => {
			const kn = know(h, k);
			if (!kn) return;
			hours++;
			const p = plausibleWeather(kn, opts);
			members += p.members.length;
			const { votes, peak } = envelope({ sources, grid: d.grid, members: p.members, points: sites, level, travel: TRAVEL_HOURS });
			// The call order: the K sites with the most votes (then the highest value), K being the
			// number the full inputs warn. How many of the full-input sites are among them?
			const K = truth[k].filter(Boolean).length;
			const order = sites.map((_, i) => i).sort((a, b) => votes[b] - votes[a] || peak[b] - peak[a]);
			for (const i of order.slice(0, K)) if (truth[k][i]) topHit++;
			for (let i = 0; i < sites.length; i++) {
				if (votes[i] > 0) unionSH++;
				if (truth[k][i]) {
					truthSH++;
					if (isStagnant(h)) truthStag++;
					if (votes[i] === 0) {
						missed++;
						if (isStagnant(h)) missedStag++;
					}
				}
			}
		});
		const pct = (/** @type {number} */ a, /** @type {number} */ b) => (b ? `${((100 * a) / b).toFixed(1)}%` : '–');
		console.log(
			`| ${pollutant} ≥ ${level} | ${name} | ${hours} | ${Math.round(members / hours)} | ${truthSH} | ${unionSH} | ${(unionSH / Math.max(truthSH, 1)).toFixed(1)}× | ${missed} (${pct(missed, truthSH)}) | ${missedStag} of ${truthStag} | ${pct(topHit, truthSH)} | ${((performance.now() - t0) / 1000).toFixed(0)} s |`
		);
	};

	const { lon, lat } = d.origin;
	const possible = (/** @type {any} */ h) => possibleClasses(Date.parse(h.t), lon, lat);
	const windNow = (/** @type {any} */ h) => ({ direction: h.direction, u10: h.u10, calm: h.calm, ageMin: 0 });
	console.log(`\n| Pollutant, level (µg/m³) | Lost | Hours | Members per hour | Site-hours, full inputs | Site-hours, union | Growth | Missed | Missed in stagnant hours | Top-K call order holds | Time |`);
	console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
	run('lid', (h) => ({ wind: windNow(h), stability: h.stability, mix: null, possible: possible(h) }));
	run('lid + class', (h) => ({ wind: windNow(h), stability: null, mix: null, possible: possible(h) }));
	// The wind cases: the shipped cone (10-year light-wind p95, ensemble.js PERSISTENCE); with
	// OLD=1 also the cone of blackout round 1 (the episode's own p95, in-sample) for comparison.
	const variants = /** @type {[string, [number, number][]][]} */ ([['10-yr p95', PERSISTENCE]]);
	if (process.env.OLD) variants.push(['episode p95 (in-sample)', directionPersistence(ep.hours, 0.95)]);
	for (const [label, persistence] of variants) {
		for (const n of [1, 3, 6]) {
			run(
				`wind, silent ${n} h, cone ${label} ±${persistence.find((r) => r[0] === n * 60)?.[1]}°`,
				(h, k) => {
					if (k < n) return null;
					const last = ep.hours[k - n];
					return { wind: { direction: last.direction, u10: last.u10, calm: last.calm, ageMin: n * 60 }, stability: h.stability, mix: h.mix, possible: possible(h) };
				},
				{ persistence }
			);
		}
	}
	// The heard wind (ensemble.js HEARD_HALF): the hour's own wind as the ATIS would say it (the
	// direction to 10°, which KNMI's DD already is; the speed in whole knots; under 1 kt calm),
	// heard N hours ago, with the class and the lid unknown, as in a blackout. HEARD_OLD=1 adds the
	// wind heard 1 h ago (slow: its cone is ±90° on the 5° grid, some 5,000 weathers an hour).
	for (const n of process.env.HEARD_OLD ? [0, 1] : [0]) {
		run(`heard on the ATIS${n ? ` ${n} h ago` : ''}, lid + class lost`, (h, k) => {
			if (k < n) return null;
			const said = ep.hours[k - n];
			const kt = Math.round(said.u10 / KT);
			return { wind: { direction: said.direction, u10: Math.max(kt * KT, 0.5), calm: said.calm || kt === 0, ageMin: n * 60, heard: true }, stability: null, mix: null, possible: possible(h) };
		});
	}
}
