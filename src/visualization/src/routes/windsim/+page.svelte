<script>
	import { onMount } from 'svelte';
	import { asset } from '$app/paths';
	import { dataMode } from '#lib/data-source.js';
	import WindMap from '#lib/windsim/WindMap.svelte';
	import WindPanel from '#lib/windsim/WindPanel.svelte';
	import {
		fetchComplianceAlerts,
		fetchDistricts,
		fetchExposureAdvisory,
		postFactorySiting
	} from '#lib/windsim/api.js';

	const FALLBACK_DATASET = asset(/** @type {any} */ ('windsim/afrikaanderwijk-fake/'));

	const ws = $state({
		mode: /** @type {'live' | 'precomputed'} */ ('precomputed'),
		solver: { steps: 0, stepsPerSec: 0, change: 1, error: '' },
		district: 'afrikaanderwijk',
		tab: /** @type {'wind' | 'alerts' | 'siting' | 'exposure'} */ ('wind'),
		direction: 225, // south-west, the prevailing wind in Rotterdam
		speed: 5,
		time: 1,
		count: 30000,
		playing: typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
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

	function receiveData(result) {
        weatherData = result;
        const cur = result?.weather?.current;
        if (cur && $dataMode === 'live') {
            ws.direction = Math.round(cur.wind_direction_deg) % 360;
            ws.speed = Math.min(15, Math.max(0.5, Number(cur.wind_speed_m_s.toFixed(1))));
        }
    }
    $effect(() => {
        if ($dataMode === 'dataset') ws.district = 'afrikaanderwijk';
    });
    let checkerError = $state('');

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
		} catch {
			// Fallback district list stays usable offline.
		}
	});

    // Debounce scenarios and discard responses from the previous source or district.
    let checkToken = 0;
    $effect(() => {
        const { district, direction, speed, standard, exposureGroup } = ws;
        const mode = $dataMode;
        const mine = ++checkToken;
        compliance = null;
        exposure = null;
        checkerError = '';
        const timer = setTimeout(() => {
            Promise.all([
                fetchComplianceAlerts(district, direction, speed, standard, mode),
                fetchExposureAdvisory(district, direction, speed, exposureGroup, mode)
            ]).then(([comp, exp]) => {
                if (mine !== checkToken) return;
                compliance = comp;
                exposure = exp;
            }).catch(() => {
                if (mine === checkToken) checkerError = 'Scenario checks unavailable. Start the FastAPI backend or retry with saved data.';
            });
        }, 350);
        return () => { clearTimeout(timer); checkToken++; };
    });

	// Run factory siting check whenever a parcel point or parameters change.
	let sitingToken = 0;
	$effect(() => {
		const { district, sitingLon, sitingLat, sitingHeight, sitingEmission, direction, speed, standard } = ws;
		const mode = $dataMode;
		const mine = ++sitingToken;
		sitingResult = null;
		if (sitingLon == null || sitingLat == null) return;
		postFactorySiting({
			district,
			mode,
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
			.catch(() => { if (mine === sitingToken) checkerError = 'Factory check unavailable. Confirm the backend and data source, then retry.'; });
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
		{checkerError}
		onreset={() => windMap?.resetSolver()}
		ondata={receiveData}
		onTestSitingCenter={testSitingCenter}
	/>
</div>

<style>
	.page {
		position: relative;
		height: 100%;
	}
</style>
