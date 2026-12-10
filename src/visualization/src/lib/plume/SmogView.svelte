<script>
	import PlumeMap from './PlumeMap.svelte';
	import SmogControls from './SmogControls.svelte';
	import SmogTriage from './SmogTriage.svelte';
	import BlackoutPanel from './BlackoutPanel.svelte';
	import { kgPerYearToGPerS } from './gaussian.js';
	import { MEASURED_AS, TRAVEL_HOURS, episodeInWorker, isStagnant, metOf, samplePoints, summarise } from './episode.js';
	import { CONE, median, traceSources } from './trace.js';
	import { DEFAULT_SHAPE, describe, envelopeInWorker, fromBase64, memberWeights, planKey, plausibleWeather, possibleClasses } from './ensemble.js';
	import { KT } from './atis.js';

	// The smog episode over Rotterdam: the map at one hour, the episode controls and impact on the
	// left, the triage list and the check against measurements on the right. The hourly fields are
	// worked out in a worker whenever the pollutant or the sectors change (a few seconds).
	// `basemap`: the map style (offline-style.js on /smog), passed on to PlumeMap.
	// `storyHour`: the cached demo hour (scripts/story-hour.js, data/plume/story-hour.json) or null;
	// `siteWijk`: the CBS wijk of every site (data/blackout/site-wijk.json) or null, for the broadcast page.
	let { ps, dataset, episode, basemap = undefined, storyHour = null, siteWijk = null } = $props();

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

	// Source tracing (trace.js) for the station in ps.trace at this hour: what it measured, its
	// episode median as background, and the facilities that could reach it within the cone.
	let traced = $derived.by(() => {
		const station = ps.trace ? episode.stations.find((/** @type {any} */ s) => s.id === ps.trace) : null;
		if (!station) return null;
		const hour = episode.hours[ps.hour];
		const species = MEASURED_AS[ps.pollutant] ?? null;
		const series = species ? (episode.measured[species]?.[station.id] ?? null) : null;
		let peakHour = -1;
		if (series) for (let k = 0; k < series.length; k++) if (series[k] !== null && (peakHour < 0 || series[k] > series[peakHour])) peakHour = k;
		const sources = dataset.sources.map((/** @type {any} */ s) => ({ ...s, q: kgPerYearToGPerS(s.emissions[ps.pollutant] ?? 0) }));
		const ranked = traceSources(sources, station, metOf(hour), { calm: hour.calm, travel: TRAVEL_HOURS });
		return {
			station,
			hour,
			species,
			measured: series ? series[ps.hour] : null,
			background: series ? median(series) : NaN,
			peakHour,
			// Up to 8, leaving out those that could add less than 1% of the first.
			ranked: ranked.filter((s) => s.best >= 0.01 * ranked[0].best).slice(0, 8),
			cone: hour.calm ? 180 : CONE,
			reach: Math.min(30000, Math.max(hour.u10, 0.5) * 3600 * TRAVEL_HOURS)
		};
	});

	// Blackout (ensemble.js): from hour ps.silentFrom the station and the lid feed are silent. The
	// page then knows only the last reading (its wind, its class in its own hour) and the clock;
	// the lid is unknown throughout, since the stored lid (ERA5) comes from the Internet. For the
	// hour shown it works out the envelope of every plausible weather in a worker, and the map
	// and the list below show that union instead of the replay's real inputs.
	let blackout = $derived.by(() => {
		const from = ps.silentFrom;
		if (from === null || from === undefined || ps.hour < from) return null;
		const hour = episode.hours[ps.hour];
		const last = episode.hours[from];
		const ageMin = (ps.hour - from) * 60;
		// A wind heard on the ATIS and confirmed (BlackoutPanel) replaces the station's last reading
		// from the hour it was heard; the class and lid stay unknown, the broadcast gives neither.
		// Its age: from the moment it was heard (`at`, the broadcast's time if the transcript had one)
		// to the start of the hour shown; heard at 07:45 local, the 08:00 hour sees it 15 min old.
		const h = ps.heard && ps.heard.hour >= from && ps.heard.hour <= ps.hour ? ps.heard : null;
		const heardAt = h ? (h.at ?? Date.parse(episode.hours[h.hour].t)) : 0;
		const heard = h ? { direction: h.direction, u10: +(h.kt * KT).toFixed(2), ageMin: Math.max(0, Math.round((Date.parse(hour.t) - heardAt) / 60000)), heard: true } : null;
		/** @type {import('./ensemble.js').Knowledge} */
		const know = {
			wind: heard ?? { direction: last.direction, u10: last.u10, calm: last.calm, ageMin },
			stability: ageMin === 0 && !heard ? last.stability : null,
			mix: null,
			possible: possibleClasses(Date.parse(hour.t), dataset.origin.lon, dataset.origin.lat)
		};
		const plan = plausibleWeather(know);
		// A heard wind weights its members by direction (ensemble.js WEIGHT_SHAPES, shape ASSUMED)
		// for the call order only; the list itself is still every site any member reaches.
		const weights = heard ? memberWeights(plan.members, heard.direction, DEFAULT_SHAPE) : null;
		return { from, last, ageMin, heard, know, plan, weights, shape: heard ? DEFAULT_SHAPE : null, desc: describe(plan) };
	});
	/** @type {{ field: Float32Array, votes: Uint16Array, peak: Float32Array, score: Float64Array, hits?: Uint32Array, voi?: { now: number, best: string | null, expected: Record<string, number> } | null, cached?: boolean } | null} */
	let ens = $state.raw(null);
	let ensProgress = $state(0);
	/**
	 * The cached envelope for this plan, if the demo hour has exactly this one (same members in the
	 * same order, same weights, pollutant, level and hour, every sector on). Blackout round 4: the
	 * held step (9.0 s) and the heard step no longer wait on stage. Anything else is computed.
	 * @param {NonNullable<typeof blackout>} b @param {string} pollutant @param {number} level @param {Record<string, boolean>} on
	 */
	function fromCache(b, pollutant, level, on) {
		if (!storyHour?.cases || Object.values(on).some((v) => v === false)) return null;
		const t = episode.hours[ps.hour].t;
		if (t !== storyHour.hour?.t || episode.forecast) return null;
		const key = planKey(b.plan, { t, pollutant, level, center: b.heard ? b.heard.direction : null, shape: b.heard ? b.shape : null });
		const c = storyHour.cases.find((/** @type {any} */ c) => c.cache?.key === key);
		if (!c) return null;
		return {
			field: fromBase64(c.cache.field, Float32Array),
			votes: fromBase64(c.cache.votes, Uint16Array),
			peak: fromBase64(c.cache.peak, Float32Array),
			score: fromBase64(c.cache.score, Float64Array),
			voi: c.voi ?? null,
			cached: true
		};
	}
	$effect(() => {
		const b = blackout;
		const level = ps.level;
		const pollutant = ps.pollutant;
		const on = { ...ps.sectors };
		ens = null;
		if (!b) return;
		const hit = fromCache(b, pollutant, level, on);
		if (hit) {
			ensProgress = 1;
			ens = hit;
			return;
		}
		ensProgress = 0;
		const sources = dataset.sources
			.filter((/** @type {any} */ s) => on[s.sector] !== false)
			.map((/** @type {any} */ s) => ({ x: s.x, y: s.y, height: s.height, buoyancy: s.buoyancy, q: kgPerYearToGPerS(s.emissions[pollutant] ?? 0) }));
		const points = dataset.sites.map((/** @type {any} */ s) => ({ x: s.x, y: s.y }));
		let live = true;
		const job = envelopeInWorker(
			{ sources, grid: dataset.grid, members: $state.snapshot(b.plan.members), points, level, travel: TRAVEL_HOURS, weights: b.weights ?? undefined, bits: true },
			(d) => (ensProgress = d)
		);
		job.result.then((r) => {
			if (live) ens = r;
		});
		return () => {
			live = false;
			job.stop();
		};
	});
	// The replay's real inputs at this hour, for the check: which sites they warn.
	let truthWarned = $derived.by(() => {
		if (!samples || !blackout) return null;
		const ns = dataset.sites.length;
		const k = ps.hour;
		const out = [];
		for (let i = 0; i < ns; i++) if (samples.st[0][k * ns + i] + samples.st[1][k * ns + i] >= ps.level) out.push(i);
		return out;
	});

	// Step through the hours while playing.
	$effect(() => {
		if (!ps.stepping) return;
		const id = setInterval(() => (ps.hour = (ps.hour + 1) % n), 450);
		return () => clearInterval(id);
	});
</script>

<PlumeMap {ps} {dataset} {episode} {epFields} style={basemap} envelope={blackout ? (ens?.field ?? null) : null} silent={!!blackout} trace={traced} view={{ center: [4.33, 51.9], zoom: 10.4, pitch: 40, bearing: 0 }} />
<SmogControls {ps} {dataset} {episode} {before} {after}>
	<BlackoutPanel {ps} {dataset} {episode} {blackout} {ens} progress={ensProgress} {truthWarned} {siteWijk} />
</SmogControls>
<SmogTriage {ps} {dataset} {episode} {before} {samples} {traced} />
