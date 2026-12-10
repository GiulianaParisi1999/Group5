<script>
	import { DANGER, FLAGGED, locateFactory } from '#lib/factories.js';
	import { RECENT_FROM, SOURCE, THRESHOLDS } from '#lib/thresholds.js';

	// Which factories in Rotterdam city and 2 km around it release more CO2 or NOx to air than the
	// EU threshold. The pins themselves are drawn by FactoriesTheme (shared `filter`).
	let { map, filter = $bindable() } = $props();
</script>

<p class="intro">A danger icon marks factories whose CO₂ or NOx release to air is over (or near) the EU threshold; other factories keep a plain pin when Factories is on.</p>
<div class="legend">
	{#each Object.entries(DANGER) as [level, d] (level)}
		<div><i class="tri" style:--c={d.color}></i> {d.label} <b>{FLAGGED.filter((f) => f.level === level).length}</b></div>
	{/each}
</div>
<ul class="list">
	{#each FLAGGED as f (f.id)}
		<li>
			<button type="button" class="row-button" onclick={() => map && locateFactory(map, f)}>
				<i class="tri" style:--c={DANGER[/** @type {'above' | 'near'} */ (f.level)].color}></i>
				<span>
					{f.name}
					<small>
						{f.readings.map((r) => `${THRESHOLDS[r.gas].label} ${r.ratio.toLocaleString('en-GB', { maximumFractionDigits: 1 })}×`).join(' · ')}
						({f.readings[0].year})
					</small>
				</span>
			</button>
		</li>
	{:else}
		<li class="none">No factory is over or near a threshold.</li>
	{/each}
</ul>
<label class="check"><input type="checkbox" bind:checked={filter.flaggedOnly} /> Show only these factories</label>
<p class="note">
	Threshold for reporting releases to air: CO₂ {THRESHOLDS.co2.tonnes.toLocaleString('en-GB')} t and NOx {THRESHOLDS.nox.tonnes} t a year
	(<a href={SOURCE.url} target="_blank" rel="noreferrer">E-PRTR Annex II</a>). Latest report from {RECENT_FROM} on.
</p>

<style>
	.intro { margin: 0 0 var(--space-2); font-size: .75rem; line-height: 1.5; color: var(--muted); }
	.legend { display: grid; gap: 2px; font-size: .75rem; }
	.legend div { display: flex; align-items: center; gap: var(--space-2); }
	.legend b { margin-left: auto; font-variant-numeric: tabular-nums; }
	.tri { width: 12px; height: 11px; flex-shrink: 0; background: var(--c); clip-path: polygon(50% 0, 100% 100%, 0 100%); }
	.list { list-style: none; margin: var(--space-2) 0; padding: var(--space-1) 0 0; border-top: 1px solid var(--line); }
	.list button {
		display: flex; align-items: center; gap: var(--space-2); width: 100%; min-height: 36px; padding: 4px 6px;
		border: 0; border-radius: 5px; background: transparent; color: var(--ink); text-align: left; font-size: .75rem; line-height: 1.3; cursor: pointer;
	}
	.list button:hover { background: oklch(96% .02 35); }
	.list span { display: flex; flex-direction: column; min-width: 0; }
	.list small { color: var(--muted); font-size: .6875rem; }
	.none { font-size: .75rem; color: var(--muted); padding: 6px; }
	.check { display: flex; align-items: center; gap: var(--space-2); min-height: 28px; font-size: .75rem; cursor: pointer; }
	.check input { margin: 0; }
	.note { margin: var(--space-2) 0 0; font-size: .6875rem; line-height: 1.5; color: var(--muted); }
</style>
