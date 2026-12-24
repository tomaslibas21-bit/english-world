// Shapes of the outer town, put together as quads: corner points, which picture of the pile (sheets.ts) lies on them, a colour,
// and how open each corner is to the sky, so walls get darker at their feet and under eaves without a light map.
import * as THREE from "three";
import type { RGB, V3 } from "../kit";
import type { Tier } from "../materials";
import { LAYER, SPAN } from "./sheets";
import { LIT, LIT_U, OUT } from "./shade";

export type UV = [number, number, number, number]; // from u, v to u, v
const b255 = (v: number) => Math.max(0, Math.min(255, Math.round(v * 255)));
export class Build {
  P: number[] = []; N: number[] = []; C: number[] = []; T: number[] = []; L: number[] = []; I: number[] = [];
  private C1 = 1; private S1 = 0; private o: V3 = [0, 0, 0]; get tris() { return this.I.length / 3; }
  /** What `f` adds stands at (x, y, z), turned about the upright by `rot`. */
  at(x: number, y: number, z: number, rot: number, f: () => void) { const k = [this.C1, this.S1, this.o] as const, c = Math.cos(rot), s = Math.sin(rot), p = this.w([x, y, z]); this.o = p; const c1 = k[0] * c - k[1] * s, s1 = k[1] * c + k[0] * s; this.C1 = c1; this.S1 = s1; f(); [this.C1, this.S1, this.o] = k; }
  w(p: V3): V3 { return [this.o[0] + this.C1 * p[0] + this.S1 * p[2], this.o[1] + p[1], this.o[2] - this.S1 * p[0] + this.C1 * p[2]]; }
  /** A quad, its corners against the clock as one looks at it (first two below). `uv`: metres for a surface, 0 to 1 for a picture. `open`: below, above. */
  quad(a: V3, b: V3, c: V3, d: V3, layer: string, tint: RGB, open: [number, number] = [1, 1], uv?: UV) {
    const A = this.w(a), B = this.w(b), Q = this.w(c), D = this.w(d), n = this.P.length / 3, ux = Q[0] - A[0], uy = Q[1] - A[1], uz = Q[2] - A[2], vx = D[0] - B[0], vy = D[1] - B[1], vz = D[2] - B[2], N: V3 = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...N) || 1, k = LAYER[layer], s = SPAN[k];
    this.P.push(...A, ...B, ...Q, ...D); const w = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), h = Math.hypot(D[0] - A[0], D[1] - A[1], D[2] - A[2]), q = uv ?? [0, 0, w, h]; this.T.push(q[0] / s, q[1] / s, q[2] / s, q[1] / s, q[2] / s, q[3] / s, q[0] / s, q[3] / s);
    for (let i = 0; i < 4; i++) { this.N.push((N[0] / l) * 127, (N[1] / l) * 127, (N[2] / l) * 127, 0); this.C.push(b255(Math.sqrt(tint[0] * 0.5)), b255(Math.sqrt(tint[1] * 0.5)), b255(Math.sqrt(tint[2] * 0.5)), b255(open[i < 2 ? 0 : 1])); this.L.push(k); } this.I.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  /** A box standing on y0; `skip`: faces nobody sees (n s e w t b); `top`: another surface up there. */
  box(x: number, y0: number, z: number, w: number, h: number, d: number, layer: string, c: RGB, o: { skip?: string; open?: [number, number]; top?: string; topc?: RGB } = {}) {
    const { skip = "b", open = [0.7, 1] } = o, a = x - w / 2, b = x + w / 2, e = z - d / 2, f = z + d / 2, t = y0 + h, q = (s: string, ...p: [V3, V3, V3, V3]) => { if (!skip.includes(s)) this.quad(...p, layer, c, open); };
    q("s", [a, y0, f], [b, y0, f], [b, t, f], [a, t, f]); q("n", [b, y0, e], [a, y0, e], [a, t, e], [b, t, e]); q("e", [b, y0, f], [b, y0, e], [b, t, e], [b, t, f]); q("w", [a, y0, e], [a, y0, f], [a, t, f], [a, t, e]);
    if (!skip.includes("t")) this.quad([a, t, f], [b, t, f], [b, t, e], [a, t, e], o.top ?? layer, o.topc ?? c, [open[1], open[1]]); if (!skip.includes("b")) this.quad([a, y0, e], [b, y0, e], [b, y0, f], [a, y0, f], layer, c, [0.35, 0.35]);
  }
  /** A round thing: [radius, height] from below, `n` sides. */
  lathe(x: number, y0: number, z: number, p: [number, number][], n: number, layer: string, c: RGB, open: [number, number] = [0.8, 1]) {
    const m = p.length - 1; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = (-i / n) * 6.28319, b = (-(i + 1) / n) * 6.28319, [r0, h0] = p[j], [r1, h1] = p[j + 1], q = (r: number, h: number, t: number): V3 => [x + Math.cos(t) * r, y0 + h, z + Math.sin(t) * r], u = (r0 * 6.283) / n; this.quad(q(r0, h0, a), q(r0, h0, b), q(r1, h1, b), q(r1, h1, a), layer, c, [open[0] + ((open[1] - open[0]) * j) / m, open[0] + ((open[1] - open[0]) * (j + 1)) / m], [i * u, h0, (i + 1) * u, h1 === h0 ? h0 + Math.abs(r1 - r0) : h1]); }
  }
  /** A straight bar from `a` to `b`, square or with `n` sides. */
  bar(a: V3, b: V3, r: number, layer: string, c: RGB, n = 4, r1 = r) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, t = d.map((v) => v / l), up = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], s = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]], sl = Math.hypot(...s), S = s.map((v) => v / sl), U = [S[1] * t[2] - S[2] * t[1], S[2] * t[0] - S[0] * t[2], S[0] * t[1] - S[1] * t[0]];
    const q = (p: V3, e: number, k: number): V3 => { const x = Math.cos(e) * k, y = Math.sin(e) * k; return [p[0] + S[0] * x + U[0] * y, p[1] + S[1] * x + U[1] * y, p[2] + S[2] * x + U[2] * y]; }; for (let i = 0; i < n; i++) { const e = (i / n) * 6.28319 + 0.785, f = ((i + 1) / n) * 6.28319 + 0.785; this.quad(q(a, e, r), q(a, f, r), q(b, f, r1), q(b, e, r1), layer, c, [0.85, 0.95]); }
  }
  /** What was added since point `from` is round, not faceted: points in one place look the same way. */
  smooth(from: number) { const key = (i: number) => `${Math.round(this.P[i * 3] * 500)},${Math.round(this.P[i * 3 + 1] * 500)},${Math.round(this.P[i * 3 + 2] * 500)}`, by = new Map<string, number[]>(), n = this.P.length / 3; for (let i = from; i < n; i++) { const k = key(i), q = by.get(k) ?? by.set(k, [0, 0, 0]).get(k)!; for (let c = 0; c < 3; c++) q[c] += this.N[i * 4 + c]; } for (let i = from; i < n; i++) { const q = by.get(key(i))!, l = Math.hypot(...q) || 1; for (let c = 0; c < 3; c++) this.N[i * 4 + c] = (q[c] / l) * 127; } }
  /** One mesh for each square of `cell` metres. */
  meshes(m: THREE.Material, cell: number, name: string): THREE.Mesh[] {
    const by = new Map<string, number[]>(); for (let i = 0; i < this.I.length; i += 6) { const a = this.I[i], k = cell ? `${Math.floor(this.P[a * 3] / cell)},${Math.floor(this.P[a * 3 + 2] / cell)}` : "0"; (by.get(k) ?? by.set(k, []).get(k)!).push(a); }
    return [...by].map(([k, q]) => { const n = q.length * 4, p = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint8Array(n * 4), T = new Float32Array(n * 2), L = new Uint8Array(n * 4), I = n > 65535 ? new Uint32Array(q.length * 6) : new Uint16Array(q.length * 6); q.forEach((a, i) => { const o = i * 4; for (let j = 0; j < 4; j++) { for (let e = 0; e < 3; e++) { p[(o + j) * 3 + e] = this.P[(a + j) * 3 + e]; N[(o + j) * 4 + e] = Math.round(this.N[(a + j) * 4 + e]); } for (let e = 0; e < 4; e++) C[(o + j) * 4 + e] = this.C[(a + j) * 4 + e]; T[(o + j) * 2] = this.T[(a + j) * 2]; T[(o + j) * 2 + 1] = this.T[(a + j) * 2 + 1]; L[(o + j) * 4] = this.L[a + j]; } I.set([o, o + 1, o + 2, o, o + 2, o + 3], i * 6); });
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.BufferAttribute(N, 4, true)); g.setAttribute("aC", new THREE.BufferAttribute(C, 4, true)); g.setAttribute("uv", new THREE.BufferAttribute(T, 2)); g.setAttribute("aL", new THREE.BufferAttribute(L, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); const o = new THREE.Mesh(g, m); o.name = `real-far-${name}@${k}`; o.matrixAutoUpdate = false; o.castShadow = true; return o; });
  }
}
/** What everything above is drawn with. `cut`: pictures with holes. `move`: GLSL that puts the point \`p\` (normal \`n\`) elsewhere first. */
export function builtMaterial(tier: Tier, sheets: THREE.Texture, o: { cut?: boolean; head?: string; move?: string; uniforms?: Record<string, THREE.IUniform>; two?: boolean; /** GLSL that changes the colour `vC` afterwards */ tint?: string } = {}): THREE.ShaderMaterial {
  const g0 = LAYER.win0, g1 = LAYER.win5, pc = tier === "pc";
  return new THREE.ShaderMaterial({ name: "real-far", fog: true, side: o.cut || o.two ? THREE.DoubleSide : THREE.FrontSide, alphaToCoverage: !!o.cut, uniforms: { ...LIT_U(), uSheet: { value: sheets }, ...o.uniforms },
    vertexShader: `attribute vec4 aC, aL; varying vec3 vW, vN; varying vec4 vC; varying vec2 vT; flat varying float vL; ${o.head ?? ""}
      void main(){ vec3 p = position, n = normal.xyz; ${o.move ?? ""} vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = mat3(modelMatrix) * n; vC = vec4(aC.rgb * aC.rgb * 2., aC.a); vT = uv; vL = aL.x; ${o.tint ?? ""} gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `precision highp sampler2DArray; uniform sampler2DArray uSheet; varying vec3 vW, vN; varying vec4 vC; varying vec2 vT; flat varying float vL; ${LIT(tier)}
      void main(){ vec4 t = texture(uSheet, vec3(vT, vL)); ${o.cut ? "float al = clamp((t.a - .5) / max(fwidth(t.a), 1e-4) + .5, 0., 1.); al = mix(t.a, al, .5); if (al < .08) discard; t.rgb /= max(t.a, .1);" : ""}
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 a = t.rgb * vC.rgb; float v = max(a.r, max(a.g, a.b)); vec2 m = vec2(vW.x + vW.z, vW.y);
        ${pc ? "{ vec2 e = vec2(1. / 512., 0.); float near = 1. - smoothstep(14., 46., distance(vW, cameraPosition)); if (near > 0.) { float h = dot(t.rgb, vec3(.33)), hx = dot(texture(uSheet, vec3(vT + e.xy, vL)).rgb, vec3(.33)) - h, hy = dot(texture(uSheet, vec3(vT + e.yx, vL)).rgb, vec3(.33)) - h; vec3 T = normalize(vec3(n.z, 0., -n.x) + vec3(1e-4, 0., 0.)), B = cross(n, T); n = normalize(n - (T * hx + B * hy) * 1.5 * near); } }" : ""}
        // (walls: rain has run down them, dust lies on their feet)
        float wall = 1. - smoothstep(.2, .5, abs(n.y)); a *= mix(1., .93 + .1 * (cn(m * vec2(.5, .21)) * .5 + cn(m * vec2(1.7, .9) + 7.) * .3 + cn(m * vec2(5.3, 3.1)) * .2), wall); a *= 1. - wall * .2 * smoothstep(.62, .95, cn(vec2(m.x * 2.9, m.y * .23)) * .7 + cn(vec2(m.x * 9.1, m.y * .5)) * .3);
        { float ft = wall * smoothstep(.84, .56, vC.a) * smoothstep(.2, .7, cn(m * vec2(1.3, .7)) * .5 + cn(m * vec2(4.7, 2.)) * .35 + (.75 - vC.a) * .9); a = mix(a, a * vec3(.56, .48, .38) + vec3(.012, .009, .006), ft * .7); }
        vec3 c = lit(a, n, vC.a * (.8 + .2 * smoothstep(0., .4, v)), vW);
        ${o.cut ? "c += a * .31831 * uSunC * max(-dot(n, uSun), 0.) * .35;" : `if (vL > ${(g0 - 0.5).toFixed(1)} && vL < ${(LAYER.bay2 + 0.5).toFixed(1)} && v < .12) { // (glass: the sky in it)
          vec3 d = normalize(vW - cameraPosition), q = reflect(d, normalize(vN)); float f = .06 + .94 * pow(1. - max(dot(-d, normalize(vN)), 0.), 5.); q.y = abs(q.y); float gl = smoothstep(.12, .05, v); c += gl * f * mix(vec3(.30, .32, .28), skyBase(q, uSun) * 1.1, smoothstep(.02, .22, q.y)); }`}
        gl_FragColor = vec4(hazed(c, vW), ${o.cut ? "al" : "1."}); ${OUT} }` });
  void g1;
}
