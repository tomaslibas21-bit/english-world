import { livery } from "../maple/s3-livery";
// Many real cars at once: whatever stands at the kerbs and drives about in town, one drawing for all of a model at each level
// of detail, every car with its own colour, plate, dust and age. taxi.ts (`Cars`) hands everything over to this as soon as the
// shapes are there; it keeps the town's way of counting: a car's front is +x there, here (as in the game's rooms) it is +z.
import * as THREE from "three";
import { hidden, inSun } from "@/game/real/squares";
import type { Tier } from "@/game/real/materials";
import { THRIFT, once } from "@/game/real/thrift";
import type { Field } from "@/game/real/person";
import type { Car } from "@/game/real/taxi";
import { LOCK, MODELS, SECOND, bulbsOf, carFile, kindOf, modelLook, nearest, underShade, writing } from "@/game/real/cars/garage";
import { furnishing, letter } from "@/game/real/cars/things";
import type { CarShape, Level } from "@/game/real/cars/pack";
import { glassMaterial, solidMaterial, type Shared } from "@/game/real/cars/paint";
import { drawn } from "@/game/real/cars/pictures";
import { bits, breath } from "@/game/real/turns";
import type { Going } from "@/game/real/cars/types";

export interface Fleet { shapes: Map<string, CarShape>; shared: Shared }
/** The shapes of these models (as many as there are; null: none). */
export async function loadFleet(tier: Tier, at: string, models: string[], field: Field | null): Promise<Fleet | null> {
  const names = [...new Set(models.map((m) => nearest(m, (n) => MODELS.includes(n))))], got = await Promise.allSettled(names.map((n) => carFile(tier, at, n))); await writing(); for (const r of got) if (r.status === "fulfilled") { await bits(furnishing(r.value, kindOf)); await breath(); letter(r.value, kindOf); await breath(); } const shapes = new Map(got.flatMap((r) => (r.status === "fulfilled" ? [[r.value.name, r.value] as const] : []))), k = tier === "pc" ? 2 : 1;
  if (names.some((n) => !shapes.has(n))) return null; for (const S of shapes.values()) { whole.set(S, standing(S, S.levels[0])); await breath(); bulbsOf(S); await breath(); } return { shapes, shared: { tier, ...(await bits(drawn(k))), field: { value: field } } };
}
/** From where on the next rougher shape is drawn (m), and how long one melts into the other (s). */
const REACH: Record<Tier, number[]> = { pc: [13, 38, 85], phone: [7.5, 24, 58] }, MELT = 0.3;
const hid = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); hid.name = "car-shadow";
interface Drawn { mesh: THREE.InstancedMesh; paint: THREE.InstancedBufferAttribute; more: THREE.InstancedBufferAttribute; car: THREE.InstancedBufferAttribute; lamp: THREE.InstancedBufferAttribute }
interface Kind { at: number[]; shape: CarShape; lod: Drawn[][]; wheels: (Drawn | null)[]; plain: THREE.BufferGeometry; shade: THREE.InstancedMesh; far: THREE.InstancedMesh; stripe: number }
interface One { m: THREE.Matrix4; front: THREE.Matrix4; c: THREE.Vector3; look: [number, number, number, number]; roll: number; steer: number; lamp: [number, number, number, number]; level: number; was: number; melt: number; clock: number; /** how far it was the last time */ d: number }

/** The near shapes in one piece, made while they were loaded (each for whoever comes first: once they are on the card their numbers are gone). */
const whole = new WeakMap<CarShape, ReturnType<typeof standing>>();
/** The near shape in one piece: body, doors, steering wheel. */
function standing(S: CarShape, l: Level): { solid?: THREE.BufferGeometry; glass?: THREE.BufferGeometry } {
  const o: { solid?: THREE.BufferGeometry; glass?: THREE.BufferGeometry } = {}, w = S.info.wheel, turn = new THREE.Matrix4().makeRotationX(w.tilt + Math.PI).setPosition(...w.at);
  for (const g of ["solid", "glass"] as const) { const a = (Object.keys(l) as (keyof Level)[]).filter((k) => k !== "wheel" && k !== "steer").flatMap((k) => (l[k]![g] ? [l[k]![g]!] : [])); if (g === "solid" && l.steer?.solid) a.push(l.steer.solid.clone().applyMatrix4(turn)); if (a.length) o[g] = a.length > 1 ? merged(a) : a[0]; } return o;
}
function merged(l: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const n = l.reduce((a, g) => a + g.getAttribute("position").count, 0), f = l.reduce((a, g) => a + g.index!.count, 0), P = new Float32Array(n * 3), N = new Int16Array(n * 3), U = new Uint16Array(n * 2), C = new Uint8Array(n * 4), F = n < 65536 ? new Uint16Array(f) : new Uint32Array(f); let v = 0, i = 0;
  for (const g of l) { const q = g.getAttribute("position").count, x = g.index!; P.set(g.getAttribute("position").array, v * 3); N.set(g.getAttribute("normal").array, v * 3); U.set(g.getAttribute("uv").array, v * 2); C.set(g.getAttribute("aCar").array, v * 4); for (let k = 0; k < x.count; k++) F[i + k] = x.getX(k) + v; v += q; i += x.count; }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.BufferAttribute(P, 3)); o.setAttribute("normal", new THREE.BufferAttribute(N, 3, true)); o.setAttribute("uv", new THREE.BufferAttribute(U, 2, true)); o.setAttribute("aCar", new THREE.BufferAttribute(C, 4)); o.setIndex(new THREE.BufferAttribute(F, 1)); if (THRIFT.on) once(o); return o;
}
const TURN = new THREE.Matrix4().makeRotationY(Math.PI / 2), rnd = (i: number, k: number) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s); };

/** What the car at place `i` of the town's list has of its own: its number, dust, age, flakes in the paint. */
export const lookOf = (i: number, model: string): [number, number, number, number] => { const r = (k: number) => rnd(i + 1, k), taxi = model === "taxi" || model === "police" || model === "colectivo" || model === "bus"; return [model === "taxi" && i === 0 ? .002 : r(1), model === "police" || model === "ambulance" ? .082 : taxi ? .32 + r(2)*.24 : .18 + r(2)*.36, taxi ? 0.25 + r(3) * 0.2 : 0.1 + r(3) * 0.75, !taxi && r(4) > 0.55 ? 0.5 + r(5) * 0.5 : 0]; };

export class FleetCars {
  private kinds: Kind[] = []; private o: One[] = []; private off = new Set<number>(); private under: THREE.InstancedMesh; private fr = new THREE.Frustum(); private pm = new THREE.Matrix4(); private s = new THREE.Sphere(); private last = 0; private a = new THREE.Matrix4(); private b = new THREE.Matrix4();
  constructor(readonly tier: Tier, readonly list: Car[], F: Fleet, group: THREE.Group) {
    const names = [...new Set(list.map((c) => c.model))]; for (const n of names) {
      const S = F.shapes.get(nearest(n, (m) => F.shapes.has(m)))!, at = list.map((_, i) => i).filter((i) => list[i].model === n), M = modelLook(S), solid = solidMaterial(F.shared, null, M), turning = solidMaterial(F.shared, null, M, true), glass = glassMaterial(F.shared, null, M);
      const draw = (g: THREE.BufferGeometry | undefined, m: THREE.Material, count: number, q: string): Drawn | null => { if (!g) return null; const own = new THREE.BufferGeometry(); for (const k of ["position", "normal", "uv", "aCar"]) own.setAttribute(k, g.getAttribute(k)); own.setIndex(g.index); own.boundingSphere = g.boundingSphere; const A = (k: string, s: number) => { const x = new THREE.InstancedBufferAttribute(new Float32Array(count * s), s).setUsage(THREE.DynamicDrawUsage); own.setAttribute(k, x); return x; }, d = { paint: A("iPaint", 3), more: A("iPaint2", 3), car: A("iCar", 4), lamp: A("iLamp", 4), mesh: new THREE.InstancedMesh(own, m, count) }, o = d.mesh; o.frustumCulled = false; o.receiveShadow = m !== glass; o.name = `real-car-${n}-${q}`; if (m === glass) o.renderOrder = 5; o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.visible = false; group.add(o); return d; };
      const lod = S.levels.map((l, i) => { const w = i ? { solid: l.body?.solid, glass: l.body?.glass } : whole.get(S) ?? standing(S, l); if (!i) whole.delete(S); return [draw(w.solid, solid, at.length, "solid" + i), draw(w.glass, glass, at.length, "glass" + i)].filter((d) => !!d); }), wheels = S.levels.map((l, i) => draw(l.wheel?.solid, turning, at.length * S.info.wheels.length * 2, "wheels" + i));
      const p0 = S.levels[Math.min(2, S.levels.length - 1)].body!.solid!, plain = new THREE.BufferGeometry(); plain.setAttribute("position", new THREE.BufferAttribute(Float32Array.from(p0.getAttribute("position").array), 3)); plain.setIndex(p0.index); plain.applyMatrix4(TURN); const dark = (q: string) => { const o = new THREE.InstancedMesh(plain, hid, at.length); o.frustumCulled = false; o.castShadow = true; o.visible = false; o.name = `real-car-${n}-${q}`; group.add(o); return o; };
      this.kinds.push({ at, shape: S, lod, wheels, plain, shade: dark("shade"), far: dark("far"), stripe: new THREE.Color(SECOND[n] ?? SECOND[S.name] ?? "#ffffff").getHex(THREE.LinearSRGBColorSpace) });
    }
    list.forEach((c, i) => { const r = (k: number) => rnd(i + 1, k); this.o.push({ m: new THREE.Matrix4(), front: new THREE.Matrix4(), c: new THREE.Vector3(), look: lookOf(i, c.model), roll: r(6) * 6.28, steer: r(7) > 0.6 ? (r(8) - 0.5) * 0.9 : 0, lamp: [0, 0, 0, 0], level: -1, was: -1, melt: 1, clock: 0, d: 0 }); });
    this.under = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: underShade(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 }), Math.max(1, list.length)); this.under.frustumCulled = false; this.under.renderOrder = 1; group.add(this.under);
    list.forEach((c, i) => this.set(i, c.x, c.z, c.rot, c.y)); for (const k of this.kinds) k.at.forEach((i, j) => k.far.setMatrixAt(j, this.o[i].m));
  }
  private sized(i: number) { return this.kinds.find((k) => k.at.includes(i))!.shape.info.size; }
  private shadeUnder(i: number) { const [A, B] = this.sized(i), no = this.off.has(i) ? 0 : 1; this.under.setMatrixAt(i, this.a.makeScale(A * 2.24 * no, 1, B * 2.7 * no).premultiply(this.o[i].m).premultiply(this.b.makeTranslation(0, 0.005, 0))); this.under.instanceMatrix.needsUpdate = true; }
  hide(i: number, on: boolean) { if (on === this.off.has(i)) return; if (on) this.off.add(i); else { this.off.delete(i); this.o[i].level = -1; } this.shadeUnder(i); }
  away(i: number) { return this.off.has(i); }
  /** where car `i` stands (town/glass.ts mirrors it) */
  where(i: number): THREE.Matrix4 { return this.o[i].m; }
  pose(i: number, m: THREE.Matrix4) { const o = this.o[i]; o.m.copy(m); o.front.multiplyMatrices(m, TURN); o.c.setFromMatrixPosition(m); this.shadeUnder(i); }
  set(i: number, x: number, z: number, rot: number, y = 0.028) { this.pose(i, new THREE.Matrix4().makeRotationY(rot).setPosition(x, y, z)); }
  /** car `i` drives: its wheels turn, its lamps show it (`dt`: seconds since the last time) */
  drive(i: number, dt: number, g: Going) { const o = this.o[i], s = this.kinds.find((k) => k.at.includes(i))!.shape.info.stands; o.roll = (o.roll + (g.v * dt) / s.r) % (Math.PI * 2); o.steer += (g.steer - o.steer) * (1 - Math.exp(-dt * 7)); o.clock += dt; const on = g.blink && o.clock % 0.72 < 0.36 ? 1 : 0; o.lamp = [g.lights ?? 0, g.brake ? Math.min(1, o.lamp[1] + dt / 0.075) : Math.max(0, o.lamp[1] - dt / 0.115), on && g.blink! > 0 ? 1 : 0, on && g.blink !== 1 ? 1 : 0]; }
  update(cam: THREE.Camera | null, eye?: THREE.Vector3) {
    if (cam) this.fr.setFromProjectionMatrix(this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); const e = eye ?? cam!.position, now = performance.now() / 1000, dt = Math.min(0.1, now - this.last), R = REACH[this.tier]; this.last = now;
    for (const k of this.kinds) {
      const n = k.lod.map(() => 0), w = k.lod.map(() => 0), I = k.shape.info; for (const i of k.at) {
        if (this.off.has(i)) continue;
        const o = this.o[i], r = I.size[0] + 1.1;
        this.s.set(o.c, r);
        const seen = !cam || (this.fr.intersectsSphere(this.s) &&
          (this.tier !== "phone" || !hidden(cam.position, o.c.x, o.c.y + I.size[2] / 2, o.c.z, r, I.size[2] / 2 + .2)));
        if (!seen) { o.melt = 1; o.was = -1; o.level = -1; continue; }
        const d = e.distanceTo(o.c) / Math.max(1, I.size[0] / 2.6); let l = 0; while (l < k.lod.length - 1 && d > R[l] * (l >= o.level && o.level >= 0 ? 1.07 : 0.95)) l++; if (o.level < 0 || Math.abs(d - o.d) > 5) { o.level = l; o.melt = 1; } /* (come into view, or the camera has jumped) */ else if (l !== o.level && o.melt >= 1) { o.was = o.level; o.level = l; o.melt = 0; } o.d = d; if (o.melt < 1) o.melt = Math.min(1, o.melt + dt / MELT);
        const put = (q: number, fade: number) => { for (const x of k.lod[q]) { x.mesh.setMatrixAt(n[q], o.front); this.fill(x, n[q], i, k, fade); } n[q]++; const W = k.wheels[q]; if (W) for (const [x, z, r] of I.wheels) for (const s of [1, -1]) { const y = (z > 0 ? o.steer * LOCK : 0) + (s < 0 ? Math.PI : 0); this.a.makeRotationY(y).multiply(this.b.makeRotationX(o.roll * s)).setPosition(x * s, r, z).premultiply(o.front); W.mesh.setMatrixAt(w[q], this.a); this.fill(W, w[q]++, i, k, fade); } };
        put(o.level, o.melt < 1 ? -(1 - o.melt) : 1); if (o.melt < 1 && o.was >= 0) put(o.was, 1 - o.melt);
      }
      const done = (d: Drawn, c: number) => { d.mesh.count = c; d.mesh.visible = c > 0; if (!c) return; for (const a of [d.mesh.instanceMatrix, d.paint, d.more, d.car, d.lamp]) a.needsUpdate = true; }; k.lod.forEach((q, l) => { for (const d of q) done(d, n[l]); }); k.wheels.forEach((d, l) => d && done(d, w[l]));
    }
  }
  private fill(x: Drawn, j: number, i: number, k: Kind, fade: number) {
    const {model, color} = this.list[i], paint = livery[model], o = this.o[i];
    if (paint) x.paint.setXYZ(j, paint.r, paint.g, paint.b);
    else x.paint.setXYZ(j, ...color);
    x.more.setXYZ(j, k.stripe, 0, fade);
    x.car.setXYZW(j, ...o.look);
    x.lamp.setXYZW(j, ...o.lamp);
  }
  shade(x: number, z: number, on: boolean, moving?: Set<number>) { for (const k of this.kinds) { let n = 0; if (on) for (const i of k.at) { const c = this.o[i].c; if (!moving?.has(i) && !this.off.has(i) && Math.hypot(c.x - x, c.z - z) < 46 && inSun(c.x, 1, c.z, 4)) k.shade.setMatrixAt(n++, this.o[i].m); } k.shade.count = n; k.shade.visible = n > 0; k.shade.instanceMatrix.needsUpdate = true; } }
  far(on: boolean) { for (const k of this.kinds) k.far.visible = on; }
  moving(from: number): THREE.Group { const g = new THREE.Group(); this.kinds.forEach((k) => { for (const i of k.at) if (i >= from) { const o = new THREE.Mesh(k.plain); o.matrixAutoUpdate = false; o.matrix = this.o[i].m; g.add(o); } }); return g; }
  *all(standing: number): Generator<[THREE.BufferGeometry, THREE.Matrix4]> { for (const k of this.kinds) for (const i of k.at) if (i < standing) yield [k.plain, this.o[i].m]; }
}
