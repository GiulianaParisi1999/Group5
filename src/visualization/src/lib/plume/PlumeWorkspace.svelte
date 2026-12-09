<script>
	import { asset } from '$app/paths';
	import PlumeMap from '#lib/plume/PlumeMap.svelte';
	import PlumePanel from '#lib/plume/PlumePanel.svelte';
	import { dataMode } from '#lib/data-source.js';
	import { loadRegional } from '#lib/plume/regional.js';
	import { fetchThermalWind } from '#lib/windsim/api.js';
	import { savedThermalWind } from './thermal-wind.js';

	// Regional industrial plumes: where the port's stacks blow, and who lives, learns or is cared
	// for there. A screening model (gaussian.js) on the dataset from scripts/plume-data.js.
	// (Generated, so it may not exist yet when the types are checked.)
	const DATASET = asset(/** @type {any} */ ('plume/rotterdam.json'));

	const ps = $state({
		pollutant: 'NOx',
		direction: 240, // west-south-west, the most common wind in Rotterdam
		speed: 5,
		stability: /** @type {import('#lib/plume/gaussian.js').Stability} */ ('D'),
		sectors: /** @type {Record<string, boolean>} */ ({}),
		level: 1,
		sites: true,
		thermal: false,
		count: 60000,
		playing: typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		/** @type {any} */
		result: null
	});
	const loading = loadRegional(DATASET);
    let liveThermal = $state(null);
    let thermalStatus = $state('');
    let thermalAttempt = $state(0);
    let thermal = $derived(!ps.thermal ? null : $dataMode === 'live' ? liveThermal : savedThermalWind(ps.direction, ps.speed));

    $effect(() => {
        const enabled = ps.thermal;
        const mode = $dataMode;
        const attempt = thermalAttempt;
        liveThermal = null;
        thermalStatus = '';
        if (!enabled || mode !== 'live') return;
        let active = true;
        thermalStatus = 'Loading temperature and wind forecast…';
        fetchThermalWind().then(result => {
            if (!active) return;
            liveThermal = result;
            thermalStatus = '';
        }).catch(() => {
            if (active) thermalStatus = 'Temperature and wind forecast unavailable.';
        });
        return () => { active = false; };
    });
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
		<PlumeMap {ps} {dataset} {observations} {thermal} />
		<PlumePanel {ps} {dataset} {thermal} {thermalStatus} retryThermal={() => thermalAttempt++} ondata={receiveData} />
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
