import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CO2_SRC, CO2_FILES } from './scripts/co2-copy.js';

/** Dev only: serve the CO2 / NO2 viewer assets at /co2-assets/ straight from src/co2-viewer, so edits there
 *  show on reload. A build copies the same files into static/co2-assets/ (scripts/co2-copy.js). */
function co2Viewer() {
	const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.md': 'text/markdown' };
	return {
		name: 'co2-viewer',
		apply: /** @type {'serve'} */ ('serve'),
		/** @param {import('vite').ViteDevServer} server */
		configureServer(server) {
			server.middlewares.use(async (req, res, next) => {
				const m = /^\/co2-assets\/([^?#]*)/.exec(req.url ?? '');
				if (!m) return next();
				const file = m[1] || 'index.html';
				if (!CO2_FILES.includes(file)) return next();
				try {
					const body = await readFile(join(CO2_SRC, file));
					res.setHeader('Content-Type', `${TYPES[/** @type {keyof typeof TYPES} */ (file.slice(file.lastIndexOf('.')))] ?? 'application/octet-stream'}; charset=utf-8`);
					res.setHeader('Cache-Control', 'no-cache');
					res.end(body);
				} catch {
					next();
				}
			});
		}
	};
}

export default defineConfig({
	plugins: [
		co2Viewer(),
		sveltekit({
			compilerOptions: {
				// Runes mode for the project, not for libraries. Can be removed in Svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Plain files in build/. Every page renders in the browser (ssr = false), so one
			// fallback page is enough for any static host.
			adapter: adapter({ fallback: 'index.html' })
		})
	],

	server: {
		proxy: {
			'/api': {
				target: process.env.WINDSIM_API_URL || 'http://127.0.0.1:8000',
				changeOrigin: true
			}
		}
	},

	// MapLibre loads its web worker from a file next to its own code. Vite's pre-bundling
	// would move that code and break the worker, so leave MapLibre as it is.
	optimizeDeps: {
		exclude: ['maplibre-gl']
	}
});
