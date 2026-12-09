// Ground-level overlays: one canvas pixel per grid cell, north up, shown as a MapLibre image.

/**
 * Lawson LDDC wind-comfort classes, by mean wind speed. Strictly a class applies when its
 * threshold is exceeded less than 5% of the time over a year, which needs a wind climate
 * (station wind rose) and every direction. Here they are applied to the one wind on screen.
 */
export const LAWSON = [
	{ max: 4, label: 'Sitting', color: [44, 123, 182] },
	{ max: 6, label: 'Standing', color: [116, 196, 118] },
	{ max: 8, label: 'Strolling', color: [254, 224, 99] },
	{ max: 10, label: 'Business walking', color: [253, 141, 60] },
	{ max: Infinity, label: 'Uncomfortable', color: [215, 25, 28] }
];

export const HEAT_RANGE = /** @type {[number, number]} */ ([26, 34]);

/** @param {number} t 0..1 */
export function heatColor(t) {
	const stops = [
		[49, 54, 149],
		[116, 173, 209],
		[255, 255, 191],
		[244, 109, 67],
		[165, 0, 38]
	];
	const x = Math.min(Math.max(t, 0), 1) * (stops.length - 1);
	const n = Math.min(Math.floor(x), stops.length - 2);
	const f = x - n;
	return stops[n].map((c, i) => Math.round(c + (stops[n + 1][i] - c) * f));
}

/** @param {number} t 0..1 */
export function plumeColor(t) {
	t = Math.min(Math.max(t, 0), 1);
	const a = [253, 224, 139];
	const b = [217, 89, 166];
	const c = [84, 18, 89];
	const [p, q, f] = t < 0.5 ? [a, b, t * 2] : [b, c, t * 2 - 1];
	return p.map((v, i) => Math.round(v + (q[i] - v) * f));
}

/**
 * Paints values into a canvas, one pixel per cell. Building cells stay transparent.
 * @param {HTMLCanvasElement} canvas
 * @param {number} nx @param {number} ny
 * @param {Uint8Array} mask
 * @param {(cell: number) => number[] | null} color rgba 0..255, or null for none
 */
export function paint(canvas, nx, ny, mask, color) {
	canvas.width = nx;
	canvas.height = ny;
	const ctx = /** @type {CanvasRenderingContext2D} */ (canvas.getContext('2d'));
	const img = ctx.createImageData(nx, ny);
	for (let j = 0; j < ny; j++)
		for (let i = 0; i < nx; i++) {
			const c = i + nx * j;
			const px = (i + nx * (ny - 1 - j)) * 4; // row 0 of the image is the north edge
			const rgba = mask[c] ? null : color(c);
			if (!rgba) continue;
			img.data.set(rgba, px);
		}
	ctx.putImageData(img, 0, 0);
	return canvas;
}
