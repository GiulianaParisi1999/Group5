<script>
	import MapLibreMap from '#lib/MapLibreMap.svelte';
	import LayerPanel from '#lib/LayerPanel.svelte';
	import { layers } from '#lib/layers.svelte.js';

	let place = $state('rotterdam');
</script>

<div class="map-page">
	<MapLibreMap {layers} {place} />
	<LayerPanel bind:place />
</div>

<style>
	.map-page {
		position: relative;
		height: 100%;
	}
</style>
