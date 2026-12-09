<script>
	import { MediaQuery } from 'svelte/reactivity';

	let { title, eyebrow = '', city = false, children } = $props();
	const bodyId = $props.id();
	const smallViewport = new MediaQuery('(max-width: 700px), (max-height: 640px)');
	/** @type {boolean | undefined} */
	let openOverride = $state();
	let open = $derived(openOverride ?? !smallViewport.current);
	let expanded = $state(false);
</script>

<section class="analysis-panel" class:city class:expanded class:closed={!open} aria-label={title}>
	<div class="panel-header">
		<button type="button" class="head" aria-expanded={open} aria-controls={bodyId} onclick={() => (openOverride = !open)}>
			<span>{#if eyebrow}<small class="eyebrow">{eyebrow}</small>{/if}{title}</span>
			<span aria-hidden="true">{open ? '▾' : '▸'}</span>
		</button>
	</div>
	<div class="panel-sizing" hidden={!open}>
		<button type="button" class="text-button" aria-pressed={expanded} aria-controls={bodyId} onclick={() => (expanded = !expanded)}>Larger panel</button>
	</div>
	<div class="panel-content" id={bodyId} hidden={!open}>
		{@render children()}
	</div>
</section>
