// deck.gl's Tile3DLayer, taught what 3D Rotterdam and 3DBAG need (deck.gl 9.4, loaders.gl 4.5).
// (3DBAG's meshopt compression is handled before loading: see glb-meshopt.js.)
//
// 1. Composite tiles (.cmpt). 3D Rotterdam packs several tiles into one, e.g. the trees: one
//    i3dm per tree model. loaders.gl parses them into `content.tiles`, but Tile3DLayer only
//    draws single tiles. We draw every inner model tile as its own sublayer, and leave out
//    inner tiles in formats deck.gl can't draw.
// 2. Instanced trees (i3dm). Each tree comes with its absolute Earth-centred (ECEF) position,
//    and loaders.gl's glTF Y-up → Z-up turn ends up rotating those positions too, which throws
//    the trees off. We place each tree ourselves, in the tile's local east-north-up frame.
// 3. Relative model addresses. The i3dm tiles point to a shared tree model as
//    `../../proto_0.glb`; loaders.gl fetches that as it is, so the browser looks for it on our
//    own server. `fetchRelativeTo` fetches it from next to the tiles instead.
// 4. Height. Some tilesets use heights above the WGS84 ellipsoid; the MapLibre ground is at 0.
//    `zOffset` (metres) moves the models down onto the map.

import { Tile3DLayer } from '@deck.gl/geo-layers';
import { calculateTransformProps } from '@loaders.gl/tiles';
import { Matrix4, Vector3 } from '@math.gl/core';
import { Ellipsoid } from '@math.gl/geospatial';

const MODEL_TILES = new Set(['b3dm', 'i3dm', 'glTF']);
const Y_UP_TO_Z_UP = new Matrix4().rotateX(Math.PI / 2);

/**
 * A fetch that resolves relative addresses against `base`, for loaders.gl's loadOptions.
 * @param {string} base
 */
export function fetchRelativeTo(base) {
	/** @param {string} url @param {RequestInit} [init] */
	return (url, init) => fetch(/^[a-z]+:|^\/\//i.test(url) ? url : new URL(url, base).href, init);
}

/**
 * Re-place an i3dm's instances in the local east-north-up frame at `center` (ECEF).
 * Per-instance orientation (NORMAL_UP / NORMAL_RIGHT) is ignored: the trees stand upright.
 * @param {any} content @param {Vector3} center
 */
function placeInstances(content, center) {
	const toLocal = Ellipsoid.WGS84.eastNorthUpToFixedFrame(center).invert();
	for (const instance of content.instances ?? []) {
		const m = instance.modelMatrix;
		const position = toLocal.transform([m[12], m[13], m[14]]);
		const scale = [new Vector3(m[0], m[1], m[2]).len(), new Vector3(m[4], m[5], m[6]).len(), new Vector3(m[8], m[9], m[10]).len()];
		instance.modelMatrix = new Matrix4().translate(position).scale(scale).multiplyRight(Y_UP_TO_Z_UP);
	}
	content.modelMatrix = new Matrix4(); // positions are local now
	content.cartographicOrigin = Ellipsoid.WGS84.cartesianToCartographic(center, new Vector3());
}

// @ts-ignore: overrides private methods of Tile3DLayer
export class RotterdamTile3DLayer extends Tile3DLayer {
	static layerName = 'RotterdamTile3DLayer';
	static defaultProps = { ...Tile3DLayer.defaultProps, zOffset: 0 };

	/** @param {any} tile */
	_onTileLoad(tile) {
		const content = tile.content;
		const center = new Vector3(tile.boundingVolume.center);
		/** @type {any[]} */
		let parts = [content];
		if (content?.type === 'cmpt') {
			content.tiles = (content.tiles ?? []).filter((/** @type {any} */ t) => MODEL_TILES.has(t.type) && t.gltf);
			for (const inner of content.tiles) calculateTransformProps(tile, inner);
			parts = content.tiles;
		}
		for (const part of parts) {
			if (!part?.cartographicOrigin) continue;
			if (part.type === 'i3dm') placeInstances(part, center);
			const [lon, lat, h] = part.cartographicOrigin;
			// @ts-ignore: zOffset is our own prop
			part.cartographicOrigin = new Vector3(lon, lat, h + this.props.zOffset);
		}
		// @ts-ignore: a private method of Tile3DLayer
		super._onTileLoad(tile);
	}

	/** @param {any} tileHeader @param {any} oldLayer */
	_getSubLayer(tileHeader, oldLayer) {
		if (tileHeader.content?.type !== 'cmpt') {
			// @ts-ignore: a private method of Tile3DLayer
			return super._getSubLayer(tileHeader, oldLayer);
		}
		// One sublayer per inner tile. Object.create keeps `selected` and the other live tile
		// state readable through the prototype; only the content differs.
		return tileHeader.content.tiles.map((/** @type {any} */ inner, /** @type {number} */ i) => {
			const part = Object.create(tileHeader, { content: { value: inner }, id: { value: `${tileHeader.id}-${i}` } });
			// @ts-ignore: a private method of Tile3DLayer
			return this._make3DModelLayer(part);
		});
	}
}
