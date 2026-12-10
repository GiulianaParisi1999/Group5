<script>
	import { asset } from '$app/paths';
	import { page } from '$app/state';

	// Rotterdam CO2 / NO2 emissions viewer: a standalone CesiumJS app kept in src/co2-viewer/
	// (see its README). It runs in a frame so its full-window layout, its global Cesium script and
	// its styles stay separate from the rest of the site. In dev the files are served straight from
	// src/co2-viewer (vite.config.js); a build copies them to static/co2-assets/ (scripts/co2-copy.js).
	// The page's query (?gas=&f=&y=&wd=&ws=) is passed on, so links can open a facility and year.
	const src = $derived(asset(/** @type {any} */ ('co2-assets/index.html')) + page.url.search);
</script>

<svelte:head>
	<title>CO₂ and NO₂ emissions · Rotterdam</title>
</svelte:head>

<iframe {src} title="Rotterdam CO₂ and NO₂ emissions viewer" allow="clipboard-write; fullscreen"></iframe>

<style>
	iframe {
		display: block;
		width: 100%;
		height: 100%;
		border: 0;
		background: #06080a;
	}
</style>
