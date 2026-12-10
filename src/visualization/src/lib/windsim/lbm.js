// A live wind solver on the GPU: lattice Boltzmann (D3Q19, BGK collision with a Smagorinsky
// eddy viscosity, i.e. a coarse LES) on the windsim grid, in WebGL2 fragment shaders.
//
// COARSE AND NOT VALIDATED. 5 m cells resolve streets and blocks but not the flow along walls;
// buildings are staircase bounce-back walls, the ground is a no-slip wall without roughness,
// the inflow is a power-law profile with no turbulence. Use it to see where the wind channels
// and where it's sheltered, not for numbers.
//
// The lattice needs cubic cells, so the solver regroups the dataset's layers into cells as tall
// as they are wide (5 m × 5 m × 5 m for the Afrikaanderwijk grid: 128 × 128 × 12).
//
// The 19 distributions per cell live in five RGBA32F 3D textures (two sets, ping-pong). One
// step renders every z-layer of the next set: each fragment pulls its populations from its
// neighbours (streaming), applies the boundaries and relaxes towards equilibrium (collision).
// A last pass writes the velocity in m/s and the building mask into an RGBA16F 3D texture,
// which the particle layer samples like a precomputed case.
//
// Units: the inflow is u0 (lattice units) at 10 m. The flow at these Reynolds numbers is
// taken as Reynolds-independent, so the field is solved once per direction and scaled to the
// reference speed: 1 lattice unit = refSpeed / u0 m/s.

const C = [
	[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1],
	[1, 1, 0], [-1, -1, 0], [1, -1, 0], [-1, 1, 0], [1, 0, 1], [-1, 0, -1],
	[1, 0, -1], [-1, 0, 1], [0, 1, 1], [0, -1, -1], [0, 1, -1], [0, -1, 1]
];
const W = C.map((c) => {
	const n = Math.abs(c[0]) + Math.abs(c[1]) + Math.abs(c[2]);
	return n === 0 ? 1 / 3 : n === 1 ? 1 / 18 : 1 / 36;
});
const OPP = C.map((c) => C.findIndex((d) => d[0] === -c[0] && d[1] === -c[1] && d[2] === -c[2]));

const glslInts = (/** @type {number[]} */ a) => a.map((x) => String(x)).join(', ');
const glslFloats = (/** @type {number[]} */ a) => a.map((x) => x.toFixed(10)).join(', ');

const VS = /* glsl */ `#version 300 es
void main() {
	// One triangle that covers the viewport.
	vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
	gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

const HEADER = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D u_f0;
uniform sampler3D u_f1;
uniform sampler3D u_f2;
uniform sampler3D u_f3;
uniform sampler3D u_f4;
uniform sampler3D u_mask;
uniform int u_layer;
const ivec3 C[19] = ivec3[19](${C.map((c) => `ivec3(${c.join(', ')})`).join(', ')});
const float W[19] = float[19](${glslFloats(W)});
const int OPP[19] = int[19](${glslInts(OPP)});
float getF(int i, ivec3 p) {
	int s = i / 4;
	vec4 v = s == 0 ? texelFetch(u_f0, p, 0) : s == 1 ? texelFetch(u_f1, p, 0) : s == 2 ? texelFetch(u_f2, p, 0) : s == 3 ? texelFetch(u_f3, p, 0) : texelFetch(u_f4, p, 0);
	return v[i - s * 4];
}
bool solidAt(ivec3 p) { return texelFetch(u_mask, p, 0).r > 0.5; }
float feq(int i, float rho, vec3 u) {
	float cu = dot(vec3(C[i]), u);
	return W[i] * rho * (1.0 + 3.0 * cu + 4.5 * cu * cu - 1.5 * dot(u, u));
}
`;

const STEP_FS = /* glsl */ `${HEADER}
uniform ivec3 u_n;
uniform int u_init;      // 1: set every cell to equilibrium with the inflow profile
uniform vec2 u_dir;      // where the wind blows towards (east, north), unit length
uniform float u_u0;      // inflow speed at 10 m, lattice units
uniform float u_dz;      // metres per layer
uniform float u_tau0;    // relaxation time from the molecular viscosity
uniform float u_cs2;     // Smagorinsky constant, squared
layout(location = 0) out vec4 o0;
layout(location = 1) out vec4 o1;
layout(location = 2) out vec4 o2;
layout(location = 3) out vec4 o3;
layout(location = 4) out vec4 o4;

vec3 inflow(float z) {
	return vec3(u_dir * u_u0 * pow(max(z, 1.0) / 10.0, 0.3), 0.0);
}

void writeOut(float f[19]) {
	o0 = vec4(f[0], f[1], f[2], f[3]);
	o1 = vec4(f[4], f[5], f[6], f[7]);
	o2 = vec4(f[8], f[9], f[10], f[11]);
	o3 = vec4(f[12], f[13], f[14], f[15]);
	o4 = vec4(f[16], f[17], f[18], 0.0);
}

void main() {
	ivec3 p = ivec3(ivec2(gl_FragCoord.xy), u_layer);
	float z = (float(p.z) + 0.5) * u_dz;
	float f[19];
	if (u_init == 1 || solidAt(p)) {
		vec3 u = solidAt(p) ? vec3(0.0) : inflow(z);
		for (int i = 0; i < 19; i++) f[i] = feq(i, 1.0, u);
		writeOut(f);
		return;
	}

	// Streaming (pull) with the boundaries.
	for (int i = 0; i < 19; i++) {
		ivec3 q = p - C[i];
		if (q.z < 0) {
			f[i] = getF(OPP[i], p); // ground: bounce-back
		} else if (q.z >= u_n.z) {
			f[i] = feq(i, 1.0, inflow(z + u_dz)); // top: free stream
		} else if (q.x < 0 || q.y < 0 || q.x >= u_n.x || q.y >= u_n.y) {
			// Far field: whatever enters from outside, on any side, is the undisturbed inflow.
			// On the downwind sides only the few populations moving inwards are set, so the
			// wake can still leave; it keeps the domain from draining or filling up.
			f[i] = feq(i, 1.0, inflow(z));
		} else if (solidAt(q)) {
			f[i] = getF(OPP[i], p); // building wall: bounce-back
		} else {
			f[i] = getF(i, q);
		}
	}

	float rho = 0.0;
	vec3 m = vec3(0.0);
	for (int i = 0; i < 19; i++) {
		rho += f[i];
		m += f[i] * vec3(C[i]);
	}
	vec3 u = m / rho;
	if (!(rho > 0.3 && rho < 3.0) || any(isnan(u)) || length(u) > 0.35) {
		// Blown up locally: reset the cell rather than let it spread.
		for (int i = 0; i < 19; i++) f[i] = feq(i, 1.0, 0.5 * inflow(z));
		writeOut(f);
		return;
	}

	// Collision: BGK with a Smagorinsky eddy viscosity from the non-equilibrium stress.
	float fe[19];
	float pxx = 0.0, pyy = 0.0, pzz = 0.0, pxy = 0.0, pxz = 0.0, pyz = 0.0;
	for (int i = 0; i < 19; i++) {
		fe[i] = feq(i, rho, u);
		float d = f[i] - fe[i];
		vec3 c = vec3(C[i]);
		pxx += c.x * c.x * d; pyy += c.y * c.y * d; pzz += c.z * c.z * d;
		pxy += c.x * c.y * d; pxz += c.x * c.z * d; pyz += c.y * c.z * d;
	}
	float q = sqrt(pxx * pxx + pyy * pyy + pzz * pzz + 2.0 * (pxy * pxy + pxz * pxz + pyz * pyz));
	float tau = 0.5 * (u_tau0 + sqrt(u_tau0 * u_tau0 + 18.0 * 1.41421356 * u_cs2 * q / rho));
	for (int i = 0; i < 19; i++) f[i] += (fe[i] - f[i]) / tau;
	writeOut(f);
}`;

const MACRO_FS = /* glsl */ `${HEADER}
uniform float u_toPhys;  // m/s per lattice unit
out vec4 o;
void main() {
	ivec3 p = ivec3(ivec2(gl_FragCoord.xy), u_layer);
	if (solidAt(p)) {
		o = vec4(0.0, 0.0, 0.0, 1.0);
		return;
	}
	float rho = 0.0;
	vec3 m = vec3(0.0);
	for (int i = 0; i < 19; i++) {
		float fi = getF(i, p);
		rho += fi;
		m += fi * vec3(C[i]);
	}
	o = vec4(m / rho * u_toPhys, 0.0);
}`;

export class LbmSolver {
	/**
	 * @param {object} o
	 * @param {{ nx: number, ny: number, nz: number, dx: number, dz: number }} o.grid the dataset's grid
	 * @param {Uint8Array} o.mask 1 inside buildings, [z][y][x] on the dataset's grid
	 * @param {number} o.refSpeed m/s at 10 m that the output is scaled to
	 */
	constructor({ grid, mask, refSpeed }) {
		// Lattice Boltzmann needs cubic cells: keep the horizontal cells and regroup the layers
		// to the same size (2.5 m layers → 5 m cells). A cell is a building where the dataset
		// layer about 3/4 up the new cell is.
		const nz = Math.max(1, Math.round((grid.nz * grid.dz) / grid.dx));
		const n2 = grid.nx * grid.ny;
		const cubic = new Uint8Array(n2 * nz);
		for (let k = 0; k < nz; k++) {
			const src = Math.min(grid.nz - 1, Math.floor(((k + 0.75) * grid.dx) / grid.dz));
			cubic.set(mask.subarray(src * n2, (src + 1) * n2), k * n2);
		}
		/** the solver's own grid: the dataset's cells horizontally, cubes vertically */
		this.grid = { nx: grid.nx, ny: grid.ny, nz, dx: grid.dx, dz: grid.dx };
		this.mask = cubic;
		this.refSpeed = refSpeed;
		this.u0 = 0.05; // inflow at 10 m, lattice units (Mach ≈ 0.09)
		this.tau0 = 0.5 + 3 * 0.0015; // a small molecular viscosity, for stability
		this.cs = 0.17;
		this.direction = 225;
		this.needsInit = true;
		this.steps = 0;
		this.current = 0;
		/** @type {string | null} */
		this.error = null;
		this.ready = false;
	}

	/** Where the wind comes from, degrees clockwise from north. The flow adapts as it runs. @param {number} deg */
	setDirection(deg) {
		this.direction = deg;
	}

	reset() {
		this.needsInit = true;
		this.steps = 0;
	}

	/** @param {WebGL2RenderingContext} gl */
	init(gl) {
		if (this.ready || this.error) return;
		if (!gl.getExtension('EXT_color_buffer_float')) {
			this.error = 'This browser cannot render to float textures (EXT_color_buffer_float).';
			return;
		}
		if (gl.getParameter(gl.MAX_DRAW_BUFFERS) < 5) {
			this.error = 'This GPU supports fewer than 5 render targets.';
			return;
		}
		const { nx, ny, nz } = this.grid;
		this.stepProg = link(gl, VS, STEP_FS);
		this.macroProg = link(gl, VS, MACRO_FS);

		const tex3d = (/** @type {number} */ internal, /** @type {number} */ format, /** @type {number} */ type, /** @type {number} */ filter, /** @type {ArrayBufferView | null} */ data) => {
			const t = /** @type {WebGLTexture} */ (gl.createTexture());
			gl.bindTexture(gl.TEXTURE_3D, t);
			gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
			gl.texImage3D(gl.TEXTURE_3D, 0, internal, nx, ny, nz, 0, format, type, data);
			for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE]])
				gl.texParameteri(gl.TEXTURE_3D, k, v);
			return t;
		};
		const mask = new Uint8Array(this.mask.length);
		for (let n = 0; n < mask.length; n++) mask[n] = this.mask[n] ? 255 : 0;
		this.maskTex = tex3d(gl.R8, gl.RED, gl.UNSIGNED_BYTE, gl.NEAREST, mask);
		this.fTex = [0, 1].map(() => [0, 1, 2, 3, 4].map(() => tex3d(gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST, null)));
		this.macroTex = tex3d(gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR, null);

		const attachments = [0, 1, 2, 3, 4].map((n) => gl.COLOR_ATTACHMENT0 + n);
		this.stepFbos = this.fTex.map((set) =>
			Array.from({ length: nz }, (_, k) => {
				const fb = /** @type {WebGLFramebuffer} */ (gl.createFramebuffer());
				gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
				set.forEach((t, n) => gl.framebufferTextureLayer(gl.FRAMEBUFFER, attachments[n], t, 0, k));
				gl.drawBuffers(attachments);
				return fb;
			})
		);
		this.macroFbos = Array.from({ length: nz }, (_, k) => {
			const fb = /** @type {WebGLFramebuffer} */ (gl.createFramebuffer());
			gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
			gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.macroTex ?? null, 0, k);
			return fb;
		});
		const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		if (status !== gl.FRAMEBUFFER_COMPLETE) {
			this.error = `Solver framebuffer incomplete (0x${status.toString(16)}).`;
			return;
		}
		this.vao = gl.createVertexArray();
		this.ready = true;
	}

	/**
	 * Runs `steps` time steps and refreshes the velocity texture. Leaves the framebuffer and
	 * viewport as it found them.
	 * @param {WebGL2RenderingContext} gl @param {number} steps
	 * @returns {WebGLTexture | null} RGBA16F 3D: u, v, w in m/s, building mask
	 */
	update(gl, steps) {
		this.init(gl);
		if (!this.ready || !this.stepProg || !this.macroProg) return null;
		const fbo = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		const viewport = gl.getParameter(gl.VIEWPORT);
		const { nx, ny, nz, dz } = this.grid;
		gl.viewport(0, 0, nx, ny);
		gl.disable(gl.BLEND);
		gl.disable(gl.DEPTH_TEST);
		gl.disable(gl.STENCIL_TEST);
		gl.disable(gl.CULL_FACE);
		gl.disable(gl.SCISSOR_TEST);
		gl.depthMask(false);
		gl.colorMask(true, true, true, true);
		gl.bindVertexArray(this.vao ?? null);

		const rad = (this.direction * Math.PI) / 180;
		const sp = this.stepProg;
		gl.useProgram(sp.program);
		this.bindSources(gl, sp, this.current);
		gl.uniform3i(sp.u('u_n'), nx, ny, nz);
		gl.uniform2f(sp.u('u_dir'), -Math.sin(rad), -Math.cos(rad));
		gl.uniform1f(sp.u('u_u0'), this.u0);
		gl.uniform1f(sp.u('u_dz'), dz);
		gl.uniform1f(sp.u('u_tau0'), this.tau0);
		gl.uniform1f(sp.u('u_cs2'), this.cs * this.cs);

		const runs = this.needsInit ? Math.max(steps, 1) : steps;
		for (let s = 0; s < runs; s++) {
			const init = this.needsInit && s === 0;
			gl.uniform1i(sp.u('u_init'), init ? 1 : 0);
			this.bindSources(gl, sp, this.current);
			const next = 1 - this.current;
			for (let k = 0; k < nz; k++) {
				gl.bindFramebuffer(gl.FRAMEBUFFER, /** @type {WebGLFramebuffer[][]} */ (this.stepFbos)[next][k]);
				gl.uniform1i(sp.u('u_layer'), k);
				gl.drawArrays(gl.TRIANGLES, 0, 3);
			}
			this.current = next;
			if (!init) this.steps++;
		}
		this.needsInit = false;

		const mp = this.macroProg;
		gl.useProgram(mp.program);
		this.bindSources(gl, mp, this.current);
		gl.uniform1f(mp.u('u_toPhys'), this.refSpeed / this.u0);
		for (let k = 0; k < nz; k++) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, /** @type {WebGLFramebuffer[]} */ (this.macroFbos)[k]);
			gl.uniform1i(mp.u('u_layer'), k);
			gl.drawArrays(gl.TRIANGLES, 0, 3);
		}

		for (let n = 0; n < 6; n++) {
			gl.activeTexture(gl.TEXTURE0 + n);
			gl.bindTexture(gl.TEXTURE_3D, null);
		}
		gl.activeTexture(gl.TEXTURE0);
		gl.bindVertexArray(null);
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		gl.viewport(viewport[0], viewport[1], viewport[2], viewport[3]);
		return this.macroTex ?? null;
	}

	/** @param {WebGL2RenderingContext} gl @param {Program} prog @param {number} set */
	bindSources(gl, prog, set) {
		const tex = /** @type {WebGLTexture[][]} */ (this.fTex)[set];
		for (let n = 0; n < 5; n++) {
			gl.activeTexture(gl.TEXTURE0 + n);
			gl.bindTexture(gl.TEXTURE_3D, tex[n]);
			gl.uniform1i(prog.u(`u_f${n}`), n);
		}
		gl.activeTexture(gl.TEXTURE5);
		gl.bindTexture(gl.TEXTURE_3D, this.maskTex ?? null);
		gl.uniform1i(prog.u('u_mask'), 5);
	}

	/**
	 * Horizontal wind (m/s at the reference speed) at `height` metres, read back from the GPU.
	 * @param {WebGL2RenderingContext} gl @param {number} height
	 * @returns {{ u: Float32Array, v: Float32Array } | null}
	 */
	readSlice(gl, height) {
		if (!this.ready || !this.macroFbos) return null;
		const { nx, ny, nz, dz } = this.grid;
		const zf = Math.min(Math.max(height / dz - 0.5, 0), nz - 1);
		const k0 = Math.floor(zf);
		const k1 = Math.min(k0 + 1, nz - 1);
		const t = zf - k0;
		const fbo = gl.getParameter(gl.FRAMEBUFFER_BINDING);
		const layers = [k0, k1].map((k) => {
			const px = new Float32Array(nx * ny * 4);
			gl.bindFramebuffer(gl.FRAMEBUFFER, /** @type {WebGLFramebuffer[]} */ (this.macroFbos)[k]);
			gl.readPixels(0, 0, nx, ny, gl.RGBA, gl.FLOAT, px);
			return px;
		});
		gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
		const u = new Float32Array(nx * ny);
		const v = new Float32Array(nx * ny);
		for (let c = 0; c < nx * ny; c++) {
			u[c] = layers[0][c * 4] * (1 - t) + layers[1][c * 4] * t;
			v[c] = layers[0][c * 4 + 1] * (1 - t) + layers[1][c * 4 + 1] * t;
		}
		return { u, v };
	}

	/** @param {WebGL2RenderingContext} gl */
	dispose(gl) {
		for (const set of this.fTex ?? []) for (const t of set) gl.deleteTexture(t);
		for (const set of this.stepFbos ?? []) for (const fb of set) gl.deleteFramebuffer(fb);
		for (const fb of this.macroFbos ?? []) gl.deleteFramebuffer(fb);
		gl.deleteTexture(this.maskTex ?? null);
		gl.deleteTexture(this.macroTex ?? null);
		gl.deleteVertexArray(this.vao ?? null);
		gl.deleteProgram(this.stepProg?.program ?? null);
		gl.deleteProgram(this.macroProg?.program ?? null);
		this.ready = false;
	}
}

/** @typedef {{ program: WebGLProgram, u: (name: string) => WebGLUniformLocation | null }} Program */

/** @param {WebGL2RenderingContext} gl @param {string} vs @param {string} fs @returns {Program} */
function link(gl, vs, fs) {
	const p = /** @type {WebGLProgram} */ (gl.createProgram());
	for (const [type, src] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]])) {
		const sh = /** @type {WebGLShader} */ (gl.createShader(type));
		gl.shaderSource(sh, src);
		gl.compileShader(sh);
		if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`LBM shader: ${gl.getShaderInfoLog(sh)}`);
		gl.attachShader(p, sh);
	}
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`LBM program: ${gl.getProgramInfoLog(p)}`);
	/** @type {Map<string, WebGLUniformLocation | null>} */
	const cache = new Map();
	return {
		program: p,
		u: (name) => {
			if (!cache.has(name)) cache.set(name, gl.getUniformLocation(p, name));
			return cache.get(name) ?? null;
		}
	};
}
