// Makes finished pictures four times smaller on the graphics card, while one plays and without anybody seeing it: painted surfaces, leaves, signs, skins.
// The card does the work itself, a band of a picture at a time (each 4 x 4 points become two colours and how near each point is to one of them), in the form phones read directly
// (ASTC; computers read BC7, the finest of the three, and very old ones BC3). Then the small picture is laid beside the large one and compared: only when nobody could tell them apart does it take its place.
import * as THREE from "three";
import { THRIFT } from "./thrift";

type Kind = "astc" | "bc7" | "bc3";
type GL = WebGL2RenderingContext;
/** How much a point may be off, on average (0-255): below what one sees even four times as large. Leaves and rough ground may be off a little more (`loose`). */
const FINE = 6;
/** The most blocks in one step while nobody plays: a picture of 2048 x 2048 points in one go (a quarter of it on phones). */
const RUSH = 262144;
const waiting = new Set<THREE.Texture>(), done = new WeakSet<THREE.Texture>();
/** Two pictures over one source (a clone) share what lies on the card: made smaller for the one, it would be gone for the other. Those stay as they are. (Not so the ones painted on the card: three.js makes each of them as a copy of a pattern nobody looks at, and each has a place of its own there. For those it only counts whether somebody has copied the picture itself. From 26 to 31 December they were all taken for shared, and nothing painted was made smaller: 570 MB on a computer.) */
const shared = new WeakSet<object>(), own = (t: THREE.Texture) => (t.isRenderTargetTexture ? t : t.source); { const P = THREE.Texture.prototype, copy = P.copy; P.copy = function (this: THREE.Texture, t: THREE.Texture) { shared.add(own(t)); if (done.has(t)) console.warn("squeeze: a copy of a picture that is smaller already", t.name); return copy.call(this, t); } as typeof copy; }
/** This picture is finished and will never be drawn on again: it may be made smaller. */
export const clearWaiting = () => waiting.clear();
export function still<T extends THREE.Texture>(...l: T[]) { if (THRIFT.on) for (const t of l) if (!done.has(t) && !waiting.has(t)) { waiting.add(t); t.addEventListener("dispose", () => waiting.delete(t)); } return l[0]; }
/** The same for leaves and rough ground, where nobody finds a point again. */
export function loose(off: number, ...l: THREE.Texture[]) { for (const t of l) t.userData.loose = off; still(...l); }
/** What has been done, for `tools/real/squeeze.mjs`. */
export const SQUEEZED: { size: string; off: number; most: number; ok: boolean; name: string; mb: number }[] = [];

// how near a point is to the second colour: 12 steps (three colours) or 6 (with a fourth channel), the numbers ASTC has for them, in their order
const steps = (bits: number, C: number, B: (m: number) => number) => { const l: [number, number][] = []; for (let v = 0; v < 3 << bits; v++) { const m = v & ((1 << bits) - 1), a = m & 1 ? 127 : 0; let t = ((v >> bits) * C + B(m)) ^ a; t = (a & 32) | (t >> 2); l.push([v, t > 32 ? t + 1 : t]); } return l.sort((p, q) => p[1] - q[1]); };
const S12 = steps(2, 23, (m) => (m & 2 ? 69 : 0)), S6 = steps(1, 50, () => 0), list = (n: string, l: number[], t = "int") => `const ${t} ${n}[${l.length}] = ${t}[${l.length}](${l.map((x) => (t === "float" ? (x / 64).toFixed(6) : x)).join(",")});\n`;
const HEAD = `precision highp float; precision highp int; precision highp sampler2D;
#ifdef PILE
precision highp sampler2DArray; uniform sampler2DArray map; uniform int layer;
#define GET(p, l) texelFetch(map, ivec3(p, layer), l)
#else
uniform sampler2D map;
#define GET(p, l) texelFetch(map, p, l)
#endif
uniform int lod, row; uniform bool curve;
vec4 P[16];
vec4 at(ivec2 p){ vec4 c = GET(min(p, textureSize(map, lod).xy - 1), lod); if (curve) c.rgb = mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)); return c * 255.; }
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
  if (curve && !full) { /* (where nothing is to be seen the colour of what is beside it stands: black there would darken its edge) */ vec4 k = vec4(0.); for (int i = 0; i < 16; i++) k += vec4(P[i].rgb, 1.) * P[i].a; if (k.a > 40.) for (int i = 0; i < 16; i++) if (P[i].a < 24.) P[i].rgb = k.rgb / k.a; }
  B = uvec4(0u); vec4 a, b; `;
const BC7 = HEAD + `void ends(vec4 v, out ivec4 q, out int p){ ivec4 q0 = ivec4(clamp(floor(v / 2. + .5), 0., 127.)), q1 = ivec4(clamp(floor((v - 1.) / 2. + .5), 0., 127.)); vec4 e0 = vec4(q0 * 2) - v, e1 = vec4(q1 * 2 + 1) - v; if (dot(e0, e0) < dot(e1, e1)) { q = q0; p = 0; } else { q = q1; p = 1; } }
void main(){ ${READ} line(a, b); fit(a, b, 15.); ivec4 qa, qb; int pa, pb; ends(a, qa, pa); ends(b, qb, pb); vec4 A = vec4(qa * 2 + pa), F = vec4(qb * 2 + pb), d = F - A; float n = max(dot(d, d), 1e-6); int w[16];
  for (int i = 0; i < 16; i++) w[i] = int(clamp(dot(P[i] - A, d) / n, 0., 1.) * 15. + .5); if (w[0] > 7) { ivec4 t = qa; qa = qb; qb = t; int s = pa; pa = pb; pb = s; for (int i = 0; i < 16; i++) w[i] = 15 - w[i]; }
  put(64, 7); for (int c = 0; c < 4; c++) { put(qa[c], 7); put(qb[c], 7); } put(pa, 1); put(pb, 1); put(w[0], 3); for (int i = 1; i < 16; i++) put(w[i], 4); o0 = B; }`;
// (very old computers: colours in 65,000 steps with two between, the fourth channel by itself with six between)
const BC3 = HEAD + `void main(){ ${READ} float f[16]; float lo = 255., hi = 0.; for (int i = 0; i < 16; i++) { f[i] = P[i].a; lo = min(lo, f[i]); hi = max(hi, f[i]); P[i].a = 0.; } int h = int(hi + .5), l = int(lo + .5); put(h, 8); put(l, 8);
  for (int i = 0; i < 16; i++) { int k = h == l ? 0 : int((float(h) - f[i]) / float(h - l) * 7. + .5); put(k == 0 ? 0 : k == 7 ? 1 : k + 1, 3); }
  line(a, b); fit(a, b, 3.); vec3 S = vec3(31., 63., 31.); ivec3 qa = ivec3(a.rgb / 255. * S + .5), qb = ivec3(b.rgb / 255. * S + .5); int ca = qa.r << 11 | qa.g << 5 | qa.b, cb = qb.r << 11 | qb.g << 5 | qb.b; if (ca < cb) { ivec3 t = qa; qa = qb; qb = t; int u = ca; ca = cb; cb = u; }
  put(ca, 16); put(cb, 16); vec3 A = vec3(qa) / S * 255., d = vec3(qb) / S * 255. - A; float n = max(dot(d, d), 1e-6); for (int i = 0; i < 16; i++) { int k = int(clamp(dot(P[i].rgb - A, d) / n, 0., 1.) * 3. + .5); put(k == 0 ? 0 : k == 3 ? 1 : k + 1, 2); } o0 = B; }`;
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
const LIKE = `precision highp float; precision highp int; precision highp sampler2D; 
#ifdef PILE
precision highp sampler2DArray; uniform sampler2DArray map, small;
#define GET(t, p, l) texelFetch(t, ivec3(p, (i * 7 + int(gl_FragCoord.x)) % textureSize(t, 0).z), l)
#else
uniform sampler2D map, small;
#define GET(t, p, l) texelFetch(t, p, l)
#endif
uniform int levels; uniform bool curve, alpha; layout(location = 0) out vec4 o0;
vec4 g(vec4 c){ if (curve) c.rgb = mix(c.rgb * 12.92, 1.055 * pow(max(c.rgb, vec3(1e-6)), vec3(1. / 2.4)) - .055, step(.0031308, c.rgb)); return c * 255.; }
void main(){ float worst = 0., own = 0.; for (int l = 0; l < min(levels, 3); l++) { ivec2 s = textureSize(map, l).xy, f = ivec2(gl_FragCoord.xy); vec4 e = vec4(0.); for (int i = 0; i < 400; i++) { vec2 r = fract(vec2(float(i) * .7548777, float(i) * .5698403) + .13); ivec2 p = min(ivec2((vec2(f) + r) / 16. * vec2(s)), s - 1); vec4 q = GET(map, p, l), d = g(q) - g(GET(small, p, l)); if (alpha) d.rgb *= smoothstep(0., .4, q.a); e += d * d; } e /= 400.; float m = max(max(e.r, e.g), max(e.b, e.a)); if (l == 0) own = m; else worst = max(worst, m); } o0 = vec4(min(1., sqrt(own) / 64.), min(1., sqrt(worst) / 64.), 0., 1.); }`;
// whether they are alike: one point, left out if they are. The card is asked how many points it has drawn (that answer comes by itself some pictures later; the numbers themselves can only be had by holding the page up for three of them)
const ALIKE = `precision highp float; uniform sampler2D eye; uniform float most; layout(location = 0) out vec4 o0;
void main(){ float a = 0., c = 0., whole = 1.; for (int i = 0; i < 256; i++) { vec4 q = texelFetch(eye, ivec2(i & 15, i >> 4), 0) * 255.; a += q.r * q.r / 16.; c += q.g * q.g / 16.; whole = min(whole, step(254.5, q.a)); }
  if (whole > .5 && sqrt(a / 256.) < most && sqrt(c / 256.) < most * 2.5) discard; o0 = vec4(1.); }`;
const program = (gl: GL, frag: string, pile: boolean) => { const p = gl.createProgram()!; for (const [t, s] of [[gl.VERTEX_SHADER, "void main(){ gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }"], [gl.FRAGMENT_SHADER, frag]] as const) { const h = gl.createShader(t)!; gl.shaderSource(h, "#version 300 es\n" + (pile ? "#define PILE\n" : "") + s); gl.compileShader(h); gl.attachShader(p, h); gl.deleteShader(h); } gl.linkProgram(p); return p; };

interface Job { /** when the last step was handed over (ms) and how many blocks it had */ at: number; did: number; /** the most blocks one step may work out: its buffer holds no more */ most: number; /** (a pile of pictures of one size, or 0) */ pile: number; layer: number; t: THREE.Texture; old: WebGLTexture; w: number; h: number; levels: number; srgb: boolean; lod: number; row: number; /** the bands worked out in the last step, on their way into the small picture: which copy, which of a pile, from which row, how many, where in the buffer */ bands: [number, number, number, number, number][]; buf: WebGLBuffer; fence: WebGLSync | null; small: WebGLTexture | null; step: 0 | 2 | 3; /** the question whether they are alike */ ask?: WebGLQuery; view?: WebGLBuffer }
/** three.js's names for how a picture is looked at, and the card's. */
const WAY = new Map<number, number>([[THREE.NearestFilter, 0x2600], [THREE.LinearFilter, 0x2601], [THREE.NearestMipmapNearestFilter, 0x2700], [THREE.LinearMipmapNearestFilter, 0x2701], [THREE.NearestMipmapLinearFilter, 0x2702], [THREE.LinearMipmapLinearFilter, 0x2703], [THREE.RepeatWrapping, 0x2901], [THREE.ClampToEdgeWrapping, 0x812f], [THREE.MirroredRepeatWrapping, 0x8370]]);
export class Squeezer {
  /** How far they are apart is written down, too (tools/real/squeeze.mjs): that holds the page up. */ static numbers = false;
  /** Blocks (4 x 4 points) worked out in one go: while one plays, and while nobody does. */
  pace = 24576; private quick = false; private gone = false; private may?: () => boolean; private job: Job | null = null; private enc: (WebGLProgram | undefined)[] = []; private like: (WebGLProgram | undefined)[] = []; private grid: WebGLTexture | null = null; private fb: WebGLFramebuffer | null = null; private eye: WebGLTexture | null = null; private nod: WebGLTexture | null = null; private alike?: WebGLProgram; private vao: WebGLVertexArrayObject | null = null; private idle = 0;
  private kind: Kind | null; private gl: GL;
  /** `large`: how many points wide a picture may be (a computer has some of 4096). */
  constructor(private r: THREE.WebGLRenderer, private large = 2048, want?: Kind) { const gl = (this.gl = r.getContext() as GL), a = !!gl.getExtension("WEBGL_compressed_texture_astc"), b = !!gl.getExtension("EXT_texture_compression_bptc"), c = !!gl.getExtension("WEBGL_compressed_texture_s3tc") && !!gl.getExtension("WEBGL_compressed_texture_s3tc_srgb"); this.kind = want ? want : a && large < 4096 ? "astc" : b ? "bc7" : a ? "astc" : c ? "bc3" : null; }
  /** A picture is being worked on. */
  dispose() {
    this.gone = true; waiting.clear();
    if (this.job?.fence) this.gl.deleteSync(this.job.fence);
    if (this.job) this.end(false, 0);
    for (const p of [...this.enc, ...this.like, this.alike]) if (p) this.gl.deleteProgram(p);
    this.rest();
  }
  get busy() { return !!this.job; }
  /** The shortest time a large step has taken (ms, with whatever else the card had to do). */ private least = Infinity;
  /** A strong card: a large step is through within one picture's time. So a small one takes it about a millisecond, and beside every picture there is room for one. */
  get fast() { return this.least < 13; }
  /** It has been let go. */
  get over() { return this.gone; }
  /** What has been done so far (tools/real/machine.mjs). */
  log() { return SQUEEZED; }
  /** Goes on by itself, in large steps and as soon as the card has answered, for as long as nobody plays (`may`: behind the title page, the waiting pictures and the first flight's film). So most of it is through before the first step: the town
   *  takes a quarter of the room from the beginning, and nothing of this is left to be done between two pictures. */
  rush(may: () => boolean) {
    const going = !!this.may; this.may = may; if (going) return;
    const go = () => { if (this.gone) return; let more = false; if (this.may!()) { this.quick = true; try { more = this.tick(); } finally { this.quick = false; } } setTimeout(go, !more ? 200 : this.job ? 0 : 30); }; go();
  }
  /** One small step, between two pictures of the game. Says whether there is anything left to do. */
  tick(): boolean {
    if (!this.kind) { waiting.clear(); return false; } const J = this.job ?? this.next(); if (!J) { if (this.fb && ++this.idle > 120) this.rest(); return waiting.size > 0; }
    this.idle = 0; const gl = this.gl; if (gl.isContextLost()) { this.job = null; return false; }
    { /* (thrown away in the meantime, with the room it hung in: nothing to do any more) */ const P = this.r.properties as unknown as { has(o: object): boolean; get(o: object): { __webglTexture?: WebGLTexture } }; if ((P.has(J.t) ? P.get(J.t).__webglTexture : null) !== J.old) { if (J.fence) { gl.deleteSync(J.fence); J.fence = null; } this.end(false, 97); return true; } }
    if (J.fence) { const s = gl.clientWaitSync(J.fence, 0, 0); if (s === gl.TIMEOUT_EXPIRED) return true; gl.deleteSync(J.fence); J.fence = null; if (s === gl.WAIT_FAILED) { this.end(false, 99); return true; } if (J.did > RUSH * 0.6) this.least = Math.min(this.least, performance.now() - J.at); J.did = 0; }
    try { if (J.step === 0) this.encode(J); else if (J.step === 2) this.compare(J); else this.judge(J); } finally { this.clean(); } return true;
  }
  private next(): Job | null {
    const gl = this.gl, P = this.r.properties as unknown as { has(o: object): boolean; get(o: object): { __webglTexture?: WebGLTexture; __version?: number } };
    // (the largest first)
    const l = [...waiting].filter((t) => { const p = P.has(t) ? P.get(t) : null; if ((t.isRenderTargetTexture && !p) || shared.has(own(t))) { waiting.delete(t); return false; } return p?.__webglTexture && (t.isRenderTargetTexture || p.__version === t.version); }), big = (t: THREE.Texture) => { const s = this.size(t, t.image as { width: number; height: number }); return s ? s.w * s.h : 0; }; l.sort((a, b) => big(b) - big(a));
    for (const t of l) {
      const old = P.get(t).__webglTexture!; waiting.delete(t);
      const im = t.image as { width: number; height: number }, srgb = t.colorSpace === THREE.SRGBColorSpace; // (a drawn sheet's canvas is gone by now: the card is asked how large the picture is)
      const s = this.size(t, im); if (!s || t.format !== THREE.RGBAFormat || t.type !== THREE.UnsignedByteType || s.w * s.h < 16384 || s.w > this.large || s.h > this.large * 1.5 /* (the town's light, town/join.ts) */ || (this.kind !== "astc" && (s.w % 4 || s.h % 4))) { this.clean(); continue; }
      const pile = (t as THREE.DataArrayTexture).isDataArrayTexture ? (im as unknown as { depth: number }).depth : 0, buf = gl.createBuffer()!, small = this.lay(t, pile, s.w, s.h, s.levels, srgb), most = Math.max(this.pace, Math.min(this.large < 4096 ? RUSH / 4 : RUSH, Math.ceil((s.w * s.h * Math.max(1, pile)) / 12) + 512)); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, buf); gl.bufferData(gl.PIXEL_PACK_BUFFER, (most + this.large / 4) * 16, gl.STREAM_COPY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); this.clean();
      return (this.job = { at: 0, did: 0, most, pile, layer: 0, t, old, w: s.w, h: s.h, levels: s.levels, srgb, lod: 0, row: 0, buf, bands: [], fence: null, small, step: 0 });
    }
    return null;
  }
  private size(t: THREE.Texture, im: { width: number; height: number }) {
    const w = (t.userData.w as number) ?? im?.width, h = (t.userData.h as number) ?? im?.height; if (!w || !h || w < 4 || h < 4 || t.mipmaps?.length) return null;
    const mips = t.generateMipmaps || (t.minFilter !== THREE.LinearFilter && t.minFilter !== THREE.NearestFilter); return { w, h, levels: mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1 };
  }
  private bind(u: number, x: WebGLTexture | null, pile = 0) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(pile ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, x); }
  /** A plain drawing over the whole target, nothing else switched on. */
  private plain(p: WebGLProgram, target: WebGLTexture, w: number, h: number) {
    const gl = this.gl; this.fb ??= gl.createFramebuffer(); this.vao ??= gl.createVertexArray(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, target, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
    for (const c of [gl.DEPTH_TEST, gl.BLEND, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.SAMPLE_ALPHA_TO_COVERAGE, gl.POLYGON_OFFSET_FILL]) gl.disable(c); gl.colorMask(true, true, true, true); gl.viewport(0, 0, w, h); gl.bindVertexArray(this.vao); gl.useProgram(p); return (n: string) => gl.getUniformLocation(p, n);
  }
  private encode(J: Job) {
    const gl = this.gl, p = (this.enc[J.pile ? 1 : 0] ??= program(gl, this.kind === "astc" ? ASTC : this.kind === "bc3" ? BC3 : BC7, !!J.pile)); if (!this.grid) { this.grid = gl.createTexture(); this.bind(1, this.grid); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32UI, this.large / 4, 512); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); this.bind(1, null); }
    // (what the last step has worked out goes into the small picture, now that it is there; then the next bands)
    const T = J.pile ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, f = this.form(J.srgb); if (J.bands.length) { this.bind(0, J.small, J.pile); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, J.buf); for (const [l, k, y, n, at] of J.bands) { const w = Math.max(1, J.w >> l), h = Math.min(n * 4, Math.max(1, J.h >> l) - y * 4), z = Math.ceil(w / 4) * n * 16; if (J.pile) gl.compressedTexSubImage3D(T, l, 0, y * 4, k, w, h, 1, f, z, at); else gl.compressedTexSubImage2D(T, l, 0, y * 4, w, h, f, z, at); } gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); J.bands.length = 0; this.bind(0, null, J.pile); }
    if (J.lod >= J.levels) { J.step = 2; if (this.quick) { this.compare(J); return; } /* (whether it all went well is seen when the two are compared. To ask the card would hold the page up until everything handed over before is done: a picture that comes late, about once a second) */ this.wait(J); return; }
    let left = this.quick ? J.most : Math.min(this.pace, J.most), at = 0; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, J.buf);
    while (left > 0 && J.lod < J.levels) { const bw = Math.ceil(Math.max(1, J.w >> J.lod) / 4), bh = Math.ceil(Math.max(1, J.h >> J.lod) / 4), n = Math.min(bh - J.row, 512, Math.max(1, Math.floor(left / bw))), u = this.plain(p, this.grid, bw, n); this.bind(0, J.old, J.pile); if (J.pile) gl.uniform1i(u("layer"), J.layer);
      gl.uniform1i(u("map"), 0); gl.uniform1i(u("lod"), J.lod); gl.uniform1i(u("row"), J.row); gl.uniform1i(u("curve"), J.srgb ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.readPixels(0, 0, bw, n, gl.RGBA_INTEGER, gl.UNSIGNED_INT, at); J.bands.push([J.lod, J.layer, J.row, n, at]); at += bw * n * 16; left -= bw * n; J.did += bw * n; J.row += n; if (J.row >= bh) { J.row = 0; if (++J.layer >= J.pile) { J.layer = 0; J.lod++; } } }
    this.wait(J);
  }
  private wait(J: Job) { const gl = this.gl; J.at = performance.now(); J.fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); }
  private form(srgb: boolean) { return this.kind === "astc" ? (srgb ? 0x93d0 : 0x93b0) : this.kind === "bc3" ? (srgb ? 0x8c4f : 0x83f3) : srgb ? 0x8e8d : 0x8e8c; }
  /** The small picture, still empty, to be looked at in the same way as the large one. */
  private lay(t: THREE.Texture, pile: number, w: number, h: number, levels: number, srgb: boolean): WebGLTexture {
    const gl = this.gl, x = gl.createTexture()!, aniso = gl.getExtension("EXT_texture_filter_anisotropic"), keep = [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER, gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T], T = pile ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D;
    // (as three.js has set the large one: known from the picture itself, the card isn't asked, that would hold the page up)
    const was = [WAY.get(t.minFilter)!, WAY.get(t.magFilter)!, WAY.get(t.wrapS)!, WAY.get(t.wrapT)!], an = t.magFilter !== THREE.NearestFilter && (t.minFilter === THREE.NearestMipmapLinearFilter || t.minFilter === THREE.LinearMipmapLinearFilter) ? Math.min(t.anisotropy, this.r.capabilities.getMaxAnisotropy()) : 1; this.bind(0, x, pile); if (pile) gl.texStorage3D(T, levels, this.form(srgb), w, h, pile); else gl.texStorage2D(T, levels, this.form(srgb), w, h); keep.forEach((k, i) => gl.texParameteri(T, k, was[i])); if (aniso && an > 1) gl.texParameterf(T, aniso.TEXTURE_MAX_ANISOTROPY_EXT, an); return x;
  }
  private compare(J: Job) {
    const gl = this.gl, p = (this.like[J.pile ? 1 : 0] ??= program(gl, LIKE, !!J.pile)); if (!this.eye) { this.eye = gl.createTexture(); this.bind(2, this.eye); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 16, 16); this.bind(2, null); }
    const u = this.plain(p, this.eye, 16, 16); this.bind(0, J.old, J.pile); this.bind(1, J.small, J.pile); gl.uniform1i(u("map"), 0); gl.uniform1i(u("small"), 1); gl.uniform1i(u("levels"), J.levels); gl.uniform1i(u("curve"), J.srgb ? 1 : 0); gl.uniform1i(u("alpha"), J.srgb ? 1 : 0); /* (a colour nobody sees through counts less) */ gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (Squeezer.numbers) { J.view = gl.createBuffer()!; gl.bindBuffer(gl.PIXEL_PACK_BUFFER, J.view); gl.bufferData(gl.PIXEL_PACK_BUFFER, 1024, gl.STREAM_READ); gl.readPixels(0, 0, 16, 16, gl.RGBA, gl.UNSIGNED_BYTE, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
    if (!this.nod) { this.nod = gl.createTexture(); this.bind(2, this.nod); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, 1, 1); this.bind(2, null); } const v = this.plain((this.alike ??= program(gl, ALIKE, false)), this.nod, 1, 1); this.bind(0, this.eye); this.bind(1, null, J.pile); gl.uniform1i(v("eye"), 0); gl.uniform1f(v("most"), this.most(J));
    J.ask = gl.createQuery()!; gl.beginQuery(gl.ANY_SAMPLES_PASSED, J.ask); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.endQuery(gl.ANY_SAMPLES_PASSED); J.step = 3; this.wait(J);
  }
  private most(J: Job) { return (J.t.userData.loose as number) ?? FINE; }
  /** (Nothing here may wait: the answer has come, or one looks again after the next picture.) */
  private judge(J: Job) {
    const gl = this.gl; if (!gl.getQueryParameter(J.ask!, gl.QUERY_RESULT_AVAILABLE)) return; const ok = !gl.getQueryParameter(J.ask!, gl.QUERY_RESULT); if (!J.view) { this.end(ok, 0); return; }
    const b = new Uint8Array(1024); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, J.view); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, b); let a = 0, c = 0; for (let k = 0; k < 1024; k += 4) { a += (b[k] / 4) ** 2; c += (b[k + 1] / 4) ** 2; }
    const off = Math.sqrt(a / 256), far = Math.sqrt(c / 256); if (ok !== (b[3] === 255 && off < this.most(J) && far < this.most(J) * 2.5)) console.warn("squeeze: the card's answer isn't what the numbers say", J.t.name, off, far); this.end(ok, off, far);
  }
  private end(ok: boolean, off: number, most = off) {
    const J = this.job!, gl = this.gl, R = this.r, P = R.properties as unknown as { has(o: object): boolean; get(o: object): { __webglTexture?: WebGLTexture } }; this.job = null; gl.deleteBuffer(J.buf); if (J.view) gl.deleteBuffer(J.view); if (J.ask) gl.deleteQuery(J.ask);
    // (it may have been let go of or drawn anew in the meantime)
    const p = P.has(J.t) ? P.get(J.t) : null; if (ok && p?.__webglTexture === J.old) { p.__webglTexture = J.small!; this.loosen(J.t); gl.deleteTexture(J.old); done.add(J.t); const free = J.t.userData.free as (() => void) | undefined; free?.(); } else if (J.small) gl.deleteTexture(J.small);
    if (SQUEEZED.length < 400) SQUEEZED.push({ size: `${J.w}x${J.h}${J.pile ? `x${J.pile}` : ""}${J.srgb ? " colour" : ""}`, off: +off.toFixed(2), most: +most.toFixed(2), ok, name: J.t.name || (J.t.userData.of as string) || "", mb: +((J.w * J.h * 4 * (J.levels > 1 ? 4 / 3 : 1) * Math.max(1, J.pile)) / 1048576).toFixed(1) });
  }
  /** A picture that was painted on the card hangs in the frame it was painted in, and stays on the card as long as it hangs there, thrown away or not: taken down first. */
  private loosen(t: THREE.Texture) {
    const gl = this.gl, rt = (t as THREE.Texture & { renderTarget?: THREE.WebGLRenderTarget | null }).renderTarget, f = rt && (this.r.properties as unknown as { get(o: object): { __webglFramebuffer?: WebGLFramebuffer | WebGLFramebuffer[] } }).get(rt).__webglFramebuffer; if (!f || Array.isArray(f)) return;
    const i = rt.textures.indexOf(t); if (i < 0) return; gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, null, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  private clean() { const gl = this.gl, target = this.r.getRenderTarget(); for (const u of [2, 1, 0]) { this.bind(u, null, 1); this.bind(u, null); } gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); const r = this.r, c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(); r.resetState(); r.setClearColor(c, a); r.setRenderTarget(target); }
  /** Nothing to do for a while: what the work needs goes too. */
  private rest() { const gl = this.gl; for (const x of [this.grid, this.eye, this.nod]) if (x) gl.deleteTexture(x); if (this.fb) gl.deleteFramebuffer(this.fb); if (this.vao) gl.deleteVertexArray(this.vao); this.grid = this.eye = this.nod = this.fb = this.vao = null; }
}
