// The knowledge graph lives in this worker: it loads the dataset, runs the model, writes the graph
// and answers SPARQL queries, so the page stays responsive while ~600k triples load.
import init, { Store } from 'oxigraph/web.js';
import wasm from 'oxigraph/web_bg.wasm?url';
import { run } from './scenario.js';
import { triples } from './kg.js';

/** @type {Store | null} */
let store = null;

/** A term as plain JSON. @param {any} t */
const plain = (t) => (t ? { type: t.termType, value: t.value, datatype: t.datatype?.value } : null);

self.onmessage = async (/** @type {MessageEvent} */ e) => {
	const msg = e.data;
	try {
		if (msg.type === 'load') {
			const t0 = performance.now();
			await init({ module_or_path: wasm });
			const d = await (await fetch(msg.url)).json();
			const r = run(d);
			const ttl = triples(d, r);
			store = new Store();
			store.load(ttl, { format: 'text/turtle' });
			self.postMessage({ type: 'ready', id: msg.id, triples: store.size, ms: Math.round(performance.now() - t0) });
		} else if (msg.type === 'query') {
			if (!store) throw new Error('The graph is still loading.');
			const t0 = performance.now();
			const res = store.query(msg.sparql);
			const rows = Array.isArray(res) ? /** @type {any[]} */ (res).map((/** @type {Map<string, any>} */ m) => Object.fromEntries([...m.entries()].map(([k, v]) => [k, plain(v)]))) : res;
			self.postMessage({ type: 'result', id: msg.id, rows, ms: Math.round(performance.now() - t0) });
		}
	} catch (err) {
		self.postMessage({ type: 'error', id: msg.id, message: String(/** @type {Error} */ (err).message ?? err) });
	}
};
