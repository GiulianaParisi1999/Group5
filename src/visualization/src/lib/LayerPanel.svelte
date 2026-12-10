<script>
	import MapPanel from './MapPanel.svelte';
	import { layers } from '#lib/layers.svelte.js';
</script>

<MapPanel title="Map layers" city>
	{#each Object.entries(layers) as [id, layer] (id)}
		<label>
			<input type="checkbox" bind:checked={layer.visible} />
			{layer.label}
		</label>
	{/each}

	<p class="hint">Right-drag or Ctrl-drag to tilt and turn.</p>
</MapPanel>

<style>
	label {
		display: block;
		margin-top: 0.45rem;
		cursor: pointer;
	}
	.hint {
		margin: 0.5rem 0 0;
		color: #666;
		font-size: 0.75rem;
	}
</style>
