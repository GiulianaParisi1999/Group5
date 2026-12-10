// The layers of the combined map workspace. Each one used to be its own page; now they share one
// map and can be shown together or one at a time. The URL keeps the choice: /?layers=plume,land

/** @typedef {'plume' | 'wind' | 'emissions' | 'land' | 'factories' | 'evaluation' | 'city'} ThemeId */

/** @type {{ id: ThemeId, label: string, hint: string }[]} */
export const THEMES = [
	{ id: 'plume', label: 'Industrial plumes', hint: 'Screening model of reported stacks' },
	{ id: 'wind', label: 'Wind & temperature', hint: 'Wind trails and relative temperature' },
	{ id: 'emissions', label: 'CO₂ / NO₂ emissions', hint: 'Reported per facility, per year' },
	{ id: 'land', label: 'Industrial areas', hint: 'Industrial land, city + 2 km zone' },
	{ id: 'factories', label: 'Factories', hint: 'Plants by sector, searchable' },
	{ id: 'evaluation', label: 'Evaluation of pollutants', hint: 'Factories over the EU threshold' },
	{ id: 'city', label: '3D city', hint: 'Buildings and trees in 3D' }
];

/** @type {ThemeId[]} */
export const DEFAULT_ON = ['plume', 'land'];

/**
 * Which layers are on, from the `layers` URL parameter ("none" for no layer; missing for the default).
 * @param {string | null} param
 * @returns {Record<ThemeId, boolean>}
 */
export function parseLayers(param) {
	const wanted = param == null ? DEFAULT_ON : param.split(',').map((s) => s.trim());
	return /** @type {Record<ThemeId, boolean>} */ (Object.fromEntries(THEMES.map((t) => [t.id, wanted.includes(t.id)])));
}

/** @param {Record<ThemeId, boolean>} on */
export function layersParam(on) {
	return THEMES.filter((t) => on[t.id]).map((t) => t.id).join(',') || 'none';
}

/** Places to jump to. @type {Record<string, { label: string, bounds?: [[number, number], [number, number]], camera?: { center: [number, number], zoom: number, pitch: number, bearing: number } }>} */
export const VIEWS = {
	region: { label: 'Rijnmond', bounds: [[3.98, 51.82], [4.62, 52.0]] },
	west: { label: 'Waalhaven & Pernis', bounds: [[4.33, 51.86], [4.46, 51.91]] },
	north: { label: 'Spaanse Polder', bounds: [[4.4, 51.92], [4.47, 51.945]] },
	east: { label: 'IJsselmonde & Rivium', bounds: [[4.52, 51.87], [4.62, 51.91]] },
	centre: { label: 'City centre in 3D', camera: { center: [4.4777, 51.9205], zoom: 15.3, pitch: 60, bearing: -20 } }
};
