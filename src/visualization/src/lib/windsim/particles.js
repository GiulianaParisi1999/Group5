// GPU wind particles: a MapLibre custom layer in raw WebGL2.
//
// Each particle is (x, y, z, age) in the grid's local metres. Every frame a transform-feedback
// pass moves all particles through the 3D wind texture on the GPU (second-order Runge-Kutta,
// plus a small random walk) and respawns those that are too old, leave the grid or enter a
// building. A second pass draws each particle as a short screen-space streak along its
// velocity, coloured by wind speed or, for the plume, by concentration.
//
// Two particle sets share the wind textures: `wind` fills the whole grid, `plume` is released
// along a street line. The wind comes either from precomputed cases (a direction between two
// is a weighted mix of the two, an approximation) or, with `live`, from an LbmSolver that
// runs a few time steps before each frame in the same WebGL context (see lbm.js).

import * as maplibregl from 'maplibre-gl';

const STATE_BYTES = 16; // vec4: x, y, z, age

const COMMON = /* glsl */ `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
uniform sampler3D u_fieldA;
uniform sampler3D u_fieldB;
uniform float u_mix;
uniform vec3 u_size;
uniform float u_scale;
uniform float u_maxAge;
vec4 field(vec3 p) {
	vec3 uvw = p / u_size;
	return mix(texture(u_fieldA, uvw), texture(u_fieldB, uvw), u_mix);
}
uint pcg(uint v) {
	uint state = v * 747796405u + 2891336453u;
	uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
	return (word >> 22u) ^ word;
}
float rand(uint a, uint b) { return float(pcg(a ^ pcg(b))) / 4294967295.0; }
float lifeOf(uint id) { return u_maxAge * (0.5 + rand(id, 99u)); }
`;

const UPDATE_VS = /* glsl */ `${COMMON}
in vec4 a_state;
out vec4 v_state;
uniform float u_dt;
uniform uint u_frame;
uniform float u_diffusion;
uniform float u_zMax;
uniform int u_mode;          // 0: anywhere in the grid, 1: along the source line
uniform vec2 u_line[8];
uniform float u_lineCum[8];  // cumulative length, 0..1
uniform int u_lineN;

vec3 spawn(uint id) {
	float r1 = rand(id, u_frame * 4u + 1u);
	float r2 = rand(id, u_frame * 4u + 2u);
	float r3 = rand(id, u_frame * 4u + 3u);
	if (u_mode == 0) return vec3(r1 * u_size.x, r2 * u_size.y, 0.5 + u_zMax * r3 * r3 * r3); // mostly near the ground
	for (int s = 0; s < 7; s++) {
		if (s + 1 >= u_lineN) break;
		if (r1 <= u_lineCum[s + 1]) {
			float t = (r1 - u_lineCum[s]) / max(u_lineCum[s + 1] - u_lineCum[s], 1e-6);
			vec2 a = u_line[s], b = u_line[s + 1];
			vec2 d = normalize(b - a);
			vec2 p = mix(a, b, t) + vec2(-d.y, d.x) * (r2 - 0.5) * 8.0;
			return vec3(p, 0.5 + 2.0 * r3);
		}
	}
	return vec3(u_line[0], 1.0);
}

void main() {
	uint id = uint(gl_VertexID);
	vec3 p = a_state.xyz;
	float age = a_state.w + u_dt;
	vec3 v1 = field(p).xyz * u_scale;
	vec3 v2 = field(p + 0.5 * u_dt * v1).xyz * u_scale;
	vec3 jitter = vec3(rand(id, u_frame * 3u), rand(id, u_frame * 3u + 1u), rand(id, u_frame * 3u + 2u)) * 2.0 - 1.0;
	vec3 np = p + u_dt * v2 + jitter * sqrt(6.0 * u_diffusion * u_dt) * vec3(1.0, 1.0, 0.3);
	np.z = max(np.z, 0.3);
	bool outside = any(lessThan(np.xy, vec2(0.0))) || any(greaterThan(np, u_size));
	if (age > lifeOf(id) || outside || field(np).a > 0.5) {
		np = spawn(id);
		age = 0.0;
	}
	v_state = vec4(np, age);
}
`;

const UPDATE_FS = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
void main() { o = vec4(0.0); }
`;

const DRAW_VS = /* glsl */ `${COMMON}
precision highp sampler2D;
in vec4 a_state;   // per particle
in vec2 a_corner;  // per vertex: x 0 = tail, 1 = head; y -1/+1 = side
out vec4 v_color;
uniform mat4 u_matrix;   // local metres → clip space
uniform vec2 u_viewport; // CSS pixels
uniform float u_trail;   // streak length, in seconds of travel
uniform float u_width;   // pixels
uniform int u_colorBy;   // 0: speed, 1: concentration (precomputed, 2D), 2: age, 3: live 3D concentration
uniform float u_speedMax;
uniform sampler2D u_conc;
uniform vec2 u_concRange;
uniform sampler3D u_conc3; // live: A (regional), B (traffic at the reference speed), µg/m³
uniform vec2 u_concW;      // weights for A and B
uniform int u_isWind;

vec3 ramp(float t) {
	t = clamp(t, 0.0, 1.0);
	vec3 c0 = vec3(0.23, 0.30, 0.75), c1 = vec3(0.16, 0.66, 0.85), c2 = vec3(0.35, 0.80, 0.42),
	     c3 = vec3(0.98, 0.84, 0.25), c4 = vec3(0.90, 0.25, 0.18);
	if (t < 0.25) return mix(c0, c1, t / 0.25);
	if (t < 0.5) return mix(c1, c2, (t - 0.25) / 0.25);
	if (t < 0.75) return mix(c2, c3, (t - 0.5) / 0.25);
	return mix(c3, c4, (t - 0.75) / 0.25);
}
vec3 plumeRamp(float t) {
	t = clamp(t, 0.0, 1.0);
	return mix(mix(vec3(0.95, 0.85, 0.55), vec3(0.85, 0.35, 0.65), min(t * 2.0, 1.0)), vec3(0.35, 0.05, 0.35), max(t * 2.0 - 1.0, 0.0));
}

void main() {
	vec3 p = a_state.xyz;
	float age = a_state.w;
	vec3 vel = field(p).xyz * u_scale;
	vec4 head = u_matrix * vec4(p, 1.0);
	float speed = length(vel);
	vec3 back = speed > 1e-4 ? vel / speed * min(speed * u_trail, 12.0) : vec3(0.0); // at most 12 m long
	vec4 tail = u_matrix * vec4(p - back, 1.0);
	vec2 hs = head.xy / head.w * u_viewport * 0.5;
	vec2 ts = tail.xy / tail.w * u_viewport * 0.5;
	vec2 d = hs - ts;
	float len = length(d);
	vec2 dir = len > 1e-3 ? d / len : vec2(1.0, 0.0);
	vec4 pos = mix(tail, head, a_corner.x);
	pos.xy += vec2(-dir.y, dir.x) * a_corner.y * u_width * 0.5 / (u_viewport * 0.5) * pos.w;
	gl_Position = head.w <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : pos;

	float life = lifeOf(uint(gl_InstanceID));
	float alpha = 0.85 * smoothstep(0.0, 0.6, age) * (1.0 - smoothstep(0.8 * life, life, age)) * a_corner.x;
	vec3 rgb;
	if (u_colorBy == 0) {
		rgb = ramp(length(vel.xy) / u_speedMax);
	} else if (u_colorBy == 2) {
		rgb = plumeRamp(1.0 - age / 60.0);
	} else if (u_colorBy == 3) {
		float c = dot(texture(u_conc3, p / u_size).rg, u_concW);
		float t = clamp(c / u_concRange.y, 0.0, 1.0);
		rgb = plumeRamp(t);
		// Clean air fades out, so the pollution stands out in 3D.
		if (u_isWind == 1) alpha *= mix(0.12, 1.0, smoothstep(0.03, 0.3, t));
	} else {
		float c = texture(u_conc, p.xy / u_size.xy).r;
		rgb = plumeRamp((c - u_concRange.x) / (u_concRange.y - u_concRange.x));
	}
	v_color = vec4(rgb * alpha, alpha);
}
`;

const DRAW_FS = /* glsl */ `#version 300 es
precision highp float;
in vec4 v_color;
out vec4 o;
void main() { o = v_color; }
`;

/** @typedef {{ u: Float32Array, v: Float32Array, conc: { a: Float32Array, b: Float32Array } | null }} Slice */

/**
 * @typedef {object} ParticleSet
 * @property {'wind' | 'plume'} kind
 * @property {number} count
 * @property {boolean} visible
 * @property {WebGLBuffer[]} buffers ping-pong state buffers
 * @property {WebGLVertexArrayObject[]} updateVaos
 * @property {WebGLVertexArrayObject[]} drawVaos
 * @property {WebGLTransformFeedback} tf
 * @property {number} current index of the buffer holding the latest state
 * @property {number} allocated
 */

export class WindParticleLayer {
	/**
	 * @param {object} o
	 * @param {string} o.id
	 * @param {{ lon: number, lat: number }} o.origin south-west corner of the grid
	 * @param {{ nx: number, ny: number, nz: number, dx: number, dy: number, dz: number }} o.grid
	 * @param {[number, number][]} [o.line] plume source line, in local metres
	 */
	constructor({ id, origin, grid, line = [] }) {
		this.id = id;
		this.type = /** @type {const} */ ('custom');
		this.renderingMode = /** @type {const} */ ('3d');
		this.origin = origin;
		this.grid = grid;
		this.size = [grid.nx * grid.dx, grid.ny * grid.dy, grid.nz * grid.dz];
		this.line = line.slice(0, 8);
		/** @type {maplibregl.Map | null} */
		this.map = null;
		/** @type {WebGL2RenderingContext | null} */
		this.gl = null;
		this.params = { speedScale: 1, playing: true, windCount: 60000, plumeCount: 0, mix: 0, trail: 2.5, width: 1.3, live: false, liveSteps: 12, settled: false, pollution: false, concW: [1, 1], liveRange: [0, 40] };
		this.frameMs = 16.7; // smoothed frame interval, for the solver's step budget
		this.steps = 8;
		/** @type {import('./lbm.js').LbmSolver | null} the live solver, set by the page */
		this.solver = null;
		/** @type {((s: Slice | null) => void) | null} */
		this.sliceRequest = null;
		this.sliceHeight = 1.75;
		/** @type {number | undefined} */
		this.mixNow = undefined;
		this.liveNow = false;
		/** @type {Map<string, WebGLTexture>} */
		this.fields = new Map();
		/** @type {[string, string]} */
		this.active = ['', ''];
		/** @type {Float32Array | null} */
		this.pendingConc = null;
		this.concRange = [15, 75];
		this.frame = 0;
		this.last = 0;
		/** @type {Map<string, Float32Array>} */
		this.pendingFields = new Map();
	}

	// ── Data and settings, from the page ──

	/** Add a wind case (u, v, w, mask interleaved per cell). @param {string} id @param {Float32Array} rgba */
	addField(id, rgba) {
		this.pendingFields.set(id, rgba);
		this.map?.triggerRepaint();
	}

	/** Mix two cases: (1 − mix) · a + mix · b. @param {string} a @param {string} b @param {number} mix */
	useFields(a, b, mix) {
		this.active = [a, b];
		this.params.mix = mix;
		this.map?.triggerRepaint();
	}

	/** Concentration at pedestrian level, for colouring the plume. @param {Float32Array} c @param {[number, number]} range */
	setConcentration(c, range) {
		this.pendingConc = c;
		this.concRange = range;
		this.map?.triggerRepaint();
	}

	/** Read the live solver's wind and pollutants at `height` m on the next frame. @param {number} height @param {(s: Slice | null) => void} done */
	requestSlice(height, done) {
		this.sliceHeight = height;
		this.sliceRequest = done;
		this.map?.triggerRepaint();
	}

	/** @param {Partial<typeof this.params>} p */
	set(p) {
		Object.assign(this.params, p);
		this.map?.triggerRepaint();
	}

	// ── MapLibre custom layer ──

	/** @param {maplibregl.Map} map @param {WebGL2RenderingContext} gl */
	onAdd(map, gl) {
		this.map = map;
		this.gl = gl;
		this.update = program(gl, UPDATE_VS, UPDATE_FS, ['v_state']);
		this.draw = program(gl, DRAW_VS, DRAW_FS);
		this.corners = gl.createBuffer();
		gl.bindBuffer(gl.ARRAY_BUFFER, this.corners);
		gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, -1, 0, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
		this.concTex = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, this.concTex);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, 1, 1, 0, gl.RED, gl.FLOAT, new Float32Array([0]));
		setFilter(gl, gl.TEXTURE_2D);
		/** @type {Record<'wind' | 'plume', ParticleSet | null>} */
		this.sets = { wind: null, plume: null };
	}

	/** @param {maplibregl.Map} _map @param {WebGL2RenderingContext} gl */
	onRemove(_map, gl) {
		for (const t of this.fields.values()) gl.deleteTexture(t);
		this.solver?.dispose(gl);
		for (const s of Object.values(this.sets ?? {})) if (s) freeSet(gl, s);
		gl.deleteTexture(this.concTex ?? null);
		gl.deleteBuffer(this.corners ?? null);
		gl.deleteProgram(this.update?.program ?? null);
		gl.deleteProgram(this.draw?.program ?? null);
	}

	/** @param {WebGL2RenderingContext} gl @param {any} options */
	render(gl, options) {
		if (!this.update || !this.draw || !this.sets) return;
		this.upload(gl);
		let a = this.fields.get(this.active[0]);
		let b = this.fields.get(this.active[1]) ?? a;
		let mix = this.params.mix;
		const live = this.params.live && this.solver && !this.solver.error;
		if (live && this.solver) {
			// Step budget: as many solver steps per frame as keep about 60 fps (fewer once the
			// flow has settled, when extra steps only refine it).
			const max = this.params.settled ? 3 : this.params.liveSteps;
			if (this.frameMs > 18) this.steps = Math.max(1, this.steps - 1);
			else if (this.frameMs < 15) this.steps = Math.min(max, this.steps + 1);
			this.steps = Math.min(this.steps, max);
			const tex = this.solver.update(gl, this.params.playing ? this.steps : 0);
			if (tex) {
				a = b = tex;
				mix = 0;
			}
			if (this.sliceRequest) {
				const done = this.sliceRequest;
				this.sliceRequest = null;
				const slice = this.solver.readSlice(gl, this.sliceHeight);
				// The pollutants at the same height, from the solver layer that holds it.
				const k = Math.min(this.solver.grid.nz - 1, Math.floor(this.sliceHeight / this.solver.grid.dz));
				done(slice && { ...slice, conc: this.solver.readConc(gl, k) });
			}
		}
		if (!a || !b) return;
		this.mixNow = mix;
		this.liveNow = Boolean(live);

		const now = performance.now();
		if (this.last) this.frameMs = 0.9 * this.frameMs + 0.1 * Math.min(now - this.last, 100);
		const dt = this.params.playing && this.last ? Math.min((now - this.last) / 1000, 0.05) : 0;
		this.last = now;

		const want = { wind: this.params.windCount, plume: this.params.plumeCount };
		for (const kind of /** @type {const} */ (['wind', 'plume'])) {
			const set = this.sets[kind];
			if (want[kind] > 0 && (!set || set.allocated !== want[kind])) {
				if (set) freeSet(gl, set);
				this.sets[kind] = makeSet(gl, kind, want[kind], this.update.program, this.draw.program, this.corners ?? null);
			} else if (want[kind] === 0 && set) {
				freeSet(gl, set);
				this.sets[kind] = null;
			}
		}

		gl.activeTexture(gl.TEXTURE0);
		gl.bindTexture(gl.TEXTURE_3D, a);
		gl.activeTexture(gl.TEXTURE1);
		gl.bindTexture(gl.TEXTURE_3D, b);
		gl.activeTexture(gl.TEXTURE2);
		gl.bindTexture(gl.TEXTURE_2D, this.concTex ?? null);
		gl.activeTexture(gl.TEXTURE3);
		gl.bindTexture(gl.TEXTURE_3D, (live && this.solver?.concTex) || null);

		// MapLibre 6: mainMatrix takes Web Mercator units (modelViewProjectionMatrix does not).
		const matrix = this.localMatrix(options.defaultProjectionData.mainMatrix);
		const canvas = gl.canvas;
		const viewport = [/** @type {HTMLCanvasElement} */ (canvas).clientWidth, /** @type {HTMLCanvasElement} */ (canvas).clientHeight];

		for (const set of Object.values(this.sets)) {
			if (!set) continue;
			const plume = set.kind === 'plume';
			if (dt > 0) this.step(gl, set, dt, plume);
			if (!set.visible) continue;
			this.drawSet(gl, set, matrix, viewport, plume);
		}
		gl.bindVertexArray(null);
		if (this.params.playing) this.map?.triggerRepaint();
	}

	/** @param {WebGL2RenderingContext} gl */
	upload(gl) {
		for (const [id, rgba] of this.pendingFields) {
			if (this.fields.has(id)) continue;
			const { nx, ny, nz } = this.grid;
			const tex = /** @type {WebGLTexture} */ (gl.createTexture());
			gl.bindTexture(gl.TEXTURE_3D, tex);
			gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
			gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA16F, nx, ny, nz, 0, gl.RGBA, gl.FLOAT, rgba);
			setFilter(gl, gl.TEXTURE_3D);
			this.fields.set(id, tex);
		}
		this.pendingFields.clear();
		if (this.pendingConc) {
			gl.bindTexture(gl.TEXTURE_2D, this.concTex ?? null);
			gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, this.grid.nx, this.grid.ny, 0, gl.RED, gl.FLOAT, this.pendingConc);
			setFilter(gl, gl.TEXTURE_2D);
			this.pendingConc = null;
		}
	}

	/** @param {WebGL2RenderingContext} gl @param {ParticleSet} set @param {number} dt @param {boolean} plume */
	step(gl, set, dt, plume) {
		const prog = /** @type {Program} */ (this.update);
		gl.useProgram(prog.program);
		this.fieldUniforms(gl, prog, plume);
		gl.uniform1f(prog.u('u_dt'), dt);
		gl.uniform1ui(prog.u('u_frame'), ++this.frame);
		gl.uniform1f(prog.u('u_diffusion'), plume ? 1.5 : 0.05);
		gl.uniform1f(prog.u('u_zMax'), Math.min(this.size[2], 35));
		gl.uniform1i(prog.u('u_mode'), plume ? 1 : 0);
		const { pts, cum } = lineUniforms(this.line);
		gl.uniform2fv(prog.u('u_line'), pts);
		gl.uniform1fv(prog.u('u_lineCum'), cum);
		gl.uniform1i(prog.u('u_lineN'), this.line.length);

		const next = 1 - set.current;
		gl.bindVertexArray(set.updateVaos[set.current]);
		gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, set.tf);
		gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, set.buffers[next]);
		gl.enable(gl.RASTERIZER_DISCARD);
		gl.beginTransformFeedback(gl.POINTS);
		gl.drawArrays(gl.POINTS, 0, set.count);
		gl.endTransformFeedback();
		gl.disable(gl.RASTERIZER_DISCARD);
		gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null);
		gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null);
		set.current = next;
	}

	/** @param {WebGL2RenderingContext} gl @param {ParticleSet} set @param {Float32Array} matrix @param {number[]} viewport @param {boolean} plume */
	drawSet(gl, set, matrix, viewport, plume) {
		const prog = /** @type {Program} */ (this.draw);
		gl.useProgram(prog.program);
		this.fieldUniforms(gl, prog, plume);
		gl.uniformMatrix4fv(prog.u('u_matrix'), false, matrix);
		gl.uniform2f(prog.u('u_viewport'), viewport[0], viewport[1]);
		gl.uniform1f(prog.u('u_trail'), plume ? 0.8 : this.params.trail);
		gl.uniform1f(prog.u('u_width'), plume ? 2.2 : this.params.width);
		// The live solver has no concentration yet: colour the plume by age instead.
		const pollution = this.liveNow && this.params.pollution && this.solver?.concTex;
		gl.uniform1i(prog.u('u_colorBy'), pollution ? 3 : plume ? (this.liveNow ? 2 : 1) : 0);
		gl.uniform1i(prog.u('u_isWind'), plume ? 0 : 1);
		gl.uniform1i(prog.u('u_conc3'), 3);
		gl.uniform2f(prog.u('u_concW'), this.params.concW[0], this.params.concW[1]);
		gl.uniform1f(prog.u('u_speedMax'), 10);
		gl.uniform1i(prog.u('u_conc'), 2);
		const range = pollution ? this.params.liveRange : this.concRange;
		gl.uniform2f(prog.u('u_concRange'), range[0], range[1]);

		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LEQUAL);
		gl.depthMask(false);
		gl.bindVertexArray(set.drawVaos[set.current]);
		gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, set.count);
	}

	/** @param {WebGL2RenderingContext} gl @param {Program} prog @param {boolean} plume */
	fieldUniforms(gl, prog, plume) {
		gl.uniform1i(prog.u('u_fieldA'), 0);
		gl.uniform1i(prog.u('u_fieldB'), 1);
		gl.uniform1f(prog.u('u_mix'), this.mixNow ?? this.params.mix);
		gl.uniform3f(prog.u('u_size'), this.size[0], this.size[1], this.size[2]);
		gl.uniform1f(prog.u('u_scale'), this.params.speedScale);
		gl.uniform1f(prog.u('u_maxAge'), plume ? 90 : 25);
	}

	/**
	 * MapLibre's matrix takes Web Mercator units (0..1 across the world); multiply in the grid's
	 * origin and metre scale here, in double precision, so the shader works in small local
	 * numbers and float32 stays exact enough at street zoom.
	 * @param {ArrayLike<number>} mvp
	 */
	localMatrix(mvp) {
		const mc = maplibregl.MercatorCoordinate.fromLngLat([this.origin.lon, this.origin.lat], 0);
		const s = mc.meterInMercatorCoordinateUnits();
		// Column-major: x east → +x, y north → −y (Mercator y grows southwards), z up → +z.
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

// ── WebGL helpers ──

/** @typedef {{ program: WebGLProgram, u: (name: string) => WebGLUniformLocation | null }} Program */

/** @param {WebGL2RenderingContext} gl @param {string} vs @param {string} fs @param {string[]} [varyings] @returns {Program} */
function program(gl, vs, fs, varyings) {
	const p = /** @type {WebGLProgram} */ (gl.createProgram());
	for (const [type, src] of /** @type {[number, string][]} */ ([[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]])) {
		const sh = /** @type {WebGLShader} */ (gl.createShader(type));
		gl.shaderSource(sh, src);
		gl.compileShader(sh);
		if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(`windsim shader: ${gl.getShaderInfoLog(sh)}`);
		gl.attachShader(p, sh);
	}
	if (varyings) gl.transformFeedbackVaryings(p, varyings, gl.INTERLEAVED_ATTRIBS);
	gl.linkProgram(p);
	if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(`windsim program: ${gl.getProgramInfoLog(p)}`);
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

/** @param {WebGL2RenderingContext} gl @param {number} target */
function setFilter(gl, target) {
	gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
	gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
	gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
	gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
	if (target === gl.TEXTURE_3D) gl.texParameteri(target, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE);
}

/**
 * @param {WebGL2RenderingContext} gl @param {'wind' | 'plume'} kind @param {number} count
 * @param {WebGLProgram} updateProg @param {WebGLProgram} drawProg @param {WebGLBuffer | null} corners
 * @returns {ParticleSet}
 */
function makeSet(gl, kind, count, updateProg, drawProg, corners) {
	// Every particle starts old, so the first update spawns it.
	const init = new Float32Array(count * 4);
	for (let n = 0; n < count; n++) init[n * 4 + 3] = 1e6;
	const buffers = [0, 1].map(() => {
		const b = /** @type {WebGLBuffer} */ (gl.createBuffer());
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.bufferData(gl.ARRAY_BUFFER, init, gl.DYNAMIC_COPY);
		return b;
	});
	const updateLoc = gl.getAttribLocation(updateProg, 'a_state');
	const drawLoc = gl.getAttribLocation(drawProg, 'a_state');
	const cornerLoc = gl.getAttribLocation(drawProg, 'a_corner');
	const updateVaos = buffers.map((b) => {
		const vao = /** @type {WebGLVertexArrayObject} */ (gl.createVertexArray());
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.enableVertexAttribArray(updateLoc);
		gl.vertexAttribPointer(updateLoc, 4, gl.FLOAT, false, STATE_BYTES, 0);
		return vao;
	});
	const drawVaos = buffers.map((b) => {
		const vao = /** @type {WebGLVertexArrayObject} */ (gl.createVertexArray());
		gl.bindVertexArray(vao);
		gl.bindBuffer(gl.ARRAY_BUFFER, b);
		gl.enableVertexAttribArray(drawLoc);
		gl.vertexAttribPointer(drawLoc, 4, gl.FLOAT, false, STATE_BYTES, 0);
		gl.vertexAttribDivisor(drawLoc, 1);
		gl.bindBuffer(gl.ARRAY_BUFFER, corners);
		gl.enableVertexAttribArray(cornerLoc);
		gl.vertexAttribPointer(cornerLoc, 2, gl.FLOAT, false, 0, 0);
		return vao;
	});
	gl.bindVertexArray(null);
	gl.bindBuffer(gl.ARRAY_BUFFER, null);
	const tf = /** @type {WebGLTransformFeedback} */ (gl.createTransformFeedback());
	return { kind, count, visible: true, buffers, updateVaos, drawVaos, tf, current: 0, allocated: count };
}

/** @param {WebGL2RenderingContext} gl @param {ParticleSet} set */
function freeSet(gl, set) {
	for (const b of set.buffers) gl.deleteBuffer(b);
	for (const v of [...set.updateVaos, ...set.drawVaos]) gl.deleteVertexArray(v);
	gl.deleteTransformFeedback(set.tf);
}

/** @param {[number, number][]} line */
function lineUniforms(line) {
	const pts = new Float32Array(16);
	const cum = new Float32Array(8);
	let total = 0;
	for (let n = 0; n < line.length; n++) {
		pts[n * 2] = line[n][0];
		pts[n * 2 + 1] = line[n][1];
		if (n > 0) total += Math.hypot(line[n][0] - line[n - 1][0], line[n][1] - line[n - 1][1]);
		cum[n] = total;
	}
	for (let n = 0; n < line.length; n++) cum[n] /= total || 1;
	return { pts, cum };
}
