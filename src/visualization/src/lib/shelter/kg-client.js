// The worker that holds the knowledge graph (kg-worker.js). Kept apart from kg.js, which the
// worker itself imports.
export const graphWorker = () => new Worker(new URL('./kg-worker.js', import.meta.url), { type: 'module' });
