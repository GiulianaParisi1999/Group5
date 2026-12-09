import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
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
