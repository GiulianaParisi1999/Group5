<script>
	import * as maplibregl from 'maplibre-gl';
	import { resolve } from '$app/paths';
	import { CO2_DATA } from '#lib/factories.js';

	// Reported CO2 and NOx (as NO2) per facility and year, Emissieregistratie (Dutch PRTR), as
	// circles sized by the yearly total (area proportional to tonnes). The same data the 3D
	// CO2 / NO2 viewer (src/co2-viewer) shows with modelled plumes.
	let { map, visible } = $props();

	/** @typedef {{ id: string, name: string, place: string, sector: string, lon: number, lat: number, co2_t?: Record<string, number | null>, nox_t?: Record<string, number | null> }} Facility */
	/** @type {Facility[]} */
	const FACILITIES = /** @type {any} */ (CO2_DATA.facilities);
	/** @type {string[]} */
	const YEARS = CO2_DATA.years;
	/** @type {Record<string, { label: string, color: string }>} */
	const SECTOR = Object.fromEntries(CO2_DATA.sectors.map((/** @type {any} */ s) => [s.id, s]));
	const GASES = { co2: { label: 'CO₂', field: 'co2_t', viewer: 'co2' }, nox: { label: 'NOx', field: 'nox_t', viewer: 'no2' } };
	const MAX_RADIUS = 26;

	/** @type {'co2' | 'nox'} */
	let gas = $state('co2');
	let yearIndex = $state(YEARS.length - 1);
	let year = $derived(YEARS[yearIndex]);
	let ready = $state(false);

	const value = (/** @type {Facility} */ f, /** @type {'co2' | 'nox'} */ g, /** @type {string} */ y) => f[/** @type {'co2_t' | 'nox_t'} */ (GASES[g].field)]?.[y] ?? null;
	/** Largest yearly value of a gas over all years: one scale for every year, so years compare. */
	const peak = (/** @type {'co2' | 'nox'} */ g) => Math.max(...FACILITIES.flatMap((f) => YEARS.map((y) => value(f, g, y) ?? 0)));
	const PEAK = { co2: peak('co2'), nox: peak('nox') };
	const radius = (/** @type {number} */ t, /** @type {'co2' | 'nox'} */ g) => Math.max(2.5, MAX_RADIUS * Math.sqrt(t / PEAK[g]));

	let rows = $derived(
		FACILITIES.map((f) => ({ f, t: value(f, gas, year) }))
			.filter((r) => r.t != null && r.t > 0)
			.sort((a, b) => /** @type {number} */ (b.t) - /** @type {number} */ (a.t))
	);
	let total = $derived(rows.reduce((s, r) => s + /** @type {number} */ (r.t), 0));

	/** Three round reference sizes for the key. */
	let keySizes = $derived.by(() => {
		const top = PEAK[gas];
		const nice = (/** @type {number} */ x) => { const p = 10 ** Math.floor(Math.log10(x)); return Math.round(x / p) * p; };
		return [nice(top / 50), nice(top / 8), nice(top)];
	});
	const fmt = (/** @type {number} */ t) => `${Math.round(t).toLocaleString('en-GB')} t`;

	let popup = /** @type {maplibregl.Popup | null} */ (null);
	/** @param {Facility} f */
	function show(f) {
		if (!map) return;
		const el = document.createElement('div');
		el.style.cssText = 'max-width:240px;font-size:0.8rem;line-height:1.4';
		const b = document.createElement('b');
		b.textContent = f.name;
		const sector = document.createElement('div');
		sector.style.cssText = `color:${SECTOR[f.sector]?.color ?? '#555'};font-weight:600`;
		sector.textContent = SECTOR[f.sector]?.label ?? f.sector;
		const em = document.createElement('div');
		em.style.marginTop = '4px';
		const c = value(f, 'co2', year), n = value(f, 'nox', year);
		em.textContent = `${year}: CO₂ ${c == null ? 'not reported' : fmt(c)} · NOx ${n == null ? 'not reported' : fmt(n)}`;
		const place = document.createElement('small');
		place.style.color = '#666';
		place.textContent = `${f.place} · Emissieregistratie`;
		el.append(b, sector, em, place);
		popup?.remove();
		popup = new maplibregl.Popup({ offset: 8 }).setLngLat([f.lon, f.lat]).setDOMContent(el).addTo(map);
	}

	/** @param {Facility} f */
	function locate(f) {
		map?.flyTo({ center: [f.lon, f.lat], zoom: Math.max(map.getZoom(), 13), duration: 1500 });
		show(f);
	}

	$effect(() => {
		if (!map || ready) return;
		const m = map;
		m.addSource('emissions', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
		m.addLayer({
			id: 'emissions',
			type: 'circle',
			source: 'emissions',
			layout: { 'circle-sort-key': ['-', 0, ['get', 'r']] }, // small circles on top of large ones
			paint: {
				'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, ['*', ['get', 'r'], 0.75], 13, ['*', ['get', 'r'], 1.25]],
				'circle-color': ['get', 'color'],
				'circle-opacity': 0.45,
				'circle-stroke-color': ['get', 'color'],
				'circle-stroke-width': 1.25
			}
		});
		m.on('click', 'emissions', (/** @type {any} */ e) => {
			const f = FACILITIES.find((x) => x.id === e.features?.[0]?.properties?.id);
			if (f) show(f);
		});
		m.on('mouseenter', 'emissions', () => (m.getCanvas().style.cursor = 'pointer'));
		m.on('mouseleave', 'emissions', () => (m.getCanvas().style.cursor = ''));
		ready = true;
	});

	$effect(() => {
		if (!map || !ready) return;
		map.setLayoutProperty('emissions', 'visibility', visible ? 'visible' : 'none');
		if (!visible) popup?.remove();
		const source = /** @type {maplibregl.GeoJSONSource} */ (map.getSource('emissions'));
		source.setData({
			type: 'FeatureCollection',
			features: rows.map(({ f, t }) => ({
				type: 'Feature',
				properties: { id: f.id, r: radius(/** @type {number} */ (t), gas), color: SECTOR[f.sector]?.color ?? '#555' },
				geometry: { type: 'Point', coordinates: [f.lon, f.lat] }
			}))
		});
	});
</script>

<fieldset class="gas">
	<legend class="sr-only">Gas</legend>
	{#each Object.entries(GASES) as [id, g] (id)}
		<label class:selected={gas === id}><input type="radio" name="emission-gas" value={id} bind:group={gas} /> {g.label}</label>
	{/each}
</fieldset>

<label class="year">
	<span>Reporting year <b>{year}</b></span>
	<input type="range" min="0" max={YEARS.length - 1} step="1" bind:value={yearIndex} aria-valuetext={year} />
</label>

<div class="key" aria-label="Circle size key">
	{#each keySizes as t (t)}
		<span><i style:width="{2 * radius(t, gas)}px" style:height="{2 * radius(t, gas)}px"></i>{fmt(t)}</span>
	{/each}
</div>
<p class="summary">{rows.length} facilities reported {GASES[gas].label} in {year}: {fmt(total)} in total. Colour shows the sector.</p>

<div class="list-label">Largest emitters</div>
<ol class="top">
	{#each rows.slice(0, 5) as { f, t } (f.id)}
		<li>
			<button type="button" class="row-button" onclick={() => locate(f)}>
				<i class="dot" style:background={SECTOR[f.sector]?.color}></i>
				<span>{f.name}<small>{f.place}</small></span>
				<b>{fmt(/** @type {number} */ (t))}</b>
			</button>
		</li>
	{/each}
</ol>

<p class="note">
	Reported to the Emissieregistratie (Dutch PRTR). NOx is "Stikstofoxiden (als NO2)": NO and NO₂ as NO₂ mass, not ambient NO₂.
	<a href="{resolve('/co2')}?gas={GASES[gas].viewer}&y={year}">Open the 3D plume viewer</a> for modelled plumes per facility.
</p>

<style>
	.gas { display: grid; grid-template-columns: 1fr 1fr; padding: 3px; margin: 0; border: 1px solid var(--line); border-radius: 7px; background: var(--surface-subtle); min-width: 0; }
	.gas label { display: flex; align-items: center; justify-content: center; gap: 6px; min-height: 32px; border-radius: 4px; font-weight: 600; cursor: pointer; }
	.gas label.selected { color: var(--accent); background: var(--surface); box-shadow: 0 1px 3px oklch(25% .01 150 / .12); }
	.gas input { margin: 0; }
	.year { display: block; margin-top: var(--space-4); }
	.year span { display: flex; justify-content: space-between; }
	.year input { width: 100%; }
	.key { display: flex; align-items: flex-end; gap: var(--space-4); margin-top: var(--space-4); font-size: .6875rem; color: var(--muted); font-variant-numeric: tabular-nums; }
	.key span { display: flex; flex-direction: column; align-items: center; gap: 4px; }
	.key i { display: block; border-radius: 50%; border: 1.25px solid var(--muted); background: oklch(46% .02 155 / .12); }
	.summary { margin: var(--space-2) 0 0; font-size: .75rem; color: var(--muted); line-height: 1.5; }
	.list-label { margin-top: var(--space-4); font-size: .75rem; font-weight: 600; }
	.top { list-style: none; margin: var(--space-1) 0 0; padding: 0; }
	.top button {
		display: flex; align-items: center; gap: var(--space-2); width: 100%; min-height: 36px; padding: 4px 6px;
		border: 0; border-radius: 5px; background: transparent; color: var(--ink); text-align: left; font-size: .75rem; cursor: pointer;
	}
	.top button:hover { background: var(--surface-subtle); }
	.top span { display: flex; flex-direction: column; min-width: 0; flex: 1; line-height: 1.3; }
	.top small { color: var(--muted); font-size: .6875rem; }
	.top b { font-variant-numeric: tabular-nums; white-space: nowrap; }
	.dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
	.note { margin: var(--space-3) 0 0; font-size: .6875rem; line-height: 1.5; color: var(--muted); }
	.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
</style>
