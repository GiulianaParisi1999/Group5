import { toLngLat } from './regional.js';

export const THERMAL_COLORS = { cool: '#11678e', neutral: '#53656b', warm: '#b4411e' };

/** @typedef {{lon: number, lat: number, temperature_c: number, speed_m_s: number, direction_deg: number}} WindSample */

/** Illustrative temperature gradient, driven by the saved scenario wind controls. */
export function savedThermalWind(direction, speed) {
	const samples = [];
	for (let row = 0; row < 4; row++) {
		for (let col = 0; col < 9; col++) {
			samples.push({ lon: 4 + col * .075, lat: 51.84 + row * .04,
				temperature_c: 16 + col + row * .25, speed_m_s: speed, direction_deg: direction });
		}
	}
	return { source: 'Illustrative saved scenario', valid_at: null, expected_samples: samples.length, samples };
}

/** @param {WindSample[]} samples */
export function thermalReference(samples) {
	const temperatures = samples.map(sample => sample.temperature_c).sort((a, b) => a - b);
	const middle = Math.floor(temperatures.length / 2);
	return (temperatures[middle] + temperatures[Math.floor((temperatures.length - 1) / 2)]) / 2;
}

/** @param {WindSample[]} samples */
export function thermalArrows(samples) {
	const reference = thermalReference(samples);
	return {
		type: /** @type {const} */ ('FeatureCollection'),
		features: samples.filter(sample => sample.speed_m_s > 0).map(sample => {
			const angle = (sample.direction_deg + 180) * Math.PI / 180;
			const east = Math.sin(angle);
			const north = Math.cos(angle);
			const length = 900 + Math.min(sample.speed_m_s, 20) * 90;
			const point = (forward, side = 0) => toLngLat(sample, forward * east + side * north, forward * north - side * east);
			const delta = sample.temperature_c - reference;
			const color = delta < -.5 ? THERMAL_COLORS.cool : delta > .5 ? THERMAL_COLORS.warm : THERMAL_COLORS.neutral;
			return {
				type: /** @type {const} */ ('Feature'),
				properties: { color, temperature: sample.temperature_c, speed: sample.speed_m_s, direction: sample.direction_deg },
				geometry: { type: /** @type {const} */ ('MultiLineString'), coordinates: [
					[point(-length / 2), point(length / 2)], [point(length * .22, -280), point(length / 2), point(length * .22, 280)]
				] }
			};
		})
	};
}
