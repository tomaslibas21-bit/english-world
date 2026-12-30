import { mailVan } from "../maple/mail";
import { livery } from "../maple/s3-livery";
// The real cars. Their shapes are modelled beforehand (tools/real/cars.py) and lie in public/real/cars, a file for each.
//
//   const garage = await loadGarage(tier, "/real/", { models: ["convertible"], field });   // `models`: only these (else all); `field`: the light over the ground
//   const car = garage.make("convertible", "#e58aa4", "#f3e6cf"); scene.add(car.root);       // where and how turned: car.root, as the game's car
//   car.go(dt, { v, steer, brake, lights, blink });  car.lod?.(distance);                    // every frame
//   car.door?.(1, 0.8);  car.dent?.([0.6, 0.6, 2.1], [0, 0, -1], 0.7);  car.heal?.();
//
// People sit in `car.body` (riders.ts). It throws its shadow by a lighter shape of its own.
import { anew } from "@/game/real/thrift";
import * as THREE from "three";
import type { V3 } from "@/game/real/kit";
import type { Tier } from "@/game/real/materials";
import type { Field } from "@/game/real/person";
import { readCar, type CarInfo, type CarShape, type Level } from "@/game/real/cars/pack";
import { BULBS, DENTS, KIND_NAMES, glassMaterial, newLook, solidMaterial, type ModelLook, type Shared } from "@/game/real/cars/paint";
import { onePlate, pictures } from "@/game/real/cars/pictures";
import { letters } from "../rooms/letters";
import { furnishing, letter } from "@/game/real/cars/things";
import { bits, breath } from "@/game/real/turns";
import type { Garage, Going, RealCar } from "@/game/real/cars/types";

/** A brake lamp's wire: hot within 75 ms, cold again within 115. */
const wire = (k: number, on: boolean | undefined, dt: number) => (on ? Math.min(1, k + dt / 0.075) : Math.max(0, k - dt / 0.115));
export const kindOf = (n: string) => Math.max(0, KIND_NAMES.indexOf(n));

/** The models there are files of. */
export const MODELS = ["convertible", "sedan", "taxi", "police", "hatchback", "suv", "pickup", "van", "colectivo", "beetle", "delivery", "firetruck", "garbage", "ambulance", "bus"];
/** The game's names (and others) for them; what is not there yet takes the nearest that is. */
const AS: Record<string, string[]> = { taxi: ["taxi", "sedan"], police: ["police", "sedan"], ambulance: ["ambulance", "van"], firetruck: ["delivery", "van"], garbage: ["delivery", "van"], colectivo: ["colectivo", "van"], delivery: ["delivery", "van"], bus: ["bus", "colectivo", "van"], beetle: ["beetle", "hatchback"] };
export const nearest = (model: string, have: (n: string) => boolean): string => [model, ...(AS[model] ?? []), "sedan", "hatchback", "convertible"].find(have) ?? model;
const SWITCH: Record<Tier, number[]> = { pc: [17, 42, 95], phone: [9, 30, 70] }, MELT = 0.3;
export interface GarageOptions { models?: string[]; field?: Field | null }
export interface FullGarage extends Garage { shapes: Map<string, CarShape>; shared: Shared; /** the shape a model is drawn with */ shape(model: string): CarShape }

/** the stripe's colour of those that have one */
export const SECOND: Record<string, string> = { taxi: "#161813", police: "#f3f4ee", colectivo: "#203952", bus: "#f1ede0", delivery: "#17385d", firetruck: "#b9281e", garbage: "#4f7f4a", ambulance: "#c43a2c" };
// The van's existing side lettering covers only a narrow line. Spread
// those same points over the clear panels above the sliding-door rail.
// letter() copies this print to the farther views.
function rescuePanels(car:CarShape) {
  const body=car.levels[0].body!.solid!;
  const { position:p, uv, aCar }=body.attributes, sheet=kindOf("sheet");
  for(let i=0;i<p.count;i++) {
    if(aCar.getX(i)!==sheet || Math.abs(p.getX(i))<.78 || uv.getY(i)<.5 || uv.getY(i)>.5625 || uv.getX(i)>.5) continue;
    const side=Math.sign(p.getX(i)), u=uv.getX(i), v=uv.getY(i);
    const z=.14-(side>0?u:.5-u)*4.08, y=1.15+(v-.5)*8;
    // The upper side leans in and the body narrows aft of the door.
    const x=.844-.208*(y-1.2)+.019*Math.min(0,z+.85);
    p.setXYZ(i,side*x,y,z);
    uv.setX(i,u*.5+(side>0?0:.25));
  }
  return car;
}

const files = new Map<string, Promise<CarShape>>();
export const carFile = (tier: Tier, at: string, name: string): Promise<CarShape> => { const u = `${at}cars/${name}${tier === "phone" ? "-s" : ""}.bin`; let p = files.get(u); if (!p) { p = readCar(u, KIND_NAMES, (n) => carFile(tier, at, n)); if (name === "delivery") p = p.then(s => mailVan(s, KIND_NAMES)); if (name === "ambulance") p = p.then(rescuePanels); files.set(u, p); p.catch(() => files.delete(u)); } return p; };
export async function loadGarage(tier: Tier, at: string, o: GarageOptions = {}): Promise<FullGarage> {
  const names = [...new Set((o.models ?? MODELS).map((m) => nearest(m, (n) => MODELS.includes(n))))], all = await Promise.allSettled(names.map((n) => carFile(tier, at, n))), got = all.flatMap((r, i) => { if (r.status === "fulfilled") return [r.value]; console.warn("no car", names[i], r.reason); return []; }), shapes = new Map(got.map((s) => [s.name, s])), k = tier === "pc" ? 2 : 1; await writing(); for (const s of got) { await bits(furnishing(s, kindOf)); await breath(); letter(s, kindOf); await breath(); } if (!got.length) throw new Error("no cars at " + at);
  const shared: Shared = { tier, ...pictures(k), field: { value: o.field ?? null } }, made = new Set<RealCar>(), shape = (m: string) => shapes.get(nearest(m, (n) => shapes.has(n))) ?? got[0]; let n = 0;
  return { shapes, shared, shape, make(model, paint, inside) { const c = build(shape(model), model, shared, 400 + n++, paint, inside, () => made.delete(c)); made.add(c); return c; }, dispose() { for (const c of [...made]) c.dispose(); shared.sheet.dispose(); shared.plates.dispose(); } };
}
/** the script the badges are written in */
let ink: Promise<void> | null = null;
export const writing = () => (ink ??= ready());
async function ready() { await letters(`${import.meta.env.BASE_URL}real/`); try { const f = new FontFace("Pacifico", `url(${import.meta.env.BASE_URL}real/fonts/script.woff2)`); document.fonts.add(await f.load()); } catch { /* (another one then) */ } }

const soft = new Map<string, THREE.Texture>();
/** The shade under a car, on the ground (as long as 2.24 times half its length, as wide as 2.7 times half its width): dark under the floor, a little light in the middle
 *  between the wheels, gone a hand's breadth outside, and darkest where the four tyres stand. `z`, `x`: where they stand, as shares of half its length and width. */
export function underShade(z = 0.62, x = 0.83, /** (else the tyres have shades of their own) */ feet = true): THREE.Texture {
  const key = z.toFixed(2) + x.toFixed(2) + feet, have = soft.get(key); if (have) return have; const W = 256, H = 128, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!, im = g.createImageData(W, H), ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // (in metres of a car 4.3 m long and 1.8 m wide)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const a = Math.abs((i + 0.5) / (W / 2) - 1) * 1.12 * 2.15, b = Math.abs((j + 0.5) / (H / 2) - 1) * 1.35 * 0.9, da = a - 2.02, db = b - 0.82, out = Math.hypot(Math.max(0, da), Math.max(0, db)) + Math.min(0, Math.max(da, db)), end = ss(1.2, 2.1, a), floor = (0.9 - 0.12 * Math.exp(-((a / 0.8) ** 2) - (b / 0.45) ** 2)) * (1 - ss(-0.1 - 0.16 * end, 0.24, out)), wa = a - z * 2.15, wb = b - x * 0.9, wheel = .73 * Math.exp(-((wa / .35) ** 2) - (wb / .22) ** 2), foot = feet ? .985 * (1 - ss(.83, 1.72, Math.hypot(wa / .14, wb / .098))) : 0;
    im.data[(j * W + i) * 4 + 3] = 250 * (1 - (1 - floor) * (1 - wheel) * (1 - foot)); }
  g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); soft.set(key, t); anew(() => { for (const q of soft.values()) q.dispose(); soft.clear(); }); return t;
}
/** The dark spot right under one tyre (a piece of ground 0.6 x 0.46 m): black where it stands, gone a hand's breadth away. */
let foot: THREE.Texture | null = null; const FOOT = [0.3, 0.23];
function footShade(): THREE.Texture {
  if (foot) return foot; const N = 64, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d")!, im = g.createImageData(N, N), ss = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = ((i + 0.5) / (N / 2) - 1) * FOOT[0], b = ((j + 0.5) / (N / 2) - 1) * FOOT[1], near = 1 - ss(0.62, 1.5, Math.hypot(a / 0.125, b / 0.105)), wide = 0.6 * Math.exp(-((a / 0.17) ** 2) - (b / 0.13) ** 2) * (1 - ss(0.72, 1, Math.max(Math.abs(a) / FOOT[0], Math.abs(b) / FOOT[1]))); im.data[(j * N + i) * 4 + 3] = 250 * (1 - (1 - 0.95 * near) * (1 - wide)); }
  g.putImageData(im, 0, 0); foot = new THREE.CanvasTexture(c); anew(() => { foot?.dispose(); foot = null; }); return foot;
}
/** where the tyre begins and what kind of wheel it is, from its shape */
const rimOf = (S: CarShape): THREE.Vector2 => { const g = S.levels[0].wheel?.solid; if (!g) return new THREE.Vector2(0.18, 0); const p = g.getAttribute("position"), k = g.getAttribute("aCar"), of = (n: string) => KIND_NAMES.indexOf(n), tyre = of("tyre"), white = of("white"), cast = of("alloy"); let r = 9, w = 0, a = 0, far = 0; for (let i = 0; i < p.count; i++) { const q = Math.hypot(p.getY(i), p.getZ(i)), c = k.getX(i); if (c === tyre) r = Math.min(r, q); if (c === white) w = 1; if (c === cast) { a++; far = Math.max(far, q); } } r -= 0.004; return new THREE.Vector2(r, w ? 1 : a && far > r * 0.985 ? 2 : 0); };
/** where the bulbs in front are and how wide their bowls: found in the near shape */
const bowls = new WeakMap<CarShape, THREE.Vector4[]>();
export const bulbsOf = (S: CarShape): THREE.Vector4[] => { let b = bowls.get(S); if (!b) bowls.set(S, (b = findBulbs(S))); return b.map((v) => v.clone()); };
const findBulbs = (S: CarShape): THREE.Vector4[] => {
  const L: { x: number; y: number; n: number; r: number }[] = [], g = S.levels[0].body?.solid; if (g) { const p = g.getAttribute("position"), k = g.getAttribute("aCar"), of = (n: string) => KIND_NAMES.indexOf(n), bulb = of("bulb"), cup = of("mirror"), box = of("reflector"), near = (x: number, y: number) => L.reduce<{ d: number; l: (typeof L)[0] | null }>((a, l) => { const d = Math.hypot(l.x / l.n - x, l.y / l.n - y); return d < a.d ? { d, l } : a; }, { d: 1e9, l: null });
    for (let i = 0; i < p.count; i++) if (k.getX(i) === bulb && p.getX(i) > 0 && p.getZ(i) > 1) { const q = near(p.getX(i), p.getY(i)); if (q.l && q.d < 0.05) { q.l.x += p.getX(i); q.l.y += p.getY(i); q.l.n++; } else L.push({ x: p.getX(i), y: p.getY(i), n: 1, r: 0 }); }
    const top = Math.max(...L.map((l) => l.y / l.n)); for (let i = 0; i < p.count; i++) { const c = k.getX(i); if (p.getX(i) <= 0 || p.getZ(i) < 1 || (c !== cup && c !== box)) continue; const q = near(p.getX(i), p.getY(i)); if (q.l && q.d < 0.12 && (c === cup || q.l.y / q.l.n < top - 0.1)) q.l.r = Math.max(q.l.r, q.d); } L.sort((a, b) => b.y / b.n - a.y / a.n); return Array.from({ length: BULBS }, (_, i) => { const l = L[i]; return l ? new THREE.Vector4(l.x / l.n, l.y / l.n, l.r || 0.04, l.y / l.n < top - 0.1 ? 0.6 : 1) : new THREE.Vector4(); }); }
  return Array.from({ length: BULBS }, () => new THREE.Vector4());
};
// Only the colour, damage and lamps change from car to car. Find the bowls and rims once per shape.
const looks = new WeakMap<CarShape, ModelLook>();
export function modelLook(S: CarShape): ModelLook {
  const found = looks.get(S);
  if (found) return found;
  const I = S.info, m = { uBulbs: { value: bulbsOf(S) }, uHang: { value: new THREE.Vector3(I.mirror[0], I.mirror[1] - 0.03, I.mirror[2] - 0.02) }, uRim: { value: rimOf(S) }, uAxle: { value: new THREE.Vector4(I.stands.front, I.stands.back, I.size[1], I.stands.r) }, uBand: { value: new THREE.Vector4(...(S.name === "police" ? [.302, .925, -.86, .735] : I.band ?? [9, 9, 0, 0])) }, uWipe: { value: new THREE.Vector4(...(I.wipe ?? [99, 0, 0, 1])) } };
  looks.set(S, m);
  return m;
}
const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }); hidden.name = "car-shadow";
/** The cab at the stand has its own wear. */
const RIGO = 24.5 / 180 / 57.31;
/** how far the steering wheel goes round from the middle to the stop (radians) */
export const TURNS = 2.25;
/** how far the front wheels turn at the most */
export const LOCK = 0.56;

function build(S: CarShape, model: string, shared: Shared, n: number, paint: THREE.ColorRepresentation, inside: THREE.ColorRepresentation | undefined, gone: () => void): RealCar {
  const I: CarInfo = S.info, look = newLook(), M = modelLook(S), solid = solidMaterial(shared, look, M), turning = solidMaterial(shared, { ...look, uDents: { value: 0 } }, M, true), glass = glassMaterial(shared, look, M), going = { value: 1 }, root = new THREE.Group(), body = new THREE.Group(), plate = onePlate(n, shared.tier === "pc" ? 1 : 0.5, model === "taxi" ? 101 : n); look.uPlate.value = plate; look.uCar.value.set(model === "taxi" ? RIGO : (n * 0.6180339) % 1, 0.32, 0.2, 0); root.name = "car-" + model; body.name = "car-body"; root.add(body);
  const mesh = (g: THREE.BufferGeometry | undefined, m: THREE.Material, to: THREE.Object3D, name: string) => { if (!g) return null; const o = new THREE.Mesh(g, m); o.name = "car-" + name; o.receiveShadow = m !== glass; if (m === glass) o.renderOrder = 5; to.add(o); return o; };
  // ---- the levels: near one with doors, wheels and steering wheel that move, then ever simpler
  const near: THREE.Object3D[] = [], levels: THREE.Object3D[][] = [near], L0 = S.levels[0]; for (const g of ["solid", "glass"] as const) { const o = mesh(L0.body?.[g], g === "solid" ? solid : glass, body, g); if (o) near.push(o); }
  const hinge = I.hinge ?? [I.size[1] - 0.06, 0.6, 0.6], doors = ([1, -1] as const).map((s) => { const p = new THREE.Group(), d = L0[s > 0 ? "door" : "door-"]; p.position.set(hinge[0] * s, hinge[1], hinge[2]); p.name = "car-door"; body.add(p); near.push(p); for (const g of ["solid", "glass"] as const) mesh(d?.[g], g === "solid" ? solid : glass, p, "door-" + g)?.position.set(-hinge[0] * s, -hinge[1], -hinge[2]); return p; });
  const column = new THREE.Group(), wheel = new THREE.Group(); column.position.set(...I.wheel.at); column.rotation.x = I.wheel.tilt + Math.PI; column.add(wheel); body.add(column); near.push(column); mesh(L0.steer?.solid, solid, wheel, "steer");
  const wheels: THREE.Group[] = [], hubs: THREE.Group[] = [], turn: THREE.Group[] = [], rims: (THREE.Mesh | null)[][] = [[], []]; for (const [x, z, r] of I.wheels) for (const s of [1, -1]) { const w = new THREE.Group(), h = new THREE.Group(), t = new THREE.Group(); w.name = "car-wheel"; w.position.set(x * s, 0, z); h.position.y = r; if (s < 0) h.rotation.y = Math.PI; h.add(t); w.add(h); root.add(w); wheels.push(w); hubs.push(h); turn.push(t); rims[0].push(mesh(L0.wheel?.solid, turning, t, "rim")); rims[1].push(mesh(S.levels[1]?.wheel?.solid, turning, t, "rim")); }
  for (let i = 1; i < S.levels.length; i++) { const l: Level = S.levels[i], a: THREE.Object3D[] = []; for (const g of ["solid", "glass"] as const) { const o = mesh(l.body?.[g], g === "solid" ? solid : glass, body, g + i); if (o) { o.visible = false; a.push(o); } } levels.push(a); }
  const shade = S.levels[Math.min(2, S.levels.length - 1)].body!.solid!, dark = new THREE.Mesh(shade, hidden); dark.name = "car-shade"; dark.castShadow = true; body.add(dark);
  const under = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 10, 8).rotateX(-Math.PI / 2).rotateY(Math.PI / 2), new THREE.MeshBasicMaterial({ map: underShade((I.stands.front - I.stands.back) / 2 / I.size[0], I.stands.side / I.size[1], false), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -4 })); under.name = "car-under"; under.scale.set(I.size[1] * 2.7, 1, I.size[0] * 2.24); under.position.y = 0.012; under.renderOrder = 1; root.add(under);
  const nw = wheels.length, spots = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(nw * 12), 3), sc = new THREE.BufferAttribute(new Float32Array(nw * 16).fill(1), 4); spots.setAttribute("position", sp); spots.setAttribute("color", sc); spots.setAttribute("uv", new THREE.Float32BufferAttribute(Array.from({ length: nw }, () => [0, 0, 1, 0, 1, 1, 0, 1]).flat(), 2)); spots.setIndex(Array.from({ length: nw }, (_, i) => [0, 1, 2, 0, 2, 3].map((k) => k + i * 4)).flat()); spots.boundingSphere = new THREE.Sphere(new THREE.Vector3(), I.size[0] + 0.5);
  const feet = new THREE.Mesh(spots, new THREE.MeshBasicMaterial({ map: footShade(), vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -6 })); feet.name = "car-feet"; feet.renderOrder = 1; root.add(feet); let flat = true;
  const shades = (spot: readonly number[], lift: readonly number[], over: ((x: number, z: number) => number) | null) => {
    for (let i = 0; i < nw; i++) { const w = wheels[i].position, q = Math.min(i, 3), y = (spot[q] ?? 0) + 0.014, t = Math.min(1, Math.max(0, ((lift[q] ?? 0) - 0.006) / 0.1)), k = 1 - t * t * (3 - 2 * t), a = hubs[i].rotation.y, s = Math.sin(a), c = Math.cos(a); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], j) => { const b = v * FOOT[1], d = u * FOOT[0]; sp.setXYZ(i * 4 + j, w.x + b * c + d * s, y, w.z - b * s + d * c); sc.setW(i * 4 + j, k); }); } sp.needsUpdate = sc.needsUpdate = true;
    if (!over && flat) return; const P = under.geometry.getAttribute("position"); for (let i = 0; i < P.count; i++) P.setY(i, over ? over(P.getX(i) * under.scale.x, P.getZ(i) * under.scale.z) : 0); P.needsUpdate = true; flat = !over; };
  // a bus: its two doors fold in, each leaf on its own side
  const leaves = (I.leaves ?? []).map((l, i) => { const p = new THREE.Group(), d = L0[`leaf${i}`]; p.position.set(...l.at); p.name = "car-door"; body.add(p); near.push(p); for (const g of ["solid", "glass"] as const) mesh(d?.[g], g === "solid" ? solid : glass, p, "door-" + g)?.position.set(-l.at[0], -l.at[1], -l.at[2]); return p; });
  // each level's meshes; while one shape melts into the next, the old one wears materials of its own (the same programs, another uFade)
  const worn = levels.map((l, j) => { const a: THREE.Mesh[] = []; for (const o of [...l, ...(rims[j] ?? [])]) o?.traverse((q) => { if ((q as THREE.Mesh).isMesh && q.name.startsWith("car-")) a.push(q as THREE.Mesh); }); return a; }), old = new Map<THREE.Material, THREE.Material>(), leaving = (m: THREE.Material) => { let o = old.get(m); if (!o) { const L = { ...look, uFade: going }; o = m === solid ? solidMaterial(shared, L, M) : m === turning ? solidMaterial(shared, { ...L, uDents: { value: 0 } }, M, true) : glassMaterial(shared, L, M); old.set(m, o); old.set(o, m); } return o; };
  let level = 0, was = -1, melt = 1, far = -99, then = 0, bend = 0, hand = 0, clock = 0, before = 0; const swing = look.uSwing.value, sway = new THREE.Vector2(), lamp = look.uLamp.value, seen = (i: number, on: boolean) => { for (const o of levels[i]) o.visible = on; for (const o of rims[i] ?? []) if (o) o.visible = on; };
  const settle = () => { if (was >= 0) { for (const o of worn[was]) o.material = leaving(o.material as THREE.Material); seen(was, false); was = -1; } melt = 1; look.uFade.value = 1; }, show = (i: number, at: number, cut = false) => { if (cut && was >= 0) settle(); const now = performance.now() / 1000, jump = cut || Math.abs(at - far) > 5 || now - then > 1; far = at; if (i !== level) { settle(); if (jump) seen(level, false); else { was = level; melt = 0; for (const o of worn[was]) o.material = leaving(o.material as THREE.Material); } level = i; seen(i, true); } else if (was >= 0) melt += Math.min(0.1, now - then) / MELT; then = now; if (was >= 0) { if (melt >= 1) settle(); else { going.value = 1 - melt; look.uFade.value = melt - 1; } } };
  for (const o of rims[1]) if (o) o.visible = false;
  const car: RealCar = {
    model, root, body, wheel, wheels, stands: I.stands, shade, shades, cockpit: { driver: I.driver, passenger: I.passenger, back: I.back, wheel: I.wheel, gas: I.gas, rest: I.rest, door: I.door, hinge: I.hinge, mirror: I.mirror }, size: I.size, roofed: !!I.roofed, tris: Object.entries(L0).reduce((a, [k, v]) => a + v!.tris * (k === "wheel" ? 4 : 1), 0),
    go(dt: number, g: Going) {
      const roll = g.v * dt / I.stands.r; /* (hands need time: from the middle to the stop about half a second, back to the middle a little more; the wheel begins and ends softly) */ { const d = g.steer - bend, most = Math.abs(g.steer) < Math.abs(bend) ? 1 / 0.65 : 1 / 0.48, to = Math.max(-most, Math.min(most, d * 9)); hand += (to - hand) * (1 - Math.exp(-dt * 22)); bend = Math.abs(d) < 1e-4 && Math.abs(hand) < 1e-3 ? g.steer : Math.max(-1, Math.min(1, bend + hand * dt)); } wheel.rotation.z = bend * TURNS * (Math.cos(column.rotation.x) < 0 ? 1 : -1);
      // (the wheel on the inside of a bend turns further)
      // Each tyre follows its own circle. The outside front one travels farthest.
      const base = I.stands.front - I.stands.back, curve = Math.tan(bend * LOCK) / base;
      hubs.forEach((h, i) => {
        const s = i % 2 ? -1 : 1, along = 1 - s * I.stands.side * curve, across = i > 1 ? 0 : base * curve;
        h.rotation.y = Math.atan2(across, along) + (s < 0 ? Math.PI : 0);
        turn[i].rotation.x = (turn[i].rotation.x + roll * s * Math.hypot(along, across)) % (Math.PI * 2);
      });
      // (what hangs from the mirror: a pendulum as long as a hand, pushed about by the car)
      if (dt > 0 && level === 0) { const ahead = Math.max(-9, Math.min(9, (g.v - before) / dt)), side = Math.max(-9, Math.min(9, g.v * g.v * curve)), n = Math.ceil(dt / 0.012), d = dt / n; for (let i = 0; i < n; i++) { sway.x += (-swing.x * 62 - side * 4.4 - sway.x * 1.9 + Math.sin(clock * 7.3) * Math.min(1, Math.abs(g.v) * 0.2) * 1.2 + Math.sin(clock * 7.7 + Math.sin(clock * 0.9)) * (0.35 + 0.3 * Math.sin(clock * 0.53))) * d; sway.y += (-swing.y * 62 - ahead * 4.4 - sway.y * 1.9 + Math.sin(clock * 5.9 + 1) * Math.min(1, Math.abs(g.v) * 0.2) * 1.5 + Math.sin(clock * 7.4 + 2) * (0.22 + 0.2 * Math.sin(clock * 0.71 + 1))) * d; swing.addScaledVector(sway, d); } swing.x = Math.max(-0.9, Math.min(0.9, swing.x)); swing.y = Math.max(-0.7, Math.min(0.7, swing.y)); } before = g.v;
      look.uReverse.value = wire(look.uReverse.value, g.v < -0.15, dt);
      look.uSpin.value = Math.min(1.6, Math.abs(g.v) / I.stands.r / 140); clock += dt; const on = g.blink && clock % 0.72 < 0.36 ? 1 : 0; lamp.set(g.lights ?? 0, wire(lamp.y, g.brake, dt), on && g.blink! > 0 ? 1 : 0, on && g.blink !== 1 ? 1 : 0);
    },
    paint(c) { look.uPaint.value.set(livery[model] ?? c); look.uTrim.value.copy(look.uPaint.value).multiplyScalar(0.8); }, own(k, d, a) { look.uCar.value.set(k, d, a, 0); const p = onePlate(400 + n, shared.tier === "pc" ? 1 : 0.5, Math.floor(k * 31.99) + 101); (look.uPlate.value as THREE.Texture).dispose(); look.uPlate.value = p; }, wear(age, dust) { look.uCar.value.z = age; look.uCar.value.y = dust; },
    door(s, open) { if (leaves.length) { if (s < 0) leaves.forEach((p, i) => { p.rotation.y = I.leaves![i].turn * open; }); return; } doors[s > 0 ? 0 : 1].rotation.y = -s * open * 1.12; },
    dent(at: V3, dir: V3, k: number, scrape = 0.5) {
      const i = Math.min(look.uDents.value, DENTS - 1); if (look.uDents.value === DENTS) for (let j = 0; j < DENTS - 1; j++) { look.uDentA.value[j].copy(look.uDentA.value[j + 1]); look.uDentB.value[j].copy(look.uDentB.value[j + 1]); } const l = Math.hypot(...dir) || 1, r = 0.26 + 0.34 * k, B = look.uBroken.value, z = [I.stands.front, I.stands.back]; void scrape;
      look.uDentA.value[i].set(at[0], at[1], at[2], r); look.uDentB.value[i].set(dir[0] / l, dir[1] / l, dir[2] / l, 0.03 + 0.15 * k); look.uDents.value = i + 1; const end = at[2] > z[0] + 0.3 ? 0 : at[2] < z[1] - 0.3 ? 2 : -1; if (end >= 0 && k > 0.25) { const c = [B.x, B.y, B.z, B.w], half = I.size[1] * 0.75; for (const s of [0, 1]) if (Math.abs(at[0] - (s ? -half : half)) < r + 0.12) c[end + s] = 1; B.set(c[0], c[1], c[2], c[3]); }
    },
    heal() { look.uDents.value = 0; look.uBroken.value.set(0, 0, 0, 0); },
    lod(d, cut) { const W = SWITCH[shared.tier]; let i = 0; while (i < levels.length - 1 && d > W[i] * (i >= level ? 1.06 : 0.94)) i++; show(i, d, cut); },
    dispose() { root.removeFromParent(); for (const m of new Set([solid, turning, glass, ...old.keys()])) m.dispose(); look.uPlate.value?.dispose(); (under.material as THREE.Material).dispose(); under.geometry.dispose(); feet.material.dispose(); spots.dispose(); gone(); },
  };
  const second = SECOND[model]; if (second) look.uPaint2.value.set(second); car.paint(paint); if (inside !== undefined) look.uInside.value.set(inside); return car;
}
