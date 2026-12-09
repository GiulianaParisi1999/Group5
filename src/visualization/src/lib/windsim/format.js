// The windsim-grid format: wind, temperature and concentration on a regular grid, as a manifest
// plus one little-endian binary file per variable, case and time step. Shared by the fake-field
// generator (scripts/windsim-fake.js), the converter stub (src/windsim/convert_to_windsim.py)
// and the browser viewer. Documented in README.md, section "Wind simulation data format".
//
// Coordinates: x points east and y north, in metres from the grid's south-west corner
// (`manifest.origin`); z is metres above ground. Cell (i, j, k) has its centre at
// ((i + 0.5) dx, (j + 0.5) dy, (k + 0.5) dz). Values are stored with x varying fastest, then y,
// then z: index = i + nx * (j + ny * k).

export const FORMAT = 'windsim-grid';
export const VERSION = 1;

const EARTH_RADIUS_M = 6378137; // WGS84 semi-major axis

/** @typedef {{ lon: number, lat: number }} Origin */

// Local metres ↔ longitude/latitude: an equirectangular projection about the origin. Good to a
// few centimetres over a district-sized grid; the converter turns RD New or UTM into this.
/** @param {Origin} origin @param {number} x @param {number} y @returns {[number, number]} */
export function localToLngLat(origin, x, y) {
	const rad = Math.PI / 180;
	return [
		origin.lon + x / (EARTH_RADIUS_M * Math.cos(origin.lat * rad)) / rad,
		origin.lat + y / EARTH_RADIUS_M / rad
	];
}

/** @param {Origin} origin @param {number} lon @param {number} lat @returns {[number, number]} */
export function lngLatToLocal(origin, lon, lat) {
	const rad = Math.PI / 180;
	return [
		(lon - origin.lon) * rad * EARTH_RADIUS_M * Math.cos(origin.lat * rad),
		(lat - origin.lat) * rad * EARTH_RADIUS_M
	];
}

/**
 * How a variable is stored.
 * @typedef {object} VariableSpec
 * @property {string} unit
 * @property {'zyx' | 'yx'} dims 3D, or a horizontal slice at `height`
 * @property {number} [height] metres above ground, for a 'yx' slice
 * @property {'int16' | 'uint16' | 'uint8' | 'float32'} dtype
 * @property {number} scale value = stored * scale + offset
 * @property {number} offset
 * @property {boolean} steady true: one file per case (time index 0), the same at every time
 * @property {string} [description]
 */

/**
 * @typedef {object} Manifest
 * @property {string} format 'windsim-grid'
 * @property {number} version
 * @property {boolean} synthetic true when the values are placeholders, not simulation output
 * @property {string} title
 * @property {string} notes
 * @property {Origin} origin south-west corner of the grid
 * @property {{ nx: number, ny: number, nz: number, dx: number, dy: number, dz: number }} grid
 * @property {{ t: number, label: string }[]} times seconds since the start, and a display label
 * @property {{ id: string, direction_deg: number, reference_speed: number, reference_height: number }[]} cases
 *   one per inflow condition; direction is where the wind comes from, degrees clockwise from north
 * @property {Record<string, VariableSpec>} variables
 * @property {string} path file template, e.g. "{case}/{var}_{t}.bin"; {t} is a 4-digit time index
 * @property {{ file: string, dtype: 'uint8', dims: 'zyx' }} mask 1 where a cell is inside a building
 * @property {string} [buildings] GeoJSON footprints with `h` (m above ground) used for the grid
 * @property {{ type: 'line', name: string, coordinates: [number, number][] }[]} [sources]
 */

export const ARRAYS = { int16: Int16Array, uint16: Uint16Array, uint8: Uint8Array, float32: Float32Array };

/** @param {Manifest} m @param {string} caseId @param {string} variable @param {number} t */
export function filePath(m, caseId, variable, t) {
	const steady = m.variables[variable]?.steady;
	const index = String(steady ? 0 : t).padStart(4, '0');
	return m.path.replace('{case}', caseId).replace('{var}', variable).replace('{t}', index);
}

/** @param {Manifest} m @param {string} variable */
export function valueCount(m, variable) {
	const { nx, ny, nz } = m.grid;
	return m.variables[variable].dims === 'zyx' ? nx * ny * nz : nx * ny;
}

/** Stored integers → physical values. @param {ArrayBuffer} buffer @param {VariableSpec} spec */
export function decode(buffer, spec) {
	const raw = new ARRAYS[spec.dtype](buffer);
	const out = new Float32Array(raw.length);
	for (let n = 0; n < raw.length; n++) out[n] = raw[n] * spec.scale + spec.offset;
	return out;
}

/** Physical values → stored integers, rounded and clamped. @param {ArrayLike<number>} values @param {VariableSpec} spec */
export function encode(values, spec) {
	const Out = ARRAYS[spec.dtype];
	const out = new Out(values.length);
	const [lo, hi] = { int16: [-32768, 32767], uint16: [0, 65535], uint8: [0, 255], float32: [-Infinity, Infinity] }[spec.dtype];
	for (let n = 0; n < values.length; n++) {
		const s = (values[n] - spec.offset) / spec.scale;
		out[n] = spec.dtype === 'float32' ? s : Math.min(hi, Math.max(lo, Math.round(s)));
	}
	return out;
}
