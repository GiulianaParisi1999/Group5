<script>
	import PlumeMap from './PlumeMap.svelte';
	import SmogControls from './SmogControls.svelte';
	import SmogTriage from './SmogTriage.svelte';
	import { kgPerYearToGPerS } from './gaussian.js';
	import { episodeInWorker, isStagnant, samplePoints, summarise } from './episode.js';

	// The smog episode over Rotterdam: the map at one hour, the episode controls and impact on the
	// left, the triage list and the check against measurements on the right. The hourly fields are
	// worked out in a worker whenever the pollutant or the sectors change (a few seconds).
	let { ps, dataset, episode } = $props();

	/** @type {Float32Array[][] | null} */
	let epFields = $state.raw(null);
	/** @type {{ sq: Float32Array[], st: Float32Array[], sta: Float32Array[] } | null} */
	let samples = $state.raw(null);

	$effect(() => {
		const pollutant = ps.pollutant;
		const on = { ...ps.sectors };
		const cut = { ...ps.curtail };
		epFields = null;
		samples = null;
		ps.progress = 0;
		const sources = dataset.sources.map((/** @type {any} */ s) => ({
			x: s.x,
			y: s.y,
			height: s.height,
			buoyancy: s.buoyancy,
			q: on[s.sector] === false ? 0 : kgPerYearToGPerS(s.emissions[pollutant] ?? 0),
			group: cut[s.sector] ? 1 : 0
		}));
		const hours = episode.hours.map((/** @type {any} */ h) => ({ ...h }));
		let live = true;
		const job = episodeInWorker(sources, dataset.grid, hours, (d) => (ps.progress = d));
		job.result.then((f) => {
			if (!live) return;
			samples = {
				sq: samplePoints(f, dataset.grid, dataset.squares),
				st: samplePoints(f, dataset.grid, dataset.sites),
				sta: samplePoints(f, dataset.grid, episode.stations)
			};
			epFields = f;
			ps.progress = 1;
		});
		return () => {
			live = false;
			job.stop();
		};
	});

	const n = episode.hours.length;
	/** @param {(k: number) => number} factor */
	const sum = (factor) => (samples ? summarise({ sq: samples.sq, st: samples.st, squares: dataset.squares, sites: dataset.sites, hours: n, level: ps.level, factor }) : null);
	let before = $derived(sum(() => 1));
	let after = $derived.by(() => {
		const keep = 1 - ps.share;
		return sum((k) => (isStagnant(episode.hours[k]) ? keep : 1));
	});

	// Step through the hours while playing.
	$effect(() => {
		if (!ps.stepping) return;
		const id = setInterval(() => (ps.hour = (ps.hour + 1) % n), 450);
		return () => clearInterval(id);
	});
</script>

<PlumeMap {ps} {dataset} {episode} {epFields} view={{ center: [4.33, 51.9], zoom: 10.4, pitch: 40, bearing: 0 }} />
<SmogControls {ps} {dataset} {episode} {before} {after} />
<SmogTriage {ps} {dataset} {episode} {before} {samples} />
