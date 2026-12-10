// Value of information in a blackout: which missing input (wind direction, wind speed, stability
// class, lid) would shrink the warning list most if it became known, and how far the list
// actually shrinks when it does. Uses the app's own model (gaussian.js), its ensemble sets
// (ensemble.js: speed ladder, classes possible at the hour, lids) and the stored data.
//
//   node scripts/voi.mjs [pollutant level] [--hours=stagnant|103,104] [--held=3] [--cone=store|shipped]
//                        [--threads=N]
//   default: NOx 1, every stagnant hour of the January 2017 episode, held 3 h, the 10-year cone
//
// Offline. Reads static/plume/rotterdam.json and static/plume/episode-2017-01.json, and, for the
// climatology weights, the download cache .cache/plume/knmi-344-2015-2024.json,
// .cache/plume/era5-blh-2015-2024.json and .cache/plume/knmi-344-2017-01.json. Without the cache
// it falls back to the direction × class climatology in rotterdam.json (all months and hours)
// and uniform speed and lid weights, and says so. Takes several minutes (worker threads).
//
// States, per episode hour (truth = the hour's stored wind, class and ERA5 lid):
//   silent   no wind reading at all, class and lid unknown: every direction (10° grid), the
//            UNKNOWN_SPEEDS, every class possible at the hour, the LIDS and the class default
//   held Nh  the station went silent N hours earlier: the cone around that reading for its age
//            (the 10-year light-wind p95 from data/plume/blackout-store.json, or the table
//            shipped in ensemble.js with --cone=shipped), heldSpeeds; class and lid unknown
// Expected list if X becomes known = sum over the values x of X of w(x) · |union of the members
// with X = x|. Weights:
//   uniform      every value of X in the state equally likely
//   climate      direction and speed: KNMI 344 2015–2024, same month, UTC hour ±1; lid: ERA5
//                2015–2024, same month, UTC hour ±1, snapped to the nearest ensemble lid (after
//                the 100 m floor); class: uniform over the possible classes (ASSUMED: no class
//                climatology we trust until the pasquill() low-sun fix)
//   turn (held)  direction: the 10-year distribution of the signed turn after N hours from a
//                light-wind start (FH ≤ 2 m/s), KNMI 344, restricted to the cone and renormalised
// Realised: the list when the true value becomes known, one input after the other.
//
// valueOfInformation() below is a pure function (no Node APIs) for the page's "most valuable
// missing input"; it needs per-member hit bitsets from the ensemble worker (envelope() keeps
// only votes today).

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { gridConcentration, kgPerYearToGPerS, URBAN_MIN_MIX } from '../src/lib/plume/gaussian.js';
import { sample } from '../src/lib/plume/exposure.js';
import { TRAVEL_HOURS, isStagnant, unpackEpisode } from '../src/lib/plume/episode.js';
import { pasquill } from '../src/lib/plume/climate.js';
import {
	PERSISTENCE,
	LIDS,
	UNKNOWN_SPEEDS,
	coneDirections,
	coneHalfWidth,
	heldSpeeds,
	possibleClasses,
	solarElevation
} from '../src/lib/plume/ensemble.js';

/** ASSUMED (Ideator A, round 2): one caller, 90 minutes, about 3 minutes per call. */
const CALL_N = 30;
const STATIC = new URL('../static/plume/', import.meta.url);
const CACHE = new URL('../.cache/plume/', import.meta.url);
const STORE = new URL('../../../data/plume/blackout-store.json', import.meta.url);

// ───────────────────────── pure part (usable in the browser) ─────────────────────────

/** Number of set bits in a 32-bit word. @param {number} v */
const pop = (v) => {
	v -= (v >>> 1) & 0x55555555;
	v = (v & 0x33333333) + ((v >>> 2) & 0x33333333);
	return (((v + (v >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
};

/**
 * Size of the union of the members' hit sets.
 * @param {Uint32Array} hits members × words bits, member m at [m·words, (m+1)·words)
 * @param {number} words @param {Iterable<number>} idx member indices
 * @param {Uint32Array} [acc] scratch, length words (returned filled with the union)
 */
export function unionSize(hits, words, idx, acc = new Uint32Array(words)) {
	acc.fill(0);
	for (const m of idx) for (let w = 0; w < words; w++) acc[w] |= hits[m * words + w];
	let n = 0;
	for (let w = 0; w < words; w++) n += pop(acc[w]);
	return n;
}

/**
 * Expected list size if one input becomes known, per input, and the input that shrinks it most.
 * @param {object} o
 * @param {Record<string, any>[]} o.members the members of the current state (plain objects)
 * @param {Uint32Array} o.hits their hit bitsets (members × words), same order
 * @param {number} o.words
 * @param {string[]} o.inputs keys of the members that are still unknown, e.g. ['direction', 'u10', 'stability', 'mix']
 * @param {Record<string, (v: any) => number>} [o.weights] per input, the weight of a value (renormalised over the
 *   values present); missing = uniform
 * @returns {{ now: number, expected: Record<string, number>, best: string | null }}
 */
export function valueOfInformation({ members, hits, words, inputs, weights = {} }) {
	const acc = new Uint32Array(words);
	const all = members.map((_, i) => i);
	const now = unionSize(hits, words, all, acc);
	/** @type {Record<string, number>} */
	const expected = {};
	for (const key of inputs) {
		/** @type {Map<any, number[]>} */
		const groups = new Map();
		members.forEach((m, i) => {
			const v = m[key];
			if (!groups.has(v)) groups.set(v, []);
			/** @type {number[]} */ (groups.get(v)).push(i);
		});
		if (groups.size < 2) continue;
		const wf = weights[key] ?? (() => 1);
		let wsum = 0;
		let e = 0;
		for (const [v, idx] of groups) {
			const w = Math.max(0, wf(v));
			if (!w) continue;
			wsum += w;
			e += w * unionSize(hits, words, idx, acc);
		}
		if (wsum > 0) expected[key] = e / wsum;
	}
	let best = null;
	for (const k of Object.keys(expected)) if (best === null || expected[k] < expected[best]) best = k;
	return { now, expected, best };
}

// ───────────────────────── worker: hit bitsets for a chunk of members ─────────────────────────

/** @param {string} pollutant */
function loadModel(pollutant) {
	const d = JSON.parse(readFileSync(new URL('rotterdam.json', STATIC), 'utf8'));
	const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions[pollutant] ?? 0) }));
	const sites = d.sites.map((/** @type {any[]} */ [x, y, kind, name]) => ({ x, y, kind, name }));
	return { d, sources, sites };
}

if (!isMainThread && workerData?.voi) {
	const { sources, sites, d } = loadModel(workerData.pollutant);
	const words = Math.ceil(sites.length / 32);
	parentPort?.on('message', ({ id, members, level }) => {
		const out = new Uint32Array(members.length * words);
		members.forEach((/** @type {any} */ met, /** @type {number} */ m) => {
			const [f] = gridConcentration({ sources, grid: d.grid, met, travel: TRAVEL_HOURS });
			for (let i = 0; i < sites.length; i++) if (sample(f, d.grid, sites[i].x, sites[i].y) >= level) out[m * words + (i >> 5)] |= 1 << (i & 31);
		});
		parentPort?.postMessage({ id, out }, [out.buffer]);
	});
}

// ───────────────────────── main ─────────────────────────

const isMain = isMainThread && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await main();

async function main() {
	const args = process.argv.slice(2);
	const opt = (/** @type {string} */ k, /** @type {string} */ dflt) => args.find((a) => a.startsWith(`--${k}=`))?.split('=')[1] ?? dflt;
	const pos = args.filter((a) => !a.startsWith('--'));
	const pollutant = pos[0] ?? 'NOx';
	const level = +(pos[1] ?? 1);
	const heldH = +opt('held', '3');
	const coneName = opt('cone', 'store');
	const threads = +opt('threads', String(Math.max(1, availableParallelism() - 1)));

	const { d, sources, sites } = loadModel(pollutant);
	const words = Math.ceil(sites.length / 32);
	const ep = unpackEpisode(JSON.parse(readFileSync(new URL('episode-2017-01.json', STATIC), 'utf8')));
	const { lon, lat } = d.origin;

	// The cone: the 10-year light-wind p95 (blackout-store.json), or the one shipped in ensemble.js.
	const store = JSON.parse(readFileSync(STORE, 'utf8'));
	const p95 = store.wind.persistence.quantiles.indexOf(0.95);
	/** @type {[number, number][]} */
	const storeCone = [[0, 0], ...store.wind.persistence.lowWindStart.map((/** @type {any} */ r) => /** @type {[number, number]} */ ([r.lagH * 60, r.turnDeg[p95]])), [2880, 180]];
	const cone = coneName === 'shipped' ? PERSISTENCE : storeCone;

	// ── Climatology from the download cache (10 years), else the app's stored climate ──
	const haveCache = existsSync(new URL('knmi-344-2015-2024.json', CACHE)) && existsSync(new URL('era5-blh-2015-2024.json', CACHE));
	/** @type {{ t: number, dd: number, fh: number }[]} */
	let knmi = [];
	/** @type {Map<number, number>} */
	const blh = new Map();
	if (haveCache) {
		for (const line of JSON.parse(readFileSync(new URL('knmi-344-2015-2024.json', CACHE), 'utf8')).split('\n')) {
			if (!line.trim() || line.startsWith('#')) continue;
			const [, ymd, hh, dd, fh] = line.split(',').map((s) => s.trim());
			if (ymd > '20241231' || dd === '' || fh === '') continue;
			const t = Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3;
			knmi.push({ t, dd: +dd, fh: +fh });
		}
		knmi.sort((a, b) => a.t - b.t);
		const era5 = JSON.parse(readFileSync(new URL('era5-blh-2015-2024.json', CACHE), 'utf8'));
		era5.hourly.time.forEach((/** @type {string} */ t, /** @type {number} */ i) => {
			const v = era5.hourly.boundary_layer_height[i];
			if (v !== null && v !== undefined) blh.set(Date.parse(`${t}:00Z`), v);
		});
	}
	const calmDD = (/** @type {number} */ dd) => dd === 0 || dd === 990;
	const near = (/** @type {number[]} */ ladder, /** @type {number} */ v) => ladder.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), ladder[0]);
	const inWindow = (/** @type {number} */ t, /** @type {number} */ month, /** @type {number} */ hour) => {
		const dt = new Date(t);
		const dh = Math.abs(dt.getUTCHours() - hour);
		return dt.getUTCMonth() === month && Math.min(dh, 24 - dh) <= 1;
	};
	/** Direction weights (36 bins), speed weights (on the ladder) and lid weights for month and UTC hour. */
	const climateFor = (/** @type {number} */ month, /** @type {number} */ hour, /** @type {number[]} */ speedLadder) => {
		const dir = new Float64Array(36);
		/** @type {Map<number, number>} */
		const spd = new Map();
		/** @type {Map<number, number>} */
		const lid = new Map();
		let n = 0;
		if (haveCache) {
			for (const h of knmi) {
				if (!inWindow(h.t, month, hour)) continue;
				n++;
				if (!calmDD(h.dd)) dir[Math.round((h.dd % 360) / 10) % 36]++;
				const u = near(speedLadder, Math.max(h.fh / 10, 0.5));
				spd.set(u, (spd.get(u) ?? 0) + 1);
			}
			for (const [t, v] of blh) {
				if (!inWindow(t, month, hour)) continue;
				const l = near(LIDS, Math.max(v, URBAN_MIN_MIX));
				lid.set(l, (lid.get(l) ?? 0) + 1);
			}
		} else {
			for (const [deg, , f] of d.climate.bins) dir[Math.round(deg / 10) % 36] += f;
		}
		return {
			n,
			dir: (/** @type {number} */ deg) => dir[Math.round(deg / 10) % 36],
			speed: haveCache ? (/** @type {number} */ u) => spd.get(u) ?? 0 : () => 1,
			lid: haveCache ? (/** @type {number | string} */ l) => (l === 'default' ? 0 : lid.get(/** @type {number} */ (l)) ?? 0) : (/** @type {any} */ l) => (l === 'default' ? 0 : 1)
		};
	};
	/** Signed turn distribution after `lag` hours from a light-wind start, 10° bins, −180..170. */
	const turnDist = (/** @type {number} */ lag) => {
		const bins = new Float64Array(36);
		const byT = new Map(knmi.map((h) => [h.t, h]));
		for (const a of knmi) {
			if (calmDD(a.dd) || a.fh > 20) continue;
			const b = byT.get(a.t + lag * 3600e3);
			if (!b || calmDD(b.dd)) continue;
			const s = ((((b.dd - a.dd) % 360) + 540) % 360) - 180;
			bins[(Math.round(s / 10) + 36) % 36]++;
		}
		return (/** @type {number} */ s) => bins[(Math.round((((s % 360) + 540) % 360 - 180) / 10) + 36) % 36];
	};
	const turn = haveCache ? turnDist(heldH) : () => 1;

	// ── The class before the low-sun fix (radiation > 0 = day), from the 2017 cache, for before/after ──
	/** @type {Map<number, { q: number, n: number | null }>} */
	const knmi17 = new Map();
	if (existsSync(new URL('knmi-344-2017-01.json', CACHE)))
		for (const line of JSON.parse(readFileSync(new URL('knmi-344-2017-01.json', CACHE), 'utf8')).split('\n')) {
			if (!line.trim() || line.startsWith('#')) continue;
			const [, ymd, hh, , , q, n] = line.split(',').map((s) => s.trim());
			const t = Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3;
			knmi17.set(t, { q: Math.max(+q, 0) || 0, n: n === '' ? null : +n });
		}
	const oldClass = (/** @type {any} */ h) => {
		const r = knmi17.get(Date.parse(h.t));
		return r ? pasquill(h.u10, (r.q * 10000) / 3600, r.n) : null; // no elevation: the old rule
	};

	// ── Worker pool ──
	const pool = Array.from({ length: threads }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { voi: true, pollutant } }));
	let nextId = 0;
	/** @type {Map<number, (o: Uint32Array) => void>} */
	const waiting = new Map();
	for (const w of pool) w.on('message', ({ id, out }) => /** @type {any} */ (waiting.get(id))(out));
	/** @param {any[]} members */
	const hitsOf = async (members) => {
		const n = pool.length;
		const chunks = pool.map((_, i) => members.filter((_, m) => m % n === i));
		const parts = await Promise.all(
			chunks.map((c, i) => new Promise((res) => {
				const id = nextId++;
				waiting.set(id, res);
				pool[i].postMessage({ id, members: c, level });
			}))
		);
		const hits = new Uint32Array(members.length * words);
		parts.forEach((p, i) => {
			let k = 0;
			for (let m = i; m < members.length; m += n, k++) hits.set(/** @type {Uint32Array} */ (p).subarray(k * words, (k + 1) * words), m * words);
		});
		return hits;
	};
	const truthHits = async (/** @type {any[]} */ mets) => hitsOf(mets);

	// ── Hours ──
	const which = opt('hours', 'stagnant');
	// --site=name: print where that site stands in each call order (0 = not on the list)
	const siteName = opt('site', '');
	const siteIdx = siteName ? sites.findIndex((/** @type {any} */ x) => x.name === siteName) : -1;
	const hours = which === 'stagnant' ? ep.hours.filter(isStagnant) : which.split(',').map((k) => ep.hours[+k]);
	const t0 = performance.now();
	console.log(`# voi.mjs  ${pollutant} ≥ ${level} µg/m³, ${hours.length} hours, held ${heldH} h, cone ${coneName} (${cone.map(([a, h]) => `${a / 60}h:${h}°`).join(' ')}), weights ${haveCache ? 'KNMI 344 + ERA5 2015–2024 (cache)' : 'rotterdam.json climate (all months), uniform speed and lid'}`);
	console.log(`# columns: k, time UTC, truth dir/u/class(stored)/class(old rule)/lid | silent: now, E[dir] E[speed] E[class] E[lid] (climate), E[dir] uniform | realised silent→dir→dir+u→dir+u+class | dir±10/±20/±30 (with u) | truth(stored), truth(old class), missed by dir+u union (stored/old) | after dir: E[u] E[class] E[lid] | call order: hits in first 30, top-K % | held: now, E[dir] turn/climate/uniform, realised dir, dir+u, truth dir in cone`);
	const rows = [];
	for (const h of hours) {
		const t = Date.parse(h.t);
		const month = new Date(t).getUTCMonth();
		const hourUTC = new Date(t).getUTCHours();
		const classes = possibleClasses(t, lon, lat);
		const prev = ep.hours[h.k - heldH];
		const heldU = prev ? heldSpeeds(prev.u10) : [];
		const speeds = [...new Set([...UNKNOWN_SPEEDS, ...heldU, h.u10])].sort((a, b) => a - b);
		/** @type {(number | 'default')[]} */
		const lids = [...LIDS, 'default'];
		const dirs = coneDirections(0, 180);
		/** @type {any[]} */
		const members = [];
		for (const direction of dirs) for (const u10 of speeds) for (const stability of classes) for (const mix of lids) members.push(mix === 'default' ? { u10, direction, stability } : { u10, direction, stability, mix });
		const hits = await hitsOf(members);
		const tag = members.map((m) => ({ direction: m.direction, u10: m.u10, stability: m.stability, mix: m.mix ?? 'default' }));
		const climate = climateFor(month, hourUTC, UNKNOWN_SPEEDS);
		const sub = (/** @type {(m: any) => boolean} */ f) => {
			const idx = tag.map((m, i) => (f(m) ? i : -1)).filter((i) => i >= 0);
			return { idx, members: idx.map((i) => tag[i]), hits: (() => { const o = new Uint32Array(idx.length * words); idx.forEach((i, j) => o.set(hits.subarray(i * words, (i + 1) * words), j * words)); return o; })() };
		};
		const size = (/** @type {(m: any) => boolean} */ f) => unionSize(hits, words, tag.map((m, i) => (f(m) ? i : -1)).filter((i) => i >= 0));
		const angle = (/** @type {number} */ a, /** @type {number} */ b) => { const x = Math.abs(a - b) % 360; return x > 180 ? 360 - x : x; };
		const inUnknown = (/** @type {any} */ m) => UNKNOWN_SPEEDS.includes(m.u10);

		// Silent
		const S = sub(inUnknown);
		const vClim = valueOfInformation({ members: S.members, hits: S.hits, words, inputs: ['direction', 'u10', 'stability', 'mix'], weights: { direction: climate.dir, u10: climate.speed, mix: climate.lid } });
		const vUni = valueOfInformation({ members: S.members, hits: S.hits, words, inputs: ['direction'] });
		const rDir = size((m) => inUnknown(m) && m.direction === h.direction);
		const rDirU = size((m) => m.direction === h.direction && m.u10 === h.u10);
		const rDirUC = size((m) => m.direction === h.direction && m.u10 === h.u10 && m.stability === h.stability);
		// Lid known: the stored ERA5 lid after the 100 m floor, snapped to the nearest ensemble lid (exact when ≤ 100 m or on the ladder)
		const lidT = near(LIDS, Math.max(h.mix, URBAN_MIN_MIX));
		const lidExact = Math.max(h.mix, URBAN_MIN_MIX) === lidT;
		const rDirUL = size((m) => m.direction === h.direction && m.u10 === h.u10 && m.mix === lidT);
		const rPm = (/** @type {number} */ w) => size((m) => angle(m.direction, h.direction) <= w && m.u10 === h.u10);
		// Second stage: the direction is known (true value); which input next?
		const D = sub((m) => inUnknown(m) && m.direction === h.direction);
		const v2 = valueOfInformation({ members: D.members, hits: D.hits, words, inputs: ['u10', 'stability', 'mix'], weights: { u10: climate.speed, mix: climate.lid } });
		// Truth: stored class (and the old-rule class), stored ERA5 lid
		const fc = oldClass(h);
		const truthMets = [{ u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix }, ...(fc ? [{ u10: h.u10, direction: h.direction, stability: fc, mix: h.mix }] : [])];
		const th = await truthHits(truthMets);
		const truthN = unionSize(th, words, [0]);
		const siteTruth = siteIdx >= 0 ? (th[siteIdx >> 5] >>> (siteIdx & 31)) & 1 : null;
		const fixedN = fc ? unionSize(th, words, [1]) : NaN;
		// Missed: truth sites (stored class, then fixed class) not in the dir+u union
		const accDU = new Uint32Array(words);
		unionSize(hits, words, tag.map((m, i) => (m.direction === h.direction && m.u10 === h.u10 ? i : -1)).filter((i) => i >= 0), accDU);
		const missed = (/** @type {number} */ j) => { let n = 0; for (let w = 0; w < words; w++) n += pop(th[j * words + w] & ~accDU[w]); return n; };

		// Call order: sites ranked by the (weighted) share of members that flag them, ties by site order.
		// callN: of the first CALL_N, how many the hour's real weather flags; topK: of the K sites the real
		// weather flags, the share among the first K (as ensemble-check.js "call order holds").
		const truthSet = (/** @type {number} */ i) => (th[i >> 5] >>> (i & 31)) & 1;
		const order = (/** @type {(m: any) => number} */ wf) => {
			const v = new Float64Array(sites.length);
			tag.forEach((m, j) => {
				const w = wf(m);
				if (!w) return;
				for (let x = 0; x < words; x++) {
					let b = hits[j * words + x];
					while (b) { const lo = b & -b; v[x * 32 + (31 - Math.clz32(lo))] += w; b ^= lo; }
				}
			});
			const o = sites.map((_, i) => i).filter((i) => v[i] > 0).sort((a, b) => v[b] - v[a] || a - b);
			let callN = 0;
			for (const i of o.slice(0, CALL_N)) callN += truthSet(i);
			let topK = 0;
			for (const i of o.slice(0, truthN)) topK += truthSet(i);
			const rank = siteIdx >= 0 ? o.indexOf(siteIdx) + 1 || null : null;
			return { callN, topK: truthN ? topK / truthN : NaN, rank };
		};
		const wClim = (/** @type {any} */ m) => climate.dir(m.direction) * climate.speed(m.u10) * (m.mix === 'default' ? 0 : climate.lid(m.mix));
		const calls = {
			silentU: order((m) => (inUnknown(m) ? 1 : 0)),
			silentC: order((m) => (inUnknown(m) ? wClim(m) : 0)),
			heard: order((m) => (angle(m.direction, h.direction) <= 20 && m.u10 === h.u10 ? 1 : 0)),
			// ASSUMED error shape of a heard reading: most likely the heard value, less likely ±20°
			heardW: order((m) => (angle(m.direction, h.direction) <= 20 && m.u10 === h.u10 ? 1 - angle(m.direction, h.direction) / 30 : 0)),
			known: order((m) => (m.direction === h.direction && m.u10 === h.u10 ? 1 : 0))
		};

		// Held N h
		let held = null;
		if (prev) {
			const half = prev.calm ? 180 : coneHalfWidth(heldH * 60, cone);
			const cdirs = new Set(coneDirections(prev.calm ? 0 : prev.direction, half));
			const inHeld = (/** @type {any} */ m) => cdirs.has(m.direction) && heldU.includes(m.u10);
			const H = sub(inHeld);
			const rel = (/** @type {number} */ dir) => ((dir - prev.direction + 540) % 360) - 180;
			const vTurn = valueOfInformation({ members: H.members, hits: H.hits, words, inputs: ['direction'], weights: { direction: (v) => (prev.calm ? 1 : turn(rel(v))) } });
			const vHC = valueOfInformation({ members: H.members, hits: H.hits, words, inputs: ['direction'], weights: { direction: climate.dir } });
			const vHU = valueOfInformation({ members: H.members, hits: H.hits, words, inputs: ['direction'] });
			const inCone = cdirs.has(h.direction);
			calls.heldT = order((m) => (inHeld(m) ? (prev.calm ? 1 : turn(rel(m.direction))) * (m.mix === 'default' ? 0 : climate.lid(m.mix)) : 0));
			calls.heldU = order((m) => (inHeld(m) ? 1 : 0));
			held = {
				now: vTurn.now,
				turn: vTurn.expected.direction,
				climate: vHC.expected.direction,
				uniform: vHU.expected.direction,
				dir: inCone ? size((m) => inHeld(m) && m.direction === h.direction) : NaN,
				dirU: inCone && heldU.includes(h.u10) ? size((m) => m.direction === h.direction && m.u10 === h.u10) : NaN,
				inCone
			};
		}
		const row = {
			k: h.k, t: h.t, dir: h.direction, u: h.u10, cls: h.stability, fc, mix: h.mix,
			now: vClim.now, eDir: vClim.expected.direction, eU: vClim.expected.u10, eC: vClim.expected.stability, eL: vClim.expected.mix, eDirUni: vUni.expected.direction, best: vClim.best,
			rDir, rDirU, rDirUC, rDirUL, lidExact, r10: rPm(10), r20: rPm(20), r30: rPm(30), truthN, fixedN, missStored: missed(0), missFixed: fc ? missed(1) : NaN, v2, calls, held
		};
		rows.push(row);
		const f = (/** @type {number} */ x) => (Number.isFinite(x) ? Math.round(x) : '–');
		console.log(
			[row.k, row.t.slice(5, 13), ...(siteTruth === null ? [] : [`site:${siteTruth ? 'flagged' : 'not flagged'}`]), `${row.dir}/${row.u}/${row.cls}/${fc ?? '?'}/${row.mix}`, '|', row.now, f(row.eDir), f(row.eU), f(row.eC), f(row.eL), f(row.eDirUni), row.best, '|',
				`${row.now}→${row.rDir}→${row.rDirU}→${row.rDirUC}`, `dir+u+lid ${row.rDirUL}${row.lidExact ? '' : '~'}`, '|', `${row.r10}/${row.r20}/${row.r30}`, '|', row.truthN, f(row.fixedN), `${row.missStored}/${f(row.missFixed)}`, '|', `${f(v2.expected.u10)} ${f(v2.expected.stability)} ${f(v2.expected.mix)} ${v2.best}`, '|',
				Object.entries(calls).map(([k, c]) => `${k} ${c.callN}/${CALL_N} ${Number.isFinite(c.topK) ? Math.round(100 * c.topK) : '–'}%${siteIdx >= 0 ? ` #${c.rank ?? 0}` : ''}`).join(' '), '|',
				held ? `${held.now} ${f(held.turn)}/${f(held.climate)}/${f(held.uniform)} ${f(held.dir)} ${f(held.dirU)} ${held.inCone ? 'in' : 'OUT'}` : '–'].join(' ')
		);
	}
	pool.forEach((w) => w.terminate());

	// ── Summary over the hours ──
	const q = (/** @type {number[]} */ xs, /** @type {number} */ p) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : NaN; };
	const sumr = (/** @type {string} */ name, /** @type {number[]} */ xs, /** @type {number} */ dp = 0) => console.log(`${name}: median ${q(xs, 0.5).toFixed(dp)}, p10–p90 ${q(xs, 0.1).toFixed(dp)}–${q(xs, 0.9).toFixed(dp)}, min–max ${q(xs, 0).toFixed(dp)}–${q(xs, 1).toFixed(dp)} (n = ${xs.filter(Number.isFinite).length})`);
	console.log(`\n## Summary, ${rows.length} hours, ${((performance.now() - t0) / 1000).toFixed(0)} s, ${sites.length} sites`);
	sumr('silent list', rows.map((r) => r.now));
	sumr('E[list | direction known], climate-weighted', rows.map((r) => r.eDir));
	sumr('E[list | direction known], uniform', rows.map((r) => r.eDirUni));
	sumr('E[list | speed known], climate', rows.map((r) => r.eU));
	sumr('E[list | class known], uniform over possible', rows.map((r) => r.eC));
	sumr('E[list | lid known], ERA5-weighted', rows.map((r) => r.eL));
	sumr('silent / E[direction], climate (factor)', rows.map((r) => r.now / r.eDir), 1);
	sumr('realised: direction known', rows.map((r) => r.rDir));
	sumr('realised: direction and speed known', rows.map((r) => r.rDirU));
	sumr('realised: direction, speed, class known', rows.map((r) => r.rDirUC));
	sumr('realised: direction, speed, lid known (class unknown)', rows.map((r) => r.rDirUL));
	sumr('realised: direction ±20° and speed', rows.map((r) => r.r20));
	sumr('realised: direction ±30° and speed', rows.map((r) => r.r30));
	sumr('truth (all known, stored class)', rows.map((r) => r.truthN));
	sumr('truth (all known, class by the old rule)', rows.map((r) => r.fixedN));
	console.log(`best first input (climate weights): ${JSON.stringify(rows.reduce((/** @type {Record<string, number>} */ a, r) => ((a[r.best] = (a[r.best] ?? 0) + 1), a), {}))}`);
	sumr('after direction: E[speed known]', rows.map((r) => r.v2.expected.u10));
	sumr('after direction: E[class known]', rows.map((r) => r.v2.expected.stability));
	sumr('after direction: E[lid known]', rows.map((r) => r.v2.expected.mix));
	console.log(`best second input: ${JSON.stringify(rows.reduce((/** @type {Record<string, number>} */ a, r) => ((a[r.v2.best] = (a[r.v2.best] ?? 0) + 1), a), {}))}`);
	console.log(`truth sites missed by dir+speed union: stored class ${rows.reduce((a, r) => a + r.missStored, 0)}, old-rule class ${rows.reduce((a, r) => a + (r.missFixed || 0), 0)} (site-hours)`);
	const hs = rows.filter((r) => r.held);
	sumr(`held ${heldH} h: list`, hs.map((r) => r.held.now));
	sumr(`held ${heldH} h: E[direction], turn-weighted`, hs.map((r) => r.held.turn));
	sumr(`held ${heldH} h: E[direction], climate-weighted`, hs.map((r) => r.held.climate));
	sumr(`held ${heldH} h: E[direction], uniform in cone`, hs.map((r) => r.held.uniform));
	sumr(`held ${heldH} h: realised direction`, hs.map((r) => r.held.dir));
	sumr(`held ${heldH} h: realised direction and speed`, hs.map((r) => r.held.dirU));
	for (const k of ['silentU', 'silentC', 'heldU', 'heldT', 'heard', 'heardW', 'known']) {
		sumr(`call order ${k}: real-weather sites among the first ${CALL_N}`, rows.map((r) => r.calls[k]?.callN ?? NaN));
		sumr(`call order ${k}: top-K holds (%)`, rows.map((r) => 100 * (r.calls[k]?.topK ?? NaN)));
		const tot = rows.reduce((a, r) => a + (r.calls[k] && r.truthN ? Math.min(CALL_N, r.truthN) : 0), 0);
		console.log(`  pooled: ${rows.reduce((a, r) => a + (r.calls[k]?.callN ?? 0), 0)} of ${tot} possible hits in the first ${CALL_N}`);
	}
	console.log(`held ${heldH} h: true direction outside the cone in ${hs.filter((r) => !r.held.inCone).length} of ${hs.length} hours`);
}
