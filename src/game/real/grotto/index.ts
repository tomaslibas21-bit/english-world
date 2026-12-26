// The caves behind Slate Cove in the realistic look: its five halls, each with its own shapes and light, loaded as one comes
// near; the sun through the roof; water that mirrors it all; and whoever walks there, lit by the hall's own light. The
// game's plan (src/game/cave/plan.ts) and its state decide everything: this only draws.
import * as THREE from "three";
import { halfSamples } from "../thrift";
import { GATES, POOLS } from "./plan";
import { installFilm } from "../light";
import { thinner } from "../cast/ahead";
import { FEWER } from "../cast/coarse";
import type { Tier } from "../materials";
import type { Field } from "../person";
import { fieldOf } from "../person";
import { Sunlight } from "./beams";
import { large, loadRoom, loadShape, picture, type CellShape } from "./data";
import { makeDress, type Rows } from "./dress";
import { glyphs, Relics } from "./relics";
import { rockMaterial } from "./rock";
import { LAMPS, roomUniforms, shared } from "./shade";
import { unseen } from "../shaders/stroke";
import { warm } from "../shaders/warm";
import { bits } from "../turns";
import { paintBooks } from "./surfaces";
import { Water } from "./water";

/** What the game says of the grotto just now (read from its own view of it, never written). */
export interface CaveState { gates: Record<string, number>; stones: Record<string, boolean>; calling: string | null; heart: number }
export const QUIET: CaveState = { gates: {}, stones: {}, calling: null, heart: 0 };
interface Cell { i: number; room: Record<string, THREE.IUniform>; group: THREE.Group; parts: { mesh: THREE.Mesh; box: THREE.Box3 }[]; /** the same rock with fewer triangles, for the water on phones (once it is worked out) */ thin: THREE.Mesh[]; sun: Sunlight | null; relics: Relics; water: Water; small: THREE.Object3D[]; env: { value: THREE.Texture | null }; envRt: THREE.WebGLCubeRenderTarget; tris: number; dispose(): void }

/** Between the halls: the four gates' planes (as cave.py cuts the rock). */
const CUTS = GATES.filter((g) => g.id[0] === "g").map((g) => ({ x: g.x, z: g.z, dx: -Math.sin(g.rot), dz: -Math.cos(g.rot) }));
export const cellAt = (x: number, z: number) => CUTS.reduce((n, c) => n + ((x - c.x) * c.dx + (z - c.z) * c.dz > 0 ? 1 : 0), 0);
/** how much stronger each hall's light is written down (tools/real/grotto/pack.py GAIN) */
const THIN = 0.02 /* (how far the mirrored rock may lie off the real one, m: a point of what the water shows, four metres away) */;
const GAIN = [1, 2.5, 3.2, 1.9, 1.45], EV = 6.6, OPEN_EYES = [1, 1, 1, 1, 1];
/** Small warm lights of their own: the door of Bram's hut, a glow by Fern's place on the bridge. */
const EXTRA: { cell: number; p: [number, number, number, number]; c: [number, number, number]; k: number }[] = [{ cell: 0, p: [2.0, 0.55, -5.35, 5.5], c: [1, 0.62, 0.30], k: 0.11 }, { cell: 0, p: [0.7, 1.35, -2.9, 4.2], c: [1, 0.84, 0.62], k: 0.17 }, { cell: 2, p: [-5.9, 1.9, -99.4, 4.5], c: [1, 0.82, 0.58], k: 0.12 }];
/** The light over the floor, for whoever walks there (field): x from, z from, 1 / width, 1 / depth. */
export const FIELD_AT = new THREE.Vector4(-34, -198, 1 / 68, 1 / 214);

export async function loadGrotto(r: THREE.WebGLRenderer, tier: Tier, base: string) {
  installFilm(); const pc = tier === "pc", s = pc ? "" : "-s", S = shared(r), scene = new THREE.Scene(), books = await paintBooks(r, pc ? 1024 : 512), cells: (Cell | null)[] = [null, null, null, null, null], wait: (Promise<void> | null)[] = [null, null, null, null, null]; let gone = false;
  const black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true; void black;
  const fieldPic = await picture(`${base}grotto-field.webp`).catch(() => null), field: Field | undefined = fieldPic ? { map: fieldPic, at: FIELD_AT } : undefined; if (field) { const u = fieldOf(field); u.uFieldSix.value = 1; u.uFieldK.value = 9.42 * S.uEV.value ** (1 / 0.88); }
  const sunLamp = new THREE.DirectionalLight(new THREE.Color(7.0, 6.1, 4.7), 0); scene.add(sunLamp, sunLamp.target);
  // Cool daylight spills in from both mouths. Keep it steady beside the warm,
  // flickering light at Bram's door. The learner uses the scene lights, the
  // rock and the keepers use the six nearest lamps.
  const daylight = new THREE.HemisphereLight(0xd2e6ff, 0x998e7c, 0);
  scene.add(daylight);
  const spill = [
    new THREE.Vector4(-0.9, 3.5, 3.1, 10),
    new THREE.Vector4(0.7, 3.0, -3.4, 9),
    new THREE.Vector4(7.6, 2.7, -1.7, 8),
  ];
  const make = function* (i: number, shape: CellShape, light: THREE.Texture, air: THREE.Data3DTexture): Generator<void, Cell> {
    light.minFilter = THREE.LinearMipmapLinearFilter; light.generateMipmaps = true; light.anisotropy = 4; light.needsUpdate = true;
    const room = roomUniforms(air, shape.info.room), env: { value: THREE.Texture | null } = { value: null }, mat = rockMaterial(tier, S, books, light, room, env, i === 4 ? 4.5 : 1, [CUTS[i - 1], CUTS[i]].map((c) => (c ? new THREE.Vector4(c.x, c.z, c.dx, c.dz) : new THREE.Vector4(1e5, 1e5, 1, 0))), [GAIN[i - 1], GAIN[i + 1]].map((g) => (g ? Math.max(1, g / GAIN[i]) ** 1.25 : 1))), group = new THREE.Group(), parts: Cell["parts"] = [], ix = shape.geo.index!, pos = shape.geo.attributes.position; group.name = "cell" + i;
    for (const [from, n] of shape.info.parts) { yield; const g = new THREE.BufferGeometry(); for (const k in shape.geo.attributes) g.setAttribute(k, shape.geo.attributes[k]); g.setIndex(ix); g.setDrawRange(from, n); const box = new THREE.Box3(), v = new THREE.Vector3(); for (let k = from; k < from + n; k++) box.expandByPoint(v.fromBufferAttribute(pos, ix.getX(k))); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.name = "rock"; group.add(m); parts.push({ mesh: m, box }); }
    const thin: THREE.Mesh[] = []; if (!pc) void thinner(tier, shape.geo, THIN).then((l) => {
      if (!l || gone) return; const at = new Uint8Array(pos.count); shape.info.parts.forEach(([from, n], k) => { for (let i = from; i < from + n; i++) at[ix.getX(i)] = k; }); const by = shape.info.parts.map((): number[] => []), x = l[0]; for (let i = 0; i < x.length; i += 3) by[at[x[i]]].push(x[i], x[i + 1], x[i + 2]);
      for (const q of by) if (q.length) { const g = new THREE.BufferGeometry(), box = new THREE.Box3(), v = new THREE.Vector3(); for (const k in shape.geo.attributes) g.setAttribute(k, shape.geo.attributes[k]); g.setIndex(new THREE.BufferAttribute(pos.count > 65535 ? Uint32Array.from(q) : Uint16Array.from(q), 1)); for (const k of q) box.expandByPoint(v.fromBufferAttribute(pos, k)); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.name = "rock-thin"; m.visible = false; group.add(m); thin.push(m); }
    });
    yield; const dress = shape.info.dress ? yield* makeDress(tier, S, room, shape.info.dress as Rows, i) : null; yield; if (dress) group.add(dress.group);
    const casters = new THREE.Scene(), all = new THREE.Mesh(shape.geo, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); all.frustumCulled = false; casters.add(all, ...(dress?.shade ?? []));
    const eyes = shape.info.eyes.map(([x, z, q, y]) => ({ x, z, r: q, y })), sun = eyes.length ? new Sunlight(r, tier, S, eyes, casters, 1 / OPEN_EYES[i] ** 1.3) : null; (all.material as THREE.Material).dispose(); if (sun) group.add(sun.group);
    yield; const cut = yield* glyphs(pc ? 224 : 128), relics = new Relics(tier, S, room, i, cellAt, cut); group.add(relics.group); yield;
    // (the day itself, seen through the openings: over the chimneys, beyond the cave's mouth, at the cleft's end)
    { const day = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { uEV: S.uEV }, vertexShader: "varying vec3 vP; attribute vec3 color; varying vec3 vC; void main(){ vC = color; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }", fragmentShader: `varying vec3 vC; uniform float uEV; void main(){ gl_FragColor = vec4(vC * uEV, 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }), P: number[] = [], K: number[] = [], add = (a: number[][], c: number[][]) => { for (const t of [[0, 1, 2], [0, 2, 3]]) for (const q of t) { P.push(...a[q]); K.push(...c[q]); } }, sky = [0.30, 0.38, 0.42], low = [0.05, 0.20, 0.21], mid = [0.16, 0.34, 0.33];
      for (const [x, z, q, y] of shape.info.eyes) { const Y = y + 5.75, R = q * 1.6 + 0.4, X = x - 1.05, Z = z - 0.42; add([[X - R, Y, Z - R], [X + R, Y, Z - R], [X + R, Y, Z + R], [X - R, Y, Z + R]], [sky, sky, sky, sky]); }
      if (i === 0) { add([[-5, -3, 18.6], [5, -3, 18.6], [5, 0.0, 18.6], [-5, 0.0, 18.6]], [low, low, mid, mid]); add([[-5, 0, 18.6], [5, 0, 18.6], [5, 2.4, 18.6], [-5, 2.4, 18.6]], [mid, mid, sky, sky]); add([[12.7, -0.2, -5], [13.3, -0.2, -1], [13.3, 4.5, -1], [12.7, 4.5, -5]], [mid, mid, sky, sky]); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(K, 3)); const m = new THREE.Mesh(g, day); m.frustumCulled = false; m.name = "day"; group.add(m); }
    yield; const water = new Water(pc ? halfSamples(r, 2) : 0, tier, S, POOLS.filter((p) => cellAt(p.x, p.z) === i), { x0: shape.info.lo[0], x1: shape.info.lo[0] + shape.info.size[0], z0: shape.info.lo[2], z1: shape.info.lo[2] + shape.info.size[2] }, room); group.add(water.group);
    yield; const envRt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); env.value = new THREE.WebGLCubeRenderTarget(4, { type: THREE.HalfFloatType }).texture;
    return { i, room, group, parts, thin, sun, relics, water, small: [...(dress?.small ?? []), ...relics.small], env, envRt, tris: ix.count / 3 + (dress?.tris ?? 0), dispose() { shape.geo.dispose(); for (const m of thin) m.geometry.dispose(); mat.dispose(); light.dispose(); air.dispose(); envRt.dispose(); sun?.dispose(); water.dispose(); relics.dispose(); } };
  };
  const useSun = (c: Cell) => { const q = c.sun; S.uSunOn.value = q ? 1 : 0; if (q) { S.uSunMap.value = q.map.depthTexture!; S.uSunAt.value.copy(q.at); S.uSunY.value.copy(q.ys); } };
  /** a look round from the middle of the hall, for what is wet and shines */
  const lookRound = (c: Cell) => { const spots = [[4.5, 3.4, -17], [-15, 2.6, -64], [-6, 2.8, -97], [13, 2.8, -136], [6, 3.2, -169]][c.i], e = new THREE.CubeCamera(0.1, 120, c.envRt), tone = r.toneMapping; r.toneMapping = THREE.NoToneMapping; e.position.set(spots[0], spots[1], spots[2]); const vis = cells.map((q) => q?.group.visible), ev = S.uEV.value; S.uEV.value = 1; cells.forEach((q) => q && (q.group.visible = q === c)); c.group.visible = true; const w = c.water.group.visible; c.water.group.visible = false; useSun(c); if (c.sun) c.sun.group.visible = false; scene.add(e); e.update(r, scene); scene.remove(e); if (c.sun) c.sun.group.visible = true; c.water.group.visible = w; cells.forEach((q, i) => q && (q.group.visible = vis[i] ?? true)); r.toneMapping = tone; S.uEV.value = ev; c.env.value = c.envRt.texture; };
  const retry: number[] = [];
  const need = (i: number): Promise<void> => gone || performance.now() < retry[i] ? Promise.resolve() : (wait[i] ??= (async () => { const shape = await loadShape(`${base}grotto-${i}${s}.bin`), [light, air] = await Promise.all([large(`${base}grotto-light-${i}${s}.webp`), loadRoom(`${base}grotto-room-${i}.webp`, shape.info.room)]); if (gone) { shape.geo.dispose(); light.dispose(); air.dispose(); return; } const c = await bits(make(i, shape, light, air)); if (gone) { c.dispose(); return; }
    /* (its programs, then a stroke of each thing: they came all at once with the look round, half a second in which nothing moved) */ const cam = new THREE.PerspectiveCamera(); await warm(r, pc, c.group, scene, cam).catch(() => {}); if (!gone) await unseen(r, pc, c.group, scene, cam, true, () => gone).catch(() => {}); if (gone) { c.dispose(); return; } cells[i] = c; scene.add(c.group); lookRound(c); })().catch((e) => { retry[i] = performance.now() + 15000; wait[i] = null; console.warn("grotto", i, e); }));
  const eyes = { ev: 0 }, seen = new THREE.Frustum(), PV = new THREE.Matrix4(), gate = new THREE.Sphere(), aim = new THREE.Vector3();
  const spare: ((on: boolean) => void)[] = []; let here = -1, around: THREE.Texture | null = null;
  return {
    scene, field, books, shared: S, cells, need, sunLamp, dust: null, /** who has a simpler shape for the water */ spare,
    /** how far the first hall one needs is there */ ready: (x: number, z: number) => !!cells[cellAt(x, z)],
    async near(x: number, z: number) { const i = cellAt(x, z); await need(i); },
    /** `me`: where the learner stands */
    update(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3, state: CaveState, h: number) {
      S.uTime.value += dt; S.uHeart.value = state.heart; const i = cellAt(me.x, me.z), ci = cellAt(cam.position.x, cam.position.z); void need(i); for (const c of CUTS) { const k = CUTS.indexOf(c), d = Math.hypot(me.x - c.x, me.z - c.z); if (d < 26) { void need(k); void need(k + 1); } }
      const main = cells[ci] ?? cells[i]; if (main) { if (here !== main.i) here = main.i; useSun(main); }
      seen.setFromProjectionMatrix(PV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); // (the next hall is seen only through its gate)
      // (how wide the eyes stand open: the darker halls' light is written down stronger already, pack.py GAIN)
      const want0 = EV * OPEN_EYES[ci]; eyes.ev = !eyes.ev || !dt ? want0 : eyes.ev + (want0 - eyes.ev) * (1 - Math.exp(-dt * 0.9)); S.uEV.value = eyes.ev; if (field) fieldOf(field).uFieldK.value = 9.42 * eyes.ev ** (1 / 0.88);
      for (const c of cells) if (c) { const q = CUTS[Math.min(c.i, ci, CUTS.length - 1)], near = c.i === ci || (Math.abs(c.i - ci) === 1 && Math.hypot(cam.position.x - q.x, cam.position.z - q.z) < 42 && seen.intersectsSphere(gate.set(aim.set(q.x, 2.4, q.z), 4.2))); c.group.visible = near; const fine = c.i === ci || Math.hypot(cam.position.x - q.x, cam.position.z - q.z) < 15; for (const o of c.small) o.visible = fine; if (near) { c.sun?.update(cam, h); if (c.sun) c.sun.group.visible = c === main; } }
      // the lamps that count most from here: what the stones and the gates give off
      const want: Parameters<Relics["update"]>[2] = []; for (const c of cells) if (c?.group.visible) { c.relics.px.value = h / (2 * Math.tan((cam.fov * Math.PI) / 360)); c.relics.update(state, S.uTime.value, want); } daylight.intensity = 1.65 * THREE.MathUtils.smoothstep(me.z, -11, -4) * (1 - THREE.MathUtils.smoothstep(me.z, 5, 10));
      if (cells[0]?.group.visible) for (const p of spill) want.push({ p, c: [0.68, 0.84, 1], k: 2.1 });
      for (const l of EXTRA) if (cells[l.cell]?.group.visible) want.push({ p: new THREE.Vector4(...l.p), c: l.c, k: l.k * (0.94 + 0.06 * Math.sin(S.uTime.value * 7.1 + l.p[0])) }); if (state.heart > 0.01 && cells[4]?.group.visible) for (const [x, z] of [[3.4, -177], [9, -182.5]]) want.push({ p: new THREE.Vector4(x, 4.6, z, 11), c: [1, 0.64, 0.22], k: 0.5 * state.heart }); want.sort((a, b) => cam.position.distanceToSquared(a.p as unknown as THREE.Vector3) - cam.position.distanceToSquared(b.p as unknown as THREE.Vector3)); for (let k = 0; k < LAMPS; k++) { const w = want[k]; if (w) { S.uLamp.value[k].copy(w.p); S.uLampC.value[k].set(w.c[0] * w.k, w.c[1] * w.k, w.c[2] * w.k); } else S.uLamp.value[k].w = 0; }
      S.uFeet.value[0].set(me.x, me.y, me.z, 0.3); const sun = main?.sun?.sun(new THREE.Vector3(me.x, me.y + 1.2, me.z)) ?? 0; sunLamp.intensity = sun * S.uEV.value * 0.62; /* (it falls through leaves: full on, it burned white patches into shirt and trousers) */ sunLamp.position.set(me.x - 2.5, 10, me.z - 1); sunLamp.target.position.copy(me); sunLamp.updateMatrixWorld(); sunLamp.target.updateMatrixWorld(); around = main?.envRt.texture ?? null;
    },
    /** what the hall looks like all round (for what shines on whoever is there) */ around: () => around,
    /** before the picture itself: what the water mirrors */
    before(cam: THREE.PerspectiveCamera, w: number, h: number, hide: THREE.Object3D[]) { const m = cells[cellAt(cam.position.x, cam.position.z)] ?? null; for (const c of cells) if (c) { if (c !== m) { c.water.group.visible = false; continue; } const other = cells.filter((q) => q && q !== c).map((q) => q!.group); c.water.group.visible = true; const swap = c.thin.length > 0 && FEWER.on, few = (on: boolean) => { if (swap) { for (const q of c.parts) q.mesh.visible = !on; for (const m of c.thin) m.visible = on; } for (const f of spare) f(on); }; few(true); try { c.water.mirror(r, scene, cam, w, h, [...(c.sun ? [c.sun.group] : []), ...c.small, ...other, ...hide]); } finally { few(false); } } },
    dispose() { gone = true; for (const c of cells) c?.dispose(); books.dispose(); fieldPic?.dispose(); },
  };
}
export type Grotto = Awaited<ReturnType<typeof loadGrotto>>;
