// Each thing drawn once before anybody sees it, three points of it into a corner, the way it will be drawn. That is when its numbers and pictures go to the graphics card and when the card
// makes its own code for it: a first picture with three hundred new things in it stands still for as long as all of that takes. One thing after the other (turns.ts), so it can be done
// behind the title page and behind the flight. Its program has to be there already (warm.ts), or the page would wait for it here.
import * as THREE from "three";
import { anew, bare, thinShadow } from "../thrift";
import { bits, heavy, pictures, type Later } from "../turns";
import { inPieces, pieces } from "./pieces";
import { lights, warm } from "./warm";

/** what has had its stroke, scene by scene (another light is another program) */
const had = new WeakMap<THREE.Object3D, WeakSet<THREE.Object3D>>(), none = () => {}; /** by how many looks it takes at each point */ const films = new Map<number, THREE.WebGLRenderTarget>(); let dark: THREE.WebGLRenderTarget | null = null;
const had_ = (scene: THREE.Object3D) => had.get(scene) ?? had.set(scene, new WeakSet()).get(scene)!;
type Drawn = THREE.Mesh & { count?: number };
/** A light whose shade hasn't been drawn yet: three.js gives its shader an empty picture of colours where it wants one of depths, and the card refuses the stroke. So it is lent a small one. */
function shades(r: THREE.WebGLRenderer) { if (!dark) { anew(() => { dark?.dispose(); dark = null; }); const d = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; dark = new THREE.WebGLRenderTarget(4, 4, { depthTexture: d }); } const t = r.getRenderTarget(); r.setRenderTarget(dark); r.clear(); r.setRenderTarget(t); }
/** `draw`, with this one thing alone, in sight, three points of it */
function alone(o: Drawn, cam: THREE.Camera, draw: () => void) {
  const g = o.geometry, was = { seen: o.visible, cull: o.frustumCulled, mask: o.layers.mask, kids: o.children, before: o.onBeforeRender, after: o.onAfterRender, shade: o.onBeforeShadow, range: { ...g.drawRange }, n: o.count };
  try { o.children = []; o.visible = true; o.frustumCulled = false; o.layers.mask = cam.layers.mask; o.onBeforeRender = o.onAfterRender = o.onBeforeShadow = none; if (!g.groups.length) g.setDrawRange(0, 3); if (was.n === 0) o.count = 1; draw(); }
  finally { o.children = was.kids; o.visible = was.seen; o.frustumCulled = was.cull; o.layers.mask = was.mask; o.onBeforeRender = was.before; o.onAfterRender = was.after; o.onBeforeShadow = was.shade; g.setDrawRange(was.range.start, was.range.count); if (was.n === 0) o.count = 0; }
}
/** A picture of `scene` with nothing in it but its lights and `things`; `shade`: what is drawn when a picture has its turn for the shades (as a rule neither the sun's nor a room's). */
function picture(r: THREE.WebGLRenderer, pc: boolean, scene: THREE.Scene, cam: THREE.Camera, things: THREE.Object3D[], shade: () => void = none, samples = 0) {
  let film = films.get(samples); if (pc && !film) { if (!films.size) anew(() => { for (const f of films.values()) f.dispose(); films.clear(); }); film = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples }); film.depthTexture = new THREE.DepthTexture(8, 8); films.set(samples, film); } // (of the same kind as the computers' film, stage.ts `Film`, down to the one look at each point: the card makes its code anew for another number of them, up to 0.3 seconds for one thing, and the page stands still meanwhile; phones draw to the page itself)
  const lit = lights(scene), lent = (lit as THREE.DirectionalLight[]).filter((l) => l.castShadow && l.shadow && !l.shadow.map), sh = r.shadowMap as unknown as { render: () => void }, was = { rt: r.getRenderTarget(), tone: r.toneMapping, on: r.shadowMap.enabled, type: r.shadowMap.type, clear: r.autoClear, shade: sh.render, all: scene.children, port: r.getViewport(new THREE.Vector4()) };
  try {
    r.setRenderTarget(pc ? film! : null); if (!pc) r.setViewport(0, 0, 8, 8); r.toneMapping = pc ? THREE.NoToneMapping : THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; sh.render = shade;
    for (const l of lent) l.shadow.map = dark; scene.children = [...lit, ...things]; r.render(scene, cam);
  } finally {
    for (const l of lent) l.shadow.map = null; scene.children = was.all; sh.render = was.shade; r.autoClear = was.clear; r.toneMapping = was.tone; r.shadowMap.enabled = was.on; r.shadowMap.type = was.type; if (!pc) r.setViewport(was.port); r.setRenderTarget(was.rt);
  }
}
const program = (r: THREE.WebGLRenderer, m: THREE.Material) => (r.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram, ready = (r: THREE.WebGLRenderer, m: THREE.Material) => !!program(r, m)?.isReady();
/** programs that have drawn into the computers' film, of either kind: the card has its own code for them */ let made = new Map<number, WeakSet<object>>(), epoch = 0;
const resetStroke = () => { epoch++; made = new Map(); anew(resetStroke); };
anew(resetStroke);
function* strokes(r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera, samples = 0): Generator<void, void> {
  const ep = epoch, done = had_(scene), code = made.get(samples) ?? made.set(samples, new WeakSet()).get(samples)!, L: Drawn[] = []; what.traverse((o) => { const q = o as Drawn; if ((q.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) && !done.has(o)) L.push(q); });
  if (L.length) shades(r); for (const o of L) { const all = [o.material].flat() as (THREE.Material | undefined)[]; if (ep !== epoch || r.getContext().isContextLost()) return; if (!all.length || !all.every((m) => m && m.visible && ready(r, m))) continue; /* (it gets its stroke in the picture) */ done.add(o); const draw = () => alone(o, cam, () => picture(r, pc, scene, cam, [o], none, samples)); if (pc) inPieces(r, o.geometry, draw); else draw(); if (pc) { let fresh = false; for (const m of all) { const p = program(r, m!)!; if (!code.has(p)) { code.add(p); fresh = true; } } if (fresh) heavy(); } yield* pieces(); }
}
/** Whether a thing had its stroke and is still as it was then: its program needn't be asked for again. */
export const stroked = (r: THREE.WebGLRenderer, scene: THREE.Object3D) => { const done = had_(scene); return (o: THREE.Object3D) => done.has(o) && [(o as THREE.Mesh).material].flat().every((m) => (r.properties.get(m) as { __version?: number }).__version === m.version && ready(r, m)); };
/** Has everything under `what` ready on the card for a picture of `scene` that nobody has seen yet. `shown`: the page's canvas is on the screen: phones draw straight to it, so there a stroke may only come right before a picture (turns.ts), which wipes it away. */
export const unseen = (r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera, shown: boolean, off?: () => boolean, /** it has to wait while this says so */ later?: Later, /** how many looks at each point the film takes that it will be drawn into */ samples = 0): Promise<void> => { const w = strokes(r, pc, what, scene, cam, samples); return shown && !pc ? pictures(w, off, later) : bits(w, off, later); };

/** Programs and a stroke, for whoever or whatever comes into a scene later: on the card before anybody sees it. (What only waits in the page's memory for its first picture has gone to the disk by then, on a computer that is short of memory: two megabytes of a passer-by's shape took 0.1 to 0.3 seconds to come back, and the picture stood still for as long. The owner's laptop, 1 January.) */
export const put = async (r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene?: THREE.Object3D | null, off?: () => boolean, later?: Later): Promise<void> => { let top = scene ?? what; while (top.parent) top = top.parent; if (!(top as THREE.Scene).isScene) return; const cam = new THREE.PerspectiveCamera(); await warm(r, pc, what, top as THREE.Scene, cam, undefined, false, [], undefined, off, later); if (!off?.()) await unseen(r, pc, what, top as THREE.Scene, cam, true, off, later); };

let lamp: THREE.DirectionalLight | null = null;
/** The programs of a light's shade can't be asked for, only drawing makes them: so whatever under `what` throws one gets a stroke in a small picture of that kind as well. */
export function* shadeStrokes(r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera): Generator<void, void> {
  const ep = epoch;
  if (!lamp) { const l = (lamp = new THREE.DirectionalLight()), s = l.shadow; l.position.set(0, 90, 0); l.castShadow = true; s.mapSize.set(8, 8); Object.assign(s.camera, { near: 1, far: 200 }); s.autoUpdate = false; thinShadow(s); l.updateMatrixWorld(); l.target.updateMatrixWorld(); }
  anew(() => { lamp?.shadow.map?.depthTexture?.dispose(); lamp?.shadow.map?.dispose(); if (lamp) lamp.shadow.map = null; });
  const l = lamp, done = had_(l), few = { visible: true, layers: { test: () => false }, children: [] as THREE.Object3D[] }, draw = (r.shadowMap as unknown as { render(l: unknown[], s: unknown, c: unknown): void }).render, L: Drawn[] = []; what.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.castShadow && !done.has(o)) L.push(o as Drawn); });
  if (L.length) shades(r); for (const o of L) { if (ep !== epoch || r.getContext().isContextLost()) return; done.add(o); few.children = [o]; l.shadow.needsUpdate = true; alone(o, cam, () => picture(r, pc, scene, cam, [], () => draw.call(r.shadowMap, [l], few, cam))); bare(r, l.shadow.map as THREE.WebGLRenderTarget | null); yield; }
}
/** The same for a scene without lights that is drawn into a picture of its own, `into`: the shade of whoever moves, with one plain material for all of them (stage.ts, `moveShade`; `depth`: its colours are let go), or the town from above (green/grass.ts), which hands over all its shapes at once else. */
export function* plainStrokes(r: THREE.WebGLRenderer, all: THREE.Scene, into: THREE.WebGLRenderTarget, cam: THREE.Camera, depth = false): Generator<void, void> {
  const ep = epoch, done = had_(all), L: Drawn[] = []; all.traverse((o) => { if ((o as THREE.Mesh).isMesh && !done.has(o)) L.push(o as Drawn); });
  for (const o of L) {
    if (ep !== epoch || r.getContext().isContextLost()) return; done.add(o); const t = r.getRenderTarget(), on = r.shadowMap.enabled, clear = r.autoClear, kids = all.children; r.shadowMap.enabled = r.autoClear = false; r.setRenderTarget(into); all.children = [o];
    try { alone(o, cam, () => r.render(all, cam)); } finally { all.children = kids; r.setRenderTarget(t); r.shadowMap.enabled = on; r.autoClear = clear; } if (depth) bare(r, into); yield;
  }
}
