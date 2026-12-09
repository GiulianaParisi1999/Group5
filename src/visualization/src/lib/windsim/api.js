// FastAPI client helpers for the Rotterdam Wind & Pollution Platform.
// Falls back cleanly to `http://127.0.0.1:8000` when served outside Vite's dev proxy.

/** @param {string} path */
export function apiUrl(path) {
	if (typeof window !== 'undefined' && window.location.port === '5173') {
		return path;
	}
	return `http://127.0.0.1:8000${path}`;
}

/** @param {string} district */
export function datasetBaseUrl(district) {
	return `${apiUrl(`/api/windsim/${encodeURIComponent(district)}`)}/`;
}

/** @param {string} path @param {RequestInit} [init] */
async function getJson(path, init) {
	const res = await fetch(apiUrl(path), init);
	if (!res.ok) {
		const msg = await res.text().catch(() => '');
		throw new Error(`API ${res.status}: ${msg || res.statusText}`);
	}
	return res.json();
}

export function fetchDistricts() {
	return getJson('/api/districts');
}

/** @param {string} district */
export function fetchLiveWeather(district) {
	return getJson(`/api/weather/live?district=${encodeURIComponent(district)}`);
}

/**
 * @param {string} district
 * @param {number} directionDeg
 * @param {number} speedMS
 * @param {'dutch' | 'eu_2030'} standard
 */
export function fetchComplianceAlerts(district, directionDeg, speedMS, standard) {
	const q = new URLSearchParams({
		district,
		direction_deg: String(directionDeg),
		speed_m_s: String(speedMS),
		standard
	});
	return getJson(`/api/compliance/alerts?${q}`);
}

/**
 * @param {{
 *   district: string,
 *   lon: number,
 *   lat: number,
 *   building_height_m: number,
 *   emission_class: 'low' | 'medium' | 'high',
 *   direction_deg: number,
 *   speed_m_s: number,
 *   standard: 'dutch' | 'eu_2030'
 * }} payload
 */
export function postFactorySiting(payload) {
	return getJson('/api/siting/check', {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify(payload)
	});
}

/**
 * @param {string} district
 * @param {number} directionDeg
 * @param {number} speedMS
 * @param {'general' | 'pregnant' | 'respiratory'} group
 */
export function fetchExposureAdvisory(district, directionDeg, speedMS, group) {
	const q = new URLSearchParams({
		district,
		direction_deg: String(directionDeg),
		speed_m_s: String(speedMS),
		group
	});
	return getJson(`/api/exposure/advisory?${q}`);
}
