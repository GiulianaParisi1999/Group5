// Who lives, learns or is cared for where the modelled plumes arrive.
//
// "Exposed" here means: the modelled ground-level contribution of the selected stacks at their
// home square or site is above the chosen level. It is not a dose, a health effect, or the
// total air quality there (traffic, shipping and background are not in this model).

/**
 * Value of a grid field at local metres (x, y), bilinear between cell centres.
 * @param {Float32Array} field
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} grid
 * @param {number} x @param {number} y
 */
export function sample(field, grid, x, y) {
	if (!Number.isFinite(x) || !Number.isFinite(y)) return 0;
	const fx = (x - grid.x0) / grid.dx - 0.5;
	const fy = (y - grid.y0) / grid.dx - 0.5;
	const i = Math.floor(fx);
	const j = Math.floor(fy);
	if (i < 0 || j < 0 || i >= grid.nx - 1 || j >= grid.ny - 1) return 0;
	const tx = fx - i;
	const ty = fy - j;
	const at = (/** @type {number} */ a, /** @type {number} */ b) => field[b * grid.nx + a];
	return (at(i, j) * (1 - tx) + at(i + 1, j) * tx) * (1 - ty) + (at(i, j + 1) * (1 - tx) + at(i + 1, j + 1) * tx) * ty;
}

/**
 * @typedef {{ x: number, y: number, total: number, young: number, old: number }} Square
 * @typedef {{ name: string, type: string, x: number, y: number }} Site
 */

/**
 * @param {object} o
 * @param {Float32Array} o.field µg/m³
 * @param {{ nx: number, ny: number, dx: number, x0: number, y0: number }} o.grid
 * @param {Square[]} o.squares
 * @param {Site[]} o.sites
 * @param {number} o.level µg/m³
 */
export function exposure({ field, grid, squares, sites, level }) {
	const people = { total: 0, young: 0, old: 0, exposed: 0, exposedYoung: 0, exposedOld: 0, weighted: 0 };
	for (const sq of squares) {
		const c = sample(field, grid, sq.x, sq.y);
		people.total += sq.total;
		people.young += sq.young;
		people.old += sq.old;
		people.weighted += c * sq.total;
		if (c >= level) {
			people.exposed += sq.total;
			people.exposedYoung += sq.young;
			people.exposedOld += sq.old;
		}
	}
	const ranked = sites
		.map((s) => ({ ...s, c: sample(field, grid, s.x, s.y) }))
		.filter((s) => s.c > 0)
		.sort((a, b) => b.c - a.c);
	/** @type {Record<string, { all: number, exposed: number }>} */
	const byType = {};
	for (const s of sites) byType[s.type] ??= { all: 0, exposed: 0 };
	for (const s of sites) byType[s.type].all++;
	for (const s of ranked) if (s.c >= level) byType[s.type].exposed++;
	return { people, meanForResident: people.total ? people.weighted / people.total : 0, ranked, byType };
}
