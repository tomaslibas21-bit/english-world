// The little cinema of the museum in the realistic look: while the film runs (cinema/), it is seen from a seat in a small old hall.
// The film itself stays as it is, pixel by pixel; round it are its deep frame, a velvet curtain that opens and closes, the light of the
// projector in the dust, seats and people, and the only light there is comes from the film: what it shows colours the hall.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import { frameSeconds } from "../turns";
import { HALL, type HallFrame } from "../../cinema/hall";
import { BEATS, FILM_SECONDS, filmRect } from "../../cinema/program";
import { Folk, type Spot } from "../folk";
import type { Tier } from "../materials";
import "./cinema.css";

// The title is a dark blue card with cream lettering over about a third of the picture.
// It is drawn by the interface, so it isn't in the projector's colour sample.
const CARD = new THREE.Vector3(0.10, 0.11, 0.11);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** The screen: how far from the eye, its middle's height, how high it is; the eye. */
const D = 6.4, UP = 2.52, HIGH = 2.5, EYE = 1.5;
const WINE = "#571f29", INDIGO = "#2a2c44";

/** Velvet hanging in folds between two places: its lower edge a little uneven. `u`: 0 to 1 along it. */
class Drape {
  readonly mesh: THREE.Mesh; private g: THREE.BufferGeometry; private n: number; private rows: number; private was = "";
  constructor(m: THREE.Material, private folds: number, private seed: number, pc: boolean, private high: number, private y: number, private z: number) { this.n = folds * (pc ? 14 : 9); this.rows = 5; const g = (this.g = new THREE.PlaneGeometry(1, 1, this.n, this.rows)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.getAttribute("position").count * 3), 3)); (g.getAttribute("position") as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage); this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; }
  /** From `a` to `b` (x); the closer together, the deeper the folds. `sway`: how far it swings (m). */
  hang(a: number, b: number, sway = 0) {
    const key = `${a.toFixed(4)}/${b.toFixed(4)}/${sway.toFixed(4)}`; if (key === this.was) return; this.was = key; const p = this.g.getAttribute("position"), c = this.g.getAttribute("color"), w = Math.abs(b - a), deep = Math.min(0.085, 0.030 + 0.020 * (this.folds / Math.max(0.3, w * 9))); let i = 0;
    for (let r = 0; r <= this.rows; r++) { const v = r / this.rows; for (let k = 0; k <= this.n; k++, i++) { const u = k / this.n, f = u * this.folds * 2 * Math.PI, s = Math.sin(this.seed + k * 0.37), g = f + 1.05 * Math.sin(u * 7.3 + this.seed) + 0.65 * Math.sin(u * 17.1 + this.seed * 2.7), /* (no fold as wide as the next one) */ wave = (0.80 + 0.20 * Math.sin(u * 11 + this.seed * 1.9)) * Math.sin(g + 0.22 * v * Math.sin(u * 23 + this.seed)) + 0.28 * Math.sin(g * 2.1 + this.seed), low = 1 + 0.35 * v; const lit = 0.16 + 0.84 * ss(-1.05, 0.85, wave) ** 1.3 * (0.82 + 0.18 * (1 - v)); c.setXYZ(i, lit, lit * 0.96, lit); p.setXYZ(i, mix(a, b, u) + sway * v * v + 0.010 * v * s, this.y + this.high * (1 - v) + (v > 0.99 ? 0.008 * s : 0), this.z + wave * deep * low); } } p.needsUpdate = c.needsUpdate = true; this.g.computeVertexNormals();
  }
}
/** Cloth, boards, plaster: small pictures of their relief, made here. */
function relief(S: number, f: (x: number, y: number) => number) { const h = new Float32Array(S * S), d = new Uint8Array(S * S * 4); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) h[y * S + x] = f(x / S, y / S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = h[y * S + ((x + 1) % S)] - h[y * S + ((x + S - 1) % S)], b = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x], i = (y * S + x) * 4; d[i] = 128 - a * 127; d[i + 1] = 128 - b * 127; d[i + 2] = 236; d[i + 3] = 255; } const t = new THREE.DataTexture(d, S, S); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; }
/** Something upholstered: half its width, height and depth, its outline a rectangle with round corners. */
function pad(w: number, h: number, d: number, n: number, m: number) { const c = (t: number, e: number) => Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** e, P: number[] = [], I: number[] = []; for (let j = 0; j <= m; j++) for (let i = 0; i < n; i++) { const b = -Math.PI / 2 + (Math.PI * j) / m, a = (i / n) * 2 * Math.PI, k = Math.abs(Math.cos(b)) ** 0.5; P.push(w * k * c(a, 0.5), h * k * c(a - Math.PI / 2, 0.5), d * c(b - Math.PI / 2, 0.7)); if (j < m) { const q = j * n + i, r = j * n + ((i + 1) % n); I.push(q, r, q + n, r, r + n, q + n); } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
/** Gives a surface what time does to it: `code` may change `alb` (its colour) by `vW` (where it is in the hall) and `vO` (where on the piece itself); `n3`: soft noise, 0 to 1. */
const NOISE = "varying vec3 vW; varying vec3 vO; float h3(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); } float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }";
function aged(m: THREE.MeshStandardMaterial, key: string, code: string) { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vW; varying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position; { vec4 q = vec4(position, 1.);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvW = (modelMatrix * q).xyz; }"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + NOISE).replace("#include <color_fragment>", `#include <color_fragment>\n{ vec3 alb = diffuseColor.rgb; ${code} diffuseColor.rgb = alb; }`); }; m.customProgramCacheKey = () => "cinema-" + key; return m; }
const hash = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };

export class Hall {
  private scene = new THREE.Scene(); private front = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(40, 1, 0.05, 60); private folk: Folk | null = null; private halves: Drape[] = []; private frame = new THREE.Group(); private lamps: THREE.PointLight[] = []; private glows: THREE.Mesh[] = []; private house: THREE.HemisphereLight; private film: THREE.PointLight[] = []; private filmF: THREE.PointLight[] = []; private houseF: THREE.HemisphereLight; private beam: THREE.Mesh; private rt = new THREE.WebGLRenderTarget(1, 1); private px = new Uint8Array(0); private col = [V3(), V3(), V3()]; private want = [V3(), V3(), V3()]; private sampled = -1; private last = 0; private wide = 0; private gone = false; private keep: { dispose(): void }[] = []; private legs: Drape[] = []; private feet: THREE.PointLight[] = []; private top: THREE.Mesh | null = null; private bulb: THREE.MeshBasicMaterial;
  private seated = false;
  private screen = { value: V3() }; private rim!: (m: THREE.MeshStandardMaterial, k: number, hair?: boolean) => THREE.MeshStandardMaterial;
  constructor(tier: Tier, at: string) {
    const pc = tier === "pc", mat = (p: THREE.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...p }); this.keep.push(m); return m; }, pile = relief(pc ? 256 : 128, (x, y) => 0.5 * hash(Math.floor(x * 256), Math.floor(y * 256)) + 0.5 * hash(Math.floor(x * 64), Math.floor(y * 128))), slats = relief(128, (x) => Math.min(1, Math.max(0, 6 * Math.abs((x * 4) % 1 - 0.5) - 0.4))); this.keep.push(pile, slats); pile.repeat.set(9, 14);
    // (velvet: dark where one looks straight at it, bright where it turns away)
    const velvet = mat({ color: new THREE.Color(WINE), roughness: 0.92, normalMap: pile, normalScale: new THREE.Vector2(0.35, 0.35), side: THREE.DoubleSide, vertexColors: true }); velvet.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", "{ float e = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); outgoingLight *= .55 + 1.5 * pow(e, 1.6); outgoingLight += diffuseColor.rgb * (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * pow(e, 3.) * 1.4; }\n#include <opaque_fragment>"); };
    const wall = mat({ color: new THREE.Color(INDIGO), roughness: 0.85 }), wood = mat({ color: new THREE.Color("#5a3820"), roughness: 0.5 }), brass = mat({ color: new THREE.Color("#c79a4a"), roughness: 0.32, metalness: 0.9 }), dark = mat({ color: new THREE.Color("#050507"), roughness: 1 }), black = mat({ color: new THREE.Color("#010102"), roughness: 1 }), seat = mat({ color: new THREE.Color("#74262b"), roughness: 0.95, vertexColors: true, normalMap: pile, normalScale: new THREE.Vector2(0.3, 0.3) }), slat = mat({ color: new THREE.Color("#4b2f1c"), roughness: 0.6, normalMap: slats }); this.bulb = new THREE.MeshBasicMaterial({ color: "#000000" }); this.keep.push(this.bulb);
    // (against a bright screen one sees edges: along the tops of seats, heads and shoulders its light comes round, in the film's own colour)
    const rim = (m: THREE.MeshStandardMaterial, k: number, hair = false) => { const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was.call(m, s, r); s.uniforms.uScreen = this.screen; s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uScreen;").replace("#include <opaque_fragment>", `{ vec3 rn = normalize(normal); float e = 1. - abs(dot(rn, normalize(vViewPosition))); outgoingLight += uScreen * (diffuseColor.rgb * .8 + .05) * (pow(e, 2.6) * 2.9 + pow(e, 8.) * 5.) * smoothstep(-.35, .75, rn.y + abs(rn.x) * .45) * ${k.toFixed(2)}${hair ? " * (int(vSl + .5) == 1 ? .38 : 1.)" : ""}; }\n#include <opaque_fragment>`); }; return m; }; rim(seat, 1); rim(wood, 0.6); this.rim = rim;
    // (velvet: brushed one way and the other, so it lies in lighter and darker clouds, drawn out along its folds; a double hem at its foot)
    aged(velvet, "velvet", `float a = n3(vec3(vW.x * 9., vW.y * 1.7, vW.z * 9.)), b = n3(vec3(vW.x * 46., vW.y * 5., vW.z * 46.)), c = n3(vW * vec3(210., 120., 210.)); alb *= .62 + .42 * a + .26 * b + .16 * c; float hem = vW.y - ${(UP - HIGH / 2 - 0.22).toFixed(3)}; alb *= mix(.72, 1., smoothstep(.0, .13, hem)) * (1. - .5 * smoothstep(-.006,0.,-abs(hem-.13)));`);
    // (a seat's back: piping sewn round it, padded in five channels, the pile rubbed pale where hands and shoulders have been for forty years)
    aged(seat, "seat", `float up = vO.y - .70, x = vO.x; vec2 q = abs(vec2(x, up)) - vec2(.262, .325) + .13; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - .13; if (vO.y > .48) { alb *= 1. - .55 * smoothstep(-.01,-.003,-abs(d+.034)); alb *= 1. + .5 * smoothstep(-.007, 0., -abs(d + .021)); float ch = abs(fract(x / .098 + .5) - .5) * .098; alb *= mix(1., .55 + .45 * smoothstep(.0, .012, ch), step(d, -.036)); } float a = n3(vW * vec3(16., 22., 16.)), b = n3(vW * vec3(60., 48., 60.)), c = n3(vW * 260.); alb *= .66 + .34 * a + .22 * b + .18 * c; float worn = smoothstep(.17, .33, up + .10 * (a - .5)) * smoothstep(.30, .62, b * .5 + a * .5); alb = mix(alb, vec3(dot(alb, vec3(.5, .35, .15))) * vec3(1.55, 1.12, 1.02), .34 * worn);`);
    aged(wood, "wood", `float g = n3(vec3(vW.x * 7., vW.y * 95., vW.z * 7.)), k = n3(vec3(vW.x * 2.3, vW.y * 21., 3.)), l = n3(vW * vec3(5., 4., 5.)); alb *= .55 + .42 * g + .38 * k + .22 * l; float sc = smoothstep(.70, .78, n3(vec3(vW.x * 13., vW.y * 60., 9.))) * smoothstep(.5, .7, l); alb = mix(alb, alb * 1.5 + .006, .22 * sc);`);
    aged(slat, "slat", `alb *= .70 + .30 * n3(vec3(vW.z * 30., vW.y * 3., 1.)) + .25 * n3(vW * 4.);`);
    aged(wall, "wall", `float a = n3(vW * 2.1), b = n3(vW * 9.), c = n3(vW * 55.); alb *= .74 + .30 * a + .16 * b + .10 * c;`);
    const S = this.scene, F = this.frame, box = (p: THREE.Object3D, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) => { const g = new THREE.BoxGeometry(w, h, d), o = new THREE.Mesh(g, m); this.keep.push(g); o.position.set(x, y, z); p.add(o); return o; }; S.background = new THREE.Color("#030308"); S.add(F);
    // ---- walls, ceiling, floor with its middle aisle
    for (const s of [-1, 1]) { box(S, wall, 0.2, 5.4, 12, s * 4.6, 2.7, -3); box(S, slat, 0.06, 1.5, 12, s * 4.47, 0.95, -3); box(S, brass, 0.07, 0.03, 12, s * 4.46, 1.72, -3); } box(S, wall, 9.4, 0.2, 12, 0, 5.3, -3); for (let i = 0; i < 6; i++) box(S, wood, 9, 0.22, 0.18, 0, 5.12, -1.2 - i * 1.15); box(S, dark, 9.4, 0.1, 13, 0, -0.05, -3);
    // ---- sconces on the walls and small lamps in the ceiling, for before and after
    for (const s of [-1, 1]) for (const z of [-2.6, -5.2]) { const g = new THREE.CylinderGeometry(0.10, 0.055, 0.30, 20, 1, true), o = new THREE.Mesh(g, this.bulb); o.position.set(s * 4.38, 2.7, z); this.keep.push(g); S.add(o); this.glows.push(o); box(S, brass, 0.08, 0.05, 0.12, s * 4.42, 2.53, z); const l = new THREE.PointLight("#ffb873", 0, 7, 1.8); l.position.set(s * 4.05, 2.95, z); S.add(l); this.lamps.push(l); }
    for (const x of [-1.5, 0, 1.5]) for (const z of [-3.2, -4.9]) { const g = new THREE.CircleGeometry(0.055, 18).rotateX(Math.PI / 2), o = new THREE.Mesh(g, this.bulb); this.keep.push(g); o.position.set(x, 5.195, z); S.add(o); }
    this.house = new THREE.HemisphereLight("#c9c4d8", "#6a5a58", 0.03); S.add(this.house); for (let i = 0; i < 3; i++) { const l = new THREE.PointLight("#ffffff", 0, 11, 1.6); S.add(l); this.film.push(l); const f = new THREE.PointLight("#ffffff", 0, 9, 1.6); this.front.add(f); this.filmF.push(f); } this.houseF = new THREE.HemisphereLight("#ffd9b0", "#7a3a30", 0.03); this.front.add(this.houseF); for (const [x, y, z, k] of [[-1.3, UP - HIGH / 2 - 0.1, -D + 0.95, 1], [1.3, UP - HIGH / 2 - 0.1, -D + 0.95, 1], [0, UP + HIGH / 2 + 0.7, -D + 1.7, 2.6]]) { const l = new THREE.PointLight("#ffc791", 0, 6, 1.4); l.position.set(x, y, z); l.userData.k = k; this.front.add(l); this.feet.push(l); }
    // ---- the wall with the screen: built for its shape in `fit`
    this.mats = { velvet, wall, wood, brass, dark: black, tin: mat({ color: new THREE.Color("#2b2622"), roughness: 0.46, metalness: 0.55 }) }; this.pc = pc; for (const s of [0, 1]) { const d = new Drape(velvet, 11, s * 5 + 1, pc, HIGH + 0.62, UP - HIGH / 2 - 0.22, -D + 0.30); this.halves.push(d); this.front.add(d.mesh); const l = new Drape(velvet, 4, s * 3 + 7, pc, HIGH + 0.66, UP - HIGH / 2 - 0.24, -D + 0.38); this.legs.push(l); F.add(l.mesh); }
    // ---- seats: three rows, people in some of them
    const sit: Spot[] = [], who: [string, number, number, string, string][] = [["luis", 0, 1, "#51607a", "#1d1512"], ["ana", 0, 2, "#8a5a5e", "#2a1a12"], ["ines", 0, 5, "#8d7a52", "#160f0c"], ["mark", 0, 3, "#6b6f58", "#20160f"], ["gael", 1, 0, "#4f6a72", "#2e2016"], ["pili", 2, 4, "#59625e", "#241810"], ["maggie", 1, 4, "#7a6282", "#a7a29a"], ["frank", 1, 5, "#6a6a5c", "#8e8a84"], ["sophie", 2, 2, "#6a5078", "#5e4028"]], back = pad(0.262, 0.325, 0.055, pc ? 40 : 28, pc ? 10 : 7).translate(0, 0.70, 0), shell = pad(0.238, 0.245, 0.030, pc ? 36 : 24, pc ? 8 : 5).translate(0, 0.605, 0.050), plate = new THREE.BoxGeometry(0.055, 0.032, 0.004).translate(0, 0.775, 0.098), base = pad(0.235, 0.20, 0.075, 24, 6).rotateX(Math.PI / 2).translate(0, 0.38, -0.22), edge = (g: THREE.BufferGeometry) => { const a = g.getAttribute("position"), c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const v = 0.35 + 0.65 * ss(0.36, 0.86, a.getY(i)); c.fill(v, i * 3, i * 3 + 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; }, arm = new THREE.BoxGeometry(0.05, 0.03, 0.40).translate(0.29, 0.62, -0.17), foot = new THREE.BoxGeometry(0.04, 0.60, 0.10).translate(0.29, 0.30, -0.1), N = 21, at4 = new THREE.Matrix4(); for (const g of [back, shell, plate]) { const p = g.getAttribute("position"); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) - 0.55 * x * x + 0.13 * (y - 0.42)); } g.computeVertexNormals(); } /* (bent round one's back, leaning) */ this.keep.push(back, shell, plate, base, arm, foot);
    const inst = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.InstancedMesh(g, m, N); o.frustumCulled = false; S.add(o); return o; }, sets = [inst(edge(back), seat), inst(edge(base), seat), inst(arm, wood), inst(foot, dark), inst(shell, wood), inst(plate, brass)]; for (let i = 0; i < N; i++) { const row = Math.floor(i / 7), x = ((i % 7) - 3) * 0.58 + (row % 2) * 0.29 - 0.14; at4.makeTranslation(x, 0, -4.45 + row * 1.0); for (const o of sets) o.setMatrixAt(i, at4); const q = 0.72 + 0.4 * hash(i, 3); for (const o of sets.slice(0, 2)) o.setColorAt(i, new THREE.Color(q, q * (0.94 + 0.1 * hash(i, 5)), q)); }
    for (const [w, row, c, top, hair] of who) sit.push({ who: w, x: (c - 3) * 0.58 + (row % 2) * 0.29 - 0.14, z: -4.62 + row, rot: Math.PI, move: "sit", seat: 0.43, t: c * 2.3 + row, busy: { do: (c + row) % 4 === 1 ? "drink" : "rest" }, wear: { top, hair } });
    void Folk.load({ shapes: `${at}folk${pc ? "" : "-s"}.bin`, man: `${at}man-skin.webp`, woman: `${at}woman-skin.webp` }, tier, sit, undefined, () => 0).then((f) => { if (this.gone) { f.dispose(); return; } for (const [i, o] of f.people.entries()) { const [, , , top, hair] = who[i], C = [i % 3 ? "#9a6a4c" : "#7c4f36", hair, top, "#23252c", "#1a1a1a"].map((c) => { const k = new THREE.Color(c); return V3(k.r, k.g, k.b); }), m = mat({ roughness: 0.78, side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.uniforms.uC = { value: C }; s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aK; attribute vec3 color; varying vec3 vCo; varying float vSl; varying vec3 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvCo = color; vSl = aK.y; vAt = position;"); s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uC[5]; varying vec3 vCo; varying float vSl; varying vec3 vAt;").replace("#include <color_fragment>", "int sl = int(vSl + .5); diffuseColor.rgb = uC[sl] * (sl == 0 ? vec3(1.) : vCo * 2.4); if (sl == 1) { float an = atan(vAt.x, vAt.z) * 90. + 3. * sin(vAt.y * 21. + vAt.x * 9.), i = floor(an), f = smoothstep(0., 1., fract(an)), s0 = fract(sin(i * 12.9898) * 43758.5), s1 = fract(sin((i + 1.) * 12.9898) * 43758.5); diffuseColor.rgb = uC[1] * mix(1.35, dot(vCo, vec3(.8)), .6) * (.72 + .5 * mix(s0, s1, f)); }").replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif (int(vSl + .5) == 1) normal = normalize(normal + vec3(0., .55, .75));" /* (hair takes the light as one head of it, not lock by lock) */); }; this.rim(m, 1.25, true); m.customProgramCacheKey = () => "cinema-people"; for (const q of [o.near, o.far]) if (q) q.material = m; } S.add(f.group); this.folk = f; }).catch((e) => console.warn("the cinema's people", e));
    // ---- the projector's light in the dust: a pyramid from over one's head to the screen
    { const g = new THREE.BufferGeometry(), P: number[] = [], U: number[] = [], I: number[] = [], L = pc ? 9 : 5; for (let k = 0; k < L; k++) { const v = (k + 0.5) / L * 2 - 1, n = P.length / 3; for (const [x, y, z, e] of [[-0.02, 0, 1, 0], [0.02, 0, 1, 0], [-1, v, 0, 1], [1, v, 0, 1]]) { P.push(x, y, z); U.push(x * (e || 50), e, v); } I.push(n, n + 1, n + 2, n + 1, n + 3, n + 2); } g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("aU", new THREE.Float32BufferAttribute(U, 3)); g.setIndex(I); this.keep.push(g);
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false, uniforms: { uT: { value: 0 }, uC: { value: V3(1, 1, 1) }, uW: { value: new THREE.Vector2(2, 1) }, uL: { value: L } }, vertexShader: "attribute vec3 aU; varying vec3 vU; varying vec3 vP; uniform vec2 uW; void main(){ vU = aU; float s = 1. - position.z; vec3 p = vec3(position.x * mix(1., uW.x, s), mix(4.55, " + UP.toFixed(2) + " + position.y * uW.y, s), mix(1.6, " + (-D).toFixed(2) + ", s)); vP = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }", fragmentShader: "varying vec3 vU; varying vec3 vP; uniform float uT, uL; uniform vec3 uC; float h(vec3 p){ return fract(sin(dot(p, vec3(41.3, 289.1, 77.7))) * 43758.5); } float n(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); } void main(){ float e=smoothstep(-1.,-.82,-abs(vU.x)), d = n(vP * vec3(1.6, 2.2, .8) + vec3(uT * .05, -uT * .03, uT * .06)) * .6 + n(vP * vec3(4., 5., 2.) + vec3(-uT * .09, uT * .05, 0.)) * .4, a = (.35 + 1.1 * smoothstep(.35, .8, d)) * e * mix(1., .30, vU.y); gl_FragColor = vec4(uC * a * .34 / uL, 1.); }" }); this.keep.push(m); this.beam = new THREE.Mesh(g, m); this.beam.frustumCulled = false; this.beam.renderOrder = 6; S.add(this.beam); }
  }
  /** The black cloth round the picture: a glow of the picture's own light next to its edge, dying away within a hand's breadth or two. */
  private glow: THREE.ShaderMaterial | null = null;
  private halo(w: number) { this.glow ??= new THREE.ShaderMaterial({ toneMapped: false, uniforms: { uL: { value: this.col[0] }, uM: { value: this.col[1] }, uR: { value: this.col[2] }, uOn: { value: 0 }, uHalf: { value: new THREE.Vector2(1, 1) } }, vertexShader: "varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }", fragmentShader: "varying vec2 vP; uniform vec3 uL, uM, uR; uniform float uOn; uniform vec2 uHalf; void main(){ vec2 q = max(abs(vP) - uHalf, 0.); float d = length(q), t = clamp(vP.x / uHalf.x, -1., 1.); vec3 c = t < 0. ? mix(uM, uL, -t) : mix(uM, uR, t); float n = fract(sin(dot(floor(vP * 420.), vec2(12.98, 78.23))) * 43758.5); gl_FragColor = vec4(c * uOn * (.34 * exp(-d * 26.) + .115 * exp(-d * 5.5)) * (.92 + .16 * n) + vec3(.010, .010, .014) * (.9 + .2 * n), 1.); }" }); this.glow.uniforms.uHalf.value.set(w / 2, HIGH / 2); return this.glow; }
  /** A lamp's shade of milk glass, open above: brightest where the bulb sits, darker towards its rims and sides. */
  private shade() { const g = new THREE.LatheGeometry([[0.018, 0], [0.044, 0.016], [0.062, 0.05], [0.067, 0.09], [0.061, 0.14], [0.066, 0.175], [0.080, 0.20]].map(([a, b]) => new THREE.Vector2(a, b)), this.pc ? 28 : 14), p = g.getAttribute("position"), c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const y = p.getY(i), side = Math.abs(p.getX(i)) / 0.08, v = (0.34 + 0.75 * Math.exp(-(((y - 0.075) / 0.06) ** 2))) * (1 - 0.45 * side * side); c.set([v, v * (0.93 + 0.07 * v), v * (0.82 + 0.16 * v)], i * 3); } g.setAttribute("color", new THREE.BufferAttribute(c, 3)); return g; }
  private milk = new THREE.MeshBasicMaterial({ color: "#000000", side: THREE.DoubleSide, vertexColors: true });
  private exit = (() => { const c = document.createElement("canvas"); c.width = 256; c.height = 92; const g = c.getContext("2d")!; g.fillStyle = "#0b5a38"; g.fillRect(0, 0, 256, 92); g.fillStyle = "#dff6e2"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "700 54px Arial, sans-serif"; g.fillText(EDITION.id === "en" ? "EXIT" : "SALIDA", 128, 49); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(0.55, 0.55, 0.55) }); })();
  /** Who whispers to whom, and when somebody laughs (seconds of the film): a look to the side now and then, shoulders that shake. */
  private lively(t: number) {
    const P = this.folk?.people; if (!P) return; const with_: [number, number][] = [[6, 7], [0, 1]]; for (const [n, [a, b]] of with_.entries()) { const u = (t + 9 * n) % 23, A = P[a], B = P[b]; if (!A || !B) continue; A.passes = u > 6 && u < 9.2 ? { x: B.x, z: B.z - 0.25 } : null; B.passes = u > 7.1 && u < 10.4 ? { x: A.x, z: A.z - 0.25 } : null; }
    for (const [i, o] of P.entries()) { const u = (t + i * 0.23 + (i % 3) * 0.4) % 19 - 13, e = i % 4 === 3 ? 0 : ss(0, 0.25, u) * ss(1.9, 1.0, u); o.s.y = e * 0.011 * Math.abs(Math.sin(u * 13 + i)); }
  }
  private mats: Record<"velvet" | "wall" | "wood" | "brass" | "dark" | "tin", THREE.Material>; private pc: boolean; private built: THREE.Object3D[] = [];
  /** The frame round a screen `w` wide: masking, columns with brass, the stage's edge, a valance with its fringe, the gathered curtain at its sides. */
  private fit(w: number) {
    if (Math.abs(w - this.wide) < 0.01) return; this.wide = w; for (const o of this.built) { o.removeFromParent(); (o as THREE.Mesh).geometry?.dispose(); } this.built = []; const M = this.mats, F = this.frame, add = (m: THREE.Material, g: THREE.BufferGeometry, x: number, y: number, z: number) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); F.add(o); this.built.push(o); return o; }, box = (m: THREE.Material, bw: number, bh: number, bd: number, x: number, y: number, z: number) => add(m, new THREE.BoxGeometry(bw, bh, bd), x, y, z), X = w / 2 + 0.46, y0 = UP - HIGH / 2, y1 = UP + HIGH / 2;
    add(this.halo(w), new THREE.PlaneGeometry(X * 2 + 0.2, HIGH + 1.1), 0, UP, -D - 0.02); for (const s of [-1, 1]) { box(M.wall, 4.6 - X, 5.3, 0.5, s * (X + (4.6 - X) / 2), 2.65, -D + 0.30); box(M.brass, 0.035, y1 + 0.42 - (y0 - 0.26), 0.03, s * (X + 0.02), (y1 + y0 + 0.16) / 2, -D + 0.565); box(M.wood, 0.16, y1 + 0.5 - (y0 - 0.3), 0.06, s * (X + 0.12), (y1 + y0 + 0.2) / 2, -D + 0.56); } box(M.wall, X * 2, 5.3 - (y1 + 0.42), 0.5, 0, (5.3 + y1 + 0.42) / 2, -D + 0.30);
    box(M.wood, 9.2, 0.07, 1.0, 0, y0 - 0.27, -D + 0.35); box(M.brass, 9.2, 0.022, 0.012, 0, y0 - 0.262, -D + 0.857); box(M.wall, 9.2, y0 - 0.3, 0.9, 0, (y0 - 0.3) / 2, -D + 0.35); for (let i = 0; i < 11; i++) { const g = new THREE.SphereGeometry(0.024, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2); add(this.bulb, g, (i - 5) * 0.44, y0 - 0.222, -D + 0.755); /* (a tin hood towards the audience, as footlights have: only its edge is bright) */ add(M.tin, new THREE.SphereGeometry(0.044, 18, 8, 0, Math.PI, 0, Math.PI / 2), (i - 5) * 0.44, y0 - 0.236, -D + 0.762); }
    // (under the stage: panels of wood in their frames, a line of brass along the foot)
    { const H = y0 - 0.305, n = 14, pw = 9.2 / n, q: [number, number, number, number, number, number][] = [[9.2, 0.075, 0.03, 0, H - 0.04, 0.812], [9.2, 0.12, 0.034, 0, 0.06, 0.814]]; for (let i = 0; i <= n; i++) q.push([0.075, H, 0.026, -4.6 + i * pw, H / 2, 0.81]); for (let i = 0; i < n; i++) q.push([pw - 0.20, H - 0.30, 0.022, -4.6 + (i + 0.5) * pw, H / 2 + 0.02, 0.806], [pw - 0.25, H - 0.35, 0.036, -4.6 + (i + 0.5) * pw, H / 2 + 0.02, 0.806]); const o = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.wood, q.length), t = new THREE.Matrix4(); q.forEach(([a, b, c, x, y, z], i) => o.setMatrixAt(i, t.makeScale(a, b, c).setPosition(x, y, -D + z))); o.frustumCulled = false; F.add(o); this.built.push(o); box(M.brass, 9.2, 0.012, 0.01, 0, 0.128, -D + 0.832); }
    // beside it, as in every old house: boards with grooves, a lamp of milk glass on a brass arm, the way out in green
    for (const s of [-1, 1]) { /* (the sides of the opening: in the shade of the curtain) */ box(M.dark, 0.012, 5.3, 0.51, s * (X - 0.002), 2.65, -D + 0.30); for (let i = 0; i < 4; i++) box(M.wood, 0.020, y1 - y0 + 0.5, 0.022, s * (X + 0.12) + (i - 1.5) * 0.036, UP + 0.04, -D + 0.598); const q = s * (X + 0.13); box(M.brass, 0.075, 0.24, 0.018, q, UP + 0.10, -D + 0.618); box(M.brass, 0.02, 0.02, 0.12, q, UP + 0.07, -D + 0.68); add(this.milk, this.shade(), q, UP + 0.08, -D + 0.74); const x = s * (X + 0.60); for (let i = 0; i < 7; i++) box(M.wood, 0.052, y1 - y0 + 0.55, 0.03, x + (i - 3) * 0.066, UP + 0.02, -D + 0.565); for (const y of [y0 - 0.24, y1 + 0.31]) box(M.wood, 0.56, 0.09, 0.07, x, y, -D + 0.57); box(M.brass, 0.09, 0.26, 0.018, x, UP + 0.33, -D + 0.60); box(M.brass, 0.022, 0.022, 0.14, x, UP + 0.30, -D + 0.67); const g = this.shade(); add(this.milk, g, x, UP + 0.31, -D + 0.74); }
    { const o = add(this.exit, new THREE.PlaneGeometry(0.40, 0.145), X + 0.60, UP + 0.92, -D + 0.632); o.name = "exit"; box(M.dark, 0.44, 0.18, 0.05, X + 0.60, UP + 0.92, -D + 0.60); }
    /* (the board the valance hangs from) */ box(M.wood, X * 2 + 0.34, 0.15, 0.20, 0, y1 + 0.51, -D + 0.63); box(M.wood, X * 2 + 0.42, 0.04, 0.26, 0, y1 + 0.60, -D + 0.63); box(M.brass, X * 2 + 0.34, 0.014, 0.012, 0, y1 + 0.445, -D + 0.735);
    // the valance: swags of velvet with a gold fringe under them
    { const n = Math.max(3, Math.round(X * 2 / 0.78)), sw = (X * 2) / n, A = this.pc ? 16 : 10, R = 6, P: number[] = [], I: number[] = [], B: number[] = [], J: number[] = []; for (let j = 0; j < n; j++) { const o = P.length / 3, q = B.length / 3; for (let r = 0; r <= R; r++) for (let a = 0; a <= A; a++) { const u = a / A, v = r / R, dip = Math.sin(u * Math.PI) ** 0.8; P.push(-X + (j + u) * sw, y1 + 0.46 - v * (0.17 + 0.25 * dip), -D + 0.50 + 0.035 * Math.sin(v * 17 + dip * 2.2) * dip + 0.07 * dip); } for (let a = 0; a <= A; a++) { const u = a / A, dip = Math.sin(u * Math.PI) ** 0.8, y = y1 + 0.46 - (0.17 + 0.25 * dip), z = -D + 0.505 + 0.07 * dip; B.push(-X + (j + u) * sw, y, z, -X + (j + u) * sw, y - 0.045, z); } for (let r = 0; r < R; r++) for (let a = 0; a < A; a++) { const k = o + r * (A + 1) + a; I.push(k, k + A + 1, k + 1, k + 1, k + A + 1, k + A + 2); } for (let a = 0; a < A; a++) { const k = q + a * 2; J.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } const mk = (p: number[], i: number[]) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(p.flatMap((_, k) => k % 3 ? [] : [p[k] * 0.7, p[k + 1] * 0.7]), 2)); g.setIndex(i); g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(p.length).fill(0.75), 3)); g.computeVertexNormals(); return g; }; add(M.velvet, mk(P, I), 0, 0, 0); add(M.brass, mk(B, J), 0, 0, 0); void this.top; }
    this.legs[0].hang(-X + 0.01, -X + 0.40); this.legs[1].hang(X - 0.01, X - 0.40); (this.beam.material as THREE.ShaderMaterial).uniforms.uW.value.set(w / 2, HIGH / 2);
  }
  /** What the film shows just now, left, middle and right: the hall's light. */
  private read(f: HallFrame) {
    const r = f.renderer, was = r.getRenderTarget(), k = r.getPixelRatio(), aspect = f.rect.aspect;
    // On phones the film keeps the sandwich at least 29 CSS pixels wide. At 16 pixels
    // it would fill the light sample and colour the entire hall like a loaf of bread.
    const width = this.pc ? 16 : 160, height = Math.round(width / aspect);
    const W = Math.max(1, Math.round(width * k)), H = Math.max(1, Math.round(height * k));
    this.rt.setSize(W, H);
    if (this.px.length < W * H * 4) this.px = new Uint8Array(W * H * 4);
    try {
      r.setRenderTarget(this.rt);
      f.film({ aspect, width, height, left: 0, top: 0, bottom: 0 }, true);
      r.readRenderTargetPixels(this.rt, 0, 0, W, H, this.px);
    } finally { r.setRenderTarget(was); }
    const count = [0, 0, 0];
    for (const c of this.want) c.setScalar(0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const j = Math.floor(x * 3 / W), i = (y * W + x) * 4, c = this.want[j];
      c.x += this.px[i]; c.y += this.px[i + 1]; c.z += this.px[i + 2]; count[j]++;
    }
    this.want.forEach((v, j) => v.multiplyScalar(1 / (255 * Math.max(1, count[j]))));
  }
  draw(f: HallFrame) {
    const { renderer: r, width: W, height: H, rect: q, time: t } = f, now = performance.now(), dt = this.last && !f.still ? frameSeconds(now - this.last) : 0; this.last = now; const w = HIGH * q.aspect, s = q.height / HIGH, cam = this.cam; this.fit(w);
    // the eye looks straight ahead: so the screen is exactly where the film's picture lies on the glass
    const ax = q.left + q.width / 2, ay = q.top + q.height / 2 + (UP - EYE) * s; cam.position.set(0, EYE, 0); cam.rotation.set(0, 0, 0); cam.aspect = W / H; cam.fov = (2 * Math.atan(H / s / 2 / D) * 180) / Math.PI; cam.setViewOffset(W, H, W / 2 - ax, H / 2 - ay, W, H); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    // before: lamps on, the curtain closed; it opens as they go down. At the end the other way round
    // A storyboard may have just one exposure for the entire title. Start it with the screen clear.
    // Leave time to see the shared sandwich, then bring the lamps back before the last exposure.
    const left = FILM_SECONDS - t;
    const open = f.still ? 1 : Math.min(ss(0.12, 1.12, t), ss(0.15, 1.15, left));
    const lamps = f.still ? 0 : Math.max(ss(1, 0.1, t), ss(1, 0.1, left));
    // Keep the title and final fade behind the velvet too. The game positions its own controls and targets.
    document.documentElement.style.setProperty("--cinema-mask", (50 * (1 - open)).toFixed(2) + "%");
    // Sample by film time. A held picture, a slow frame or a new showing need not wait for four more draws.
    if (f.still || t < this.sampled || t - this.sampled >= 0.15 || (this.sampled < BEATS.title && t >= BEATS.title)) {
      this.read(f);
      this.sampled = t;
      if (t < BEATS.title) for (const c of this.want) c.lerp(CARD, 0.32);
    }
    for (let i = 0; i < 3; i++) {
      this.col[i].lerp(this.want[i], dt ? 1 - Math.exp(-dt * 9) : 1);
      const x = (i - 1) * w * 0.32;
      for (const [L, k] of [[this.film, 8.5 * open], [this.filmF, 6 * open]] as const) {
        L[i].color.setRGB(this.col[i].x, this.col[i].y, this.col[i].z);
        L[i].intensity = k;
        L[i].position.set(x, UP, -D + (L === this.film ? 0.95 : 1.5));
      }
    }
    for (const l of this.lamps) l.intensity = 26 * lamps; const lum = this.col.reduce((a, c) => a + c.x * 0.3 + c.y * 0.6 + c.z * 0.1, 0) / 3; this.house.intensity = 0.06 + (W < H ? 1.45 : 0.95) * lum * open + 2.6 * lamps; this.milk.color.setRGB(0.020 + 0.05 * lum * open + 1.55 * lamps, 0.018 + 0.06 * lum * open + 1.18 * lamps, 0.016 + 0.07 * lum * open + 0.78 * lamps); if (this.glow) this.glow.uniforms.uOn.value = open; this.lively(t); this.houseF.intensity = 0.05 + 1.5 * lamps; for (const l of this.feet) l.intensity = (l.userData.k as number) * 3.4 * lamps; this.bulb.color.setRGB(0.05 + 5 * lamps, 0.03 + 3.3 * lamps, 0.015 + 1.7 * lamps); const u = (this.beam.material as THREE.ShaderMaterial).uniforms; u.uT.value += dt; u.uC.value.set(0, 0, 0); for (const c of this.col) u.uC.value.add(c); u.uC.value.multiplyScalar(open / 3); this.screen.value.copy(u.uC.value).multiplyScalar(0.95); this.beam.visible = open > 0.01;
    if (this.folk) {
      // The first view is a cut to a seated audience. Initialise all their poses together.
      this.folk.update(this.seated ? dt : 0, cam, null);
      this.seated = true;
    }
    const X = w / 2 + 0.45, end = mix(-0.02, w / 2 + 0.20, open), sway = f.still ? 0 : 0.10 * Math.sin(open * Math.PI) ; this.halves[0].hang(-X, -end, -sway); this.halves[1].hang(X, end, sway);
    const tone = r.toneMapping, ev = r.toneMappingExposure, auto = r.autoClear, shadows = r.shadowMap.enabled;
    try {
      r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.5;
      r.shadowMap.enabled = false; r.setRenderTarget(null); r.autoClear = true;
      r.render(this.scene, cam);
      r.toneMapping = tone; r.toneMappingExposure = ev;
      f.film(q, true);
      if (open < 0.999) {
        r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1.5; r.autoClear = false;
        // Only the film used another camera. Keep the depth of the audience in front of the hem.
        r.setScissor(q.left, q.bottom, q.width, q.height);
        r.setScissorTest(true); r.clearDepth(); r.setScissorTest(false);
        r.render(this.front, cam);
      }
    } finally {
      r.toneMapping = tone; r.toneMappingExposure = ev; r.autoClear = auto; r.shadowMap.enabled = shadows;
    }
  }
  dispose() { this.gone = true; this.folk?.dispose(); for (const o of this.keep) o.dispose(); this.glow?.dispose(); this.milk.dispose(); this.exit.map?.dispose(); this.exit.dispose(); for (const o of this.built) (o as THREE.Mesh).geometry.dispose(); for (const d of [...this.halves, ...this.legs]) d.mesh.geometry.dispose(); this.rt.dispose(); }
}

/** Has the hall ready while one is in the museum; what it returns takes it away again. */
export function openHall(tier: Tier, at: string): () => void {
  /* (on a wide screen the picture a little smaller: so one sees that one sits in a cinema) */ HALL.rect = (w, h) => { const q = filmRect(w, h); if (q.aspect < 1.5 || h < 560) return q; const height = Math.round(q.height * 0.78), width = Math.round(height * q.aspect), top = q.top + Math.round((q.height - height) * 0.52); return { aspect: q.aspect, width, height, left: Math.floor((w - width) / 2), top, bottom: h - top - height }; };
  // Load the audience while walking to the seats, before the opening shot.
  const hall = new Hall(tier, at);
  HALL.draw = (f) => hall.draw(f);
  return () => {
    hall.dispose();
    document.documentElement.style.removeProperty("--cinema-mask");
    HALL.draw = HALL.rect = null;
  };
}
