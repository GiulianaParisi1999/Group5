<script>
	import { asset } from '$app/paths';
	import { onDestroy } from 'svelte';
	import { loadEpisode, localTime } from '../plume/episode.js';
	import { resolveWind, FALLBACK, formatAge } from './station.js';

	// Drives the wind from a station feed instead of the sliders, through the fallback chain of
	// station.js (measured → held → typical), with the source always on screen.
	//
	// The feed is a REPLAY: the hourly KNMI 344 Rotterdam readings of the January 2017 smog
	// episode, already stored with the app (no network). A real deployment would read a station
	// on the local network instead; the chain is the same. "Station goes silent" cuts the feed at
	// the replay clock, so the chain can be shown falling back as the clock runs on.
	// ASSUMPTION: an hourly reading is taken as available from its time stamp on.
	let { ws, active = $bindable(false) } = $props();

	const EPISODE = asset(/** @type {any} */ ('plume/episode-2017-01.json'));
	const REGIONAL = asset(/** @type {any} */ ('plume/rotterdam.json'));
	const STATION = 'KNMI 344 Rotterdam';
	const STEP = 10; // replay clock step, minutes

	let episode = $state.raw(/** @type {{ hours: import('../plume/episode.js').Hour[] } | null} */ (null));
	let climate = $state.raw(/** @type {[number, any, number, number][] | null} */ (null));
	let error = $state('');
	let clock = $state(36 * 60); // minutes since the first hour
	/** @type {number | null} minutes since the first hour at which the feed stops */
	let cut = $state(null);
	let running = $state(false);

	async function load() {
		try {
			const [ep, reg] = await Promise.all([loadEpisode(EPISODE), fetch(REGIONAL).then((r) => r.json())]);
			episode = ep;
			climate = reg.climate.bins;
		} catch (err) {
			error = /** @type {Error} */ (err).message;
		}
	}
	$effect(() => {
		if (active && !episode && !error) load();
	});

	let t0 = $derived(episode ? Date.parse(episode.hours[0].t) : 0);
	let span = $derived(episode ? (episode.hours.length - 1) * 60 + 5 * 60 : 0);
	let readings = $derived(
		episode
			? episode.hours
					.map((h) => ({ t: Date.parse(h.t), direction: h.direction, u10: h.u10, calm: h.calm, stability: h.stability }))
					.filter((r) => cut === null || r.t <= t0 + cut * 60000)
			: []
	);
	let wind = $derived(episode && climate ? resolveWind({ readings, now: t0 + clock * 60000, climate, name: STATION }) : null);

	// Hand the resolved wind to the models. The live solver re-solves when the direction
	// changes; the sliders keep 0.5 m/s as their lowest speed.
	$effect(() => {
		if (!active || !wind) return;
		ws.direction = Math.round(wind.direction) % 360;
		ws.speed = Math.min(15, Math.max(0.5, Math.round(wind.u10 * 10) / 10));
	});

	/** @type {ReturnType<typeof setInterval> | undefined} */
	let timer;
	$effect(() => {
		clearInterval(timer);
		if (running && active) timer = setInterval(() => (clock = Math.min(span, clock + STEP)), 700);
		return () => clearInterval(timer);
	});
	onDestroy(() => clearInterval(timer));

	let nowLabel = $derived(episode ? localTime(new Date(t0 + clock * 60000).toISOString()) : '');
</script>

<label class="check"><input type="checkbox" bind:checked={active} /> Wind from the station (offline replay)</label>
{#if active}
	<div class="feed">
		{#if error}
			<span class="err">{error}</span>
		{:else if !wind}
			<span>Loading the stored readings…</span>
		{:else}
			<div class="badge {wind.source}">
				<b>{wind.source === 'station' ? '● ' : wind.source === 'last-known' ? '◐ ' : '○ '}{wind.label}</b>
				<span>{Math.round(wind.direction)}° · {wind.u10.toFixed(1)} m/s</span>
			</div>
			<p class="note">{wind.note}</p>
			<label class="row">
				<span>Replay clock <b>{nowLabel}</b></span>
				<input type="range" min="0" max={span} step={STEP} bind:value={clock} />
			</label>
			<div class="buttons">
				<button onclick={() => (running = !running)}>{running ? '❚❚ Stop clock' : '▶ Run clock'}</button>
				{#if cut === null}
					<button class="cut" onclick={() => (cut = clock)}>Station goes silent</button>
				{:else}
					<button onclick={() => (cut = null)}>Station back</button>
				{/if}
			</div>
			<p class="note">
				Replay of the hourly {STATION} readings of 20–25 Jan 2017, stored with the app. Fallback:
				measured up to {FALLBACK.freshMin} min old, then the last reading is held up to
				{formatAge(FALLBACK.lastKnownMin)}, then the most common wind of 2015–2024.
				{#if cut !== null}Feed cut at {localTime(new Date(t0 + cut * 60000).toISOString())}.{/if}
			</p>
		{/if}
	</div>
{/if}

<style>
	.check {
		display: block;
		margin-top: 0.6rem;
		cursor: pointer;
	}
	.feed {
		margin: 0.2rem 0 0.2rem 1.4rem;
	}
	.badge {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 0.2rem 0.5rem;
		padding: 0.25rem 0.4rem;
		border-radius: 4px;
		font-size: 0.78rem;
	}
	.badge.station {
		background: #e8f5e9;
		color: #1b5e20;
	}
	.badge.last-known {
		background: #fff3e0;
		color: #a15c00;
	}
	.badge.climatology {
		background: #fdecea;
		color: #b3261e;
	}
	.row {
		display: block;
		margin-top: 0.4rem;
	}
	.row span {
		display: flex;
		justify-content: space-between;
	}
	.row input {
		width: 100%;
	}
	.buttons {
		display: flex;
		gap: 0.25rem;
		margin-top: 0.3rem;
	}
	.buttons button {
		flex: 1;
		padding: 0.15rem 0.3rem;
		border: 1px solid #17324a;
		border-radius: 4px;
		background: #fff;
		color: #17324a;
		cursor: pointer;
		font-size: 0.75rem;
	}
	.buttons .cut {
		border-color: #b3261e;
		color: #b3261e;
	}
	.note {
		margin: 0.25rem 0 0;
		color: #666;
		font-size: 0.72rem;
	}
	.err {
		color: #b3261e;
		font-size: 0.75rem;
	}
</style>
