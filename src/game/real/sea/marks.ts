// The gates of words on the open sea as real things: painted steel buoys with a mast, a rope from mast to mast and, on it,
// three boards of planks in a frame of the lane's colour. The boards hang exactly where the game has them (it lays the
// words over them as text), stay bright enough to read against the sun, and show what the game says of an answer.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import type { SeaView } from "../../sea/view";
import type { SeaGate } from "../../sea/buoys";
import { SEA_BOARD_FRAME, SEA_LANE_PAINT, seaBoardRope } from "../../sea/buoys";
import { LANE_WIDTH } from "../../sea/course";
import type { Tier } from "../materials";
import { Shapes } from "./boats";

type RGB = [number, number, number]; const hex = (c: string, k = 1): RGB => { const q = new THREE.Color(c); return [q.r * k, q.g * k, q.b * k]; }, [W, H] = SEA_BOARD_FRAME;
/** where the rope is tied on the mast, over the water */
const EYE = 2.42 + 1.67;
interface Set { gate: SeaGate | null; at: THREE.Vector3; buoys: THREE.Mesh[]; boards: { root: THREE.Group; face: THREE.MeshStandardMaterial; frame: THREE.MeshStandardMaterial }[] }

/** The game's 16 sparks for a right answer, shifted with the boards for this picture. */
export function answerSparks(view: SeaView, picture: THREE.Scene, lift: number, away: number) {
  const sparks = view["sparks"];
  if (EDITION.id !== "es" || !sparks.count) return;
  sparks.position.set(0, lift, -away); picture.add(sparks);
  return () => { sparks.position.set(0, 0, 0); view.scene.add(sparks); };
}

export class Marks {
  readonly group = new THREE.Group(); private made: { dispose(): void }[] = []; private sets: Set[] = []; private m4 = new THREE.Matrix4(); private e = new THREE.Euler();
  constructor(tier: Tier, painted: THREE.Material) {
    const pc = tier === "pc", S = new Shapes(pc), red = hex("#c8341a"), white = hex("#ece6d6"), iron = hex("#4a4f52"), seg = pc ? 36 : 18;
    // ---- the buoy: two dished halves with a rim between them, a white band, lifting eyes, the mast with its stays, a lamp
    S.lathe([0, 0, 0], [[0, -0.62], [0.42, -0.58], [0.78, -0.40], [0.95, -0.16], [0.985, 0.06], [0.985, 0.155]], hex("#8e2a18"), 0.5, seg); S.lathe([0, 0, 0], [[0.985, 0.155], [1.05, 0.16], [1.06, 0.18], [1.06, 0.215], [1.05, 0.235], [0.985, 0.24]], red, 0.45, seg); S.lathe([0, 0, 0], [[0.985, 0.24], [0.965, 0.40]], red, 0.4, seg); S.lathe([0, 0, 0], [[0.965, 0.40], [0.90, 0.60]], white, 0.42, seg); S.lathe([0, 0, 0], [[0.90, 0.60], [0.77, 0.80], [0.55, 0.96], [0.32, 1.04], [0.30, 1.05], [0.30, 1.09], [0, 1.09]], red, 0.4, seg);
    for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.6; S.tube([[Math.cos(a) * 0.66, 0.86, Math.sin(a) * 0.66], [Math.cos(a) * 0.74, 1.0, Math.sin(a) * 0.74], [Math.cos(a) * 0.82, 0.84, Math.sin(a) * 0.82], [Math.cos(a) * 0.80, 0.74, Math.sin(a) * 0.80]], 0.022, iron, 0.5, 6, 0.6, 10); S.tube([[Math.cos(a) * 0.5, 0.97, Math.sin(a) * 0.5], [Math.cos(a) * 0.05, 1.95, Math.sin(a) * 0.05]], 0.018, iron, 0.45, 5, 0.6, 2); }
    S.tube([[0, 1.0, 0], [0, 2.4, 0], [0, EYE + 0.06, 0]], 0.052, white, 0.35, pc ? 12 : 8, 0.1, 4); for (const y of [1.5, 2.3, 3.1]) S.tube([[0, y, 0], [0, y + 0.36, 0]], 0.0545, red, 0.4, pc ? 12 : 8, 0.1, 1); S.lathe([0, EYE - 0.05, 0], [[0.05, -0.04], [0.085, -0.03], [0.085, 0.03], [0.05, 0.04]], iron, 0.4, 12, [0, 0, 0], 0.7);
    S.lathe([0, EYE + 0.06, 0], [[0.05, 0], [0.09, 0.01], [0.09, 0.05], [0.07, 0.06], [0.068, 0.17], [0.075, 0.18], [0.05, 0.22], [0, 0.235]], hex("#e0b04a"), 0.25, 12);
    const buoy = S.merged(0.0); this.made.push(buoy);
    // ---- the board: planks, a frame with its bolts, battens behind, the ropes it hangs by
    const planks = new Shapes(pc); { const n = 7, h = (H - 0.24) / n; for (let i = 0; i < n; i++) planks.box(0, -H / 2 + 0.12 + h * (i + 0.5), 0.155, W - 0.22, h - 0.010, 0.05, hex("#fff4db", 0.985 + 0.03 * ((i * 5) % 3) / 2), 0.7, 0.008); planks.box(0, 0, 0.12, W - 0.2, H - 0.2, 0.03, hex("#fff4db", 0.95), 0.8, 0.004); }
    const face = planks.merged(-9); this.made.push(face); const curve = seaBoardRope(), rope: [number, number, number][] = curve.getPoints(12).map((p) => [p.x, p.y, 0.10]);
    const frames = SEA_LANE_PAINT.map((c) => { const F = new Shapes(pc), p = hex(c), t = 0.13; F.box(0, H / 2 - t / 2, 0.15, W, t, 0.13, p, 0.5, 0.018); F.box(0, -H / 2 + t / 2, 0.15, W, t, 0.13, p, 0.5, 0.018); for (const s of [1, -1]) F.box(s * (W / 2 - t / 2), 0, 0.15, t, H - 2 * t + 0.02, 0.13, p, 0.5, 0.018); for (const s of [1, -1]) for (const u of [1, -1]) F.lathe([s * (W / 2 - t / 2), u * (H / 2 - t / 2), 0.215], [[0, 0.016], [0.022, 0.012], [0.026, 0]], hex("#9aa0a2"), 0.35, 8, [Math.PI / 2, 0, 0], 0.8); for (const x of [-2.2, 0, 2.2]) F.box(x, 0, 0.055, 0.12, H - 0.3, 0.07, hex("#7a5a3a"), 0.8, 0.01); F.tube(rope, 0.030, hex("#b59a68"), 0.95, 7, 0, 24); for (const s of [1, -1]) { const x = s * (W / 2 - 0.34), y = curve.getPoint(0.5 + x / LANE_WIDTH).y; F.tube([[x, H / 2 - 0.03, 0.15], [x, y, 0.10]], 0.018, hex("#b59a68"), 0.95, 6, 0, 2); F.lathe([x, y - 0.05, 0.10], [[0.035, 0], [0.045, 0.03], [0.035, 0.09]], hex("#b59a68"), 0.95, 8); } const g = F.merged(-9); this.made.push(g); return g; });
    const mat = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, transparent: true, envMapIntensity: 0.8, emissive: "#fff4db" }); this.made.push(m); return m; };
    for (let k = 0; k < 3; k++) { const set: Set = { gate: null, at: new THREE.Vector3(), buoys: [0, 1, 2, 3].map(() => { const o = new THREE.Mesh(buoy, painted); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; this.group.add(o); return o; }), boards: frames.map((g) => { const root = new THREE.Group(), f = mat(), q = mat(); q.emissive.set("#000000"); root.matrixAutoUpdate = false; const a = new THREE.Mesh(face, f), b = new THREE.Mesh(g, q); for (const o of [a, b]) { o.frustumCulled = false; o.castShadow = true; root.add(o); } this.group.add(root); return { root, face: f, frame: q }; }) }; this.sets.push(set); }
  }
  /** `gates`: what the game shows now; `away`: from the world to the sheet; `level(x, z)`: the water there (sheet); `eye`: how wide the camera's eye opens; `behind`: past this z nobody sees them */
  update(gates: (SeaGate | undefined)[], away: THREE.Vector2, lift: number, level: (x: number, z: number) => { y: number; dx: number; dz: number }, eye: number, behind: number) {
    for (const g of gates) if (g && !this.sets.some((s) => s.gate === g)) { const s = this.sets.find((q) => !q.gate) ?? this.sets[0]; s.gate = g; }
    for (const s of this.sets) { const g = s.gate, live = !!g && gates.includes(g); if (g && live) s.at.copy(g.mesh.position); const z = s.at.z - away.y, shown = !!g && z < behind + 3 && (live ? g.mesh.visible : g.crossed); if (g && !live && !shown) s.gate = null;
      s.buoys.forEach((b, i) => { b.visible = shown; if (!shown) return; const x = s.at.x - away.x + (i - 1.5) * LANE_WIDTH, w = level(x, z + 0.25); b.position.set(x, w.y, z + 0.25); this.e.set(w.dz * 0.8, i * 1.3, -w.dx * 0.8 + 0.03 * Math.sin(w.y * 30 + i)); b.quaternion.setFromEuler(this.e); });
      s.boards.forEach((b, i) => { const o = live ? (g!.mesh.children[i + 1] as THREE.Mesh) : null, m = o?.material as THREE.MeshLambertMaterial | undefined, k = o?.visible ? m!.opacity : 0; b.root.visible = shown && k > 0.01; if (!b.root.visible) return; this.m4.makeTranslation(-away.x, lift, -away.y); b.root.matrix.multiplyMatrices(this.m4, o!.matrixWorld); b.root.matrixWorldNeedsUpdate = true; const c = m!.color, em = m!.emissive, glow = m!.emissiveIntensity ?? 0; b.face.color.copy(c); b.frame.color.copy(c); b.face.opacity = b.frame.opacity = k; b.face.depthWrite = b.frame.depthWrite = k > 0.6; b.face.emissive.set("#fff4db").multiply(c).multiplyScalar(0.8 / eye); if (glow) { b.face.emissive.r += em.r * glow * 0.5 / eye; b.face.emissive.g += em.g * glow * 0.5 / eye; b.face.emissive.b += em.b * glow * 0.5 / eye; } });
    }
  }
  /** A new trip starts back in the bay, even if the last gate never went behind the camera. */
  reset() { for (const s of this.sets) { s.gate = null; for (const b of s.buoys) b.visible = false; for (const b of s.boards) b.root.visible = false; } }
  /** the buoys nearest to (x, z), for the foam round them */
  close(x: number, z: number, out: THREE.Vector3[]) { let n = 0; for (const s of this.sets) for (const b of s.buoys) if (b.visible && n < 40 && Math.abs(b.position.z - z) < 26) { const d = Math.hypot(b.position.x - x, b.position.z - z); let i = 0; while (i < Math.min(n, out.length) && out[i].y <= d) i++; if (i >= out.length) continue; for (let j = Math.min(n, out.length - 1); j > i; j--) out[j].copy(out[j - 1]); out[i].set(b.position.x, d, b.position.z); n = Math.min(out.length, n + 1); } return n; }
  dispose() { this.group.removeFromParent(); for (const m of this.made) m.dispose(); }
}
