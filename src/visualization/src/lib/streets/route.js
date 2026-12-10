// Routes on the street network of a street-exposure file (scripts/street-exposure.js): the
// shortest, and the cleanest (least NOx breathed in, i.e. the smallest sum of length × NOx).
//
// {
//   school: { id, name, type, lon, lat }, radius_m, pollutant, unit, year, range: [min, max],
//   nodes: [[lon, lat], ...],
//   edges: [{ a, b, len, nox, walk, bike, name, line: [lon, lat, ...] }],   // a, b: node indices
//   attribution: [{ name, url, licence }]
// }

/** Walking and cycling speeds, km/h. */
export const SPEED = { walk: 5, bike: 15 };

/**
 * The street graph for one mode: for each node, its edges as [neighbour, edge index].
 * @param {{ nodes: number[][], edges: { a: number, b: number, walk: boolean, bike: boolean }[] }} net
 * @param {'walk' | 'bike'} mode
 * @returns {[number, number][][]}
 */
export function graph(net, mode) {
	/** @type {[number, number][][]} */
	const adj = net.nodes.map(() => []);
	net.edges.forEach((e, k) => {
		if (!e[mode] || e.a === e.b) return;
		adj[e.a].push([e.b, k]);
		adj[e.b].push([e.a, k]);
	});
	return adj;
}

/** A binary min-heap of [cost, node]. */
class Heap {
	/** @type {[number, number][]} */
	items = [];
	get size() {
		return this.items.length;
	}
	/** @param {number} cost @param {number} node */
	push(cost, node) {
		const a = this.items;
		a.push([cost, node]);
		let i = a.length - 1;
		while (i > 0) {
			const p = (i - 1) >> 1;
			if (a[p][0] <= a[i][0]) break;
			[a[p], a[i]] = [a[i], a[p]];
			i = p;
		}
	}
	pop() {
		const a = this.items;
		const top = a[0];
		const last = /** @type {[number, number]} */ (a.pop());
		if (a.length) {
			a[0] = last;
			let i = 0;
			for (;;) {
				const l = 2 * i + 1, r = l + 1;
				let m = i;
				if (l < a.length && a[l][0] < a[m][0]) m = l;
				if (r < a.length && a[r][0] < a[m][0]) m = r;
				if (m === i) break;
				[a[m], a[i]] = [a[i], a[m]];
				i = m;
			}
		}
		return top;
	}
}

/**
 * Dijkstra from `from` to `to` with a cost per edge.
 * @param {[number, number][][]} adj from graph()
 * @param {{ len: number, nox: number }[]} edges
 * @param {number} from @param {number} to
 * @param {(e: { len: number, nox: number }) => number} cost
 * @returns {number[] | null} the edge indices along the route, or null when `to` cannot be reached
 */
export function route(adj, edges, from, to, cost) {
	const dist = new Float64Array(adj.length).fill(Infinity);
	const via = new Int32Array(adj.length).fill(-1); // edge used to reach each node
	const heap = new Heap();
	dist[from] = 0;
	heap.push(0, from);
	while (heap.size) {
		const [d, u] = heap.pop();
		if (d > dist[u]) continue;
		if (u === to) break;
		for (const [v, k] of adj[u]) {
			const nd = d + cost(edges[k]);
			if (nd < dist[v]) {
				dist[v] = nd;
				via[v] = k;
				heap.push(nd, v);
			}
		}
	}
	if (!Number.isFinite(dist[to])) return null;
	const path = [];
	for (let n = to; n !== from; ) {
		const k = via[n];
		path.push(k);
		n = edges[k].a === n ? edges[k].b : edges[k].a;
	}
	return path.reverse();
}

/**
 * Length, mean NOx along the way and NOx dose (length × NOx) of a route.
 * @param {{ len: number, nox: number }[]} edges @param {number[]} path
 */
export function summary(edges, path) {
	let len = 0, dose = 0;
	for (const k of path) {
		len += edges[k].len;
		dose += edges[k].len * edges[k].nox;
	}
	return { len, dose, nox: len ? dose / len : 0 };
}

/** The cost functions of the two routes. */
export const COSTS = {
	shortest: (/** @type {{ len: number }} */ e) => e.len,
	cleanest: (/** @type {{ len: number, nox: number }} */ e) => e.len * e.nox
};

/**
 * The node nearest to a point, among those with an edge in `adj`.
 * @param {number[][]} nodes [lon, lat] @param {[number, number][][]} adj @param {number} lon @param {number} lat
 */
export function nearestNode(nodes, adj, lon, lat, mask) {
	const kx = Math.cos((lat * Math.PI) / 180);
	let best = -1, bestD = Infinity;
	nodes.forEach(([x, y], i) => {
		if (!adj[i].length || (mask && !mask[i])) return;
		const d = ((x - lon) * kx) ** 2 + (y - lat) ** 2;
		if (d < bestD) {
			bestD = d;
			best = i;
		}
	});
	return best;
}

/** The nodes reachable from one node: 1 if reachable. @param {[number, number][][]} adj @param {number} from */
export function reach(adj, from) {
	const seen = new Uint8Array(adj.length);
	if (from < 0) return seen;
	const stack = [from];
	seen[from] = 1;
	while (stack.length) {
		const n = /** @type {number} */ (stack.pop());
		for (const [m] of adj[n]) if (!seen[m]) (seen[m] = 1), stack.push(m);
	}
	return seen;
}
