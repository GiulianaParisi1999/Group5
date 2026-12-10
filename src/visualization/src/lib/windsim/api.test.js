import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fetchDataContext, fetchComplianceAlerts, datasetBaseUrl } from './api.js';

test('data mode is explicit in context and checker requests', async () => {
    const original = globalThis.fetch;
    const paths = [];
    globalThis.fetch = async (url) => { paths.push(String(url)); return { ok: true, json: async () => ({}) }; };
    try {
        await fetchDataContext('pernis', 'dataset');
        await fetchComplianceAlerts('pernis', 225, 5, 'eu_2030', 'dataset');
        assert(paths.every(p => p.includes('mode=dataset')));
    } finally { globalThis.fetch = original; }
});

test('dataset URLs isolate source modes for all binary assets', () => {
    assert.match(datasetBaseUrl('waalhaven', 'dataset'), /\/api\/windsim-data\/dataset\/waalhaven\/$/);
    assert.match(datasetBaseUrl('waalhaven', 'live'), /\/api\/windsim-data\/live\/waalhaven\/$/);
});
