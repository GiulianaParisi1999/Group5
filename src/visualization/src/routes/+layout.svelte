<script>
    import favicon from '#lib/assets/favicon.svg';
    import { resolve } from '$app/paths';
    import { page } from '$app/state';
    import '../app.css';
    let { children } = $props();

    // Every view is a layer of the one map workspace at /. The only other page is the full 3D
    // CO2 / NO2 plume viewer (/co2), opened from the emissions layer.
    let home = $derived(page.url.pathname === resolve('/'));
</script>
<svelte:head><link rel="icon" href={favicon} /><title>Rotterdam · Wind &amp; air</title></svelte:head>
<div class="app">
    <header class="app-header">
        <a class="identity" href={resolve('/')} aria-label="Rotterdam Wind and air workspace">
            <svg width="28" height="28" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M4 10h17a4 4 0 1 0-4-4M4 16h24M4 22h13a4 4 0 1 1-4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <span><strong>Rotterdam</strong><small>Wind &amp; air workspace</small></span>
        </a>
        {#if !home}
            <a class="back" href={resolve('/')}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M10 3.5 5.5 8l4.5 4.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
                Back to the map
            </a>
        {/if}
        <span class="project-label">4TU · GROUP 05</span>
    </header>
    <main>{@render children()}</main>
</div>
<style>
    .app { display: flex; flex-direction: column; height: 100dvh; min-height: 0; }
    .app-header { display: flex; align-items: center; gap: var(--space-6); padding: 0 var(--space-6); min-height: 52px; background: var(--surface); border-bottom: 1px solid var(--line); z-index: 20; }
    .identity { display: flex; align-items: center; gap: 10px; color: var(--accent); text-decoration: none; flex-shrink: 0; }
    .identity span { display: flex; flex-direction: column; gap: 1px; }
    .identity strong { font-size: 1.0625rem; line-height: 1.2; letter-spacing: -.02em; color: var(--ink); }
    .identity small { font-size: .6875rem; color: var(--muted); }
    .back { display: flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 12px 0 8px; border: 1px solid var(--line); border-radius: 6px; font-size: .8125rem; font-weight: 600; text-decoration: none; color: var(--accent); }
    .back:hover { background: var(--accent-soft); border-color: var(--accent); }
    .project-label { margin-left: auto; flex-shrink: 0; font-size: .625rem; letter-spacing: .1em; color: var(--muted); }
    main { flex: 1; min-height: 0; position: relative; }
    @media (max-width: 620px) {
        .app-header { gap: var(--space-3); padding: 0 var(--space-4); }
        .identity svg { width: 24px; height: 24px; }
        .identity strong { font-size: 1rem; }
        .project-label { display: none; }
        .back { margin-left: auto; }
    }
</style>
