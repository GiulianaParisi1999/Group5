<script>
	import { onMount } from 'svelte';
	import { resolve } from '$app/paths';
	import * as maplibregl from 'maplibre-gl';
	import '#lib/maplibre-worker.js'; // so the map also works in the production build
	import 'maplibre-gl/dist/maplibre-gl.css';
	import { addIndustryLayers, showIndustry } from '#lib/industry.js';
	import { BUFFER_KM, DANGER, FACTORIES, FLAGGED, SECTORS, YEAR, addFactoryPins, addZoneOutline, filterFactoryPins, openFactory, showFactoryPins, showZoneOutline, zoneBounds } from '#lib/factories.js';

	import { RECENT_FROM, SOURCE, THRESHOLDS } from '#lib/thresholds.js';
	import { LEGEND, NOX_AREAS, SITE_COUNTS, SITE_KINDS, addNoxAreas, addNoxSites, showNoxAreas, showNoxSites } from '#lib/nox-areas.js';

	// Evaluation of pollutants from industrial areas: the factories in Rotterdam city and 2 km around it,
	// with a danger icon on those whose CO2 or NOx is over (or near) the EU threshold.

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
	let noxAreas = $state(false); // yellow squares: most NOx from the factories over the threshold
	let noxSites = $state(false); // schools, nurseries, hospitals and care homes in those squares
	/** @type {maplibregl.Popup | null} */
	let sitePopup = null;
	let view = $state('all');
	let query = $state('');
	let flaggedOnly = $state(false);
	let hidden = $state(/** @type {Set<string>} */ (new Set()));

	const count = (/** @type {string} */ id) => FACTORIES.filter((f) => f.sector === id).length;
	const matches = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return FACTORIES.filter((f) => !hidden.has(f.sector) && (!flaggedOnly || f.level) && (!q || f.name.toLowerCase().includes(q) || f.place?.toLowerCase().includes(q)));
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
			addNoxAreas(m, underLabels);
			addZoneOutline(m, underLabels);
			addFactoryPins(m, { danger: true });
			addNoxSites(m);
			m.on('click', 'nox-sites', (e) => {
				const p = e.features?.[0]?.properties;
				if (p) showSite(m, { name: p.name, type: p.type, c: p.c, lon: e.lngLat.lng, lat: e.lngLat.lat });
			});
			m.on('mouseenter', 'nox-sites', () => (m.getCanvas().style.cursor = 'pointer'));
			m.on('mouseleave', 'nox-sites', () => (m.getCanvas().style.cursor = ''));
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
		if (map) filterFactoryPins(map, hidden, flaggedOnly);
	});
	$effect(() => {
		if (map) showZoneOutline(map, outline);
	});
	$effect(() => {
		if (map) showNoxAreas(map, noxAreas);
	});
	$effect(() => {
		if (map) showNoxSites(map, noxSites);
	});

	/** A popup for a site in the yellow squares. @param {maplibregl.Map} m @param {{ name: string, type: string, c: number, lon: number, lat: number }} s */
	function showSite(m, s) {
		sitePopup?.remove();
		const el = document.createElement('div');
		const b = document.createElement('b');
		b.textContent = s.name;
		const small = document.createElement('div');
		small.style.cssText = 'font-size:0.75rem;color:#444;margin-top:2px';
		small.textContent = SITE_KINDS[s.type]?.label + '. Yearly mean NOx here from the factories over the threshold: ' + Number(s.c).toFixed(2) + ' µg/m³.';
		el.append(b, small);
		// Only Sint Bernardus has a street page (streets within 5 km, shortest vs cleanest route).
		if (s.name === 'Sint Bernardus') {
			const a = document.createElement('a');
			a.href = resolve('/streets');
			a.textContent = 'Streets and cleanest route to this school →';
			a.style.cssText = 'display:block;margin-top:6px;font-size:0.8rem;font-weight:600;color:#1565c0';
			el.append(a);
		}
		sitePopup = new maplibregl.Popup({ offset: 10 }).setLngLat([s.lon, s.lat]).setDOMContent(el).addTo(m);
	}

	/** @param {{ name: string, type: string, c: number, lon: number, lat: number }} s */
	function locateSite(s) {
		if (!map) return;
		noxSites = true;
		view = '';
		map.flyTo({ center: [s.lon, s.lat], zoom: 15.5, duration: 2000 });
		showSite(map, s);
	}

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
	<title>Evaluation of pollutants · Rotterdam</title>
</svelte:head>

<div class="page">
	<div class="map" bind:this={container}></div>

	<section class="panel">
		<h2>Evaluation of pollutants from industrial areas</h2>
		<p>Which factories in Rotterdam city and {BUFFER_KM} km around it (dashed line) release more CO₂ or NOx to air than the EU threshold. A danger icon marks them; other factories keep a plain pin.</p>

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

		<div class="danger">
			<h3>Over the EU emission threshold</h3>
			<p>
				Threshold for reporting releases to air: CO₂ {THRESHOLDS.co2.tonnes.toLocaleString('en-GB')} t and NOx
				{THRESHOLDS.nox.tonnes} t a year (<a href={SOURCE.url} target="_blank" rel="noreferrer">E-PRTR Annex II</a>).
				Latest report from {RECENT_FROM} on.
			</p>
			{#each Object.entries(DANGER) as [level, d] (level)}
				<div class="legend"><i class="tri" style:--c={d.color}></i> {d.label} <small>{FLAGGED.filter((f) => f.level === level).length}</small></div>
			{/each}
			<ul class="list flagged">
				{#each FLAGGED as f (f.id)}
					<li>
						<button onclick={() => locate(f)}>
							<i class="tri" style:--c={DANGER[/** @type {'above' | 'near'} */ (f.level)].color}></i>
							<span>
								{f.name}
								<small>
									{f.readings.map((r) => `${THRESHOLDS[r.gas].label} ${(r.ratio).toLocaleString('en-GB', { maximumFractionDigits: 1 })}×`).join(' · ')}
									({f.readings[0].year})
								</small>
							</span>
						</button>
					</li>
				{:else}
					<li class="none">No factory is over or near a threshold.</li>
				{/each}
			</ul>
			<label class="check small">
				<input type="checkbox" bind:checked={flaggedOnly} /> Show only these factories
			</label>
			<label class="check small">
				<input type="checkbox" bind:checked={noxAreas} />
				<i class="nox"></i> Areas most affected by their NOx
			</label>
			{#if noxAreas}
				<div class="nox-legend">
					<div class="bar" style:background={LEGEND}></div>
					<div class="ticks"><span>{NOX_AREAS.cutoff.toFixed(2)}</span><span>{NOX_AREAS.max.toFixed(2)} µg/m³ a year</span></div>
				</div>
				<p class="note">
					The {Math.round(NOX_AREAS.top_share * 100)} % of {NOX_AREAS.cell_m} m squares with the highest yearly mean NOx from
					{NOX_AREAS.industries.map((i) => i.name).join(', ')}, from the Regional plumes model run on every hour of {NOX_AREAS.year}'s weather
					(<a href={NOX_AREAS.weather.url} target="_blank" rel="noreferrer">Open-Meteo</a>). For scale, the EU annual limit for NO₂ is 40 µg/m³
					(20 from 2030); traffic, shipping and background are not included.
				</p>
			{/if}
			<label class="check small">
				<input type="checkbox" bind:checked={noxSites} />
				<i class="tile">S</i> Schools, nurseries, hospitals and care homes in these areas ({NOX_AREAS.sites.length})
			</label>
			{#if noxSites}
				<div class="kinds">
					{#each Object.entries(SITE_KINDS) as [k, v] (k)}<span><i class="tile" style:--c={v.color}>{v.letter}</i> {v.plural} {SITE_COUNTS[k]}</span>{/each}
				</div>
				<ol class="list sites">
					{#each NOX_AREAS.sites.slice(0, 15) as s (s.type + s.name + s.lon)}
						<li>
							<button onclick={() => locateSite(s)}>
								<i class="tile" style:--c={SITE_KINDS[s.type]?.color}>{SITE_KINDS[s.type]?.letter}</i>
								<span>{s.name}<small>{SITE_KINDS[s.type]?.label} · {s.c.toFixed(2)} µg/m³</small></span>
							</button>
						</li>
					{/each}
				</ol>
				<p class="note">The 15 sites in the squares with the most NOx. Schools and day nurseries from DUO and LRK, hospitals and care homes from OpenStreetMap (some are missing).</p>
			{/if}
		</div>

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
	.nox { display: inline-block; width: 12px; height: 10px; background: rgba(253, 216, 53, 0.7); border: 1px solid #c9a400; }
	.nox-legend { margin: 6px 0; }
	.tile { --c: #1f77b4; display: inline-grid; place-items: center; width: 14px; height: 14px; border: 1.5px solid var(--c); border-radius: 3px; background: #fff; color: var(--c); font: 700 9px/1 system-ui, sans-serif; font-style: normal; flex-shrink: 0; }
	.kinds { display: flex; flex-wrap: wrap; gap: 4px 10px; font-size: .6875rem; margin: 6px 0; }
	.kinds span { display: inline-flex; align-items: center; gap: 4px; }
	.list.sites { flex: none; min-height: 0; max-height: 200px; margin: 4px 0; }
	.nox-legend .bar { height: 7px; border-radius: 2px; border: 1px solid #e0c200; }
	.nox-legend .ticks { display: flex; justify-content: space-between; font-size: .6875rem; margin-top: 4px; color: var(--muted); }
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
	.danger { padding: 8px 0 4px; border-top: 1px solid var(--line); }
	h3 { margin: 0 0 4px; font-size: .8125rem; }
	.danger p { margin-bottom: 6px; font-size: .6875rem; }
	.legend { display: flex; align-items: center; gap: 6px; font-size: .75rem; margin-bottom: 2px; }
	.legend small { margin-left: auto; color: var(--muted); }
	.tri { width: 12px; height: 11px; flex-shrink: 0; background: var(--c); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
	.list.flagged { flex: none; min-height: 0; max-height: 130px; margin: 4px 0; }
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
