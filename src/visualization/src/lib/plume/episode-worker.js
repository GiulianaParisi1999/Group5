// Computes the episode's hourly fields (episode.js) off the main thread. Posts { progress }
// while working, then { fields } ([hour][group] Float32Arrays, transferred).

import { episodeFields } from './episode.js';

self.onmessage = (/** @type {MessageEvent} */ e) => {
	const { sources, grid, hours } = e.data;
	let last = 0;
	const fields = episodeFields(sources, grid, hours, (done) => {
		if (done - last >= 0.02 || done === 1) {
			last = done;
			self.postMessage({ progress: done });
		}
	});
	self.postMessage({ fields }, { transfer: fields.flatMap((g) => g.map((f) => f.buffer)) });
};
