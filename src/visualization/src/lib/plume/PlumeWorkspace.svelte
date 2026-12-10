<script>
	import { asset } from '$app/paths';
	import PlumeMap from '#lib/plume/PlumeMap.svelte';
	import PlumePanel from '#lib/plume/PlumePanel.svelte';
	import { dataMode } from '#lib/data-source.js';
	import { loadRegional } from '#lib/plume/regional.js';

	// Regional industrial plumes: where the port's stacks blow, and who lives, learns or is cared
	// for there. A screening model (gaussian.js) on the dataset from scripts/plume-data.js.
	// (Generated, so it may not exist yet when the types are checked.)
	const DATASET = asset(/** @type {any} */ ('plume/rotterdam.json'));

	const ps = $state({
		pollutant: 'NOx', // the only pollutant shown; the menu was removed to keep the map simple
		direction: 240, // west-south-west, the most common wind in Rotterdam
		speed: 5,
		stability: /** @type {import('#lib/plume/gaussian.js').Stability} */ ('D'),
		sectors: /** @type {Record<string, boolean>} */ ({}),
		level: 1,
		sites: true,
		count: 20000, // kept low so slower computers stay smooth
		playing: typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		/** @type {any} */
		result: null
	});
	const loading = loadRegional(DATASET);
    let observations = $state(null);
    function receiveData(result) {
        observations = result;
        const wind = result?.weather?.current;
        if (wind && $dataMode === 'live') {
            ps.direction = Math.round(wind.wind_direction_deg) % 360;
            ps.speed = Math.min(15, Math.max(1, Number(wind.wind_speed_m_s.toFixed(1))));
        }
    }
</script>

<div class="page">
	{#await loading}
		<p class="msg">Loading wind and emissions data…</p>
	{:then dataset}
		<PlumeMap {ps} {dataset} {observations} />
		<PlumePanel {ps} {dataset} ondata={receiveData} />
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
