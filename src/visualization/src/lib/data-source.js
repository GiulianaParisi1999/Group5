import { writable } from 'svelte/store';

const KEY = 'rotterdam-data-source';
let initial = 'dataset';
try { if (typeof localStorage !== 'undefined' && localStorage.getItem(KEY) === 'live') initial = 'live'; } catch { /* Storage is optional. */ }
export const dataMode = writable(initial);
dataMode.subscribe((mode) => {
    try { if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, mode); } catch { /* Private browsing. */ }
});

/** @param {string | null | undefined} value */
export function observedTime(value) {
    if (!value) return 'Time unavailable';
    const time = new Date(value);
    if (!Number.isFinite(time.getTime())) return 'Time unavailable';
    return new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(time);
}

/** @param {string | null | undefined} value */
export function isStale(value) {
    return !value || !Number.isFinite(Date.parse(value)) || Date.now() - Date.parse(value) > 3 * 3600000;
}
