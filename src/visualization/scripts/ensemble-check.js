// Checks the plausible-weather ensemble (src/lib/plume/ensemble.js) on the stored January 2017
// episode: does the union of the ensemble still flag every sensitive site that the full inputs
// flag, when an input is lost, and how much longer does the list get?
//
//   node scripts/ensemble-check.js [pollutant level ...]     default: PM10 5 NOx 1
//   ONLY='p95 ±' node scripts/ensemble-check.js PM10 5          only the cases whose name matches
//   STRIDE=6 ONLY='heard prev' node scripts/ensemble-check.js NOx 1   every 6th hour only
//   SHARD=3/12 OUT=/tmp/x.ndjson ONLY='heard prev|silent' node scripts/ensemble-check.js NOx 1
//             hours with k % 12 === 3 only, and one JSON line per case and hour appended to OUT
//             (blackout round 4: run 12 shards side by side, then scripts/ensemble-merge.js OUT)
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
//   heard prev a wind heard 15 min before the hour, which is the PREVIOUS hour's stored wind
//             (blackout round 3, Mentor T: the story's 260° at 07:45 scored on the 270° hour).
//             Not circular: the heard wind is not the hour's own.
// "Top-30": per hour, of the first 30 sites of the call order, how many the full inputs warn
// (summed over the hours), uniform and weighted by direction (ensemble.js DEFAULT_SHAPE).

import { appendFileSync, readFileSync } from 'node:fs';
import { gridConcentration, kgPerYearToGPerS } from '../src/lib/plume/gaussian.js';
import { sample } from '../src/lib/plume/exposure.js';
import { TRAVEL_HOURS, isStagnant, unpackEpisode } from '../src/lib/plume/episode.js';
import { PERSISTENCE, callOrder, heldHalfWidth, envelope, directionPersistence, memberWeights, plausibleWeather, possibleClasses } from '../src/lib/plume/ensemble.js';
import { KT } from '../src/lib/plume/atis.js';

const d = JSON.parse(readFileSync(new URL('../static/plume/rotterdam.json', import.meta.url), 'utf8'));
const ep = unpackEpisode(JSON.parse(readFileSync(new URL('../static/plume/episode-2017-01.json', import.meta.url), 'utf8')));
const sites = d.sites.map((/** @type {any[]} */ [x, y]) => ({ x, y }));
// STRIDE=n checks every n-th hour only (the heavy heard cases); default every hour.
const STRIDE = Number(process.env.STRIDE ?? 1);
const [SHARD_I, SHARD_N] = (process.env.SHARD ?? '0/1').split('/').map(Number);
const OUT = process.env.OUT ?? null;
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
	 * @param {{ persistence?: [number, number][], step?: number, heardHour?: number, heldHour?: number }} [opts]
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
		let top30 = 0;
		let top30w = 0;
		let hoursW = 0;
		const t0 = performance.now();
		ep.hours.forEach((h, k) => {
			if (k % STRIDE || k % SHARD_N !== SHARD_I) return;
			const kn = know(h, k);
			if (!kn) return;
			hours++;
			const p = plausibleWeather(kn, opts);
			members += p.members.length;
			// One pass gives both orders: votes (uniform) and score (weighted by direction around the
			// wind held or heard; with no direction every weight is 1).
			const weighted = !!kn.wind && !kn.wind.calm;
			const weights = weighted ? memberWeights(p.members, /** @type {any} */ (kn.wind).direction) : undefined;
			const { votes, peak, score } = envelope({ sources, grid: d.grid, members: p.members, points: sites, level, travel: TRAVEL_HOURS, weights });
			// The call order: the K sites with the most votes (then the highest value), K being the
			// number the full inputs warn. How many of the full-input sites are among them?
			const K = truth[k].filter(Boolean).length;
			const order = sites.map((_, i) => i).sort((a, b) => votes[b] - votes[a] || peak[b] - peak[a]);
			for (const i of order.slice(0, K)) if (truth[k][i]) topHit++;
			// The phone page: the first 30, uniform, and weighted by direction around the wind held.
			const env = { votes, peak, score };
			const rec = { case: name, pollutant, level, k, t: h.t, stagnant: isStagnant(h), members: p.members.length, half: p.half, truth: 0, union: 0, missed: 0, top30u: 0, top30w: /** @type {number | null} */ (null), trueIn30: 0 };
			for (const i of callOrder(env).slice(0, 30)) if (truth[k][i] && votes[i] > 0) rec.top30u++;
			top30 += rec.top30u;
			if (weighted) {
				hoursW++;
				rec.top30w = 0;
				for (const i of callOrder(env, true).slice(0, 30)) if (truth[k][i] && votes[i] > 0) rec.top30w++;
				top30w += rec.top30w;
			}
			for (let i = 0; i < sites.length; i++) {
				if (votes[i] > 0) rec.union++;
				if (truth[k][i]) {
					rec.truth++;
					if (votes[i] === 0) rec.missed++;
				}
			}
			rec.trueIn30 = Math.min(30, rec.truth);
			unionSH += rec.union;
			truthSH += rec.truth;
			missed += rec.missed;
			if (isStagnant(h)) {
				truthStag += rec.truth;
				missedStag += rec.missed;
			}
			if (OUT) appendFileSync(OUT, JSON.stringify(rec) + '\n');
		});
		const pct = (/** @type {number} */ a, /** @type {number} */ b) => (b ? `${((100 * a) / b).toFixed(1)}%` : '–');
		console.log(
			`| ${pollutant} ≥ ${level} | ${name} | ${hours} | ${Math.round(members / hours)} | ${truthSH} | ${unionSH} | ${(unionSH / Math.max(truthSH, 1)).toFixed(1)}× | ${missed} (${pct(missed, truthSH)}) | ${missedStag} of ${truthStag} | ${pct(topHit, truthSH)} | ${top30} of ${30 * hours} | ${hoursW ? `${top30w} of ${30 * hoursW}` : '–'} | ${((performance.now() - t0) / 1000).toFixed(0)} s |`
		);
	};

	const { lon, lat } = d.origin;
	const possible = (/** @type {any} */ h) => possibleClasses(Date.parse(h.t), lon, lat);
	const windNow = (/** @type {any} */ h) => ({ direction: h.direction, u10: h.u10, calm: h.calm, ageMin: 0 });
	console.log(`\n| Pollutant, level (µg/m³) | Lost | Hours | Members per hour | Site-hours, full inputs | Site-hours, union | Growth | Missed | Missed in stagnant hours | Top-K call order holds | Top-30 right, uniform | Top-30 right, weighted | Time |`);
	console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
	run('lid', (h) => ({ wind: windNow(h), stability: h.stability, mix: null, possible: possible(h) }));
	run('lid + class', (h) => ({ wind: windNow(h), stability: null, mix: null, possible: possible(h) }));
	// The wind cases: the shipped cone (10-year light-wind p95, ensemble.js PERSISTENCE); with
	// OLD=1 also the cone of blackout round 1 (the episode's own p95, in-sample) for comparison.
	const variants = /** @type {[string, [number, number][]][]} */ ([['10-yr p95', PERSISTENCE]]);
	if (process.env.OLD) variants.push(['episode p95 (in-sample)', directionPersistence(ep.hours, 0.95)]);
	for (const [label, persistence] of variants) {
		for (const n of [1, 3, 6]) {
			/** @type {(h: any, k: number) => any} */
			const held = (h, k) => {
				if (k < n) return null;
				const last = ep.hours[k - n];
				return { wind: { direction: last.direction, u10: last.u10, calm: last.calm, ageMin: n * 60 }, stability: h.stability, mix: h.mix, possible: possible(h) };
			};
			// Round 5: the held cone is aged to the END of the hour (heldHalfWidth), as the heard one.
			run(`wind, silent ${n} h, cone ${label} ±${heldHalfWidth(n * 60, persistence).toFixed(1)}° (end of hour)`, held, { persistence });
			run(`wind, silent ${n} h, round-4 cone ${label} ±${heldHalfWidth(n * 60, persistence, 0).toFixed(1)}° (start of hour)`, held, { persistence, heldHour: 0 });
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
	/** @type {(h: any, k: number) => import('../src/lib/plume/ensemble.js').Knowledge | null} */
	const heardPrev = (h, k) => {
		if (k < 1) return null;
		const said = ep.hours[k - 1];
		const kt = Math.round(said.u10 / KT);
		return { wind: { direction: said.direction, u10: Math.max(kt * KT, 0.5), calm: said.calm || kt === 0, ageMin: 15, heard: true }, stability: null, mix: null, possible: possible(h) };
	};
	// Round 4: the list cone is aged to the END of the hour (ensemble.js heardHalfWidth, the app's
	// own code path). The round-3 cone (broadcast age only) is kept as a second row to reconcile.
	run('heard prev: the previous hour heard 15 min ago, lid + class lost', heardPrev);
	run('heard prev, round-3 cone (broadcast age only), lid + class lost', heardPrev, { heardHour: 0 });
	// The baseline the radio is worth against: nothing heard, the station silent, class and lid lost.
	run('silent: no wind, lid + class lost', (h, k) => (k < 1 ? null : { wind: null, stability: null, mix: null, possible: possible(h) }));
}
