<script>
	import { layers } from '#lib/layers.svelte.js';
	import { PLACES } from '#lib/places.js';

	// Floats over the top-left of the map: where to look, and which layers to show.
	let { place = $bindable() } = $props();
	let open = $state(true);
</script>

<section class="panel">
	<button class="head" onclick={() => (open = !open)} aria-expanded={open}>
		Layers <span>{open ? '▾' : '▸'}</span>
	</button>

	{#if open}
		<div class="places">
			{#each Object.entries(PLACES) as [key, p] (key)}
				<button class:active={place === key} onclick={() => (place = key)}>{p.label}</button>
			{/each}
		</div>

		{#each Object.entries(layers) as [id, layer] (id)}
			<label>
				<input type="checkbox" bind:checked={layer.visible} />
				{layer.label}
			</label>
		{/each}

		<p class="hint">Right-drag or Ctrl-drag to tilt and turn.</p>
	{/if}
</section>

<style>
	.panel {
		position: absolute;
		top: 10px;
		left: 10px;
		z-index: 10;
		min-width: 14rem;
		padding: 0.5rem 0.75rem;
		background: rgba(255, 255, 255, 0.95);
		border-radius: 6px;
		box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25);
		font-size: 0.9rem;
	}
	.head {
		all: unset;
		cursor: pointer;
		display: flex;
		justify-content: space-between;
		width: 100%;
		font-weight: 600;
	}
	.places {
		display: flex;
		gap: 0.25rem;
		margin-top: 0.5rem;
	}
	.places button {
		flex: 1;
		padding: 0.2rem 0.4rem;
		border: 1px solid #17324a;
		border-radius: 4px;
		background: #fff;
		color: #17324a;
		cursor: pointer;
		font-size: 0.8rem;
	}
	.places button.active {
		background: #17324a;
		color: #fff;
	}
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
