// Computes the typical-year unit fields (climate.js) off the main thread: about 8 s for the
// Rotterdam dataset. Posts { progress } while working, then { units } (one Float32Array per
// source, transferred).

import { unitFields } from './climate.js';

self.onmessage = (/** @type {MessageEvent} */ e) => {
	const { sources, grid, bins } = e.data;
	let last = 0;
	const units = unitFields(sources, grid, bins, (done) => {
		if (done - last >= 0.02 || done === 1) {
			last = done;
			self.postMessage({ progress: done });
		}
	});
	self.postMessage({ units }, { transfer: units.map((u) => u.buffer) });
};
