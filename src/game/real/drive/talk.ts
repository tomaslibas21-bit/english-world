// The taxi game's talks as a film: Don Rigo sits in the back and you at the wheel, and one sees both from where a camera would
// be: from beside the mirror back at the two of them while he speaks, over your shoulder at his eyes in the mirror, over his
// shoulder at you when it is your turn. Each change of speaker is a cut. While you drive he is there too, seen through the
// back window; the camera is then the chase's.
import * as THREE from "three";
import { audio } from "../../audio";
import { useStore } from "../../../state/store";
import { useTaxi } from "../../taxi/store";
import { makeGuest, type Guest } from "../cars/guest";
import type { Folk } from "../folk";
import type { Hero } from "../hero";
import type { Speech } from "../person";
import type { Rigo } from "../rigo";
import { CABIN, inCabin } from "./cabin";
import type { Live } from "./fleet";
import type { DriveSource } from "./game";

type Shot = "kerb" | "dash" | "mirror" | "back";
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const HAZE = new THREE.Color(0.20, 0.205, 0.18);
/** the mirror's outline: long, with round corners */
const oval = (w: number, h: number, r: number) => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2); s.closePath(); return s; };
const rounded = (w: number, h: number, r: number) => { const g = new THREE.ShapeGeometry(oval(w, h, r), 10), p = g.getAttribute("position"), u = g.getAttribute("uv"); for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return g; };
/** The learner's few words, seen from the side: lips that go through syllables, some wide, some round, and shut between them. */
const words = (seconds: number): Speech => { const rate = 50, n = Math.ceil(seconds * rate), S: Speech = { rate, n, open: new Float32Array(n), wide: new Float32Array(n), round: new Float32Array(n), teeth: new Float32Array(n), loud: new Float32Array(n) }; for (let i = 0; i < n; i++) { const t = i / rate, k = Math.floor(t * 5.2), u = t * 5.2 - k, a = Math.abs(Math.sin(k * 12.99 + 4) * 43758.5) % 1, pause = k % 7 === 6 ? 0.1 : 1, end = Math.min(1, t * 9, (seconds - t) * 7), v = Math.sin(Math.PI * u) ** 0.8 * pause * Math.max(0, end); S.open[i] = v * (0.35 + 0.5 * a); S.wide[i] = v * (a > 0.55 ? 0.55 : 0.1); S.round[i] = v * (a < 0.3 ? 0.6 : 0); S.teeth[i] = v * (a > 0.75 ? 0.4 : 0.1); S.loud[i] = v * 0.6; } return S; };
export class TaxiTalk {
  guest: Guest | null = null; /** what the camera is sharp on (m), 0: everything */ focus = 0; aperture = 0; /** his voice, for his mouth */ readonly voice = { talking: 0, mouthOpen: 0, vowel: () => audio.vowel() }; private glass: THREE.Mesh; private rt: THREE.WebGLRenderTarget; private eye = new THREE.PerspectiveCamera(12, 3.3, 0.12, 60); private shot: Shot | null = null; private t = 0; private n = 0; private said = ""; private clock = 0; private fine = true; private skip = false; private shown: Shot | null = null; private haze = new THREE.Color(); private usual: number | null = null; private spoke = ""; private free = { x0: 0, x1: 1, y0: 0, y1: 1 }; private look = 0; private stood: { x: number; z: number } | null = null; private wasOn = false; private saying = 0; private long = 0; private turned = 0;
  constructor(private r: THREE.WebGLRenderer, private world: THREE.Scene, private rigo: Rigo, private folk: Folk | null, private G: DriveSource, pc: boolean, private hero: Hero | null = null) {
    this.fine = pc;
    inCabin(rigo.root);
    this.rt = new THREE.WebGLRenderTarget(pc ? 640 : 320, pc ? 194 : 97, { type: THREE.HalfFloatType, samples: pc ? 4 : 0 }); this.glass = new THREE.Mesh(rounded(0.204, 0.052, 0.018), new THREE.MeshBasicMaterial({ map: this.rt.texture, color: new THREE.Color(0.86, 0.88, 0.88) })); const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(oval(0.217, 0.065, 0.024), { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 3, curveSegments: 10 }), new THREE.MeshStandardMaterial({ color: "#141416", roughness: 0.5 })); rim.position.z = -0.0195; this.glass.add(rim); this.glass.visible = false; this.glass.name = "real-mirror"; this.rt.texture.wrapS = THREE.RepeatWrapping; this.rt.texture.repeat.x = -1; this.rt.texture.offset.x = 1;
  }
  /** he is in the car just now */
  get on(): boolean { return !!this.G.taxi?.active && !!this.G.taxi["passenger"]; }
  get talking(): boolean { const p = this.G.taxi?.padPhase; return this.on && (p === "opening" || p === "closing"); }
  /** seats him, once the car stands and before anything is drawn */
  sit(dt: number, l: Live, cam: THREE.PerspectiveCamera, h: number) {
    this.hide(); this.wasOn = true; const guest = this.seat(), T = useTaxi.getState(); guest.where = "backR"; const M = l.car!.cockpit.mirror; const usual = (this.usual ??= guest.far); guest.far = this.talking && (T.line || T.choices.length || (this.shot && this.shot !== "kerb")) ? 99 : usual; // (this picture is taken from inside: he himself, not the light figure, whatever the camera did a moment ago)
    const { line } = useTaxi.getState(), his = !!line?.source?.speakerId && this.G.taxi!["dialogue"].speaking, lv = his ? audio.level() : null; this.clock += dt; CABIN.value = 1; this.voice.talking = his ? 1 : 0; this.voice.mouthOpen = !his ? 0 : lv === null || lv < 0 ? 0.25 + 0.3 * Math.abs(Math.sin(this.clock * 11.3)) * (0.5 + 0.5 * Math.sin(this.clock * 3.1)) : lv;
    guest.ride(dt, l.car!, { going: l.going, side: l.side, ahead: l.ahead, bump: l.stance.bump }, cam, h, this.talking && Math.sin(this.clock * 0.83) + Math.sin(this.clock * 0.37 + 1) < 1.5 ? C.set(M[0], M[1], M[2]).applyMatrix4(l.car!.body.matrixWorld) : null); // (in a talk he meets the learner's eyes in the mirror, and only now and then looks out)
  }
  /** he has got out: back to his stand */
  rise() { if (!this.wasOn) return; this.wasOn = false; CABIN.value = 0; if (this.guest && this.usual !== null) this.guest.far = this.usual; this.hero?.say(null); this.long = 0; this.guest?.leave(); this.shot = null; this.focus = 0; this.glass.visible = false; this.show(); }
  /** his figure for sitting in cars */
  seat(): Guest { return (this.guest ??= makeGuest(this.rigo, this.folk)); }
  /** nobody stands at his stand (the light figure one sees there from afar), and he again */
  hide() { if (this.folk && !this.stood) { const o = this.folk.people.find((q) => q.s.who === "vinnie" && q.s.beyond); if (o) { this.stood = { x: o.x, z: o.z }; o.x = 1e4; } } }
  show() { const o = this.stood && this.folk?.people.find((q) => q.s.who === "vinnie" && q.s.beyond); if (o) { o.x = this.stood!.x; o.z = this.stood!.z; } this.stood = null; }
  /** where the driver looks while they talk: into the mirror, or half round to him */
  eyes(l: Live): THREE.Vector3 | null { if (!this.talking) return null; const M = l.car!.cockpit.mirror; return this.look > 1 ? A.set(l.car!.cockpit.driver.hip[0] - 1.1, 1.14, l.car!.cockpit.driver.hip[2] + 0.5).applyMatrix4(l.car!.body.matrixWorld) : this.look > 0 ? A.set(M[0], M[1], M[2]).applyMatrix4(l.car!.body.matrixWorld) : null; }
  /** the talk's camera; false: the car's own camera goes on */
  film(dt: number, l: Live, cam: THREE.PerspectiveCamera, w: number, h: number): boolean {
    if (!this.talking) { this.shot = null; this.focus = 0; this.glass.visible = false; if (cam.view) cam.clearViewOffset(); return false; }
    const u = useTaxi.getState(), key = u.choices.length ? "turn" : u.line?.key ?? "", mine = u.choices.length > 0 || !!u.line && !u.line.source?.speakerId, c = l.car!, K = c.cockpit, at = (o: THREE.Vector3, x: number, y: number, z: number) => o.set(x, y, z).applyMatrix4(c.body.matrixWorld), aspect = w / h, tall = aspect < 0.9; this.look = 1; this.t += dt;
    let want: Shot = this.shot ?? "kerb"; if (key !== this.said) { this.said = key; if (key) { this.n++; want = mine ? (this.n % 4 === 2 && !tall ? "mirror" : "back") : this.n % 2 ? "dash" : "mirror"; } } if (!key && !this.shot) want = "kerb";
    // (whoever speaks or thinks for long is seen from the other side after some seconds; nobody looks at one picture for ever)
    else if (key && this.t > (mine ? 7.5 : 5.2) && !tall && this.shot !== "kerb") want = this.shot === "mirror" ? (mine ? "back" : "dash") : "mirror";
    // (the learner answers: a look half round to him and a few words, then the eyes go back to the mirror)
    if (mine && u.line && !u.choices.length && this.spoke !== key) { this.spoke = key; this.long = Math.min(4.5, 0.5 + (u.line.sentence.say.length) / 15); this.saying = 0; const S = words(this.long); this.hero?.say(S, () => this.saying); this.turned = 1.5; } this.saying += dt; if (this.long && this.saying > this.long) { this.long = 0; this.hero?.say(null); } this.turned = Math.max(0, this.turned - dt); if (this.turned > 0) this.look = 2; if (want !== this.shot) { this.shot = want; this.t = 0; this.measure(); } else if (Math.floor(this.t * 3) !== Math.floor((this.t - dt) * 3)) this.measure();
    // (`hip`s and the mirror say where heads and eyes are in any car)
    const D = K.driver.hip, R = K.back[1] ?? K.passenger.hip, G2 = (K.back[1] ?? K.passenger).hip, M = K.mirror, slow = Math.min(1, this.t / 9); void R; let fov = 30, focus = 1; const sway = Math.sin(this.clock * 0.7) * 0.004 + Math.sin(this.clock * 1.9 + 1) * 0.0015, nod = Math.sin(this.clock * 0.9 + 2) * 0.004;
    if (this.shot === "kerb") { at(A, 3.4, 1.35, 4.6 - slow * 0.5); at(B, 0, 0.95, 0.1); fov = tall ? 50 : 34; focus = 0; }
    else if (this.shot === "dash") { if (tall) at(A, 0.10 + sway, G2[1] + 0.72, D[2] + 0.03 - 0.04 * slow); else at(A, M[0] + 0.115 + sway, M[1] - 0.03 + nod, M[2] - 0.02 - 0.09 * slow); // (upright: past the front seat's headrest, only him)
      at(B, tall ? G2[0] : (D[0] + G2[0] * 3.1) / 4.1, G2[1] + (tall ? 0.60 : 0.525), G2[2]); fov = tall ? 58 : 38; focus = Math.hypot(G2[2] - (tall ? D[2] : M[2]), G2[0] - M[0]) - 0.1; }
    else if (this.shot === "mirror") { at(A, D[0] - 0.24 + sway, D[1] + 0.74 + nod, D[2] - 0.40 + 0.07 * slow); at(B, M[0] + 0.02, M[1] - 0.022, M[2]); fov = tall ? 28 : 17; focus = M[2] - D[2] + 0.36; }
    else { at(A, G2[0] + 0.34 + sway, G2[1] + 0.68 + nod, G2[2] - 0.06 + 0.07 * slow); at(B, D[0] - 0.10, D[1] + 0.60, D[2] + 0.05); fov = tall ? 56 : 38; focus = Math.hypot(D[2] - G2[2], D[0] - G2[0]) - 0.05; }
    cam.position.copy(A); C.set(0, 1, 0).applyQuaternion(l.stance.turn); cam.up.copy(C); cam.lookAt(B); cam.up.set(0, 1, 0); cam.near = 0.04; cam.far = 1200; const F = this.free, high = Math.max(0.3, F.y1 - F.y0), k = this.shot === "kerb" ? 1 : ss(0.35, 1, high); cam.fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) / (0.62 + 0.38 * k)) * 180) / Math.PI; cam.aspect = aspect;
    cam.setViewOffset(w, h, w * (0.5 - (F.x0 + F.x1) / 2), h * (0.5 - (F.y0 + F.y1) / 2), w, h); this.focus = focus; this.aperture = this.shot === "mirror" ? 0.009 : 0.008;
    const G = this.glass, over = this.shot === "back", on = this.shot === "mirror" || over; /* (over his shoulder one sees the learner's eyes in it) */ if (G.parent !== c.body) c.body.add(G); G.visible = on; if (on) { G.position.set(M[0], M[1], M[2] - 0.05); G.scale.setScalar(1.08); if (over) G.lookAt(cam.position); else G.lookAt(at(A, D[0] - 0.12, D[1] + 0.7, D[2] - 0.2)); this.reflect(c.body.matrixWorld, over ? D : G2, M, over ? 24 : 11.5, over); this.rigo.root.visible = false; /* (he sits behind the camera; the next picture shows him again: guest.ts) */ }
    return true;
  }
  /** what the mirror shows: somebody's eyes, from the mirror's own place */
  private reflect(m: THREE.Matrix4, seat: readonly number[], M: readonly number[], fov: number, over: boolean) {
    if (!this.fine && this.shown === this.shot && (this.skip = !this.skip)) return; this.shown = this.shot; // (phones draw it every other picture)
    // (only what can be in it: not whoever sits before it; on phones nothing far off, but haze)
    const out = [over ? this.rigo.root : this.hero?.root].filter((o): o is THREE.Group => !!o && o.visible) as THREE.Object3D[]; const own = new Set<THREE.Object3D>(); for (const o of [this.hero?.root, this.glass]) for (let q: THREE.Object3D | null | undefined = o; q; q = q.parent) own.add(q); if (!this.fine) for (const o of this.world.children) for (const q of [o, ...o.children]) if (q.visible && (over ? !own.has(q) && !(q as THREE.Light).isLight && !/sky/.test(q.name) : /^(real-far|real-sea|real-life|real-lawns)/.test(q.name))) out.push(q); // (behind the learner only the car itself)
    for (const o of out) o.visible = false;
    const e = this.eye; if (e.fov !== fov) { e.fov = fov; e.far = this.fine ? 60 : over ? 8 : 26; e.updateProjectionMatrix(); } const r = this.r, t = r.getRenderTarget(), G = this.glass, tone = r.toneMapping, clear = r.getClearColor(this.haze), alpha = r.getClearAlpha(); e.position.set(M[0] + 0.02, M[1] - 0.03, M[2] - 0.05).applyMatrix4(m); e.lookAt(B.set(seat[0] + 0.03, seat[1] + 0.655, seat[2] + 0.06).applyMatrix4(m)); e.updateMatrixWorld(true); G.visible = false; r.toneMapping = THREE.NoToneMapping; const sh = r.shadowMap.enabled; r.setRenderTarget(this.rt); r.setClearColor(HAZE, 1); r.clear(); r.render(this.world, e); r.setClearColor(clear, alpha); r.setRenderTarget(t); for (const o of out) o.visible = true; r.shadowMap.enabled = sh; r.toneMapping = tone; G.visible = true;
  }
  /** the part of the picture the game's words and buttons leave free */
  private measure() { const H = innerHeight, f = this.free, a = document.querySelector(".taxi-instruction")?.getBoundingClientRect(), b = document.querySelector(".taxi-choices")?.getBoundingClientRect(); f.x0 = 0; f.x1 = 1; f.y0 = 0; f.y1 = 1; const tall = innerWidth < innerHeight; if (a && a.height && (tall || a.width > innerWidth * 0.6)) f.y0 = Math.min(0.5, a.bottom / H); if (tall && useStore.getState().hud.showTouch) f.y1 = 0.8; // (the stick and the buttons)
    if (b && b.height) { if (b.width > innerWidth * 0.55) f.y1 = Math.max(f.y0 + 0.25, b.top / H); else if (b.left > innerWidth * 0.4) f.x1 = b.left / innerWidth; else f.x0 = b.right / innerWidth; } }
  dispose() { this.rise(); this.glass.removeFromParent(); for (const o of this.glass.children as THREE.Mesh[]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } this.glass.geometry.dispose(); (this.glass.material as THREE.Material).dispose(); this.rt.dispose(); }
}
