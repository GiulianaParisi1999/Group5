<script>
    import favicon from '#lib/assets/favicon.svg';
    import { resolve } from '$app/paths';
    import { page } from '$app/state';
    import '../app.css';
    let { children } = $props();
</script>
<svelte:head><link rel="icon" href={favicon} /><title>Rotterdam · Wind &amp; air</title></svelte:head>
<div class="app">
    <header class="app-header">
        <a class="identity" href={resolve('/plume')} aria-label="Rotterdam Wind and air home">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M4 10h17a4 4 0 1 0-4-4M4 16h24M4 22h13a4 4 0 1 1-4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>
            <span><strong>Rotterdam</strong><small>Wind &amp; air workspace</small></span>
        </a>
        <nav aria-label="Workspace">
            <a href={resolve('/plume')} aria-current={page.url.pathname.startsWith(resolve('/plume')) ? 'page' : undefined}>Regional plumes</a>
            <a href={resolve('/weather')} aria-current={page.url.pathname.startsWith(resolve('/weather')) ? 'page' : undefined}>Weather</a>
            <a href={resolve('/city')} aria-current={page.url.pathname.startsWith(resolve('/city')) ? 'page' : undefined}>3D city</a>
            <a href={resolve('/co2')} aria-current={page.url.pathname.startsWith(resolve('/co2')) ? 'page' : undefined}>CO₂ / NO₂</a>
            <a href={resolve('/industry')} aria-current={page.url.pathname.startsWith(resolve('/industry')) ? 'page' : undefined}>Industrial areas</a>
            <a href={resolve('/pollutants')} aria-current={page.url.pathname.startsWith(resolve('/pollutants')) ? 'page' : undefined}>Evaluation of pollutants</a>
        </nav>
        <span class="project-label">4TU · GROUP 05</span>
    </header>
    <main>{@render children()}</main>
</div>
<style>
    .app { display: flex; flex-direction: column; height: 100dvh; min-height: 0; }
    .app-header { display: flex; align-items: center; gap: 32px; padding: 0 24px; min-height: 76px; background: var(--surface); border-bottom: 1px solid var(--line); z-index: 20; }
    .identity { display: flex; align-items: center; gap: 12px; color: var(--accent); text-decoration: none; flex-shrink: 0; }
    .identity span { display: flex; flex-direction: column; gap: 2px; }
    .identity strong { font-size: 1.125rem; letter-spacing: -.025em; color: var(--ink); }
    .identity small { font-size: .6875rem; color: var(--muted); }
    nav { display: flex; align-self: stretch; gap: 24px; margin-left: auto; }
    nav a { display: flex; align-items: center; gap: 8px; border-bottom: 2px solid transparent; text-decoration: none; font-size: .8125rem; font-weight: 550; color: var(--muted); white-space: nowrap; }
    nav a:hover { color: var(--ink); }
    nav a[aria-current='page'] { color: var(--accent); border-bottom-color: var(--accent); }
    .project-label { font-size: .625rem; letter-spacing: .1em; color: var(--muted); border-left: 1px solid var(--line); padding-left: 24px; }
    main { flex: 1; min-height: 0; position: relative; }
    @media (max-width: 1024px) { .project-label { display: none; } .app-header { padding: 0 18px; } nav { gap: 18px; } }
    @media (max-width: 620px) { .app-header { flex-wrap: wrap; gap: 0; padding: 14px 16px 0; min-height: 0; } .identity svg { width: 26px; height: 26px; } .identity strong { font-size: 1rem; } .identity small { font-size: .625rem; } nav { width: 100%; margin: 12px 0 0; justify-content: space-between; gap: 8px; } nav a { padding: 12px 0; font-size: .75rem; } }
</style>
