// Asks for shader programs long before a picture needs them: many side by side take little longer than one, while a picture that comes upon a new one stands still
// until it is there, for each of them again.
import * as THREE from "three";
import { anew } from "../thrift";
import { unseen } from "./stroke";
import { atOnce, bits, breath, calm, paced, shown, type Later } from "../turns";
export { breath } from "../turns";

/** The lights of a scene, found once for all that is asked for in one go: three.js looks for them in everything there is each time it is asked, a town of 600 shapes would be gone through 600 times. */
const lit = new Map<THREE.Object3D, THREE.Object3D[]>(); export const lights = (s: THREE.Object3D) => { let l = lit.get(s); if (!l) { lit.set(s, (l = [])); const found = l; THREE.Object3D.prototype.traverseVisible.call(s, (o) => { if ((o as THREE.Light).isLight) found.push(o); }); queueMicrotask(() => lit.delete(s)); } return l; };
/** What the card is still at: never more than so many programs at a time. Whatever is drawn without having been asked for (the film's own steps, a shade) waits until all that were asked for before it are through, and the whole browser with it: behind three hundred of the town's that was up to eight seconds. */
const making: { p: { isReady(): boolean; program?: unknown }; t: number }[] = [], MOST = 20;
/** While one plays only a few: something in the picture that nobody had asked for waits behind all that were, and the picture with it. On a laptop whose memory was full that was up to 2.8 seconds behind twenty (31 December). */
const most = (soon = false) => (shown() ? (soon ? 8 : 3) : MOST);
let counted = new WeakSet<object>(), known = new WeakSet<THREE.Material>(), epoch = 0;
const resetWarm = () => { epoch++; making.length = 0; counted = new WeakSet(); known = new WeakSet(); anew(resetWarm); };
anew(resetWarm);
const full = (soon?: boolean) => { while (making.length) { const { p, t } = making[0]; if (p.program && performance.now() - t < 20000 && !p.isReady()) break; making.shift(); } return making.length >= most(soon); };
let film4: THREE.WebGLRenderTarget | null = null;
export const warmed = (r: THREE.WebGLRenderer, o: THREE.Object3D) => { const m = (o as THREE.Mesh).material; return !!m && [m].flat().every((x) => known.has(x) && (r.properties.get(x) as { __version?: number; currentProgram?: { isReady(): boolean } }).__version === x.version && !!(r.properties.get(x) as { currentProgram?: { isReady(): boolean } }).currentProgram?.isReady()); };
/** A program that is made a second time is one of those every room has (its stone, its steel, its wool, people's teeth): on computers it stays from then on, whoever lets go of it. Else each room threw some twenty away as one left it, and the next one made them anew. (Those of one room or one person only go with them.) */
const once = new Set<string>(), kept = (p: { cacheKey: string; usedTimes: number }) => { if (once.has(p.cacheKey)) p.usedTimes++; else once.add(p.cacheKey); };
/** Until all of these can be drawn with at once: their programs were asked for (`compile`) and are made beside the page. False: the card has thrown everything away, or it took more than twenty seconds (nobody waits yet while they are still at the title page). (One after the other: they come about in the order they were asked for, and each question costs a little.) */
export async function usable(r: THREE.WebGLRenderer, all: THREE.Material[], share?: (k: number) => void, off?: () => boolean): Promise<boolean> {
  const ep = epoch, of = (m: THREE.Material) => (r.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram; for (let i = 0, end = performance.now() + 20000, most = end + 160000; i < all.length; ) { if (ep !== epoch || off?.() || r.getContext().isContextLost()) return false; const p = of(all[i]); if (!p || p.isReady()) { i++; continue; } if (paced() && performance.now() < most) end = performance.now() + 20000; if (performance.now() > end) return false; share?.(i / all.length); await new Promise((ok) => setTimeout(ok, 20)); } return true;
}
/** Has the shaders of `what` ready before they are needed, without stopping the page: made for `scene`'s light, as the picture will be drawn (`pc`: into the film, without a curve). `share`: how far it is (0 to 1). They are asked for one shape after the other (turns.ts): a whole room in one go would hold up the pictures; `now`: all before this returns. `but`: what under it isn't needed yet; `had`: which things are ready already. */
export async function warm(r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera, share?: (k: number) => void, now = false, but: readonly THREE.Object3D[] = [], had?: (o: THREE.Object3D) => boolean, off?: () => boolean, /** it has to wait while this says so (turns.ts) */ later?: Later) {
  const ep = epoch, dead = () => ep !== epoch || !!off?.() || r.getContext().isContextLost();
  const every = new Set<THREE.Material>(), ask = (o: THREE.Object3D) => {
    if (pc && !film4) { film4 = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); anew(() => { film4?.dispose(); film4 = null; }); } const t = r.getRenderTarget(), tone = r.toneMapping, on = r.shadowMap.enabled, type = r.shadowMap.type; r.setRenderTarget(pc ? film4 : null); r.toneMapping = pc ? THREE.NoToneMapping : THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    if (o !== scene) scene.traverseVisible = (f) => { for (const l of lights(scene)) f(l); };
    try { for (const m of r.compile(o, cam, scene) as unknown as Set<THREE.Material>) { every.add(m); const p = (r.properties.get(m) as { currentProgram?: (typeof making)[0]["p"] }).currentProgram; if (p && !counted.has(p)) { counted.add(p); making.push({ p, t: performance.now() }); if (pc) kept(p as unknown as Parameters<typeof kept>[0]); } } } finally { delete (scene as { traverseVisible?: unknown }).traverseVisible; r.setRenderTarget(t); r.toneMapping = tone; r.shadowMap.enabled = on; r.shadowMap.type = type; }
  }, shapes: THREE.Object3D[] = [], find = (o: THREE.Object3D) => { if (but.includes(o)) return; if ((o as THREE.Mesh).material && !had?.(o)) shapes.push(o); for (const c of o.children) find(c); }; find(what); let i = 0; const asking = function* () { while (i < shapes.length && (now || making.length < most(later?.soon)) && !dead()) { ask(shapes[i++]); yield; } }; if (now) atOnce(asking()); else while (i < shapes.length && !dead()) { await bits(asking(), dead, later); if (i < shapes.length && !dead()) { share?.((0.9 * i) / shapes.length); await breath(); if (later) await calm(later); while (full(later?.soon) && !dead()) await new Promise((ok) => setTimeout(ok, 10)); } } const all = [...every];
  if (dead() || !(await usable(r, all, share && ((k) => share(0.9 + k * 0.1)), dead))) return;
  /* (what a program wants to be told is asked of the card once, some milliseconds each: here, one after the other, not in the first picture) */ const told = (function* () { for (const m of all) { if (dead()) return; const p = (r.properties.get(m) as { currentProgram?: { isReady(): boolean; getUniforms(): unknown; getAttributes(): unknown } }).currentProgram; if (p?.isReady() && !dead()) { p.getUniforms(); p.getAttributes(); } yield; } })(); if (now) atOnce(told); else await bits(told, dead, later);
  if (dead()) return;
  for (const m of all) known.add(m); share?.(1);
}

/** Materials that are in use already are going to be changed for good (`change`: what is done to each, wherever it hangs under `roots`): their shaders would be made in the middle of a picture, some twenty one after the other. This makes them beforehand, on twins, beside the page; the change itself comes when it has ended, and finds them. What comes back lets the twins go (after a few pictures). */
export async function foresee(r: THREE.WebGLRenderer, pc: boolean, roots: THREE.Object3D[], scene: THREE.Scene, cam: THREE.Camera, change: (m: THREE.Material, o: THREE.Mesh) => void): Promise<() => void> {
  const twins = new Map<THREE.Material, THREE.Material>(), was: [THREE.Mesh, THREE.Material][] = [], free = () => { for (const t of twins.values()) t.dispose(); }; let all: Promise<void>[] = [];
  try {
    for (const root of roots) root.traverse((o) => { const q = o as THREE.Mesh, m = q.material as THREE.Material | undefined; if (!m || Array.isArray(m)) return; let t = twins.get(m); if (!t) { const own = m.userData; m.userData = {}; try { t = m.clone(); } finally { m.userData = own; } t.userData = own; t.onBeforeCompile = m.onBeforeCompile; t.customProgramCacheKey = m.customProgramCacheKey; change(t, q); twins.set(m, t); } was.push([q, m]); q.material = t; });
    all = roots.map((q) => warm(r, pc, q, scene, cam, undefined, true)); // (asked for at once, before anything else can draw)
  } finally { for (const [q, m] of was) q.material = m; }
  try { await Promise.all(all); return free; } catch (e) { free(); throw e; }
}

const drawn = (o: THREE.Object3D) => { const q = o as THREE.Mesh & THREE.Points & THREE.Line; return q.isMesh || q.isPoints || q.isLine ? [q.material].flat() as THREE.Material[] : []; };
/** Whatever is put under `root` from now on, however deep, has its shaders made at once and is drawn as soon as they are there: no picture ever waits for them. (Who mustn't be missing meanwhile is made ready with `warm` before.) What comes back ends it. */
export function watch(r: THREE.WebGLRenderer, pc: boolean, root: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera): () => void {
  let on = true; const heard = new WeakSet<THREE.Object3D>(), hear = (o: THREE.Object3D) => { if (heard.has(o)) return; heard.add(o); o.addEventListener("childadded", come); o.addEventListener("childremoved", left); };
  // The learner carries the listeners into the street otherwise, keeping every room alive.
  function unhear(o: THREE.Object3D) { if (!heard.delete(o)) return; o.removeEventListener("childadded", come); o.removeEventListener("childremoved", left); }
  function left(e: { child: THREE.Object3D }) { e.child.traverse(unhear); }
  function come(e: { child: THREE.Object3D }) {
    if (!on) return; let top: THREE.Object3D | null = e.child; while (top && top !== root) top = top.parent; if (!top) return; /* (the learner has left this room since) */ const held: [THREE.Object3D, number][] = []; e.child.traverse((o) => { hear(o); if (o.layers.mask && drawn(o).some((m) => m && !known.has(m))) held.push([o, o.layers.mask]); }); if (!held.length) return;
    for (const [o] of held) o.layers.mask = 0; /* (then a stroke of each, so that the first picture with them isn't the one that waits) */ void warm(r, pc, e.child, scene, cam).then(() => (on ? unseen(r, pc, e.child, scene, cam, true, () => !on) : undefined)).catch(() => 0).then(() => { for (const [o, mask] of held) if (!o.layers.mask) o.layers.mask = mask; });
  }
  root.traverse(hear); return () => { on = false; root.traverse(unhear); };
}
