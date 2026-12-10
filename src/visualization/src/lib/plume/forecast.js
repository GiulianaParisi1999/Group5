// Forecast mode: the next hours of the Open-Meteo weather forecast in the episode format
// (episode.js), so the smog page runs the same triage on what is coming instead of on 2017.
//
// Open-Meteo (https://open-meteo.com, CC BY 4.0) is fetched in the browser; it needs no key and
// allows cross-origin requests. Stability comes from radiation and cloud as for the KNMI data
// (climate.js `pasquill`), the lid from the forecast boundary-layer height.

import { pasquill } from './climate.js';
import { hourElevation } from './sun.js';

/** Hours of forecast shown. */
export const FORECAST_HOURS = 72;
/** Where the weather is taken: over the city, as the replay's mixing height. */
const POINT = { lat: 51.91, lon: 4.45 };
/** Below this wind (m/s) the direction means little: the hour is flagged calm. */
const CALM = 1;

export const forecastUrl = () =>
	'https://api.open-meteo.com/v1/forecast?' +
	new URLSearchParams({
		latitude: String(POINT.lat),
		longitude: String(POINT.lon),
		hourly:
			'wind_speed_10m,wind_direction_10m,shortwave_radiation,cloud_cover,boundary_layer_height',
		wind_speed_unit: 'ms',
		timezone: 'UTC',
		forecast_hours: String(FORECAST_HOURS),
		past_hours: '0'
	});

/**
 * An Open-Meteo hourly answer as an episode (the shape `unpackEpisode` returns).
 * @param {any} d the parsed answer
 * @param {{ stations: any[] }} replay the replayed episode, for its stations
 * @param {string} [fetched] ISO time of the fetch
 */
export function forecastEpisode(d, replay, fetched = new Date().toISOString()) {
	const h = d?.hourly;
	if (!h?.time?.length) throw new Error('The forecast came back empty');
	let lastDir = 90;
	let lastMix = 300;
	/** @type {import('./episode.js').Hour[]} */
	const hours = h.time.map(
		(/** @type {string} */ t, /** @type {number} */ k) => {
			const speed = h.wind_speed_10m[k];
			const dir = h.wind_direction_10m[k];
			const u10 = Math.max(Number.isFinite(speed) ? speed : 0, 0.5);
			if (Number.isFinite(dir)) lastDir = Math.round(dir) % 360;
			const mix = h.boundary_layer_height?.[k];
			if (Number.isFinite(mix)) lastMix = mix;
			const cover = h.cloud_cover?.[k];
			const octas = Number.isFinite(cover) ? Math.round(cover / 12.5) : null;
			const radiation = h.shortwave_radiation?.[k] ?? 0;
			const iso = t.length === 16 ? `${t}Z` : t;
			// Open-Meteo's radiation is the mean of the hour before the time stamp [from its docs, not
			// re-checked], so the sun is taken in the middle of that hour.
			const elevation = hourElevation(Date.parse(iso) - 3600e3);
			return {
				k,
				t: iso,
				direction: lastDir,
				u10: +u10.toFixed(1),
				stability: pasquill(u10, radiation, octas, elevation),
				mix: Math.round(lastMix),
				calm: !(speed >= CALM)
			};
		}
	);
	return {
		format: 'plume-episode',
		version: 1,
		id: 'forecast',
		forecast: true,
		title: `Forecast, next ${hours.length} hours`,
		fetched,
		hours,
		stations: replay.stations,
		measured: {},
		attribution: [
			{
				name: 'Weather forecast (DWD ICON, ECMWF and others) via Open-Meteo',
				url: 'https://open-meteo.com/en/docs',
				licence: 'CC BY 4.0'
			}
		]
	};
}

/** @param {{ stations: any[] }} replay */
export async function loadForecast(replay) {
	const res = await fetch(forecastUrl());
	if (!res.ok)
		throw new Error(`The forecast could not be fetched (${res.status})`);
	return forecastEpisode(await res.json(), replay);
}
