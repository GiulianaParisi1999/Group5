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
//             known, to test the wind cone and speeds alone. With the cone at the 90th and 95th
//             percentile and the largest direction change of the episode (directionPersistence),
//             on the 10° grid, and the 95th on a 5° grid. In-sample: the cone comes from the same
//             episode it is checked on.

import { readFileSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from '../src/lib/plume/gaussian.js';
import { sample } from '../src/lib/plume/exposure.js';
import { TRAVEL_HOURS, isStagnant, unpackEpisode } from '../src/lib/plume/episode.js';
import { envelope, directionPersistence, plausibleWeather, possibleClasses } from '../src/lib/plume/ensemble.js';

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
	const variants = /** @type {[string, number, number][]} */ ([
		['p90', 0.9, 10],
		['p95', 0.95, 10],
		['max', 1, 10],
		['p95, 5° grid', 0.95, 5]
	]);
	for (const [label, q, step] of variants) {
		const persistence = directionPersistence(ep.hours, q);
		for (const n of [1, 3, 6]) {
			run(
				`wind, silent ${n} h, cone ${label} ±${persistence.find((r) => r[0] === n * 60)?.[1]}°`,
				(h, k) => {
					if (k < n) return null;
					const last = ep.hours[k - n];
					return { wind: { direction: last.direction, u10: last.u10, calm: last.calm, ageMin: n * 60 }, stability: h.stability, mix: h.mix, possible: possible(h) };
				},
				{ persistence, step }
			);
		}
	}
}
