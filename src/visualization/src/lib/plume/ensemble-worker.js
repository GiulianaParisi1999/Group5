// Computes the plausible-weather envelope (ensemble.js) off the main thread. Posts { progress }
// while working, then { field, votes, peak, score } (transferred).

import { envelope } from './ensemble.js';

self.onmessage = (/** @type {MessageEvent} */ e) => {
	const { sources, grid, members, points, level, travel, weights } = e.data;
	let last = 0;
	const out = envelope({
		sources,
		grid,
		members,
		points,
		level,
		travel,
		weights,
		progress: (done) => {
			if (done - last >= 0.02 || done === 1) {
				last = done;
				self.postMessage({ progress: done });
			}
		}
	});
	self.postMessage(out, { transfer: [out.field.buffer, out.votes.buffer, out.peak.buffer, out.score.buffer] });
};
