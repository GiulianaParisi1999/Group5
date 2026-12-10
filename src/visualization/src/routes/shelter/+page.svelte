<script>
	import { asset } from '$app/paths';
	import { onDestroy } from 'svelte';
	import ShelterMap from '#lib/shelter/ShelterMap.svelte';
	import { COLOURS, LEVELS, SMOKE, clock, people, run, totals } from '#lib/shelter/scenario.js';
	import { leakiness, shelterAch, usesOf } from '#lib/shelter/model.js';
	import { QUESTIONS, advice } from '#lib/shelter/kg.js';
	import { graphWorker } from '#lib/shelter/kg-client.js';

	// Shelter in place in a smoke plume: the Lichtstraat fire, Eindhoven, 13 May 2023.
	// Dataset from scripts/shelter-data.js (generated; copy it in with `node scripts/shelter-data.js`).
	const URL_DATA = asset(/** @type {any} */ ('shelter/eindhoven-2023-05-13.json'));

	/** @type {any} */
	let d = $state.raw(null);
	/** @type {any} */
	let r = $state.raw(null);
	let error = $state('');
	let step = $state(24);
	/** @type {'out' | 'sent' | 'tri'} */
	let mode = $state('sent');
	let playing = $state(false);
	/** @type {number | null} */
	let picked = $state(null);
	/** @type {number | null} */
	let focus = $state(null);
	/** @type {number[]} */
	let highlight = $state([]);

	fetch(URL_DATA)
		.then((res) => (res.ok ? res.json() : Promise.reject(new Error(`${res.status}: run node scripts/shelter-data.js`))))
		.then((data) => {
			d = data;
			r = run(data);
		})
		.catch((e) => (error = String(e.message ?? e)));

	let tot = $derived(d && r ? totals(d, r) : null);
	let idOf = $derived(d ? new Map(d.buildings.id.map((/** @type {string} */ id, /** @type {number} */ i) => [id, i])) : new Map());

	// Playing: five minutes of fire per 150 ms.
	/** @type {ReturnType<typeof setInterval> | undefined} */
	let timer;
	$effect(() => {
		clearInterval(timer);
		if (playing && r) timer = setInterval(() => (step = step + 1 >= r.steps ? ((playing = false), step) : step + 1), 150);
	});
	onDestroy(() => clearInterval(timer));

	let met = $derived(r ? r.mets[step] : null);
	const alertStep = (/** @type {any} */ a) => Math.round((Date.parse(a.t) - r.start) / 300000);

	// ── The knowledge graph (a worker with Oxigraph) ──
	let kgStatus = $state('Loading the knowledge graph…');
	let sparql = $state(QUESTIONS[0].sparql);
	let asked = $state(0);
	/** @type {{ vars: string[], rows: any[], ms: number } | null} */
	let result = $state(null);
	let qError = $state('');
	let busy = $state(false);
	const worker = graphWorker();
	let seq = 0;
	/** @type {Map<number, (m: any) => void>} */
	const waiting = new Map();
	worker.onmessage = (e) => {
		const m = e.data;
		if (m.type === 'ready') kgStatus = `${m.triples.toLocaleString('en')} facts loaded in ${(m.ms / 1000).toFixed(1)} s, in this browser`;
		waiting.get(m.id)?.(m);
		waiting.delete(m.id);
	};
	/** @param {any} msg */
	const ask = (msg) =>
		new Promise((resolve) => {
			const id = ++seq;
			waiting.set(id, resolve);
			worker.postMessage({ ...msg, id });
		});
	ask({ type: 'load', url: new URL(URL_DATA, location.href).href }).then((m) => {
		if (m.type === 'error') kgStatus = `Graph failed: ${m.message}`;
		else query();
	});
	onDestroy(() => worker.terminate());

	async function query() {
		busy = true;
		qError = '';
		const m = await ask({ type: 'query', sparql });
		busy = false;
		if (m.type === 'error') {
			qError = m.message;
			result = null;
			return;
		}
		if (!Array.isArray(m.rows)) {
			result = { vars: ['answer'], rows: [{ answer: { value: String(m.rows) } }], ms: m.ms };
			return;
		}
		const vars = m.rows.length ? Object.keys(m.rows[0]) : [];
		for (const row of m.rows) for (const k of Object.keys(row)) if (!vars.includes(k)) vars.push(k);
		result = { vars, rows: m.rows, ms: m.ms };
		// Buildings in the answer are outlined on the map.
		const hits = [];
		for (const row of m.rows)
			for (const v of Object.values(row)) {
				const id = /** @type {any} */ (v)?.value?.match(/\/pand\/(\d{16})$/)?.[1];
				if (id && idOf.has(id)) hits.push(idOf.get(id));
			}
		highlight = hits;
	}

	/** A cell for the results table. @param {any} t */
	function cell(t) {
		if (!t) return '';
		const v = t.value;
		if (t.datatype?.endsWith('#dateTime')) return new Date(v).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' });
		if (t.datatype?.endsWith('#decimal') || t.datatype?.endsWith('#double')) return (+v).toLocaleString('en', { maximumFractionDigits: 1 });
		if (t.type === 'NamedNode') return v.replace(/^.*[#/]/, '');
		return v;
	}
	/** @param {any} t */
	const buildingOf = (t) => (t?.type === 'NamedNode' ? idOf.get(t.value.match(/\/pand\/(\d{16})$/)?.[1]) : undefined);

	/** @param {number} i */
	function pick(i) {
		picked = i;
	}

	// The picked building's three curves.
	let curve = $derived.by(() => {
		const p = picked;
		if (p === null || !r) return null;
		const n = r.n;
		const pts = (/** @type {Float32Array} */ a) => Array.from({ length: r.steps }, (_, s) => a[s * n + p]);
		const out = pts(r.out);
		const sent = pts(r.sentIn);
		const tri = pts(r.triIn);
		const max = Math.max(50, ...out);
		const path = (/** @type {number[]} */ v) => v.map((y, s) => `${s ? 'L' : 'M'}${((s / (r.steps - 1)) * 300).toFixed(1)},${(80 - (y / max) * 76).toFixed(1)}`).join('');
		return { out: path(out), sent: path(sent), tri: path(tri), max };
	});
	const fmt = (/** @type {number} */ v) => Math.round(v).toLocaleString('en');
</script>

<div class="page">
	{#if error}
		<p class="msg">Could not load the dataset: {error}</p>
	{:else if !d || !r}
		<p class="msg">Loading 67,930 buildings and running the evening…</p>
	{:else}
		<aside class="left">
			<h1>Smoke over Eindhoven: who should shelter, and until when?</h1>
			<p class="story">
				<b>Saturday 13 May 2023, about 18:30.</b> The former Philips Lighting Application Center on the
				Lichtstraat burns. NL-Alerts at about 19:00 and 20:05: <i>close windows and doors, switch off
					ventilation</i>, to the centre, then westwards to Strijp-S, Hurk and Veldhoven. Then the wind turned.
			</p>
			<p class="src">
				Base case:
				{#each d.event.sources as s, k (s.url)}<a href={s.url} target="_blank" rel="noreferrer">{s.name}</a
					>{k < d.event.sources.length - 1 ? ' · ' : ''}{/each}
			</p>

			<div class="clock">
				<button class="play" onclick={() => (playing = !playing)}>{playing ? '❚❚' : '▶'}</button>
				<span class="time">{clock(r, step)}</span>
				{#if met}
					<span class="wind" title="Wind measured at Eindhoven airport (KNMI 370)">
						<svg viewBox="-10 -10 20 20" width="22" height="22" style="transform: rotate({met.direction + 180}deg)"
							><path d="M0,-8 L5,6 L0,3 L-5,6 Z" fill="#17324a" /></svg
						>
						wind from {Math.round(met.direction)}°, {met.u10.toFixed(1)} m/s · lid {Math.round(met.mix)} m
					</span>
				{/if}
			</div>
			<input type="range" min="0" max={r.steps - 1} bind:value={step} aria-label="Time" />
			<div class="alerts">
				{#each d.event.alerts as a, k (a.t)}
					<button class="tick" style="left: {(alertStep(a) / (r.steps - 1)) * 100}%" onclick={() => (step = alertStep(a))} title="NL-Alert {k + 1}: {a.area}">⚠ {k + 1}</button>
				{/each}
			</div>

			<div class="modes" role="radiogroup" aria-label="What the map shows">
				<button class:on={mode === 'out'} onclick={() => (mode = 'out')}>Smoke outside</button>
				<button class:on={mode === 'sent'} onclick={() => (mode = 'sent')}>Inside, alerts as sent</button>
				<button class:on={mode === 'tri'} onclick={() => (mode = 'tri')}>Inside, per-building advice</button>
			</div>
			<div class="legend">
				{#each LEVELS as l, k (l)}<span><i style="background: {COLOURS[k + 1]}"></i>{l}+</span>{/each}
				<span class="unit">µg/m³ PM2.5</span>
				{#if mode !== 'tri'}<span><i class="alert"></i>alert reached</span>{/if}
			</div>

			{#if tot}
				<div class="numbers">
					<div><b>{fmt(tot.smoked)}</b> people had smoke outside their home (≥ {SMOKE} µg/m³)</div>
					<div><b>{fmt(tot.smoked - tot.smokedAlerted)}</b> of them never got the alert: the wind turned, the alert area did not</div>
					<div>
						Per-building advice (shut ten minutes before the smoke, air out when it has passed) cuts the smoke breathed indoors by
						<b>{Math.round((1 - tot.doseTri / tot.doseSent) * 100)}%</b>
					</div>
				</div>
			{/if}

			{#if picked !== null}
				{@const b = d.buildings}
				{@const i = picked}
				<div class="picked">
					<button class="close" onclick={() => (picked = null)} aria-label="Close">×</button>
					<b>Building {b.id[i]}</b>
					<div>
						{usesOf(b.use[i]).join(', ') || 'no use registered'} · built {b.year[i]} · {leakiness(b.year[i]).label} · {shelterAch(b.year[i], b.use[i])} air changes/h shut
					</div>
					<div>{b.buurt[i] >= 0 ? d.buurten[b.buurt[i]].name : ''} · {people(b, i) ? `about ${Math.round(people(b, i))} residents` : 'no residents'}</div>
					<div>
						Alert: {r.alerted[i] >= 0 ? clock(r, r.alerted[i]) : 'never'} · smoke from {r.sent.arrives[i] >= 0 ? clock(r, r.sent.arrives[i]) : '—'} · air
						out from {r.airOut[i] >= 0 ? clock(r, r.airOut[i]) : '—'}
					</div>
					<div>Advice: <b>{advice(r, i)}</b></div>
					{#if curve}
						<svg viewBox="0 0 300 84" class="curve">
							<line x1={(step / (r.steps - 1)) * 300} x2={(step / (r.steps - 1)) * 300} y1="0" y2="84" stroke="#adb5bd" />
							<path d={curve.out} stroke="#a3283f" fill="none" stroke-width="1.5" />
							<path d={curve.sent} stroke="#e8590c" fill="none" stroke-width="1.5" stroke-dasharray="4 2" />
							<path d={curve.tri} stroke="#1864ab" fill="none" stroke-width="2" />
						</svg>
						<div class="key">
							<span style="color: #a3283f">outside</span> · <span style="color: #e8590c">inside, as sent</span> ·
							<span style="color: #1864ab">inside, advice</span> · peak {Math.round(curve.max)} µg/m³
						</div>
					{/if}
				</div>
			{:else}
				<p class="hint">Click a building, a school (blue), a day nursery (green) or a hospital (red).</p>
			{/if}
			<p class="caveat">
				Screening model: one fire, an assumed smoke strength (150 g/s PM2.5) and heat, the measured airport wind, a Gaussian
				plume under the evening's mixing height, and one air-tightness class per building era. It ranks places and times; it
				does not measure air.
			</p>
		</aside>

		<section class="map-wrap">
			<ShelterMap {d} {r} {step} {mode} {highlight} {focus} onpick={pick} />
		</section>

		<aside class="right">
			<h2>Ask the knowledge graph</h2>
			<p class="kg-status">{kgStatus}. Buildings (BAG), buurten (CBS), schools, day nurseries, hospitals, the fire, its alerts, smoke guidance and the model's answer, linked. SPARQL, offline.</p>
			<div class="questions">
				{#each QUESTIONS as Q, k (Q.q)}
					<button
						class:on={asked === k}
						onclick={() => {
							asked = k;
							sparql = Q.sparql;
							query();
						}}>{Q.q}</button
					>
				{/each}
			</div>
			<details>
				<summary>SPARQL</summary>
				<textarea bind:value={sparql} rows="12" spellcheck="false"></textarea>
				<button class="run" onclick={query} disabled={busy}>Run</button>
			</details>
			{#if qError}<p class="err">{qError}</p>{/if}
			{#if result}
				<p class="count">{result.rows.length} rows · {result.ms} ms{highlight.length ? ` · ${highlight.length} buildings outlined on the map` : ''}</p>
				<div class="table">
					<table>
						<thead><tr>{#each result.vars as v (v)}<th>{v}</th>{/each}</tr></thead>
						<tbody>
							{#each result.rows as row, k (k)}
								<tr>
									{#each result.vars as v (v)}
										{@const bi = buildingOf(row[v])}
										<td>
											{#if bi !== undefined}
												<button
													class="link"
													onclick={() => {
														pick(bi);
														focus = bi;
													}}>{cell(row[v])}</button
												>
											{:else}{cell(row[v])}{/if}
										</td>
									{/each}
								</tr>
							{/each}
						</tbody>
					</table>
				</div>
			{/if}
		</aside>
	{/if}
</div>

<style>
	.page {
		display: grid;
		grid-template-columns: 360px 1fr 430px;
		height: 100%;
		font-size: 0.85rem;
		color: #1f2933;
	}
	.msg {
		padding: 2rem;
	}
	aside {
		overflow-y: auto;
		padding: 0.8rem 1rem;
		background: #fff;
	}
	.left {
		border-right: 1px solid #dee2e6;
	}
	.right {
		border-left: 1px solid #dee2e6;
	}
	h1 {
		font-size: 1.15rem;
		margin: 0 0 0.5rem;
	}
	h2 {
		font-size: 1rem;
		margin: 0 0 0.3rem;
	}
	.story {
		margin: 0 0 0.3rem;
		line-height: 1.4;
	}
	.src {
		font-size: 0.75rem;
		color: #6b7785;
		margin: 0 0 0.8rem;
	}
	.map-wrap {
		position: relative;
	}
	.clock {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	.play {
		width: 2.2rem;
		height: 2.2rem;
		border-radius: 50%;
		border: 0;
		background: #17324a;
		color: #fff;
		cursor: pointer;
	}
	.time {
		font-size: 1.8rem;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}
	.wind {
		display: flex;
		align-items: center;
		gap: 0.25rem;
		font-size: 0.78rem;
		color: #3d4b59;
	}
	input[type='range'] {
		width: 100%;
	}
	.alerts {
		position: relative;
		height: 1.4rem;
	}
	.tick {
		position: absolute;
		transform: translateX(-50%);
		font-size: 0.7rem;
		border: 0;
		background: #e8590c;
		color: #fff;
		border-radius: 3px;
		padding: 0.05rem 0.3rem;
		cursor: pointer;
	}
	.modes {
		display: flex;
		gap: 0.25rem;
		margin: 0.4rem 0;
	}
	.modes button {
		flex: 1;
		font-size: 0.75rem;
		padding: 0.35rem 0.2rem;
		border: 1px solid #ced4da;
		background: #f8f9fa;
		border-radius: 4px;
		cursor: pointer;
	}
	.modes button.on {
		background: #17324a;
		color: #fff;
		border-color: #17324a;
	}
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 0.5rem;
		font-size: 0.72rem;
		align-items: center;
	}
	.legend i {
		display: inline-block;
		width: 0.8rem;
		height: 0.8rem;
		margin-right: 0.2rem;
		vertical-align: -2px;
	}
	.legend i.alert {
		border: 2px solid #e8590c;
		background: rgba(232, 89, 12, 0.13);
	}
	.unit {
		color: #6b7785;
	}
	.numbers {
		margin: 0.8rem 0;
		display: grid;
		gap: 0.4rem;
	}
	.numbers div {
		background: #f1f3f5;
		padding: 0.45rem 0.6rem;
		border-radius: 5px;
		line-height: 1.35;
	}
	.numbers b {
		font-size: 1.05rem;
	}
	.picked {
		position: relative;
		border: 1px solid #ced4da;
		border-radius: 6px;
		padding: 0.5rem 0.6rem;
		display: grid;
		gap: 0.2rem;
	}
	.close {
		position: absolute;
		right: 0.3rem;
		top: 0.2rem;
		border: 0;
		background: none;
		font-size: 1.1rem;
		cursor: pointer;
	}
	.curve {
		width: 100%;
		height: 84px;
		background: #fafafa;
	}
	.key {
		font-size: 0.72rem;
	}
	.hint,
	.caveat {
		font-size: 0.75rem;
		color: #6b7785;
	}
	.kg-status {
		font-size: 0.75rem;
		color: #6b7785;
		margin: 0 0 0.5rem;
	}
	.questions {
		display: grid;
		gap: 0.3rem;
	}
	.questions button {
		text-align: left;
		padding: 0.4rem 0.5rem;
		border: 1px solid #ced4da;
		background: #f8f9fa;
		border-radius: 4px;
		cursor: pointer;
		font-size: 0.8rem;
	}
	.questions button.on {
		border-color: #1864ab;
		background: #e7f1fb;
	}
	details {
		margin: 0.5rem 0;
	}
	textarea {
		width: 100%;
		box-sizing: border-box;
		font-family: ui-monospace, monospace;
		font-size: 0.72rem;
	}
	.run {
		margin-top: 0.2rem;
	}
	.err {
		color: #c92a2a;
		white-space: pre-wrap;
		font-size: 0.75rem;
	}
	.count {
		font-size: 0.75rem;
		color: #6b7785;
		margin: 0.3rem 0;
	}
	.table {
		overflow-x: auto;
	}
	table {
		border-collapse: collapse;
		font-size: 0.75rem;
		width: 100%;
	}
	th,
	td {
		text-align: left;
		padding: 0.2rem 0.35rem;
		border-bottom: 1px solid #f1f3f5;
		vertical-align: top;
	}
	th {
		position: sticky;
		top: 0;
		background: #fff;
	}
	.link {
		border: 0;
		background: none;
		color: #1864ab;
		text-decoration: underline;
		cursor: pointer;
		padding: 0;
		font: inherit;
	}
</style>
