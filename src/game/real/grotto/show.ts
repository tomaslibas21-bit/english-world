// The grotto as the game plays it, in the realistic look: takes the place of the game's own drawing while one is down
// there. It reads where the learner stands, which gates are open, which stones are lit or speaking and whether the tree
// is in flower from the game's own view of the grotto (cave/Cave.ts), and changes nothing of it.
import * as THREE from "three";
import { ISLAND, POOLS, TREES, floorY, inside, roofY } from "./plan";
import { withGuide } from "../guide";
import type { Hero } from "../hero";
import { SUN } from "../light";
import { MOVES, SEE, WALKER, type Tier } from "../materials";
import type { Field } from "../person";
import { fieldOf } from "../person";
import { Acts } from "../talkacts";
import { TalkCam } from "../talkcam";
import { Follow, talkShot, turnTo } from "../play";
import { heelsAndToes, shoesOf } from "../soles";
import { Film } from "../stage";
import { Alux, loadAluxes } from "./alux";
import { loadGrotto, type CaveState, type Grotto } from "./index";
import { STONES, burstOf } from "./relics";
import { LEAN as SUNLEAN, SUN_DIR } from "./shade";
import { lying } from "./beams";
import solid from "./solid.json";
import "./reader.css";

/** The game's grotto: its drawn group (cave/Cave.ts), and whether the heart has been found. */
export interface CaveSource { group: THREE.Group; heart: boolean }
interface Actor { id: string; ch: { root: THREE.Object3D; talking?: number; mouthOpen?: number } }
interface Free { width: number; height: number; picture: { x0: number; x1: number; y0: number; y1: number } }
const v = new THREE.Vector3(), eyes = new THREE.Vector3(), his = new THREE.Vector3(), mix = new THREE.Vector3(), q0 = new THREE.Quaternion();

/** Reads the state off the game's own drawing: how far each veil is gone, what colour each glyph has, which halo beats. */
class Reader {
  private gates: [string, { value: number }][] = []; private tint: THREE.BufferAttribute | null = null; private size: THREE.BufferAttribute | null = null; private halo: number[] = []; burst: THREE.Points | null = null; private heart = 0;
  constructor(readonly group: THREE.Group, g: Grotto) {
    group.traverse((o) => { const m = o as THREE.Mesh, u = (m.material as THREE.ShaderMaterial | undefined)?.uniforms; if (o.name.startsWith("gate-") && u?.uOpen) this.gates.push([o.name.slice(5), u.uOpen as { value: number }]); if (o.name === "cave-glyphs") this.tint = m.geometry.getAttribute("aTint") as THREE.BufferAttribute; if (o.name === "cave-sparks") { const G = m.geometry, p = G.getAttribute("position"), s = G.getAttribute("aSeed"); this.size = G.getAttribute("aSize") as THREE.BufferAttribute; this.halo = STONES.map((q) => { let b = -1, d = 0.36; for (let i = 0; i < p.count; i++) { if (Math.abs(s.getW(i) - 2) > 0.1 || Math.abs(p.getY(i) - 1.45) > 0.02) continue; const e = Math.hypot(p.getX(i) - q.x, p.getZ(i) - q.z); if (e < d) { d = e; b = i; } } return b; }); this.burst = burstOf(o as THREE.Points, g.shared); } });
  }
  read(heart: boolean, dt: number): CaveState { const gates: CaveState["gates"] = {}, stones: CaveState["stones"] = {}; let calling: string | null = null; for (const [id, o] of this.gates) gates[id] = o.value; STONES.forEach((s, i) => { stones[s.id] = !!this.tint && this.tint.getX(i * 6) > 0.8; if (this.size && this.halo[i] >= 0 && this.size.getX(this.halo[i]) > 5.6) calling = s.id; }); this.heart += Math.max(-dt, Math.min(dt / 3, (heart ? 1 : 0) - this.heart)); return { gates, stones, calling, heart: this.heart }; }
}
/** (solid.json: the columns, root pillars, crystals, posts and Bram's hut, from the game's own colliders: tools/real/grotto/plan.mjs) */
/** Can one see (and film) from `a` to `b`? Inside the rock's walls, under its roof, not through a trunk. */
const free = (a: THREE.Vector3, b: THREE.Vector3) => { for (let i = 1; i <= 16; i++) { const t = i / 16, x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t; if (inside(x, z) < 0.45 || y > roofY(x, z) - 0.6 || y < 0.12 || TREES.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 0.25) || (y < 5 && solid.some(([cx, cz, r]) => Math.hypot(cx - x, cz - z) < r * 0.85 + 0.12))) return (i - 1) / 16; } return 1; };
const POSTS = [...STONES.map((s) => ({ x: s.x, z: s.z, r: 0.75 }))];

/** a face by the guardian's fire */
const FIRE = new THREE.Vector3(4.2, 2.7, 1.45);
const open = (a: THREE.Vector3, b: THREE.Vector3) => free(a, b) > 0.99;

export class Show {
  /** the camera of a talk */ private shots = new TalkCam(); private acts = new Acts();
  /** (for the tools: triangles drawn before the mirror, before the picture) */ count = 0; count2 = 0; private shaded = false; private inHead = false;
  readonly cam = new THREE.PerspectiveCamera(50, 1, 0.07, 220); inside = false; grotto: Grotto | null = null; private wait: Promise<void> | null = null; private reader: Reader | null = null; private aluxes: Record<string, Alux> = {}; private follow = new Follow(); private was = new THREE.Vector3(1e6, 0, 0); private speed = 0; private face = 0; private turn = 0; private talk = 0; private t = 0; private off = [0, 0]; private walk: THREE.WebGLRenderTarget; private walkScene = new THREE.Scene(); private keep: { map: THREE.Texture; at: THREE.Vector4; k: number; six: number } | null = null; private env = new Map<THREE.Texture, THREE.WebGLRenderTarget>(); private retry = 0; private gone = false; private own: Film | null = null; private hdr: boolean;
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private base: string, private hero: Hero, private field: Field | undefined) {
    // (beams, sparks and glow add up as light does, so phones get a picture with room for bright things too, if they can)
    this.hdr = r.extensions.has("EXT_color_buffer_float") || r.extensions.has("EXT_color_buffer_half_float");
    const S = tier === "pc" ? 768 : 384, d = new THREE.DepthTexture(S, S, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; this.walk = new THREE.WebGLRenderTarget(S, S, { depthTexture: d }); this.walkScene.overrideMaterial = new THREE.MeshDepthMaterial({ colorWrite: false, side: THREE.DoubleSide });
  }
  /** Gets the first hall ready (asked for when one comes near Slate Cove, or at the latest on the way in). */
  prepare(x = 0, z = 0): Promise<void> {
    if (this.gone || performance.now() < this.retry) return Promise.resolve();
    return (this.wait ??= (async () => {
      const g = await loadGrotto(this.r, this.tier, this.base);
      try {
        if (this.gone) return;
        await g.near(x, z); if (this.gone) return;
        const people = await loadAluxes(this.tier, this.base, g);
        if (this.gone) { for (const a of Object.values(people)) a.dispose(); return; }
        Object.assign(this.aluxes, people); this.grotto = g;
      } finally { if (this.grotto !== g) g.dispose(); }
    })().catch((e) => { this.retry = performance.now() + 15000; this.wait = null; console.warn("grotto", e); }));
  }
  /** the hall's own light on whoever is in it, for the time of this picture */
  private light(on: boolean) { const g = this.grotto, F = this.field; if (!g?.field || !F) return; const u = fieldOf(F), w = fieldOf(g.field); if (on) { this.keep = { map: u.uField.value, at: u.uFieldAt.value, k: u.uFieldK.value, six: u.uFieldSix.value }; u.uField.value = w.uField.value; u.uFieldAt.value = w.uFieldAt.value; u.uFieldK.value = w.uFieldK.value; u.uFieldSix.value = 2; } else if (this.keep) { u.uField.value = this.keep.map; u.uFieldAt.value = this.keep.at; u.uFieldK.value = this.keep.k; u.uFieldSix.value = this.keep.six; } }
  private surroundings(g: Grotto) { const t = g.around(); if (!t) return; let e = this.env.get(t); if (!e) { const p = new THREE.PMREMGenerator(this.r); try { e = p.fromCubemap(t as THREE.CubeTexture); } finally { p.dispose(); } this.env.set(t, e); } g.scene.environment = e.texture; g.scene.environmentIntensity = g.shared.uEV.value; }
  /** One picture. `place`: a camera of the tools' own, for the page. */
  draw(src: CaveSource | null, me: THREE.Object3D, rig: { yaw: number; pitch: number; mode: string }, game: THREE.PerspectiveCamera | null, actors: Actor[], chat: { id: string; free: Free | null } | null, guide: THREE.Object3D | null, film: Film | null, target: THREE.WebGLRenderTarget | null, size: THREE.Vector2, dt: number, fresh: boolean, lean: number, state?: CaveState): boolean {
    const g = this.grotto, h = this.hero, r = this.r, cam = this.cam; me.getWorldPosition(v); if (!g || !g.ready(v.x, v.z)) { if (g) void g.near(v.x, v.z); else void this.prepare(v.x, v.z); return false; }
    if (!this.inside) { this.inside = true; g.scene.add(h.root); h.ground = floorY; this.follow.snap(); } if (src && this.reader?.group !== src.group) { if (this.reader?.burst) g.scene.remove(this.reader.burst); this.reader = new Reader(src.group, g); if (this.reader.burst) g.scene.add(this.reader.burst); } const st = state ?? this.reader?.read(!!src?.heart, dt) ?? { gates: {}, stones: {}, calling: null, heart: 0 };
    // the learner, as the game moves them (in a ford the water stands to their ankles)
    const go = fresh || v.distanceTo(this.was) > 2 ? 0 : Math.hypot(v.x - this.was.x, v.z - this.was.z) / Math.max(dt, 1e-3); this.was.copy(v); this.speed += (go - this.speed) * (1 - Math.exp(-dt * 14)); if (this.speed < 0.02) this.speed = 0; const f = me.rotation.y, aspect = size.x / size.y, up = Math.max(0, v.y - floorY(v.x, v.z)); this.turn += (turnTo(this.face, f) / Math.max(dt, 1e-3) - this.turn) * (1 - Math.exp(-dt * 12)); this.face = f; h.air = up > 0.03 ? { up, vy: 0 } : null; h.root.position.copy(v); h.root.rotation.y = f; h.root.visible = me.visible;
    const who = chat ? actors.find((a) => a.id === chat.id) : undefined; for (const id in this.aluxes) { const a = this.aluxes[id], act = actors.find((q) => q.id === id); a.update(dt, act?.ch ?? null, eyes); }
    if (who) { const keeper = this.aluxes[who.id]; if (keeper) keeper.watchPoint(his); else his.copy(who.ch.root.position).setY(who.ch.root.position.y + 0.8); } h.look = who ? his : null; h.chat = !!who; if (who) this.acts.update(dt, h, this.shots, eyes, his, null, () => null); else if (this.talk > 0.02) this.acts.stop(h); this.acts.light(dt, h, g.field, who ? this.shots.hand : 0, FIRE); h.update(dt, this.speed, this.turn, cam, size.y); eyes.copy(h.head).setY(h.head.y + 0.055); this.talk += ((who ? 1 : 0) - this.talk) * (1 - Math.exp(-dt * 3)); if (who) this.t += dt; else { this.t = 0; if (this.shots.end()) this.talk = 0; }
    // the camera: over the shoulder while one walks; for a talk at the small guardian; else where the game has put it
    // CameraRig already animates stoneShot and cuts if the path crosses rock. A
    // second glide here crosses that rock again and loses the short gate reveal.
    const shown = !!(rig as { stoneShot?: unknown }).stoneShot;
    if ((rig.mode === "follow" && !shown) || !game) { this.follow.yaw = rig.yaw; this.follow.pitch = Math.max(-0.4, Math.min(0.8, 0.10 + (rig.pitch - lean) * 0.85)); if (fresh) this.follow.snap(); this.follow.update(dt, cam, v, h.height, f, 0, aspect, free, h.phase, (a, p, now, out) => { out.x = out.z = 0; for (const q of POSTS) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < q.r) { const k = (q.r - d) / Math.max(d, 0.05); out.x += (p.x - q.x) * k + now.x * 0.2; out.z += (p.z - q.z) * k + now.z * 0.2; } } }); } else cam.copy(game, false);
    SEE.a.value.w = 0;
    const k = this.talk;
    if (k > 0.01) {
      mix.copy(cam.position); q0.copy(cam.quaternion);
      const fov = cam.fov, L = chat?.free, w = L?.width ?? size.x, H = L?.height ?? size.y;
      const b = L?.picture ?? { x0: 0, x1: w, y0: 0, y1: H };
      const tall = (b.y1 - b.y0) / H, wide = (b.x1 - b.x0) / (b.y1 - b.y0);
      if (!who) this.shots.hold(cam);
      else {
        const film1 = this.shots.shot(cam, eyes, his, who.ch, dt, wide, open);
        if (!film1) { talkShot(cam, eyes, his, false, this.t, wide); this.shots.remember(cam); }
        // A closer view for the small keepers.
        const zoom = film1 && this.shots.kind !== "over" && this.shots.kind !== "close" ? 1 : 0.74;
        this.shots.frame(cam, tall, zoom);
      }
      cam.position.lerp(mix, 1 - k); cam.quaternion.slerp(q0, 1 - k); cam.fov += (fov - cam.fov) * (1 - k);
      const ease = 1 - Math.exp(-dt * 6), dy = (H - b.y0 - b.y1) / 2;
      this.off[0] += ((w - b.x0 - b.x1) / 2 - this.off[0]) * ease;
      // The reply choices can raise the toolbar by half a face in one frame.
      // Keep the speaker clear immediately. Ease back as the panel recedes.
      this.off[1] += (dy - this.off[1]) * (H > w && dy > this.off[1] ? 1 : ease);
      cam.setViewOffset(w, H, this.off[0] * k, this.off[1] * k, w, H);
    } else {
      this.off[0] = this.off[1] = 0;
      if (cam.view) cam.clearViewOffset();
    }
    cam.aspect = aspect; cam.near = 0.07; cam.far = 220; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    this.render(st, film, target, size, dt, who ? null : guide, k > 0.05 && who ? cam.position.distanceTo(this.shots.sharp) - 0.04 : 0, 0.009 * k * this.shots.open); return true;
  }
  /** (for the page) puts the small guardians where they stand */
  stand(actors: Actor[], look: THREE.Vector3) { for (const id in this.aluxes) for (let i = 0; i < 30; i++) this.aluxes[id].update(1 / 30, actors.find((q) => q.id === id)?.ch ?? null, look); }
  /** The picture itself, from this.cam, with the learner where they stand. */
  render(st: CaveState, film: Film | null, target: THREE.WebGLRenderTarget | null, size: THREE.Vector2, dt: number, guide: THREE.Object3D | null, focus = 0, aperture = 0) {
    if (!film && this.hdr) film = this.own ??= new Film(this.r, size.x, size.y, 2);
    const g = this.grotto!, h = this.hero, r = this.r, cam = this.cam, S = g.shared, was = SUN.clone(), me = h.root.position; let on = 0; for (const id in this.aluxes) { const a = this.aluxes[id]; if (on < 2) S.uFeet.value[1 + on++].set(a.root.position.x, a.root.position.y, a.root.position.z, a.sits ? 0.01 : 0.2 * a.root.scale.x); }
    g.update(dt, cam, me, st, size.y); for (const id in this.aluxes) { const a = this.aluxes[id]; if (!g.cells[a.cell]?.group.visible) a.root.visible = false; } /* (behind a gate that isn't in sight) */ this.surroundings(g); heelsAndToes(h.root.visible ? shoesOf(h.root) : null, floorY, S.uFeet.value, 3); /* (the rock is too rough for patches: its own shader darkens it there) */ this.light(true); SUN.copy(SUN_DIR); MOVES.on.value = 0; WALKER.on.value = 0; const sm = r.shadowMap.enabled; r.shadowMap.enabled = false;
    try {
      if (h.lamp.fill.value < 0.99) { SUN.copy(h.lamp.dir.value); h.shadow(r); SUN.copy(SUN_DIR); this.shaded = false; } /* (by the fire: their own shade falls away from it) */ else
      if (g.sunLamp.intensity > 0.01 || !this.shaded) { h.shadow(r); this.shaded = true; } /* (his shadow on himself counts only in the sun) */ if (g.sunLamp.intensity > 0.05 && h.root.visible) { const at = S.uWalkAt.value.set(me.x + SUNLEAN[0] * (me.y + 0.9), me.z + SUNLEAN[1] * (me.y + 0.9), 1 / 2.2, 1 / 2.2), ys = S.uWalkY.value.set(me.y + 2.4, 1 / 3); this.walkScene.children = [h.root]; const t = r.getRenderTarget(); r.setRenderTarget(this.walk); r.clear(); r.render(this.walkScene, lying(at, ys)); r.setRenderTarget(t); this.walkScene.children = []; S.uWalkMap.value = this.walk.depthTexture!; } else S.uWalkAt.value.set(1e6, 1e6, 1, 1);
      { const d = cam.position.distanceTo(h.head); if ((this.inHead = d < (this.inHead ? 0.42 : 0.38) || (!h.chat && d < (this.inHead ? 0.6 : 0.45)))) h.root.visible = false; }
      this.count = r.info.render.triangles; g.before(cam, size.x, size.y, []); this.count2 = r.info.render.triangles; r.toneMappingExposure = 1.2;
      const go = () => { if (film) { film.size(size.x, size.y); film.focus = focus; film.aperture = aperture; film.extra = guide; film.render(g.scene, cam, target); } else { r.setRenderTarget(target); r.render(g.scene, cam); if (guide) { const ac = r.autoClear; r.autoClear = false; r.render(guide, cam); r.autoClear = ac; } } }; if (guide) withGuide(guide, cam.position, me, go, 1.2, 0.3); else go();
    } finally { SUN.copy(was); this.light(false); r.shadowMap.enabled = sm; }
  }
  /** Out of the grotto again (its first hall is kept: one often goes back in). */
  leave() { if (!this.inside) return; this.inside = false; this.talk = 0; this.was.set(1e6, 0, 0); SEE.a.value.w = 0; }
  dispose() { this.gone = true; this.leave(); this.grotto?.dispose(); this.walk.dispose(); this.walkScene.overrideMaterial?.dispose(); this.own?.dispose(); this.own = null; this.env.forEach((e) => e.dispose()); this.env.clear(); for (const id in this.aluxes) this.aluxes[id].dispose(); this.reader?.burst?.geometry && (this.reader.burst.material as THREE.Material).dispose(); }
}
void ISLAND; void POOLS;
