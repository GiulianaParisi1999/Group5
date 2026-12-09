// Particles that drift from each stack, drawn as a MapLibre custom layer (WebGL2).
//
// The particles carry no state: each has a stack, a random place in the plume (ξ across,
// ζ up, both standard normal) and a phase. Its position at time t is worked out in the vertex
// shader from the same σy and σz curves as the concentration model (gaussian.js), so the cloud
// of particles has the plume's spread by construction:
//
//   s = distance travelled = (phase · R + t · u · timelapse) mod R
//   across = ξ · σy(s)           up = He + ζ · σz(s), reflected at the ground and the mixing lid
//
// A slow wobble makes it read as moving air. The particle count per stack follows √emission,
// so small stacks stay visible; brightness carries no meaning beyond "this stack emits".

import * as maplibregl from 'maplibre-gl';
import { downwind, effective, mixingHeight } from './gaussian.js';

/** Briggs urban σ = a·x·(1 + b·x)^c, per stability, for σy and σz (see gaussian.js). */
const SIGMA = {
	A: [0.32, 0.0004, -0.5, 0.24, 0.001, 0.5],
	B: [0.32, 0.0004, -0.5, 0.24, 0.001, 0.5],
	C: [0.22, 0.0004, -0.5, 0.2, 0, 0],
	D: [0.16, 0.0004, -0.5, 0.14, 0.0003, -0.5],
	E: [0.11, 0.0004, -0.5, 0.08, 0.0015, -0.5],
	F: [0.11, 0.0004, -0.5, 0.08, 0.0015, -0.5]
};

const VS = /* glsl */ `#version 300 es
precision highp float;
precision highp sampler2D;
in vec4 a_particle;  // stack index, ξ, ζ, phase
in vec2 a_corner;    // x: 0 tail, 1 head; y: −1/+1 side
uniform sampler2D u_src; // per stack, row 0: x, y, He, u; row 1: r, g, b, on
uniform mat4 u_matrix;
uniform vec2 u_viewport;
uniform vec2 u_dir;      // downwind unit vector
uniform float u_time;    // seconds, already multiplied by the time-lapse
uniform float u_range;   // metres a particle travels before it starts again
uniform float u_mix;     // mixing height, m
uniform float u_sy[3];
uniform float u_sz[3];
uniform float u_width;
uniform float u_trail;   // streak length, m
out vec4 v_color;

float sig(float a, float b, float c, float x) { return a * x * pow(1.0 + b * x, c); }

vec3 place(vec4 src, float s, vec4 pt) {
	float sy = sig(u_sy[0], u_sy[1], u_sy[2], s);
	float sz = sig(u_sz[0], u_sz[1], u_sz[2], s);
	float wob = 0.25 * sin(0.0004 * s + pt.w * 40.0 + u_time * 0.002);
	float across = (pt.y + wob) * sy;
	float z = src.z + pt.z * sz;
	z = abs(z);                          // ground reflection
	z = z > u_mix ? 2.0 * u_mix - z : z; // mixing lid
	z = clamp(z, 0.0, u_mix);
	vec2 e = u_dir, n = vec2(-u_dir.y, u_dir.x);
	return vec3(src.xy + e * s + n * across, z);
}

void main() {
	int k = int(a_particle.x);
	vec4 src = texelFetch(u_src, ivec2(k, 0), 0);
	vec4 col = texelFetch(u_src, ivec2(k, 1), 0);
	float s = mod(a_particle.w * u_range + u_time * src.w, u_range);
	vec4 head = u_matrix * vec4(place(src, s, a_particle), 1.0);
	vec4 tail = u_matrix * vec4(place(src, max(s - u_trail, 0.0), a_particle), 1.0);
	vec2 hs = head.xy / head.w * u_viewport * 0.5;
	vec2 ts = tail.xy / tail.w * u_viewport * 0.5;
	vec2 d = hs - ts;
	float len = length(d);
	vec2 dir = len > 1e-3 ? d / len : vec2(1.0, 0.0);
	vec4 pos = mix(tail, head, a_corner.x);
	pos.xy += vec2(-dir.y, dir.x) * a_corner.y * u_width * 0.5 / (u_viewport * 0.5) * pos.w;
	gl_Position = head.w <= 0.0 || col.w < 0.5 ? vec4(2.0, 2.0, 2.0, 1.0) : pos;
	float alpha = 0.8 * smoothstep(0.0, 300.0, s) * (1.0 - smoothstep(0.7 * u_range, u_range, s)) * a_corner.x;
	v_color = vec4(col.rgb * alpha, alpha);
}`;

const FS = /* glsl */ `#version 300 es
precision highp float;
in vec4 v_color;
out vec4 o;
void main() { o = v_color; }`;

/**
 * @typedef {object} PlumeStack
 * @property {number} x local metres east of the origin
 * @property {number} y local metres north
 * @property {number} height stack height, m
 * @property {number} buoyancy Briggs buoyancy flux, m⁴/s³
 * @property {number} q emission of the chosen pollutant, g/s
 * @property {[number, number, number]} color 0–1
 * @property {boolean} visible
 */

export class PlumeParticleLayer {
	/** @param {{ id: string, origin: { lon: number, lat: number } }} o */
	constructor({ id, origin }) {
		this.id = id;
		this.type = /** @type {const} */ ('custom');
		this.renderingMode = /** @type {const} */ ('3d');
		this.origin = origin;
		/** @type {PlumeStack[]} */
		this.stacks = [];
		this.params = { u10: 5, direction: 240, stability: /** @type {import('./gaussian.js').Stability} */ ('D'), count: 60000, timelapse: 120, playing: true, range: 30000, mix: /** @type {number | undefined} */ (undefined) };
		this.time = 0;
		this.dirty = true;
		this.last = 0;
		/** @type {maplibregl.Map | null} */
		this.map = null;
	}

	/** @param {PlumeStack[]} stacks */
	setStacks(stacks) {
		this.stacks = stacks;
		this.dirty = true;
		this.map?.triggerRepaint();
	}

	/** @param {Partial<typeof this.params>} p */
	set(p) {
		if (p.count !== undefined && p.count !== this.params.count) this.dirty = true;
		Object.assign(this.params, p);
		this.map?.triggerRepaint();
	}

	/** @param {maplibregl.Map} map @param {WebGL2RenderingContext} gl */
	onAdd(map, gl) {
		this.map = map;
		this.prog = link(gl, VS, FS);
		this.srcTex = gl.createTexture();
		this.corners = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 1, -1, 0, 1, 1, 1]), gl.STATIC_DRAW);
		this.particles = gl.createBuffer();
		this.vao = gl.createVertexArray();
		gl.bindVertexArray(this.vao);
		const pp = this.prog.program;
		const aCorner = gl.getAttribLocation(pp, 'a_corner');
		gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
		gl.enableVertexAttribArray(aCorner);
		gl.vertexAttribPointer(aCorner, 2, gl.FLOAT, false, 0, 0);
		const aParticle = gl.getAttribLocation(pp, 'a_particle');
		gl.bindBuffer(gl.ARRAY_BUFFER, this.particles);
		gl.enableVertexAttribArray(aParticle);
		gl.vertexAttribPointer(aParticle, 4, gl.FLOAT, false, 0, 0);
		gl.vertexAttribDivisor(aParticle, 1);
		gl.bindVertexArray(null);
	}

	/** @param {maplibregl.Map} _map @param {WebGL2RenderingContext} gl */
	onRemove(_map, gl) {
		gl.deleteBuffer(this.corners ?? null);
		gl.deleteBuffer(this.particles ?? null);
		gl.deleteTexture(this.srcTex ?? null);
		gl.deleteVertexArray(this.vao ?? null);
		gl.deleteProgram(this.prog?.program ?? null);
	}

	/** Particles per stack ∝ √q; ξ and ζ standard normal (Box–Muller). @param {WebGL2RenderingContext} gl */
	allocate(gl) {
		const weights = this.stacks.map((s) => (s.q > 0 ? Math.sqrt(s.q) : 0));
		const total = weights.reduce((a, b) => a + b, 0) || 1;
		const counts = weights.map((w) => (w > 0 ? Math.max(40, Math.round((w / total) * this.params.count)) : 0));
		const n = counts.reduce((a, b) => a + b, 0);
		const data = new Float32Array(n * 4);
		const normal = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
		let o = 0;
		counts.forEach((c, k) => {
			for (let m = 0; m < c; m++, o += 4) {
				data[o] = k;
				data[o + 1] = normal();
				data[o + 2] = normal() * 0.8;
				data[o + 3] = Math.random();
			}
		});
		gl.bindBuffer(gl.ARRAY_BUFFER, this.particles ?? null);
		gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
		this.count = n;
		this.dirty = false;
	}

	/** Effective height and wind per stack, for this weather. @param {WebGL2RenderingContext} gl */
	uploadStacks(gl) {
		const n = Math.max(this.stacks.length, 1);
		const data = new Float32Array(n * 2 * 4);
		const met = { u10: this.params.u10, stability: this.params.stability, mix: this.params.mix };
		this.stacks.forEach((s, k) => {
			const { He, u, above } = effective(s, met);
			data.set([s.x, s.y, He, u], k * 4);
			// A plume above an observed lid does not reach the ground: no particles for it.
			data.set([...s.color, s.visible && s.q > 0 && !above ? 1 : 0], (n + k) * 4);
		});
		gl.bindTexture(gl.TEXTURE_2D, this.srcTex ?? null);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, n, 2, 0, gl.RGBA, gl.FLOAT, data);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
	}

	/** @param {WebGL2RenderingContext} gl @param {any} options */
	render(gl, options) {
		if (!this.prog || !this.stacks.length) return;
		if (this.dirty) this.allocate(gl);
		this.uploadStacks(gl);
		const now = performance.now();
		if (this.params.playing && this.last) this.time += (Math.min(now - this.last, 100) / 1000) * this.params.timelapse;
		this.last = now;

		const p = this.prog;
		gl.useProgram(p.program);
		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_2D, this.srcTex ?? null);
		gl.uniform1i(p.u('u_src'), 0);
		gl.uniformMatrix4fv(p.u('u_matrix'), false, this.localMatrix(options.defaultProjectionData.mainMatrix));
		const canvas = /** @type {HTMLCanvasElement} */ (gl.canvas);
		gl.uniform2f(p.u('u_viewport'), canvas.clientWidth, canvas.clientHeight);
		gl.uniform2f(p.u('u_dir'), ...downwind(this.params.direction));
		// Keep float32 precise: wrap the clock well before it loses metres.
		gl.uniform1f(p.u('u_time'), this.time % 1e6);
		gl.uniform1f(p.u('u_range'), this.params.range);
		gl.uniform1f(p.u('u_mix'), mixingHeight({ stability: this.params.stability, mix: this.params.mix }));
		const sg = SIGMA[this.params.stability];
		gl.uniform1fv(p.u('u_sy'), sg.slice(0, 3));
		gl.uniform1fv(p.u('u_sz'), sg.slice(3));
		gl.uniform1f(p.u('u_width'), 1.4);
		gl.uniform1f(p.u('u_trail'), 250);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.depthMask(false);
		gl.bindVertexArray(this.vao ?? null);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count ?? 0);
		gl.bindVertexArray(null);
		if (this.params.playing) this.map?.triggerRepaint();
	}

	/** Same as the wind particles: local metres → MapLibre's Mercator matrix, in float64. @param {ArrayLike<number>} mvp */
	localMatrix(mvp) {
		const mc = maplibregl.MercatorCoordinate.fromLngLat([this.origin.lon, this.origin.lat], 0);
		const s = mc.meterInMercatorCoordinateUnits();
		const local = [s, 0, 0, 0, 0, -s, 0, 0, 0, 0, s, 0, mc.x, mc.y, 0, 1];
		const out = new Float32Array(16);
		for (let c = 0; c < 4; c++)
			for (let r = 0; r < 4; r++) {
				let sum = 0;
				for (let k = 0; k < 4; k++) sum += mvp[k * 4 + r] * local[c * 4 + k];
				out[c * 4 + r] = sum;
			}
		return out;
	}
}

/** @param {WebGL2RenderingContext} gl @param {string} vs @param {string} fs */
function link(gl, vs, fs) {
	const p = /** @type {WebGLProgram} */ (gl.createProgram());
	for (const [type, src] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]])) {
		const sh = /** @type {WebGLShader} */ (gl.createShader(type));
		gl.shaderSource(sh, src);
		gl.compileShader(sh);
		if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`plume shader: ${gl.getShaderInfoLog(sh)}`);
		gl.attachShader(p, sh);
	}
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`plume program: ${gl.getProgramInfoLog(p)}`);
	/** @type {Map<string, WebGLUniformLocation | null>} */
	const cache = new Map();
	return {
		program: p,
		/** @param {string} name */
		u: (name) => {
			if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name));
			return cache.get(name) ?? null;
		}
	};
}
