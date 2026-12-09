<script>
	import MapPanel from './MapPanel.svelte';
	import { layers } from '#lib/layers.svelte.js';
	import { PLACES } from '#lib/places.js';

	// Floats over the top-left of the map: where to look, and which layers to show.
	let { place = $bindable() } = $props();
</script>

<MapPanel title="Map layers" city>
	<div class="places">
		{#each Object.entries(PLACES) as [key, p] (key)}
			<button type="button" aria-pressed={place === key} class:active={place === key} onclick={() => (place = key)}>{p.label}</button>
		{/each}
	</div>

	{#each Object.entries(layers) as [id, layer] (id)}
		<label>
			<input type="checkbox" bind:checked={layer.visible} />
			{layer.label}
		</label>
	{/each}

	<p class="hint">Right-drag or Ctrl-drag to tilt and turn.</p>
</MapPanel>

<style>
	.places {
		display: flex;
		flex-wrap: wrap;
		gap: 0.25rem;
		margin-top: 0.5rem;
	}
	.places button { flex: 1 1 auto; }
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
