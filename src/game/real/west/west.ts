// Puts the west together: the meadow, the cenote and the ruins as one place that comes in when somebody walks towards it,
// with light of its own. The town's stage gives the sky, the sun and the shades (stage.ts); a small page of its own does
// the same without the town (sample/west.ts).
import * as THREE from "three";
import { loadPicture, pictureBeside } from "../thrift";
import { Kit } from "../kit";
import { materials, surfacesFor, type Look, type Tier } from "../materials";
import type { Field } from "../person";
import { roundAbout } from "../six";
import { paintSurfaces, type SurfaceTextures } from "../surfaces";
import type { Sheet } from "../green/leaves";
import type { Plants } from "../green/herd";
import { Detail } from "../town/town";
import { View } from "../view";
import { buildCenote, cenoteLife, forgetRock, hideRock, readyCenote } from "./cenote";
import { buildRuins, guards, ruinsLife } from "./ruins";
import { buildGround, groundMaterial, paint } from "./ground";
import { buildGreen, makeBlades, sheets, type Beds } from "./green";
import { CEN, WEST } from "./plan";
import type { Hero } from "../hero";
import { KARST } from "./karst";
import type { Stroke, Swim } from "./swim";
import { WEST_SURFACES } from "./surfaces";
import { calm, moving, type Later } from "../turns";

/** The parts, each with a light map of its own (the cenote's stone has one for itself, so it stays right whatever changes round it). */
export type Part = "cenote" | "ruins" | "rock";
export const PARTS: Part[] = ["cenote", "ruins", "rock"];
/** The light over the ground here: x from, z from, 1 / width, 1 / depth (bake.py FIELD=-164,-108,-90,22). */
export const WEST_FIELD = new THREE.Vector4(-164, -90, 1 / 56, 1 / 112);
/** What a part adds that moves or is drawn its own way (water, vines, birds, signs…). */
export interface Life { group: THREE.Group; /** what throws a shade near the learner (stage.ts `moving`) */ shade?: THREE.Object3D; update?(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3): void; /** somebody in its water: true while they swim (swim.ts) */ bathe?(hero: Hero, dt: number, p: THREE.Vector3, heading: number, s: Stroke, cam: THREE.PerspectiveCamera, h: number): boolean; /** the camera for whoever swims there */ film?: Swim["film"]; /** plants of its own */ grow?(B: Beds, r: () => number): void; dispose?(): void }
export interface WestHost { renderer: THREE.WebGLRenderer; tier: Tier; /** where the files lie (".../real/") */ at: string; /** the town's look (surfaces, time) */ look: Look; own?: { sheet: Sheet; barks: Record<string, SurfaceTextures> }; light: ((p: Part) => string) | null; field: string | null; /** what mirrors in water and wet stone until a part looks round for itself */ sky: THREE.Texture | null; /** the sun's shadow camera needs a new picture */ sun: THREE.DirectionalLight; /** when it has to wait: the learner is on their way elsewhere */ later?: Later }
export interface West { group: THREE.Group; /** what throws a shade near the learner (stage.ts `moving`) */ shade: THREE.Group; kits: Record<Part, Kit>; plants: Plants; detail: Detail; view: View; field: Field | null; bright(x: number, z: number): number; update(dt: number, cam: THREE.PerspectiveCamera, me: THREE.Vector3): void; /** the learner in the cenote's water (swim.ts): true while they swim, then they are placed and posed here */ bathe(hero: Hero, dt: number, p: THREE.Vector3, heading: number, s: Stroke, cam: THREE.PerspectiveCamera, h: number): boolean; /** the camera while they swim */ film: Swim["film"]; /** its painted surfaces, and which of them a material has (for the light's making) */ surfaces: Record<string, SurfaceTextures>; surfaceOf(mat: string): string; /** what stands for its plants in the whole town's shade (Stage.wider) */ far(on: boolean): void; dispose(): void }

const load = (url: string) => loadPicture(url).catch(() => null);
/** Between two pieces of work: lets a picture through. */
export const breathe = () => { const now = Date.now(), t = now - began; most = Math.max(most, t); all += t; if (import.meta.env.DEV) L.push(Math.round(t)); return new Promise<void>((ok) => setTimeout(ok, 0)).then(() => calm(later)).then(() => { began = Date.now(); }); };
let later: Later = moving, began = 0, most = 0, all = 0; const L: number[] = []; export const pieces = () => L;
/** The longest piece of work without a pause, and all of it (ms). */
export const slices = () => [Math.round(most), Math.round(all)];
export async function createWest(h: WestHost): Promise<West> {
  later = h.later ?? moving; const { renderer: r, tier } = h, pc = tier === "pc", [field, sides, ...lights] = await Promise.all([h.field ? load(h.field) : null, h.field ? load(h.field.replace("field", "side")).catch(() => null) : null, ...PARTS.map((p) => (h.light ? pictureBeside(h.light(p), false).catch(() => null) : null))]); began = Date.now(); for (const l of lights) if (l) { l.channel = 1; l.anisotropy = 4; l.needsUpdate = true; } if (field) { field.flipY = false; field.generateMipmaps = false; field.minFilter = THREE.LinearFilter; field.needsUpdate = true; }
  const surfaces = { ...h.look.surfaces }; for (const n of [...WEST_SURFACES, ...KARST]) { const done: Promise<unknown>[] = []; Object.assign(surfaces, paintSurfaces(r, (pc ? 1024 : 512) * (n === "kaan" ? 2 : 1), [n], done)); await Promise.all(done); await breathe(); } /* (their brushes are made beside the page: waiting for the first one held the picture for up to 1.9 seconds on a busy laptop) */
  const F: Field | null = field ? { map: roundAbout(field, sides, !pc), at: WEST_FIELD, six: 0.4, flat: field } : null, look: Look = { ...h.look, surfaces, field: field ? { map: field, at: WEST_FIELD } : undefined }, cover = await paint(breathe); groundMaterial(cover); await breathe();
  const kits: Record<Part, Kit> = { cenote: new Kit(), ruins: new Kit(), rock: new Kit() }, group = new THREE.Group(); group.name = "real-west"; const places: Record<Part, THREE.Group> = { cenote: new THREE.Group(), ruins: new THREE.Group(), rock: new THREE.Group() }; for (const p of PARTS) group.add(places[p]); await readyCenote(h.at, pc); buildGround(kits); buildCenote(kits.cenote, kits.rock); await breathe(); for (const _ of buildRuins(kits.ruins)) await breathe();
  const unseen = new Kit(); guards(unseen); const seeing = View.made([...Object.values(kits), unseen], WEST.x0, WEST.z0, WEST.x1 + 2, WEST.z1); let seen = seeing.next(); while (!seen.done) { await breathe(); seen = seeing.next(); } const view = seen.value; view.posts.length = Math.min(view.posts.length, 400); hideRock();
  // (into meshes: one for each material in each field of 32 m, a few at a time)
  for (const [i, p] of PARTS.entries()) { kits[p].pack(2048); await breathe(); const mats = materials({ ...look, lightMap: lights[i] }), by = new Map<string, Kit["pieces"]>(); for (const q of kits[p].pieces) { let x = 0, z = 0; const n = q.pos.length / 3; for (let j = 0; j < q.pos.length; j += 3) { x += q.pos[j]; z += q.pos[j + 2]; } const at = `${q.mat}@${Math.floor(x / n / 32)},${Math.floor(z / n / 32)}`; (by.get(at) ?? by.set(at, []).get(at)!).push(q); } for (const L of by.values()) { const part = new Kit(); part.pieces = L; const o = part.build(mats, 2048, 32, false, false, !pc, true).children; if (o.length) places[p].add(...o); if (Date.now() - began > 25) await breathe(); } await breathe(); }
  const own = h.own ?? sheets(r, pc), L = { tier, time: h.look.time, field, at: WEST_FIELD }, lives = [await cenoteLife(h, { ...look, lightMap: lights[2] }, breathe), await breathe().then(() => ruinsLife(h, look, kits.ruins))]; const shade = new THREE.Group(); for (const l of lives) { group.add(l.group); if (l.shade) shade.add(l.shade); }
  const plants = await buildGreen(r, L, own, (B, q) => { for (const l of lives) l.grow?.(B, q); }), blades = makeBlades(L, own.sheet, cover); group.add(plants.group, blades); group.updateMatrixWorld(true);
  const detail = new Detail(tier, group), bright = field ? brightness(field) : () => 2.7; let shaded = false;
  for (const l of lives) delete l.grow; /* (it held on to the rock) */ forgetRock(); if (!import.meta.env.DEV) for (const k of Object.values(kits)) k.pieces = []; /* (they are on the graphics card now; only the light's making asks for them) */
  return { group, shade, kits, plants, detail, view, field: F, bright, surfaces, surfaceOf: (m) => surfacesFor([m])[1] ?? "plain", film: (...a) => { for (const l of lives) l.film?.(...a); }, bathe: (...a) => { let y = false; for (const l of lives) y = l.bathe?.(...a) || y; return y; }, far: (on) => { if (on) places.ruins.visible = true; plants.far(on); }, update(dt, cam, me) {
    { /* (down by the cenote the jungle hides the ruins) */ const p = cam.position, d = Math.hypot(p.x - CEN.x, p.z - CEN.z), low = p.y < 4.2; places.ruins.visible = !(low && d < (places.ruins.visible ? 17 : 19)); }
    detail.update(cam.position); plants.update(cam, undefined, dt); for (const l of lives) l.update?.(dt, cam, me);
    // (its plants stand ready for the sun's fine picture only when one is about to be taken)
    const need = h.sun.shadow.needsUpdate || !!h.sun.userData.turn; if (need) { plants.shade(me.x, me.z, true); shaded = true; } else if (shaded) { plants.shade(0, 0, false); shaded = false; }
  }, dispose() { for (const l of lives) l.dispose?.(); cover.what.dispose(); cover.lie.dispose(); group.traverse((o) => { (o as THREE.Mesh).geometry?.dispose(); }); for (const t of [field, sides, F?.map, ...lights]) t?.dispose(); group.removeFromParent(); shade.removeFromParent(); } };
}
/** People out here are lit by this place's own light: `W` instead of the town's `T` (one set of numbers all of them share). */
export { lightPeople } from "../person";
function brightness(t: THREE.Texture): (x: number, z: number) => number {
  const w = 56, d = 112, c = document.createElement("canvas"); c.width = w; c.height = d * 2; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(t.image as CanvasImageSource, 0, 0, w, d * 2); const p = g.getImageData(0, 0, w, d * 2).data, l = (v: number) => (v / 255) ** 2 * 9.42;
  return (x, z) => { const i = Math.min(w - 1, Math.max(0, Math.floor((x - WEST_FIELD.x) * WEST_FIELD.z * w))), j = Math.min(d - 1, Math.max(0, Math.floor((z - WEST_FIELD.y) * WEST_FIELD.w * d))); let s = 0; for (const q of [j, j + d]) { const k = (q * w + i) * 4; s += l(p[k]) * 0.3 + l(p[k + 1]) * 0.5 + l(p[k + 2]) * 0.2; } return s; };
}
