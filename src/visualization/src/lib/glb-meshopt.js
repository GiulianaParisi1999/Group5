// Decompress EXT_meshopt_compression in a GLB before loaders.gl sees it.
//
// 3DBAG's 3D Tiles are meshopt-compressed GLBs. loaders.gl 4.5 decodes the attributes, but the
// triangle indices come out as garbage (values near 2³²): the draw then fails with WebGL
// INVALID_OPERATION and the buildings stay invisible. The official decoder gets them right
// (checked on 3DBAG tile t/4/64/128.glb: 130,134 indices, max 89,722, as the accessor says).
// So we decode every compressed buffer view here and give loaders.gl a plain GLB.

import { MeshoptDecoder } from 'meshoptimizer/decoder';

const GLB_MAGIC = 0x46546c67; // 'glTF'
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const EXT = 'EXT_meshopt_compression';

/** @param {number} n */
const pad4 = (n) => (n + 3) & ~3;

/**
 * @param {ArrayBuffer} glb
 * @returns {Promise<ArrayBuffer>} the same GLB with every meshopt buffer view decoded, or the
 *   input unchanged when it doesn't use the extension
 */
export async function decodeMeshoptGlb(glb) {
	const view = new DataView(glb);
	if (view.getUint32(0, true) !== GLB_MAGIC) return glb;
	const jsonLength = view.getUint32(12, true);
	if (view.getUint32(16, true) !== JSON_CHUNK) return glb;
	const json = JSON.parse(new TextDecoder().decode(new Uint8Array(glb, 20, jsonLength)));
	if (!json.extensionsUsed?.includes(EXT)) return glb;

	let offset = 20 + jsonLength;
	const bin = offset < glb.byteLength && view.getUint32(offset + 4, true) === BIN_CHUNK
		? new Uint8Array(glb, offset + 8, view.getUint32(offset, true))
		: new Uint8Array(0);
	/** @param {number} index the bytes of buffer `index`: only the GLB's own BIN chunk has any */
	const bufferBytes = (index) => (index === 0 && !json.buffers[0].uri ? bin : null);

	await MeshoptDecoder.ready;

	// Lay every buffer view out again, one after the other, in one new buffer.
	/** @type {Uint8Array[]} */
	const parts = [];
	let length = 0;
	for (const bufferView of json.bufferViews ?? []) {
		const meshopt = bufferView.extensions?.[EXT];
		let bytes;
		if (meshopt) {
			const source = bufferBytes(meshopt.buffer);
			if (!source) throw new Error(`meshopt source buffer ${meshopt.buffer} not in the GLB`);
			bytes = new Uint8Array(meshopt.count * meshopt.byteStride);
			MeshoptDecoder.decodeGltfBuffer(
				bytes, meshopt.count, meshopt.byteStride,
				source.subarray(meshopt.byteOffset ?? 0, (meshopt.byteOffset ?? 0) + meshopt.byteLength),
				meshopt.mode, meshopt.filter ?? 'NONE'
			);
			if (meshopt.mode === 'ATTRIBUTES') bufferView.byteStride = meshopt.byteStride;
			delete bufferView.extensions[EXT];
			if (!Object.keys(bufferView.extensions).length) delete bufferView.extensions;
		} else {
			const source = bufferBytes(bufferView.buffer);
			if (!source) throw new Error(`buffer ${bufferView.buffer} not in the GLB`);
			const start = bufferView.byteOffset ?? 0;
			bytes = source.subarray(start, start + bufferView.byteLength);
		}
		bufferView.buffer = 0;
		bufferView.byteOffset = length;
		bufferView.byteLength = bytes.byteLength;
		parts.push(bytes);
		length = pad4(length + bytes.byteLength);
	}
	json.buffers = [{ byteLength: length }];
	json.extensionsUsed = json.extensionsUsed.filter((/** @type {string} */ e) => e !== EXT);
	if (json.extensionsRequired) {
		json.extensionsRequired = json.extensionsRequired.filter((/** @type {string} */ e) => e !== EXT);
		if (!json.extensionsRequired.length) delete json.extensionsRequired;
	}

	// Write the new GLB: header, JSON chunk (space-padded), BIN chunk (zero-padded).
	const jsonBytes = new TextEncoder().encode(JSON.stringify(json));
	const jsonPadded = pad4(jsonBytes.byteLength);
	const total = 12 + 8 + jsonPadded + 8 + length;
	const out = new Uint8Array(total);
	const outView = new DataView(out.buffer);
	outView.setUint32(0, GLB_MAGIC, true);
	outView.setUint32(4, 2, true);
	outView.setUint32(8, total, true);
	outView.setUint32(12, jsonPadded, true);
	outView.setUint32(16, JSON_CHUNK, true);
	out.set(jsonBytes, 20);
	out.fill(0x20, 20 + jsonBytes.byteLength, 20 + jsonPadded);
	offset = 20 + jsonPadded;
	outView.setUint32(offset, length, true);
	outView.setUint32(offset + 4, BIN_CHUNK, true);
	offset += 8;
	let at = 0;
	for (const bytes of parts) {
		out.set(bytes, offset + at);
		at = pad4(at + bytes.byteLength);
	}
	return out.buffer;
}

/**
 * A fetch for loaders.gl that hands over .glb responses with meshopt already decoded.
 * @param {string} url @param {RequestInit} [init]
 */
export async function fetchDecodedGlb(url, init) {
	const response = await fetch(url, init);
	if (!response.ok || !url.split('?')[0].endsWith('.glb')) return response;
	const decoded = await decodeMeshoptGlb(await response.arrayBuffer());
	return new Response(decoded, { status: response.status, headers: { 'content-type': 'model/gltf-binary' } });
}
