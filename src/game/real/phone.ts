// The learner on the phone, in the street or in a room: for a call the camera comes round to their face, the phone at their ear; for a video call
// it looks over their shoulder at the phone in their hand, and there the colleagues are, each in their own room, and speak when it is their
// turn. The game says which call it is and whose turn (`Call`); the words stay in its own panel, the camera keeps to the part that is free.
import { EDITION } from "../../edition";
import * as THREE from "three";
import { halfSamples } from "@/game/real/thrift";
import type { Npc } from "@/game/real/cast";
import type { Hero } from "@/game/real/hero";
import type { Tier } from "@/game/real/materials";
import { type Field, type Speech } from "@/game/real/person";
import { TALL, SANS, fit } from "@/game/real/rooms/letters";
import { lowTalk } from "@/game/real/ui/look";

/** The call that is on: at the ear or before them, who is on it, and who speaks just now. */
export interface Call { kind: "call" | "phone"; who: { id: string; name: string }[]; voice: string | null }
type Free = (a: THREE.Vector3, b: THREE.Vector3) => number;
const E = new THREE.Vector3(), P = new THREE.Vector3(), M = new THREE.Vector3(), D = new THREE.Vector3(), L = new THREE.Vector3(), UP = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
/** What the call's panel leaves of the picture. */
let area = { w: 1, h: 1, x0: 0, x1: 1, y0: 0, y1: 1, low: false }, asked = -1e9;
function free() {
  const now = performance.now(); if (now - asked < 200 && area.w === innerWidth && area.h === innerHeight) return area; asked = now; const w = innerWidth, h = innerHeight; area = { w, h, x0: 0, x1: w, y0: 0, y1: h, low: false }; /* (the words low in the picture: what is free lies between the call's sign at the top and them) */ const low = lowTalk(); if (low) { area.low = true; area.y0 = h * 0.20; area.y1 = Math.max(h * 0.42, low.top); return area; } let x0 = 1e9, x1 = -1e9, y0 = 1e9;
  for (const e of document.querySelectorAll<HTMLElement>(".convo > *")) { const q = e.getBoundingClientRect(); if (q.width < 40 || q.height < 20) continue; x0 = Math.min(x0, q.left); x1 = Math.max(x1, q.right); y0 = Math.min(y0, q.top); }
  if (x1 > x0) { if (x1 - x0 > w * 0.7 && x0 < w * 0.15) area.y1 = Math.max(h * 0.2, Math.min(h, y0)); else if (x0 > w * 0.4 || (x0 >= w * 0.15 && x1 > w * 0.85)) area.x1 = Math.max(w * 0.2, x0); /* (a phone held sideways: a narrow strip at the left) */ else if (x1 < w * 0.6) area.x0 = x1; } return area;
}

const OUT = 0.006, TILES = 3, SW = 0.066, SH = 0.138;
/** The rooms behind them, out of focus: our own office, a kitchen and a living room side by side (`public/real/call-rooms.webp`). */
const ROOMS = 3;

/** The people on the screen. They are made when the call begins and let go of after it. */
class Screen {
  readonly mesh: THREE.Mesh; private over: THREE.Mesh; private rt: THREE.WebGLRenderTarget; private scene = new THREE.Scene(); private cams: THREE.PerspectiveCamera[] = []; private all: ({ n: Npc; live: Speech; says: boolean; id: string } | null)[] = []; private gone = false; private clear = new THREE.Color(); private elapsed = [0, 0, 0]; private mid = [0, 0, 0]; private n = 0; private t = 0; private bin: { dispose(): void }[] = []; private held = new THREE.Vector3();
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private hero: Hero, call: Call, at: string, field?: Field) {
    const px = tier === "pc" ? 640 : 224; this.rt = new THREE.WebGLRenderTarget(px, Math.round((px * SH) / SW), { type: THREE.HalfFloatType, samples: tier === "pc" ? halfSamples(r, 4) : 0, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); this.rt.texture.anisotropy = 4;
    const plane = (x: number) => { /* (corners as round as the glass has them) */ const R = 0.0085, w = SW / 2, h = SH / 2, s = new THREE.Shape(); s.moveTo(-w + R, -h); s.lineTo(w - R, -h); s.absarc(w - R, -h + R, R, -Math.PI / 2, 0, false); s.lineTo(w, h - R); s.absarc(w - R, h - R, R, 0, Math.PI / 2, false); s.lineTo(-w + R, h); s.absarc(-w + R, h - R, R, Math.PI / 2, Math.PI, false); s.lineTo(-w, -h + R); s.absarc(-w + R, -h + R, R, Math.PI, Math.PI * 1.5, false); const g = new THREE.ShapeGeometry(s, 8), p = g.getAttribute("position"), u = g.getAttribute("uv"); for (let i = 0; i < p.count; i++) { const a = p.getX(i), b = p.getY(i); u.setXY(i, a / SW + 0.5, b / SH + 0.5); p.setXYZ(i, x, a, b + 0.028); } return g; }, card = this.card(call); this.mesh = new THREE.Mesh(plane(0.01325), new THREE.MeshBasicMaterial({ map: this.rt.texture, color: new THREE.Color(0.95, 0.95, 0.95), fog: false })); this.over = new THREE.Mesh(plane(0.01345), new THREE.MeshBasicMaterial({ map: card, color: new THREE.Color(0.8, 0.8, 0.8), transparent: true, depthWrite: false, fog: false })); this.mesh.name = this.over.name = "phone-screen"; hero.grip.add(this.mesh, this.over); this.bin.push(this.rt, card, this.mesh.geometry, this.over.geometry, this.mesh.material as THREE.Material, this.over.material as THREE.Material);
    let top: THREE.Object3D = hero.root; while (top.parent) top = top.parent; this.scene.environment = (top as THREE.Scene).environment ?? null; this.scene.environmentIntensity = 0.55; const sun = new THREE.DirectionalLight("#fff1dd", 1.7); sun.position.set(-2, 3, 4); this.scene.add(sun, new THREE.HemisphereLight("#eef3ff", "#8a7560", 0.5));
    const rooms = new THREE.TextureLoader().load(`${at}call-rooms.webp`); rooms.colorSpace = THREE.SRGBColorSpace; this.bin.push(rooms); for (let i = 0; i < Math.min(TILES, call.who.length); i++) { const c = new THREE.PerspectiveCamera(27, SW / (SH / TILES), 0.2, 6), X = i * 12, g = new THREE.PlaneGeometry(2.0, 1.4), b = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: rooms, color: new THREE.Color(0.62, 0.62, 0.62), fog: false })), uv = g.getAttribute("uv"); for (let j = 0; j < uv.count; j++) uv.setX(j, ((i % ROOMS) + 0.01 + 0.98 * uv.getX(j)) / ROOMS); b.position.set(X, 1.45, -0.9); this.scene.add(b); this.bin.push(b.geometry, b.material as THREE.Material); this.cams.push(c); this.all.push(null); c.position.set(X + 0.02, 1.56, 1.12); c.lookAt(X, 1.50, 0); }
    void this.people(call, field).catch((e) => console.warn("call", e));
  }
  /** Names, thin gaps, the red button: what lies over the picture. */
  private spoke: string | null = null; private face: THREE.CanvasTexture | null = null;
  private card(call: Call) { const old = this.face, c = (old?.image as HTMLCanvasElement | undefined) ?? document.createElement("canvas"); c.width = 384; c.height = Math.round((384 * SH) / SW); const g = c.getContext("2d")!, h = c.height / TILES, on = call.who.findIndex((w) => w.id === call.voice); if (on >= 0) { g.strokeStyle = "#58c47a"; g.lineWidth = 9; g.beginPath(); g.roundRect(6, on * h + 7, c.width - 12, h - 14, 14); g.stroke(); } g.fillStyle = "#101418"; for (let i = 0; i <= TILES; i++) g.fillRect(0, i * h - 3, c.width, 6); g.textBaseline = "middle"; call.who.slice(0, TILES).forEach((w, i) => { g.fillStyle = "rgba(10,14,18,.62)"; g.beginPath(); g.roundRect(14, (i + 1) * h - 54, 40 + w.name.length * 17, 38, 12); g.fill(); g.textAlign = "left"; g.fillStyle = "#fff"; fit(g, w.name, 30, (i + 1) * h - 34, 240, 25, SANS, "800"); }); g.fillStyle = "rgba(10,14,18,.5)"; g.fillRect(0, 0, c.width, 34); g.fillStyle = "#fff"; g.textAlign = "center"; fit(g, EDITION.id === "en" ? "BRIGHTLINE · MEETING" : "BRIGHTLINE · TEAM CALL", c.width / 2, 18, 300, 22, TALL); g.fillStyle = "#d8342c"; g.beginPath(); g.arc(c.width - 44, c.height - 44, 27, 0, 7); g.fill(); g.strokeStyle = "#fff"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.arc(c.width - 44, c.height - 30, 17, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); if (old) { old.needsUpdate = true; return old; } const t = (this.face = new THREE.CanvasTexture(c)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  private async people(call: Call, field?: Field) {
    const { makeNpc, isCast } = await import("@/game/real/cast"); for (const [i, w] of call.who.slice(0, TILES).entries()) { if (this.gone) return; if (!isCast(w.id)) continue; try { const n = await makeNpc(this.r, this.tier, w.id, field); if (this.gone) { n.dispose(); return; } n.place = { pose: "stand" }; n.work = null; n.root.position.set(i * 12, 0, 0); this.scene.add(n.root); n.shadow(this.r); const f = () => new Float32Array(1); this.all[i] = { n, id: w.id, says: false, live: { rate: 0, n: 1, open: f(), wide: f(), round: f(), teeth: f(), loud: f() } }; n.head.getWorldPosition(M); this.cams[i].position.set(i * 12 + 0.02, M.y + 0.09, 1.10); this.cams[i].lookAt(i * 12, M.y + 0.035, 0); } catch (e) { console.warn("call", w.id, e); } }
  }
  update(dt: number, call: Call) {
    if (call.voice !== this.spoke) { this.spoke = call.voice; this.card(call); }
    this.t += dt; this.n++; const r = this.r, held = r.getRenderTarget(), ac = r.autoClear, sh = r.shadowMap.autoUpdate, col = r.getClearColor(this.clear), al = r.getClearAlpha(), W = this.rt.width, H = this.rt.height / TILES; void held; let done = false;
    try { this.all.forEach((o, i) => { if (o) this.elapsed[i] += dt; const speaks = !!o && call.voice === o.id; if (!o) { if (this.n > 2 && (this.n + i) % 9) return; } /* (the room is there before they are) */ else if ((this.n + i * 3) % (speaks ? 2 : 9) !== 0 && this.n > 6) return;
      if (o) { const k = speaks ? Math.max(0, 0.45 + 0.42 * Math.sin(this.t * 13.7 + i) * Math.sin(this.t * 5.3) + 0.2 * Math.sin(this.t * 23)) : 0, l = o.live; l.open[0] = k * 0.9; l.loud[0] = k; l.round[0] = k * 0.35 * (1 + Math.sin(this.t * 3.1)); l.wide[0] = k * 0.3; l.teeth[0] = k * 0.2; if (speaks !== o.says) { o.says = speaks; o.n.say(speaks ? l : null, () => 0); } o.n.look = this.held.copy(this.cams[i].position); o.n.listen = !speaks; const elapsed = this.elapsed[i]; this.elapsed[i] = 0; o.n.update(elapsed, this.cams[i], H); if (this.n % 20 === i) o.n.shadow(r); o.n.head.getWorldPosition(M); const c = this.cams[i], u = this.t < 40 / 60 ? 1 : 1 - 0.94 ** (elapsed * 60 / (speaks ? 2 : 9)); this.mid[i] += (M.x - i * 12 - this.mid[i]) * u; c.position.x = i * 12 + this.mid[i] + 0.02; c.lookAt(i * 12 + this.mid[i], M.y * 0.3 + (c.position.y - 0.055) * 0.7, 0); }
      if (!done) { done = true; r.shadowMap.autoUpdate = false; r.setClearColor("#20262c", 1); } r.setRenderTarget(this.rt); r.autoClear = false; const y = (TILES - 1 - i) * H; this.rt.viewport.set(0, y, W, H); this.rt.scissor.set(0, y, W, H); this.rt.scissorTest = true; r.setRenderTarget(this.rt); r.clear(); r.render(this.scene, this.cams[i]); });
    } finally { if (done) { r.setRenderTarget(held); r.autoClear = ac; r.shadowMap.autoUpdate = sh; r.setClearColor(col, al); } } this.mesh.visible = this.over.visible = this.hero.move.holding > 0.05; this.hold(OUT);
  }
  /** The phone lies on the open fingers, so that nothing covers the screen. */
  private hold(x: number) { for (const o of this.hero.grip.children) if (o.type === "Group" && o.children[0]?.name === "hero-thing") o.position.set(o.visible && x ? x : 0, 0, o.visible && x ? 0.012 : 0); this.mesh.position.set(x, 0, 0.012); this.over.position.copy(this.mesh.position); }
  dispose() { this.gone = true; this.hold(0); this.mesh.removeFromParent(); this.over.removeFromParent(); for (const o of this.all) if (o) { o.n.root.removeFromParent(); o.n.dispose(); } for (const b of this.bin) b.dispose(); }
}

/** Where the camera stands for a call: round from straight ahead to their left (rad), how far, how much above the eyes. Near, a little wider, from the side. */
const SHOTS: [number, number, number][] = [[0.62, 1.18, 0.01], [0.30, 1.62, -0.04], [1.12, 1.24, 0.03]];
export class Phone {
  private dt = 0; private screen: Screen | null = null; private t = 0; private side = 0; private was: Call["kind"] | null = null; private off = [0, 0]; private cut = 0; private tile = 1; private near = 0; private spoke: string | null = null; private n = 0;
  constructor(private r: THREE.WebGLRenderer, private tier: Tier, private hero: Hero, private at: string, private field?: Field) {}
  /** Before each picture. */
  tick(dt: number, call: Call | null) {
    this.dt = dt; if ((call?.kind ?? null) !== this.was) { this.was = call?.kind ?? null; this.t = 0; this.side = 0; this.cut = 0; this.n = 0; this.spoke = null; this.turn = -1; this.tile = 1; this.near = 0; if (this.screen) this.hero.move.carry = null; this.screen?.dispose(); this.screen = call?.kind === "phone" ? new Screen(this.r, this.tier, this.hero, call, this.at, this.field) : null; } if (!call) { this.hero.move.line = 0; return; } this.t += dt; this.cut += dt; this.hero.move.line = call.voice ? 1 : 0; /* (another angle now and then, when the word goes over) */ if (call.voice !== this.spoke) { this.spoke = call.voice; if (this.cut > 9) { this.cut = 0; this.n++; this.side = 0; } } if (this.screen) this.hero.move.carry = "open"; this.screen?.update(dt, call);
  }
  /** Puts the camera there; `f`: which way the learner looks. */
  shoot(cam: THREE.PerspectiveCamera, call: Call, f: number, size: THREE.Vector2, clear: Free): { focus: number; aperture: number; side: number; gaze?: THREE.Vector3 } {
    const h = this.hero, t = this.t, A = free(), aw = (A.x1 - A.x0) / A.w, ah = (A.y1 - A.y0) / A.h, aspect = (size.x * aw) / (size.y * ah), tall = aspect < 0.8; E.copy(h.head); E.y += 0.05; D.set(Math.sin(f), 0, Math.cos(f)); L.set(D.z, 0, -D.x); let fov: number;
    const held = call.kind === "phone" && h.move.holding > 0.93; if (held) { // (over the left shoulder, at the phone; where the words leave little room, near whoever speaks)
      h.grip.updateWorldMatrix(true, false); const i = Math.min(TILES - 1, call.who.findIndex((w) => w.id === call.voice)), e = 1 - Math.exp(-3.6 * this.dt), little = A.low || (A.y1 - A.y0 < 330 && call.voice !== null); this.near += ((little ? 1 : 0) - this.near) * (this.near || !little ? e : 1); if (i >= 0) this.tile += (i - this.tile) * e; P.set(0.013 + OUT, 0, 0.038 + (1 - this.tile) * (SH / TILES) * this.near).applyMatrix4(h.grip.matrixWorld); cam.position.copy(E).addScaledVector(D, -0.02 + 0.01 * Math.sin(t * 0.3)).addScaledVector(L, 0.23).setY(E.y + 0.105 + 0.004 * Math.sin(t * 0.5)); M.copy(P).addScaledVector(L, tall ? 0 : 0.006); const d = cam.position.distanceTo(P), high = (2 * Math.atan((0.086 - 0.055 * this.near) / d) * 180) / Math.PI, wide = (2 * Math.atan((0.060 - 0.018 * this.near) / Math.max(0.1, aspect) / d) * 180) / Math.PI; fov = Math.max(high, wide); /* (as near as the whole phone allows, and turned so that it stands nearly upright) */ UP.set(0, 0, 1).transformDirection(h.grip.matrixWorld).multiplyScalar(0.8).addScaledVector(Y, 0.2).normalize();
    } else { // (from ahead, on the side of the free ear: no arm before the face, and the phone still to be seen; the eyes a third of the way down)
      const [w0, d0, up] = SHOTS[this.n % SHOTS.length]; if (!this.side) { this.side = w0; let best = -1; for (const a of [w0, 0.62, 1.05, -0.35, -0.9, 1.9, -1.9]) { const s = Math.sin(a), c = Math.cos(a), e = d0 + 0.25; P.copy(E).addScaledVector(D, e * c).addScaledVector(L, e * s); const q = clear(E, P); if (q > best + 0.08) { best = q; this.side = a; } if (q > 0.97) break; } }
      const a = this.side + 0.05 * Math.sin(t * 0.13) + 0.012 * Math.min(this.cut, 9), d = d0 - 0.012 * Math.min(this.cut, 12), s = Math.sin(a), c = Math.cos(a); P.copy(E).addScaledVector(D, d * c).addScaledVector(L, d * s); const q = Math.max(0.35, clear(E, P)); cam.position.copy(E).addScaledVector(D, d * q * c).addScaledVector(L, d * q * s).setY(E.y + up + 0.004 * Math.sin(t * 0.6)); M.copy(E).addScaledVector(D, 0.02); fov = Math.max(26, aspect < 1.3 ? 26 / Math.max(0.6, aspect * 0.8) : 27); M.y -= 0.035 + 0.10 * (d0 - 1.12);
    }
    cam.up.copy(held ? UP : Y); cam.lookAt(M); cam.up.copy(Y); cam.fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) / ah) * 180) / Math.PI; this.off[0] = A.w / 2 - (A.x0 + A.x1) / 2; this.off[1] = A.h / 2 - (A.y0 + A.y1) / 2; cam.setViewOffset(A.w, A.h, this.off[0], this.off[1], A.w, A.h);
    return held ? { focus: cam.position.distanceTo(P), aperture: 0.0035, side: 0 } : { focus: cam.position.distanceTo(E) - 0.07, aperture: 0.0075, side: this.side > 0 ? -1 : 1, gaze: this.eyes(D, L, t) };
  }
  /** where they look during a call at the ear, in the world */ get past() { return this.turn < 0 ? null : this.gaze; }
  private gaze = new THREE.Vector3(); private goal = new THREE.Vector3(); private turn = -1;
  /** Whoever listens to somebody they can't see looks past everything: to the floor, out of the window, up while they think; a new place every two to four seconds. */
  private eyes(d: THREE.Vector3, l: THREE.Vector3, t: number): THREE.Vector3 {
    const n = Math.floor(t / 2.9 + 0.35 * Math.sin(t * 0.7)), first = this.turn < 0; if (n !== this.turn) { this.turn = n; const a = Math.sin(n * 12.9898) * 43758.5, u = a - Math.floor(a), b = Math.sin(n * 78.233) * 12543.7, v = b - Math.floor(b), s = this.side * 0.38 + (u - 0.5) * 0.75; /* (rather towards the camera than away from it: one wants to see the face) */ this.goal.copy(E).addScaledVector(d, 2.2 * Math.cos(s)).addScaledVector(l, 2.2 * Math.sin(s)); this.goal.y += v < 0.45 ? -0.75 * (0.4 + u) : 0.30 * (v - 0.6); }
    this.gaze.lerp(this.goal, first ? 1 : 1 - 0.91 ** (this.dt * 60)); return this.gaze;
  }
  dispose() { this.screen?.dispose(); }
}
