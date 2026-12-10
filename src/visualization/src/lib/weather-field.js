export const TEMPERATURE_PALETTE = [
	[-2.5, '#1765ac'], [-1.25, '#198c9a'], [0, '#394956'], [1.25, '#e58d4b'], [2.5, '#e5543e']
];

/** Pack east/north wind for WeatherLayers GL, with rows running from north to south. */
export function weatherTextures(samples, reference) {
	const key = (lon, lat) => `${lon.toFixed(5)},${lat.toFixed(5)}`;
	const byPosition = new Map(samples.map(sample => [key(sample.lon, sample.lat), sample]));
	const columns = [...new Set(samples.map(sample => sample.lon))].sort((a, b) => a - b);
	const rows = [...new Set(samples.map(sample => sample.lat))].sort((a, b) => b - a);
	const width = columns.length;
	const height = rows.length;
	if (width < 2 || height < 2 || byPosition.size !== width * height) return null;
	const dx = (columns[width - 1] - columns[0]) / (width - 1);
	const dy = (rows[0] - rows[height - 1]) / (height - 1);
	if (columns.some((lon, i) => Math.abs(lon - columns[0] - dx * i) > 1e-5)
		|| rows.some((lat, i) => Math.abs(lat - rows[0] + dy * i) > 1e-5)) return null;
	const data = new Float32Array(width * height * 2);
	const temperatures = new Float32Array(width * height);
	let index = 0;
	for (const lat of rows) {
		for (const lon of columns) {
			const sample = byPosition.get(key(lon, lat));
			const bearing = sample.direction_deg * Math.PI / 180;
			temperatures[index / 2] = sample.temperature_c - reference;
			data[index++] = -sample.speed_m_s * Math.sin(bearing);
			data[index++] = -sample.speed_m_s * Math.cos(bearing);
		}
	}
	return {
		wind: { data, width, height },
		temperature: { data: temperatures, width, height },
		bounds: [columns[0] - dx / 2, rows[height - 1] - dy / 2, columns[width - 1] + dx / 2, rows[0] + dy / 2]
	};
}
