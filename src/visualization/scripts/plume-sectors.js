// Sectors for the regional plume view, with ASSUMED stacks.
//
// Facilities are grouped by their SBI activity code (the Dutch version of NACE) as the
// Emissieregistratie reports it.
//
// Emission registers give a facility's yearly emissions and location, not its stack height or
// flue gas heat. The stack per sector below is a typical order of magnitude for that kind of
// plant, so that tall hot stacks (power plants) loft their plumes and short cold ones (tank
// storage) don't. They are assumptions, shown as such on the page; real stack data per
// facility (from permits) would replace them.
//
// buoyancy: Briggs flux F = g · v · r² · (Ts − Ta) / Ts, m⁴/s³. Rough ranges: large power plant
// 300–1000, refinery or incinerator 50–200, chemical plant 10–100, cold or fugitive release ~0.

/** @type {{ id: string, label: string, color: string, height: number, buoyancy: number, sbi: RegExp }[]} */
export const SECTORS = [
	{ id: 'energy', label: 'Power and heat', color: '#e15759', height: 150, buoyancy: 400, sbi: /^35/ },
	{ id: 'refining', label: 'Refineries', color: '#f28e2b', height: 100, buoyancy: 150, sbi: /^19/ },
	{ id: 'chemicals', label: 'Chemicals and plastics', color: '#b07aa1', height: 50, buoyancy: 40, sbi: /^2[012]/ },
	{ id: 'waste', label: 'Waste and wastewater', color: '#59a14f', height: 60, buoyancy: 60, sbi: /^3[789]/ },
	{ id: 'metals', label: 'Metals and minerals', color: '#4e79a7', height: 40, buoyancy: 15, sbi: /^2[345]/ },
	{ id: 'logistics', label: 'Storage and transport', color: '#76b7b2', height: 15, buoyancy: 0, sbi: /^(4[69]|5[012])/ },
	{ id: 'other', label: 'Other industry', color: '#9c755f', height: 30, buoyancy: 10, sbi: /./ }
];

/**
 * NOx comes from burning fuel. A facility that emits more than this much NOx has a boiler, a
 * furnace or a CHP plant whatever its activity code says (e.g. a bioethanol plant registered
 * under fuel wholesale), so it gets at least the COMBUSTION stack.
 */
export const COMBUSTION_NOX_KG = 20000;
export const COMBUSTION = { height: 40, buoyancy: 30 };

/** @param {string | null | undefined} sbi */
export function sectorFor(sbi) {
	return /** @type {(typeof SECTORS)[number]} */ (SECTORS.find((s) => s.sbi.test(sbi ?? '')));
}
