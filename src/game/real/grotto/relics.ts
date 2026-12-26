// What the learner looks for in the grotto: the carved stones whose glyph waits (pale blue), speaks (brighter) or has
// been lit (gold), the curtains of shining roots that shut a way until it is open, the falls with their mist, fireflies,
// and the sparks of the game's own great moments.
import * as THREE from "three";
import { BRIDGE_GATE, CHAMBERS, FALLS, GATES, POOLS, inside, roofY, slateRune } from "./plan";
import type { Tier } from "../materials";
import { LAMPS, NOISE3, OUT_GLSL, lightGlsl, type Shared } from "./shade";
import type { CaveState } from "./index";

type V3 = [number, number, number];
const rng = (seed: number) => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
export const WAIT: V3 = [0.16, 0.78, 1.0], LIT: V3 = [1.0, 0.62, 0.16], VEIL: V3 = [0.16, 0.82, 0.70], OPEN: V3 = [1.0, 0.74, 0.30];
/** The stones in the order of their glyphs. */
export const STONES = CHAMBERS.flatMap((c) => c.stones);

/** The sixteen runes (4 across) the game carves into Slate Cove's stones (not real writing), and under them
 *  the frame every stone has: red: how deep it is cut, green: what shines. */
export function* glyphs(S: number): Generator<void, THREE.Texture> {
  const c = document.createElement("canvas"); c.width = S * 4; c.height = S * 7; const x = c.getContext("2d", { willReadFrequently: true })!, r = rng(1492); x.fillStyle = "#000"; x.fillRect(0, 0, c.width, c.height); x.lineJoin = x.lineCap = "round"; const k = S / 128, ink = (a: number, b: number) => `rgb(${a},${b},0)`, use = (a: number, b: number, w: number) => { x.strokeStyle = x.fillStyle = ink(a, b); x.lineWidth = w * k; }, rr = (a: number, b: number, w: number, h: number, q: number, f = false) => { x.beginPath(); x.roundRect(a * k, b * k, w * k, h * k, q * k); f ? x.fill() : x.stroke(); }, dot = (a: number, b: number, q: number) => { x.beginPath(); x.arc(a * k, b * k, q * k, 0, 7); x.fill(); }, line = (p: number[]) => { x.beginPath(); x.moveTo(p[0] * k, p[1] * k); p.length === 6 ? x.quadraticCurveTo(p[2] * k, p[3] * k, p[4] * k, p[5] * k) : x.lineTo(p[2] * k, p[3] * k); x.stroke(); };
  // (a stem with one to five notches, the same strokes as on the standing stones outside: worn wide at the rim, sharp at the bottom)
  for (let i = 0; i < 16; i++) { x.save(); x.translate((i % 4) * S, Math.floor(i / 4) * S); for (const [d, g, w] of [[110, 0, 19], [180, 40, 12], [255, 255, 6.5]]) { use(d, g, w); for (const [ax, ay, bx, by] of slateRune(i)) line([ax, ay, bx + (r() - 0.5) * 1.5, by + (r() - 0.5) * 1.5]); } x.restore(); yield; }
  // the frame (as wide as a stone, two and a half times as high): an oak leaf over it, notches down the sides, acorns at its foot
  x.save(); x.translate(0, S * 4); x.beginPath(); x.rect(0, 0, S * 1.2, S * 3); x.clip(); { const W = 153, H = 384; use(210, 0, 5); x.beginPath(); x.moveTo(14 * k, (H - 14) * k); x.lineTo(14 * k, 82 * k); x.bezierCurveTo(14 * k, -6 * k, 139 * k, -6 * k, 139 * k, 82 * k); x.lineTo(139 * k, (H - 14) * k); x.closePath(); x.stroke(); use(150, 0, 3); x.beginPath(); x.moveTo(23 * k, (H - 23) * k); x.lineTo(23 * k, 84 * k); x.bezierCurveTo(23 * k, 8 * k, 130 * k, 8 * k, 130 * k, 84 * k); x.lineTo(130 * k, (H - 23) * k); x.closePath(); x.stroke();
    { use(235, 90, 4); const at = (t: number, e: number): [number, number] => [(W / 2 + e * 19 * Math.sin(Math.PI * Math.min(1, t * 1.04)) ** 0.7 * (0.76 + 0.24 * Math.cos(t * 6.2832 * 3.5))) * k, (30 + t * 60) * k]; for (const e of [-1, 1]) { x.beginPath(); for (let i = 0; i <= 44; i++) { const [a, b] = at(i / 44, e); i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke(); } use(210, 40, 3); line([W / 2, 36, W / 2, 101]); for (let i = 0; i < 3; i++) for (const e of [-1, 1]) line([W / 2, 58 + i * 14, W / 2 + e * 11, 50 + i * 14]); }
    use(200, 0, 4); line([24, 110, 129, 110]); line([24, 252, 129, 252]); for (let i = 0; i < 9; i++) for (const X of [30, 123]) { use(175, 25, 3.5); const y = 122 + i * 15; if (i % 4 === 3) line([X - 5, y + 5, X + 5, y - 5]); else line([X - 4, y, X + 4, y]); }
    for (let i = 0; i < 3; i++) { use(190, 60, 4); const a = 46.5 + i * 30; x.beginPath(); x.arc(a * k, 284 * k, 8 * k, 0, 3.14); x.stroke(); line([a - 10, 282, a + 10, 282]); line([a - 8, 281, a, 268, a + 8, 281]); line([a, 272, a + 2, 264]); } use(200, 0, 4); line([24, 300, 129, 300]); for (let i = 0; i < 4; i++) { use(180, 0, 4); line([34 + i * 5, 314 + i * 11, 119 - i * 5, 314 + i * 11]); } }
  x.restore(); yield;
  // (a soft copy for the depth: cut with a rounded tool)
  const b = document.createElement("canvas"); b.width = c.width; b.height = c.height; const y = b.getContext("2d", { willReadFrequently: true })!; y.filter = `blur(${1.6 * k}px)`; const out = new Uint8Array(c.width * c.height * 4), band = S / 2, over = Math.ceil(6 * k);
  // (in bands, a few rows more than each needs for the soft copy)
  for (let v = 0; v < c.height; v += band) { const h = Math.min(band, c.height - v), a = Math.max(0, v - over), e = Math.min(c.height, v + h + over); y.clearRect(0, 0, b.width, b.height); y.drawImage(c, 0, a, c.width, e - a, 0, a, c.width, e - a); const A = x.getImageData(0, v, c.width, h).data, B = y.getImageData(0, v, c.width, h).data, o = v * c.width * 4; for (let i = 0; i < A.length; i += 4) { out[o + i] = B[i]; out[o + i + 1] = A[i + 1]; out[o + i + 2] = A[i]; out[o + i + 3] = 255; } yield; }
  const t = new THREE.DataTexture(out, c.width, c.height, THREE.RGBAFormat); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
const PRE = { transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor } as const;
const uni = (...a: object[]) => Object.assign({}, ...a) as Record<string, THREE.IUniform>;

export class Relics {
  readonly group = new THREE.Group(); readonly small: THREE.Object3D[] = []; private uStone: { value: THREE.Vector4[] }; private mine: { k: number; x: number; z: number; rot: number }[] = []; private gates: { id: string; x: number; z: number; open: { value: number }; mesh: THREE.Object3D; mark: { value: THREE.Vector3 } | null }[] = [];
  constructor(tier: Tier, private S: Shared, room: Record<string, THREE.IUniform>, cell: number, cellAt: (x: number, z: number) => number, private tex: THREE.Texture) {
    const pc = tier === "pc"; const light = lightGlsl(4); this.uStone = { value: Array.from({ length: 24 }, () => new THREE.Vector4()) };
    // ---- the faces of the stones, the marks on the gates' posts, the wall of old glyphs: cut into the rock
    const pos: number[] = [], uv: number[] = [], nor: number[] = [], tan: number[] = [], id: number[] = [], idx: number[] = []; const plate = (p: V3, rot: number, w: number, h: number, glyph: number, frame: number, slot: number) => { const c = Math.cos(rot), s = Math.sin(rot), o = pos.length / 3; for (const [u, v] of [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]) { pos.push(p[0] + c * u * w, p[1] + v * h, p[2] - s * u * w); uv.push(u + 0.5, v); nor.push(s, 0, c); tan.push(c, 0, -s); id.push(glyph, frame, slot); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
    STONES.forEach((q, k) => { if (cellAt(q.x, q.z) !== cell) return; const f = 0.222; plate([q.x + Math.sin(q.rot) * f, 0.34, q.z + Math.cos(q.rot) * f], q.rot, 0.97, 2.33, k % 16, 1, this.mine.length); this.mine.push({ k, x: q.x, z: q.z, rot: q.rot }); });
    // Cave.ts continues the atlas count after the fifteen stones, one mark
    // per post. Both faces of a post carry that same rune. Fern has no posts.
    let slot = 8;
    const marks: Record<string, number> = {};
    GATES.filter((g) => !g.bridge).forEach((g, gi) => {
      const c = Math.cos(g.rot), s = Math.sin(g.rot);
      if (cellAt(g.x + s * 2, g.z + c * 2) !== cell) return;
      marks[g.id] = slot;
      for (const e of [-1, 1]) for (const d of [1, -1]) {
        const rune = (STONES.length + gi * 2 + (e > 0 ? 1 : 0)) * 5 % 16;
        plate([g.x + c * e * (g.w / 2 + 0.03) + s * 0.497 * d, 1.92, g.z - s * e * (g.w / 2 + 0.03) + c * 0.497 * d],
          g.rot + (d < 0 ? Math.PI : 0), 0.56, 0.56, rune, 0, slot);
      }
      slot++;
    });
    if (cell === 3) for (let row = 0; row < 3; row++) for (let k = 0; k < 6; k++) plate([26.72, 0.55 + row * 1.35, -139.5 + (k - 2.5) * 1.18], -Math.PI / 2, 1.0, 1.0, (row * 6 + k * 3 + 5) % 16, 0, 20 + ((row + k) % 3));
    if (pos.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("aT", new THREE.Float32BufferAttribute(tan, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("aId", new THREE.Float32BufferAttribute(id, 3)); g.setIndex(idx);
      const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PRE, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, uniforms: uni(S, room, { uG: { value: this.tex }, uStone: this.uStone }), vertexShader: "attribute vec3 aT, aId; varying vec3 vW, vN, vT; varying vec2 vU; varying vec3 vI; void main(){ vW = position; vN = normal; vT = aT; vU = uv; vI = aId; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
        fragmentShader: `varying vec3 vW, vN, vT; varying vec2 vU; varying vec3 vI; uniform sampler2D uG; uniform vec4 uStone[24]; uniform float uEV; ${NOISE3} ${light}
          // (the frame lies in the sheet's lower three rows; the glyph sits in its middle)
          vec2 at(vec2 u){ return vec2(u.x, 1. - u.y); } vec3 cut(vec2 u){ vec3 a = vec3(0.); float g = floor(vI.x + .5); vec2 c = vec2(mod(g, 4.), floor(g / 4.)); if (vI.y > .5) { a = texture2D(uG, vec2(u.x * .3, (4. + (1. - u.y) * 3.) / 7.)).rgb; vec2 q = (u - vec2(.5, .528)) / vec2(.62, .258) + .5; if (q.x > .0 && q.x < 1. && q.y > .0 && q.y < 1.) a = max(a, texture2D(uG, (c + vec2(q.x, 1. - q.y) * .98 + .01) / vec2(4., 7.)).rgb * vec3(1., 1.6, 1.)); } else a = texture2D(uG, (c + vec2(u.x, 1. - u.y) * .98 + .01) / vec2(4., 7.)).rgb; return a; }
          void main(){ vec2 e = vec2(1.6 / 224.); vec3 a = cut(vU); float hx = cut(vU + vec2(e.x, 0.)).r - a.r, hy = cut(vU + vec2(0., e.y * (vI.y > .5 ? .42 : 1.))).r - a.r; vec3 N0 = normalize(vN), N = normalize(N0 + vT * hx * 1.5 + vec3(0., 1., 0.) * hy * 1.5), V = normalize(cameraPosition - vW); float worn = .55 + .45 * smoothstep(.25, .6, gn(vU * vec2(9., 21.) + vI.x)); vec4 st = uStone[int(vI.z + .5)]; if (vI.z > 19.5) { float er = smoothstep(.30, .62, gn(vU * 11. + vI.x * 3.) * .6 + gn(vU * 34. + vI.x) * .4); a *= .25 + .75 * er; worn = 1.; }
            float edge = smoothstep(0., .03, vU.x)*smoothstep(-1.,-.97,-vU.x) * smoothstep(0., .015, vU.y) * smoothstep(-1.,-.985,-vU.y); vec3 l0 = air6(vW + N0 * .15, N0), l1 = air6(vW + N0 * .15, N), sp = vec3(0.); vec3 g0 = lamps(vW, N0, V, 0., sp), g1 = lamps(vW, N, V, 0., sp); vec3 d = (l1 + g1 - l0 - g0) * .42 * worn; float dark = a.r * .62 * worn; dark = max(dark, clamp(-dot(d, vec3(4.)) / (dot(l0 + g0, vec3(.4)) + .01) * .3, 0., .6));
            float br = .82 + .18 * sin(uTime * 1.5 + vI.x * 2.1), halo = cut(vU).r; vec3 c = max(d, 0.) + st.rgb * st.w * br * (a.g + halo * (st.r > .5 ? .14 : .05)) * (.75 + .25 * worn); gl_FragColor = vec4(hazed(c * edge, vW) * uEV, dark * edge); gl_FragColor.rgb -= hazed(vec3(0.), vW) * uEV * (1. - gl_FragColor.a);
            ${OUT_GLSL} }` })); m.renderOrder = 2; m.name = "glyphs"; this.group.add(m); }
    // ---- gates that are shut: roots of light hang across the way; when it opens they draw up into the roof
    GATES.forEach((g, gi) => { if (cellAt(g.x + Math.sin(g.rot) * 2, g.z + Math.cos(g.rot) * 2) !== cell) return; const bridge = g.id === BRIDGE_GATE, H = roofY(g.x, g.z) + 0.9, w = bridge ? g.w + 0.4 : g.w + 0.1, r = rng(900 + gi), n = Math.round((pc ? 9 : 6) * w * (bridge ? 0.6 : 1)), P: number[] = [], Q: number[] = [], I: number[] = [], c = Math.cos(g.rot), s = Math.sin(g.rot), open = { value: 0 }, seg = 14, HS = Math.min(H, 5.2);
      for (let i = 0; i < n; i++) { const o = ((i + 0.5 + (r() - 0.5) * 0.9) / n - 0.5) * w, z0 = (r() - 0.5) * 0.35, L = r() < 0.6 ? 1 - (0.1 + r() * (bridge ? 1.1 : 0.4)) / H : 1 - (1 + r() * 1.6) / H, th = 0.004 + r() ** 3 * 0.017, ph = r() * 6.28; for (let j = 0; j <= seg; j++) for (let k = 0; k < 3; k++) { const v = P.length / 3; P.push(g.x + c * o + s * z0, H, g.z - s * o + c * z0); Q.push(j / seg, L * H, ph, (k / 3) * 6.2832 + th); if (j < seg) { const b = k === 2 ? v - 2 : v + 1; I.push(v, v + 3, b + 3, v, b + 3, b); } } }
      const G = new THREE.BufferGeometry(); G.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); G.setAttribute("aQ", new THREE.Float32BufferAttribute(Q, 4)); G.setIndex(I); const U = uni(S, room, { uOpen: open, uTurn: { value: new THREE.Vector2(c, s) }, uTint: { value: new THREE.Vector3(...VEIL) } });
      const roots = new THREE.Mesh(G, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: U, vertexShader: "attribute vec4 aQ; varying vec3 vW, vN; varying float vT; varying vec2 vP; uniform float uTime, uOpen; uniform vec2 uTurn; void main(){ float t = aQ.x, L = aQ.y * (1. - smoothstep(0., 1., uOpen * 1.15 - .15 * sin(aQ.z * 3.))); float th = fract(aQ.w / 2.0943951 + 1e-5) * 2.0943951, a = aQ.w; vec3 p = position; p.y -= t * L; float k = t * t; vec2 q = vec2(sin(t * 7. + aQ.z) * .06 + sin(t * 17. + aQ.z * 3.) * .018 + sin(uTime * .6 + aQ.z) * .05 * k, cos(t * 6. + aQ.z * 2.) * .05 + sin(uTime * .5 + aQ.z * 1.7) * .04 * k); p.xz += vec2(uTurn.x, -uTurn.y) * q.x + vec2(uTurn.y, uTurn.x) * q.y; vec3 n = vec3(cos(a), 0., sin(a)); p += n * th * (1. - .55 * t); vN = n; vW = p; vT = t; vP = vec2(aQ.z, p.y); gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }",
        fragmentShader: `varying vec3 vW, vN; varying float vT; varying vec2 vP; uniform vec3 uTint; uniform float uOpen, uEV; ${NOISE3} ${light} void main(){ float low=smoothstep(-5.2,-2.4,-vW.y), run = fract(vP.y * .45 + uTime * .16 + vP.x), bead = pow(1. - abs(run * 2. - 1.), 9.); vec3 c = vec3(.20, .155, .105) * air6(vW, normalize(vN)) + uTint * (.02 + .10 * vT * vT * vT + .30 * bead * low + .55 * smoothstep(.96, 1., vT)) * min(1., 6.6 / uEV) * (1. - uOpen * .6); gl_FragColor = vec4(hazed(c, vW) * uEV, 1.); ${OUT_GLSL} }` })); roots.name = "gate-roots"; roots.frustumCulled = false;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(w, HS, 1, 1).translate(0, HS / 2, 0).rotateY(g.rot).translate(g.x, 0, g.z), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: "varying vec3 vW; varying vec2 vU; void main(){ vU = uv; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 vW; varying vec2 vU; uniform vec3 uTint; uniform float uTime, uOpen, uEV; ${NOISE3} void main(){ float d = distance(vW, cameraPosition), a = gn(vec2(vU.x * ${(w * 7).toFixed(1)}, vU.y * 1.3 - uTime * .22)) * .6 + gn(vec2(vU.x * ${(w * 19).toFixed(1)}, vU.y * 2.6 - uTime * .4)) * .4; a = smoothstep(.38, .85, a) * smoothstep(0., .07, vU.x)*smoothstep(-1.,-.93,-vU.x) * (.35 + .65 * (1. - vU.y)) * smoothstep(-1.,-.45,-vU.y); gl_FragColor = vec4(uTint * a * .06 * min(uEV, 7.) * (1. - uOpen) * smoothstep(.6, 3.5, d), 1.); ${OUT_GLSL} }` })); sheet.renderOrder = 5; const both = new THREE.Group(); both.add(roots, sheet); this.group.add(both); this.gates.push({ id: g.id, x: g.x, z: g.z, open, mesh: both, mark: null }); void marks; });
    this.marks = marks;
    // ---- the falls: thin torn sheets one before the other, foam where they strike, mist
    for (const f of FALLS) { if (cellAt(f.x, f.z) !== cell) continue; const c = Math.cos(f.rot), s = Math.sin(f.rot), P: number[] = [], U: number[] = [], I: number[] = [], n = 16; for (let l = 0; l < 3; l++) for (let j = 0; j <= n; j++) for (const e of [-1, 0, 1]) { const t = j / n, o = 0.32 + l * 0.10 + 0.95 * Math.sqrt(t) * (0.62 + l * 0.12) - 0.1 * e * e, w = (f.w / 2) * (0.72 + 0.35 * t) * (1 - l * 0.12), v = P.length / 3; P.push(f.x + c * e * w + s * o, (f.h - 0.15) * (1 - t * t * 0.35 - t * 0.65) - 0.06 * t, f.z - s * e * w + c * o); U.push(e * 0.5 + 0.5, t, l); if (j < n && e < 1) I.push(v, v + 3, v + 4, v, v + 4, v + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aU", new THREE.Float32BufferAttribute(U, 3)); g.setIndex(I); const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ ...PRE, side: THREE.DoubleSide, uniforms: uni(S, room), vertexShader: "attribute vec3 aU; varying vec3 vW, vU; void main(){ vU = aU; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }",
        fragmentShader: `varying vec3 vW, vU; uniform float uEV; ${NOISE3} ${light} void main(){
          /* (every bit of water keeps the shape it left the edge with and is only drawn out as it falls faster: so the pattern belongs to the moment it left, "born". A thin sheet above; further down it tears into clots and single drops that spread) */
          float H = ${(f.h - 0.15).toFixed(2)}, s = H * (.35 * vU.y * vU.y + .65 * vU.y), ago = (sqrt(.5 + 19.6 * s) - .7) / 9.8, born = uTime - ago + vU.z * 3.17, far = clamp(length(fwidth(vW.xy)) * 26., 0., 1.);
          float x = (vU.x - .5) * ${f.w.toFixed(2)} / (1. + .22 * ago) + vU.z * 5.3 + .05 * ago * sin(born * 3.1 + vU.x * 5.);
          float big = gn(vec2(x * 4.1, born * 4.2)), mid = gn(vec2(x * 12. + 3., born * 10.)), small = gn(vec2(x * 33. + 9., born * 23.)), tiny = mix(gn(vec2(x * 84., born * 52.)), .5, far);
          float a = big * .24 + mid * .28 + small * .28 + tiny * .20, torn = smoothstep(.12, 1.15, ago), cut = mix(.30, .47, torn) + vU.z * .025;
          float k = smoothstep(cut, cut + mix(.24, .17, torn), a); /* (single drops beside and between the clots) */ float dr = smoothstep(.80, .90, tiny * .6 + small * .4) * torn * .55; k = max(k * mix(.62, .92, small), dr);
          float e = abs(vU.x - .5) * 2. + (gn(vec2(born * 4.3, vU.z * 7. + sign(vU.x - .5))) - .5) * mix(.35, .62, torn) + (mid - .5) * .30; k *= smoothstep(-1.,-mix(.80,.55,torn),-e) * smoothstep(0., .015, vU.y + (big - .5) * .02) * mix(.60, .46, torn);
          vec3 l = airMean(vW + vec3(0., .3, 0.)) * 2.1 + air6(vW, normalize(cameraPosition - vW)) * .5; gl_FragColor = vec4(hazed(l * (.40 + 1.9 * smoothstep(.35, .72, a)) * vec3(1., 1.05, 1.04), vW) * uEV * k, k); ${OUT_GLSL} }` })); m.renderOrder = 4; m.name = "falls"; this.group.add(m);
      const lx = f.x + s * 1.02, lz = f.z + c * 1.02, r = rng(60), M: number[] = [], K: number[] = [], J: number[] = []; for (let i = 0; i < (pc ? 34 : 18); i++) { const o = (r() - 0.5) * f.w * 1.1, a: V3 = [lx + c * o + (r() - 0.5) * 0.7, 0, lz - s * o + (r() - 0.5) * 0.7], q = [r(), 0.5 + r(), 0.35 + r() * 0.7]; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { M.push(...a); K.push(u, v, ...q); } const v = i * 4; J.push(v, v + 1, v + 2, v, v + 2, v + 3); }
      const mg = new THREE.BufferGeometry(); mg.setAttribute("position", new THREE.Float32BufferAttribute(M, 3)); { const b = new THREE.InterleavedBuffer(new Float32Array(K), 5); mg.setAttribute("aC", new THREE.InterleavedBufferAttribute(b, 2, 0)); mg.setAttribute("aQ", new THREE.InterleavedBufferAttribute(b, 3, 2)); } mg.setIndex(J); const mist = new THREE.Mesh(mg, new THREE.ShaderMaterial({ ...PRE, uniforms: uni(S, room), vertexShader: "attribute vec2 aC; attribute vec3 aQ; uniform float uTime; varying vec2 vC; varying float vA; varying vec3 vW; void main(){ float f = fract(uTime * .17 * aQ.y + aQ.x); vec3 p = position + vec3(sin(aQ.x * 40.) * f * 1.1, f * (1. + aQ.z * 1.6), cos(aQ.x * 31.) * f * 1.1); vW = p; vec4 v = viewMatrix * vec4(p, 1.); v.xy += aC * aQ.z * (.5 + f * 1.3); vC = aC; vA = (1. - f) * smoothstep(0., .12, f) * smoothstep(.4, 2.2, -v.z); gl_Position = projectionMatrix * v; }",
        fragmentShader: `varying vec2 vC; varying float vA; varying vec3 vW; uniform float uEV; ${NOISE3} ${light} void main(){ float a = max(0., 1. - dot(vC, vC)); a = a * a * vA * .24; gl_FragColor = vec4(airMean(vW + vec3(0., .4, 0.)) * 2.2 * uEV * a, a); ${OUT_GLSL} }` })); mist.renderOrder = 6; mist.frustumCulled = false; mist.name = "mist"; this.group.add(mist); this.small.push(mist);
      // (and drops thrown up where it strikes: each flies its own small arc and falls back)
      { const n = pc ? 420 : 170, q = rng(61), P: number[] = [], Q: number[] = []; for (let i = 0; i < n; i++) { const o = (q() - 0.5) * f.w * 1.15, d = (q() - 0.4) * 0.8; P.push(lx + c * o + s * d, 0, lz - s * o + c * d); Q.push(q(), q(), q()); } const pg = new THREE.BufferGeometry(); pg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); pg.setAttribute("aQ", new THREE.Float32BufferAttribute(Q, 3));
        const spray = new THREE.Points(pg, new THREE.ShaderMaterial({ ...PRE, uniforms: uni(S, { ...room, uPx: this.px }), vertexShader: `attribute vec3 aQ; uniform float uTime, uPx; varying float vA; varying vec3 vW; void main(){ float up = .9 + 2.7 * aQ.y * aQ.y, life = up / 4.9, n = uTime / (life + .12 * aQ.z) + aQ.x * 9., a = fract(n), t = a * life, turn = aQ.x * 6.283 + floor(n) * 2.4; vec3 p = position + vec3(cos(turn) * .55 * t, up * t - 4.9 * t * t, sin(turn) * .55 * t) * vec3(1.6, 1., 1.6); vW = p; vec4 v = viewMatrix * vec4(p, 1.); float px = (.010 + .022 * aQ.z * aQ.z) * uPx / max(.4, -v.z); vA = min(1., px * .55) * smoothstep(0., .08, a)*smoothstep(-1.,-.82,-a) * (.35 + .65 * aQ.z); gl_PointSize = clamp(px, 1.5, 26.); gl_Position = projectionMatrix * v; }`,
          fragmentShader: `varying float vA; varying vec3 vW; uniform float uEV; ${NOISE3} ${light} void main(){ vec2 q = gl_PointCoord * 2. - 1.; float a = smoothstep(-1.,-.3,-dot(q*vec2(1.5,1.),q)) * vA; if (a < .01) discard; gl_FragColor = vec4(airMean(vW + vec3(0., .4, 0.)) * 3.2 * uEV * a, a); ${OUT_GLSL} }` })); spray.renderOrder = 5; spray.frustumCulled = false; spray.name = "spray"; this.group.add(spray); this.small.push(spray); }
      const foam = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2).scale(f.w * 0.75, 1, 1.05).rotateY(f.rot).translate(lx + s * 0.15, -0.043, lz + c * 0.15), new THREE.ShaderMaterial({ ...PRE, uniforms: uni(S, room), vertexShader: "varying vec3 vW; varying vec2 vU; void main(){ vW = position; vU = uv * 2. - 1.; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 vW; varying vec2 vU; uniform float uEV; ${NOISE3} ${light} void main(){ float r = length(vU), a = gn(vW.xz * 7. + vU * uTime * -.0 + uTime * vec2(.9, -.7)) * .55 + gn(vW.xz * 19. - uTime * vec2(1.3, 1.1)) * .45; a = smoothstep(.34 + r * .4, .75 + r * .2, a)*smoothstep(-1.,-.35,-r) * .75; gl_FragColor = vec4(airMean(vW + vec3(0., .5, 0.)) * 1.9 * uEV * a, a); ${OUT_GLSL} }` })); foam.renderOrder = 4; this.group.add(foam); this.small.push(foam); }
    // ---- fireflies: few, slow, going out and coming on again
    { const C = CHAMBERS[cell], r = rng(300 + cell), n = [26, 70, 34, 20, 60][cell], P: number[] = [], Q: number[] = [], K: number[] = []; for (let i = 0; i < n * 3 && P.length < n * 3; i++) { const a = r() * 6.283, k = Math.sqrt(r()) * 0.95, x = C.x + Math.cos(a) * C.rx * k, z = C.z + Math.sin(a) * C.rz * k; if (inside(x, z) < 0.6) continue; const w = r() < 0.75; P.push(x, 0.35 + r() * r() * 3.6, z); Q.push(r() * 6.283, 0.5 + r() * 0.8, 0.6 + r() * 1.2); K.push(...(w ? [0.85, 1, 0.35] : [0.45, 1, 0.75])); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aQ", new THREE.Float32BufferAttribute(Q, 3)); g.setAttribute("aK", new THREE.Float32BufferAttribute(K, 3)); const m = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: uni(S, { uPx: this.px }), vertexShader: "attribute vec3 aQ, aK; uniform float uTime, uPx; varying vec3 vK; void main(){ float t = uTime * aQ.y * .8 + aQ.x; vec3 p = position + vec3(sin(t * .7) + .5 * sin(t * 1.3 + aQ.x), .5 * sin(t * .9 + 1.7), cos(t * .6 + aQ.x * 2.) + .5 * cos(t * 1.1)) * aQ.z; vec4 v = viewMatrix * vec4(p, 1.); float b = max(0., sin(t * 1.4 + aQ.x * 5.)); vK = aK * b * b * smoothstep(.3, 1.2, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(.11 * uPx / max(.4, -v.z), 3., 60.); }", fragmentShader: `varying vec3 vK; uniform float uEV; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = exp(-d * d * 60.) * 1.5 + pow(max(0., 1. - d), 3.) * .09; gl_FragColor = vec4(vK * a * uEV, 1.); ${OUT_GLSL} }` })); m.frustumCulled = false; m.renderOrder = 7; m.name = "flies"; this.group.add(m); }
    void POOLS; void LAMPS;
  }
  private marks: Record<string, number>; readonly px = { value: 600 };
  /** Lamps this cell would like lit: the stones, the gates. */
  update(state: CaveState, t: number, want: { p: THREE.Vector4; c: V3; k: number }[]) {
    const U = this.uStone.value, dim = Math.min(1, 6.6 / this.S.uEV.value); this.mine.forEach((q, i) => { const id = STONES[q.k].id, lit = !!state.stones[id], call = state.calling === id, beat = call ? 0.9 + 0.42 * Math.sin(t * 5.2) : 0, c = lit ? LIT : WAIT, k = lit ? 0.85 + beat * 0.5 : 0.42 + beat * 0.7; U[i].set(c[0], c[1], c[2], k * dim); want.push({ p: new THREE.Vector4(q.x + Math.sin(q.rot) * 1.25, 1.35, q.z + Math.cos(q.rot) * 1.25, lit ? 6 : 4.2), c, k: (lit ? 0.34 : 0.032 + beat * 0.14) * dim }); });
    for (const g of this.gates) { const o = state.gates[g.id] ?? 0; g.open.value = o; g.mesh.visible = o < 0.995; const s = this.marks[g.id]; if (s !== undefined) { const c = o > 0.5 ? OPEN : WAIT; U[s].set(c[0], c[1], c[2], (o > 0.5 ? 0.6 : 0.3) * dim); } if (o > 0.5 && s !== undefined) want.push({ p: new THREE.Vector4(g.x, 2.3, g.z, 8.5), c: OPEN, k: 0.085 * (o - 0.5) * 2 }); if (o < 0.99) want.push({ p: new THREE.Vector4(g.x, 1.6, g.z, 6), c: VEIL, k: 0.2 * (1 - o) }); }
    for (let i = 20; i < 23; i++) U[i].set(0.22, 0.7, 0.85, 0.016 + 0.010 * Math.sin(t * 0.5 + i * 2));
  }
  dispose() { this.tex.dispose(); this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); (m.material as THREE.Material)?.dispose?.(); }); }
}
/** The game's own bursts of sparks (a stone lit, a gate opened, the tree in flower), from its own points as they move. */
export function burstOf(points: THREE.Points, S: Shared): THREE.Points {
  const u = (points.material as THREE.ShaderMaterial).uniforms;
  const first = STONES[0], cueOffset = new THREE.Vector2(Math.sin(first.rot), Math.cos(first.rot)).multiplyScalar(0.34);
  const m = new THREE.Points(points.geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: u.uTime, uBurst: u.uBurst, uReward: u.uReward, uScale: u.uScale, uEV: S.uEV, uCueOffset: { value: cueOffset } },
    vertexShader: `
      attribute vec3 aColor; attribute float aSize; attribute vec4 aSeed;
      uniform float uTime, uScale, uBurst, uReward; uniform vec2 uCueOffset;
      varying vec3 vC;
      void main(){
        float ph = aSeed.x, sp = aSeed.y, a = 0., size = aSize * .55;
        vec3 p = position;
        if (aSeed.w < 4.5) {
          // Cave.ts reserves a single halo of size 4.8 for Bram. It lies either on
          // the path or at the very centre of the first slab, behind its carving.
          if (abs(aSize - 4.8) > .04 || p.y < 0.) {
            gl_Position = vec4(2., 2., 2., 1.); gl_PointSize = 1.; vC = vec3(0.); return;
          }
          if (p.y > 1.) p.xz += uCueOffset;
          a = .42 + .1 * sin(uTime * 2.2);
        } else if (aSeed.w < 5.5) {
          float f = clamp((uTime - uBurst) / 1.5, 0., 1.);
          vec3 d = normalize(vec3(sin(ph * 3.), .5 + .9 * fract(ph * 1.7), cos(ph * 5.)));
          p += d * f * 3.6 * sp - vec3(0., f * f * 2.2, 0.);
          a = (1. - f) * step(.001, f);
        } else {
          float g = uTime - uReward - aSeed.z;
          a = smoothstep(0., .09, g) * (1. - smoothstep(.19, 1.02, g));
        }
        vec4 v = viewMatrix * vec4(p, 1.);
        vC = aColor * a; gl_Position = projectionMatrix * v;
        gl_PointSize = min(size * uScale / max(.5, -v.z), 200.);
      }`,
    fragmentShader: `varying vec3 vC; uniform float uEV; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vC * (exp(-d * d * 40.) * 2. + pow(max(0., 1. - d), 3.) * .12) * uEV * .5, 1.); ${OUT_GLSL} }` })); m.frustumCulled = false; m.renderOrder = 8; return m;
}
