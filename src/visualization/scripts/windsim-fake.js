// Writes a PLACEHOLDER wind field for the Afrikaanderwijk in the windsim-grid format, into
// static/windsim/afrikaanderwijk-fake/ (gitignored). It stands in for PALM-4U, OpenLB or
// ENVI-met output until real runs exist.
//
// ┌──────────────────────────────────────────────────────────────────────────────────────────┐
// │ FAKE PHYSICS. Nothing here is a simulation result. The flow is a power-law inflow,      │
// │ slowed in made-up wakes behind buildings and made divergence-free layer by layer;       │
// │ temperature and concentration are rules of thumb. Use it to build and test the viewer.  │
// └──────────────────────────────────────────────────────────────────────────────────────────┘
//
//   node scripts/windsim-fake.js           write it if it's missing or out of date
//   node scripts/windsim-fake.js --force   write it again
//
// Buildings: 3DBAG LoD1.2 footprints from the 3DBAG WFS; if that fails, the bundled copy in
// data/windsim/afrikaanderwijk-buildings.geojson.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORMAT, VERSION, localToLngLat, lngLatToLocal, encode } from '../src/lib/windsim/format.js';

const GENERATOR_VERSION = 1; // bump when the output changes, so `npm run dev` rewrites it
const HERE = dirname(fileURLToPath(import.meta.url));
const OUT = join(HERE, '../static/windsim/afrikaanderwijk-fake');
const BUNDLED = join(HERE, '../../../data/windsim/afrikaanderwijk-buildings.geojson');

// The grid: 640 m × 640 m around the Afrikaanderplein pilot area, 5 m cells, 60 m high.
const CENTER = { lon: 4.50013, lat: 51.90151 };
const GRID = { nx: 128, ny: 128, nz: 24, dx: 5, dy: 5, dz: 2.5 };
const SIZE_X = GRID.nx * GRID.dx;
const SIZE_Y = GRID.ny * GRID.dy;
const ORIGIN = (() => {
	const [lon, lat] = localToLngLat(CENTER, -SIZE_X / 2, -SIZE_Y / 2);
	return { lon, lat };
})();

const DIRECTIONS = [0, 45, 90, 135, 180, 225, 270, 315]; // where the wind comes from
const REF_SPEED = 5; // m/s at REF_HEIGHT
const REF_HEIGHT = 10;
const PROFILE_EXPONENT = 0.3; // power-law exponent for an urban surface
const PED_HEIGHT = 1.75;
const TIMES = [
	{ t: 0, label: '12:00', base: 27.5, traffic: 0.8 },
	{ t: 7200, label: '14:00', base: 29.5, traffic: 1.0 },
	{ t: 14400, label: '16:00', base: 30.0, traffic: 1.3 },
	{ t: 21600, label: '18:00', base: 28.0, traffic: 1.1 }
];
// Paul Krugerstraat, south-west to north-east, from the OpenMapTiles basemap.
const STREET = [
	[4.4964, 51.8988],
	[4.4989, 51.9002],
	[4.5027, 51.9023],
	[4.5037, 51.903],
	[4.5042, 51.9034]
];

const VARIABLES = {
	u: { unit: 'm/s', dims: 'zyx', dtype: 'int16', scale: 0.002, offset: 0, steady: true, description: 'eastward wind' },
	v: { unit: 'm/s', dims: 'zyx', dtype: 'int16', scale: 0.002, offset: 0, steady: true, description: 'northward wind' },
	w: { unit: 'm/s', dims: 'zyx', dtype: 'int16', scale: 0.002, offset: 0, steady: true, description: 'upward wind' },
	T: { unit: '°C', dims: 'yx', height: PED_HEIGHT, dtype: 'int16', scale: 0.01, offset: 0, steady: false, description: 'air temperature' },
	c: { unit: 'µg/m³', dims: 'yx', height: PED_HEIGHT, dtype: 'uint16', scale: 0.01, offset: 0, steady: false, description: 'traffic pollutant (NO₂-like) concentration' }
};

const { nx, ny, nz, dx, dz } = GRID;
const N2 = nx * ny;

async function main() {
	const force = process.argv.includes('--force');
	const manifestFile = join(OUT, 'manifest.json');
	if (!force && existsSync(manifestFile)) {
		const old = JSON.parse(await readFile(manifestFile, 'utf8'));
		if (old.generator_version === GENERATOR_VERSION) {
			console.log(`windsim: placeholder field is up to date (${OUT})`);
			return;
		}
	}
	const t0 = Date.now();
	const buildings = await loadBuildings();
	const height = rasterize(buildings); // building height per column, 0 = open
	const mask = new Uint8Array(N2 * nz);
	for (let k = 0; k < nz; k++)
		for (let c = 0; c < N2; c++) mask[c + N2 * k] = height[c] > (k + 0.5) * dz ? 1 : 0;

	await mkdir(OUT, { recursive: true });
	await writeFile(join(OUT, 'mask.bin'), mask);
	await writeFile(join(OUT, 'buildings.geojson'), JSON.stringify(buildings));

	const source = streetCells();
	const fields = DIRECTIONS.map((dir) => flowField(dir, height));
	const plumes = fields.map((f) => plume(f.ped, height, source));
	const peak = Math.max(...plumes.map((p) => p.reduce((a, b) => Math.max(a, b), 0)));
	const cases = [];
	for (let n = 0; n < DIRECTIONS.length; n++) {
		const id = `d${String(DIRECTIONS[n]).padStart(3, '0')}`;
		cases.push({ id, direction_deg: DIRECTIONS[n], reference_speed: REF_SPEED, reference_height: REF_HEIGHT });
		await mkdir(join(OUT, id), { recursive: true });
		const f = fields[n];
		for (const name of /** @type {const} */ (['u', 'v', 'w']))
			await writeFile(join(OUT, id, `${name}_0000.bin`), encode(f[name], VARIABLES[name]));
		const temperatureBase = temperature(f.ped, height);
		for (let t = 0; t < TIMES.length; t++) {
			const tag = String(t).padStart(4, '0');
			const T = temperatureBase.map((x) => x + TIMES[t].base);
			const c = plumes[n].map((x) => 15 + (60 * x * TIMES[t].traffic) / peak);
			await writeFile(join(OUT, id, `T_${tag}.bin`), encode(T, VARIABLES.T));
			await writeFile(join(OUT, id, `c_${tag}.bin`), encode(c, VARIABLES.c));
		}
	}

	const manifest = {
		format: FORMAT,
		version: VERSION,
		synthetic: true,
		generator_version: GENERATOR_VERSION,
		title: 'Afrikaanderwijk, Rotterdam: PLACEHOLDER wind field',
		notes:
			'FAKE PHYSICS, not simulation results. Power-law inflow, made-up building wakes, ' +
			'2D divergence-free projection per layer; temperature and concentration are rules of thumb. ' +
			'Written by src/visualization/scripts/windsim-fake.js.',
		origin: ORIGIN,
		grid: GRID,
		times: TIMES.map(({ t, label }) => ({ t, label })),
		cases,
		variables: VARIABLES,
		path: '{case}/{var}_{t}.bin',
		mask: { file: 'mask.bin', dtype: 'uint8', dims: 'zyx' },
		buildings: 'buildings.geojson',
		sources: [{ type: 'line', name: 'Paul Krugerstraat (fake traffic)', coordinates: STREET }]
	};
	await writeFile(manifestFile, JSON.stringify(manifest, null, '\t'));
	console.log(`windsim: wrote the placeholder field in ${((Date.now() - t0) / 1000).toFixed(1)} s (${OUT})`);
}

// ── Buildings ─────────────────────────────────────────────────────────────────────────────

/** @returns {Promise<any>} a FeatureCollection whose features have `properties.h` */
async function loadBuildings() {
	const [w, s] = localToLngLat(ORIGIN, -50, -50);
	const [e, n] = localToLngLat(ORIGIN, SIZE_X + 50, SIZE_Y + 50);
	const url =
		'https://data.3dbag.nl/api/BAG3D/wfs?service=WFS&version=2.0.0&request=GetFeature' +
		'&typeNames=BAG3D:lod12&outputFormat=application/json&srsName=EPSG:4326&count=5000' +
		`&bbox=${s},${w},${n},${e},urn:ogc:def:crs:EPSG::4326`;
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const data = await res.json();
		const features = [];
		for (const f of data.features) {
			const p = f.properties;
			if (p.b3_h_70p == null || p.b3_h_maaiveld == null) continue;
			features.push({
				type: 'Feature',
				properties: { id: p.identificatie, h: Math.round(Math.max(p.b3_h_70p - p.b3_h_maaiveld, 2) * 10) / 10 },
				geometry: f.geometry
			});
		}
		if (!features.length) throw new Error('no buildings');
		console.log(`windsim: ${features.length} buildings from the 3DBAG WFS`);
		return { type: 'FeatureCollection', features };
	} catch (err) {
		console.warn(`windsim: 3DBAG WFS failed (${/** @type {Error} */ (err).message}), using the bundled sample`);
		return JSON.parse(await readFile(BUNDLED, 'utf8'));
	}
}

/** Building height per grid column: the tallest footprint covering the column's centre. */
function rasterize(/** @type {any} */ fc) {
	const height = new Float32Array(N2);
	for (const f of fc.features) {
		const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
		for (const poly of polys) {
			const rings = poly.map((/** @type {[number, number][]} */ ring) => ring.map(([lon, lat]) => lngLatToLocal(ORIGIN, lon, lat)));
			const xs = rings[0].map((/** @type {number[]} */ p) => p[0]);
			const ys = rings[0].map((/** @type {number[]} */ p) => p[1]);
			const i0 = Math.max(0, Math.floor(Math.min(...xs) / dx));
			const i1 = Math.min(nx - 1, Math.ceil(Math.max(...xs) / dx));
			const j0 = Math.max(0, Math.floor(Math.min(...ys) / dx));
			const j1 = Math.min(ny - 1, Math.ceil(Math.max(...ys) / dx));
			for (let j = j0; j <= j1; j++)
				for (let i = i0; i <= i1; i++) {
					const x = (i + 0.5) * dx;
					const y = (j + 0.5) * dx;
					let inside = false;
					for (const ring of rings) if (inRing(ring, x, y)) inside = !inside; // holes flip it back
					if (inside) height[i + nx * j] = Math.max(height[i + nx * j], f.properties.h);
				}
		}
	}
	return height;
}

/** @param {number[][]} ring @param {number} x @param {number} y */
function inRing(ring, x, y) {
	let inside = false;
	for (let a = 0, b = ring.length - 1; a < ring.length; b = a++) {
		const [xa, ya] = ring[a];
		const [xb, yb] = ring[b];
		if (ya > y !== yb > y && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inside = !inside;
	}
	return inside;
}

// ── Flow (FAKE) ───────────────────────────────────────────────────────────────────────────

/** @param {number} z */
const profile = (z) => REF_SPEED * Math.pow(Math.max(z, 1) / REF_HEIGHT, PROFILE_EXPONENT);

/**
 * One inflow direction. Per horizontal layer: the inflow profile, slowed in a wake behind each
 * building, then made divergence-free around the buildings (a 2D pressure projection). w is a
 * rule-of-thumb up- and downdraft on the windward faces.
 * @param {number} directionDeg @param {Float32Array} height
 */
function flowField(directionDeg, height) {
	const rad = (directionDeg * Math.PI) / 180;
	const ex = -Math.sin(rad); // the direction the wind blows towards
	const ey = -Math.cos(rad);
	const u = new Float32Array(N2 * nz);
	const v = new Float32Array(N2 * nz);
	const w = new Float32Array(N2 * nz);
	const us = new Float32Array(N2);
	const vs = new Float32Array(N2);
	const p = new Float32Array(N2);
	const div = new Float32Array(N2);
	const solid = new Uint8Array(N2);

	for (let k = 0; k < nz; k++) {
		const z = (k + 0.5) * dz;
		const U = profile(z);
		for (let c = 0; c < N2; c++) solid[c] = height[c] > z ? 1 : 0;

		// Inflow, slowed in a wake: look upwind for the nearest building at this height.
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const c = i + nx * j;
				if (solid[c]) {
					us[c] = vs[c] = 0;
					continue;
				}
				let factor = 1;
				for (let s = dx; s <= 100; s += dx) {
					const ii = Math.floor(i + 0.5 - (ex * s) / dx);
					const jj = Math.floor(j + 0.5 - (ey * s) / dx);
					if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) break;
					const hb = height[ii + nx * jj];
					if (hb > z) {
						factor = 1 - 0.75 * Math.exp(-s / (2.5 * hb));
						break;
					}
				}
				us[c] = U * ex * factor;
				vs[c] = U * ey * factor;
			}

		// Pressure projection: solve ∇²p = ∇·u* (walls: no flux, domain edges: p = 0), u = u* − ∇p.
		const at = (/** @type {Float32Array} */ a, /** @type {number} */ i, /** @type {number} */ j) =>
			i < 0 || j < 0 || i >= nx || j >= ny ? null : solid[i + nx * j] ? 0 : a[i + nx * j];
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const c = i + nx * j;
				if (solid[c]) continue;
				const ue = at(us, i + 1, j) ?? us[c];
				const uw = at(us, i - 1, j) ?? us[c];
				const vn = at(vs, i, j + 1) ?? vs[c];
				const vsS = at(vs, i, j - 1) ?? vs[c];
				div[c] = (ue - uw + vn - vsS) / (2 * dx);
			}
		p.fill(0);
		for (let iter = 0; iter < 160; iter++)
			for (let colour = 0; colour < 2; colour++)
				for (let j = 0; j < ny; j++)
					for (let i = (j + colour) % 2; i < nx; i += 2) {
						const c = i + nx * j;
						if (solid[c]) continue;
						// Neighbours: a domain edge counts with p = 0, a wall doesn't count (no flux).
						let sum = 0;
						let n = 0;
						if (i + 1 >= nx) n++;
						else if (!solid[c + 1]) (sum += p[c + 1]), n++;
						if (i - 1 < 0) n++;
						else if (!solid[c - 1]) (sum += p[c - 1]), n++;
						if (j + 1 >= ny) n++;
						else if (!solid[c + nx]) (sum += p[c + nx]), n++;
						if (j - 1 < 0) n++;
						else if (!solid[c - nx]) (sum += p[c - nx]), n++;
						if (n) p[c] += 1.7 * ((sum - div[c] * dx * dx) / n - p[c]);
					}
		const pAt = (/** @type {number} */ i, /** @type {number} */ j, /** @type {number} */ own) =>
			i < 0 || j < 0 || i >= nx || j >= ny ? 0 : solid[i + nx * j] ? own : p[i + nx * j];
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const c = i + nx * j;
				const o = c + N2 * k;
				if (solid[c]) continue;
				let uu = us[c] - (pAt(i + 1, j, p[c]) - pAt(i - 1, j, p[c])) / (2 * dx);
				let vv = vs[c] - (pAt(i, j + 1, p[c]) - pAt(i, j - 1, p[c])) / (2 * dx);
				const speed = Math.hypot(uu, vv);
				if (speed > 2.2 * U) {
					uu *= (2.2 * U) / speed;
					vv *= (2.2 * U) / speed;
				}
				u[o] = uu;
				v[o] = vv;
				// Windward face: down-draft below about 2/3 of the building height, up-draft above.
				const ii = Math.floor(i + 0.5 + ex * 1.5);
				const jj = Math.floor(j + 0.5 + ey * 1.5);
				if (ii >= 0 && jj >= 0 && ii < nx && jj < ny) {
					const hb = height[ii + nx * jj];
					if (hb > z) w[o] = 0.35 * U * (z / hb - 0.66);
					else if (hb > 0 && z - hb < 2 * dz) w[o] = 0.25 * U;
				}
			}
	}

	// Pedestrian level, between the two lowest layers.
	const wt = (PED_HEIGHT - 0.5 * dz) / dz;
	const ped = { u: new Float32Array(N2), v: new Float32Array(N2) };
	for (let c = 0; c < N2; c++) {
		ped.u[c] = u[c] * (1 - wt) + u[c + N2] * wt;
		ped.v[c] = v[c] * (1 - wt) + v[c + N2] * wt;
	}
	return { u, v, w, ped };
}

// ── Temperature and concentration (FAKE) ──────────────────────────────────────────────────

/** Degrees above the hour's base temperature: warmer where it's sheltered and built up. */
function temperature(/** @type {{u: Float32Array, v: Float32Array}} */ ped, /** @type {Float32Array} */ height) {
	const open = profile(PED_HEIGHT);
	const out = new Float32Array(N2);
	const r = 5; // 25 m
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const c = i + nx * j;
			let built = 0;
			let n = 0;
			for (let b = Math.max(0, j - r); b <= Math.min(ny - 1, j + r); b++)
				for (let a = Math.max(0, i - r); a <= Math.min(nx - 1, i + r); a++, n++) if (height[a + nx * b] > 0) built++;
			const shelter = Math.min(1, Math.max(0, 1 - Math.hypot(ped.u[c], ped.v[c]) / open));
			const ripple = 0.3 * Math.sin(i * 0.31) * Math.cos(j * 0.27);
			out[c] = 2 * shelter + 1.5 * (built / n) + ripple;
		}
	return out;
}

/** Grid cells within 5 m of the street line. */
function streetCells() {
	const pts = STREET.map(([lon, lat]) => lngLatToLocal(ORIGIN, lon, lat));
	const cells = new Uint8Array(N2);
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const x = (i + 0.5) * dx;
			const y = (j + 0.5) * dx;
			for (let s = 0; s < pts.length - 1; s++) {
				const [ax, ay] = pts[s];
				const [bx, by] = pts[s + 1];
				const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2)));
				if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < 5) cells[i + nx * j] = 1;
			}
		}
	return cells;
}

/**
 * A steady 2D advection-diffusion plume from the street at pedestrian level, with a decay
 * standing in for mixing upwards. Relative units: the caller scales it to µg/m³.
 */
function plume(/** @type {{u: Float32Array, v: Float32Array}} */ ped, /** @type {Float32Array} */ height, /** @type {Uint8Array} */ source) {
	const K = 2; // m²/s
	const tau = 150; // s
	let umax = 0.5;
	for (let c = 0; c < N2; c++) umax = Math.max(umax, Math.abs(ped.u[c]), Math.abs(ped.v[c]));
	const dt = Math.min((0.4 * dx) / umax, (dx * dx) / (5 * K));
	let c0 = new Float32Array(N2);
	let c1 = new Float32Array(N2);
	const open = (/** @type {number} */ i, /** @type {number} */ j) => i >= 0 && j >= 0 && i < nx && j < ny && height[i + nx * j] < PED_HEIGHT;
	const steps = Math.min(4000, Math.ceil((4 * SIZE_X) / Math.max(0.5, umax) / dt));
	for (let s = 0; s < steps; s++) {
		for (let j = 0; j < ny; j++)
			for (let i = 0; i < nx; i++) {
				const c = i + nx * j;
				if (!open(i, j)) {
					c1[c] = 0;
					continue;
				}
				const val = (/** @type {number} */ a, /** @type {number} */ b) => (a < 0 || b < 0 || a >= nx || b >= ny ? 0 : open(a, b) ? c0[a + nx * b] : c0[c]);
				const uu = ped.u[c];
				const vv = ped.v[c];
				const dcdx = uu > 0 ? c0[c] - val(i - 1, j) : val(i + 1, j) - c0[c];
				const dcdy = vv > 0 ? c0[c] - val(i, j - 1) : val(i, j + 1) - c0[c];
				const lap = val(i + 1, j) + val(i - 1, j) + val(i, j + 1) + val(i, j - 1) - 4 * c0[c];
				c1[c] = c0[c] + dt * (-(uu * dcdx + vv * dcdy) / dx + (K * lap) / (dx * dx) + source[c] - c0[c] / tau);
			}
		[c0, c1] = [c1, c0];
	}
	return c0;
}

main().catch((err) => {
	console.error(err);
	process.exit(1);
});
