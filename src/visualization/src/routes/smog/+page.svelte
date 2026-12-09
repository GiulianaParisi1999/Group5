<script>
	import { asset } from '$app/paths';
	import SmogView from '#lib/plume/SmogView.svelte';
	import { loadRegional } from '#lib/plume/regional.js';
	import { loadEpisode } from '#lib/plume/episode.js';

	// Smog episode triage for Rotterdam: the January 2017 winter smog, hour by hour, with today's
	// industrial emissions. Datasets from scripts/plume-data.js and scripts/plume-episode.js.
	// (Generated, so they may not exist yet when the types are checked.)
	const DATASET = asset(/** @type {any} */ ('plume/rotterdam.json'));
	const EPISODE = asset(/** @type {any} */ ('plume/episode-2017-01.json'));

	const ps = $state({
		mode: /** @type {'wind' | 'year' | 'episode'} */ ('episode'),
		yearProgress: 0,
		scale: /** @type {[number, number]} */ ([0.001, 10]),
		pollutant: 'PM10', // the fine dust measured high in this episode
		direction: 90,
		speed: 2,
		stability: /** @type {import('#lib/plume/gaussian.js').Stability} */ ('D'),
		sectors: /** @type {Record<string, boolean>} */ ({}),
		level: 5,
		sites: true,
		count: 40000,
		playing: true,
		/** @type {any} */
		result: null,
		// Episode
		hour: 47, // Sun 22 Jan, midnight: calm, lid at the urban floor
		stepping: false,
		progress: 0,
		after: false,
		share: 0.5,
		// Low stacks: under a smog lid they, not the tall stacks, reach the ground.
		curtail: /** @type {Record<string, boolean>} */ ({ logistics: true, metals: true, other: true })
	});
	const loading = Promise.all([loadRegional(DATASET), loadEpisode(EPISODE)]);
</script>

<svelte:head>
	<title>Smog episode triage (screening) · Rotterdam</title>
</svelte:head>

<div class="page">
	{#await loading}
		<p class="msg">Loading the regional dataset and the episode…</p>
	{:then [dataset, episode]}
		<SmogView {ps} {dataset} {episode} />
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
