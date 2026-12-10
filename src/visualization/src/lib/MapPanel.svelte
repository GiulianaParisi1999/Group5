<script>
	import { MediaQuery } from 'svelte/reactivity';

	let { title, subtitle = '', city = false, wide = false, children } = $props();
	const bodyId = $props.id();
	const smallViewport = new MediaQuery('(max-width: 700px), (max-height: 640px)');
	/** @type {boolean | undefined} */
	let openOverride = $state();
	let open = $derived(openOverride ?? !smallViewport.current);
	let expanded = $state(false);
</script>

<section class="analysis-panel" class:city class:wide class:expanded class:closed={!open} aria-label={title}>
	<div class="panel-header">
		<button type="button" class="head" aria-expanded={open} aria-controls={bodyId} onclick={() => (openOverride = !open)}>
			<span>{title}{#if subtitle}<small class="subtitle">{subtitle}</small>{/if}</span>
			<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg>
		</button>
		{#if open}
			<button type="button" class="text-button" aria-pressed={expanded} aria-controls={bodyId} aria-label="Larger panel" title="Larger panel" onclick={() => (expanded = !expanded)}>
				<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
					{#if expanded}<path d="M9.5 2.5v4h4M6.5 13.5v-4h-4M9.5 6.5l4.5-4.5M6.5 9.5 2 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />
					{:else}<path d="M10 2h4v4M6 14H2v-4M14 2 9 7M2 14l5-5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" />{/if}
				</svg>
			</button>
		{/if}
	</div>
	<div class="panel-content" id={bodyId} hidden={!open}>
		{@render children()}
	</div>
</section>
