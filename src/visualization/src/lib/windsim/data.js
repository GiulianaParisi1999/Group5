// Fetches windsim-grid data (see format.js) for the browser, and caches it.

import { decode, filePath, valueCount } from './format.js';

/** @typedef {import('./format.js').Manifest} Manifest */

/** @param {string} url */
async function fetchBuffer(url) {
	const res = await fetch(url);
	if (!res.ok) throw new Error(`windsim: ${url}: HTTP ${res.status}`);
	return res.arrayBuffer();
}

/**
 * One dataset: a folder with a manifest.json.
 * @param {string} base the folder's URL, ending in /
 */
export async function openDataset(base) {
	const res = await fetch(`${base}manifest.json`);
	if (!res.ok) throw new Error(`windsim: no manifest at ${base}`);
	/** @type {Manifest} */
	const manifest = await res.json();
	const { nx, ny, nz } = manifest.grid;
	const mask = new Uint8Array(await fetchBuffer(base + manifest.mask.file));
	if (mask.length !== nx * ny * nz) throw new Error('windsim: mask size does not match the grid');

	/** @type {Map<string, Promise<any>>} */
	const cache = new Map();

	/** @template T @param {string} key @param {() => Promise<T>} load @returns {Promise<T>} */
	const cached = (key, load) => {
		let p = cache.get(key);
		if (!p) cache.set(key, (p = load()));
		return p;
	};

	/** @param {string} caseId @param {string} variable @param {number} t @returns {Promise<Float32Array>} */
	const variable = (caseId, variable, t = 0) =>
		cached(`${caseId}/${variable}/${manifest.variables[variable].steady ? 0 : t}`, async () => {
			const values = decode(await fetchBuffer(base + filePath(manifest, caseId, variable, t)), manifest.variables[variable]);
			if (values.length !== valueCount(manifest, variable)) throw new Error(`windsim: ${variable} has the wrong size`);
			return values;
		});

	/**
	 * A wind case: u, v, w and the building mask interleaved per cell (for the GPU), and the
	 * horizontal wind at pedestrian height (for the comfort map).
	 * @param {string} caseId @param {number} pedHeight
	 * @returns {Promise<{ rgba: Float32Array, pedU: Float32Array, pedV: Float32Array }>}
	 */
	const wind = (caseId, pedHeight) =>
		cached(`${caseId}/wind/${pedHeight}`, async () => {
			const [u, v, w] = await Promise.all(['u', 'v', 'w'].map((name) => variable(caseId, name)));
			const n3 = nx * ny * nz;
			const rgba = new Float32Array(n3 * 4);
			for (let c = 0; c < n3; c++) {
				rgba[c * 4] = u[c];
				rgba[c * 4 + 1] = v[c];
				rgba[c * 4 + 2] = w[c];
				rgba[c * 4 + 3] = mask[c];
			}
			// Linear between the two cell centres around pedHeight.
			const dz = manifest.grid.dz;
			const zf = Math.min(Math.max(pedHeight / dz - 0.5, 0), nz - 1);
			const k0 = Math.floor(zf);
			const k1 = Math.min(k0 + 1, nz - 1);
			const t = zf - k0;
			const n2 = nx * ny;
			const pedU = new Float32Array(n2);
			const pedV = new Float32Array(n2);
			for (let c = 0; c < n2; c++) {
				pedU[c] = u[c + n2 * k0] * (1 - t) + u[c + n2 * k1] * t;
				pedV[c] = v[c + n2 * k0] * (1 - t) + v[c + n2 * k1] * t;
			}
			return { rgba, pedU, pedV };
		});

	/** Ground-level building mask, 1 where a building covers the column at pedestrian height. */
	const groundMask = mask.slice(0, nx * ny);

	return { base, manifest, mask, groundMask, variable, wind };
}

/** @typedef {Awaited<ReturnType<typeof openDataset>>} Dataset */

/**
 * The two precomputed cases around a wind direction, and how much of the second to mix in.
 * @param {Manifest['cases']} cases @param {number} direction degrees, where the wind comes from
 * @returns {{ a: string, b: string, mix: number }}
 */
export function casesAround(cases, direction) {
	const sorted = [...cases].sort((p, q) => p.direction_deg - q.direction_deg);
	const d = ((direction % 360) + 360) % 360;
	for (let n = 0; n < sorted.length; n++) {
		const p = sorted[n];
		const q = sorted[(n + 1) % sorted.length];
		const span = (q.direction_deg - p.direction_deg + 360) % 360 || 360;
		const off = (d - p.direction_deg + 360) % 360;
		if (off <= span) return { a: p.id, b: q.id, mix: sorted.length === 1 ? 0 : off / span };
	}
	return { a: sorted[0].id, b: sorted[0].id, mix: 0 };
}
