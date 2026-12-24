// Makes finished pictures four times smaller on a phone's graphics card, while one plays and without anybody seeing it: painted surfaces, leaves, signs, skins.
// The card does the work itself, a band of a picture at a time (each 4 x 4 points become two colours and how near each point is to one of them), in the form phones read directly
// (ASTC; a computer's BC7 is there for the checks). Then the small picture is laid beside the large one and compared: only when nobody could tell them apart does it take its place.
import * as THREE from "three";
import { THRIFT } from "./thrift";

type Kind = "astc" | "bc7";
type GL = WebGL2RenderingContext;
/** How much a point may be off, on average (0-255): below what one sees even four times as large. Leaves and rough ground may be off a little more (`loose`). */
const FINE = 6;
const waiting = new Set<THREE.Texture>(), done = new WeakSet<THREE.Texture>();
/** This picture is finished and will never be drawn on again: it may be made smaller. */
export function still<T extends THREE.Texture>(...l: T[]) { if (THRIFT.on) for (const t of l) if (!done.has(t)) { waiting.add(t); t.addEventListener("dispose", () => waiting.delete(t)); } return l[0]; }
/** The same for leaves and rough ground, where nobody finds a point again. */
export function loose(off: number, ...l: THREE.Texture[]) { for (const t of l) t.userData.loose = off; still(...l); }
/** What has been done, for `tools/real/squeeze.mjs`. */
export const SQUEEZED: { size: string; off: number; ok: boolean; name: string; mb: number }[] = [];

// how near a point is to the second colour: 12 steps (three colours) or 6 (with a fourth channel), the numbers ASTC has for them, in their order
const steps = (bits: number, C: number, B: (m: number) => number) => { const l: [number, number][] = []; for (let v = 0; v < 3 << bits; v++) { const m = v & ((1 << bits) - 1), a = m & 1 ? 127 : 0; let t = ((v >> bits) * C + B(m)) ^ a; t = (a & 32) | (t >> 2); l.push([v, t > 32 ? t + 1 : t]); } return l.sort((p, q) => p[1] - q[1]); };
const S12 = steps(2, 23, (m) => (m & 2 ? 69 : 0)), S6 = steps(1, 50, () => 0), list = (n: string, l: number[], t = "int") => `const ${t} ${n}[${l.length}] = ${t}[${l.length}](${l.map((x) => (t === "float" ? (x / 64).toFixed(6) : x)).join(",")});\n`;
const HEAD = `precision highp float; precision highp int; precision highp sampler2D;
uniform sampler2D map; uniform int lod, row; uniform bool curve;
vec4 P[16];
vec4 at(ivec2 p){ vec4 c = texelFetch(map, min(p, textureSize(map, lod) - 1), lod); if (curve) c.rgb = mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)); return c * 255.; }
uvec4 B; int at_ = 0;
void put(int v, int n){ uint u = uint(v) & ((1u << uint(n)) - 1u); int w = at_ >> 5, s = at_ & 31; B[w] |= u << uint(s); if (s + n > 32) B[w + 1] |= u >> uint(32 - s); at_ += n; }
// the line through the 16 points along which they differ most, and where its two ends are
void line(out vec4 a, out vec4 b){ vec4 m = vec4(0.), lo = vec4(1e3), hi = vec4(-1e3); for (int i = 0; i < 16; i++) { m += P[i]; lo = min(lo, P[i]); hi = max(hi, P[i]); } m /= 16.;
  mat4 C = mat4(0.); for (int i = 0; i < 16; i++) { vec4 d = P[i] - m; C += outerProduct(d, d); }
  vec4 x = hi - lo; int k = 0; for (int i = 1; i < 4; i++) if (x[i] > x[k]) k = i; x = C[k]; if (dot(x, x) < 1e-3) { a = b = m; return; }
  for (int i = 0; i < 5; i++) { x = C * x; x /= max(abs(x.x), max(abs(x.y), max(abs(x.z), abs(x.w)))) + 1e-9; } x = normalize(x);
  float l = 1e9, h = -1e9; for (int i = 0; i < 16; i++) { float t = dot(P[i] - m, x); l = min(l, t); h = max(h, t); } a = clamp(m + x * l, 0., 255.); b = clamp(m + x * h, 0., 255.); }
// the two ends that fit best once each point has its step
void fit(inout vec4 a, inout vec4 b, float n){ for (int z = 0; z < 2; z++) { vec4 d = b - a; float q = dot(d, d); if (q < .5) return; float aa = 0., bb = 0., ab = 0.; vec4 A = vec4(0.), F = vec4(0.);
  for (int i = 0; i < 16; i++) { float w = floor(clamp(dot(P[i] - a, d) / q, 0., 1.) * n + .5) / n, v = 1. - w; aa += v * v; bb += w * w; ab += v * w; A += P[i] * v; F += P[i] * w; }
  float det = aa * bb - ab * ab; if (abs(det) < 1e-3) return; a = clamp((A * bb - F * ab) / det, 0., 255.); b = clamp((F * aa - A * ab) / det, 0., 255.); } }
layout(location = 0) out uvec4 o0;
`;
const READ = `ivec2 q = ivec2(gl_FragCoord.xy) * 4 + ivec2(0, row * 4); bool full = true; for (int i = 0; i < 16; i++) { P[i] = at(q + ivec2(i & 3, i >> 2)); if (P[i].a < 254.4) full = false; }
  B = uvec4(0u); vec4 a, b; `;
const BC7 = HEAD + `void ends(vec4 v, out ivec4 q, out int p){ ivec4 q0 = ivec4(clamp(floor(v / 2. + .5), 0., 127.)), q1 = ivec4(clamp(floor((v - 1.) / 2. + .5), 0., 127.)); vec4 e0 = vec4(q0 * 2) - v, e1 = vec4(q1 * 2 + 1) - v; if (dot(e0, e0) < dot(e1, e1)) { q = q0; p = 0; } else { q = q1; p = 1; } }
void main(){ ${READ} line(a, b); fit(a, b, 15.); ivec4 qa, qb; int pa, pb; ends(a, qa, pa); ends(b, qb, pb); vec4 A = vec4(qa * 2 + pa), F = vec4(qb * 2 + pb), d = F - A; float n = max(dot(d, d), 1e-6); int w[16];
  for (int i = 0; i < 16; i++) w[i] = int(clamp(dot(P[i] - A, d) / n, 0., 1.) * 15. + .5); if (w[0] > 7) { ivec4 t = qa; qa = qb; qb = t; int s = pa; pa = pb; pb = s; for (int i = 0; i < 16; i++) w[i] = 15 - w[i]; }
  put(64, 7); for (int c = 0; c < 4; c++) { put(qa[c], 7); put(qb[c], 7); } put(pa, 1); put(pb, 1); put(w[0], 3); for (int i = 1; i < 16; i++) put(w[i], 4); o0 = B; }`;
const ASTC = HEAD + list("V12", S12.map((x) => x[0])) + list("V6", S6.map((x) => x[0])) + list("W12", S12.map((x) => x[1]), "float") + list("W6", S6.map((x) => x[1]), "float") + `uvec4 R; int rt = 0;
void out_(int v, int n){ for (int i = 0; i < n; i++) { if (((v >> i) & 1) == 1) { int b = 127 - rt; R[b >> 5] |= 1u << uint(b & 31); } rt++; } }
// five three-way numbers in eight bits
int five(int a, int b, int c, int d, int e){ int C = c == 2 && b == 2 ? 12 | a : c == 2 ? (b << 4) | (a << 2) | 3 : (c << 4) | (b << 2) | a; return e == 2 && d == 2 ? ((C >> 2) << 5) | 28 | (C & 3) : e == 2 ? (d << 7) | 96 | C : (e << 7) | (d << 5) | C; }
void main(){ ${READ} if (full) for (int i = 0; i < 16; i++) P[i].a = 255.; line(a, b); fit(a, b, full ? 11. : 5.); ivec4 qa = ivec4(a + .5), qb = ivec4(b + .5); if (qa.r + qa.g + qa.b > qb.r + qb.g + qb.b) { ivec4 t = qa; qa = qb; qb = t; }
  vec4 A = vec4(qa), d = vec4(qb) - A; float n = max(dot(d, d), 1e-6); int bits = full ? 2 : 1, v[20]; for (int i = 16; i < 20; i++) v[i] = 0;
  for (int i = 0; i < 16; i++) { float t = clamp(dot(P[i] - A, d) / n, 0., 1.); int g = int(t * (full ? 11. : 5.) + .5); v[i] = full ? V12[g] : V6[g]; }
  put(full ? 0x251 : 0x43, 11); put(0, 2); put(full ? 8 : 12, 4); for (int c = 0; c < (full ? 3 : 4); c++) { put(qa[c], 8); put(qb[c], 8); }
  R = uvec4(0u); int M = (1 << bits) - 1; for (int g = 0; g < 4; g++) { int k = g * 5, T = five(v[k] >> bits, v[k + 1] >> bits, v[k + 2] >> bits, v[k + 3] >> bits, v[k + 4] >> bits);
    out_(v[k] & M, bits); out_(T, 2); if (g == 3) break; out_(v[k + 1] & M, bits); out_(T >> 2, 2); out_(v[k + 2] & M, bits); out_(T >> 4, 1); out_(v[k + 3] & M, bits); out_(T >> 5, 2); out_(v[k + 4] & M, bits); out_(T >> 7, 1); }
  o0 = B | R; }`;
// how far the small picture is from the large one: 16 x 16 fields, the picture itself and the worst of its next two sizes
const LIKE = `precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D map, small; uniform int levels; uniform bool curve; layout(location = 0) out vec4 o0;
vec4 g(vec4 c){ if (curve) c.rgb = mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)); return c * 255.; }
void main(){ float worst = 0., own = 0.; for (int l = 0; l < min(levels, 3); l++) { ivec2 s = textureSize(map, l), f = ivec2(gl_FragCoord.xy); vec4 e = vec4(0.); for (int i = 0; i < 400; i++) { vec2 r = fract(vec2(float(i) * .7548777, float(i) * .5698403) + .13); ivec2 p = min(ivec2((vec2(f) + r) / 16. * vec2(s)), s - 1); vec4 d = g(texelFetch(map, p, l)) - g(texelFetch(small, p, l)); e += d * d; } e /= 400.; float m = max(max(e.r, e.g), max(e.b, e.a)); if (l == 0) own = m; else worst = max(worst, m); } o0 = vec4(min(1., sqrt(own) / 64.), min(1., sqrt(worst) / 64.), 0., 1.); }`;
const program = (gl: GL, frag: string) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, "void main(){ gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }"], [gl.FRAGMENT_SHADER, frag]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, "#version 300 es\n" + s); gl.compileShader(h); gl.attachShader(p, h); gl.deleteShader(h); } gl.linkProgram(p); return p; };

interface Job { t: THREE.Texture; old: WebGLTexture; w: number; h: number; levels: number; srgb: boolean; lod: number; row: number; buf: WebGLBuffer; at: number[]; bytes: number; fence: WebGLSync | null; small: WebGLTexture | null; step: 0 | 1 | 2 | 3; view?: WebGLBuffer }
export class Squeezer {
  /** Blocks (4 x 4 points) worked out in one go. */
  pace = 24576; private job: Job | null = null; private enc?: WebGLProgram; private like?: WebGLProgram; private grid: WebGLTexture | null = null; private fb: WebGLFramebuffer | null = null; private eye: WebGLTexture | null = null; private vao: WebGLVertexArrayObject | null = null; private idle = 0;
  private kind: Kind | null; private gl: GL;
  constructor(private r: THREE.WebGLRenderer, want?: Kind) { const gl = (this.gl = r.getContext() as GL), a = !!gl.getExtension("WEBGL_compressed_texture_astc"), b = !!gl.getExtension("EXT_texture_compression_bptc"); this.kind = want ? want : a ? "astc" : b ? "bc7" : null; }
  /** One small step, between two pictures of the game. Says whether there is anything left to do. */
  tick(): boolean {
    if (!this.kind) { waiting.clear(); return false; } const J = this.job ?? this.next(); if (!J) { if (this.fb && ++this.idle > 120) this.rest(); return waiting.size > 0; }
    this.idle = 0; const gl = this.gl; if (gl.isContextLost()) { this.job = null; return false; }
    if (J.fence) { const s = gl.clientWaitSync(J.fence, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return true; gl.deleteSync(J.fence); J.fence = null; if (s === gl.WAIT_FAILED) { this.end(false, 99); return true; } }
    try { if (J.step === 0) this.encode(J); else if (J.step === 1) this.lay(J); else if (J.step === 2) this.compare(J); else this.judge(J); } finally { this.clean(); } return true;
  }
  private next(): Job | null {
    const gl = this.gl, P = this.r.properties as unknown as { has(o: object): boolean; get(o: object): { __webglTexture?: WebGLTexture; __version?: number } };
    // (the largest first)
    const l = [...waiting].filter((t) => { const p = P.has(t) ? P.get(t) : null; if (t.isRenderTargetTexture && !p) waiting.delete(t); return p?.__webglTexture && (t.isRenderTargetTexture || p.__version === t.version); }), big = (t: THREE.Texture) => { const s = this.size(t, t.image as { width: number; height: number }); return s ? s.w * s.h : 0; }; l.sort((a, b) => big(b) - big(a));
    for (const t of l) {
      const old = P.get(t).__webglTexture!; waiting.delete(t);
      const im = t.image as { width: number; height: number }, srgb = t.colorSpace === THREE.SRGBColorSpace; // (a drawn sheet's canvas is gone by now: the card is asked how large the picture is)
      const s = this.size(t, im); if (!s || t.format !== THREE.RGBAFormat || t.type !== THREE.UnsignedByteType || s.w * s.h < 16384 || s.w > 2048 || s.h > 2048 || (this.kind === "bc7" && (s.w % 4 || s.h % 4))) { this.clean(); continue; }
      const at: number[] = []; let bytes = 0; for (let l = 0; l < s.levels; l++) { at.push(bytes); bytes += Math.ceil(Math.max(1, s.w >> l) / 4) * Math.ceil(Math.max(1, s.h >> l) / 4) * 16; }
      const buf = gl.createBuffer()!; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_COPY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.clean();
      return (this.job = { t, old, w: s.w, h: s.h, levels: s.levels, srgb, lod: 0, row: 0, buf, at, bytes, fence: null, small: null, step: 0 });
    }
    return null;
  }
  private size(t: THREE.Texture, im: { width: number; height: number }) {
    const w = (t.userData.w as number) ?? im?.width, h = (t.userData.h as number) ?? im?.height; if (!w || !h || w < 4 || h < 4 || t.mipmaps?.length) return null;
    const mips = t.generateMipmaps || (t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter); return { w, h, levels: mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1 };
  }
  private bind(u: number, x: WebGLTexture | null) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, x); }
  /** A plain drawing over the whole target, nothing else switched on. */
  private plain(p: WebGLProgram, target: WebGLTexture, w: number, h: number) {
    const gl = this.gl; this.fb ??= gl.createFramebuffer(); this.vao ??= gl.createVertexArray(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    for (const c of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL]) gl.disable(c); gl.colorMask(true, true, true, true); gl.viewport(0, 0, w, h); gl.bindVertexArray(this.vao); gl.useProgram(p); return (n: string) => gl.getUniformLocation(p, n);
  }
  private encode(J: Job) {
    const gl = this.gl; this.enc ??= program(gl, this.kind === "astc" ? ASTC : BC7); if (!this.grid) { this.grid = gl.createTexture(); this.bind(1, this.grid); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, 512, 512); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); this.bind(1, null); }
    let left = this.pace; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, J.buf);
    while (left > 0 && J.lod < J.levels) { const bw = Math.ceil(Math.max(1, J.w >> J.lod) / 4), bh = Math.ceil(Math.max(1, J.h >> J.lod) / 4), n = Math.min(bh - J.row, Math.max(1, Math.floor(left / bw))), u = this.plain(this.enc, this.grid, bw, n); this.bind(0, J.old);
      gl.uniform1i(u("map"), 0); gl.uniform1i(u("lod"), J.lod); gl.uniform1i(u("row"), J.row); gl.uniform1i(u("curve"), J.srgb ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, bw, n, gl.RGBA_INTEGER, gl.UNSIGNED_INT, J.at[J.lod] + J.row * bw * 16); left -= bw * n; J.row += n; if (J.row >= bh) { J.row = 0; J.lod++; } }
    if (J.lod >= J.levels) { J.step = 1; this.wait(J); }
  }
  private wait(J: Job) { const gl = this.gl; J.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
  /** The small picture, looked at in the same way as the large one. */
  private lay(J: Job) {
    const gl = this.gl, f = this.kind === "astc" ? (J.srgb ? 0x93d0 : 0x93b0) : J.srgb ? 0x8e8d : 0x8e8c, x = gl.createTexture()!, aniso = gl.getExtension("EXT_texture_filter_anisotropic"), keep = [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T], T = gl.TEXTURE_2D; this.bind(0, J.old);
    const was = keep.map((k) => gl.getTexParameter(T, k) as number), an = aniso ? (gl.getTexParameter(T, aniso.TEXTURE_MAX_ANISOTROPY_EXT) as number) : 1; while (gl.getError() !== gl.NO_ERROR); this.bind(0, x); gl.texStorage2D(T, J.levels, f, J.w, J.h); keep.forEach((k, i) => gl.texParameteri(T, k, was[i])); if (aniso && an > 1) gl.texParameterf(T, aniso.TEXTURE_MAX_ANISOTROPY_EXT, an);
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, J.buf); for (let l = 0; l < J.levels; l++) { const w = Math.max(1, J.w >> l), h = Math.max(1, J.h >> l); gl.compressedTexSubImage2D(T, l, 0, 0, w, h, f, Math.ceil(w / 4) * Math.ceil(h / 4) * 16, J.at[l]); }
    gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); J.small = x; if (gl.getError() !== gl.NO_ERROR) { this.end(false, 98); return; } J.step = 2; this.wait(J);
  }
  private compare(J: Job) {
    const gl = this.gl; this.like ??= program(gl, LIKE); if (!this.eye) { this.eye = gl.createTexture(); this.bind(2, this.eye); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 16, 16); this.bind(2, null); }
    const u = this.plain(this.like, this.eye, 16, 16); this.bind(0, J.old); this.bind(1, J.small); gl.uniform1i(u("map"), 0); gl.uniform1i(u("small"), 1); gl.uniform1i(u("levels"), J.levels); gl.uniform1i(u("curve"), J.srgb ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    J.view = gl.createBuffer()!; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, J.view); gl.bufferData(gl.PIXEL_PACK_BUFFER, 1024, gl.STREAM_READ); gl.readPixels(0, 0, 16, 16, gl.RGBA, gl.UNSIGNED_BYTE, 0); J.step = 3; this.wait(J);
  }
  private judge(J: Job) {
    const gl = this.gl, b = new Uint8Array(1024); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, J.view!); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, b); let a = 0, c = 0; for (let i = 0; i < 1024; i += 4) { a += (b[i] / 4) ** 2; c += (b[i + 1] / 4) ** 2; }
    const off = Math.sqrt(a / 256), most = (J.t.userData.loose as number) ?? FINE; this.end(b[3] === 255 && off < most && Math.sqrt(c / 256) < most * 2.5, off);
  }
  private end(ok: boolean, off: number) {
    const J = this.job!, gl = this.gl, R = this.r, P = R.properties as unknown as { has(o: object): boolean; get(o: object): { __webglTexture?: WebGLTexture } }; this.job = null; gl.deleteBuffer(J.buf); if (J.view) gl.deleteBuffer(J.view);
    // (it may have been let go of or drawn anew in the meantime)
    const p = P.has(J.t) ? P.get(J.t) : null; if (ok && p?.__webglTexture === J.old) { p.__webglTexture = J.small!; gl.deleteTexture(J.old); done.add(J.t); const free = J.t.userData.free as (() => void) | undefined; free?.(); } else if (J.small) gl.deleteTexture(J.small);
    if (SQUEEZED.length < 400) SQUEEZED.push({ size: `${J.w}x${J.h}${J.srgb ? " colour" : ""}`, off: +off.toFixed(2), ok, name: J.t.name || (J.t.userData.of as string) || "", mb: +((J.w * J.h * 4 * (J.levels > 1 ? 4 / 3 : 1)) / 1048576).toFixed(1) });
  }
  private clean() { const gl = this.gl, target = this.r.getRenderTarget(); for (const u of [2, 1, 0]) this.bind(u, null); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const r = this.r, c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); r.resetState(); r.setClearColor(c, a); r.setRenderTarget(target); }
  /** Nothing to do for a while: what the work needs goes too. */
  private rest() { const gl = this.gl; for (const x of [this.grid, this.eye]) if (x) gl.deleteTexture(x); if (this.fb) gl.deleteFramebuffer(this.fb); if (this.vao) gl.deleteVertexArray(this.vao); this.grid = this.eye = this.fb = this.vao = null; }
}
