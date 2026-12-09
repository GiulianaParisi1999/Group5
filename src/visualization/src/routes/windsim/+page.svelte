<script>
	import { asset } from '$app/paths';
	import WindMap from '#lib/windsim/WindMap.svelte';
	import WindPanel from '#lib/windsim/WindPanel.svelte';

	// Urban wind prototype: particles, pedestrian comfort, heat and a traffic plume, animated
	// from a precomputed windsim-grid dataset. The default dataset is the PLACEHOLDER field
	// written by scripts/windsim-fake.js.
	// (A folder, not a file, so it isn't in asset()'s list of static files; the files in it
	// are generated, so they may not exist yet when the types are checked.)
	const DATASET = asset(/** @type {any} */ ('windsim/afrikaanderwijk-fake/'));

	const ws = $state({
		mode: /** @type {'live' | 'precomputed'} */ ('live'),
		solver: { steps: 0, stepsPerSec: 0, change: 1, error: '' },
		direction: 225, // south-west, the prevailing wind in Rotterdam
		speed: 5,
		time: 1,
		count: 30000,
		playing: true,
		comfort: false,
		heat: false,
		plume: false,
		concRange: /** @type {[number, number]} */ ([15, 75])
	});
	/** @type {any} */
	let info = $state(null);
	/** @type {WindMap | undefined} */
	let windMap = $state();

	// While playing, step through the output times (precomputed mode only; the live wind is steady).
	$effect(() => {
		if (!ws.playing || ws.mode === 'live' || !info?.times?.length) return;
		const n = info.times.length;
		const id = setInterval(() => (ws.time = (ws.time + 1) % n), 6000);
		return () => clearInterval(id);
	});
</script>

<svelte:head>
	<title>Urban wind (prototype) · Rotterdam</title>
</svelte:head>

<div class="page">
	<WindMap bind:this={windMap} {ws} bind:info dataset={DATASET} />
	<WindPanel {ws} {info} onreset={() => windMap?.resetSolver()} />
</div>

<style>
	.page {
		position: relative;
		height: 100%;
	}
</style>
