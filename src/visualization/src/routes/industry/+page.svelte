<script>
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { addIndustryLayers, showIndustry } from '#lib/industry.js';
	import { BUFFER_KM, FACTORIES, SECTORS, YEAR, addFactoryPins, addZoneOutline, filterFactoryPins, openFactory, showFactoryPins, showZoneOutline, zoneBounds } from '#lib/factories.js';

	// Industrial areas (red) and the factories inside them (pin drops), in Rotterdam city and 2 km around it.

	/** @type {Record<string, { label: string, bounds: [[number, number], [number, number]] }>} */
	const VIEWS = {
		all: { label: `Rotterdam + ${BUFFER_KM} km`, bounds: zoneBounds() },
		west: { label: 'Waalhaven & Pernis', bounds: [[4.33, 51.86], [4.46, 51.91]] },
		north: { label: 'Spaanse Polder', bounds: [[4.4, 51.92], [4.47, 51.945]] },
		east: { label: 'IJsselmonde & Rivium', bounds: [[4.52, 51.87], [4.62, 51.91]] }
	};

	/** @type {HTMLDivElement} */
	let container;
	let map = /** @type {maplibregl.Map | null} */ ($state(null));
	let areas = $state(true);
	let pins = $state(true);
	let outline = $state(true);
	let view = $state('all');
	let query = $state('');
	let hidden = $state(/** @type {Set<string>} */ (new Set()));

	const count = (/** @type {string} */ id) => FACTORIES.filter((f) => f.sector === id).length;
	const matches = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return FACTORIES.filter((f) => !hidden.has(f.sector) && (!q || f.name.toLowerCase().includes(q) || f.place?.toLowerCase().includes(q)));
	});
	const color = Object.fromEntries(SECTORS.map((s) => [s.id, s.color]));

	onMount(() => {
		const m = new maplibregl.Map({
			container,
			// A free vector basemap from OpenFreeMap, built on OpenStreetMap data. No API key.
			style: 'https://tiles.openfreemap.org/styles/positron',
			bounds: VIEWS.all.bounds,
			fitBoundsOptions: { padding: 20 },
			maxPitch: 70
		});
		m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
		m.addControl(new maplibregl.ScaleControl(), 'bottom-left');
		m.on('load', () => {
			const underLabels = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
			addIndustryLayers(m, underLabels);
			addZoneOutline(m, underLabels);
			addFactoryPins(m);
			map = m;
		});
		return () => m.remove();
	});

	$effect(() => {
		if (map) showIndustry(map, areas);
	});
	$effect(() => {
		if (map) showFactoryPins(map, pins);
	});
	$effect(() => {
		if (map) filterFactoryPins(map, hidden);
	});
	$effect(() => {
		if (map) showZoneOutline(map, outline);
	});

	/** @param {string} key */
	function go(key) {
		view = key;
		map?.fitBounds(VIEWS[key].bounds, { padding: 20, duration: 1500 });
	}

	/** @param {import('#lib/factories.js').Factory} f */
	function locate(f) {
		if (!map) return;
		pins = true;
		view = '';
		map.flyTo({ center: [f.lon, f.lat], zoom: 15.5, duration: 2000 });
		openFactory(map, f);
	}

	/** @param {string} id */
	function toggleSector(id) {
		const next = new Set(hidden);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		hidden = next;
	}
</script>

<svelte:head>
	<title>Industrial areas · Rotterdam</title>
</svelte:head>

<div class="page">
	<div class="map" bind:this={container}></div>

	<section class="panel">
		<h2>Industrial areas</h2>
		<p>Industrial land in red. Each pin is a factory or plant inside it, in Rotterdam city and {BUFFER_KM} km around it (dashed line).</p>

		<label class="check">
			<input type="checkbox" bind:checked={areas} />
			<i class="swatch"></i> Industrial areas
		</label>
		<label class="check">
			<input type="checkbox" bind:checked={pins} />
			<i class="pin"></i> Factories ({FACTORIES.length})
		</label>
		<label class="check">
			<input type="checkbox" bind:checked={outline} />
			<i class="zone"></i> City + {BUFFER_KM} km boundary
		</label>

		<div class="views">
			{#each Object.entries(VIEWS) as [key, v] (key)}
				<button class:active={view === key} onclick={() => go(key)}>{v.label}</button>
			{/each}
		</div>

		<div class="sectors">
			{#each SECTORS as s (s.id)}
				<label class="check small">
					<input type="checkbox" checked={!hidden.has(s.id)} onchange={() => toggleSector(s.id)} />
					<i class="dot" style:background={s.color}></i>
					{s.label} <small>{count(s.id)}</small>
				</label>
			{/each}
		</div>

		<input class="search" type="search" placeholder="Find a factory…" bind:value={query} />
		<ul class="list">
			{#each matches as f (f.id)}
				<li>
					<button onclick={() => locate(f)}>
						<i class="dot" style:background={color[f.sector]}></i>
						<span>{f.name}<small>{f.place}</small></span>
					</button>
				</li>
			{:else}
				<li class="none">No factory matches.</li>
			{/each}
		</ul>

		<p class="note">
			Areas: OpenStreetMap <code>landuse=industrial</code>. Factories: Emissieregistratie (Dutch PRTR) facilities
			reporting emissions (latest year {YEAR}) and named production sites from OpenStreetMap. City: CBS districts,
			port and outlying towns left out. Click a pin or a name for details.
		</p>
	</section>
</div>

<style>
	.page { position: relative; height: 100%; }
	.map { width: 100%; height: 100%; }
	.panel {
		position: absolute; top: 16px; left: 16px; bottom: 16px; z-index: 10; width: min(300px, calc(100% - 32px));
		display: flex; flex-direction: column; padding: 14px 16px; background: var(--surface); color: var(--ink);
		border: 1px solid var(--line); border-radius: 8px; box-shadow: 0 2px 8px rgba(0, 0, 0, .12);
	}
	h2 { margin: 0 0 4px; font-size: 1rem; }
	p { margin: 0 0 10px; font-size: .8125rem; line-height: 1.5; color: var(--muted); }
	.check { display: flex; align-items: center; gap: 6px; font-size: .8125rem; cursor: pointer; margin-bottom: 4px; }
	.check.small { font-size: .75rem; margin-bottom: 2px; }
	.check small { margin-left: auto; color: var(--muted); }
	.swatch { width: 12px; height: 12px; border-radius: 2px; background: rgba(211, 47, 47, .45); border: 1px solid #d32f2f; flex-shrink: 0; }
	.pin { width: 10px; height: 10px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: #17324a; flex-shrink: 0; }
	.zone { width: 14px; height: 0; border-top: 2px dashed #17324a; flex-shrink: 0; }
	.dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
	.views { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 10px; }
	.views button {
		padding: 4px 8px; font-size: .75rem; cursor: pointer; border-radius: 4px;
		border: 1px solid var(--line); background: var(--surface); color: var(--ink);
	}
	.views button.active { background: var(--accent); border-color: var(--accent); color: #fff; }
	.sectors { padding: 8px 0; border-top: 1px solid var(--line); }
	.search {
		width: 100%; box-sizing: border-box; margin: 6px 0; padding: 6px 8px; font: inherit; font-size: .8125rem;
		border: 1px solid var(--line); border-radius: 4px; background: var(--surface); color: var(--ink);
	}
	.list { list-style: none; margin: 0 0 8px; padding: 0; overflow-y: auto; flex: 1; min-height: 80px; }
	.list button {
		all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 8px; width: 100%;
		padding: 5px 4px; font-size: .75rem; cursor: pointer; border-radius: 4px;
	}
	.list button:hover, .list button:focus-visible { background: var(--surface-subtle); }
	.list span { display: flex; flex-direction: column; }
	.list small { color: var(--muted); font-size: .6875rem; }
	.none { font-size: .75rem; color: var(--muted); padding: 4px; }
	.note { margin: 0; font-size: .6875rem; }
	@media (max-width: 620px) { .panel { bottom: auto; max-height: 55%; } }
</style>
