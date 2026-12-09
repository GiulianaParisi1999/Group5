// The information layers you can switch on and off, shared by every map page.
//
// To add a layer: add an entry here, then teach MapLibreMap.svelte to draw it
// (and to hide it when `visible` is false).

export const layers = $state({
	buildings3d: { label: 'Buildings in 3D (OpenStreetMap heights)', visible: true },
	pilot: { label: 'Afrikaanderplein pilot area', visible: true }
});
