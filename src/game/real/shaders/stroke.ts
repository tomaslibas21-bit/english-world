// Each thing drawn once before anybody sees it, three points of it into a corner, the way it will be drawn. That is when its numbers and pictures go to the graphics card and when the card
// makes its own code for it: a first picture with three hundred new things in it stands still for as long as all of that takes. One thing after the other (turns.ts), so it can be done
// behind the title page and behind the flight. Its program has to be there already (warm.ts), or the page would wait for it here.
import * as THREE from "three";
import { bits, pictures } from "../turns";
import { lights } from "./warm";

/** what has had its stroke, scene by scene (another light is another program) */
const had = new WeakMap<THREE.Object3D, WeakSet<THREE.Object3D>>(), none = () => {}; let film: THREE.WebGLRenderTarget | null = null, dark: THREE.WebGLRenderTarget | null = null;
type Drawn = THREE.Mesh & { count?: number };
/** A light whose shade hasn't been drawn yet: three.js gives its shader an empty picture of colours where it wants one of depths, and the card refuses the stroke. So it is lent a small one. */
function shades(r: THREE.WebGLRenderer) { if (!dark) { const d = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; dark = new THREE.WebGLRenderTarget(4, 4, { depthTexture: d }); } const t = r.getRenderTarget(); r.setRenderTarget(dark); r.clear(); r.setRenderTarget(t); }
function stroke(r: THREE.WebGLRenderer, pc: boolean, o: Drawn, scene: THREE.Scene, cam: THREE.Camera) {
  if (!film) { film = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: 4 }); film.depthTexture = new THREE.DepthTexture(8, 8); } // (of the same kind as the computers' film, stage.ts `Film`; phones draw to the page itself)
  const g = o.geometry, lit = lights(scene), lent = (lit as THREE.DirectionalLight[]).filter((l) => l.castShadow && l.shadow && !l.shadow.map), sh = r.shadowMap as unknown as { render: () => void }, was = { rt: r.getRenderTarget(), tone: r.toneMapping, on: r.shadowMap.enabled, type: r.shadowMap.type, clear: r.autoClear, shade: sh.render, all: scene.children, seen: o.visible, cull: o.frustumCulled, mask: o.layers.mask, kids: o.children, before: o.onBeforeRender, after: o.onAfterRender, range: { ...g.drawRange }, n: o.count, port: r.getViewport(new THREE.Vector4()) };
  try {
    r.setRenderTarget(pc ? film : null); if (!pc) r.setViewport(0, 0, 8, 8); r.toneMapping = pc ? THREE.NoToneMapping : THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.autoClear = false; sh.render = none; /* (no shade is drawn now, neither the sun's nor a room's) */
    for (const l of lent) l.shadow.map = dark; scene.children = [...lit, o]; o.children = []; o.visible = true; o.frustumCulled = false; o.layers.mask = cam.layers.mask; o.onBeforeRender = o.onAfterRender = none; if (!g.groups.length) g.setDrawRange(0, 3); if (was.n === 0) o.count = 1; r.render(scene, cam);
  } finally {
    for (const l of lent) l.shadow.map = null; scene.children = was.all; o.children = was.kids; o.visible = was.seen; o.frustumCulled = was.cull; o.layers.mask = was.mask; o.onBeforeRender = was.before; o.onAfterRender = was.after; g.setDrawRange(was.range.start, was.range.count); if (was.n === 0) o.count = 0;
    sh.render = was.shade; r.autoClear = was.clear; r.toneMapping = was.tone; r.shadowMap.enabled = was.on; r.shadowMap.type = was.type; if (!pc) r.setViewport(was.port); r.setRenderTarget(was.rt);
  }
}
const ready = (r: THREE.WebGLRenderer, m: THREE.Material) => { const p = (r.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram; return !!p && p.isReady(); };
function* strokes(r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera): Generator<void, void> {
  const done = had.get(scene) ?? had.set(scene, new WeakSet()).get(scene)!, L: Drawn[] = []; what.traverse((o) => { const q = o as Drawn; if ((q.isMesh || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) && !done.has(o)) L.push(q); });
  if (L.length) shades(r); for (const o of L) { const all = [o.material].flat() as (THREE.Material | undefined)[]; if (r.getContext().isContextLost()) return; if (!all.length || !all.every((m) => m && m.visible && ready(r, m))) continue; /* (it gets its stroke in the picture) */ done.add(o); stroke(r, pc, o, scene, cam); yield; }
}
/** Has everything under `what` ready on the card for a picture of `scene` that nobody has seen yet. `shown`: the page's canvas is on the screen: phones draw straight to it, so there a stroke may only come right before a picture (turns.ts), which wipes it away. */
export const unseen = (r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera, shown: boolean, off?: () => boolean): Promise<void> => { const w = strokes(r, pc, what, scene, cam); return shown && !pc ? pictures(w) : bits(w, off); };
