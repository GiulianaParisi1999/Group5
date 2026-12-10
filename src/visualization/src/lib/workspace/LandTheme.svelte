<script>
	import { addIndustryLayers, showIndustry } from '#lib/industry.js';
	import { BUFFER_KM, addZoneOutline, showZoneOutline } from '#lib/factories.js';

	// Industrial land in red (OpenStreetMap landuse=industrial) and the outline of Rotterdam city
	// with the 2 km band around it, the area the factory pins cover.
	let { map, visible } = $props();
	let areas = $state(true);
	let outline = $state(true);
	let ready = $state(false);

	$effect(() => {
		if (!map || ready) return;
		const underLabels = map.getStyle().layers.find((/** @type {any} */ l) => l.type === 'symbol')?.id;
		addIndustryLayers(map, underLabels);
		addZoneOutline(map, underLabels);
		ready = true;
	});
	$effect(() => {
		if (!map || !ready) return;
		showIndustry(map, visible && areas);
		showZoneOutline(map, visible && outline);
	});
</script>

<div class="checks">
	<label class="check"><input type="checkbox" bind:checked={areas} /><i class="swatch"></i> Industrial land</label>
	<label class="check"><input type="checkbox" bind:checked={outline} /><i class="zone"></i> City + {BUFFER_KM} km boundary</label>
</div>
<p class="note">Areas: OpenStreetMap <code>landuse=industrial</code>, including the port and Botlek/Europoort plants. City: CBS districts, port and outlying towns left out. Click an area for its name.</p>

<style>
	.checks { display: grid; gap: 2px; }
	.check { display: flex; align-items: center; gap: var(--space-2); min-height: 30px; cursor: pointer; }
	.check input { margin: 0; }
	.swatch { width: 12px; height: 12px; border-radius: 2px; background: rgba(211, 47, 47, .45); border: 1px solid #d32f2f; flex-shrink: 0; }
	.zone { width: 14px; height: 0; border-top: 2px dashed #17324a; flex-shrink: 0; }
	.note { margin: var(--space-2) 0 0; font-size: .6875rem; line-height: 1.5; color: var(--muted); }
</style>
