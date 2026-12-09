// 3D Tiles sources for Rotterdam, drawn with deck.gl inside the MapLibre map.
//
// 3D Rotterdam: the municipality's city model, public domain (data.overheid.nl, updated
//   16 Oct 2024). 3D Tiles 1.0. Listed on https://www.rotterdam.nl/werken-leren/3d/
//   - Buildings: the plain LoD2 model (b3dm). Its coarser levels (tiles 14 and 15) are simplified
//     meshes that break up into shards, so `maximumScreenSpaceError: 2` makes the full-detail
//     level-16 tiles load already at district zoom. The textured LoD2 set packs each tile with a
//     Cesium-only vector part (`vctr`) that loaders.gl can't parse, so it isn't used.
//   - Trees: composite tiles of instanced tree models (cmpt of i3dm); see rotterdam-tile3d-layer.js.
// 3DBAG: TU Delft's national building model, release v20250903. 3D Tiles 1.1: glTF with
//   meshopt compression and per-building metadata. https://3dbag.nl
//
// Both servers send `Access-Control-Allow-Origin: *`, so the browser can load them directly.

const ROTTERDAM_3D = 'https://www.3drotterdam.nl/datasource-data';
const BAG_3D = 'https://3dbag.fsn1.your-objectstorage.com/v20250903/cesium3dtiles';

// Heights differ by source. 3D Rotterdam's tiles already put the ground at height 0, as the
// MapLibre ground is. 3DBAG's carry heights above the WGS84 ellipsoid: around Rotterdam the
// geoid (≈ NAP 0) lies roughly 43 m above it, so its models move down about 43 m. Approximate:
// tune by eye, or take the NLGEO geoid model value for the area.
const GEOID_OFFSET_M = -43.2;

const TREES = `${ROTTERDAM_3D}/b9294d5b-79e0-4744-ac88-b61e3e90d5bc`; // Bomen (model)

/**
 * @typedef {object} TileSource
 * @property {string} url the tileset.json
 * @property {string} source credit line
 * @property {string} [relativeTo] base for relative model addresses inside the tiles
 * @property {boolean} [decodeMeshopt] decompress meshopt GLBs ourselves (see glb-meshopt.js)
 * @property {number} [zOffset] metres to move the models up (+) or down (−) onto the map ground
 * @property {number} [maximumScreenSpaceError] how blurry a tile may get, in pixels, before its
 *   finer children load (loaders.gl default: 8). Lower loads detail sooner.
 */

/** @type {Record<string, TileSource>} */
export const TILESETS = {
	rotterdamBuildings: {
		url: `${ROTTERDAM_3D}/8b5d0ded-a222-4e44-bc70-2992bc2192fc/tileset.json`, // Gebouwen (model, LoD2)
		maximumScreenSpaceError: 2,
		source: '3D Rotterdam · Gemeente Rotterdam · public domain'
	},
	rotterdamTrees: {
		url: `${TREES}/tileset.json`,
		// Tiles are at <z>/<x>/<y>.cmpt and point to ../../proto_<n>.glb: the dataset root.
		relativeTo: `${TREES}/z/x/`,
		source: '3D Rotterdam · Gemeente Rotterdam · public domain'
	},
	bagBuildings: {
		url: `${BAG_3D}/lod22/tileset.json`,
		decodeMeshopt: true,
		zOffset: GEOID_OFFSET_M,
		source: '3DBAG v20250903 · TU Delft 3D geoinformation · CC BY 4.0'
	}
};
