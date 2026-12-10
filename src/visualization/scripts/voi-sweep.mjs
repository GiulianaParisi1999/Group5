// Right calls in the first 30 with an honest heard wind, per threshold and per heard-weight shape.
//
//   node scripts/voi-sweep.mjs [--hours=stagnant|103,…] [--classes=band|shipped] [--age=15] [--heard-hour=0] [--held=3]
//                              [--threads=N] [--json=path] [--site=name]
//   default: every stagnant hour of the January 2017 episode, classes by solar-elevation band, the
//   heard reading 15 min old, held reading 3 h old, NOx 1/5/10/20 and PM10 2/5/10 µg/m³
//
// The question (Mentors J and T, blackout round 2): at 07:45 the operator hears the previous
// hour's wind on the radio and triages the coming hour with it. How many of the first 30 calls on
// the phone page go to a site that the hour's real weather flags? So the heard wind here is the
// PREVIOUS hour's stored wind (a persistence step), never the hour's own wind; the hour is scored
// against its own stored wind, class and ERA5 lid ("truth").
//
// States per hour k (all built with plausibleWeather() from src/lib/plume/ensemble.js, as the page does):
//   silent   no reading: every direction (10° grid), UNKNOWN_SPEEDS, the classes possible at the
//            hour, the LIDS and the class default
//   held     the station's last reading is `--held` hours old (hour k − held): the shipped cone
//   heard    hour k − 1's wind, heard on the radio `--age` minutes ago: ±max(20°, cone) on a 5°
//            grid, heardSpeeds; class and lid unknown. A calm reading gives every direction.
//   self     (retired, for reconciliation only) hour k's own wind heard at age 0: the round-2 case
//   oracle   hour k's own direction and speed exactly, class and lid unknown: the ceiling of
//            knowing the wind
// Call orders: sites by the share of members that flag them (votes), with the members weighted:
//   silentU / heldU / oracle uniform; silentC climate-weighted (direction, speed, lid; see voi.mjs);
//   heard and self by HEARD_WEIGHTS (= ensemble.js WEIGHT_SHAPES: uniform, tri30, tri45) of the distance to
//   the heard direction. ASSUMED shapes: no ATIS recordings to measure the heard error against.
// Classes: `band` (default) is our reading of the round-2 must-fix, not the shipped
//   possibleClasses(): per 10 minutes of the hour, sun ≤ 0° → D–F, 0–15° → C–F, 15–35° → B–D,
//   above 35° → A–D, and the union over the hour. `shipped` uses possibleClasses() as it is.
// Site concentrations are computed only at the grid cells sample() needs, with the same physics
// as gridConcentration() (effective(), concentration(), the same skips); `--check` compares
// against gridConcentration + sample for a few members.
//
// Offline. Reads static/plume/rotterdam.json, static/plume/episode-2017-01.json and, for the
// climate weights of silentC and the VOI, .cache/plume/knmi-344-2015-2024.json and
// .cache/plume/era5-blh-2015-2024.json (without the cache: uniform, and it says so).

import { readFileSync, existsSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { availableParallelism } from 'node:os';
import { gridConcentration, kgPerYearToGPerS, effective, concentration, sigmas, downwind, mixingHeight, URBAN_MIN_MIX } from '../src/lib/plume/gaussian.js';
import { sample } from '../src/lib/plume/exposure.js';
import { TRAVEL_HOURS, isStagnant, unpackEpisode } from '../src/lib/plume/episode.js';
import { LIDS, UNKNOWN_SPEEDS, plausibleWeather, possibleClasses, solarElevation } from '../src/lib/plume/ensemble.js';
import { unionSize, valueOfInformation, angleBetween, HEARD_WEIGHTS, callOrder, rightCalls, wordsFor } from '../src/lib/plume/voi.js';

const STATIC = new URL('../static/plume/', import.meta.url);
const CACHE = new URL('../.cache/plume/', import.meta.url);
/** ASSUMED (Ideator A, round 2): one caller, about 3 minutes per call. */
const CALL_N = 30;
const LEVELS = [['NOx', 1], ['NOx', 5], ['NOx', 10], ['NOx', 20], ['PM10', 2], ['PM10', 5], ['PM10', 10]];
const POLLUTANTS = ['NOx', 'PM10'];

function loadModel() {
	const d = JSON.parse(readFileSync(new URL('rotterdam.json', STATIC), 'utf8'));
	const sources = d.sources.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: POLLUTANTS.map((p) => kgPerYearToGPerS(s.emissions[p] ?? 0)) }));
	const sites = d.sites.map((/** @type {any[]} */ [x, y, kind, name]) => ({ x, y, kind, name }));
	const g = d.grid;
	// The four cells sample() reads per site, and the bilinear weights.
	/** @type {Map<number, number>} */
	const cellIdx = new Map();
	/** @type {number[]} */
	const cells = [];
	const taps = sites.map((/** @type {any} */ s) => {
		const fx = (s.x - g.x0) / g.dx - 0.5;
		const fy = (s.y - g.y0) / g.dx - 0.5;
		const i = Math.floor(fx);
		const j = Math.floor(fy);
		if (!Number.isFinite(fx) || i < 0 || j < 0 || i >= g.nx - 1 || j >= g.ny - 1) return null;
		const tx = fx - i;
		const ty = fy - j;
		const id = (/** @type {number} */ a, /** @type {number} */ b) => {
			const c = b * g.nx + a;
			if (!cellIdx.has(c)) { cellIdx.set(c, cells.length); cells.push(c); }
			return /** @type {number} */ (cellIdx.get(c));
		};
		return [id(i, j), id(i + 1, j), id(i, j + 1), id(i + 1, j + 1), tx, ty];
	});
	return { d, grid: g, sources, sites, cells, taps };
}

/**
 * Concentration per pollutant at the cells, as gridConcentration() computes the field (Float32 sums).
 * @returns {Float32Array[]} one array per pollutant, cells.length
 */
function cellConcentration(/** @type {any} */ m, /** @type {any} */ met) {
	const { grid, sources, cells } = m;
	const out = POLLUTANTS.map(() => new Float32Array(cells.length));
	const [ex, ey] = downwind(met.direction);
	const lid = met.mix === undefined ? undefined : mixingHeight(met);
	for (const src of sources) {
		if (!src.q.some((/** @type {number} */ q) => q > 0)) continue;
		const { He, u, above } = effective(src, met);
		if (above) continue;
		const maxReach = Math.min(60000, u * 3600 * TRAVEL_HOURS);
		for (let c = 0; c < cells.length; c++) {
			const cell = cells[c];
			const i = cell % grid.nx;
			const j = (cell - i) / grid.nx;
			const rx = grid.x0 + (i + 0.5) * grid.dx - src.x;
			const ry = grid.y0 + (j + 0.5) * grid.dx - src.y;
			const along = rx * ex + ry * ey;
			if (along < 1 || along > maxReach) continue;
			const across = -rx * ey + ry * ex;
			if (Math.abs(across) > 4 * sigmas(met.stability, along)[0] + grid.dx) continue;
			for (let p = 0; p < POLLUTANTS.length; p++) if (src.q[p] > 0) out[p][c] += concentration(src.q[p], along, across, 1.5, He, u, met.stability, lid);
		}
	}
	return out;
}

/** Site values from cell values (sample(), bilinear). */
function siteValues(/** @type {any} */ m, /** @type {Float32Array} */ cv, /** @type {Float32Array} */ out, /** @type {number} */ off) {
	m.taps.forEach((/** @type {any} */ t, /** @type {number} */ s) => {
		if (!t) { out[off + s] = 0; return; }
		const [a, b, c, d, tx, ty] = t;
		out[off + s] = (cv[a] * (1 - tx) + cv[b] * tx) * (1 - ty) + (cv[c] * (1 - tx) + cv[d] * tx) * ty;
	});
}

if (!isMainThread && workerData?.sweep) {
	const m = loadModel();
	const S = m.sites.length;
	parentPort?.on('message', ({ id, members }) => {
		const out = new Float32Array(members.length * POLLUTANTS.length * S);
		members.forEach((/** @type {any} */ met, /** @type {number} */ k) => {
			const cv = cellConcentration(m, met);
			for (let p = 0; p < POLLUTANTS.length; p++) siteValues(m, cv[p], out, (k * POLLUTANTS.length + p) * S);
		});
		parentPort?.postMessage({ id, out }, [out.buffer]);
	});
}

const isMain = isMainThread && process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) await main();

async function main() {
	const args = process.argv.slice(2);
	const opt = (/** @type {string} */ k, /** @type {string} */ dflt) => args.find((a) => a.startsWith(`--${k}=`))?.split('=').slice(1).join('=') ?? dflt;
	const classMode = opt('classes', 'band');
	const ageMin = +opt('age', '15');
	// --heard-hour=0 rebuilds the round-3 heard cone (broadcast age only), for the before/after line;
	// default: the app's HEARD_HOUR (the list cone is the p95 at the age to the END of the hour).
	const heardHour = opt('heard-hour', '') === '' ? undefined : +opt('heard-hour', '');
	const heldH = +opt('held', '3');
	const threads = +opt('threads', String(Math.max(1, availableParallelism() - 2)));
	const jsonOut = opt('json', '');
	const siteName = opt('site', 'Prokino Charlois KDV');

	const M = loadModel();
	const { d, sites } = M;
	const S = sites.length;
	const words = wordsFor(S);
	const siteIdx = sites.findIndex((/** @type {any} */ s) => s.name === siteName);
	const ep = unpackEpisode(JSON.parse(readFileSync(new URL('episode-2017-01.json', STATIC), 'utf8')));
	const { lon, lat } = d.origin;

	// --check: the cell path against gridConcentration + sample
	if (args.includes('--check')) {
		let maxRel = 0;
		let flips = 0;
		const mets = [{ u10: 2, direction: 270, stability: 'E', mix: 100 }, { u10: 0.5, direction: 130, stability: 'F' }, { u10: 6, direction: 20, stability: 'C', mix: 400 }, { u10: 1, direction: 255, stability: 'D', mix: 150 }];
		for (const met of mets) {
			const cv = cellConcentration(M, met);
			for (let p = 0; p < POLLUTANTS.length; p++) {
				const [f] = gridConcentration({ sources: M.sources.map((/** @type {any} */ s) => ({ ...s, q: s.q[p] })), grid: M.grid, met, travel: TRAVEL_HOURS });
				const mine = new Float32Array(S);
				siteValues(M, cv[p], mine, 0);
				for (let s = 0; s < S; s++) {
					const ref = sample(f, M.grid, sites[s].x, sites[s].y);
					if (ref > 1e-6) maxRel = Math.max(maxRel, Math.abs(mine[s] - ref) / ref);
					for (const [pol, lv] of LEVELS) if (pol === POLLUTANTS[p] && (ref >= lv) !== (mine[s] >= lv)) flips++;
				}
			}
		}
		console.log(`check: ${mets.length} members × ${S} sites × 2 pollutants; max relative difference ${maxRel.toExponential(2)}; threshold flips ${flips}`);
		return;
	}

	// ── Classes ──
	const bandClasses = (/** @type {number} */ t) => {
		const set = new Set();
		for (let m = 0; m <= 60; m += 10) {
			const e = solarElevation(t + m * 60000, lon, lat);
			const add = e <= 0 ? ['D', 'E', 'F'] : e <= 15 ? ['C', 'D', 'E', 'F'] : e <= 35 ? ['B', 'C', 'D'] : ['A', 'B', 'C', 'D'];
			add.forEach((c) => set.add(c));
		}
		return ['A', 'B', 'C', 'D', 'E', 'F'].filter((c) => set.has(c));
	};
	const classesAt = (/** @type {number} */ t) => (classMode === 'shipped' ? possibleClasses(t, lon, lat) : bandClasses(t));

	// ── Climate weights (as voi.mjs): KNMI 344 and ERA5 2015–2024, same month, UTC hour ±1 ──
	const haveCache = existsSync(new URL('knmi-344-2015-2024.json', CACHE)) && existsSync(new URL('era5-blh-2015-2024.json', CACHE));
	/** @type {{ t: number, dd: number, fh: number }[]} */
	const knmi = [];
	/** @type {[number, number][]} */
	const blh = [];
	if (haveCache) {
		for (const line of JSON.parse(readFileSync(new URL('knmi-344-2015-2024.json', CACHE), 'utf8')).split('\n')) {
			if (!line.trim() || line.startsWith('#')) continue;
			const [, ymd, hh, dd, fh] = line.split(',').map((s) => s.trim());
			if (ymd > '20241231' || dd === '' || fh === '') continue;
			knmi.push({ t: Date.parse(`${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}T00:00:00Z`) + (Number(hh) - 1) * 3600e3, dd: +dd, fh: +fh });
		}
		const era5 = JSON.parse(readFileSync(new URL('era5-blh-2015-2024.json', CACHE), 'utf8'));
		era5.hourly.time.forEach((/** @type {string} */ t, /** @type {number} */ i) => {
			const v = era5.hourly.boundary_layer_height[i];
			if (v !== null && v !== undefined) blh.push([Date.parse(`${t}:00Z`), v]);
		});
	}
	const near = (/** @type {number[]} */ ladder, /** @type {number} */ v) => ladder.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), ladder[0]);
	const inWindow = (/** @type {number} */ t, /** @type {number} */ month, /** @type {number} */ hour) => {
		const dt = new Date(t);
		const dh = Math.abs(dt.getUTCHours() - hour);
		return dt.getUTCMonth() === month && Math.min(dh, 24 - dh) <= 1;
	};
	/** @type {Map<string, any>} */
	const climCache = new Map();
	const climateFor = (/** @type {number} */ month, /** @type {number} */ hour) => {
		const key = `${month}/${hour}`;
		if (climCache.has(key)) return climCache.get(key);
		const dir = new Float64Array(36);
		/** @type {Map<number, number>} */
		const spd = new Map();
		/** @type {Map<number, number>} */
		const lid = new Map();
		if (haveCache) {
			for (const h of knmi) {
				if (!inWindow(h.t, month, hour)) continue;
				if (!(h.dd === 0 || h.dd === 990)) dir[Math.round((h.dd % 360) / 10) % 36]++;
				const u = near(UNKNOWN_SPEEDS, Math.max(h.fh / 10, 0.5));
				spd.set(u, (spd.get(u) ?? 0) + 1);
			}
			for (const [t, v] of blh) {
				if (!inWindow(t, month, hour)) continue;
				const l = near(LIDS, Math.max(v, URBAN_MIN_MIX));
				lid.set(l, (lid.get(l) ?? 0) + 1);
			}
		}
		const c = {
			dir: haveCache ? (/** @type {number} */ deg) => dir[Math.round(deg / 10) % 36] : () => 1,
			speed: haveCache ? (/** @type {number} */ u) => spd.get(u) ?? 0 : () => 1,
			lid: haveCache ? (/** @type {any} */ l) => (l === undefined ? 0 : lid.get(l) ?? 0) : (/** @type {any} */ l) => (l === undefined ? 0 : 1)
		};
		climCache.set(key, c);
		return c;
	};

	// ── Worker pool ──
	const pool = Array.from({ length: threads }, () => new Worker(fileURLToPath(import.meta.url), { workerData: { sweep: true } }));
	let nextId = 0;
	/** @type {Map<number, (o: Float32Array) => void>} */
	const waiting = new Map();
	for (const w of pool) w.on('message', ({ id, out }) => /** @type {any} */ (waiting.get(id))(out));
	/** Site values for members: [member][pollutant][site]. @param {any[]} members */
	const valuesOf = async (members) => {
		const n = pool.length;
		const per = POLLUTANTS.length * S;
		const chunks = pool.map((_, i) => members.filter((_, m) => m % n === i));
		const parts = await Promise.all(chunks.map((c, i) => new Promise((res) => { const id = nextId++; waiting.set(id, res); pool[i].postMessage({ id, members: c }); })));
		const vals = new Float32Array(members.length * per);
		parts.forEach((p, i) => {
			let k = 0;
			for (let m = i; m < members.length; m += n, k++) vals.set(/** @type {Float32Array} */ (p).subarray(k * per, (k + 1) * per), m * per);
		});
		return vals;
	};

	const keyOf = (/** @type {any} */ m) => `${m.direction}|${m.u10}|${m.stability}|${m.mix ?? 'd'}`;
	const which = opt('hours', 'stagnant');
	// An hour needs a previous hour to hear: the episode's first hour (k = 0) is left out, and said.
	const asked = which === 'stagnant' ? ep.hours.filter(isStagnant) : which.split(',').map((k) => ep.hours[+k]);
	const hours = asked.filter((h) => h.k >= 1);
	if (hours.length < asked.length) console.log(`# left out (no previous hour to hear): ${asked.filter((h) => h.k < 1).map((h) => h.t).join(', ')}`);
	const t0 = performance.now();
	console.log(`# voi-sweep.mjs  ${hours.length} hours, classes ${classMode}, heard = previous hour's wind ${ageMin} min old (list cone ${heardHour === undefined ? 'app default, to the end of the hour' : `heardHour ${heardHour}`}), held ${heldH} h, weights ${haveCache ? 'KNMI 344 + ERA5 2015–2024' : 'UNIFORM (no cache)'}, ${threads} threads`);
	const ORDERS = ['silentU', 'silentC', 'heldU', ...Object.keys(HEARD_WEIGHTS).map((w) => `heard_${w}`), ...Object.keys(HEARD_WEIGHTS).map((w) => `self_${w}`), 'oracle'];
	// Exploratory (added in round 3 before its result was seen): order by the members' mean value at
	// the site (the expected increment) instead of the share of members over the level.
	const MEAN_ORDERS = ['silentMean', 'heldMean', 'heardMean_uniform', 'heardMean_tri30', 'selfMean_uniform', 'oracleMean'];
	/** @type {any[]} */
	const rows = [];
	for (const h of hours) {
		const t = Date.parse(h.t);
		const possible = classesAt(t);
		const prev = ep.hours[h.k - 1];
		const old = ep.hours[h.k - heldH];
		const K = (/** @type {any} */ wind) => ({ wind, stability: null, mix: null, possible });
		const states = {
			silent: plausibleWeather(K(null)).members,
			held: old ? plausibleWeather(K({ direction: old.direction, u10: old.u10, calm: old.calm, ageMin: heldH * 60 })).members : [],
			heard: plausibleWeather(K({ direction: prev.direction, u10: prev.u10, calm: prev.calm, ageMin, heard: true }), heardHour === undefined ? {} : { heardHour }).members,
			self: plausibleWeather(K({ direction: h.direction, u10: h.u10, calm: false, ageMin: 0, heard: true })).members,
			oracle: plausibleWeather({ wind: { direction: h.direction, u10: h.u10, ageMin: 0 }, stability: null, mix: null, possible }).members
		};
		const truthMet = { u10: h.u10, direction: h.direction, stability: h.stability, mix: h.mix };
		/** @type {Map<string, number>} */
		const index = new Map();
		/** @type {any[]} */
		const all = [];
		const add = (/** @type {any} */ m) => { const k = keyOf(m); if (!index.has(k)) { index.set(k, all.length); all.push(m); } return /** @type {number} */ (index.get(k)); };
		const truthI = add(truthMet);
		/** @type {Record<string, number[]>} */
		const idx = {};
		for (const [name, ms] of Object.entries(states)) idx[name] = ms.map(add);
		const vals = await valuesOf(all);
		const clim = climateFor(new Date(t).getUTCMonth(), new Date(t).getUTCHours());
		const per = POLLUTANTS.length * S;

		/** @type {any} */
		const row = { k: h.k, t: h.t, truth: `${h.direction}/${h.u10}/${h.stability}/${h.mix}${h.calm ? '/calm' : ''}`, heard: `${prev.direction}/${prev.u10}${prev.calm ? '/calm' : ''}`, held: old ? `${old.direction}/${old.u10}${old.calm ? '/calm' : ''}` : null, classes: possible.join(''), members: Object.fromEntries(Object.entries(idx).map(([k, v]) => [k, v.length])), levels: {} };
		for (const [pol, level] of LEVELS) {
			const p = POLLUTANTS.indexOf(pol);
			const hits = new Uint32Array(all.length * words);
			for (let m = 0; m < all.length; m++) {
				const base = m * per + p * S;
				for (let s = 0; s < S; s++) if (vals[base + s] >= level) hits[m * words + (s >> 5)] |= 1 << (s & 31);
			}
			const truthBits = hits.subarray(truthI * words, (truthI + 1) * words);
			const isTrue = (/** @type {number} */ i) => ((truthBits[i >> 5] >>> (i & 31)) & 1) === 1;
			const trueN = unionSize(hits, words, [truthI]);
			const acc = new Uint32Array(words);
			const sizeAndMissed = (/** @type {number[]} */ ix) => {
				const n = unionSize(hits, words, ix, acc);
				let missed = 0;
				for (let w = 0; w < words; w++) { let b = truthBits[w] & ~acc[w]; while (b) { missed++; b &= b - 1; } }
				return { n, missed };
			};
			const sizes = Object.fromEntries(Object.entries(idx).map(([k, ix]) => [k, sizeAndMissed(ix)]));
			// VOI in the silent state (climate weights as voi.mjs; class uniform over the possible classes)
			const sm = idx.silent.map((i) => all[i]);
			const sh = new Uint32Array(sm.length * words);
			idx.silent.forEach((i, j) => sh.set(hits.subarray(i * words, (i + 1) * words), j * words));
			const voiC = valueOfInformation({ members: sm, hits: sh, words, inputs: ['direction', 'u10', 'stability', 'mix'], weights: { direction: clim.dir, u10: clim.speed, mix: clim.lid } });
			const voiU = valueOfInformation({ members: sm, hits: sh, words, inputs: ['direction'] });
			// Orders
			const weightVec = (/** @type {number[]} */ ix, /** @type {(m: any) => number} */ wf) => { const w = new Float64Array(all.length); for (const i of ix) w[i] += wf(all[i]); return w; };
			/** @type {Record<string, Float64Array>} */
			const W = {
				silentU: weightVec(idx.silent, () => 1),
				silentC: weightVec(idx.silent, (m) => clim.dir(m.direction) * clim.speed(m.u10) * clim.lid(m.mix)),
				heldU: weightVec(idx.held, () => 1),
				oracle: weightVec(idx.oracle, () => 1)
			};
			for (const [wn, f] of Object.entries(HEARD_WEIGHTS)) {
				W[`heard_${wn}`] = weightVec(idx.heard, (m) => (prev.calm ? 1 : f(angleBetween(m.direction, prev.direction))));
				W[`self_${wn}`] = weightVec(idx.self, (m) => f(angleBetween(m.direction, h.direction)));
			}
			// Tie-break as the app (ensemble.js callOrder): the highest value any member of the state gives the site
			const peakOf = (/** @type {number[]} */ ix) => { const pk = new Float64Array(S); for (const i of ix) { const base = i * per + p * S; for (let s = 0; s < S; s++) if (vals[base + s] > pk[s]) pk[s] = vals[base + s]; } return pk; };
			/** @type {Record<string, Float64Array>} */
			const PK = { silent: peakOf(idx.silent), held: peakOf(idx.held), heard: peakOf(idx.heard), self: peakOf(idx.self), oracle: peakOf(idx.oracle) };
			const stateOf = (/** @type {string} */ name) => (name.startsWith('silent') ? 'silent' : name.startsWith('held') ? 'held' : name.startsWith('heard') ? 'heard' : name.startsWith('self') ? 'self' : 'oracle');
			/** @type {Record<string, any>} */
			const calls = {};
			for (const name of ORDERS) {
				const o = callOrder(hits, words, S, W[name], PK[stateOf(name)]);
				const rc = rightCalls(o, isTrue, trueN, CALL_N);
				calls[name] = { ...rc, rank: siteIdx >= 0 ? o.indexOf(siteIdx) + 1 || null : null };
			}
			const meanOrder = (/** @type {number[]} */ ix, /** @type {(m: any) => number} */ wf) => {
				const v = new Float64Array(S);
				for (const i of ix) { const w = wf(all[i]); if (!w) continue; const base = i * per + p * S; for (let s = 0; s < S; s++) v[s] += w * vals[base + s]; }
				const o = [];
				for (let s = 0; s < S; s++) if (v[s] > 0) o.push(s);
				return o.sort((a, b) => v[b] - v[a] || a - b);
			};
			const MO = {
				silentMean: meanOrder(idx.silent, () => 1),
				heldMean: meanOrder(idx.held, () => 1),
				heardMean_uniform: meanOrder(idx.heard, () => 1),
				heardMean_tri30: meanOrder(idx.heard, (m) => (prev.calm ? 1 : HEARD_WEIGHTS.tri30(angleBetween(m.direction, prev.direction)))),
				selfMean_uniform: meanOrder(idx.self, () => 1),
				oracleMean: meanOrder(idx.oracle, () => 1)
			};
			for (const [name, o] of Object.entries(MO)) calls[name] = { ...rightCalls(o, isTrue, trueN, CALL_N), rank: siteIdx >= 0 ? o.indexOf(siteIdx) + 1 || null : null };
			row.levels[`${pol} ${level}`] = {
				trueN, siteTrue: siteIdx >= 0 ? isTrue(siteIdx) : null, sizes,
				voi: { now: voiC.now, eDir: voiC.expected.direction, eU: voiC.expected.u10, eC: voiC.expected.stability, eL: voiC.expected.mix, best: voiC.best, eDirUni: voiU.expected.direction },
				calls
			};
		}
		rows.push(row);
		const L = row.levels['NOx 1'];
		console.log(`${h.k} ${h.t} truth ${row.truth} heard ${row.heard} held ${row.held} ${row.classes} | NOx1 silent ${L.sizes.silent.n} heard ${L.sizes.heard.n} (missed ${L.sizes.heard.missed}) true ${L.trueN} | rc ${['silentU', 'heldU', 'heard_uniform', 'heard_tri30', 'oracle'].map((k) => `${L.calls[k].hit}/${L.calls[k].possible}`).join(' ')}`);
	}
	pool.forEach((w) => w.terminate());
	console.log(`\n# ${rows.length} hours in ${((performance.now() - t0) / 1000).toFixed(0)} s`);

	// ── Summary per level ──
	const q = (/** @type {number[]} */ xs, /** @type {number} */ p) => { const s = xs.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))] : NaN; };
	const med = (/** @type {number[]} */ xs) => `${q(xs, 0.5)} (${q(xs, 0.1)}–${q(xs, 0.9)})`;
	for (const [pol, level] of LEVELS) {
		const key = `${pol} ${level}`;
		const Ls = rows.map((r) => r.levels[key]);
		console.log(`\n## ${key} µg/m³, ${rows.length} hours`);
		console.log(`sizes, median (p10–p90): silent ${med(Ls.map((l) => l.sizes.silent.n))}, held ${med(Ls.map((l) => l.sizes.held.n))}, heard ${med(Ls.map((l) => l.sizes.heard.n))}, oracle ${med(Ls.map((l) => l.sizes.oracle.n))}, true ${med(Ls.map((l) => l.trueN))}`);
		console.log(`hours with true list ≥ ${CALL_N}: ${Ls.filter((l) => l.trueN >= CALL_N).length}; with true list 0: ${Ls.filter((l) => l.trueN === 0).length}`);
		console.log(`true sites missed (site-hours, of ${Ls.reduce((a, l) => a + l.trueN, 0)}): silent ${Ls.reduce((a, l) => a + l.sizes.silent.missed, 0)}, held ${Ls.reduce((a, l) => a + l.sizes.held.missed, 0)}, heard ${Ls.reduce((a, l) => a + l.sizes.heard.missed, 0)} (in ${Ls.filter((l) => l.sizes.heard.missed > 0).length} hours), self ${Ls.reduce((a, l) => a + l.sizes.self.missed, 0)}, oracle ${Ls.reduce((a, l) => a + l.sizes.oracle.missed, 0)}`);
		console.log(`VOI silent: E[dir] climate ${med(Ls.map((l) => Math.round(l.voi.eDir)))}, ratio silent/E[dir] ${med(Ls.map((l) => +(l.voi.now / l.voi.eDir).toFixed(2)))}, uniform E[dir] ${med(Ls.map((l) => Math.round(l.voi.eDirUni)))}; best first input ${JSON.stringify(Ls.reduce((/** @type {any} */ a, l) => ((a[l.voi.best] = (a[l.voi.best] ?? 0) + 1), a), {}))}`);
		for (const name of [...ORDERS, ...MEAN_ORDERS]) {
			const hit = Ls.reduce((a, l) => a + l.calls[name].hit, 0);
			const pos = Ls.reduce((a, l) => a + l.calls[name].possible, 0);
			console.log(`  ${name.padEnd(14)} pooled ${hit}/${pos} = ${pos ? ((100 * hit) / pos).toFixed(0) : '–'}%, per hour (of 30) ${med(Ls.map((l) => l.calls[name].hit))}`);
		}
	}
	if (jsonOut) writeFileSync(jsonOut, JSON.stringify({ args, classMode, ageMin, heardHour: heardHour ?? 'default', heldH, hours: rows }, null, 1));
}
