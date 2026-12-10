// Merges the per-hour JSON lines of scripts/ensemble-check.js (OUT=…, run in SHARD=i/n pieces)
// into one table per case. Blackout round 4: the full-episode run of 'heard prev' and 'silent'.
//
//   node scripts/ensemble-merge.js file.ndjson [more.ndjson ...]
//
// Each case twice: every hour, and the stagnant hours only (episode.js isStagnant; the hours
// Ideator B's scripts/voi-sweep.mjs uses).
//
// Columns: hours (all, and with at least one true site), weathers per hour (mean), true
// site-hours, list site-hours, missed site-hours (% and in how many hours, the worst hour), and the
// right calls in the first 30: summed hits over (a) 30 × hours with a true site and (b) Σ min(30,
// true sites) over those hours ("possible"), uniform and weighted (weighted only in hours with a
// direction, so its denominators are its own).

import { readFileSync } from 'node:fs';

const rows = process.argv
	.slice(2)
	.flatMap((f) => readFileSync(f, 'utf8').split('\n'))
	.filter(Boolean)
	.map((l) => JSON.parse(l));
/** @type {Map<string, any[]>} */
const byCase = new Map();
for (const r of rows) {
	const key = `${r.pollutant} ≥ ${r.level} | ${r.case}`;
	if (!byCase.has(key)) byCase.set(key, []);
	/** @type {any[]} */ (byCase.get(key)).push(r);
}
const pct = (/** @type {number} */ a, /** @type {number} */ b) => (b ? `${((100 * a) / b).toFixed(1)}%` : '–');
console.log('| Case | Hours (with a true site) | Weathers per hour | True site-hours | List site-hours | Missed | Hours with a miss | Worst hour | Right of 30, uniform: of 30·h / of possible | Right of 30, weighted: of 30·h / of possible |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
// Every hour, then the stagnant hours only (Ideator B's 71 h in scripts/voi-sweep.mjs).
for (const [key, all] of [...byCase].flatMap(([key, rs]) => [[key, rs], [`${key} · stagnant hours`, rs.filter((r) => r.stagnant)]])) {
	const rs = /** @type {any[]} */ (all);
	rs.sort((a, b) => a.k - b.k);
	const sum = (/** @type {(r: any) => number} */ f, list = rs) => list.reduce((a, r) => a + f(r), 0);
	const withTrue = rs.filter((r) => r.truth > 0);
	const missH = rs.filter((r) => r.missed > 0);
	const worst = missH.reduce((/** @type {any} */ a, r) => (!a || r.missed > a.missed ? r : a), null);
	const wRows = withTrue.filter((r) => r.top30w !== null);
	const u = sum((r) => r.top30u, withTrue);
	const w = sum((r) => r.top30w, wRows);
	console.log(
		`| ${key} | ${rs.length} (${withTrue.length}) | ${Math.round(sum((r) => r.members) / rs.length)} | ${sum((r) => r.truth)} | ${sum((r) => r.union)} | ${sum((r) => r.missed)} (${pct(sum((r) => r.missed), sum((r) => r.truth))}) | ${missH.length} | ${worst ? `${worst.t} (${worst.missed} of ${worst.truth})` : '–'} | ${u} / ${30 * withTrue.length} = ${pct(u, 30 * withTrue.length)}; of ${sum((r) => r.trueIn30, withTrue)} = ${pct(u, sum((r) => r.trueIn30, withTrue))} | ${wRows.length ? `${w} / ${30 * wRows.length} = ${pct(w, 30 * wRows.length)}; of ${sum((r) => r.trueIn30, wRows)} = ${pct(w, sum((r) => r.trueIn30, wRows))}` : '–'} |`
	);
}
