<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import WindMap from '#lib/windsim/WindMap.svelte';
	import WindPanel from '#lib/windsim/WindPanel.svelte';
	import {
		fetchComplianceAlerts,
		fetchDistricts,
		fetchExposureAdvisory,
		fetchLiveWeather,
		postFactorySiting
	} from '#lib/windsim/api.js';

	const FALLBACK_DATASET = asset(/** @type {any} */ ('windsim/afrikaanderwijk-fake/'));

	const ws = $state({
		mode: /** @type {'live' | 'precomputed'} */ ('live'),
		solver: { steps: 0, stepsPerSec: 0, change: 1, error: '' },
		district: 'waalhaven',
		tab: /** @type {'wind' | 'alerts' | 'siting' | 'exposure'} */ ('wind'),
		direction: 225, // south-west, the prevailing wind in Rotterdam
		speed: 5,
		time: 1,
		count: 30000,
		playing: true,
		comfort: false,
		heat: false,
		plume: true,
		concRange: /** @type {[number, number]} */ ([15, 75]),
		standard: /** @type {'dutch' | 'eu_2030'} */ ('eu_2030'),
		sitingLon: /** @type {number | null} */ (null),
		sitingLat: /** @type {number | null} */ (null),
		sitingHeight: 16,
		sitingEmission: /** @type {'low' | 'medium' | 'high'} */ ('high'),
		exposureGroup: /** @type {'general' | 'pregnant' | 'respiratory'} */ ('pregnant'),
		showExposure: false
	});

	/** @type {any} */
	let info = $state(null);
	/** @type {WindMap | undefined} */
	let windMap = $state();
	/** @type {any[]} */
	let districts = $state([
		{ id: 'waalhaven', name: 'Waalhaven / Maashaven Industrial Belt', center: [4.448, 51.8915] },
		{ id: 'pernis', name: 'Pernis / Botlek Refinery Edge', center: [4.386, 51.8875] },
		{ id: 'afrikaanderwijk', name: 'Afrikaanderwijk / Maashaven East', center: [4.50013, 51.90151] },
		{ id: 'centrum', name: 'Rotterdam Centrum', center: [4.4777, 51.9225] }
	]);
	/** @type {any} */
	let weatherData = $state(null);
	/** @type {any} */
	let compliance = $state(null);
	/** @type {any} */
	let sitingResult = $state(null);
	/** @type {any} */
	let exposure = $state(null);
	let syncingWeather = $state(false);

	async function syncWeather() {
		syncingWeather = true;
		try {
			const res = await fetchLiveWeather(ws.district);
			weatherData = res;
			const cur = res?.weather?.current;
			if (cur) {
				ws.direction = Math.round(cur.wind_direction_deg) % 360;
				ws.speed = Math.min(15, Math.max(0.5, Number(cur.wind_speed_m_s.toFixed(1))));
			}
		} catch {
			// Offline or backend not running; keep user slider values.
		} finally {
			syncingWeather = false;
		}
	}

	function testSitingCenter() {
		const d = districts.find((x) => x.id === ws.district);
		if (d?.center) {
			ws.sitingLon = d.center[0];
			ws.sitingLat = d.center[1];
		}
	}

	onMount(async () => {
		try {
			districts = await fetchDistricts();
			await syncWeather();
		} catch {
			// Fallback district list stays usable offline.
		}
	});

	// Refresh compliance alerts and exposure advisories when district, wind, or standard changes.
	let checkToken = 0;
	$effect(() => {
		const { district, direction, speed, standard, exposureGroup } = ws;
		const mine = ++checkToken;
		Promise.allSettled([
			fetchComplianceAlerts(district, direction, speed, standard),
			fetchExposureAdvisory(district, direction, speed, exposureGroup)
		]).then(([compRes, expRes]) => {
			if (mine !== checkToken) return;
			if (compRes.status === 'fulfilled') compliance = compRes.value;
			if (expRes.status === 'fulfilled') exposure = expRes.value;
		});
	});

	// Run factory siting check whenever a parcel point or parameters change.
	let sitingToken = 0;
	$effect(() => {
		const { district, sitingLon, sitingLat, sitingHeight, sitingEmission, direction, speed, standard } = ws;
		if (sitingLon == null || sitingLat == null) return;
		const mine = ++sitingToken;
		postFactorySiting({
			district,
			lon: sitingLon,
			lat: sitingLat,
			building_height_m: sitingHeight,
			emission_class: sitingEmission,
			direction_deg: direction,
			speed_m_s: speed,
			standard
		})
			.then((res) => {
				if (mine === sitingToken) sitingResult = res;
			})
			.catch(() => {});
	});

	// Reset parcel selection when switching district.
	let prevDistrict = ws.district;
	$effect(() => {
		if (ws.district !== prevDistrict) {
			prevDistrict = ws.district;
			ws.sitingLon = null;
			ws.sitingLat = null;
			sitingResult = null;
		}
	});

	// While playing, step through the output times (precomputed/backend mode only; the live GPU wind is steady).
	$effect(() => {
		if (!ws.playing || ws.mode === 'live' || !info?.times?.length) return;
		const n = info.times.length;
		const id = setInterval(() => (ws.time = (ws.time + 1) % n), 6000);
		return () => clearInterval(id);
	});
</script>

<svelte:head>
	<title>Wind &amp; Pollution Twin · Rotterdam</title>
</svelte:head>

<div class="page">
	<WindMap bind:this={windMap} {ws} bind:info fallbackDataset={FALLBACK_DATASET} {compliance} {sitingResult} {exposure} />
	<WindPanel
		{ws}
		{info}
		{districts}
		{weatherData}
		{compliance}
		{sitingResult}
		{exposure}
		{syncingWeather}
		onreset={() => windMap?.resetSolver()}
		onSyncWeather={syncWeather}
		onTestSitingCenter={testSitingCenter}
	/>
</div>

<style>
	.page {
		position: relative;
		height: 100%;
	}
</style>
