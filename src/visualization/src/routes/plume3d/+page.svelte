<script>
	import { asset } from '$app/paths';
	import PlumeMap from '#lib/plume/PlumeMap.svelte';
	import PlumePanel from '#lib/plume/PlumePanel.svelte';
	import { loadRegional } from '#lib/plume/regional.js';

	// The industrial plumes among the 3D city: the same screening model and controls as /plume,
	// with 3D Rotterdam, 3DBAG or OSM buildings, starting low over Pernis and the Botlek.
	// (Generated, so it may not exist yet when the types are checked.)
	const DATASET = asset(/** @type {any} */ ('plume/rotterdam.json'));

	const ps = $state({
		mode: /** @type {'wind' | 'year'} */ ('wind'),
		yearProgress: 0,
		scale: /** @type {[number, number]} */ ([0.001, 10]),
		pollutant: 'NOx',
		direction: 240, // west-south-west, the most common wind in Rotterdam
		speed: 5,
		stability: /** @type {import('#lib/plume/gaussian.js').Stability} */ ('D'),
		sectors: /** @type {Record<string, boolean>} */ ({}),
		level: 1,
		sites: true,
		count: 60000,
		playing: true,
		city: /** @type {'rotterdam' | 'bag' | 'osm' | 'none'} */ ('rotterdam'),
		trees: false,
		/** @type {any} */
		result: null
	});
	const loading = loadRegional(DATASET);
	// Over Pernis, looking west into the wind towards the Botlek.
	const VIEW = { center: /** @type {[number, number]} */ ([4.39, 51.886]), zoom: 14, pitch: 62, bearing: -100 };
</script>

<svelte:head>
	<title>Industrial plumes in 3D (screening) · Rotterdam</title>
</svelte:head>

<div class="page">
	{#await loading}
		<p class="msg">Loading the regional dataset…</p>
	{:then dataset}
		<PlumeMap {ps} {dataset} city3d view={VIEW} />
		<PlumePanel {ps} {dataset} />
	{:catch err}
		<p class="msg err">{err.message}</p>
	{/await}
</div>

<style>
	.page {
		position: relative;
		height: 100%;
	}
	.msg {
		padding: 1rem;
	}
	.err {
		color: #b3261e;
	}
</style>
