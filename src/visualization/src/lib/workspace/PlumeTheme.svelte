<script>
	import { asset } from '$app/paths';
	import PlumeLayer from '#lib/plume/PlumeLayer.svelte';
	import PlumePanel from '#lib/plume/PlumePanel.svelte';
	import { dataMode } from '#lib/data-source.js';
	import { loadRegional } from '#lib/plume/regional.js';

	// Regional industrial plumes: where the port's stacks blow, and who lives, learns or is cared
	// for there. A screening model (gaussian.js) on the dataset from scripts/plume-data.js.
	let { map, visible, observations = null, year = $bindable(null) } = $props();

	const DATASET = asset(/** @type {any} */ ('plume/rotterdam.json'));
	let ps = $state({
		pollutant: 'NOx',
		direction: 240, // west-south-west, the most common wind in Rotterdam
		speed: 5,
		stability: /** @type {import('#lib/plume/gaussian.js').Stability} */ ('D'),
		sectors: /** @type {Record<string, boolean>} */ ({}),
		level: 1,
		sites: true,
		count: 60000,
		playing: typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
		/** @type {any} */
		result: null
	});
	const loading = loadRegional(DATASET);
	loading.then((d) => (year = d.emission_year)).catch(() => {});

	// With live data, the scenario starts from the current forecast wind.
	$effect(() => {
		const wind = observations?.weather?.current;
		if (wind && $dataMode === 'live') {
			ps.direction = Math.round(wind.wind_direction_deg) % 360;
			ps.speed = Math.min(15, Math.max(1, Number(wind.wind_speed_m_s.toFixed(1))));
		}
	});
</script>

{#await loading}
	<p class="msg">Loading wind and emissions data…</p>
{:then dataset}
	<PlumeLayer {map} bind:ps {dataset} {observations} {visible} />
	<PlumePanel bind:ps {dataset} />
{:catch err}
	<p class="msg err" role="alert">{err.message}</p>
{/await}

<style>
	.msg { margin: 0; font-size: .75rem; color: var(--muted); }
	.err { color: var(--warning-ink); background: var(--warning-bg); padding: 9px 11px; border-radius: 5px; }
</style>
