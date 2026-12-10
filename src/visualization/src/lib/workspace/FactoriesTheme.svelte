<script>
	import { FACTORIES, SECTORS, YEAR, BUFFER_KM, addFactoryPins, filterFactoryPins, locateFactory, setDangerIcons, showFactoryPins } from '#lib/factories.js';

	// Factory pins, shared with the pollutant evaluation: with only the evaluation on, the map shows
	// just the factories over or near an EU threshold, as danger icons.
	// `filter` is shared with EvaluationTheme: { hidden: Set of sector ids, flaggedOnly }.
	let { map, visible, evaluation, filter = $bindable() } = $props();
	let query = $state('');
	let ready = $state(false);

	const count = (/** @type {string} */ id) => FACTORIES.filter((f) => f.sector === id).length;
	const color = Object.fromEntries(SECTORS.map((s) => [s.id, s.color]));
	const matches = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return FACTORIES.filter((f) => !filter.hidden.has(f.sector) && (!(evaluation && filter.flaggedOnly) || f.level) && (!q || f.name.toLowerCase().includes(q) || f.place?.toLowerCase().includes(q)));
	});

	$effect(() => {
		if (!map || ready) return;
		addFactoryPins(map);
		ready = true;
	});
	$effect(() => {
		if (!map || !ready) return;
		showFactoryPins(map, visible || evaluation);
		setDangerIcons(map, evaluation);
		filterFactoryPins(map, visible ? filter.hidden : new Set(), (evaluation && filter.flaggedOnly) || !visible);
	});

	/** @param {string} id */
	function toggleSector(id) {
		const next = new Set(filter.hidden);
		if (next.has(id)) next.delete(id);
		else next.add(id);
		filter.hidden = next;
	}
</script>

<div class="sub-label">Sectors</div>
<div class="checks">
	{#each SECTORS as s (s.id)}
		<label class="check">
			<input type="checkbox" checked={!filter.hidden.has(s.id)} onchange={() => toggleSector(s.id)} />
			<i class="dot" style:background={s.color}></i>
			{s.label} <small>{count(s.id)}</small>
		</label>
	{/each}
</div>

<div class="sub-label">Find a factory <small>{matches.length} of {FACTORIES.length}</small></div>
<input class="search" type="search" placeholder="Name or place" aria-label="Find a factory" bind:value={query} />
<ul class="list">
	{#each matches as f (f.id)}
		<li>
			<button type="button" class="row-button" onclick={() => map && locateFactory(map, f)}>
				<i class="dot" style:background={color[f.sector]}></i>
				<span>{f.name}<small>{f.place}</small></span>
			</button>
		</li>
	{:else}
		<li class="none">No factory matches.</li>
	{/each}
</ul>
<p class="note">
	Rotterdam city and {BUFFER_KM} km around it. Emissieregistratie (Dutch PRTR) facilities reporting emissions (latest year {YEAR}) and named
	production sites from OpenStreetMap. Click a pin or a name for details.
</p>

<style>
	.sub-label { display: flex; align-items: baseline; gap: var(--space-2); margin: var(--space-3) 0 var(--space-1); font-size: .75rem; font-weight: 600; }
	.sub-label:first-child { margin-top: 0; }
	.sub-label small { font-weight: 450; color: var(--muted); font-variant-numeric: tabular-nums; }
	.checks { display: grid; }
	.check { display: flex; align-items: center; gap: var(--space-2); min-height: 26px; font-size: .75rem; cursor: pointer; }
	.check input { margin: 0; }
	.check small { margin-left: auto; color: var(--muted); font-variant-numeric: tabular-nums; }
	.dot { width: 9px; height: 9px; border-radius: 50%; flex-shrink: 0; }
	.search { width: 100%; min-height: 34px; padding: 5px 10px; border: 1px solid var(--line); border-radius: 5px; background: var(--surface); color: var(--ink); font-size: .8125rem; }
	.search::placeholder { color: var(--muted); }
	/* A long result list scrolls on its own, so the other layers stay within reach. */
	.list { list-style: none; margin: var(--space-1) 0 0; padding: 0; max-height: 15rem; overflow-y: auto; overscroll-behavior: contain; }
	.list button {
		display: flex; align-items: center; gap: var(--space-2); width: 100%; min-height: 34px; padding: 4px 6px;
		border: 0; border-radius: 5px; background: transparent; color: var(--ink); text-align: left; font-size: .75rem; line-height: 1.3; cursor: pointer;
	}
	.list button:hover { background: var(--surface-subtle); }
	.list span { display: flex; flex-direction: column; min-width: 0; }
	.list small { color: var(--muted); font-size: .6875rem; }
	.none { font-size: .75rem; color: var(--muted); padding: 6px; }
	.note { margin: var(--space-2) 0 0; font-size: .6875rem; line-height: 1.5; color: var(--muted); }
</style>
