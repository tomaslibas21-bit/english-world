// Lawns with real blades: small tufts that stand on a fine net round the camera, wherever the ground is grass, and sink
// into the lawn towards the net's edge, so none ever pops up. The graphics card puts them in place by itself.
import * as THREE from "three";
import { cells } from "../thrift";
import { still } from "../squeeze";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { SHEET, SPRIG, type Sheet } from "./leaves";
import { rng } from "../kit";
import { WALK_Y } from "../town/ground";
import { LOTS } from "../town/plan";
import type { Bed } from "../plants";
import { leafMaterial, patchMaterial, solidMaterial, type Light } from "./look";
import { plainStrokes } from "../shaders/stroke";
import { bits } from "../turns";

/** the town from above: where grass grows (red) and how high the ground is there (green, in half metres) */
const MAP = { x: -116, z: -88, w: 302, d: 186 };
export interface Lawn {
  dispose(): void;
  /** Any grass in the five by five metres round this square? */
  near(x: number, z: number): boolean;
  blades?: (x: number, z: number) => void;
  map: THREE.Texture; /** is there grass at this place, and `m` metres round it? */ on(x: number, z: number, m?: number): boolean; /** marks the beds (blue): no grass there */ dig(beds: Bed[]): void }
/** (The page doesn't wait for the graphics card: it is asked for its picture and goes on when that has come.) */
export async function findLawns(r: THREE.WebGLRenderer, town: THREE.Object3D, pc: boolean): Promise<Lawn> {
  const W = pc ? 2048 : 1024, H = Math.round((W * MAP.d) / MAP.w / 4) * 4, rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter }), cam = new THREE.OrthographicCamera(-MAP.w / 2, MAP.w / 2, MAP.d / 2, -MAP.d / 2, 0.1, 3); cam.position.set(MAP.x + MAP.w / 2, 0.75, MAP.z + MAP.d / 2); cam.up.set(0, 0, -1); cam.lookAt(MAP.x + MAP.w / 2, 0, MAP.z + MAP.d / 2); cam.updateMatrixWorld(true);
  const mk = (red: number) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: "varying float y; void main(){ vec4 w = modelMatrix * vec4(position, 1.); y = w.y; gl_Position = projectionMatrix * viewMatrix * w; }", fragmentShader: `varying float y; void main(){ gl_FragColor = vec4(${red.toFixed(1)}, clamp(y * 2., 0., 1.), 0., 1.); }`, toneMapped: false }), yes = mk(1), no = mk(0);
  const draw = (sc: THREE.Scene, clear: boolean) => { const keep = r.getRenderTarget(), sh = r.shadowMap.enabled, cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha(), ac = r.autoClear; r.shadowMap.enabled = false; r.autoClear = false; r.setClearColor(0, 1); r.setRenderTarget(rt); if (clear) r.clear(); else r.clearDepth(); r.render(sc, cam); r.setRenderTarget(keep); r.setClearColor(cc, ca); r.autoClear = ac; r.shadowMap.enabled = sh; };
  const own = new THREE.Group(), sc = new THREE.Scene(), was: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [], up = town.parent; town.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { was.push([m, m.material]); m.material = (m.material as THREE.Material).name === "real-grass" ? yes : no; } }); for (const l of LOTS) { const b = new THREE.Mesh(new THREE.PlaneGeometry(l.w + 0.3, l.d + 0.3).rotateX(-Math.PI / 2), no); b.position.set(l.x, 0.6, l.z); own.add(b); }
  sc.add(town, own); await bits(plainStrokes(r, sc, rt, cam)); /* (first a stroke of each shape: with them all it would stand still while they are handed over) */ draw(sc, true); for (const [m, q] of was) m.material = q; sc.remove(town); up?.add(town); own.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); const px = new Uint8Array(W * H * 4); await r.readRenderTargetPixelsAsync(rt, 0, 0, W, H, px); /* (one bit a point is enough) */ const there = new Uint8Array(Math.ceil((W * H) / 8)); for (let i = 0; i < W * H; i++) if (px[i * 4] > 127) there[i >> 3] |= 1 << (i & 7); const one = (x: number, z: number) => { const i = Math.floor(((x - MAP.x) / MAP.w) * W), j = H - 1 - Math.floor(((z - MAP.z) / MAP.d) * H); return i >= 0 && j >= 0 && i < W && j < H && (there[(j * W + i) >> 3] & (1 << ((j * W + i) & 7))) !== 0; };
  // Keep the square metres that contain grass. The blades need none of the empty road or the ground under a house.
  const row = MAP.w, green = new Uint8Array(row * MAP.d);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (px[(j * W + i) * 4] > 127) green[Math.floor((H - j - 0.5) * MAP.d / H) * row + Math.floor((i + 0.5) * row / W)] = 1;
  const near = (x: number, z: number) => {
    const i = Math.floor(x - MAP.x), j = Math.floor(z - MAP.z);
    if (i < 2 || j < 2 || i >= row - 2 || j >= MAP.d - 2) return true;
    for (let k = (j - 2) * row + i; k <= (j + 2) * row + i; k += row) if (green[k - 2] || green[k - 1] || green[k] || green[k + 1] || green[k + 2]) return true;
    return false;
  };
  return { map: rt.texture, dispose: () => rt.dispose(), near, on: (x, z, m = 0) => one(x, z) && (!m || (one(x - m, z) && one(x + m, z) && one(x, z - m) && one(x, z + m))), dig(beds) { const bed = new THREE.MeshBasicMaterial({ color: new THREE.Color(0, 0, 1), blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false }), g = new THREE.Group(), s2 = new THREE.Scene(); for (const [x, z, a, b, t] of beds) { const o = new THREE.Mesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), bed); o.scale.set(a * 0.86, 1, b * 0.86); o.position.set(x, 0.6, z); o.rotation.y = t; g.add(o); } s2.add(g); draw(s2, false); g.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); bed.dispose(); still(rt.texture); /* (the last that is drawn on it) */ } };
}

/** (bit by bit: turns.ts) */
export function* makeLawns(lawn: Lawn, L: Light, sheet: Sheet, beds: Bed[], rings: [number, number, number][] = [], worn: Bed[] = []): Generator<void, THREE.Group> {
  const pc = L.tier === "pc", R = pc ? 19 : 11, S = pc ? 0.175 : 0.27, n = Math.ceil((R * 2) / S), out = new THREE.Group(); out.name = "real-lawns"; lawn.dig([...beds, ...worn]); const [NX, NY] = SHEET, q = rng(9), P: number[] = [], N: number[] = [], C: number[] = [], W: number[] = [], T: number[] = [], I: number[] = [];
  // (one tuft: in the lawn's shader it gets its place, turn, size and kind)
  for (let k = 0; k < 1; k++) for (const t of [0, 1]) for (const u of [-0.5, 0.5]) { P.push(k ? 0 : u, t, k ? u : 0); N.push(0, 1, 0); C.push(0.5 + t * 0.21, 0.5 + t * 0.21, 0.5 + t * 0.21, 0.5 + 0.5 * t); W.push(0, 0, 0, t * 0.6); T.push(0.012 + (u + 0.5) * 0.976, 0.012 + t * 0.976); } for (let k = 0; k < 1; k++) I.push(k * 4, k * 4 + 1, k * 4 + 2, k * 4 + 2, k * 4 + 1, k * 4 + 3); void q;
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 4)); g.setAttribute("aSway", new THREE.Float32BufferAttribute(W, 4)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I);
  // The same net, in little squares. Leave a margin for the walk to the next half metre, for the step of the net and for a texel at the edge.
  const side = pc ? 10 : 6, patches: { x: number; z: number; cells: Float32Array }[] = [];
  let size = 0;
  for (let i = 0; i < n; i += side) for (let j = 0; j < n; j += side) {
    const a: number[] = [];
    for (let u = i; u < Math.min(n, i + side); u++) for (let v = j; v < Math.min(n, j + side); v++)
      if (Math.hypot(u + 0.5 - n / 2, v + 0.5 - n / 2) * S < R) a.push(u - n / 2, v - n / 2);
    if (a.length) patches.push({ x: (i + (side - n) / 2) * S, z: (j + (side - n) / 2) * S, cells: new Float32Array(a) });
    size += a.length;
  }
  const slots = new Float32Array(size), cells = new THREE.InstancedBufferAttribute(slots, 2).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("aCell", cells); g.instanceCount = 0;
  let lastX = Infinity, lastZ = Infinity;
  lawn.blades = (x, z) => {
    const X = Math.round(x * 2) / 2, Z = Math.round(z * 2) / 2;
    if (X === lastX && Z === lastZ) return;
    lastX = X; lastZ = Z; let at = 0;
    for (const p of patches) if (lawn.near(X + p.x, Z + p.z)) { slots.set(p.cells, at); at += p.cells.length; }
    g.instanceCount = at / 2; cells.clearUpdateRanges();
    if (at) { cells.addUpdateRange(0, at); cells.needsUpdate = true; }
  };
  const cell = (k: number) => `vec2(${(k % NX).toFixed(1)}, ${(NY - 1 - Math.floor(k / NX)).toFixed(1)})`, m = leafMaterial(L, sheet, { key: "lawn", flat: true, rough: 0.8, own: "attribute vec2 aCell; vec4 aI = vec4(1., 0., 1., 0.);", uniforms: { uLawn: { value: lawn.map } },
    head: `uniform sampler2D uLawn; float gh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }`,
    place: `vec2 id = floor(cameraPosition.xz / ${S.toFixed(3)}) + aCell; float h1 = gh(id), h2 = gh(id + 17.3), h3 = gh(id + 41.7), h4 = gh(id + 77.1); vec2 at = (id + .5 + (vec2(h1, h2) - .5) * .95) * ${S.toFixed(3)}; vec2 lu = (at - vec2(${MAP.x.toFixed(1)}, ${MAP.z.toFixed(1)})) / vec2(${MAP.w.toFixed(1)}, ${MAP.d.toFixed(1)}); vec4 lw = texture2D(uLawn, vec2(lu.x, 1. - lu.y));
      float big = cn(at * .55), k = step(.5, lw.r) * step(lw.b, .5) * (1. - smoothstep(.55, 1., distance(at, cameraPosition.xz) / ${R.toFixed(1)})), weed = step(.982, h3), rank = smoothstep(.55, .8, big) * .6 + smoothstep(.85, 1., h4) * .5, a = h3 * 6.283; vec3 z0 = vec3(weed > .5 ? .2 : .26 + .1 * h4, (weed > .5 ? .11 + .06 * h4 : .05 + .035 * h1 + .075 * rank), 0.); z0 *= smoothstep(0., .35, k);
      transformed = vec3((position.x * cos(a) + position.z * sin(a)) * z0.x, position.y * z0.y - .008, (position.z * cos(a) - position.x * sin(a)) * z0.x); transformed.xz += (vec2(h2, h4) - .5) * position.y * z0.y * .9 + at; transformed.y += lw.g * .5; if (k <= .001) transformed = vec3(0., -9., 0.); vMapUv = (uv + (weed > .5 ? ${cell(SPRIG.weed)} : ${cell(SPRIG.grass)})) / vec2(${NX}., ${NY}.); aI = vec4(1., 0., (weed > .5 ? 1. : .92 + .3 * h1) * (.82 + .36 * big), (cn(at * .21 + 9.) - .45) * .5 * (1. - weed));` });
  m.shadowSide = THREE.DoubleSide; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.name = "real-grass-blades"; yield; const earth = yield* mulch(L, beds, lawn, rings); yield; out.add(o, earth, yield* bare(L, worn, lawn)); return out;
}

/** The earth in the beds: dark, with chips of bark, dry leaves and small stones; its edge frays into the lawn. */
function* mulch(L: Light, beds: Bed[], lawn: Lawn, rings: [number, number, number][]): Generator<void, THREE.Group> {
  const S = L.tier === "pc" ? 1024 : 512, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d")!, r = rng(23); x.fillStyle = "rgb(68,52,39)"; x.fillRect(0, 0, S, S);
  // Shreds of bark, dark at the broken end, and a few leaves with a fold down the middle.
  for (let i = 0; i < 9700; i++) {
    if (i % 400 === 0) yield;
    const leaf = i > 9630, l = S * (leaf ? 0.009 + r() * 0.012 : 0.002 + r() ** 3 * 0.009);
    const w = l * (leaf ? 0.52 : 0.13 + r() * 0.35), b = r();
    x.save(); x.translate(r() * S, r() * S); x.rotate(r() * 6.28);
    x.fillStyle = "rgba(33,22,12,.66)"; x.beginPath(); x.ellipse(0, w * 0.36, l * 1.14, w, 0, 0, 6.29); x.fill();
    x.fillStyle = leaf ? (b < 0.3 ? "#7f7a3a" : b < 0.7 ? "#ba7335" : "#c99b52") :
      b < 0.35 ? "#342318" : b < 0.74 ? "#604937" : b < 0.94 ? "#72553c" : "#988572";
    x.beginPath(); x.moveTo(-l, 0); x.quadraticCurveTo(-l * 0.12, -w * 1.7, l, w * 0.27);
    x.quadraticCurveTo(l * 0.17, w * 1.63, -l, 0); x.fill();
    if (leaf || b > 0.74) {
      x.fillStyle = "rgba(48,22,7,.34)"; x.beginPath(); x.moveTo(-l, 0);
      x.quadraticCurveTo(l * 0.17, w * 1.63, l, w * 0.27); x.fill();
    }
    x.restore();
  }
  yield; const im = x.getImageData(0, 0, S, S), N = Array.from({ length: 400 }, () => r()), f = (u: number, v: number) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m: number, n: number) => N[((n + 40) % 20) * 20 + ((m + 40) % 20)], s = (t: number) => t * t * (3 - 2 * t); return (q(i, j) * (1 - s(a)) + q(i + 1, j) * s(a)) * (1 - s(b)) + (q(i, j + 1) * (1 - s(a)) + q(i + 1, j + 1) * s(a)) * s(b); };
  for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { if (!px && py % 32 === 0) yield; const u = (px / (S - 1)) * 2 - 1, v = (py / (S - 1)) * 2 - 1, d = Math.hypot(u, v), n = f(px / S * 9, py / S * 9) * 0.6 + f(px / S * 31, py / S * 31) * 0.4, k = Math.min(1, Math.max(0, (0.93 - d + (n - 0.5) * 0.32) * 7));
    // Most light is lost in the hollow at the foot of the plant.
    const shade = Math.min(1, Math.max(0.38, (d + (n - 0.5) * 0.09) * 3.8));
    const at = (py * S + px) * 4, soil = (0.61 + n * 0.61 + r() * 0.35) * shade;
    for (let j = 0; j < 3; j++) im.data[at + j] *= soil;
    im.data[at + 3] = 255 * k;
  } x.putImageData(im, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = []; beds.forEach(([X, Z, a, b, q, kerb], j) => { if (kerb) return; const i = p.length / 3, C = Math.cos(q), D = Math.sin(q), fl = j % 2 ? 1 : -1; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(X + u * a * C + v * b * D, WALK_Y - 0.004, Z - u * a * D + v * b * C); n.push(0, 1, 0); uv.push((u * fl) / 2 + 0.5, v / 2 + 0.5); } ix.push(i, i + 2, i + 1, i, i + 3, i + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const o = new THREE.Mesh(g, patchMaterial(L, t, lawn.map, MAP)); o.receiveShadow = true; o.renderOrder = 1; o.name = "real-mulch"; const out = new THREE.Group(); out.add(o);
  yield; // (in the paving a bed is a square hole with a low kerb of cast stone round it)
  const iron: THREE.BufferGeometry[] = [], bx: THREE.BufferGeometry[] = [], fl: THREE.BufferGeometry[] = []; let nb = 0; for (const bed of beds) if (bed[5]) { const [X, Z, a, b, q, kerb] = bed; if (nb++ % 8 === 7) yield; const flat = typeof kerb === "number", w = flat ? 0.055 : 0.09, h = flat ? kerb : 0.085, y = WALK_Y + (bed.rise ?? 0) - (flat ? 0.002 : 0.01), m = new THREE.Matrix4().makeRotationY(q).setPosition(X, y, Z); for (const [cx, cz, sx, sz] of [[0, b, a * 2 + w, w], [0, -b, a * 2 + w, w], [a, 0, w, b * 2 - w], [-a, 0, w, b * 2 - w]]) { const e = new RoundedBoxGeometry(sx, h * 2, sz, flat || L.tier !== "pc" ? 1 : 2, flat ? 0.006 : 0.016).translate(cx, 0, cz).applyMatrix4(m); (flat ? iron : bx).push(e); } const f = new THREE.PlaneGeometry(a * 2, b * 2).rotateX(-Math.PI / 2).translate(0, flat ? 0.009 : 0.05, 0).applyMatrix4(m), u = f.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, 0.5 + (u.getX(i) - 0.5) * 0.55, 0.5 + (u.getY(i) - 0.5) * 0.55 * (b / a)); fl.push(f); }
  yield; for (const [x, z, q] of rings) iron.push(new THREE.LatheGeometry([[q, -0.03], [q, 0.012], [q + 0.008, 0.02], [q + 0.05, 0.02], [q + 0.058, 0.012], [q + 0.058, -0.03]].map(([a, b]) => new THREE.Vector2(a, b)), 32).translate(x, WALK_Y + 0.001, z)); if (iron.length) { const o = new THREE.Mesh(mergeGeometries(iron.map((e) => (e.index ? e.toNonIndexed() : e)))!, solidMaterial(L, "#3a3632")); o.receiveShadow = true; o.name = "real-tree-frames"; out.add(...cells(o, 24, L.tier === "pc" ? 70 : 42)); }
  yield; if (bx.length) { const k = new THREE.Mesh(mergeGeometries(bx.map((e) => e.index ? e.toNonIndexed() : e))!, solidMaterial(L, "#a89c88")), f = new THREE.Mesh(mergeGeometries(fl)!, patchMaterial(L, t, null, MAP)); k.receiveShadow = f.receiveShadow = true; k.castShadow = true; f.renderOrder = 1; k.name = "real-kerb"; f.name = "real-mulch-kerb"; out.add(...cells(k, L.tier === "pc" ? 90 : 24, L.tier === "pc" ? 140 : 75), f); } return out;
}

/** Trodden earth in the lawn: pale and dusty in the middle, with small stones and dry stalks, the grass thins out towards it. */
function* bare(L: Light, worn: Bed[], lawn: Lawn): Generator<void, THREE.Object3D> {
  const S = L.tier === "pc" ? 512 : 256, c = document.createElement("canvas"); c.width = c.height = S; const x = c.getContext("2d")!, r = rng(57), N = Array.from({ length: 400 }, () => r()), f = (u: number, v: number) => { const i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m: number, n: number) => N[((n + 40) % 20) * 20 + ((m + 40) % 20)], s = (t: number) => t * t * (3 - 2 * t); return (q(i, j) * (1 - s(a)) + q(i + 1, j) * s(a)) * (1 - s(b)) + (q(i, j + 1) * (1 - s(a)) + q(i + 1, j + 1) * s(a)) * s(b); };
  const im = x.createImageData(S, S); for (let py = 0; py < S; py++) for (let px = 0; px < S; px++) { if (!px && py % 32 === 0) yield; const u = (px / (S - 1)) * 2 - 1, v = (py / (S - 1)) * 2 - 1, d = Math.hypot(u, v), n = f((px / S) * 7, (py / S) * 7), n2 = f((px / S) * 19 + 3, (py / S) * 19), n3 = f((px / S) * 83, (py / S) * 83), k = Math.min(1, Math.max(0, (0.8 - d + (n - 0.5) * 0.6 + (n2 - 0.5) * 0.4 + (n3 - 0.5) * 0.5) * 2.1)), b = 0.72 + n2 * 0.3 + n3 * 0.22, i = (py * S + px) * 4; im.data[i] = 139 * b; im.data[i + 1] = 114 * b; im.data[i + 2] = 82 * b; im.data[i + 3] = 235 * k; } x.putImageData(im, 0, 0); x.globalCompositeOperation = "source-atop";
  yield; for (let i = 0; i < 700; i++) { const px = r() * S, py = r() * S, l = S * (0.002 + r() * 0.007), k = r(); x.save(); x.translate(px, py); x.rotate(r() * 6.3); if (k < 0.45) { x.fillStyle = "rgba(40,28,18,.5)"; x.fillRect(-l, -l * 0.5, l * 2, l * 1.5); x.fillStyle = `rgb(${[168, 156, 138].map((v) => Math.round(v * (0.7 + r() * 0.5))).join()})`; x.fillRect(-l, -l * 0.7, l * 2, l * 1.3); } else { x.fillStyle = k < 0.8 ? "rgba(178,152,92,.8)" : "rgba(92,104,48,.8)"; x.fillRect(-l * 2.4, -0.6, l * 4.8, 1.2); } x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const p: number[] = [], n: number[] = [], uv: number[] = [], ix: number[] = []; worn.forEach(([X, Z, a, b, q], j) => { const i = p.length / 3, C = Math.cos(q), D = Math.sin(q), fl = j % 2 ? 1 : -1, g = (j >> 1) % 2 ? 1 : -1; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(X + u * a * C + v * b * D, WALK_Y - 0.006, Z - u * a * D + v * b * C); n.push(0, 1, 0); uv.push((u * fl) / 2 + 0.5, (v * g) / 2 + 0.5); } ix.push(i, i + 2, i + 1, i, i + 3, i + 2); });
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const o = new THREE.Mesh(g, patchMaterial(L, t, lawn.map, MAP)); o.receiveShadow = true; o.renderOrder = 0.5; o.name = "real-worn"; return o;
}
