<script>
	// One layer in the workspace panel: a switch, an "Only" button that hides every other layer,
	// and the layer's own filters underneath. The body stays mounted while hidden, so the layer's
	// map logic keeps running (and its settings are kept) when the filters are folded away.
	let { theme, on = $bindable(false), onsolo, initiallyOpen = false, children } = $props();
	const bodyId = $props.id();
	let open = $state(initiallyOpen);

	/** @param {Event & { currentTarget: HTMLInputElement }} e */
	function toggle(e) {
		on = e.currentTarget.checked;
		open = on;
	}
	function solo() {
		onsolo();
		open = true;
	}
</script>

<section class="theme" class:on aria-label={theme.label}>
	<div class="row">
		<label class="switch">
			<input type="checkbox" role="switch" checked={on} onchange={toggle} />
			<span class="text">
				<span class="name"><i class="glyph {theme.id}" aria-hidden="true"></i>{theme.label}</span>
				<small>{theme.hint}</small>
			</span>
		</label>
		<button type="button" class="row-button solo" onclick={solo} title="Show only this layer" aria-label="Show only {theme.label}">Only</button>
		<button type="button" class="row-button expand" class:open={open && on} disabled={!on} aria-expanded={open && on} aria-controls={bodyId} aria-label="{theme.label} settings" onclick={() => (open = !open)}>
			<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="m4 6 4 4 4-4" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" /></svg>
		</button>
	</div>
	<div class="body" id={bodyId} hidden={!(open && on)}>
		{@render children()}
	</div>
</section>

<style>
	.theme { border-top: 1px solid var(--line); }
	.row { display: flex; align-items: center; gap: var(--space-1); padding: var(--space-2) 0; }
	.switch { flex: 1; min-width: 0; display: flex; align-items: center; gap: var(--space-3); cursor: pointer; }
	.switch input {
		appearance: none; flex-shrink: 0; position: relative; width: 32px; height: 18px; margin: 0;
		border-radius: 9px; background: var(--line); transition: background-color 180ms ease-out;
	}
	.switch input::after {
		content: ''; position: absolute; top: 2px; left: 2px; width: 14px; height: 14px; border-radius: 50%;
		background: var(--surface); box-shadow: 0 1px 2px oklch(25% .02 150 / .3); transition: transform 180ms cubic-bezier(.2, .8, .2, 1);
	}
	.switch input:checked { background: var(--accent); }
	.switch input:checked::after { transform: translateX(14px); }
	.switch input:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
	.text { display: flex; flex-direction: column; min-width: 0; }
	.name { display: flex; align-items: center; gap: var(--space-2); font-weight: 600; line-height: 1.3; }
	.text small { font-size: .6875rem; color: var(--muted); line-height: 1.35; padding-left: 20px; }
	.theme:not(.on) .name { color: var(--muted); }
	.row-button {
		flex-shrink: 0; display: grid; place-items: center; min-width: 32px; height: 32px; padding: 0 8px;
		border: 1px solid transparent; border-radius: 6px; background: transparent; color: var(--muted);
		font-size: .6875rem; font-weight: 600; cursor: pointer;
	}
	.row-button:hover:not(:disabled) { color: var(--accent); background: var(--surface-subtle); border-color: var(--line); }
	.row-button:disabled { opacity: .35; cursor: default; }
	.solo { border-color: var(--line); }
	.expand { padding: 0; }
	.expand svg { transition: transform 200ms cubic-bezier(.2, .8, .2, 1); transform: rotate(-90deg); }
	.expand.open svg { transform: none; }
	.body { padding: 0 0 var(--space-4) 44px; }
	@media (pointer: coarse) { .row-button { min-width: 44px; height: 44px; } .body { padding-left: 0; } }

	/* Layer glyphs: shape as well as colour, so the key does not rely on hue alone. */
	.glyph { flex-shrink: 0; display: inline-block; width: 12px; height: 12px; }
	.glyph.plume { border-radius: 2px; background: linear-gradient(to right, #bcaade, #4e3496, #24125c); }
	.glyph.wind { height: 8px; border-top: 2px solid #10686f; border-bottom: 2px solid #10686f; border-radius: 0 6px 6px 0; }
	.glyph.emissions { border-radius: 50%; background: oklch(70% .16 50 / .6); border: 1.5px solid oklch(58% .17 45); }
	.glyph.land { border-radius: 2px; background: rgba(211, 47, 47, .45); border: 1px solid #d32f2f; }
	.glyph.factories { width: 10px; height: 10px; margin: 0 1px; border-radius: 50% 50% 50% 0; transform: rotate(-45deg); background: #17324a; }
	.glyph.evaluation { height: 11px; background: #c62828; clip-path: polygon(50% 0, 100% 100%, 0 100%); }
	.glyph.city { border-radius: 1px; background: linear-gradient(to top, #a99f92 0 60%, transparent 60%) 0 0 / 5px 100% no-repeat, linear-gradient(to top, #7d756c 0 100%, transparent 100%) 6px 0 / 6px 100% no-repeat; }
</style>
