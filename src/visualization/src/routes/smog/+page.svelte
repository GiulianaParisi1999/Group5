<script>
	import { asset } from '$app/paths';
	import SmogView from '#lib/plume/SmogView.svelte';
	import { loadRegional } from '#lib/plume/regional.js';
	import { loadEpisode } from '#lib/plume/episode.js';
	import { loadForecast } from '#lib/plume/forecast.js';
	import { offlineStyle } from '#lib/plume/offline-style.js';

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
		trace: /** @type {string | null} */ (null), // Luchtmeetnet station traced back to its sources
		silentFrom: /** @type {number | null} */ (null), // blackout: hour from which station and lid are silent (ensemble.js)
		// blackout: a wind heard on the airport's ATIS and confirmed by a person, at episode hour `hour`
		// (`at`: when it was heard, ms; the broadcast's own time if the transcript gave one)
		heard: /** @type {{ hour: number, direction: number, kt: number, text: string, at?: number } | null} */ (null),
		// Low stacks: under a smog lid they, not the tall stacks, reach the ground.
		curtail: /** @type {Record<string, boolean>} */ ({ logistics: true, metals: true, other: true })
	});
	// The base map needs no network (offline-style.js): CBS wijk outlines served with the app,
	// copied into static/ by scripts/plume-data.js. Without the file, a plain background.
	const WIJKEN = asset(/** @type {any} */ ('plume/wijken.geojson'));
	const basemap = fetch(WIJKEN)
		.then((r) => (r.ok ? r.json() : null))
		.catch(() => null)
		.then(offlineStyle);
	// Blackout round 4: the cached demo hour (scripts/story-hour.js) and the CBS wijk per site (data
	// scout), both served with the app; without them the page computes and the broadcast page is
	// one list.
	/** @param {string} url */
	const optional = (url) =>
		fetch(url)
			.then((r) => (r.ok ? r.json() : null))
			.catch(() => null);
	const STORY = asset(/** @type {any} */ ('plume/story-hour.json'));
	const SITE_WIJK = asset(/** @type {any} */ ('plume/site-wijk.json'));
	const loading = Promise.all([loadRegional(DATASET), loadEpisode(EPISODE), basemap, optional(STORY), optional(SITE_WIJK)]);

	// Replay of January 2017, or the same triage on the weather forecast (forecast.js), fetched
	// the first time it is chosen.
	let source = $state(/** @type {'replay' | 'forecast'} */ ('replay'));
	/** @type {Promise<any> | null} */
	let forecast = null;
	/** @param {any} replay */
	function episodeFor(replay) {
		if (source === 'replay') return Promise.resolve(replay);
		forecast ??= loadForecast(replay).catch((e) => {
			forecast = null;
			throw e;
		});
		return forecast;
	}
	/** @param {'replay' | 'forecast'} to */
	function choose(to) {
		if (to === source) return;
		source = to;
		ps.hour = to === 'replay' ? 47 : 0;
		ps.trace = null;
		ps.silentFrom = null;
		ps.heard = null;
		ps.after = false;
		ps.stepping = false;
	}
</script>

<svelte:head>
	<title>Smog episode triage (screening) · Rotterdam</title>
</svelte:head>

<div class="page">
	{#await loading}
		<p class="msg">Loading the regional dataset and the episode…</p>
	{:then [dataset, replay, mapStyle, storyHour, siteWijk]}
		<div class="switch" role="group" aria-label="Which weather">
			<button class:on={source === 'replay'} onclick={() => choose('replay')}>Replay January 2017</button>
			<button class:on={source === 'forecast'} onclick={() => choose('forecast')}>Forecast, next 72 h</button>
		</div>
		{#key source}
			{#await episodeFor(replay)}
				<p class="msg">Fetching the forecast…</p>
			{:then episode}
				<SmogView {ps} {dataset} {episode} basemap={mapStyle} {storyHour} {siteWijk} />
			{:catch err}
				<p class="msg err">{err.message}. The replay still works: switch back above.</p>
			{/await}
		{/key}
	{:catch err}
		<p class="msg err">{err.message}</p>
	{/await}
</div>

<style>
	.page {
		position: relative;
		height: 100%;
	}
	.switch {
		position: absolute;
		z-index: 3;
		top: 10px;
		left: 50%;
		transform: translateX(-50%);
		display: flex;
		border: 1px solid #4e3496;
		border-radius: 6px;
		overflow: hidden;
		box-shadow: 0 1px 4px rgb(0 0 0 / 0.2);
	}
	.switch button {
		padding: 0.3rem 0.8rem;
		border: 0;
		background: #fff;
		color: #4e3496;
		font: inherit;
		font-size: 0.82rem;
		cursor: pointer;
	}
	.switch button.on {
		background: #4e3496;
		color: #fff;
	}
	.msg {
		padding: 1rem;
	}
	.err {
		color: #b3261e;
	}
</style>
