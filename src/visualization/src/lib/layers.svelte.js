// The 3D city layers you can switch on and off (workspace/CityTheme.svelte draws them).
//
// To add one: add an entry here, then teach workspace/CityTheme.svelte to draw it
// (and to hide it when `visible` is false). Layers with `tiles` are 3D Tiles (see tiles3d.js).

export const layers = $state({
	rotterdamBuildings: { label: '3D Rotterdam buildings (LoD2)', visible: true, tiles: true },
	rotterdamTrees: { label: '3D Rotterdam trees', visible: true, tiles: true },
	bagBuildings: { label: '3DBAG buildings (LoD2.2)', visible: false, tiles: true },
	buildings3d: { label: 'OpenStreetMap buildings (extruded)', visible: false }
});
