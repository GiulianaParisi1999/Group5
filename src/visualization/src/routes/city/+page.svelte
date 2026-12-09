<script>
	import MapLibreMap from '#lib/MapLibreMap.svelte';
	import LayerPanel from '#lib/LayerPanel.svelte';
	import { layers } from '#lib/layers.svelte.js';
</script>

<div class="map-page">
	<MapLibreMap {layers} />
	<LayerPanel />
</div>

<style>
	.map-page {
		position: relative;
		height: 100%;
	}
</style>
