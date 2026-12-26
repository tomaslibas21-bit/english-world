// What bicycles, scooters and boats of the small life are built with: shapes with a colour, a shine and a moving part each, put together to one
// mesh that bends like a figure (every moving part is a bone), so a whole machine is one drawing and throws its shade like a person.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CLOUDS, CLOUD_GLSL, FAR, FAR_R, MOVES, farGlsl, type Tier } from "../materials";
import { personMaterial, type Field, type PersonLook } from "../person";
import { Shapes } from "../sea/boats";

export type N3 = [number, number, number]; export type RGB = [number, number, number];
export const hex = (c: string): RGB => { const q = new THREE.Color(c); return [q.r, q.g, q.b]; }, mul = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k], mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const RUBBER = hex("#17181a"), STEEL: RGB = [0.62, 0.63, 0.64], CHROME: RGB = [0.72, 0.73, 0.74], DARK = hex("#1d1f22");
const TAU = Math.PI * 2;

/** Shapes, each with its moving part. */
export class Build {
  private bones: number[] = []; private thins: number[] = []; private now = 0; private r = 0; readonly S: Shapes;
  /** `fine`: seen from close by */
  constructor(readonly fine: boolean) { this.S = new Shapes(fine); }
  /** all that `fn` makes goes with moving part `bone`; `thin`: how thick its wires are (m), so that they never get thinner than a pixel */
  on(bone: number, fn: (S: Shapes) => void, thin = 0) { const b = this.now, r = this.r; this.now = bone; this.r = thin; const n = this.S.parts.length; fn(this.S); for (let i = n; i < this.S.parts.length; i++) { this.bones[i] ??= bone; this.thins[i] ??= thin; } this.now = b; this.r = r; }
  /** wires `r` thick, of the part that is being made */
  thin(r: number, fn: (S: Shapes) => void) { this.on(this.now, fn, r); }
  private rough: Shapes = new Shapes(false);
  /** a tiny box, its edges plain */
  bit(...a: Parameters<Shapes["box"]>) { this.rough.box(...a); this.S.parts.push(this.rough.parts.pop()!); }
  /** a straight bar from a to b */
  bar(a: N3, b: N3, r: number, c: RGB, rough = 0.3, metal = 0, r2 = r) { const n = this.fine ? 10 : 5, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), L = d.length(); d.normalize(); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d), e = new THREE.Euler().setFromQuaternion(q); this.S.lathe(a, [[0, 0], [r, 0], [r2, L], [0, L]], c, rough, n, [e.x, e.y, e.z], metal); }
  /** the parts as one shape */
  done(): THREE.BufferGeometry {
    const P = this.S.parts; P.forEach((g, i) => { const n = g.attributes.position.count, I = new Uint8Array(n * 4), W = new Uint8Array(n * 4), T = new Float32Array(n).fill(this.thins[i] ?? 0); for (let k = 0; k < n; k++) { I[k * 4] = this.bones[i] ?? 0; W[k * 4] = 255; } g.setAttribute("skinIndex", new THREE.BufferAttribute(I, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(W, 4, true)); g.setAttribute("aT", new THREE.BufferAttribute(T, 1)); if (!g.index) { const x = Array.from({ length: n }, (_, k) => k); g.setIndex(x); } });
    const g = mergeGeometries(P)!; for (const p of P) p.dispose(); return g;
  }
}
/** A wheel about the x axis at `c`: tyre, rim, hub and wire spokes. `half`: half the tyre's width. */
export function wheel(B: Build, c: N3, R: number, half: number, o: { spokes?: number; rim?: RGB; tyre?: RGB; wall?: RGB; hub?: number } = {}) {
  const S = B.S, n = B.fine ? 40 : 28, Z: N3 = [0, 0, Math.PI / 2], ring = (prof: [number, number][], col: RGB, rough: number, metal = 0) => S.lathe(c, prof, col, rough, n, Z, metal), t = half, seg = B.fine ? 10 : 6;
  const tyre: [number, number][] = []; for (let i = 0; i <= seg; i++) { const a = -2.2 + (4.4 * i) / seg; tyre.push([R - t + Math.cos(a) * t, Math.sin(a) * t]); } ring(tyre, o.tyre ?? RUBBER, 0.86); if (o.wall && B.fine) for (const s of [-1, 1]) ring([[R - t * 1.75, s * t * 0.80], [R - t * 1.35, s * t * 0.985]].slice(0) as [number, number][], o.wall, 0.8);
  if (B.fine) for (let i = 0; i < 46; i++) { /* (the tread: small ribs across) */ const a = (i / 46) * TAU; B.bit(c[0], c[1] + Math.cos(a) * (R - 0.0005), c[2] + Math.sin(a) * (R - 0.0005), t * 0.9, 0.003, 0.012, mul(RUBBER, 0.8), 0.95, 0.001, [a, 0, 0]); }
  const r1 = R - t * 1.72; ring([[r1 + 0.006, -t * 0.72], [r1 - 0.009, -t * 0.6], [r1 - 0.013, 0], [r1 - 0.009, t * 0.6], [r1 + 0.006, t * 0.72]], o.rim ?? CHROME, 0.22, 0.95);
  const h = o.hub ?? 0.045; ring([[0, -h - 0.012], [0.009, -h - 0.012], [0.009, -h], [0.026, -h], [0.026, -h + 0.005], [0.013, -h + 0.01], [0.013, h - 0.01], [0.026, h - 0.005], [0.026, h], [0.009, h], [0.009, h + 0.012], [0, h + 0.012]], STEEL, 0.3, 0.9);
  const k = o.spokes ?? 0; if (k) B.thin(0.0013, () => { for (let i = 0; i < k; i++) { const s = i % 2 ? 1 : -1, a = (i / k) * TAU, b = a + (i % 4 < 2 ? 0.42 : -0.42), A = new THREE.Vector3(c[0] + s * h * 0.95, c[1] + Math.cos(b) * 0.024, c[2] + Math.sin(b) * 0.024), E = new THREE.Vector3(c[0], c[1] + Math.cos(a) * (r1 - 0.012), c[2] + Math.sin(a) * (r1 - 0.012)); wire(S, A, E, 0.0013, CHROME); } });
}
/** a thin wire of three sides */
export function wire(S: Shapes, a: THREE.Vector3, b: THREE.Vector3, r: number, c: RGB, rough = 0.3, metal = 0.8) { const d = b.clone().sub(a).normalize(), u = new THREE.Vector3(Math.abs(d.x) > 0.8 ? 0 : 1, Math.abs(d.x) > 0.8 ? 1 : 0, 0).cross(d).normalize(), v = d.clone().cross(u), row = (p: THREE.Vector3): N3[] => [0, 1, 2, 3].map((i): N3 => { const g = (i / 3) * TAU; return [p.x + (u.x * Math.cos(g) + v.x * Math.sin(g)) * r, p.y + (u.y * Math.cos(g) + v.y * Math.sin(g)) * r, p.z + (u.z * Math.cos(g) + v.z * Math.sin(g)) * r]; }); S.grid([row(a), row(b)], c, rough, true, metal); }

const UP = { value: 0.001 };
/** how large a pixel is one metre off: told once a picture */
export const pixel = (cam: THREE.PerspectiveCamera | null, h: number) => { if (cam) UP.value = 1.1 / (Math.max(200, h) * cam.projectionMatrix.elements[5]); };
/** The material for all of it: painted metal, chrome, rubber, bread; lit like the townspeople. `skin`: a figure with bones. */
export function wheelMaterial(tier: Tier, field: Field | undefined, more: { key?: string; map?: THREE.Texture } = {}): THREE.MeshStandardMaterial {
  const own = { uniforms: { ownMap: MOVES.map, ownM: MOVES.m, ownR: { value: new THREE.Vector2(0.0006, 0.0006) } } } as unknown as PersonLook["own"], L: PersonLook = { tier, own, px: { value: 0.001 }, clear: 0.03, field };
  const m = personMaterial(L, { vertexColors: true, envMapIntensity: 0.9, side: THREE.DoubleSide, map: more.map ?? null, alphaToCoverage: !more.map, ...(more.map ? { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 } : {}) }, "wheels" + (more.key ?? ""), {
    vert: "attribute vec2 aR; attribute float aT; varying vec2 vR; varying float vC; uniform float uPixel;", late: "vR = aR;",
    move: "vC = 1.; if (aT > 0.) { float need = distance((modelMatrix * vec4(position, 1.)).xyz, cameraPosition) * uPixel; transformed += normalize(objectNormal) * max(0., need - aT); vC = min(1., aT / need); }",
    frag: "varying vec2 vR; varying float vC; float gGr, gWk;",
    color: `${more.map ? "" : "diffuseColor.a = vC < .99 ? clamp(vC * 1.35, .12, 1.) : 1.;"} /* (a spoke thinner than a point is a point wide and fainter: coverage, no dots) */
      gWk = 0.; if (vR.y < -.1) { /* (wicker: strands that go over one stake and under the next; its basket's middle lies at z = - vR.y) */ float an = atan(vB.x, vB.z + vR.y) * 11.5, ro = vB.y * 88., r0 = floor(ro), over = sin(an * 3.1416 + r0 * 3.1416), rf = fract(ro) - .5, fw = max(fwidth(ro), fwidth(an) * 2.), k = 1. - smoothstep(.35, 1.1, fw); float hh = sqrt(max(0., 1. - rf * rf * 3.6)) * (.55 + .45 * over); gWk = hh * k; diffuseColor.rgb *= mix(.82, (.32 + .75 * hh) * (.86 + .28 * ph(vec2(r0, floor(an)))), k); }
      { vec2 q = vB.zy + vB.x * vec2(.37, .61); float a = pn(q * 7.) * .6 + pn(q * 31.) * .4, up = clamp(vBn.y, 0., 1.), low = smoothstep(-.55,-.05,-vB.y); gGr = clamp(a * a * (.16 + .5 * low + .16 * up), 0., .7) * step(vR.y, .99); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .28, .21) * (.6 + .5 * a), gGr * .55); diffuseColor.rgb *= .93 + .1 * a; }`,
    normal: "if (gWk > 0.) { float g = smoothstep(.12, .5, abs(dot(normalize(vViewPosition), normal))); normal = bumped(normal, -vViewPosition, gWk * .0035, g); }", rough: "roughnessFactor = clamp(vR.x + gGr * .4, .08, 1.);", uniforms: { uPixel: UP, uCloudAt: CLOUDS.at, uCloudK: CLOUDS.k, uFarMap: FAR.map, uFarM: FAR.m, uFarR: FAR_R },
  }), was = m.onBeforeCompile; m.onBeforeCompile = (sh, r) => { was.call(m, sh, r); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uFarR; ${CLOUD_GLSL}`).replace("void main() {", `${farGlsl(4)}\nvoid main() {`).replace("gOwn = ownShade();", "gOwn = ownShade() * cloudSun(vWp.xz) * farSun(vWp, vec3(0.));").replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = max(0., vR.y) * (1. - gGr * .6);"); };
  return m;
}

/** A machine as bones: `at`: where each moving part turns (in the rest pose), `up`: which part it hangs on (-1: the frame). */
export class Machine {
  readonly root = new THREE.Group(); readonly bones: THREE.Bone[]; readonly skel: THREE.Skeleton; readonly near: THREE.SkinnedMesh | null; readonly far: THREE.SkinnedMesh; readonly shade: THREE.SkinnedMesh; readonly rest: THREE.Vector3[];
  constructor(near: THREE.BufferGeometry | null, far: THREE.BufferGeometry, m: THREE.Material, at: N3[], up: number[]) {
    this.rest = at.map((a, i) => new THREE.Vector3(...a).sub(up[i] < 0 ? new THREE.Vector3() : new THREE.Vector3(...at[up[i]]))); this.bones = this.rest.map((p) => { const b = new THREE.Bone(); b.position.copy(p); return b; }); up.forEach((u, i) => (u < 0 ? this.root : this.bones[u]).add(this.bones[i])); this.root.updateMatrixWorld(true); this.skel = new THREE.Skeleton(this.bones);
    const mk = (g: THREE.BufferGeometry) => { const o = new THREE.SkinnedMesh(g, m); o.bind(this.skel, new THREE.Matrix4()); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; return o; }; this.near = near ? mk(near) : null; this.far = mk(far); this.shade = mk(far); if (this.near) this.root.add(this.near); this.root.add(this.far);
  }
  /** `d`: how far off, `seen`: in the picture, `cast`: near the learner */
  show(d: number, seen: boolean, cast: boolean, close: number) { this.root.visible = seen; const n = !!this.near && d < close; if (this.near) this.near.visible = n; this.far.visible = !n; this.shade.visible = cast; }
  dispose() { this.root.removeFromParent(); this.shade.removeFromParent(); this.skel.dispose(); this.near?.geometry.dispose(); this.far.geometry.dispose(); }
}
