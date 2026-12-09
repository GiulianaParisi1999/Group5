<script>
    import { dataMode, observedTime, isStale } from './data-source.js';
    import { fetchDataContext } from './windsim/api.js';

    let { district = 'waalhaven', inventoryYear = null, windOnly = false, ondata = (data) => {} } = $props();
    let context = $state(null);
    let loading = $state(false);
    let error = $state('');
    let revision = $state(0);
    let chemical = $state('NO2');
    const CHEMICALS = { NO2: { label: 'NO₂', field: 'no2_ug_m3' }, PM25: { label: 'PM₂.₅', field: 'pm25_ug_m3' }, PM10: { label: 'PM₁₀', field: 'pm10_ug_m3' } };

    $effect(() => {
        const mode = $dataMode;
        const area = district;
        const refresh = revision;
        let cancelled = false;
        context = null;
        error = '';
        ondata(null);
        if (mode === 'dataset') { loading = false; return; }
        loading = true;
        fetchDataContext(area, 'live', refresh > 0).then((result) => {
            if (cancelled) return;
            context = result;
            ondata(result);
        }).catch(() => {
            if (!cancelled) error = 'Cannot reach the data service. Start the FastAPI backend, then retry, or use Saved datasets.';
        }).finally(() => { if (!cancelled) loading = false; });
        return () => { cancelled = true; };
    });
</script>

<section class="data-source" aria-label="Data source">
    <div class="section-label">Data source</div>
    <fieldset class="source-switch">
        <legend class="sr-only">Choose the data source</legend>
        <label class:selected={$dataMode === 'dataset'}><input type="radio" name="data-mode" value="dataset" bind:group={$dataMode} /><span>Saved datasets</span></label>
        <label class:selected={$dataMode === 'live'}><input type="radio" name="data-mode" value="live" bind:group={$dataMode} /><span>Live APIs</span></label>
    </fieldset>
    {#if $dataMode === 'dataset'}
        <p class="source-note">{windOnly ? 'Start with the preset wind and adjust its direction or speed below.' : `Repeatable scenarios using local files. ${inventoryYear ? `Reported emissions and population: ${inventoryYear}.` : 'Local wind fields are illustrative, with saved 3DBAG buildings.'} No live observations requested.`}</p>
    {:else}
        <div class="source-status" role="status" aria-live="polite">
            <span class="status-dot" class:ready={windOnly ? Boolean(context?.weather) : context?.status === 'ready'}></span>
            <span>{#if windOnly}{loading ? 'Fetching wind forecast…' : context?.weather ? 'Wind forecast loaded' : 'Wind forecast unavailable'}{:else}{loading ? 'Fetching wind and chemical readings…' : error ? 'Service unavailable' : context?.status === 'ready' ? 'API readings loaded' : context?.status === 'partial' ? 'Partial coverage' : 'Providers unavailable'}{/if}</span>
            <button class="text-button" onclick={() => revision++} disabled={loading}>{loading ? 'Loading' : 'Refresh'}</button>
        </div>
        {#if error}<p class="source-error" role="alert">{error}</p>{/if}
        {#if windOnly}
            {#if context && !context.weather}<p class="source-error">Retry or choose Saved datasets to use the preset wind.</p>{/if}
        {:else}
            {#each context?.errors ?? [] as message}<p class="source-error">{message}</p>{/each}
        {/if}
        {#if context?.weather}
            <div class="weather-reading">
                <span>Forecast wind · {isStale(context.weather.current.time) ? 'Older forecast' : 'Current forecast'}</span>
                <strong>{context.weather.current.wind_speed_m_s.toFixed(1)} <small>m/s</small> <span>from {context.weather.current.wind_direction_deg}°</span></strong>
                <small>{observedTime(context.weather.current.time)} (Amsterdam) · HARMONIE, 2 km</small>
            </div>
        {/if}
        {#if !windOnly && context?.air_stations}
            <div class="observations">
                <label class="chemical-select">Measured chemical
                    <select bind:value={chemical}>{#each Object.entries(CHEMICALS) as [id, value]}<option value={id}>{value.label}</option>{/each}</select>
                </label>
                <table>
                    <caption>Luchtmeetnet · {CHEMICALS[chemical].label} in µg/m³</caption>
                    <thead><tr><th scope="col">Station / observation time</th><th scope="col">µg/m³</th></tr></thead>
                    <tbody>{#each context.air_stations.stations as station (station.station_id)}
                        <tr><th scope="row">{station.name}<small>{station[CHEMICALS[chemical].field] == null ? 'No reading' : `${observedTime(station.timestamps?.[chemical])}${isStale(station.timestamps?.[chemical]) ? ' · stale' : ''}`}</small></th>
                            <td>{station[CHEMICALS[chemical].field]?.toFixed(1) ?? '—'}</td></tr>
                    {/each}</tbody>
                </table>
                <p class="source-note">Hourly station observations, separate from the modelled plume. Retrieved {observedTime(context.air_stations.fetched_at_utc)} (Amsterdam).</p>
            </div>
        {/if}
        {#if !windOnly}<p class="source-note">{inventoryYear ? `Industrial emissions remain the ${inventoryYear} reported inventory.` : 'Local industrial emissions remain illustrative scenarios.'} Live wind does not turn model estimates into measurements.</p>{/if}
    {/if}
</section>

<style>
    .data-source { padding: 18px 0; border-bottom: 1px solid var(--line); margin-bottom: 16px; }
    .section-label { font-size: .6875rem; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; margin-bottom: 9px; color: var(--muted); }
    .source-switch { display: grid; grid-template-columns: 1fr 1fr; border: 1px solid var(--line); padding: 3px; margin: 0; border-radius: 7px; background: var(--surface-subtle); }
    .source-switch label { display: flex; align-items: center; justify-content: center; gap: 7px; padding: 9px 5px; cursor: pointer; border-radius: 4px; font-size: .8125rem; font-weight: 600; }
    .source-switch label.selected { color: var(--accent); background: var(--surface); box-shadow: 0 1px 3px oklch(25% .01 150 / .12); }
    .source-switch input { accent-color: var(--accent); margin: 0; }
    .source-note, .source-error { font-size: .75rem; line-height: 1.55; margin: 9px 0 0; color: var(--muted); }
    .source-error { color: var(--warning-ink); background: var(--warning-bg); padding: 9px 11px; border-radius: 5px; }
    .source-status { display: flex; align-items: center; gap: 7px; font-size: .75rem; margin-top: 13px; }
    .status-dot { height: 7px; width: 7px; border-radius: 50%; background: var(--warning-ink); flex-shrink: 0; }
    .status-dot.ready { background: var(--accent); }
    .text-button { margin-left: auto; font-size: .75rem; padding: 6px; border: none; background: transparent; color: var(--accent); text-decoration: underline; cursor: pointer; }
    .text-button:disabled { opacity: .6; cursor: wait; }
    .weather-reading { display: flex; flex-direction: column; gap: 4px; padding: 14px 0; margin-top: 4px; }
    .weather-reading > span, .weather-reading > small { font-size: .6875rem; color: var(--muted); }
    .weather-reading strong { font-size: 1.25rem; font-variant-numeric: tabular-nums; }
    .weather-reading strong small, .weather-reading strong span { font-size: .8125rem; font-weight: 500; }
    .weather-reading strong span { margin-left: 9px; color: var(--muted); }
    .chemical-select { display: flex; justify-content: space-between; align-items: center; font-size: .75rem; font-weight: 600; gap: 12px; }
    select { padding: 5px 10px; border: 1px solid var(--line); border-radius: 4px; font: inherit; background: var(--surface); color: var(--ink); }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: .75rem; }
    caption { text-align: left; padding-bottom: 8px; color: var(--muted); }
    th { text-align: left; font-weight: 500; }
    thead th { font-size: .6875rem; color: var(--muted); }
    th, td { padding: 7px 0; border-bottom: 1px solid var(--line); }
    td, thead th:last-child { text-align: right; font-variant-numeric: tabular-nums; }
    td { font-weight: 700; }
    th small { display: block; font-size: .6875rem; color: var(--muted); margin-top: 3px; }
    .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip: rect(0,0,0,0); white-space: nowrap; }
</style>
