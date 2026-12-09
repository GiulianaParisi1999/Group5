<script>
	import { asset } from '$app/paths';
	import PlumeMap from '#lib/plume/PlumeMap.svelte';
	import PlumePanel from '#lib/plume/PlumePanel.svelte';
	import { loadRegional } from '#lib/plume/regional.js';

	// Regional industrial plumes: where the port's stacks blow, and who lives, learns or is cared
	// for there. A screening model (gaussian.js) on the dataset from scripts/plume-data.js.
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
		/** @type {any} */
		result: null
	});
	const loading = loadRegional(DATASET);
</script>

<svelte:head>
	<title>Industrial plumes (screening) · Rotterdam</title>
</svelte:head>

<div class="page">
	{#await loading}
		<p class="msg">Loading the regional dataset…</p>
	{:then dataset}
		<PlumeMap {ps} {dataset} />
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
