// The match of billiards for the page of the small games: the game's own mode with its real table, rules and physics; only its
// sentences are left out (each takes `talk` seconds) and answers come from here.
import * as THREE from "three";
import { BilliardsMode } from "../../billiards/mode";
import { ghostBall, headingTo, type Ball, type Pocket } from "../../billiards/physics";
import { TableView } from "../../billiards/table";
import { BILLIARDS_NPC } from "../../../content/billiards-lines";
import type { Inside } from "../rooms/inside";
import type { Driver } from "./games";

/** What the driver reaches of the mode's insides. */
interface Insides { dialogue: unknown; round: { balls: Ball[]; group: string; side: string; shots: number } | null; angle: number; power: number; phase: string; ownCall: { ball: number; pocket: Pocket } | null; ai: unknown; start(o?: string): boolean; view(): ReturnType<BilliardsMode["view"]>; update(f: { dt: number; blocked: boolean }): void; select(p: object): void; confirmCall(): void; fire(p: number, c: unknown): void; setPower(p: number): void; nextTurn(r: unknown, s: string): Promise<void>; finish(r: unknown, w: string): Promise<void>; frameView(w: number, h: number, r: DOMRect): boolean; debug(): { layout(p: object[]): void }; heardCall: boolean }

export function billiardsDriver(_rooms: Inside, _hero: { height: number }): Driver {
  const cam = new THREE.PerspectiveCamera(48, 1, 0.1, 100), rig = { mode: "", stage: null as { pos: THREE.Vector3; look: THREE.Vector3; fov?: number } | null, cam, stageSnap() {}, applyViewShift() {} }; let t = 0, talk = 0.7;
  const person = (height: number) => ({ root: new THREE.Object3D(), height, talking: 0, mouthOpen: 0, rightHand: new THREE.Object3D(), update() {} }), me = person(1.8), memo = person(1.74), table = new TableView(); memo.root.position.set(1.35, 0, -0.37); memo.root.rotation.y = -Math.PI / 2;
  const host = { canStart: () => true, prepare() {}, entered() {}, left() {}, rig, player: () => me, updatePose() {}, time: () => t, scoreShot: () => undefined, acting() {} }, waits: { at: number; ok: () => void }[] = []; let answer: ((k: string) => void) | null = null, says = false;
  const said = () => new Promise<void>((ok) => { if (talk <= 0) ok(); else { says = true; waits.push({ at: t + talk, ok }); } }), M = new BilliardsMode(host as never, { table: () => table, tina: () => memo as never, place() {}, save() {} }) as unknown as Insides;
  const picks = <T extends { key: string }>(o: T[]) => new Promise<T | undefined>((ok) => { answer = (k) => { const q = o.find((x, i) => x.key === k || String(i) === k); if (q) { answer = null; ok(q); } }; });
  M.dialogue = { micOn: true, update() {}, cancel() {}, clearLine() {}, attend() {}, feedback() {}, skipTurn() {}, say: said, sayPieces: async () => { await said(); return true; }, expect: (_s: string, _n: string, keys: string[]) => picks(keys.map((key) => ({ key }))), expectLines: (o: { key: string }[]) => picks(o), choose: (k: string) => answer?.(k), key: () => false };
  let W = 1280, H = 720; for (const [k, f] of [["innerWidth", () => W], ["innerHeight", () => H]] as const) Object.defineProperty(window, k, { get: f, configurable: true });
  const D = {
    M, table, actors: [{ id: BILLIARDS_NPC, ch: memo as never }],
    act(name: string, a = "", b = "", c = "") {
      const R = M.round; if (name === "talk") talk = +a; else if (name === "start") M.start(a || undefined); else if (name === "answer") answer?.(a);
      else if (name === "phase") { M.phase = a; } else if (name === "aim") M.angle = (+a * Math.PI) / 180; else if (name === "turn") M.angle += (+a * Math.PI) / 180; else if (name === "power") M.setPower(+a);
      else if (name === "call") { M.select({ ball: +a }); M.select({ pocket: b }); M.confirmCall(); } else if (name === "pick") { M.select({ ball: +a }); M.select({ pocket: b }); } else if (name === "right" && M.ai) { const c = (M.ai as { call: { ball: number; pocket: string } }).call; M.select({ ball: c.ball }); M.select({ pocket: c.pocket }); } else if (name === "mark") M.select(b ? { pocket: b } : { ball: +a });
      else if (name === "at" && R && M.ownCall) M.angle = headingTo(R.balls[0], ghostBall(R.balls.find((q) => q.id === M.ownCall!.ball)!, M.ownCall.pocket)); else if (name === "shoot") M.fire(+a, M.ownCall);
      else if (name === "balls") M.debug().layout(a.split(";").map((q) => { const [id, x, z, p] = q.split(","); return { id: +id, x: +x, z: +z, ...(p ? { pocket: p } : {}) }; })); else if (name === "side") void M.nextTurn(R, a); else if (name === "win") void M.finish(R, a); void c;
    },
    step(dt: number) {
      t += dt; for (let i = waits.length - 1; i >= 0; i--) if (waits[i].at <= t) waits.splice(i, 1)[0].ok(); if (!waits.length) says = false; memo.talking = says ? 1 : 0; memo.mouthOpen = says ? 0.35 + 0.35 * Math.sin(t * 13) * Math.sin(t * 5) : 0; M.update({ dt, blocked: false });
    },
    play: () => ({ id: "billiards" as const, now: M.view() }),
    /** the free part of the screen, as the game's panels leave it (ui/billiards.css) */
    camera(w: number, h: number) {
      W = w; H = h; const s = rig.stage; if (!s) return cam; cam.position.copy(s.pos); cam.fov = s.fov ?? 48; cam.aspect = w / h; cam.lookAt(s.look); cam.updateMatrixWorld(true); cam.updateProjectionMatrix(); const picking = M.phase === "call" || M.phase === "listen", low = picking ? 330 : 118;
      M.frameView(w, h, (w > h * 1.2 ? new DOMRect(212, 10, w - 212 - 10 - 394 - 58, h - 20) : new DOMRect(10, 100, w - 67, h - 100 - low - 18))); cam.updateMatrixWorld(true); return cam;
    },
  };
  return D as unknown as Driver;
}
