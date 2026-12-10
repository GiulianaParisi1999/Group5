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
